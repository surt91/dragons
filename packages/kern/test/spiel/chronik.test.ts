import { describe, expect, it } from 'vitest';
import {
  CHRONIK, LEBENSBUCH_ARCHIV, type ChronikSeite, type Spielstand, chronik, chronikJahre, deserialisiere, kalender, neuesSpiel, pinnwand, serialisiere,
} from '../../src/index.ts';
import { WOCHEN_JE_JAHR, absoluteWoche } from '../../src/spiel/grundlagen.ts';
import { spiele } from '../../werkzeuge/spieler.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, reich, tiefFrieren, wochen } from './hilfen.ts';

const ohneChronik = (s: Spielstand): Spielstand => {
  const { chronik: _, ...rest } = s;
  return rest;
};

/** Ein Tier, das in dieser Woche am Hof schlüpft. */
function geburt(s: Spielstand, aenderung: Parameters<typeof fuegeTierHinzu>[1]['aenderung'] = {}): { stand: Spielstand; id: string } {
  return fuegeTierHinzu(s, { geschlecht: 'weiblich', alter: 0, aenderung });
}

/** Gibt das Tier in dieser Woche ab, wie ein Verkauf es hinterlässt. */
function verkauft(s: Spielstand, id: string): Spielstand {
  return aendereDrache(s, id, { status: 'verkauft', lebensbuch: [...s.drachen[id]!.lebensbuch, { woche: s.woche, art: 'abgabe', text: 'Verkauft.' }] });
}

