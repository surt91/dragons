import { describe, expect, it } from 'vitest';
import { CHRONIK, LEBENSBUCH_ARCHIV, type Spielstand, deserialisiere, kalender, neuesSpiel, serialisiere } from '../../src/index.ts';
import { WOCHEN_JE_JAHR } from '../../src/spiel/grundlagen.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, reich, wochen } from './hilfen.ts';

/** Ein Tier, das in dieser Woche am Hof schlüpft. */
function geburt(s: Spielstand, aenderung: Parameters<typeof fuegeTierHinzu>[1]['aenderung'] = {}): { stand: Spielstand; id: string } {
  return fuegeTierHinzu(s, { geschlecht: 'weiblich', alter: 0, aenderung });
}

/** Gibt das Tier in dieser Woche ab, wie ein Verkauf es hinterlässt. */
function verkauft(s: Spielstand, id: string): Spielstand {
  return aendereDrache(s, id, { status: 'verkauft', lebensbuch: [...s.drachen[id]!.lebensbuch, { woche: s.woche, art: 'abgabe', text: 'Verkauft.' }] });
}

describe('Gestütschronik: Zahlen je Jahr (ADR 0052)', () => {
  it('hält nur beim Jahreswechsel etwas fest, mit Ruf und Gold nach der Abrechnung', () => {
    const s = neuesSpiel(1);
    expect(s.chronik).toBeUndefined();
    expect(wochen(reich(s), WOCHEN_JE_JAHR - 1).chronik).toBeUndefined();
    const t = wochen(reich(s), WOCHEN_JE_JAHR);
    expect(t.chronik).toHaveLength(1);
    expect(t.chronik![0]).toMatchObject({ jahr: 1, ruf: t.gestuet.ruf, gold: Math.round(t.gestuet.geld) });
    expect(wochen(t, 1).chronik).toEqual(t.chronik);
    expect(deserialisiere(serialisiere(t))).toEqual(t);
  });

  it('zählt auch Tiere, die das Archiv später entfernt: selbst wer in Woche 1 schlüpft und geht, ist beim Festhalten noch da', () => {
    expect(LEBENSBUCH_ARCHIV.drachenNachWochen).toBeGreaterThanOrEqual(WOCHEN_JE_JAHR);
    let s = wochen(reich(leeresGestuet(4)), WOCHEN_JE_JAHR);
    expect(kalender(s.woche)).toMatchObject({ jahr: 2, wocheImJahr: 1 });
    const a = geburt(s);
    s = verkauft(a.stand, a.id);
    s = geburt(s, { beiHalter: { id: 'gerda', seit: s.woche, weg: 'ei' }, status: 'halter' }).stand;
    s = wochen(s, WOCHEN_JE_JAHR);
    s = geburt(s).stand; // erste Woche des neuen Jahres: gehört nicht mehr zum alten
    s = wochen(s, 2 * WOCHEN_JE_JAHR);
    expect(s.drachen[a.id]).toBeUndefined();
    expect(s.chronik).toHaveLength(4);
    expect(s.chronik![1]).toMatchObject({ jahr: 2, geburten: 1, beiHaltern: 1, abgegeben: 1 });
    expect(s.chronik![2]).toMatchObject({ jahr: 3, geburten: 1, beiHaltern: 0, abgegeben: 0 });
  });

  it('ein Stand ohne das Feld lädt und hält ab dem nächsten Jahreswechsel fest', () => {
    const { chronik: _, ...ohne } = wochen(reich(leeresGestuet(5)), WOCHEN_JE_JAHR + 2);
    const geladen = deserialisiere(serialisiere(ohne));
    expect(geladen).toEqual(ohne);
    expect(wochen(geladen, WOCHEN_JE_JAHR).chronik!.map((e) => e.jahr)).toEqual([2]);
  });

  it('kappt die festgehaltenen Jahre', () => {
    const s = wochen(reich(leeresGestuet(6)), WOCHEN_JE_JAHR - 1);
    const viele = Array.from({ length: CHRONIK.jahreMax }, (_, i) => ({ jahr: i - CHRONIK.jahreMax + 1, geburten: 0, beiHaltern: 0, abgegeben: 0, ruf: 0, gold: 0 }));
    const t = wochen({ ...s, chronik: viele }, 1);
    expect(t.chronik).toHaveLength(CHRONIK.jahreMax);
    expect(t.chronik!.at(-1)!.jahr).toBe(1);
  });
});
