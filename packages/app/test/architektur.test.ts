/**
 * Architektur-Prüfung (N2):
 * 1. Keine Cross-Package-Deep-Imports (`@drachen/<paket>/…` oder relative Zugriffe über Paketgrenzen) und korrekte
 *    Schichtung (`kern` kennt weder `darstellung` noch `app`; `darstellung` kennt `app` nicht).
 * 2. Keine Laufzeit-Importzyklen (nur Value-Imports; `import type` / `export type` ignoriert) innerhalb von
 *    `packages/kern/src`, `packages/darstellung/src` und `packages/app/src`.
 * 3. `daten/rivalen.ts` und `daten/wettbewerb.ts` im Kern importieren zyklusfrei aus `id-typen.ts`, nicht aus `typen.ts`.
 */
import { describe, expect, it } from 'vitest';

interface Dirent {
  readonly name: string;
  isDirectory(): boolean;
}
interface Fs {
  readdirSync(pfad: string, opt: { withFileTypes: true }): Dirent[];
  readFileSync(pfad: string, kodierung: 'utf8'): string;
  existsSync(pfad: string): boolean;
}
interface Path {
  join(...teile: string[]): string;
  dirname(p: string): string;
  resolve(...teile: string[]): string;
  relative(von: string, nach: string): string;
  readonly sep: string;
}
interface UrlMod {
  fileURLToPath(url: URL): string;
}

const proc = (globalThis as unknown as { process: { getBuiltinModule(name: string): unknown } }).process;
const fs = proc.getBuiltinModule('node:fs') as Fs;
const path = proc.getBuiltinModule('node:path') as Path;
const url = proc.getBuiltinModule('node:url') as UrlMod;

const REPO_WURZEL = path.resolve(path.dirname(url.fileURLToPath(new URL(import.meta.url))), '../../..');
const PAKETE = ['kern', 'darstellung', 'app'] as const;
type PaketName = (typeof PAKETE)[number];

interface ImportEintrag {
  readonly ziel: string;
  readonly nurTyp: boolean;
}

function sammleDateien(dir: string): string[] {
  const ergebnis: string[] = [];
  for (const eintrag of fs.readdirSync(dir, { withFileTypes: true })) {
    const voll = path.join(dir, eintrag.name);
    if (eintrag.isDirectory()) ergebnis.push(...sammleDateien(voll));
    else if (/\.(ts|svelte)$/.test(eintrag.name)) ergebnis.push(voll);
  }
  return ergebnis;
}

function leseImports(quelltext: string, istSvelte: boolean): ImportEintrag[] {
  let code = quelltext;
  if (istSvelte) {
    code = [...quelltext.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1] ?? '').join('\n');
  }
  // Kommentare entfernen, damit kommentierte Beispiele keine Fehlalarme auslösen
  code = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  const liste: ImportEintrag[] = [];
  const re = /\b(?:import|export)\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"]/g;
  for (const m of code.matchAll(re)) {
    const klausel = (m[1] ?? '').trim();
    const ziel = m[2]!;
    let nurTyp = false;
    if (/^type\b/.test(klausel)) {
      nurTyp = true;
    } else if (klausel.startsWith('{') && klausel.endsWith('}')) {
      const teile = klausel.slice(1, -1).split(',').map((s) => s.trim()).filter(Boolean);
      if (teile.length > 0 && teile.every((s) => /^type\b/.test(s))) nurTyp = true;
    }
    liste.push({ ziel, nurTyp });
  }
  for (const m of code.matchAll(/\bimport\s+['"]([^'"]+)['"]/g)) {
    liste.push({ ziel: m[1]!, nurTyp: false });
  }
  return liste;
}

function loeseRelativ(datei: string, ziel: string): string | null {
  const basis = path.resolve(path.dirname(datei), ziel);
  for (const kandidat of [basis, `${basis}.ts`, `${basis}.svelte`, path.join(basis, 'index.ts')]) {
    if (fs.existsSync(kandidat)) return kandidat;
  }
  return null;
}

describe('Paket-Architektur', () => {
  const verbotenNachPaket: Readonly<Record<PaketName, readonly string[]>> = {
    kern: ['@drachen/darstellung', '@drachen/app'],
    darstellung: ['@drachen/app'],
    app: [],
  };

  it('keine Cross-Package-Deep-Imports und korrekte Schichtung', () => {
    const verstoesse: string[] = [];
    for (const paket of PAKETE) {
      const wurzel = path.join(REPO_WURZEL, 'packages', paket, 'src');
      for (const datei of sammleDateien(wurzel)) {
        const rel = path.relative(REPO_WURZEL, datei);
        const imps = leseImports(fs.readFileSync(datei, 'utf8'), datei.endsWith('.svelte'));
        for (const { ziel } of imps) {
          if (/^@drachen\/(kern|darstellung|app)\//.test(ziel)) {
            verstoesse.push(`${rel}: Deep-Import "${ziel}"`);
          }
          if (verbotenNachPaket[paket].includes(ziel)) {
            verstoesse.push(`${rel}: unerlaubte Schichtabhängigkeit "${ziel}"`);
          }
          if (ziel.startsWith('.')) {
            const aufgeloest = path.resolve(path.dirname(datei), ziel);
            if (!aufgeloest.startsWith(wurzel + path.sep) && aufgeloest !== wurzel) {
              verstoesse.push(`${rel}: relativer Import über Paketgrenze "${ziel}"`);
            }
          }
        }
      }
    }
    expect(verstoesse).toEqual([]);
  });

  it('keine Laufzeit-Importzyklen (Value-Imports) in kern, darstellung und app', () => {
    const zyklen: string[] = [];
    for (const paket of PAKETE) {
      const wurzel = path.join(REPO_WURZEL, 'packages', paket, 'src');
      const dateien = sammleDateien(wurzel);
      const graph = new Map<string, string[]>();
      for (const datei of dateien) {
        const ziele: string[] = [];
        for (const { ziel, nurTyp } of leseImports(fs.readFileSync(datei, 'utf8'), datei.endsWith('.svelte'))) {
          if (nurTyp || !ziel.startsWith('.')) continue;
          const zielDatei = loeseRelativ(datei, ziel);
          if (zielDatei && zielDatei.startsWith(wurzel + path.sep)) ziele.push(zielDatei);
        }
        graph.set(datei, ziele);
      }
      const besucht = new Set<string>();
      const imPfad = new Set<string>();
      const suche = (u: string, pfad: string[]): void => {
        besucht.add(u);
        imPfad.add(u);
        for (const v of graph.get(u) ?? []) {
          if (imPfad.has(v)) {
            const ab = pfad.indexOf(v);
            zyklen.push(`${paket}: ${pfad.slice(ab).concat(v).map((p) => path.relative(wurzel, p)).join(' -> ')}`);
          } else if (!besucht.has(v)) {
            suche(v, pfad.concat(v));
          }
        }
        imPfad.delete(u);
      };
      for (const datei of dateien) if (!besucht.has(datei)) suche(datei, [datei]);
    }
    expect(zyklen).toEqual([]);
  });

  it('Kern-Daten (rivalen.ts, wettbewerb.ts) importieren zyklusfrei aus id-typen.ts, nicht aus typen.ts', () => {
    for (const name of ['rivalen.ts', 'wettbewerb.ts']) {
      const datei = path.join(REPO_WURZEL, 'packages/kern/src/spiel/daten', name);
      const imps = leseImports(fs.readFileSync(datei, 'utf8'), false);
      expect(imps.some((i) => i.ziel.includes('typen.ts') && !i.ziel.includes('id-typen.ts')), name).toBe(false);
    }
  });
});
