/** Merles Frage von unterwegs (ADR 0071): Anlass, Antwort, Wirkung auf Rückkehr und Ausgang. */
import { describe, expect, it } from 'vitest';
import {
  EXPEDITION, EXPEDITIONEN, EXPEDITION_IDS, EXPEDITION_TEXTE, REISE_ANTWORTEN, REISE_ANTWORT_IDS, type ExpeditionDef, type ExpeditionId,
  type ReiseAntwort, type Spielstand, alleSprechtexte, beantworteReisefrage, brecheAuf, deserialisiere, haltInfo, halbzeitWoche, istUnterwegs, naechsteWoche,
  offeneReisefragen, pinnwand, pruefeReiseantwort, reisefrage, rueckkehrWoche, serialisiere, unterwegs, weiter,
} from '../../src/index.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, reich } from './hilfen.ts';

const ID: ExpeditionId = 'nordklippen';

/** Ein Drache auf dem Weg zu den Nordklippen; `entwicklung` verschiebt die Chance. */
function aufbruch(seed = 1, entwicklung = 0.5, id: ExpeditionId = ID, wochen = EXPEDITIONEN[id].wochen[0]): { s: Spielstand; a: string } {
  const t = fuegeTierHinzu(reich(leeresGestuet(seed)), { art: 'funkendrache', geschlecht: 'weiblich', entwicklung, aenderung: { bindung: 60, rufname: 'Glut' } });
  const s0 = t.stand;
  const s: Spielstand = {
    ...s0, gestuet: { ...s0.gestuet, ruf: 100 },
    ausfluege: {
      ...s0.ausfluege, gegenstaende: ['seil', 'proviant', 'laterne', 'fernrohr'] as const, geruechte: ['kristallhoehlen', 'gletscher', 'wildweiden'] as const,
      erlebt: { 'wrack-ebbe': { anzahl: 1, ersteWoche: 0, ersterDrache: t.id, gewaehlt: [], abgeschlossen: 0 } },
    },
    expeditionen: { ...s0.expeditionen, erlebt: id === 'wildweiden' ? {} : { wildweiden: { versuche: 1, ersteWoche: 0, ersterDrache: t.id, gelungen: 0, guete: 'gelungen' as const } } },
  };
  return { s: brecheAuf(aendereDrache(s, t.id, { erschoepfung: 0 }), id, t.id, wochen), a: t.id };
}

function zurHalbzeit(seed = 1, entwicklung = 0.5, id: ExpeditionId = ID): { s: Spielstand; a: string; briefId: string } {
  const r = aufbruch(seed, entwicklung, id);
  let s = r.s;
  const halb = halbzeitWoche(s.expeditionen.unterwegs[0]!);
  while (s.woche < halb) s = naechsteWoche(s).stand;
  return { s, a: r.a, briefId: s.post.find((b) => b.art === 'unterwegs')!.id };
}

function bisZurueck(s0: Spielstand, a: string): Spielstand {
  let s = s0;
  while (istUnterwegs(s, a)) s = naechsteWoche(s).stand;
  return s;
}

