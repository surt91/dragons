/** Schreibt Diagramm oder Drehbuch: `node werkzeuge/abenteuer/schreiben.ts wege|drehbuch [datei]`. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { drehbuch, wegeAlsMarkdown } from './abenteuer.ts';

const AUSGABEN = {
  wege: { inhalt: wegeAlsMarkdown, datei: 'design/systeme/abenteuer-wege.md' },
  drehbuch: { inhalt: drehbuch, datei: 'input/drehbuch.md' }, // außerhalb von Git
} as const;
const [was, datei] = process.argv.slice(2);
if (was !== 'wege' && was !== 'drehbuch') throw new Error('Aufruf: node werkzeuge/abenteuer/schreiben.ts wege|drehbuch [datei]');
const ziel = resolve(datei ?? new URL(`../../${AUSGABEN[was].datei}`, import.meta.url).pathname);
mkdirSync(dirname(ziel), { recursive: true });
writeFileSync(ziel, AUSGABEN[was].inhalt());
console.log(ziel);