describe('Gestütschronik (ADR 0052)', () => {
  it('im ersten Jahr gibt es noch keine Seite, danach je abgeschlossenem Jahr eine', () => {
    const s = neuesSpiel(1);
    expect(chronikJahre(s)).toEqual([]);
    expect(() => chronik(s, 1)).toThrow();
    const t = wochen(reich(s), WOCHEN_JE_JAHR);
    expect(chronikJahre(t)).toEqual([1]);
    expect(() => chronik(t, 2)).toThrow();
    const seite = chronik(t, 1);
    expect(seite.vollstaendig).toBe(true);
    expect(seite.momente.map((m) => m.art)).toContain('gruendung');
    expect(seite.ruf).toEqual({ ende: t.gestuet.ruf, veraenderung: null });
  });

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

  it('ein leeres Jahr ergibt eine leere Seite', () => {
    const s = wochen(reich(leeresGestuet(3)), 2 * WOCHEN_JE_JAHR);
    expect(chronik(s, 2)).toEqual({
      jahr: 2, vollstaendig: true, geburten: { anzahl: 0, beiHaltern: 0, tiere: [] }, abgegeben: 0, abschiede: { anzahl: 0, tiere: [] },
      wettbewerb: { starts: 0, siege: 0, beste: [] }, ruf: { ende: s.gestuet.ruf, veraenderung: 0 }, bild: null, momente: [],
    } satisfies ChronikSeite);
  });

  it('das erste Gelingen einer Wildfang-Reise bleibt in seinem Jahr, auch wenn eine spätere wieder gelingt', () => {
    const basis = wochen(reich(leeresGestuet(5)), 2 * WOCHEN_JE_JAHR);
    const t = fuegeTierHinzu(basis, { geschlecht: 'weiblich' });
    const erste = absoluteWoche(1, 5);
    const zweite = absoluteWoche(2, 5);
    const eintrag = (woche: number) => ({ woche, art: 'expedition' as const, bezug: 'expedition:glutkluefte', text: 'Von der Reise zurück.' });
    let s = aendereDrache(t.stand, t.id, { lebensbuch: [eintrag(erste), eintrag(zweite)] });
    const glutkluefte = { versuche: 2, ersteWoche: erste, ersterDrache: t.id, gelungen: zweite, erstmalsGelungen: erste };
    s = { ...s, expeditionen: { ...s.expeditionen, erlebt: { glutkluefte } } };
    const reisen = (jahr: number): number => chronik(s, jahr).momente.filter((m) => m.art === 'expedition').length;
    expect([reisen(1), reisen(2)]).toEqual([1, 0]);
  });

  it('zählt auch Tiere, die das Archiv später entfernt: selbst wer in Woche 1 schlüpft und geht, ist beim Festhalten noch da', () => {
    expect(LEBENSBUCH_ARCHIV.drachenNachWochen).toBeGreaterThanOrEqual(WOCHEN_JE_JAHR);
    let s = wochen(reich(leeresGestuet(4)), WOCHEN_JE_JAHR);
    expect(kalender(s.woche)).toMatchObject({ jahr: 2, wocheImJahr: 1 });
    const a = geburt(s);
    s = verkauft(a.stand, a.id);
    const b = geburt(s, { beiHalter: { id: 'gerda', seit: s.woche, weg: 'ei' }, status: 'halter' });
    s = wochen(b.stand, WOCHEN_JE_JAHR);
    const c = geburt(s); // erste Woche des neuen Jahres: gehört nicht mehr dazu
    s = wochen(c.stand, 2 * WOCHEN_JE_JAHR);
    expect(s.drachen[a.id]).toBeUndefined();
    const seite = chronik(s, 2);
    expect(seite.geburten).toEqual({ anzahl: 1, beiHaltern: 1, tiere: [] });
    expect(seite.abgegeben).toBe(1);
    expect(chronik(s, 3).geburten.anzahl).toBe(1);
  });

  it('ein Stand ohne das Feld lädt; alte Jahre zeigen, was noch bekannt ist, neue werden festgehalten', () => {
    let s = wochen(reich(leeresGestuet(5)), 3);
    const a = geburt(s);
    s = ohneChronik(wochen(a.stand, WOCHEN_JE_JAHR));
    const geladen = deserialisiere(serialisiere(s));
    expect(geladen).toEqual(s);
    const alt = chronik(geladen, 1);
    expect(alt.vollstaendig).toBe(false);
    expect(alt.geburten.anzahl).toBe(1);
    expect(alt.ruf).toEqual({ ende: null, veraenderung: null });
    const weiter = wochen(geladen, WOCHEN_JE_JAHR);
    expect(chronik(weiter, 1).vollstaendig).toBe(false);
    expect(chronik(weiter, 2)).toMatchObject({ vollstaendig: true, ruf: { veraenderung: null } });
    expect(deserialisiere(serialisiere(weiter))).toEqual(weiter);
  });

  it('kappt die festgehaltenen Jahre', () => {
    const s = wochen(reich(leeresGestuet(6)), WOCHEN_JE_JAHR - 1);
    const viele = Array.from({ length: CHRONIK.jahreMax }, (_, i) => ({ jahr: i - CHRONIK.jahreMax + 1, geburten: 0, beiHaltern: 0, abgegeben: 0, ruf: 0, gold: 0 }));
    const t = wochen({ ...s, chronik: viele }, 1);
    expect(t.chronik).toHaveLength(CHRONIK.jahreMax);
    expect(t.chronik!.at(-1)!.jahr).toBe(1);
  });

  it('am Jahresanfang hängt ein Zettel an der Pinnwand, im ersten Jahr und später im Jahr nicht', () => {
    const zettel = (s: Spielstand) => pinnwand(s).eintraege.filter((e) => e.art === 'chronik').map((e) => e.ziel);
    const s = reich(leeresGestuet(7));
    expect(zettel(s)).toEqual([]);
    const neu = wochen(s, WOCHEN_JE_JAHR);
    expect(zettel(neu)).toEqual([{ art: 'chronik', jahr: 1 }]);
    expect(zettel(wochen(neu, CHRONIK.zettelWochen))).toEqual([]);
  });

  // Der lange Lauf spielt Zucht, Ausflüge, Expeditionen und Wettbewerbe (werkzeuge/spieler.ts)
  it.each([[2, 'bindung', 3], [3, 'zucht', 10]] as const)('langer Lauf (Seed %i, %s, %i Jahre): Seiten sind in sich stimmig und ändern sich später nicht', (seed, haltung, jahre) => {
    const frueher = new Map<number, ChronikSeite>();
    const s = spiele(seed, { haltung, p: 0.55 }, {
      jahre,
      schritt: (x) => {
        for (const j of chronikJahre(x.weiter.stand)) if (!frueher.has(j)) frueher.set(j, chronik(x.weiter.stand, j));
      },
    });
    tiefFrieren(s);
    expect(chronikJahre(s)).toHaveLength(jahre);
    expect(s.chronik).toHaveLength(jahre);
    for (const j of chronikJahre(s)) {
      const seite = chronik(s, j);
      const imJahr = (w: number) => w >= absoluteWoche(j, 1) && w <= absoluteWoche(j, WOCHEN_JE_JAHR);
      expect(seite.momente.length).toBeLessThanOrEqual(CHRONIK.momente);
      expect(seite.geburten.tiere.length).toBeLessThanOrEqual(Math.min(seite.geburten.anzahl, CHRONIK.geburten));
      expect(seite.wettbewerb.siege).toBeLessThanOrEqual(seite.wettbewerb.starts);
      for (const x of [...seite.momente, ...seite.geburten.tiere, ...seite.abschiede.tiere, ...seite.wettbewerb.beste]) expect(imJahr(x.woche)).toBe(true);
      expect(seite.momente.map((m) => m.woche)).toEqual([...seite.momente.map((m) => m.woche)].sort((a, b) => a - b));
      for (const m of seite.momente) expect(m.text).toMatch(/^[^{}]+$/);
      // Namen der Geburten dürfen mit verkauften Tieren gehen oder nachträglich vergeben werden, alles andere bleibt.
      const { geburten, ...rest } = frueher.get(j)!;
      const { geburten: g, ...restJetzt } = seite;
      expect(restJetzt).toEqual(rest);
      expect([g.anzahl, g.beiHaltern]).toEqual([geburten.anzahl, geburten.beiHaltern]);
    }
    expect([...frueher.values()].some((x) => x.bild !== null)).toBe(true);
    expect([...frueher.values()].some((x) => x.wettbewerb.siege > 0)).toBe(true);
  }, 120000);
});
