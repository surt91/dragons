/**
 * Durchspiel-Test im echten Browser (headless Chromium über CDP, echte Maus- und Tastaturereignisse):
 * neues Spiel → Einstieg → Übersicht (Hover, Statuszeile, Klick) → Stall (Namensschild, Trog, Tür, Drache) →
 * Bruthaus (Ei-Fenster, Brutpflege) → zwei Wochen beenden (Wochenbrief) → Schlüpfling benennen → Stadt (Anschlagbrett
 * mit Startaussicht) → Händlerhof (über das Gehege) → Tastatur (Tab, H, Esc, 1–6).
 *
 * Aufruf (im Wurzelverzeichnis, nach `npm run -w packages/app build`):
 *   node packages/app/werkzeuge/durchspielen.mjs [--fotos]
 * Mit `--fotos` landen Zwischenstände in packages/app/screenshots/durchspiel-*.jpg.
 */
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { starteBrowser } from './cdp.mjs';

const app = join(dirname(fileURLToPath(import.meta.url)), '..');
const fotos = process.argv.includes('--fotos');
const port = 4191;
const server = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: app, stdio: 'ignore' });
const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));
for (let i = 0; i < 100; i++) {
  try {
    await fetch(`http://127.0.0.1:${port}/`);
    break;
  } catch {
    await warte(100);
  }
}

