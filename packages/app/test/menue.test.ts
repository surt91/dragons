/**
 * Menü (lib/menue.ts): Jede Fensterart steht darin oder ist mit Grund ausgenommen, die Orte folgen der Leiste, und die
 * Einträge, die vom Spielstand abhängen (Ausflug, Expedition), führen zum richtigen Fenster oder nennen den Grund.
 */
import { describe, expect, it } from 'vitest';
import { BESONDERE_TAGE, type Spielstand, beginneAusflug, besondereTage, eigeneDrachen, neuesSpiel, pruefeBesondererTag, pruefeExpeditionsplanung } from '@drachen/kern';
import { DEMOS } from '../src/lib/demo.ts';
import type { FensterArt } from '../src/lib/fenster.ts';
import { HAEUFIGE_EINTRAEGE, MENUE_ORTE, NICHT_IM_MENUE, drachenZiel, menueArt, menueZiel, sichtbareEintraege } from '../src/lib/menue.ts';
import { NAVIGATION } from '../src/raeume/index.ts';

const start = neuesSpiel(4711);
const alle = MENUE_ORTE.flatMap((o) => o.eintraege.map((eintrag) => ({ raum: o.raum, eintrag })));
const ziel = (art: FensterArt, s: Spielstand) => {
  const { raum, eintrag } = alle.find((x) => menueArt(x.eintrag) === art)!;
  return menueZiel(raum, eintrag, s);
};

describe('Menü', () => {
  it('jede Fensterart steht im Menü oder ist mit Grund ausgenommen', () => {
    const imMenue = [...new Set([...alle.map((x) => menueArt(x.eintrag)), drachenZiel('D1').fenster.art])].sort();
    const lautTabelle = Object.entries(NICHT_IM_MENUE).filter(([, grund]) => grund === null).map(([art]) => art).sort();
    expect(imMenue).toEqual(lautTabelle);
  });

  it('kein Name steht doppelt, auch nicht an verschiedenen Orten', () => {
    const namen = alle.map((x) => x.eintrag.name);
    expect(new Set(namen).size).toBe(namen.length);
  });

  it('die Orte stehen in der Reihenfolge der Leiste, danach das Trophäenzimmer', () => {
    expect(MENUE_ORTE.map((o) => o.raum)).toEqual([...NAVIGATION.map((n) => n.raum), 'trophaeenzimmer']);
  });

  it('„Häufig“ verweist auf Einträge, die auch an ihrem Ort stehen', () => {
    expect(HAEUFIGE_EINTRAEGE.map((h) => h.eintrag.name)).toEqual(['Plan der Jahreszeit', 'Anschlagbrett', 'Paarungsbuch', 'Zuchtbuch', 'Baupläne', 'Post']);
    for (const h of HAEUFIGE_EINTRAEGE) expect(MENUE_ORTE.find((o) => o.raum === h.raum)!.eintraege).toContain(h.eintrag);
  });

  it('„Szenario“ steht nur in einem Szenario da', () => {
    const hof = MENUE_ORTE.find((o) => o.raum === 'hof')!;
    const namen = (s: Spielstand) => sichtbareEintraege(hof, s).map((e) => e.name);
    expect(namen(start)).toEqual(['Sonnenwiese', 'Was ansteht']);
    expect(namen({ ...start, szenario: {} as NonNullable<Spielstand['szenario']> })).toContain('Szenario');
  });

  it('Ausflug: zum Plan der Jahreszeit, mit offener Szene zu ihr, ohne besondere Tage der Grund', () => {
    expect(ziel('ausflug', start)).toEqual({ raum: 'stall', fenster: { art: 'jahreszeit' } });
    const id = eigeneDrachen(start)[0]!.id;
    const fort = beginneAusflug(start, id, 'wald').stand;
    expect(ziel('ausflug', fort)).toEqual({ raum: 'box', parameter: id, fenster: { art: 'ausflug', drachenId: id } });
    const genutzt = Array.from({ length: BESONDERE_TAGE.jeJahreszeit }, () => ({ woche: start.woche, art: 'ausflug' as const, ziel: 'wald', text: 'Wald' }));
    const verbraucht = { ...start, zuwendung: { ...start.zuwendung, tage: { saison: besondereTage(start).saison, genutzt } } };
    expect(pruefeBesondererTag(verbraucht)).not.toBeNull();
    expect(ziel('ausflug', verbraucht)).toEqual({ grund: pruefeBesondererTag(verbraucht) });
  });

  it('Expedition: Grund im neuen Spiel, die einzige offene direkt, bei mehreren die Wandkarte', () => {
    expect(pruefeExpeditionsplanung(start)).not.toBeNull();
    expect(ziel('expedition', start)).toEqual({ grund: pruefeExpeditionsplanung(start) });
    const s = DEMOS.expedition().stand;
    expect(ziel('expedition', s)).toEqual({ raum: 'kontor', fenster: { art: 'karte' } });
    const gelungen = (ids: readonly string[]): Spielstand => ({
      ...s, expeditionen: { ...s.expeditionen, erlebt: { ...s.expeditionen.erlebt, ...Object.fromEntries(ids.map((id) => [id, { versuche: 1, ersteWoche: s.woche, ersterDrache: 'D1', gelungen: s.woche }])) } },
    });
    expect(ziel('expedition', gelungen(['nordklippen', 'kristallhoehlen']))).toEqual({ raum: 'kontor', fenster: { art: 'expedition', expedition: 'himmelsgletscher' } });
    expect(ziel('expedition', gelungen(['nordklippen', 'kristallhoehlen', 'himmelsgletscher']))).toEqual({ grund: 'Alle bekannten Expeditionen sind gelungen.' });
  });
});
