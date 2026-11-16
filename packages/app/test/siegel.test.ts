/** Siegel der Rivalen (ADR 0027, Nachtrag 2026-11-17): jedes Gestüt mit Züchter hat ein Siegel mit Bild und Herkunft. */
import { describe, expect, it } from 'vitest';
import { RIVALEN_IDS, WAPPEN_SYMBOLE, ZUECHTER, neuesSpiel, type WappenSymbol } from '@drachen/kern';
import { EIGENE_BAENDER_HOEHE, EIGENE_BREITE, RIVALEN_SIEGEL_NAMEN, eigeneBaenderUrl, eigenesSiegelUrls, eigenesWachsUrl, rivalenSiegel, siegelUrl } from '../src/lib/komponenten/siegel.ts';
import { OBERFLAECHE, OBERFLAECHE_SPAETER, vorladeEingabe } from '../src/lib/vorladen/quellen.ts';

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

describe('Siegel des eigenen Gestüts (ADR 0031, Nachtrag 2026-11-17)', () => {
  const herkunft = (name: string): Record<string, unknown> => {
    const pfad = new URL(`../src/stil/siegel/${name}.json`, import.meta.url);
    expect(fs.existsSync(pfad), name).toBe(true);
    return JSON.parse(fs.readFileSync(pfad, 'utf8')) as Record<string, unknown>;
  };

  it('jede Figur des Wappens hat ein Wachs mit Herkunft; die Bänder haben die Höhe, mit der die App rechnet', () => {
    for (const s of Object.keys(WAPPEN_SYMBOLE) as WappenSymbol[]) {
      expect(() => eigenesWachsUrl(s), s).not.toThrow();
      const h = herkunft(s);
      for (const feld of ['prompt', 'seed', 'modell', 'werkzeug']) expect(h[feld], `${s}: ${feld}`).toBeDefined();
      expect(h['groesse'], s).toEqual([EIGENE_BREITE, EIGENE_BREITE]);
    }
    expect(() => eigeneBaenderUrl()).not.toThrow();
    expect(herkunft('baender')['groesse']).toEqual([EIGENE_BREITE, EIGENE_BAENDER_HOEHE]);
  });

  it('geladen wird nur das Siegel der gewählten Figur, in Stufe 2', () => {
    const stand = { ...neuesSpiel(3), gestuet: { ...neuesSpiel(3).gestuet, wappen: { feld: 'blau', figur: 'silber', symbol: 'turm' } } } as const;
    const eingabe = vorladeEingabe(stand, null, undefined, [], () => undefined);
    const eigene = eingabe.spaeteOberflaeche.filter((u) => u.includes('/stil/siegel/'));
    expect(eigene).toEqual(eigenesSiegelUrls(stand.gestuet.wappen));
    expect(eigene.some((u) => u.includes('turm'))).toBe(true);
    for (const u of eigene) expect(OBERFLAECHE.includes(u), u).toBe(false);
  });
});
