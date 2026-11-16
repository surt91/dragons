/** Siegel der Rivalen (ADR 0027, Nachtrag 2026-11-17): jedes Gestüt mit Züchter hat ein Siegel mit Bild und Herkunft. */
import { describe, expect, it } from 'vitest';
import { RIVALEN_IDS, ZUECHTER } from '@drachen/kern';
import { RIVALEN_SIEGEL_NAMEN, rivalenSiegel, siegelUrl } from '../src/lib/komponenten/siegel.ts';
import { OBERFLAECHE, OBERFLAECHE_SPAETER } from '../src/lib/vorladen/quellen.ts';

const fs = (globalThis as unknown as { process: { getBuiltinModule(n: string): { existsSync(p: URL): boolean; readFileSync(p: URL, k: 'utf8'): string } } })
  .process.getBuiltinModule('node:fs');

describe('Siegel der Rivalen', () => {
  it('jedes Gestüt mit Züchter hat ein eigenes Siegel, die Feldfüller keines', () => {
    for (const id of RIVALEN_IDS) {
      if (ZUECHTER[id] === null) expect(rivalenSiegel(id), id).toBeNull();
      else expect(rivalenSiegel(id), id).toBe(`siegel-${id}`);
    }
    expect(new Set(RIVALEN_SIEGEL_NAMEN).size).toBe(RIVALEN_IDS.filter((id) => ZUECHTER[id] !== null).length);
  });

  it('jedes Siegel hat ein Bild und daneben seine Herkunft mit Prompt, Seed und Modell', () => {
    for (const name of ['siegel-rot', 'siegel-gold', ...RIVALEN_SIEGEL_NAMEN] as const) {
      expect(() => siegelUrl(name), name).not.toThrow();
      const herkunft = new URL(`../src/stil/papier/${name}.json`, import.meta.url);
      expect(fs.existsSync(herkunft), name).toBe(true);
      const h = JSON.parse(fs.readFileSync(herkunft, 'utf8')) as Record<string, unknown>;
      for (const feld of ['prompt', 'seed', 'modell', 'werkzeug']) expect(h[feld], `${name}: ${feld}`).toBeDefined();
    }
  });

  it('die Siegel der Rivalen laden in Stufe 2, nicht in Stufe 1', () => {
    for (const name of RIVALEN_SIEGEL_NAMEN) {
      expect(OBERFLAECHE_SPAETER.some((u) => u.includes(name)), name).toBe(true);
      expect(OBERFLAECHE.some((u) => u.includes(name)), name).toBe(false);
    }
  });
});
