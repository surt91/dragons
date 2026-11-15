/**
 * Kleine Chrome-DevTools-Protokoll-Hilfe ohne Abhängigkeiten (Node ≥ 22: globales WebSocket):
 * startet headless Chromium, öffnet eine Seite und bietet auswerten, klicken, Maus bewegen,
 * Tasten und Bildschirmfotos. Für Durchspiel-Tests, Aufnahmen und Fehlersuche (werkzeuge/durchspielen.mjs, aufnehmen.mjs).
 *
 * Grafik (`grafik`, Standard aus der Umgebung `GRAFIK`, sonst 'swiftshader'):
 * - 'swiftshader': WebGL in Software, läuft überall, aber langsam; die Papierfiguren der Räume zeichnet die App damit
 *   nicht zuverlässig (zu langsam, Bewegung schaltet ab).
 * - 'gpu': Grafikkarte über Vulkan (ANGLE). Für Aufnahmen der Räume.
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** Ob die Seite steht (`true`): Spiel-App nach Stufe 1 des Vorladens, andere Seiten nach dem Laden; sonst der Haken (`fehler`, `laeuft`) oder `false`. */
const BEREIT = `(() => {
  const v = document.documentElement.dataset.vorladen;
  if (v) return v === 'bereit' || v === 'fertig' || v;
  return document.readyState === 'complete' && !document.getElementById('ladebildschirm');
})()`;

const GRAFIK = {
  swiftshader: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  gpu: ['--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'],
};

export async function starteBrowser({ breite = 1600, hoehe = 900, port = 9333, grafik = process.env.GRAFIK ?? 'swiftshader' } = {}) {
  if (!GRAFIK[grafik]) throw new Error(`Grafik „${grafik}“ unbekannt (swiftshader oder gpu)`);
  // Ist der Port belegt (z. B. ein liegengebliebener Browser eines früheren Laufs), kann der neue Browser ihn nicht
  // öffnen, und die Verbindung ginge still an den alten – mit dessen Grafik (SwiftShader) und dessen Seiten.
  const belegt = await fetch(`http://127.0.0.1:${port}/json/version`).then(() => true, () => false);
  if (belegt) throw new Error(`CDP-Port ${port} ist schon belegt (anderer Browser?); anderen Port wählen oder den alten Browser beenden`);
  const profil = mkdtempSync(join(tmpdir(), 'drachen-cdp-'));
  const prozess = spawn('chromium', [
    '--headless=new', ...GRAFIK[grafik], '--hide-scrollbars', '--no-sandbox',
    `--user-data-dir=${profil}`, `--window-size=${breite},${hoehe}`, `--remote-debugging-port=${port}`, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  let ziele = null;
  for (let i = 0; i < 100 && !ziele; i++) {
    await warte(100);
    try {
      ziele = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    } catch {
      ziele = null;
    }
  }
  const seite = ziele.find((z) => z.type === 'page');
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
    async maus(x, y, art = 'mouseMoved') {
      await sende('Input.dispatchMouseEvent', { type: art, x, y, button: art === 'mouseMoved' ? 'none' : 'left', clickCount: 1 });
    },
    async klick(x, y) {
      await b.maus(x, y);
      await warte(60);
      await b.maus(x, y, 'mousePressed');
      await b.maus(x, y, 'mouseReleased');
      await warte(300);
    },
    async taste(key, code = key) {
      await sende('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text: key.length === 1 ? key : undefined });
      await sende('Input.dispatchKeyEvent', { type: 'keyUp', key, code });
      await warte(200);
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
      prozess.kill();
      await warte(200);
      rmSync(profil, { recursive: true, force: true });
    },
  };
  return b;
}
