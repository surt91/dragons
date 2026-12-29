#!/usr/bin/env node
/**
 * Leistungsmessung in einem Aufruf: feste Szenen im Browser (Playwright + DevTools-Protokoll), dazu auf Wunsch Bundle
 * und Kern. Schreibt Kennzahlen als JSON und als lesbare Tabelle, Profile und Spuren daneben (von Git ignoriert).
 *
 *   node werkzeuge/leistung/messen.mjs                      # alle Szenen, Grafikkarte, 5 Wiederholungen, mit Profil
 *   node werkzeuge/leistung/messen.mjs --szenen raumwechsel,ruhe-stall --grafik swiftshader --drossel 1,4
 *   node werkzeuge/leistung/messen.mjs --app vorher=/pfad/dist-profil --app nachher=packages/app/dist-profil
 *   node werkzeuge/leistung/messen.mjs --nur bundle,kern    # ohne Browser
 *
 * Schalter:
 *   --szenen a,b         Auswahl aus szenen.mjs (Standard: alle)
 *   --grafik gpu,swiftshader   Grafik der Browser (Standard: gpu; wie pruefung/umgebung.ts)
 *   --drossel 1,4,6      CPU-Drosselung (Emulation.setCPUThrottlingRate; Standard 1)
 *   --leitung m          Netz auf m Mbit/s drosseln (Network.emulateNetworkConditions, 40 ms Latenz; Standard: ungedrosselt)
 *   --wiederholungen n   je Szene und Einstellung (Standard 5); mehrere Apps laufen abwechselnd
 *   --app name=ordner    gebaute App (mehrfach, für Vorher/Nachher); Standard: Profil-Build des Arbeitsbaums
 *                        (bauen.sh: Auslieferungs-Build mit versteckten Sourcemaps)
 *   --ohne-profil        keine CPU-Profile und Spuren (sonst ein zusätzlicher Lauf je Szene mit Profiler und Spur)
 *   --dichte d           Gerätepixeldichte (Standard 1): Empfindlichkeit für die Auflösung
 *   --nur browser,bundle,kern   Teile (Standard: browser,bundle)
 *   --ausgabe ordner     Standard werkzeuge/leistung/ergebnis/<Zeitstempel>
 *   --chromium "…"       zusätzliche Schalter für Chromium (z. B. Einstellungen der Prüfumgebung vergleichen)
 *   --port p             erster Port der Vorschau-Server (Standard 6150; 5180 gehört dem Dev-Server)
 *
 * Kennzahlen je Schritt: Zeit bis bereit (Haken der App) und bis still (danach 500 ms ohne lange Aufgabe), Skript-,
 * Layout- und Stilzeit (Performance.getMetrics), lange Aufgaben, Bilder mit Skript je Sekunde, Zeichenaufrufe,
 * readPixels; je Szene am Ende Speicher (JS-Heap, WebGL-Texturen und -Puffer, 2D-Leinwände, Blob-URLs, RSS des
 * GPU-Prozesses, auf NVIDIA-Karten dessen Grafikspeicher laut nvidia-smi).
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { starteVite } from '../../packages/app/werkzeuge/cdp.mjs';
import { alsText, eigenzeiten, eigenzeitenVereinen, mb, prozent, spurAuswerten, statistik, tabelle } from './auswertung.mjs';
import { bundleMessen } from './bundle.mjs';
import { kernMessen } from './kern.mjs';
import { ZAEHLER } from './seite.mjs';
import { BEREIT, SZENEN } from './szenen.mjs';

const WURZEL = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const APP = join(WURZEL, 'packages/app');

// ------------------------------------------------------------------ Schalter

const argv = process.argv.slice(2);
if (argv.includes('--help')) {
  // ohne diese Abfrage liefe eine volle Messung an und überschriebe den Build `stand`
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0]);
  process.exit(0);
}
const wert = (name, standard) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : standard;
};
const werte = (name) => argv.flatMap((a, i) => (a === `--${name}` ? [argv[i + 1]] : []));
const liste = (name, standard) => wert(name, standard).split(',').map((s) => s.trim()).filter(Boolean);

const teile = new Set(liste('nur', 'browser,bundle'));
const szenenNamen = liste('szenen', Object.keys(SZENEN).join(','));
for (const s of szenenNamen) if (!SZENEN[s]) throw new Error(`Szene „${s}“ unbekannt (${Object.keys(SZENEN).join(', ')})`);
const grafiken = liste('grafik', 'gpu');
const drosseln = liste('drossel', '1').map(Number);
const WDH = Number(wert('wiederholungen', '5'));
/** Gedrosselte Leitung in Mbit/s (0: ungedrosselt); gilt für alle Szenen, sinnvoll vor allem für den Kaltstart. */
const LEITUNG = Number(wert('leitung', '0'));
const MIT_PROFIL = !argv.includes('--ohne-profil');
const DICHTE = Number(wert('dichte', '1'));
const PORT = Number(wert('port', '6150'));
/** Weitere Schalter für Chromium (`--chromium "--disable-accelerated-2d-canvas"`), etwa um Einstellungen der Prüfumgebung zu vergleichen. */
const ZUSATZ = (wert('chromium', '') ?? '').split(' ').filter(Boolean);
const zeit = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19);
const AUSGABE = resolve(wert('ausgabe', join(WURZEL, 'werkzeuge/leistung/ergebnis', zeit)));
mkdirSync(join(AUSGABE, 'profile'), { recursive: true });

