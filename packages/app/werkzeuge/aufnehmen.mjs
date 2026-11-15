/**
 * Bildschirmfotos aller Räume in allen Ausbaustufen und Jahreszeiten, in Echtzeit mit Grafikkarte (CDP, cdp.mjs).
 * Wird von werkzeuge/aufnehmen.sh aufgerufen (Arbeitskopie, Build, Spielstände); einzeln:
 *
 *   node packages/app/werkzeuge/aufnehmen.mjs [--nur <teil,…>] [--liste]
 *
 * Umgebung: AUSGABE (gebaute App, Pflicht), STAENDE (JSON aus staende.mts, Pflicht für Aufnahmen mit eigenem Stand),
 * ZIEL (Ordner der Fotos, Standard packages/app/screenshots/raeume; fotos_ablegen.py macht daraus WebP), PORT (Vorschau-Server, Standard 4261),
 * CDP_PORT (Standard 9461), GRAFIK (gpu oder swiftshader, Standard gpu), WARTEN_MAX (Sekunden, Standard 90).
 *
 * Jede Aufnahme wartet, bis die Seite fertig gezeichnet ist: Schriften und Bilder geladen, keine Drachenbilder mehr
 * „wird gemalt …“, die Zahl der Papierfiguren (Standbild und Bewegung) ändert sich seit 4 s nicht mehr und der
 * Hauptthread hatte seit 2 s keine lange Aufgabe (Zeichnen der Figuren). Höchstens WARTEN_MAX Sekunden; wer länger
 * braucht, wird als Befund gemeldet und trotzdem aufgenommen.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { starteBrowser } from './cdp.mjs';

const app = join(dirname(fileURLToPath(import.meta.url)), '..');
const ziel = process.env.ZIEL ?? join(app, 'screenshots', 'raeume');
const ausgabe = process.env.AUSGABE;
const port = Number(process.env.PORT ?? 4261);
const wartenMax = Number(process.env.WARTEN_MAX ?? 90);
const argumente = process.argv.slice(2);
const nur = argumente.includes('--nur') ? argumente[argumente.indexOf('--nur') + 1].split(',') : null;

/** Erste Woche jeder Jahreszeit ab dem Vorführstand `ausgebaut` (Woche 16, Herbst; ein Jahr hat 24 Wochen). */
const JAHRESZEITEN = { fruehling: 25, sommer: 31, herbst: 16, winter: 19 };
const BLICKE = { links: 0, mitte: 0.5, rechts: 1 };

/**
 * Aufnahmen: [Name, Adresse] mit Vorführstand (`?demo=…`, src/lib/demo.ts) oder [Name, Adresse, Stand] mit einem
 * Stand aus staende.mts (Adresse dann ohne `demo`). Der Name beginnt mit dem Raum (für --nur).
 */
