/**
 * Vite-Plugin für das Spiel ohne Netz (ADR 0069): legt nach dem Build die Dateiliste (`dateien.json`) und den Service
 * Worker (`sw.js`, Vorlage src/lib/offline/sw.js) neben index.html. Beides entsteht aus dem fertigen Ordner; von Hand
 * wird nichts gepflegt.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { DATEIEN_ABLAGE, DATEILISTE, DIENST, SEITE_VORSATZ, dateiliste } from '../src/lib/offline/ablage.ts';

const VORLAGE = new URL('../src/lib/offline/sw.js', import.meta.url);
const sha256 = (inhalt: Buffer | string): string => createHash('sha256').update(inhalt).digest('hex');

export function offlinePlugin(): Plugin {
  let ordner = '';
  return {
    name: 'drachen-offline',
    apply: 'build',
    configResolved(config) {
      ordner = resolve(config.root, config.build.outDir);
    },
    writeBundle: {
      order: 'post',
      sequential: true,
      handler() {
        const assets = readdirSync(join(ordner, 'assets')).sort().map((n) => [`assets/${n}`, statSync(join(ordner, 'assets', n)).size] as const);
        writeFileSync(join(ordner, DATEILISTE), JSON.stringify(dateiliste(assets)));
        const seite = readdirSync(ordner).filter((n) => /^(index\.html|app\.webmanifest|symbol-\d+\.png)$/.test(n) || n === DATEILISTE).sort();
        const summen = Object.fromEntries(seite.map((n) => [n, sha256(readFileSync(join(ordner, n)))]));
        const werte: Record<string, unknown> = {
          __PRUEFSUMMEN__: summen, __DATEIEN_ABLAGE__: DATEIEN_ABLAGE, __SEITE_VORSATZ__: SEITE_VORSATZ, __FASSUNG__: sha256(JSON.stringify(summen)).slice(0, 12),
        };
        const code = readFileSync(VORLAGE, 'utf8').replace(/^\/\*\*[\s\S]*?\*\/\n/, '').replace(/__[A-Z_]+__/g, (platz) => {
          if (!(platz in werte)) throw new Error(`Service Worker: Platzhalter ${platz} ohne Wert.`);
          return JSON.stringify(werte[platz]);
        });
        writeFileSync(join(ordner, DIENST), code);
      },
    },
  };
}