const SCHALTER = {
  gpu: ['--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'],
  swiftshader: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
};
for (const g of grafiken) if (!SCHALTER[g]) throw new Error(`Grafik „${g}“ unbekannt (gpu, swiftshader)`);

const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));
const log = (...a) => console.error(...a);

// ------------------------------------------------------------------ Apps

function apps() {
  const angegeben = werte('app').map((a) => {
    const [name, ordner] = a.split('=');
    return { name, ordner: resolve(ordner) };
  });
  if (angegeben.length) return angegeben;
  log('Profil-Build des Arbeitsbaums (bauen.sh) …');
  execFileSync(join(WURZEL, 'werkzeuge/leistung/bauen.sh'), ['stand'], { stdio: ['ignore', 'ignore', 'inherit'] });
  return [{ name: 'stand', ordner: join(WURZEL, 'werkzeuge/leistung/ergebnis/apps/stand') }];
}

// ------------------------------------------------------------------ Speicher außerhalb der Seite

function rssKb(pid) {
  try {
    return Number(/VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${pid}/status`, 'utf8'))?.[1] ?? NaN);
  } catch {
    return NaN;
  }
}

/** Grafikspeicher eines Prozesses laut nvidia-smi (MiB) oder null (keine NVIDIA-Karte, Prozess nicht gelistet). */
function nvidiaMib(pid) {
  const r = spawnSync('nvidia-smi', [], { encoding: 'utf8' });
  if (r.status !== 0) return null;
  for (const z of r.stdout.split('\n')) {
    const m = new RegExp(`\\s${pid}\\s.*?(\\d+)MiB`).exec(z);
    if (m) return Number(m[1]);
  }
  return null;
}

async function prozesse(browser) {
  try {
    const s = await browser.newBrowserCDPSession();
    const { processInfo } = await s.send('SystemInfo.getProcessInfo');
    await s.detach();
    return processInfo;
  } catch {
    return [];
  }
}

/**
 * Speicherabzug von Chromium (Tracing mit `memory-infra`, wie chrome://tracing): Größe der obersten Zuteiler je
 * Prozessart in Bytes, z. B. gpu/gl (Texturen, Puffer), skia, cc (Kacheln), image_decode, v8, partition_alloc.
 * Doppelt gezählte Unterbereiche lässt die oberste Ebene weg.
 */
async function speicherabzug(browser) {
  const s = await browser.newBrowserCDPSession();
  const teile = [];
  s.on('Tracing.dataCollected', (e) => teile.push(...e.value));
  const fertig = new Promise((ok) => s.once('Tracing.tracingComplete', ok));
  await s.send('Tracing.start', {
    traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], memoryDumpConfig: { triggers: [] } },
    transferMode: 'ReportEvents',
  });
  const r = await s.send('Tracing.requestMemoryDump', { deterministic: true, levelOfDetail: 'detailed' });
  await s.send('Tracing.end');
  await fertig;
  await s.detach();
  if (!r.success) return null;
  const art = new Map();
  for (const e of teile) if (e.ph === 'M' && e.name === 'process_name') art.set(e.pid, e.args.name);
  const je = {};
  const tief = {};
  for (const e of teile) {
    if (e.ph !== 'v') continue;
    const p = (art.get(e.pid) ?? String(e.pid)).replace(/ .*$/, '');
    for (const [name, d] of Object.entries(e.args?.dumps?.allocators ?? {})) {
      const groesse = parseInt(d.attrs?.size?.value ?? '0', 16);
      if (!groesse) continue;
      // alle Ebenen ab 256 KB, ohne Kennungen einzelner Objekte (Ziffern, Adressen), zusammengefasst: wer hält den Speicher?
      if (groesse >= 256 * 1024 && /^(skia|gpu|cc|canvas|blink_gc|v8|discardable|image_decode|web_cache)/.test(name)) {
        const art2 = name.replace(/0x[0-9a-f]+/gi, '*').replace(/([_/])[0-9a-f:]{6,}(?=\/|$)/gi, '$1*').replace(/([_/])-?\d+(?=\/|$)/g, '$1*');
        tief[p] ??= {};
        tief[p][art2] ??= { n: 0, bytes: 0, groesste: [] };
        const t = tief[p][art2];
        t.n++;
        t.bytes += groesse;
        t.groesste = [...t.groesste, groesse].sort((a, b) => b - a).slice(0, 8);
      }
      // oberste und zweite Ebene (z. B. „gpu“ und „gpu/gl“); tiefere Ebenen sind in diesen enthalten
      if (name.split('/').length > 2) continue;
      je[p] ??= {};
      je[p][name] = (je[p][name] ?? 0) + groesse;
    }
  }
  return { je, tief };
}

// ------------------------------------------------------------------ ein Lauf

const metrik = async (cdp) => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
const lesen = (page) => page.evaluate(() => window.__leistung.lesen());

async function ruhig(page, grenzeMs, tSeite, bis = null) {
  const t0 = Date.now();
  let bereit = null;
  try {
    if (bis) await page.waitForFunction(bis, null, { timeout: grenzeMs, polling: 20 });
    // zwei Bilder: Svelte-Effekte und Einhängen (sonst gälte der alte Zustand als bereit)
    await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
    await page.waitForFunction(BEREIT, null, { timeout: grenzeMs, polling: 50 });
    bereit = Date.now() - t0;
  } catch {
    // Zeitgrenze: Zustand melden, nicht abbrechen
  }
  // still: 500 ms ohne lange Aufgabe (oder Zeitgrenze)
  let still = null;
  try {
    await page.waitForFunction(() => window.__leistung.ruhigSeit() >= 500, null, { timeout: Math.max(1000, grenzeMs - (Date.now() - t0)), polling: 100 });
    // Ende der letzten langen Aufgabe seit dem Beginn des Schritts (Uhr der Seite), frühestens „bereit“
    const letzte = await page.evaluate(() => window.__leistung.letzteLangeAufgabe());
    still = Math.max(bereit ?? 0, Math.round(letzte - tSeite));
  } catch {
    // bleibt null: nie still
  }
  return { bereitMs: bereit, stillMs: still };
}

/** Misst einen Schritt; mit `profil` zusätzlich CPU-Profil und Spur. */
async function schrittMessen(page, cdp, browser, schritt, { profil, grenzeMs, ablage }) {
  if (schritt.warteAuf === 'canvas') await page.waitForSelector('canvas', { timeout: grenzeMs });
  await page.evaluate(() => window.__leistung.zuruecksetzen());
  const vorher = await metrik(cdp);
  if (profil) {
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: 250 });
    await browser.startTracing(page, {
      categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.frame',
        'disabled-by-default-devtools.timeline.stack', 'gpu', 'viz', 'cc', 'toplevel', 'v8', 'blink.user_timing'],
    });
    await cdp.send('Profiler.start');
  }
  const t0 = Date.now();
  let r;
  if (schritt.dauerMs) {
    await warte(schritt.dauerMs);
    r = { dauerMs: Date.now() - t0 };
  } else {
    const tSeite = await page.evaluate(() => performance.now());
    await schritt.tun(page);
    r = await ruhig(page, grenzeMs, tSeite, schritt.bis);
  }
  const dauer = (Date.now() - t0) / 1000;
  const nachher = await metrik(cdp);
  const z = await lesen(page);
  const ergebnis = {
    ...r,
    skriptMs: 1000 * (nachher.ScriptDuration - vorher.ScriptDuration),
    layoutMs: 1000 * (nachher.LayoutDuration - vorher.LayoutDuration),
    stilMs: 1000 * (nachher.RecalcStyleDuration - vorher.RecalcStyleDuration),
    aufgabenMs: 1000 * (nachher.TaskDuration - vorher.TaskDuration),
    layouts: nachher.LayoutCount - vorher.LayoutCount,
    stilNeuberechnungen: nachher.RecalcStyleCount - vorher.RecalcStyleCount,
    rafBilderJeS: z.rafBilder / dauer, rafAufrufeJeS: z.rafAufrufe / dauer,
    zeichenaufrufe: z.zeichenaufrufe, readPixels: z.readPixels, readPixelsMs: z.readPixelsMs, getImageDataMs: z.getImageDataMs,
    texUploads: z.texUploads, texUploadMs: z.texUploadMs, drawImage: z.drawImage, toBlob: z.toBlob,
    langeAufgabenN: z.langeAufgabenN, langeAufgabenMs: z.langeAufgabenMs, langeAufgabeMax: z.langeAufgabeMax,
  };
  if (profil) {
    const { profile } = await cdp.send('Profiler.stop');
    const spur = JSON.parse((await browser.stopTracing()).toString('utf8'));
    writeFileSync(`${ablage}.cpuprofile`, JSON.stringify(profile));
    writeFileSync(`${ablage}.trace.json`, JSON.stringify(spur));
    ergebnis.profil = { cpuprofile: profile, spur };
  }
  return ergebnis;
}

async function lauf(app, basis, szeneName, grafik, drossel, { profil }) {
  const szene = SZENEN[szeneName];
  const browser = await chromium.launch({ channel: 'chromium', args: [...SCHALTER[grafik], ...ZUSATZ] });
  const grenzeMs = grafik === 'swiftshader' ? 120_000 : 60_000;
  try {
    const kontext = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: DICHTE, locale: 'de-DE' });
    await kontext.addInitScript(ZAEHLER);
    const page = await kontext.newPage();
    const fehler = [];
    page.on('pageerror', (e) => fehler.push(e.message));
    const cdp = await kontext.newCDPSession(page);
    await cdp.send('Performance.enable');
    if (drossel > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: drossel });
    const renderer = await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      const e = gl?.getExtension('WEBGL_debug_renderer_info');
      return gl ? String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : 'kein WebGL';
    });

    // Netzprotokoll (für den Kaltstart): Bytes je Datei, vor „bereit“ oder danach
    const netz = [];
    let stufe = 1;
    await cdp.send('Network.enable');
    if (LEITUNG > 0) {
      const durchsatz = (LEITUNG * 1e6) / 8;
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: durchsatz, uploadThroughput: durchsatz });
    }
    const urls = new Map();
    cdp.on('Network.responseReceived', (e) => urls.set(e.requestId, { url: e.response.url, typ: e.type, aus: e.response.fromDiskCache }));
    cdp.on('Network.loadingFinished', (e) => {
      const u = urls.get(e.requestId);
      if (u) netz.push({ ...u, bytes: e.encodedDataLength, stufe });
    });

    const ablage = (schritt) => join(AUSGABE, 'profile', `${app.name}-${szeneName}-${schritt}-${grafik}-x${drossel}`);
    const ergebnis = { renderer, schritte: {}, fehler };
    if (profil && szene.kalt) {
      await cdp.send('Profiler.enable');
      await cdp.send('Profiler.setSamplingInterval', { interval: 250 });
      await cdp.send('Profiler.start');
    }
    const t0 = Date.now();
    await page.goto(`${basis}${szene.adresse}`);
    await page.waitForFunction(() => ['bereit', 'fertig', 'fehler'].includes(document.documentElement.dataset.vorladen), null, { timeout: grenzeMs });
    const tBereit = Date.now() - t0;
    stufe = 2;
    await page.waitForFunction(() => ['fertig', 'fehler'].includes(document.documentElement.dataset.vorladen), null, { timeout: grenzeMs * 2 });
    const tFertig = Date.now() - t0;
    // Ein laufendes Spiel wird gedrosselt nie still und wäre nach der vollen Wartezeit vorbei
    const startGrenzeMs = szene.schritte[0]?.warteAuf === 'canvas' ? 5_000 : grenzeMs;
    const start = await ruhig(page, startGrenzeMs, await page.evaluate(() => performance.now()));
    if (szene.kalt) {
      ergebnis.schritte.start = { bereitMs: tBereit, fertigMs: tFertig, stillMs: start.stillMs === null ? null : tFertig + start.stillMs };
      const summe = (f) => netz.filter(f).reduce((a, n) => a + n.bytes, 0);
      ergebnis.netz = {
        stufe1Bytes: summe((n) => n.stufe === 1), stufe2Bytes: summe((n) => n.stufe === 2),
        dateien: netz.length,
        jeArt: Object.fromEntries(['Script', 'Stylesheet', 'Font', 'Image', 'Document', 'Fetch', 'Other'].map((t) => [t, {
          stufe1: summe((n) => n.typ === t && n.stufe === 1), stufe2: summe((n) => n.typ === t && n.stufe === 2),
        }])),
        teile1: summe((n) => n.stufe === 1 && /teile|kopf|koerper|fluegel|schwanz|bein|hals/i.test(n.url) && n.typ === 'Image'),
        doppelt: netz.length - new Set(netz.map((n) => n.url)).size,
        liste: netz.map((n) => ({ url: n.url.replace(basis, ''), typ: n.typ, bytes: n.bytes, stufe: n.stufe })),
      };
      if (profil) {
        const { profile } = await cdp.send('Profiler.stop');
        writeFileSync(`${ablage('start')}.cpuprofile`, JSON.stringify(profile));
        ergebnis.schritte.start.profil = { cpuprofile: profile };
      }
    }
    for (const s of szene.schritte) {
      ergebnis.schritte[s.name] = await schrittMessen(page, cdp, browser, s, { profil, grenzeMs, ablage: ablage(s.name) });
    }
    // Speicher am Ende der Szene, nach Speicherbereinigung
    await cdp.send('HeapProfiler.enable');
    await cdp.send('HeapProfiler.collectGarbage');
    await warte(200);
    const m = await metrik(cdp);
    const z = await lesen(page);
    const pr = await prozesse(browser);
    const gpu = pr.find((p) => p.type === 'GPU' || p.type === 'gpu-process');
    const renderer2 = pr.filter((p) => p.type === 'renderer');
    ergebnis.speicher = {
      jsHeap: m.JSHeapUsedSize, knoten: m.Nodes,
      glKontexte: z.glKontexte, texturen: z.texturen, texturBytes: z.texturBytes, pufferBytes: z.pufferBytes, zeichenpufferBytes: z.zeichenpufferBytes,
      leinwaende2d: z.leinwaende2d, leinwaende2dImDokument: z.leinwaende2dImDokument, leinwand2dBytes: z.leinwand2dBytes,
      blobUrls: z.blobUrls, blobBytes: z.blobBytes, groessteTexturen: z.groessteTexturen,
      gpuRssKb: gpu ? rssKb(gpu.id) : null, rendererRssKb: renderer2.reduce((a, p) => a + (rssKb(p.id) || 0), 0),
      gpuNvidiaMib: gpu ? nvidiaMib(gpu.id) : null,
    };
    const abzug = await speicherabzug(browser).catch((f) => ({ je: { fehler: f.message }, tief: null }));
    ergebnis.speicher.zuteiler = abzug.je;
    ergebnis.speicher.zuteilerTief = abzug.tief;
    return ergebnis;
  } finally {
    await browser.close();
  }
}

// ------------------------------------------------------------------ Ablauf

const ergebnis = { zeit, argv, wiederholungen: WDH, dichte: DICHTE, browser: {}, bundle: null, kern: null };

const alle = teile.has('browser') || teile.has('bundle') ? apps() : [];
if (teile.has('bundle')) {
  log('Bundle …');
  ergebnis.bundle = bundleMessen(alle[0].ordner);
}

if (teile.has('browser')) {
  const server = [];
  for (const [i, a] of alle.entries()) {
    a.basis = `http://127.0.0.1:${PORT + i}`;
    server.push(await starteVite({ port: PORT + i, cwd: APP, argumente: ['preview', '--outDir', a.ordner] }));
  }
  try {
    for (const grafik of grafiken) {
      for (const drossel of drosseln) {
        for (const szene of szenenNamen) {
          const schluessel = `${szene}|${grafik}|x${drossel}`;
          const je = Object.fromEntries(alle.map((a) => [a.name, []]));
          for (let w = 0; w < WDH + (MIT_PROFIL ? 1 : 0); w++) {
            const profil = MIT_PROFIL && w === WDH;
            // abwechselnd: in jeder Wiederholung eine andere App zuerst
            const reihe = alle.map((_, i) => alle[(i + w) % alle.length]);
            for (const a of reihe) {
              log(`${schluessel} ${a.name} ${profil ? 'Profil' : `${w + 1}/${WDH}`}`);
              try {
                je[a.name].push({ profil, ...(await lauf(a, a.basis, szene, grafik, drossel, { profil })) });
              } catch (f) {
                log(`  gescheitert: ${f.message.split('\n')[0]}`);
                je[a.name].push({ profil, abbruch: f.message.split('\n')[0] });
              }
            }
          }
          ergebnis.browser[schluessel] = Object.fromEntries(alle.map((a) => [a.name, zusammenfassen(je[a.name], a.ordner)]));
          schreiben();
        }
      }
    }
  } finally {
    for (const s of server) s.beenden();
  }
}

if (teile.has('kern')) {
  log('Kern …');
  ergebnis.kern = await kernMessen({ wurzel: WURZEL, ausgabe: join(AUSGABE, 'profile'), wiederholungen: WDH });
}
schreiben();
log(`\nErgebnis: ${AUSGABE}/ergebnis.json und tabelle.txt`);

/** Läufe einer Szene → Statistik je Kennzahl und Schritt; Profile zur Eigenzeit je Funktion verdichtet. */
function zusammenfassen(laeufe, distOrdner) {
  const gemessen = laeufe.filter((l) => !l.profil && !l.abbruch);
  const profiliert = laeufe.find((l) => l.profil && !l.abbruch);
  const schritte = {};
  // Schritte und Kennzahlen aus dem ersten Lauf (mit `--wiederholungen 0` aus dem Profillauf)
  const muster = gemessen[0] ?? profiliert;
  for (const name of Object.keys(muster?.schritte ?? {})) {
    const kennzahlen = Object.keys(muster.schritte[name]).filter((k) => typeof muster.schritte[name][k] === 'number' || muster.schritte[name][k] === null);
    schritte[name] = Object.fromEntries(kennzahlen.map((k) => [k, statistik(gemessen.map((l) => l.schritte[name]?.[k]))]));
    const nie = gemessen.filter((l) => l.schritte[name]?.stillMs === null).length;
    if (nie) schritte[name].nieStill = nie;
    const p = profiliert?.schritte[name]?.profil;
    if (p?.cpuprofile) {
      const e = eigenzeiten(p.cpuprofile, { distOrdner, wurzel: WURZEL });
      schritte[name].eigenzeit = { ...e, funktionen: e.funktionen.slice(0, 25), dateien: e.dateien.slice(0, 15) };
    }
    if (p?.spur) schritte[name].spur = spurAuswerten(p.spur, { distOrdner, wurzel: WURZEL });
  }
  const speicher = {};
  for (const k of Object.keys(gemessen[0]?.speicher ?? {})) {
    if (typeof gemessen[0].speicher[k] === 'number') speicher[k] = statistik(gemessen.map((l) => l.speicher[k]));
  }
  speicher.groessteTexturen = gemessen[0]?.speicher.groessteTexturen;
  speicher.zuteiler = gemessen[0]?.speicher.zuteiler;
  // tiefe Ebenen (Zahl und Bytes je Art, ab 256 KB): nur im JSON, zum Nachsehen, wer den Speicher hält
  speicher.zuteilerTief = gemessen[0]?.speicher.zuteilerTief;
  const netz = gemessen[0]?.netz ? {
    stufe1Bytes: statistik(gemessen.map((l) => l.netz.stufe1Bytes)), stufe2Bytes: statistik(gemessen.map((l) => l.netz.stufe2Bytes)),
    jeArt: gemessen[0].netz.jeArt, doppelt: gemessen[0].netz.doppelt, dateien: gemessen[0].netz.dateien, liste: gemessen[0].netz.liste,
  } : undefined;
  // Profil über alle Schritte der Szene
  const alleProfile = Object.values(profiliert?.schritte ?? {}).map((s) => s.profil?.cpuprofile).filter(Boolean);
  const gesamt = alleProfile.length ? eigenzeitenVereinen(alleProfile.map((p) => eigenzeiten(p, { distOrdner, wurzel: WURZEL }))) : null;
  return {
    renderer: gemessen[0]?.renderer, abbrueche: laeufe.filter((l) => l.abbruch).map((l) => l.abbruch),
    fehler: [...new Set(laeufe.flatMap((l) => l.fehler ?? []))].slice(0, 5),
    schritte, speicher, netz,
    eigenzeit: gesamt ? { ...gesamt, funktionen: gesamt.funktionen.slice(0, 40), dateien: gesamt.dateien.slice(0, 20) } : null,
  };
}

function schreiben() {
  writeFileSync(join(AUSGABE, 'ergebnis.json'), JSON.stringify(ergebnis, null, 1));
  writeFileSync(join(AUSGABE, 'tabelle.txt'), text(ergebnis));
}

/** Lesbare Tabellen: je Szene und Einstellung die Schritte, der Speicher, die teuersten Funktionen. */
function text(e) {
  const t = [`Leistungsmessung ${e.zeit} (${e.wiederholungen} Wiederholungen, Median ± halber Quartilsabstand, Spanne)`, ''];
  for (const [schluessel, jeApp] of Object.entries(e.browser)) {
    t.push(`== ${schluessel}`);
    const zeilen = [];
    for (const [app, a] of Object.entries(jeApp)) {
      if (a.abbrueche.length) t.push(`  ${app}: ${a.abbrueche.length} Abbrüche: ${a.abbrueche[0]}`);
      for (const [name, s] of Object.entries(a.schritte)) {
        const zeit = s.dauerMs ? '(fest)' : alsText(s.stillMs ?? s.bereitMs);
        zeilen.push([app, name, s.bereitMs ? alsText(s.bereitMs) : s.fertigMs ? `fertig ${alsText(s.fertigMs)}` : '–', zeit + (s.nieStill ? ` [${s.nieStill}× nie still]` : ''),
          alsText(s.skriptMs), alsText(s.layoutMs), alsText(s.stilMs), alsText(s.langeAufgabenMs), alsText(s.rafBilderJeS, '/s', 1), alsText(s.zeichenaufrufe, '')]);
      }
    }
    t.push(tabelle(['App', 'Schritt', 'bereit', 'still', 'Skript', 'Layout', 'Stil', 'lange Aufg.', 'Bilder m. Skript', 'GL-Aufrufe'], zeilen));
    for (const [app, a] of Object.entries(jeApp)) {
      const sp = a.speicher;
      if (sp.texturBytes) {
        t.push(`  Speicher ${app}: WebGL ${sp.glKontexte?.median} Kontext(e), Texturen ${mb(sp.texturBytes.median)} (${sp.texturen.median}), Puffer ${mb(sp.pufferBytes.median)}, Zeichenpuffer ~${mb(sp.zeichenpufferBytes.median)}; `
          + `2D-Leinwände ${sp.leinwaende2d.median} (${mb(sp.leinwand2dBytes.median)}, ${sp.leinwaende2dImDokument.median} im Dokument); Blob-URLs ${sp.blobUrls.median} (${mb(sp.blobBytes.median)}); `
          + `JS-Heap ${mb(sp.jsHeap.median)}; GPU-Prozess RSS ${sp.gpuRssKb ? mb(sp.gpuRssKb.median * 1024) : '–'}${sp.gpuNvidiaMib ? `, nvidia-smi ${sp.gpuNvidiaMib.median} MiB` : ''}`);
      }
      if (sp.zuteiler && !sp.zuteiler.fehler) {
        for (const [prozess, z] of Object.entries(sp.zuteiler)) {
          const oben = Object.entries(z).filter(([n]) => !n.includes('/'));
          const summe = oben.reduce((x, [, y]) => x + y, 0);
          const gross = oben.sort((x, y) => y[1] - x[1]).slice(0, 6).map(([n, b]) => {
            const unter = Object.entries(z).filter(([u]) => u.startsWith(`${n}/`)).sort((x, y) => y[1] - x[1]).slice(0, 3);
            return `${n} ${mb(b)}${unter.length ? ` (${unter.map(([u, ub]) => `${u.slice(n.length + 1)} ${mb(ub)}`).join(', ')})` : ''}`;
          }).join(', ');
          t.push(`  Zuteiler ${app}/${prozess}: ${mb(summe)} = ${gross}`);
        }
      }
      if (a.netz) t.push(`  Netz ${app}: Stufe 1 ${mb(a.netz.stufe1Bytes.median)}, Stufe 2 ${mb(a.netz.stufe2Bytes.median)}, ${a.netz.dateien} Dateien, ${a.netz.doppelt} doppelt`);
      for (const [name, s] of Object.entries(a.schritte)) {
        if (s.spur) {
          const b = s.spur.bereiche, g = s.spur.hauptthreadMs || 1;
          t.push(`  Spur ${app}/${name}: Hauptthread ${Math.round(g)} ms = Skript ${prozent(b.skript / g)}, Stil ${prozent(b.stil / g)}, Layout ${prozent(b.layout / g)}, Zeichnen ${prozent(b.zeichnen / g)}, sonst ${prozent(b.sonstiges / g)}; `
            + `GPU-Prozess ${Math.round(s.spur.gpuMs)} ms, Raster ${Math.round(s.spur.rasterMs)} ms; ${s.spur.bilder} Bilder; lange Aufgaben ${s.spur.langeAufgaben.n} (${Math.round(s.spur.langeAufgaben.summeMs)} ms, max ${Math.round(s.spur.langeAufgaben.maxMs)}); `
            + `erzwungene Layouts ${s.spur.erzwungen.n} (${Math.round(s.spur.erzwungen.ms)} ms)`);
          t.push(`      sonstiges: ${s.spur.sonstige.map((x) => `${x.name} ${Math.round(x.ms)} ms`).join(', ')}`);
          for (const o of s.spur.erzwungen.orte.slice(0, 3)) t.push(`      erzwungen: ${o.art} ${o.n}× ${Math.round(o.ms)} ms ${o.ort}`);
        }
      }
      if (a.eigenzeit) {
        const ez = a.eigenzeit;
        t.push(`  Eigenzeit ${app} (Profillauf, alle Schritte): Skript ${Math.round(ez.skriptMs)} ms, Browser intern ${Math.round(ez.programmMs)} ms, GC ${Math.round(ez.gcMs)} ms`);
        t.push(tabelle(['  Anteil', 'ms', 'Funktion', 'Ort'], ez.funktionen.slice(0, 15).map((f) => [`  ${prozent(f.anteil)}`, Math.round(f.ms), f.funktion, f.ort])));
      }
    }
    t.push('');
  }
  if (e.bundle) t.push(e.bundle.text, '');
  if (e.kern) t.push(e.kern.text, '');
  return t.join('\n');
}
