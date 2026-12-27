import { describe, expect, it } from 'vitest';
import { GEBAEUDE, type Spielstand, drachenNachWohnort, nachbardrachen, sichtbareInfo, unterbringung } from '../../src/index.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet } from './hilfen.ts';

const tier = (s: Spielstand, alter?: number): { stand: Spielstand; id: string } =>
  fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', ...(alter === undefined ? {} : { alter }) });

/** Ein Ruheständler, ein Schlüpfling, ein Jungtier der Kinderstube und ein Drache mehr, als der Stall Boxen hat. */
function volles(): { s: Spielstand; reihe: string[] } {
  let s = leeresGestuet(1);
  const neu = (alter?: number): string => {
    const t = tier(s, alter);
    s = t.stand;
    return t.id;
  };
  const wiese = neu(), nest = neu(1), stube = neu(12);
  s = aendereDrache(aendereDrache(s, wiese, { status: 'ruhestand' }), stube, { kinderstube: true });
  const boxen = Array.from({ length: (GEBAEUDE.stall.stufen[0]!.kapazitaet ?? 0) + 1 }, () => neu());
  return { s, reihe: [...boxen, stube, nest, wiese] };
}

describe('Drachen nach Wohnort', () => {
  it('Boxen von links, Notunterbringung, Kinderstube, Nest, Wiese; der Ort ist der des Steckbriefs', () => {
    const { s, reihe } = volles();
    const orte = drachenNachWohnort(s);
    expect(orte.map((w) => w.ort)).toEqual(['box', 'notunterbringung', 'kinderstube', 'bruthaus', 'sonnenwiese']);
    expect(orte.flatMap((w) => w.drachen.map((d) => d.id))).toEqual(reihe);
    expect(orte[0]!.drachen.map((d) => d.id)).toEqual(unterbringung(s).boxen);
    for (const w of orte) for (const d of w.drachen) expect(sichtbareInfo(s, d.id).ort).toBe(w.ort);
  });

  it('Nachbarn laufen am Ende um', () => {
    const { s, reihe } = volles();
    reihe.forEach((id, i) => {
      const n = nachbardrachen(s, id)!;
      expect([n.voriger.id, n.naechster.id]).toEqual([reihe.at(i - 1), reihe[(i + 1) % reihe.length]]);
    });
  });

  it('keine Nachbarn beim einzigen Drachen und bei Drachen, die nicht zum Gestüt gehören', () => {
    const allein = tier(leeresGestuet(1));
    expect(nachbardrachen(allein.stand, allein.id)).toBeNull();
    const { s, reihe } = volles();
    const verkauft = aendereDrache(s, reihe[0]!, { status: 'verkauft' });
    expect(nachbardrachen(verkauft, reihe[0]!)).toBeNull();
    expect(nachbardrachen(verkauft, reihe[1]!)!.voriger.id).toBe(reihe.at(-1));
    expect(nachbardrachen(s, 'D999')).toBeNull();
  });
});
