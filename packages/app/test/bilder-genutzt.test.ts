/**
 * Jedes ausgelieferte Bild wird vom Code angesprochen (K7): nichts bleibt ungenutzt im Manifest, unter
 * `src/raeume/bilder/` oder in `public/` liegen.
 *
 * 1. Jede Datei unter `src/raeume/bilder/` ist `datei` oder `zweiX` eines Manifest-Eintrags; eine `.herkunft.json`
 *    gehört zu einem solchen Bild (die Pipeline liest sie, ausgeliefert wird sie nicht).
 * 2. Jeder Manifest-Schlüssel steht im Quelltext (Kern oder App): als Zeichenkette, als `schatten` eines anderen
 *    Eintrags oder passend zu einer zusammengesetzten Vorlage wie `portraets/${p.id}`. Die Lücken einer Vorlage
 *    müssen dabei selbst als Zeichenkette im Quelltext stehen (eine ID aus einem Katalog) oder eine Zahl (Stufe) sein,
 *    damit ein Ordner-Präfix nicht jedes alte Bild deckt.
 * 3. Jede Datei unter `public/spielstaende/` steht im Index, den die App liest.
 *
 * Verzeichnete Platzhalter (Schlüssel im Code, deren Bild noch fehlt, etwa `ERSATZ` in `raeume/ausfluege.ts`) stören
 * nicht: Geprüft wird nur die Richtung Bild → Code.
 */
import { describe, expect, it } from 'vitest';
import MANIFEST from '../src/raeume/bilder/manifest.json';

interface Dirent {
  readonly name: string;
  isDirectory(): boolean;
}
interface Fs {
  readdirSync(pfad: string, opt: { withFileTypes: true }): Dirent[];
  readFileSync(pfad: string, kodierung: 'utf8'): string;
}
interface Path {
  join(...teile: string[]): string;
  dirname(p: string): string;
  resolve(...teile: string[]): string;
  relative(von: string, nach: string): string;
}
interface UrlMod {
  fileURLToPath(url: URL): string;
}

const proc = (globalThis as unknown as { process: { getBuiltinModule(name: string): unknown } }).process;
const fs = proc.getBuiltinModule('node:fs') as Fs;
const path = proc.getBuiltinModule('node:path') as Path;
const url = proc.getBuiltinModule('node:url') as UrlMod;

const APP = path.resolve(path.dirname(url.fileURLToPath(new URL(import.meta.url))), '..');
const BILDER = path.join(APP, 'src/raeume/bilder');
const QUELLEN = [path.join(APP, 'src'), path.resolve(APP, '../kern/src')];

interface Eintrag {
  readonly datei: string;
  readonly zweiX?: string;
  readonly schatten?: string;
}
const manifest = MANIFEST as unknown as Record<string, Eintrag>;

function dateien(dir: string, passt: (name: string) => boolean): string[] {
  const ergebnis: string[] = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const voll = path.join(dir, e.name);
    if (e.isDirectory()) ergebnis.push(...dateien(voll, passt));
    else if (passt(e.name)) ergebnis.push(voll);
  }
  return ergebnis;
}

/** Zeichenketten und Vorlagen (als Teile zwischen den Lücken) aus dem Quelltext, ohne Kommentare und Tests. */
interface Quelltext {
  readonly zeichenketten: ReadonlySet<string>;
  readonly vorlagen: readonly (readonly string[])[];
}

