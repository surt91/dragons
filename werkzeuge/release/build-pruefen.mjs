/**
 * Prüft den fertigen Build der veröffentlichten Fassung: Ist nur drin, was hineingehört, und bleibt der Start schlank?
 * Läuft am Ende von `npm run -w packages/app build:release`, also auch in der CI und vor jedem Release (ADR 0057).
 *
 *   node werkzeuge/release/build-pruefen.mjs [Ordner]     Standard: packages/app/dist
 *
 * Entwicklerteile fängt schon der Build ab (`ohneEntwicklerhilfen`, packages/app/vite.config.ts); wie viel das Vorladen
 * im Hintergrund holt, begrenzt packages/app/test/vorladen.test.ts.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

/**
 * Dateiarten, die das Spiel lädt, dazu Manifest und Symbole für den Startbildschirm, Service Worker und Dateiliste (ADR 0069); alles andere (Spielstände,
 * Source-Maps, Herkunftsdateien) ist ein Versehen.
 */
const ERLAUBT = /^(index\.html|app\.webmanifest|symbol-\d+\.png|sw\.js|dateien\.json|assets\/[^/]+\.(js|css|webp|png|woff2|opus))$/;

/** Was in Skripten, Stilblättern und index.html nichts verloren hat. */
const VERBOTEN = [
  ['Herkunft aus der Bildpipeline', /werkzeuge\/raeume\//],
  ['Pfad eines Entwicklerrechners', /\/home\/[a-z]/],
  ['Verweis auf eine Source-Map', /sourceMappingURL=/],
  ['vorbereitete Spielstände', /spielstaende\//],
];

/** Obergrenzen in kB mit etwas Luft über dem Stand vom 2026-12-28. Reißt eine: erst nachsehen, was dazukam, dann anheben. */
export const GRENZEN = { startGzip: 900, worker: 20 };

const kB = (bytes) => Math.round(bytes / 1000);

/** `dateien`: Name (mit `/`) → Inhalt als Buffer. Liefert die Verstöße als Sätze, leer heißt in Ordnung. */
export function pruefe(dateien) {
  const fehler = [];
  const namen = [...dateien.keys()];
  for (const n of namen) if (!ERLAUBT.test(n)) fehler.push(`${n}: gehört nicht in die veröffentlichte Fassung.`);

  const html = dateien.get('index.html')?.toString('utf8');
  if (!html) return [...fehler, 'index.html fehlt.'];
  // Die Größenliste für den Ladebalken nennt jede Datei und zählt deshalb nicht als Verweis
  const texte = new Map([['index.html', html.replace(/<script[^>]*id="dateigroessen"[^>]*>.*?<\/script>/s, '')]]);
  for (const n of namen) if (/\.(js|css|webmanifest)$/.test(n)) texte.set(n, dateien.get(n).toString('utf8'));

  for (const [n, text] of texte) {
    for (const [was, muster] of VERBOTEN) {
      const m = muster.exec(text);
      if (m) fehler.push(`${n}: ${was} („${text.slice(m.index, m.index + 60)}“).`);
    }
  }

  const alles = [...texte.values()].join('\n');
  for (const n of namen) {
    if (n !== 'index.html' && ERLAUBT.test(n) && !alles.includes(n.replace('assets/', ''))) fehler.push(`${n}: nichts verweist darauf.`);
  }

  // Was in der Dateiliste fehlt, fehlt dem Spieler ohne Netz
  if (!dateien.has('sw.js') || !dateien.has('dateien.json')) fehler.push('Service Worker oder Dateiliste fehlt (offline-plugin.ts).');
  else {
    const gelistet = new Set(Object.values(JSON.parse(dateien.get('dateien.json').toString('utf8'))).flat().map(([n]) => n));
    for (const n of namen) if (n.startsWith('assets/') && !gelistet.has(n)) fehler.push(`${n}: fehlt in dateien.json.`);
    for (const n of gelistet) if (!dateien.has(n)) fehler.push(`dateien.json nennt ${n}, die Datei gibt es nicht.`);
  }

  const start = namen.filter((n) => /\.(js|css)$/.test(n) && texte.get('index.html').includes(n));
  if (!start.some((n) => n.endsWith('.js'))) fehler.push('index.html lädt kein Skript.');
  const gewicht = kB(start.reduce((s, n) => s + gzipSync(dateien.get(n)).length, 0));
  if (gewicht > GRENZEN.startGzip) fehler.push(`Skripte und Stilblätter des Starts wiegen ${gewicht} kB (gzip), erlaubt sind ${GRENZEN.startGzip}.`);

  const worker = new Set([...alles.matchAll(/new Worker\((?:new URL\()+[`"']([^`"']+\.js)/g)].map((m) => `assets/${m[1].split('/').pop()}`));
  if (worker.size === 0) fehler.push('Kein Worker gefunden: Sucht die Prüfung noch das Richtige?');
  for (const n of worker) {
    const groesse = kB(dateien.get(n)?.length ?? 0);
    if (groesse > GRENZEN.worker) fehler.push(`${n}: Worker mit ${groesse} kB, erlaubt sind ${GRENZEN.worker}. Zieht er den ganzen Kern mit?`);
  }
  return fehler;
}

function lies(ordner) {
  return new Map(readdirSync(ordner, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => {
    const pfad = join(d.parentPath, d.name);
    return [relative(ordner, pfad).split(sep).join('/'), readFileSync(pfad)];
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dateien = lies(process.argv[2] ?? fileURLToPath(new URL('../../packages/app/dist', import.meta.url)));
  const fehler = pruefe(dateien);
  if (fehler.length > 0) {
    console.error(`Release-Prüfung: ${fehler.length} Verstöße\n${fehler.slice(0, 30).map((f) => `- ${f}`).join('\n')}`);
    process.exitCode = 1;
  } else {
    console.log(`Release-Prüfung: in Ordnung (${dateien.size} Dateien, ${kB([...dateien.values()].reduce((s, b) => s + b.length, 0))} kB).`);
  }
}