describe('Merles Frage von unterwegs', () => {
  it('kommt mit dem Brief zur Halbzeit, mit zwei Antworten in den Worten der Reise', () => {
    for (const id of EXPEDITION_IDS) {
      const { s, briefId } = zurHalbzeit(3, 1, id);
      const f = reisefrage(s, briefId)!;
      const def: ExpeditionDef = EXPEDITIONEN[id];
      expect(f.frage).toBe(def.frage.text);
      expect(f.antworten.map((x) => x.text)).toEqual(REISE_ANTWORT_IDS.map((x) => def.frage.antworten[x]));
      expect(f.gewaehlt).toBeNull();
    }
  });

  it('hält „Weiter“ einmal an und ist mit der Antwort erledigt', () => {
    let r = weiter(aufbruch().s);
    for (let i = 0; i < 4 && offeneReisefragen(r.stand).length === 0; i++) r = weiter(r.stand);
    const f = offeneReisefragen(r.stand)[0]!;
    const h = (s: Spielstand) => haltInfo(s).halte.find((x) => x.briefId === f.briefId);
    expect(h(r.stand)).toMatchObject({ art: 'brief', ort: 'post', entscheidung: true, erledigt: false });
    expect(h(beantworteReisefrage(r.stand, f.briefId, 'wagnis'))!.erledigt).toBe(true);
  });

  it('lässt sich einmal beantworten und nach der Rückkehr nicht mehr; andere Briefe fragen nichts', () => {
    const { s, a, briefId } = zurHalbzeit();
    const b = beantworteReisefrage(s, briefId, 'zeit');
    expect(reisefrage(b, briefId)!.gewaehlt).toBe('zeit');
    expect(pruefeReiseantwort(b, briefId)).toBe(EXPEDITION_TEXTE.schonBeantwortet);
    expect(() => beantworteReisefrage(b, briefId, 'wagnis')).toThrow(EXPEDITION_TEXTE.schonBeantwortet);
    const z = bisZurueck(s, a);
    expect(offeneReisefragen(z)).toEqual([]);
    expect(pruefeReiseantwort(z, briefId)).toBe(EXPEDITION_TEXTE.frageVorbei);
    for (const x of z.post) expect(reisefrage(z, x.id)).toBeNull();
  });

  it('„Zeit“ verschiebt die Rückkehr überall um eine Woche und schickt keinen zweiten Brief; „Wagnis“ nicht', () => {
    for (const antwort of REISE_ANTWORT_IDS) {
      const { s, a, briefId } = zurHalbzeit();
      const plan = rueckkehrWoche(s.expeditionen.unterwegs[0]!);
      const b = beantworteReisefrage(s, briefId, antwort);
      const soll = plan + REISE_ANTWORTEN[antwort].wochen;
      expect(unterwegs(b)[0]!.zurueck).toBe(soll);
      expect(b.post.find((x) => x.id === briefId)!.folgen).toEqual([unterwegs(b)[0]!.zurueckText]);
      const z = bisZurueck(b, a);
      expect(z.woche).toBe(soll);
      expect(z.post.filter((x) => x.art === 'unterwegs')).toHaveLength(1);
      const { rueckkehr } = REISE_ANTWORTEN[antwort];
      expect([rueckkehr.gelungen, rueckkehr.misslungen].some((t) => z.post.find((x) => x.art === 'rueckkehr')!.text.includes(t))).toBe(true);
    }
  });

  it('Zeit lässt nie etwas misslingen, was sonst gelänge; Wagnis nie etwas gelingen, was sonst misslänge; es glänzt öfter', () => {
    const zahl = { plan: { gelungen: 0, glanz: 0 }, zeit: { gelungen: 0, glanz: 0 }, wagnis: { gelungen: 0, glanz: 0 } };
    for (let seed = 1; seed <= 60; seed++) {
      const { s, a, briefId } = zurHalbzeit(seed, 0.5);
      const ausgang = (antwort: ReiseAntwort | null) => bisZurueck(antwort ? beantworteReisefrage(s, briefId, antwort) : s, a).expeditionen.erlebt[ID]!;
      const e = { plan: ausgang(null), zeit: ausgang('zeit'), wagnis: ausgang('wagnis') };
      if (e.plan.guete) expect(e.zeit.guete).toBeDefined();
      if (e.wagnis.guete) expect(e.plan.guete).toBeDefined();
      for (const k of ['plan', 'zeit', 'wagnis'] as const) {
        if (e[k].guete) zahl[k].gelungen++;
        if (e[k].guete === 'glaenzend') zahl[k].glanz++;
      }
    }
    expect(zahl.zeit.gelungen).toBeGreaterThan(zahl.plan.gelungen);
    expect(zahl.wagnis.gelungen).toBeLessThan(zahl.plan.gelungen);
    expect(zahl.wagnis.glanz).toBeGreaterThan(zahl.plan.glanz);
  });

  it('eine nachgeschobene Woche zählt weniger als eine geplante', () => {
    expect(REISE_ANTWORTEN.zeit.punkte).toBeLessThan(EXPEDITION.jeWocheMehr * REISE_ANTWORTEN.zeit.wochen);
  });

  it('der Zettel „Unterwegs“ führt zur Frage, nach der Antwort wieder zum Drachen', () => {
    const { s, briefId } = zurHalbzeit();
    const zettel = (x: Spielstand) => pinnwand(x).eintraege.find((e) => e.art === 'unterwegs')!;
    expect(zettel(s).ziel).toEqual({ art: 'brief', briefId });
    expect(zettel(beantworteReisefrage(s, briefId, 'zeit')).ziel).toMatchObject({ art: 'steckbrief' });
  });

  it('Frage und Satz zur Antwort stehen auf der Aufnahmeliste und werden vorgelesen', () => {
    const liste = new Map(alleSprechtexte().map((e) => [e.id, e.text]));
    for (const antwort of REISE_ANTWORT_IDS) {
      const { s, a, briefId } = zurHalbzeit();
      const f = reisefrage(s, briefId)!;
      expect(f.aufnahmen.map((id) => liste.get(id))).toEqual([f.frage]);
      const { post } = bisZurueck(beantworteReisefrage(s, briefId, antwort), a);
      const gesagt = post.find((x) => x.art === 'rueckkehr')!.aufnahmen!.map((id) => liste.get(id));
      expect(gesagt).not.toContain(undefined);
      expect(Object.values(REISE_ANTWORTEN[antwort].rueckkehr)).toContain(gesagt.at(-2));
    }
  });

  it('übersteht Speichern und Laden, mit und ohne Antwort', () => {
    const { s, briefId } = zurHalbzeit();
    for (const x of [s, beantworteReisefrage(s, briefId, 'wagnis')]) expect(deserialisiere(serialisiere(x))).toEqual(x);
  });
});