function sammleQuelltext(): Quelltext {
  const zeichenketten = new Set<string>();
  const vorlagen: string[][] = [];
  for (const wurzel of QUELLEN) {
    for (const datei of dateien(wurzel, (n) => /\.(ts|svelte)$/.test(n) && !n.endsWith('.test.ts'))) {
      const text = fs.readFileSync(datei, 'utf8').replace(/^\s*\/\*[\s\S]*?\*\//gm, '').replace(/^\s*\/\/.*$/gm, '');
      for (const m of text.matchAll(/'([^'\n]*)'|"([^"\n]*)"/g)) zeichenketten.add(m[1] ?? m[2] ?? '');
      for (const m of text.matchAll(/`([^`]*)`/g)) {
        const teile = (m[1] ?? '').split(/\$\{[^}]*\}/);
        if (teile.length === 1) zeichenketten.add(teile[0] ?? '');
        else vorlagen.push(teile);
      }
    }
  }
  return { zeichenketten, vorlagen };
}

/**
 * Ob `rest` zu den Vorlagen-Teilen passt. Jede Lücke ist eine bekannte Zeichenkette, eine Zahl oder selbst eine
 * zusammengesetzte Vorlage mit festem Anfang (`tiefe` 1, nur für Schlüssel, die flach nicht passen; etwa
 * `${ORDNER}${bildVon(d)}`, wenn `bildVon` selbst `stueck-${d}` liefert).
 * Nur eine Lücke am Schluss direkt hinter einer anderen darf leer sein (`reisen/${name}${endung}`, Sommer ohne Endung).
 */
function passtZuVorlage(rest: string, teile: readonly string[], q: Quelltext, tiefe: 0 | 1 | 2): boolean {
  const [kopf, ...weiter] = teile;
  if (kopf === undefined || !rest.startsWith(kopf)) return false;
  const nach = rest.slice(kopf.length);
  if (weiter.length === 0) return nach === '';
  if (nach === '' && kopf === '' && weiter.length === 1 && weiter[0] === '') return true; // leere Endung
  for (let i = 1; i <= nach.length; i++) {
    const luecke = nach.slice(0, i);
    const passtLuecke = q.zeichenketten.has(luecke) || /^\d+$/.test(luecke)
      || (tiefe === 1 && q.vorlagen.some((v) => !!v[0] && luecke.startsWith(v[0]) && passtZuVorlage(luecke, v, q, 2)));
    if (passtLuecke && passtZuVorlage(nach.slice(i), weiter, q, tiefe)) return true;
  }
  return false;
}

describe('ausgelieferte Bilder werden genutzt (K7)', () => {
  it('jede Datei unter src/raeume/bilder gehört zu einem Manifest-Eintrag', () => {
    const genannt = new Set(Object.values(manifest).flatMap((e) => (e.zweiX ? [e.datei, e.zweiX] : [e.datei])));
    const verwaist = dateien(BILDER, (n) => n !== 'manifest.json')
      .map((d) => path.relative(BILDER, d))
      .filter((d) => {
        const bild = d.replace(/\.herkunft\.json$/, '');
        return d.endsWith('.herkunft.json') ? ![...genannt].some((g) => g.replace(/\.[a-z]+$/, '') === bild) : !genannt.has(d);
      });
    expect(verwaist).toEqual([]);
  });

  it('jeder Manifest-Schlüssel wird im Quelltext angesprochen', () => {
    const q = sammleQuelltext();
    const schatten = new Set(Object.values(manifest).flatMap((e) => (e.schatten ? [e.schatten] : [])));
    const ungenutzt = Object.keys(manifest)
      .filter((k) => !q.zeichenketten.has(k) && !schatten.has(k) && !q.vorlagen.some((v) => passtZuVorlage(k, v, q, 0)))
      .filter((k) => !q.vorlagen.some((v) => passtZuVorlage(k, v, q, 1)));
    expect(ungenutzt).toEqual([]);
  });

  it('jeder vorbereitete Spielstand steht im Index', () => {
    const verzeichnis = path.join(APP, 'public/spielstaende');
    const index = JSON.parse(fs.readFileSync(path.join(verzeichnis, 'index.json'), 'utf8')) as { datei: string }[];
    const genannt = new Set(['index.json', ...index.map((e) => e.datei)]);
    const dort = dateien(verzeichnis, () => true).map((d) => path.relative(verzeichnis, d));
    expect(dort.filter((d) => !genannt.has(d))).toEqual([]);
    expect(index.map((e) => e.datei).filter((d) => !dort.includes(d))).toEqual([]);
  });
});
