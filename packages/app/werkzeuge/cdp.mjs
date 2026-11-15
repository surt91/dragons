/**
 * Kleine Chrome-DevTools-Protokoll-Hilfe ohne Abhängigkeiten (Node ≥ 22: globales WebSocket):
 * startet headless Chromium, öffnet eine Seite und bietet auswerten, klicken, Maus bewegen,
 * Tasten und Bildschirmfotos. Nur noch für die Aufnahmen zum Ansehen (aufnehmen.mjs, demo-aufnehmen.mjs); die Prüfungen
 * laufen mit Playwright (packages/app/pruefung/).
 *
 * Grafik (`grafik`, Standard aus der Umgebung `GRAFIK`, sonst 'auto'):
 * - 'auto': Grafikkarte, wenn der Browser damit WebGL bekommt; sonst Rückfall auf SwiftShader mit deutlicher Meldung.
 * - 'gpu': Grafikkarte über Vulkan (ANGLE); bricht ab, wenn keine nutzbar ist (Abschlussprüfung auf dem Rechenserver).
 * - 'swiftshader': WebGL in Software, läuft überall, aber langsam; die Papierfiguren der Räume zeichnet die App damit
 *   nicht zuverlässig (zu langsam, Bewegung schaltet ab).
 * Der gemeldete WebGL-Renderer steht danach in `b.renderer` (und `b.grafik`).
 *
 * Browser: `CHROMIUM` (Pfad), sonst der erste von chromium, chromium-browser, google-chrome(-stable) im PATH, sonst das
 * neueste Chromium einer Playwright-Installation (~/.cache/ms-playwright). Profile liegen unter `CDP_PROFILE` (Ordner,
 * Standard das Temp-Verzeichnis) und werden beim Schließen gelöscht – auch wenn der Prozess abbricht (Signal, Fehler).
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** Ob die Seite steht (`true`): Spiel-App nach Stufe 1 des Vorladens, andere Seiten nach dem Laden; sonst der Haken (`fehler`, `laeuft`) oder `false`. */
const BEREIT = `(() => {
  const v = document.documentElement.dataset.vorladen;
  if (v) return v === 'bereit' || v === 'fertig' || v;
  return document.readyState === 'complete' && !document.getElementById('ladebildschirm');
})()`;

/** WebGL-Renderer der Seite (oder `null`, wenn es kein WebGL gibt). */
const RENDERER = `(() => {
  const c = document.createElement('canvas');
  const gl = c.getContext('webgl2') || c.getContext('webgl');
  if (!gl) return null;
  const e = gl.getExtension('WEBGL_debug_renderer_info');
  return String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
})()`;
const SOFTWARE = /SwiftShader|llvmpipe|softpipe|Software/i;

const GRAFIK = {
  swiftshader: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  gpu: ['--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'],
};

/** Pfad des Browsers (siehe Kopfkommentar); wirft mit Hinweis, wenn keiner gefunden wird. */
export function findeChromium() {
  if (process.env.CHROMIUM) {
    if (!existsSync(process.env.CHROMIUM)) throw new Error(`CHROMIUM=${process.env.CHROMIUM} gibt es nicht`);
    return process.env.CHROMIUM;
  }
  for (const name of ['chromium', 'chromium-browser', 'google-chrome-stable', 'google-chrome']) {
    for (const ordner of (process.env.PATH ?? '').split(delimiter).filter(Boolean)) {
      if (existsSync(join(ordner, name))) return join(ordner, name);
    }
  }
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH ?? join(homedir(), '.cache', 'ms-playwright');
  const versionen = existsSync(cache)
    ? readdirSync(cache).filter((n) => /^chromium-\d+$/.test(n)).sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))
    : [];
  for (const v of versionen) {
    for (const unter of ['chrome-linux64', 'chrome-linux']) {
      const pfad = join(cache, v, unter, 'chrome');
      if (existsSync(pfad)) return pfad;
    }
  }
  throw new Error('Kein Chromium gefunden: CHROMIUM setzen, chromium in den PATH legen oder Playwright-Chromium installieren');
}

/**
 * Startet einen Vite-Server (`vite preview` der gebauten App oder `vite <ordner>` für die Demo) in eigener
 * Prozessgruppe und wartet, bis er antwortet. Ist der Port schon belegt (liegengebliebener Server eines früheren
 * Laufs), bricht es ab, statt still mit dem alten Stand zu prüfen. Der Server endet mit `beenden()` oder mit dem Prozess.
 */
