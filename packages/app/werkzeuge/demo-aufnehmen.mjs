/**
 * Bildschirmfotos der Demo der Darstellung (packages/darstellung/demo/) nach packages/app/screenshots/demo/ (nur lokal,
 * Fotos werden nicht versioniert),
 * mit der Grafikkarte über CDP. Die Demo zeichnet wie das Spiel (Papiertheater, ADR 0015).
 *
 *   node packages/app/werkzeuge/demo-aufnehmen.mjs [--nur <name,…>]
 *
 * Umgebung: WURZEL (Repository bzw. Arbeitskopie, deren Demo gezeigt wird; Standard dieses Repository), ZIEL,
 * PORT (Vite-Server der Demo, Standard 4281), CDP_PORT (Standard 9491), GRAFIK (siehe cdp.mjs).
 * Jede Seite meldet `data-fertig="1"` am <body>, wenn alles gezeichnet ist; aufgenommen wird die ganze Seite.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { starteBrowser, starteVite } from './cdp.mjs';

const hier = dirname(fileURLToPath(import.meta.url));
const wurzel = resolve(process.env.WURZEL ?? join(hier, '..', '..', '..'));
const ziel = process.env.ZIEL ?? join(hier, '..', 'screenshots', 'demo');
const port = Number(process.env.PORT ?? 4281);
const argumente = process.argv.slice(2);
const nur = argumente.includes('--nur') ? argumente[argumente.indexOf('--nur') + 1].split(',') : null;

/** Name → Seite und Parameter, Fensterbreite (die Höhe folgt der Seite). */
const SEITEN = [
  ['baukasten', 'index.html?nur=baukasten&art=glutdrache', 1400],
  ['galerie', 'index.html?nur=galerie', 1400],
  ['gelege', 'index.html?nur=gelege&art=glutdrache', 1400],
  ['grenzfaelle', 'index.html?nur=proben', 1500],
  ['posen', 'posen.html?nur=posen', 2300],
  ['posen-nah', 'posen.html?nur=posen&arten=glutdrache,lindwurm&massstab=0.6', 2600],
  ['posen-individuen', 'posen.html?nur=individuen', 2400],
  ['eier', 'posen.html?nur=eier', 1700],
  ['portraets', 'posen.html?nur=portraets', 1900],
  ['flug-alle', 'posen.html?nur=animation&pose=fliegend', 3000],
  ['lauf-alle', 'posen.html?nur=animation&pose=laufend', 3000],
  ['flug-glutdrache', 'posen.html?nur=animation&art=glutdrache&pose=fliegend&massstab=1&spalten=3', 2100],
  ['raum', 'posen.html?nur=raum', 1700],
  ['boxtuer', 'posen.html?nur=boxtuer', 1500],
  ['vergleich-konzept', 'posen.html?nur=vergleich', 2200],
  // Bänderkampf (ADR 0028); für den Auftraggeber: ZIEL=packages/app/screenshots/kampf-bewegungen
  ['kampf-ansagen', 'kampf.html?nur=ansagen', 1900],
  ['kampf-fein', 'kampf.html?nur=fein', 2600],
  ...['funkendrache', 'glutdrache', 'wyvern', 'lindwurm', 'himmelsdrache'].map((art) => [`kampf-ablauf-${art}`, `kampf.html?nur=ablauf&art=${art}`, 2400]),
  ['kampf-baender', 'kampf.html?nur=baender', 2900],
  ['kampf-leistung', 'kampf.html?nur=leistung', 1400],
  ['kampf-paar-funkendrache-lindwurm', 'kampf.html?nur=paar&links=funkendrache&rechts=lindwurm', 2900],
  ['kampf-paar-glutdrache-wyvern', 'kampf.html?nur=paar&links=glutdrache&rechts=wyvern', 2900],
];

mkdirSync(ziel, { recursive: true });
const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));
const server = await starteVite({ port, cwd: wurzel, argumente: ['packages/darstellung'], pfad: '/demo/index.html' });
const b = await starteBrowser({ breite: 1400, hoehe: 900, port: Number(process.env.CDP_PORT ?? 9491) });
console.log(`Grafik: ${b.grafik} (WebGL: ${b.renderer ?? 'keins'})`);
let konsoleFehler = [];
const bericht = [];
try {
  for (const [name, seite, breite] of SEITEN) {
    if (nur && !nur.includes(name)) continue;
    const start = Date.now();
    await b.sende('Emulation.setDeviceMetricsOverride', { width: breite, height: 900, deviceScaleFactor: 1, mobile: false });
    await b.gehe(`http://127.0.0.1:${port}/demo/${seite}`, 800);
    let fertig = false;
    for (let i = 0; i < 240 && !fertig; i++) {
      fertig = await b.auswerten(`document.body.dataset.fertig === '1'`);
      if (!fertig) await warte(250);
    }
    await warte(500);
    const hoehe = await b.auswerten(`Math.ceil(document.documentElement.scrollHeight)`);
    await b.sende('Emulation.setDeviceMetricsOverride', { width: breite, height: hoehe, deviceScaleFactor: 1, mobile: false });
    await warte(400);
    const datei = join(ziel, `${name}.png`);
    await b.foto(datei);
    const dauer = (Date.now() - start) / 1000;
    bericht.push({ name, seite, breite, hoehe, fertig, dauer });
    console.log(`${name.padEnd(20)} ${breite} × ${hoehe}  ${dauer.toFixed(1)} s${fertig ? '' : '  Befund: nicht fertig'}`);
  }
} finally {
  konsoleFehler = b.konsole.filter((k) => /error|Ausnahme/i.test(k));
  if (konsoleFehler.length) console.log('Konsole:', konsoleFehler.slice(0, 10).join('\n'));
  await b.schliessen();
  server.beenden();
}
writeFileSync(join(ziel, 'demo-aufnahmen.json'), JSON.stringify(bericht, null, 1));
// Rückgabe 1, wenn eine Seite nicht fertig gezeichnet wurde oder die Konsole Fehler meldet
process.exitCode = bericht.some((x) => !x.fertig) || konsoleFehler.length ? 1 : 0;