function aufnahmen(staende) {
  const liste = [];
  const jz = Object.entries(JAHRESZEITEN);
  // Übersicht: 3 Ausbaustufen × 4 Jahreszeiten (alle Gebäude auf derselben Stufe)
  for (const n of [1, 2, 3]) for (const [j, w] of jz) liste.push([`hof-${n}-${j}`, `?demo=ausgebaut&woche=${w}&stufen=stall:${n},labor:${n},bruthaus:${n},kontor:${n}#/hof`]);
  // Stall 1–3: jede Box belegt (alle Arten, Mischling, Jungtiere), einmal fressend, einmal dösend
  const stallBlicke = { 1: ['links'], 2: ['links', 'rechts'], 3: ['links', 'mitte', 'rechts'] };
  for (const n of [1, 2, 3]) for (const v of ['fressen', 'doesen']) for (const b of stallBlicke[n]) liste.push([`stall-${n}-${v}-${b}`, `#/stall?blick=${BLICKE[b]}`, `stall-${n}-${v}`]);
  // Boxansicht: Box mit schlafendem Drachen je Art (aus dem dösenden Steinstall), Nest, Wiese; die Box im Winter
  for (const d of staende['stall-3-doesen']?.drachen ?? []) liste.push([`box-${d.art}${d.alter < 12 ? '-jung' : ''}-schlaf`, `#/box/${d.id}`, 'stall-3-doesen']);
  for (const d of staende['nest']?.drachen ?? []) liste.push(['box-nest-schlaf', `#/box/${d.id}`, 'nest']);
  for (const d of staende['wiese']?.drachen ?? []) liste.push(['box-wiese-schlaf', `#/box/${d.id}`, 'wiese']);
  liste.push(['box-winter', '?demo=ausgebaut&woche=19#/box/D3']);
  // Labor 1–3 mit allen acht Geräten und dem Personal
  for (const n of [1, 2, 3]) liste.push([`labor-${n}`, `?demo=zucht&stufen=labor:${n}#/labor`]);
  // Kontor 1–3 mit vollem Trophäenschrank, je Jahreszeit (Ausblick im Fenster)
  for (const n of [1, 2, 3]) for (const [j, w] of jz) liste.push([`kontor-${n}-${j}`, `?demo=ausgebaut&trophaeen=viele&woche=${w}&stufen=kontor:${n}#/kontor`]);
  // Kontor als Panorama: links (Reserve) und rechts (Bauwinkel), mit aufgerolltem Plan auf dem Bautisch und ohne
  for (const n of [1, 2, 3]) for (const [plan, gold] of [['plan', ''], ['ohne-plan', '&gold=0']]) for (const b of ['links', 'rechts']) {
    liste.push([`kontor-${n}-${plan}-${b}`, `?demo=ausgebaut&trophaeen=viele${gold}&stufen=kontor:${n}#/kontor?blick=${BLICKE[b]}`]);
  }
  // Bruthaus 1–3: Brutbereich und Kinderstube (Panorama), zwei Jungtiere in Stufe 3, Schlüpfling im Nest
  for (const n of [1, 2, 3]) for (const b of ['links', 'rechts']) liste.push([`bruthaus-${n}-${b === 'links' ? 'brut' : 'kinderstube'}`, `?demo=kinderstube&stufen=bruthaus:${n}#/bruthaus?blick=${BLICKE[b]}`]);
  liste.push(['bruthaus-3-zwei-jungtiere', '?demo=jungtiere#/bruthaus?blick=1']);
  liste.push(['bruthaus-schluepfling', '?demo=schlupf#/bruthaus']);
  liste.push(['bruthaus-2-ei', '?demo=ausgebaut#/bruthaus']);
  // Händlerhof: Angebot des Vorführstands und eines mit Lindwurm, Himmelsdrache, Wyvern und Mischling
  for (const b of ['links', 'rechts']) liste.push([`haendlerhof-${b}`, `?demo=ausgebaut#/haendlerhof?blick=${BLICKE[b]}`]);
  for (const b of ['links', 'rechts']) liste.push([`haendlerhof-arten-${b}`, `#/haendlerhof?blick=${BLICKE[b]}`, 'markt']);
  // Lindwurm (Vorführstand `lindwurm`): Händlerhof mit Lindwurm vorn, Lindwurm-Stute an der Boxtür und in der Box,
  // Kriechwyvern in der Kinderstube
  for (const b of ['links', 'rechts']) liste.push([`haendlerhof-lindwurm-${b}`, `?demo=lindwurm#/haendlerhof?blick=${BLICKE[b]}`]);
  liste.push(['stall-lindwurm-rechts', '?demo=lindwurm#/stall?blick=1']);
  liste.push(['box-lindwurm-stehend', '?demo=lindwurm#/box/D114']);
  liste.push(['bruthaus-kriechwyvern', '?demo=lindwurm#/bruthaus?blick=1']);
  // Stadt
  for (const b of ['links', 'mitte', 'rechts']) liste.push([`stadt-${b}`, `?demo=ausgebaut#/stadt?blick=${BLICKE[b]}`]);
  // Fenster, die kein Vorführstand zeigt (die übrigen nimmt werkzeuge/oberflaeche.mjs auf)
  liste.push(['fenster-brief-ehrung', '#/kontor?fenster=brief:ehrung', 'ehrung']);
  return liste;
}

/** Läuft vor jedem Dokument: lange Aufgaben des Hauptthreads mitschreiben. */
const BEOBACHTER = `(() => {
  window.__langeAufgabe = performance.now();
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__langeAufgabe = Math.max(window.__langeAufgabe, e.startTime + e.duration); }).observe({ type: 'longtask', buffered: true }); } catch {}
})()`;

/** Zustand der Seite für das Warten. */
const ZUSTAND = `(() => ({
  schriften: document.fonts.status === 'loaded',
  bilder: [...document.images].every((i) => i.complete),
  gemalt: document.querySelectorAll('.drachenbild .platzhalter').length,
  figuren: document.querySelectorAll('.raumbuehne .objekt.figur').length,
  bewegt: document.querySelectorAll('.raumbuehne canvas.bewegt').length,
  ruhe: performance.now() - window.__langeAufgabe,
  titel: document.title,
  // Befunde: gezeichnete Platzhalter statt Bildern, Platzhalter-Schild, Boxtür ohne echte Pose, Bilder ohne Inhalt
  platzhalter: document.querySelectorAll('.raumbuehne .objekt.requisit.platzhalter, .platzhalter-schild, [data-boxtuer="platzhalter"]').length,
  kaputt: [...document.images].filter((i) => i.complete && !i.naturalWidth).length,
}))()`;