export async function starteVite({ port, cwd, argumente, pfad = '/' }) {
  const belegt = await fetch(`http://127.0.0.1:${port}/`).then(() => true, () => false);
  if (belegt) throw new Error(`Port ${port} ist schon belegt (liegengebliebener Vite-Server?); anderen Port wählen (PORT) oder den alten Server beenden`);
  const server = spawn('npx', ['vite', ...argumente, '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd, stdio: 'ignore', detached: true });
  const beenden = () => {
    try {
      process.kill(-server.pid, 'SIGTERM');
    } catch {
      // schon beendet
    }
  };
  meldeAufraeumenAn();
  process.on('exit', beenden);
  for (let i = 0; i < 300; i++) {
    if (await fetch(`http://127.0.0.1:${port}${pfad}`).then((r) => r.ok, () => false)) return { beenden };
    await warte(100);
  }
  beenden();
  throw new Error(`Vite-Server auf Port ${port} antwortet nicht`);
}

/** Laufende Browser dieses Prozesses: werden beim Ende des Prozesses beendet und ihre Profile gelöscht. */
const laufend = new Set();
function aufraeumen() {
  for (const { prozess, profil } of laufend) {
    try {
      process.kill(-prozess.pid, 'SIGKILL');
    } catch {
      try {
        prozess.kill('SIGKILL');
      } catch {
        // schon beendet
      }
    }
    rmSync(profil, { recursive: true, force: true });
  }
  laufend.clear();
}
let aufraeumenAngemeldet = false;
function meldeAufraeumenAn() {
  if (aufraeumenAngemeldet) return;
  aufraeumenAngemeldet = true;
  process.on('exit', aufraeumen);
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.on(signal, () => {
      aufraeumen();
      process.exit(128 + ({ SIGINT: 2, SIGTERM: 15, SIGHUP: 1 })[signal]);
    });
  }
}

/**
 * Startet den Browser. `grafik` siehe Kopfkommentar; bei 'auto' ohne nutzbare Grafikkarte startet er ein zweites Mal
 * mit SwiftShader und meldet das auf stderr.
 */
export async function starteBrowser({ breite = 1600, hoehe = 900, port = 9333, grafik = process.env.GRAFIK || 'auto' } = {}) {
  if (grafik !== 'auto' && !GRAFIK[grafik]) throw new Error(`Grafik „${grafik}“ unbekannt (auto, gpu oder swiftshader)`);
  if (grafik === 'swiftshader') return starte({ breite, hoehe, port, grafik });
  const b = await starte({ breite, hoehe, port, grafik: 'gpu' });
  if (b.renderer && !SOFTWARE.test(b.renderer)) return b;
  await b.schliessen();
  const grund = `keine nutzbare Grafikkarte (WebGL-Renderer: ${b.renderer ?? 'kein WebGL'})`;
  if (grafik === 'gpu') throw new Error(`GRAFIK=gpu verlangt, aber ${grund}`);
  console.error(`\n*** Achtung: ${grund} – Rückfall auf SwiftShader (langsam). GRAFIK=swiftshader schaltet diese Meldung ab. ***\n`);
  return starte({ breite, hoehe, port, grafik: 'swiftshader' });
}

async function starte({ breite, hoehe, port, grafik }) {
  // Ist der Port belegt (z. B. ein liegengebliebener Browser eines früheren Laufs), kann der neue Browser ihn nicht
  // öffnen, und die Verbindung ginge still an den alten – mit dessen Grafik (SwiftShader) und dessen Seiten.
  const belegt = await fetch(`http://127.0.0.1:${port}/json/version`).then(() => true, () => false);
  if (belegt) throw new Error(`CDP-Port ${port} ist schon belegt (anderer Browser?); anderen Port wählen oder den alten Browser beenden`);
  const basis = process.env.CDP_PROFILE || tmpdir();
  mkdirSync(basis, { recursive: true });
  const profil = mkdtempSync(join(basis, 'drachen-cdp-'));
  meldeAufraeumenAn();
  // eigene Prozessgruppe: beim Aufräumen gehen GPU- und Renderer-Prozesse mit
  const prozess = spawn(findeChromium(), [
    '--headless=new', ...GRAFIK[grafik], '--hide-scrollbars', '--no-sandbox', '--no-first-run', '--no-default-browser-check',
    `--user-data-dir=${profil}`, `--window-size=${breite},${hoehe}`, `--remote-debugging-port=${port}`, 'about:blank',
  ], { stdio: 'ignore', detached: true });
  const eintrag = { prozess, profil };
  laufend.add(eintrag);
  let ziele = null;
  for (let i = 0; i < 150 && !ziele; i++) {
    await warte(100);
    try {
      ziele = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    } catch {
      ziele = null;
    }
  }
  const seite = ziele?.find((z) => z.type === 'page');
  if (!seite) {
    aufraeumen();
    throw new Error(`Browser antwortet nicht auf Port ${port}`);
  }
  const ws = new WebSocket(seite.webSocketDebuggerUrl);
  await new Promise((ok, fehler) => {
    ws.onopen = ok;
    ws.onerror = fehler;
  });
  let n = 0;
  const offen = new Map();
  const konsole = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && offen.has(m.id)) {
      const { ok, fehler } = offen.get(m.id);
      offen.delete(m.id);
      if (m.error) fehler(new Error(m.error.message));
      else ok(m.result);
    } else if (m.method === 'Runtime.consoleAPICalled') {
      konsole.push(`${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(' ')}`);
    } else if (m.method === 'Runtime.exceptionThrown') {
      konsole.push(`Ausnahme: ${m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text}`);
    }
  };
  const sende = (method, params = {}) => new Promise((ok, fehler) => {
    const id = ++n;
    offen.set(id, { ok, fehler });
    ws.send(JSON.stringify({ id, method, params }));
  });
  await sende('Runtime.enable');
  await sende('Page.enable');
  await sende('Emulation.setDeviceMetricsOverride', { width: breite, height: hoehe, deviceScaleFactor: 1, mobile: false });

  const b = {
    konsole,
    sende,
    /** Gewählte Grafik ('gpu' oder 'swiftshader') und der WebGL-Renderer, den die Seite meldet. */
    grafik,
    renderer: null,
    /**
     * Öffnet eine Seite und wartet `warteMs`; bei der Spiel-App erst, wenn sie vorgeladen und eingehängt ist (Haken
     * `data-vorladen` an <html>, src/lib/vorladen/laden.ts). Seiten ohne Ladebildschirm warten nur auf das Laden.
     */
    async gehe(url, warteMs = 2500, vorladenMaxMs = 60000) {
      await sende('Page.navigate', { url });
      const ende = Date.now() + vorladenMaxMs;
      let stand = null;
      for (;;) {
        await warte(100);
        const r = await sende('Runtime.evaluate', { expression: BEREIT, returnByValue: true }).catch(() => null);
        stand = r?.result?.value ?? null;
        if (stand === true) break;
        if (stand === 'fehler') throw new Error(`${url}: Vorladen gescheitert (Ladebildschirm meldet einen Fehler)`);
        if (Date.now() > ende) throw new Error(`${url}: nach ${vorladenMaxMs} ms nicht vorgeladen (data-vorladen: ${stand})`);
      }
      await warte(warteMs);
    },
    async auswerten(ausdruck) {
      const r = await sende('Runtime.evaluate', { expression: ausdruck, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    },
    /** Wartet, bis ein Ausdruck in der Seite wahr (truthy) ist; liefert seinen letzten Wert (bei Zeitablauf falsy). */
    async warteAuf(ausdruck, ms = 8000, takt = 100) {
      const ende = Date.now() + ms;
      for (;;) {
        const wert = await b.auswerten(ausdruck).catch(() => null);
        if (wert || Date.now() > ende) return wert;
        await warte(takt);
      }
    },
    async maus(x, y, art = 'mouseMoved') {
      await sende('Input.dispatchMouseEvent', { type: art, x, y, button: art === 'mouseMoved' ? 'none' : 'left', clickCount: 1 });
    },
    /**
     * Wartet, bis die Seite nach einem Ereignis ruht: zwei Bilder (Svelte-Effekte, Fokus nach `tick`) und das Ende aller
     * endlichen CSS-Animationen und Übergänge (Fenster blenden ein; vorher stimmen die Lagen der Knöpfe nicht).
     * Endlose Animationen (Flackern, Flammen) zählen nicht; nach `maxMs` geht es auf jeden Fall weiter.
     */
    async ruhe(maxMs = 3000) {
      await b.auswerten(`new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => {
        const endlich = document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().endTime !== Infinity);
        Promise.race([Promise.all(endlich.map((a) => a.finished.catch(() => null))), new Promise((z) => setTimeout(z, ${maxMs}))])
          .then(() => requestAnimationFrame(() => ok(true)));
      })))`);
    },
    async klick(x, y) {
      await b.maus(x, y);
      await b.maus(x, y, 'mousePressed');
      await b.maus(x, y, 'mouseReleased');
      await b.ruhe();
    },
    async taste(key, code = key) {
      await sende('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text: key.length === 1 ? key : undefined });
      await sende('Input.dispatchKeyEvent', { type: 'keyUp', key, code });
      await b.ruhe();
    },
    async foto(datei) {
      const jpeg = /\.jpe?g$/.test(datei);
      const r = await sende('Page.captureScreenshot', jpeg ? { format: 'jpeg', quality: 84 } : { format: 'png' });
      writeFileSync(datei, Buffer.from(r.data, 'base64'));
    },
    warte,
    async schliessen() {
      try {
        ws.close();
      } catch {
        // ignorieren
      }
      try {
        process.kill(-prozess.pid, 'SIGTERM');
      } catch {
        prozess.kill();
      }
      await warte(300);
      try {
        process.kill(-prozess.pid, 'SIGKILL');
      } catch {
        // schon beendet
      }
      laufend.delete(eintrag);
      rmSync(profil, { recursive: true, force: true });
    },
  };
  b.renderer = await b.auswerten(RENDERER).catch(() => null);
  return b;
}
