/**
 * Bildschirmfotos und Messläufe der Fensterarten-Proben über das Chrome-DevTools-Protokoll (Node ≥ 22, ohne
 * Abhängigkeiten; Vorbild packages/app/werkzeuge/cdp.mjs). Anders als `chromium --screenshot/--dump-dom` hat hier jeder
 * Lauf genau die verlangte Fenstergröße, sodass Messung und Bild dieselbe Lage haben.
 *
 * Aufruf (von fensterarten.py): node aufnehmen.mjs auftraege.json ergebnis.json
 * auftraege.json: [{ "url": "file://…", "breite": 1280, "hoehe": 720 | "auto", "bild": "/pfad.png" | null, "messen": true|false }]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));
const [, , auftragDatei, ergebnisDatei] = process.argv;
const auftraege = JSON.parse(readFileSync(auftragDatei, 'utf8'));
const port = 9400 + Math.floor(Math.random() * 400);
const profil = mkdtempSync(join(tmpdir(), 'fensterarten-cdp-'));
const prozess = spawn('chromium', [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--allow-file-access-from-files',
  `--user-data-dir=${profil}`, `--remote-debugging-port=${port}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });

let ziele = null;
for (let i = 0; i < 150 && !ziele; i++) {
  await warte(100);
  try {
    ziele = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  } catch {
    ziele = null;
  }
}
const ws = new WebSocket(ziele.find((z) => z.type === 'page').webSocketDebuggerUrl);
await new Promise((ok, fehler) => { ws.onopen = ok; ws.onerror = fehler; });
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
  } else if (m.method === 'Runtime.exceptionThrown') {
    konsole.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  }
};
const sende = (method, params = {}) => new Promise((ok, fehler) => {
  const id = ++n;
  offen.set(id, { ok, fehler });
  ws.send(JSON.stringify({ id, method, params }));
});
await sende('Runtime.enable');
await sende('Page.enable');

const ergebnis = [];
for (const a of auftraege) {
  await sende('Emulation.setDeviceMetricsOverride', { width: a.breite, height: a.hoehe === 'auto' ? 720 : a.hoehe, deviceScaleFactor: 1, mobile: false });
  await sende('Page.navigate', { url: a.url });
  // warten, bis Schriften, Bilder und das Skript der Probe fertig sind
  for (let i = 0; i < 100; i++) {
    await warte(100);
    const r = await sende('Runtime.evaluate', { expression: 'document.readyState === "complete" && document.body?.dataset.fertig === "ja"', returnByValue: true });
    if (r.result.value) break;
  }
  await warte(150);
  if (a.hoehe === 'auto') {
    const r = await sende('Runtime.evaluate', { expression: 'document.documentElement.scrollHeight', returnByValue: true });
    await sende('Emulation.setDeviceMetricsOverride', { width: a.breite, height: r.result.value, deviceScaleFactor: 1, mobile: false });
    await warte(300);
  }
  let messung = null;
  if (a.messen) {
    const r = await sende('Runtime.evaluate', { expression: 'JSON.stringify(messen())', returnByValue: true });
    messung = r.result.value ? JSON.parse(r.result.value) : null;
  }
  if (a.bild) {
    const r = await sende('Page.captureScreenshot', { format: 'png' });
    writeFileSync(a.bild, Buffer.from(r.data, 'base64'));
  }
  ergebnis.push({ url: a.url, messung, fehler: konsole.splice(0) });
}
writeFileSync(ergebnisDatei, JSON.stringify(ergebnis));
ws.close();
prozess.kill();
await warte(200);
rmSync(profil, { recursive: true, force: true });