const staende = process.env.STAENDE ? JSON.parse(readFileSync(process.env.STAENDE, 'utf8')) : {};
const liste = aufnahmen(staende).filter(([name]) => !nur || nur.some((x) => name.includes(x)));
if (argumente.includes('--liste')) {
  for (const [name, adresse, stand] of liste) console.log(`${name.padEnd(36)} ${stand ? `[${stand}] ` : ''}${adresse}`);
  process.exit(0);
}
if (!ausgabe) throw new Error('AUSGABE fehlt (Ordner der gebauten App, siehe werkzeuge/aufnehmen.sh)');
mkdirSync(ziel, { recursive: true });

const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));
const server = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--outDir', ausgabe], { cwd: app, stdio: 'ignore', detached: true });
const beenden = () => {
  try {
    process.kill(-server.pid);
  } catch {
    server.kill();
  }
};
for (let i = 0; i < 150; i++) {
  try {
    await fetch(`http://127.0.0.1:${port}/`);
    break;
  } catch {
    await warte(100);
  }
}

const b = await starteBrowser({ breite: 1600, hoehe: 900, port: Number(process.env.CDP_PORT ?? 9461), grafik: process.env.GRAFIK ?? 'gpu' });
const bericht = [];
const beginn = Date.now();
try {
  await b.sende('Page.addScriptToEvaluateOnNewDocument', { source: BEOBACHTER });
  let n = 0;
  for (const [name, adresse, standName] of liste) {
    const start = Date.now();
    let skript = null;
    if (standName) {
      const s = staende[standName];
      if (!s) throw new Error(`Stand „${standName}“ fehlt in STAENDE`);
      // Stand vor dem Laden der App in den Speicher legen (wie ein gespeichertes Spiel), Einstieg überspringen
      skript = (await b.sende('Page.addScriptToEvaluateOnNewDocument', {
        source: `localStorage.setItem('drachengestuet.spielstand.v1', ${JSON.stringify(s.stand)}); localStorage.setItem('drachengestuet.einstieg-gesehen.v2', '1');`,
      })).identifier;
    }
    const [suche, hash] = adresse.split('#');
    const trenner = suche ? '&' : '?';
    await b.gehe(`http://127.0.0.1:${port}/${suche}${trenner}lauf=${++n}#${hash}`, 1500);
    if (skript) await b.sende('Page.removeScriptToEvaluateOnNewDocument', { identifier: skript });
    let z = null, stabilSeit = Date.now(), vorher = '';
    while ((Date.now() - start) / 1000 < wartenMax) {
      z = await b.auswerten(ZUSTAND);
      const zeichen = `${z.figuren}/${z.bewegt}/${z.gemalt}`;
      if (zeichen !== vorher) {
        vorher = zeichen;
        stabilSeit = Date.now();
      }
      if (z.schriften && z.bilder && !z.gemalt && Date.now() - stabilSeit > 4000 && z.ruhe > 2000) break;
      await warte(250);
    }
    const dauer = (Date.now() - start) / 1000;
    const fertig = dauer < wartenMax;
    await warte(300);
    const datei = join(ziel, `${name}.jpg`);
    await b.foto(datei);
    bericht.push({ name, adresse, stand: standName ?? null, dauer: Math.round(dauer * 10) / 10, fertig, figuren: z?.figuren, bewegt: z?.bewegt, platzhalter: z?.platzhalter, kaputt: z?.kaputt, titel: z?.titel });
    const befund = [fertig ? '' : 'nicht fertig gezeichnet', z?.platzhalter ? `${z.platzhalter} Platzhalter` : '', z?.kaputt ? `${z.kaputt} Bilder ohne Inhalt` : ''].filter(Boolean);
    console.log(`${name.padEnd(36)} ${dauer.toFixed(1).padStart(5)} s  Figuren ${z?.figuren ?? '?'} (bewegt ${z?.bewegt ?? '?'})${befund.length ? `  Befund: ${befund.join(', ')}` : ''}  ${z?.titel ?? ''}`);
  }
} finally {
  const konsole = b.konsole.filter((k) => !/Download the Svelte|GPU stall|WebGL|debug:/.test(k));
  if (konsole.length) console.log('Konsole:', konsole.slice(0, 15).join('\n'));
  await b.schliessen();
  beenden();
}
writeFileSync(join(ziel, 'aufnahmen.json'), JSON.stringify(bericht, null, 1));
console.log(`${bericht.length} Aufnahmen in ${((Date.now() - beginn) / 1000).toFixed(0)} s → ${ziel}`);