const b = await starteBrowser({ port: 9334 });
let fehler = 0;
function pruefe(bedingung, text) {
  console.log(`${bedingung ? 'ok  ' : 'FEHL'} ${text}`);
  if (!bedingung) fehler++;
}
const status = () => b.auswerten(`document.querySelector('.statuszeile')?.textContent.trim() ?? ''`);
const hash = () => b.auswerten('location.hash');
const fensterTitel = () => b.auswerten(`document.querySelector('.fensterschicht [data-fenstertitel]')?.textContent.trim() ?? null`);
/** Bühnenpunkt (Bühnenpixel) → Bildschirmpunkt. */
async function bildschirm(x, y) {
  return b.auswerten(`(() => { const r = document.querySelector('.raumbuehne').getBoundingClientRect(); return [r.left + ${x} / 1600 * r.width, r.top + ${y} / 900 * r.height]; })()`);
}
async function klickeBuehne(x, y) {
  const [sx, sy] = await bildschirm(x, y);
  await b.klick(sx, sy);
}
async function ueber(x, y) {
  const [sx, sy] = await bildschirm(x, y);
  await b.maus(sx - 3, sy);
  await b.maus(sx, sy);
  await warte(150);
}
/** Knopf mit Text (im Fenster oder in der Leiste) per echtem Klick. */
async function klickeKnopf(text) {
  const p = await b.auswerten(`(() => { const k = [...document.querySelectorAll('.fensterschicht button'), ...document.querySelectorAll('button')].find((x) => x.textContent.includes(${JSON.stringify(text)}) && !x.disabled && x.offsetParent); if (!k) return null; const r = k.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  if (!p) return false;
  await b.klick(p[0], p[1]);
  return true;
}
/** Sucht im Rahmen eines Objekts einen Punkt, an dem die Statuszeile `text` zeigt (Alphamaske!), in Bühnenpixeln. */
async function treffer(id, text) {
  const r = await b.auswerten(`(() => { const o = document.querySelector('.raumbuehne [data-id=${JSON.stringify(id)}]'); const bu = document.querySelector('.raumbuehne').getBoundingClientRect(); if (!o) return null; const r = o.getBoundingClientRect(); return [(r.left - bu.left) / bu.width * 1600, (r.top - bu.top) / bu.height * 900, r.width / bu.width * 1600, r.height / bu.height * 900]; })()`);
  if (!r) return null;
  for (const fy of [0.6, 0.5, 0.7, 0.4, 0.8, 0.3]) {
    for (const fx of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8]) {
      const p = [r[0] + fx * r[2], r[1] + fy * r[3]];
      await ueber(p[0], p[1]);
      if ((await status()).includes(text)) return p;
    }
  }
  return null;
}
const foto = async (name) => fotos && b.foto(join(app, 'screenshots', `durchspiel-${name}.jpg`));

try {
  await b.gehe(`http://127.0.0.1:${port}/#/hof`, 5000);
  pruefe((await fensterTitel())?.startsWith('Willkommen'), 'Einstieg erscheint beim ersten Spiel');
  await foto('1-einstieg');
  pruefe(await klickeKnopf('Verstanden'), 'Einstieg schließen');
  pruefe((await fensterTitel()) === null, 'kein Fenster mehr offen');

  // Übersicht: Hover über dem Stall → Statuszeile und Hervorhebung
  await ueber(1029, 540);
  pruefe((await status()).includes('Holzstall'), `Statuszeile beim Stall: „${await status()}“`);
  pruefe(await b.auswerten(`!!document.querySelector('.objekt.aktiv[data-id="gebaeude-stall"]')`), 'Stall ist hervorgehoben');
  pruefe((await b.auswerten(`document.querySelector('.raumbuehne').dataset.zeiger`)) === 'gehen', 'Mauszeiger „Raum wechseln“');
  await foto('2-hover-stall');
  await klickeBuehne(1029, 540);
  await warte(1500);
  pruefe((await hash()) === '#/stall', 'Klick auf den Stall betritt ihn');
  // die Drachen rendert WebGL (SwiftShader) nacheinander: bis zu 8 s auf beide warten
  for (let i = 0; i < 16 && (await b.auswerten(`document.querySelectorAll('.objekt.figur.drache').length`)) < 2; i++) await warte(500);
  pruefe((await b.auswerten(`document.querySelectorAll('.objekt.figur.drache').length`)) === 2, 'im Stall stehen die zwei Gründer');

  // Stall von vorn: gemaltes Namensschild mit Gravur, Trog an der Tür, Hover auf die Halbtür nennt die Box
  pruefe(await b.auswerten(`!!document.querySelector('.objekt.bild-objekt[data-id="schild-1"] .beschriftung.gravur')`), 'gemaltes Namensschild an der ersten Box');
  pruefe(await b.auswerten(`!!document.querySelector('.objekt.bild-objekt[data-id="trog-1"]')`), 'Trog hängt an der ersten Tür');
  await ueber(400, 700);
  pruefe((await status()).startsWith('Box von'), `Statuszeile an der Halbtür: „${await status()}“`);
  const posen = await b.auswerten(`[...document.querySelectorAll('.objekt.figur.drache[data-boxtuer]')].map((o) => o.dataset.boxtuer).join(',')`);
  pruefe(posen === 'pose,pose', `Drachen in der Boxtür-Pose der Darstellung (${posen})`);

  // Hover auf einen Drachen, Klick → Boxansicht
  const drache = await b.auswerten(`document.querySelector('.objekt.figur.drache')?.dataset.id`);
  const mitte = await treffer(drache, 'Box betreten');
  pruefe(mitte !== null, `Statuszeile beim Drachen: „${await status()}“`);
  await klickeBuehne(mitte[0], mitte[1]);
  await warte(1500);
  pruefe((await hash()).startsWith('#/box/'), 'Klick auf den Drachen öffnet die Boxansicht');
  const ball = await treffer('ball', 'spielen');
  await klickeBuehne(ball[0], ball[1]);
  await warte(500);
  pruefe((await fensterTitel())?.startsWith('Zuwendung'), 'Ball öffnet die Zuwendung');
  pruefe(await klickeKnopf('Einplanen'), 'Tagewerk einplanen');
  pruefe((await b.auswerten(`document.querySelectorAll('.tagewerke i.verplant').length`)) === 1, 'Leiste zeigt ein verplantes Tagewerk');
  await b.taste('Escape');
  pruefe((await fensterTitel()) === null, 'Esc schließt das Fenster');

  // Bruthaus über die Tastatur (3), Ei anklicken
  await b.taste('3');
  await warte(1500);
  pruefe((await hash()) === '#/bruthaus', 'Taste 3 führt ins Bruthaus');
  await warte(1500);
  const ei = await b.auswerten(`document.querySelector('.objekt.figur.ei')?.dataset.id`);
  pruefe(!!ei, 'das erste Ei liegt im Nest');
  const eiMitte = await treffer(ei, 'Ei von');
  await klickeBuehne(eiMitte[0], eiMitte[1]);
  await warte(600);
  pruefe((await fensterTitel())?.startsWith('Ei von'), 'Klick auf das Ei öffnet das Ei-Fenster');
  await foto('3-ei-fenster');
  pruefe(await klickeKnopf('Brutpflege'), 'Brutpflege einplanen');
  await b.taste('Escape');

  // zwei Wochen: Wochenbrief, Schlupf, Namensgebung
  pruefe(await klickeKnopf('Woche beenden'), 'Woche beenden (1)');
  await warte(1500);
  pruefe((await fensterTitel())?.startsWith('Bericht zur Woche'), `Wochenbrief erscheint: „${await fensterTitel()}“`);
  await klickeKnopf('Weglegen');
  await klickeKnopf('Woche beenden');
  await warte(1500);
  await foto('4-wochenbrief');
  pruefe(await klickeKnopf('Namen geben'), 'Wochenbrief bietet die Namensgebung an');
  await warte(400);
  pruefe((await fensterTitel()) === 'Namen geben', 'Namensfenster offen');
  await b.sende('Input.insertText', { text: 'Glimmer' });
  await warte(200);
  pruefe(await klickeKnopf('Namen geben'), 'Namen bestätigen');
  await warte(400);
  await b.taste('Escape');
  await warte(1500);
  pruefe((await b.auswerten(`[...document.querySelectorAll('.schild')].some((s) => s.textContent.includes('Glimmer'))`)), 'Schild im Bruthaus zeigt den neuen Namen');
  await foto('5-schluepfling');

  // Stadt: Anschlagbrett über die Fläche
  await b.taste('6');
  await warte(1800);
  pruefe((await hash()) === '#/stadt', 'Taste 6 führt in die Stadt');
  // Anschlagbrett liegt im Markt-Panorama rechts (x 1548–1822): hinscrollen, dann auf ein Plakat klicken
  for (let i = 0; i < 8; i++) {
    await b.taste('ArrowRight');
    await warte(120);
  }
  await warte(500);
  const plakat = await b.auswerten(`(() => { const e = document.querySelector('.raumbuehne [data-id^="plakat-"]'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  if (plakat) await b.klick(plakat[0], plakat[1]);
  await warte(500);
  pruefe((await fensterTitel()) === 'Anschlagbrett', 'Anschlagbrett öffnet sich');
  pruefe(await b.auswerten(`!!document.querySelector('.fensterschicht .aussicht .einschaetzung') || document.querySelector('.fensterschicht')?.textContent.includes('keine Wettbewerbe')`),
    'Anschlagbrett zeigt vor der Nennung Gegnerfeld und Einschätzung');
  await b.taste('Escape');

  // Händlerhof: über das leere Gehege links im Markt, angebotene Drachen groß, zurück mit Esc
  for (let i = 0; i < 8; i++) {
    await b.taste('ArrowLeft');
    await warte(120);
  }
  await warte(500);
  pruefe((await b.auswerten(`document.querySelectorAll('.raumbuehne .objekt.figur.drache').length`)) === 0, 'auf der Stadt-Übersicht stehen keine winzigen Drachen');
  await ueber(300, 760);
  pruefe((await status()).includes('Händlerhof') || (await status()).includes('Gehege'), `Statuszeile am Gehege: „${await status()}“`);
  await klickeBuehne(300, 760);
  await warte(1500);
  pruefe((await hash()) === '#/haendlerhof', 'Klick auf das Gehege betritt den Händlerhof');
  const rieke = await treffer('haendlerin', 'Rieke');
  pruefe(rieke !== null, `Statuszeile bei der Händlerin: „${await status()}“`);
  const angebot = Number(/(\d+) Drachen? im Angebot/.exec(await status())?.[1] ?? 0);
  for (let i = 0; i < 20 && (await b.auswerten(`document.querySelectorAll('.objekt.figur.drache').length`)) < Math.min(4, angebot); i++) await warte(500);
  pruefe((await b.auswerten(`document.querySelectorAll('.objekt.figur.drache').length`)) === Math.min(4, angebot), `im Gehege stehen die ${angebot} angebotenen Drachen`);
  await b.taste('Escape');
  await warte(1500);
  pruefe((await hash()) === '#/stadt', 'Esc führt vom Händlerhof zurück auf den Markt');

  // Tastatur: Tab auf den ersten Hotspot, H hebt alle hervor
  await b.auswerten(`document.activeElement?.blur()`);
  await b.taste('Tab', 'Tab');
  await b.taste('Tab', 'Tab');
  const fokus = await b.auswerten(`document.activeElement?.closest('.hotspot-liste, .leiste') ? document.activeElement.textContent.trim() : ''`);
  pruefe(fokus.length > 0, `Tab erreicht Bedienelemente: „${fokus.slice(0, 60)}“`);
  await b.taste('h');
  pruefe(await b.auswerten(`document.querySelector('.raumbuehne').classList.contains('alle-zeigen')`), 'Taste H hebt alle Hotspots hervor');
  await foto('6-hotspots');
  await b.taste('h');
  await b.taste('Escape');
  await warte(1500);
  pruefe((await hash()) === '#/hof', 'Esc führt aus der Stadt zur Übersicht');
} catch (e) {
  fehler++;
  console.log('FEHL', e.message);
}
const meldungen = b.konsole.filter((z) => /error|Ausnahme/i.test(z));
pruefe(meldungen.length === 0, `keine Fehler in der Konsole${meldungen.length ? `: ${meldungen.join(' | ')}` : ''}`);
await b.schliessen();
server.kill();
console.log(fehler ? `${fehler} Prüfungen fehlgeschlagen` : 'Durchspiel-Test: alles grün');
process.exit(fehler ? 1 : 0);
