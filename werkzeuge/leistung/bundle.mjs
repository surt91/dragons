/**
 * Bundle der App: Größe je Chunk (roh und gzip), was `index.html` beim Start lädt, und – über die Sourcemaps des
 * Profil-Builds – welche Quellen wie viele Bytes eines Chunks ausmachen (in Schritten von 16 Zeichen abgetastet).
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { SourceMap } from 'node:module';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { kurzerPfad, mb, prozent, tabelle } from './auswertung.mjs';

/** Bytes je Quelle eines Chunks (Schätzung über abgetastete Stellen der Sourcemap). */
function quellenAnteile(code, karte) {
  const je = new Map();
  const zeilen = code.split('\n');
  const SCHRITT = 16;
  for (let z = 0; z < zeilen.length; z++) {
    const l = zeilen[z].length;
    for (let s = 0; s < l; s += SCHRITT) {
      const e = karte.findEntry(z, s);
      const q = e?.originalSource ? kurzerPfad(e.originalSource) : '(ohne Quelle)';
      je.set(q, (je.get(q) ?? 0) + Math.min(SCHRITT, l - s));
    }
  }
  return je;
}

/** Quelle → Gruppe für die Übersicht (Paket und Ordner). */
const gruppe = (q) => q.replace(/^node_modules\/(@[^/]+\/[^/]+|[^/]+).*/, 'node_modules/$1').replace(/^((?:app|kern|darstellung)\/src\/[^/]+(?:\/[^/]+)?)\/.*$/, '$1');

export function bundleMessen(dist) {
  const assets = join(dist, 'assets');
  const html = readFileSync(join(dist, 'index.html'), 'utf8');
  const beimStart = new Set([...html.matchAll(/(?:src|href)="\.\/assets\/([^"]+)"/g)].map((m) => m[1]));
  const chunks = readdirSync(assets).filter((f) => /\.(js|css)$/.test(f)).map((f) => {
    const code = readFileSync(join(assets, f));
    return { datei: f, bytes: code.length, gzip: gzipSync(code).length, start: beimStart.has(f) };
  }).sort((a, b) => b.bytes - a.bytes);
  const bilder = readdirSync(assets).filter((f) => !/\.(js|css|map)$/.test(f));
  const bildBytes = bilder.reduce((s, f) => s + readFileSync(join(assets, f)).length, 0);

  // Quellen des größten Start-Chunks
  const haupt = chunks.find((c) => c.start && c.datei.endsWith('.js'));
  let quellen = [];
  let gruppen = [];
  if (haupt && existsSync(join(assets, `${haupt.datei}.map`))) {
    const code = readFileSync(join(assets, haupt.datei), 'utf8');
    const je = quellenAnteile(code, new SourceMap(JSON.parse(readFileSync(join(assets, `${haupt.datei}.map`), 'utf8'))));
    const summe = [...je.values()].reduce((a, b) => a + b, 0);
    quellen = [...je].sort((a, b) => b[1] - a[1]).map(([q, b]) => ({ quelle: q, bytes: b, anteil: b / summe }));
    const g = new Map();
    for (const q of quellen) g.set(gruppe(q.quelle), (g.get(gruppe(q.quelle)) ?? 0) + q.bytes);
    gruppen = [...g].sort((a, b) => b[1] - a[1]).map(([q, b]) => ({ gruppe: q, bytes: b, anteil: b / summe }));
  }
  const text = [
    `== Bundle (${dist})`,
    tabelle(['Chunk', 'Bytes', 'gzip', 'beim Start'], chunks.map((c) => [c.datei, c.bytes.toLocaleString('de-DE'), c.gzip.toLocaleString('de-DE'), c.start ? 'ja' : ''])),
    `Bilder und Schriften: ${bilder.length} Dateien, ${mb(bildBytes)}`,
    haupt ? `\nGrößte Quellgruppen in ${haupt.datei}:` : '',
    tabelle(['Gruppe', 'Bytes', 'Anteil'], gruppen.slice(0, 25).map((g) => [g.gruppe, g.bytes.toLocaleString('de-DE'), prozent(g.anteil)])),
    '\nGrößte Quelldateien:',
    tabelle(['Quelle', 'Bytes', 'Anteil'], quellen.slice(0, 25).map((q) => [q.quelle, q.bytes.toLocaleString('de-DE'), prozent(q.anteil)])),
  ].join('\n');
  return { chunks, bilder: bilder.length, bildBytes, gruppen, quellen: quellen.slice(0, 80), text };
}
