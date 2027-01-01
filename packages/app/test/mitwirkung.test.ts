/** „Über das Spiel“ im Menü nennt alles, was im fertigen Spiel steckt: Bildmodelle, Schriften, Bibliotheken. */
import { describe, expect, it } from 'vitest';
import { BEITRAEGE, LIZENZEN } from '../src/lib/mitwirkung.ts';

const HERKUNFT = import.meta.glob(['../src/**/*.herkunft.json', '../../darstellung/src/**/*.herkunft.json'], { eager: true, import: 'default' });
const QUELLEN = import.meta.glob<string>(['../src/**/*.{ts,svelte}', '../../{darstellung,kern}/src/**/*.ts'], { eager: true, import: 'default', query: '?raw' });
const fs = (globalThis as unknown as { process: { getBuiltinModule(n: string): { readFileSync(p: URL, k: 'utf8'): string } } })
  .process.getBuiltinModule('node:fs');
const STIL = fs.readFileSync(new URL('../src/stil/grundlagen.css', import.meta.url), 'utf8');
const klein = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Wie die Herkunftsdateien ein Modell nennen → wie das Menü es nennt. Ein neues Modell braucht hier und im Menü einen Eintrag. */
const BILDMODELLE: readonly (readonly [RegExp, string])[] = [
  [/nano[- ]?banana|image-generator/i, 'Nano Banana'],
  [/qwen[-_]image/i, 'Qwen-Image 2.1'],
];

function modelle(wert: unknown): string[] {
  if (typeof wert !== 'object' || wert === null) return [];
  return Object.entries(wert).flatMap(([k, v]) => (k === 'modell' && typeof v === 'string' ? [v] : modelle(v)));
}

describe('Über das Spiel', () => {
  it('nennt jedes Bildmodell aus den Herkunftsdateien', () => {
    const genutzt = new Set(Object.values(HERKUNFT).flatMap(modelle));
    expect(genutzt.size).toBeGreaterThan(0);
    const bilder = BEITRAEGE.find((b) => b.bereich === 'Bilder')!.womit;
    for (const m of genutzt) {
      const namen = BILDMODELLE.filter(([muster]) => muster.test(m)).map(([, name]) => name);
      expect(namen, `unbekanntes Bildmodell „${m}“`).not.toEqual([]);
      for (const n of namen) expect(bilder).toContain(n);
    }
  });

  it('nennt jede Schrift, mit Urhebervermerk im Lizenztext', () => {
    const familien = [
      ...[...STIL.matchAll(/@font-face \{ font-family: '([^']+)'/g)].map((m) => m[1]!),
      ...[...STIL.matchAll(/@fontsource(?:-variable)?\/([^/']+)/g)].map((m) => m[1]!),
    ].filter((f) => f !== 'Ziffern'); // dieselben Dateien wie EB Garamond
    expect(new Set(familien.map(klein))).toEqual(new Set(LIZENZEN.schriften.gilt.map(klein)));
  });

  it('nennt jede Bibliothek, die der Code einbindet', () => {
    const quellen = Object.values(QUELLEN).join('\n');
    const pakete = new Set([...quellen.matchAll(/^\s*(?:import|export) (?:[^;'\"]+ from )?'((?:@[\w-]+\/)?[\w-]+)(?:\/[^']*)?';/gm)].map((m) => m[1]!));
    const fremd = [...pakete].filter((p) => !p.startsWith('@drachen/'));
    expect(fremd).toContain('svelte');
    for (const p of fremd) expect(LIZENZEN.technik.gilt.map(klein), p).toContain(klein(p));
  });

  it('führt zu jedem Namen den Urhebervermerk', () => {
    for (const l of Object.values(LIZENZEN)) for (const name of l.gilt) expect(l.text).toMatch(new RegExp(`${name}[^\\n]*: Copyright`));
  });
});
