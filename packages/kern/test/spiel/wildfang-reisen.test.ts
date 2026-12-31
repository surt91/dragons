/** Wiederholbare Wildfang-Reisen (ADR 0051): Zugang, Pause, trainierter Begleiter, verschiedene Tiere, kein Gewinn. */
import { describe, expect, it } from 'vitest';
import {
  AUFTRAG_REGELN, AUFZUCHT, DISZIPLINEN, EXPEDITIONEN, EXPEDITION_IDS, GEN_KATALOG, MARKT, SCHWIERIGKEIT_REIHENFOLGE, SPIEL_ART, SPIEL_ARTEN, WILDFANGREISE,
  type Drache, type ExpeditionDef, type ExpeditionId, type Spielstand, abenteuerbuchSeite, bindungsstufe, brecheAuf, deserialisiere, eigeneDrachen,
  erwarteteInzucht, expeditionen, expeditionsPlanung, expeditionsTexte, karte, naechsteWoche, phaenotypVon, pinnwand, pruefeExpedition, serialisiere,
  vermittlungspreis, verkaufeDrache, verkaufspreis,
} from '../../src/index.ts';
import { artFrequenzen } from '../../src/genetik/gruender.ts';
import { genotyp } from '../../src/genetik/genom.ts';
import { aussichtsPunkte } from '../../src/spiel/expedition.ts';
import { selteneAllele } from '../../src/spiel/erzeugung.ts';
import { erzeugeZufall } from '../../src/zufall.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, reich } from './hilfen.ts';

const def = (id: ExpeditionId): ExpeditionDef => EXPEDITIONEN[id];
const REISEN = EXPEDITION_IDS.filter((id) => def(id).wiederholbar);

/** Reiches Gestüt mit Ruf und Ausrüstung, die wilden Weiden sind gelungen, ein fertig trainierter Begleiter. */
function bereit(seed = 1, entwicklung = 1): { s: Spielstand; a: string } {
  const basis = reich(leeresGestuet(seed));
  const t = fuegeTierHinzu(basis, { art: 'glutdrache', geschlecht: 'weiblich', entwicklung, aenderung: { bindung: 60, rufname: 'Glut' } });
  const s: Spielstand = {
    ...t.stand,
    gestuet: { ...t.stand.gestuet, ruf: 80 },
    gebaeude: { ...t.stand.gebaeude, stall: 3 },
    ausfluege: { ...t.stand.ausfluege, gegenstaende: ['seil', 'proviant', 'laterne', 'fernrohr'] },
    expeditionen: { unterwegs: [], erlebt: { wildweiden: { versuche: 1, ersteWoche: 0, ersterDrache: t.id, gelungen: 0, guete: 'gelungen' } } },
  };
  return { s, a: t.id };
}

/** Eine Reise hin und zurück; der Begleiter ist danach wieder ausgeruht und trainiert. */
function reise(s: Spielstand, id: ExpeditionId, a: string): Spielstand {
  const w = def(id).wochen[0];
  let x = brecheAuf(s, id, a, w);
  for (let i = 0; i < w; i++) x = naechsteWoche(x).stand;
  const d = x.drachen[a]!;
  return aendereDrache(x, a, { erschoepfung: 0, entwicklung: s.drachen[a]!.entwicklung, stimmung: d.stimmung });
}

/** Ohne die Pause abzuwarten (nur zum Sammeln vieler Versuche). */
const ohnePause = (s: Spielstand, id: ExpeditionId): Spielstand => {
  const { zuletzt: _, ...e } = s.expeditionen.erlebt[id]!;
  return { ...s, expeditionen: { ...s.expeditionen, erlebt: { ...s.expeditionen.erlebt, [id]: e } } };
};
const wildfaenge = (s: Spielstand): Drache[] => eigeneDrachen(s).filter((d) => d.hoechsterloes !== undefined);
const genomText = (d: Drache): string => JSON.stringify(GEN_KATALOG.loci.map((l) => genotyp(d.genom, l.id)));

/** Der erste Wildfang einer Reise über mehrere Seeds. */
function ersterFang(id: ExpeditionId): { s: Spielstand; d: Drache; a: string } {
  for (let seed = 1; seed <= 20; seed++) {
    const { s, a } = bereit(seed);
    const x = reise(s, id, a);
    const d = wildfaenge(x)[0];
    if (d) return { s: x, d, a };
  }
  throw new Error(`${id}: in 20 Seeds kein Wildfang`);
}

describe('Wildfang-Reisen: Zugang', () => {
  it('jede Art des Spiels hat genau eine Region mit eigener Reise', () => {
    expect(REISEN.map((id) => def(id).erfolg.wildfang!.art).sort()).toEqual([...SPIEL_ARTEN].sort());
    expect(new Set(REISEN.map((id) => def(id).region)).size).toBe(REISEN.length);
  });

  it('bekannt erst, wenn die wilden Weiden gelungen sind; die Pinnwand wirbt nicht für sie', () => {
    const { s } = bereit();
    const ohne: Spielstand = { ...s, expeditionen: { unterwegs: [], erlebt: {} } };
    expect(expeditionen(ohne).filter((x) => x.wiederholbar)).toEqual([]);
    expect(expeditionen(s).filter((x) => x.wiederholbar).map((x) => x.id)).toEqual(REISEN);
    expect(pinnwand(s).eintraege.filter((z) => z.art === 'expedition')).toEqual([]);
  });

  it('seltene Arten verlangen den Ruf der Händlerin', () => {
    const { s, a } = bereit();
    for (const id of REISEN) {
      const v = SPIEL_ART[def(id).erfolg.wildfang!.art].verbreitung;
      const ohneRuf = pruefeExpedition({ ...s, gestuet: { ...s.gestuet, ruf: 0 } }, id, a, def(id).wochen[0]);
      if (v.art === 'selten') expect(ohneRuf).toContain(`Ruf ${v.abRuf}`);
      else expect(ohneRuf).toBeNull();
    }
  });

  it('nur ein trainierter Begleiter bricht auf; Reifen allein genügt nicht, der Grund nennt die Werte', () => {
    expect(WILDFANGREISE.mindestTraining).toBeGreaterThan(AUFZUCHT.reifeOhneTraining);
    const { s, a } = bereit(1, AUFZUCHT.reifeOhneTraining);
    for (const id of REISEN) {
      expect(pruefeExpedition(s, id, a, def(id).wochen[0])).toMatch(/mehr Training: .*Ausdauer/);
      expect(() => brecheAuf(s, id, a, def(id).wochen[0])).toThrow(/Training/);
      const t = bereit(1, WILDFANGREISE.mindestTraining);
      expect(pruefeExpedition(t.s, id, t.a, def(id).wochen[0])).toBeNull();
    }
  });
});

describe('Wildfang-Reisen: Ausgang und Pause', () => {
  it('kostet immer das Gold, ruht nach jeder Rückkehr und geht danach wieder, auch nach dem Gelingen', () => {
    const ausgaenge = new Set<boolean>();
    for (let seed = 1; seed <= 30; seed++) {
      const { s, a } = bereit(seed, WILDFANGREISE.mindestTraining);
      const id = REISEN[seed % REISEN.length]!;
      expect(brecheAuf(s, id, a, def(id).wochen[0]).gestuet.geld).toBe(s.gestuet.geld - def(id).kosten);
      const x = reise(s, id, a);
      const gelungen = wildfaenge(x).length === 1;
      ausgaenge.add(gelungen);
      expect(x.expeditionen.erlebt[id]!.gelungen !== undefined, `Seed ${seed}`).toBe(gelungen);
      expect(x.expeditionen.erlebt[id]!.zuletzt).toBe(x.woche);
      expect(pruefeExpedition(x, id, a, def(id).wochen[0])).toMatch(/ruht noch/);
      const andere = REISEN.find((y) => y !== id)!;
      expect(pruefeExpedition(x, andere, a, def(andere).wochen[0])).toBeNull();
      const spaeter = (n: number): Spielstand => ({ ...x, woche: x.woche + n });
      expect(pruefeExpedition(spaeter(WILDFANGREISE.pauseWochen - 1), id, a, def(id).wochen[0])).toMatch(/ruht noch/);
      expect(pruefeExpedition(spaeter(WILDFANGREISE.pauseWochen), id, a, def(id).wochen[0])).toBeNull();
    }
    expect(ausgaenge).toEqual(new Set([true, false]));
  });

  it('das erste Gelingen bleibt festgehalten, auch wenn spätere Reisen gelingen', () => {
    let mehrfach = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const { s, a } = bereit(seed);
      let x = s;
      const erfolge: number[] = [];
      for (let i = 0; i < 4; i++) {
        x = ohnePause(reise(x, 'glutkluefte', a), 'glutkluefte');
        const e = x.expeditionen.erlebt['glutkluefte']!;
        if (e.gelungen === x.woche) erfolge.push(x.woche);
        for (const d of wildfaenge(x)) x = verkaufeDrache(x, d.id).stand;
        if (erfolge.length > 0) expect(e.erstmalsGelungen ?? e.gelungen, `Seed ${seed}`).toBe(erfolge[0]);
        expect(e.gelungen).toBe(erfolge.at(-1));
      }
      if (erfolge.length > 1) mehrfach++;
    }
    expect(mehrfach).toBeGreaterThan(0);
  });

  it('frühere Versuche helfen nicht', () => {
    const { s, a } = bereit(2, WILDFANGREISE.mindestTraining);
    for (const id of REISEN) {
      const mit = (versuche: number): Spielstand => ({ ...s, expeditionen: { ...s.expeditionen, erlebt: { ...s.expeditionen.erlebt, [id]: { versuche, ersteWoche: 0, ersterDrache: a } } } });
      const basis = aussichtsPunkte(s, id, a).summe;
      for (const n of [1, 5, 50]) expect(aussichtsPunkte(mit(n), id, a).summe).toBe(basis);
      expect(expeditionsPlanung(mit(5), id).kandidaten[0]!.einfluesse.map((e) => e.art)).not.toContain('versuche');
    }
  });

  it('ist im Buch und auf der Karte nie abgeschlossen', () => {
    const { s } = ersterFang('funkenlichtung');
    const e = abenteuerbuchSeite(s, 'wald')!.eintraege.find((x) => x.art === 'expedition')!;
    expect(e.zustand).toBe('erlebt');
    expect(karte(s).wald.zustand).not.toBe('abgeschlossen');
  });
});

describe('Wildfang-Reisen: die Tiere', () => {
  it('jeder Versuch bringt ein anderes Tier; derselbe Stand bringt dasselbe', () => {
    let mehrere = 0;
    for (const seed of [1, 2, 3, 4]) {
      const { s, a } = bereit(seed);
      let x = s;
      const tiere: Drache[] = [];
      for (let i = 0; i < 5; i++) {
        const naechste = reise(x, 'glutkluefte', a);
        expect(wildfaenge(reise(x, 'glutkluefte', a)).map(genomText)).toEqual(wildfaenge(naechste).map(genomText));
        x = ohnePause(naechste, 'glutkluefte');
        // Der Stall bleibt frei: Jeder Wildfang zieht gleich wieder aus.
        for (const d of wildfaenge(x)) {
          tiere.push(d);
          x = verkaufeDrache(x, d.id).stand;
        }
      }
      if (tiere.length > 1) mehrere++;
      expect(new Set(tiere.map(genomText)).size, `Seed ${seed}`).toBe(tiere.length);
    }
    expect(mehrere).toBeGreaterThan(1);
  });

  it('scheu, ohne Zertifikat, gesund und mit niemandem verwandt', () => {
    for (const id of REISEN) {
      const { s, d } = ersterFang(id);
      expect(bindungsstufe(d.bindung)).toBe('scheu');
      expect(d.zertifikate).toEqual([]);
      expect(phaenotypVon(d).erkrankungen).toEqual([]);
      for (const x of eigeneDrachen(s)) if (x.id !== d.id) expect(erwarteteInzucht(s.stammbaum, x.id, d.id)).toBe(0);
    }
  });

  it('trägt seltene Allele der Art; je besser der Ausgang, desto mehr', () => {
    const n = WILDFANGREISE.selteneAllele;
    expect(n.knapp).toBeLessThan(n.gelungen);
    expect(n.gelungen).toBeLessThan(n.glaenzend);
    for (const art of SPIEL_ARTEN) {
      for (let seed = 1; seed <= 20; seed++) {
        const g = selteneAllele(art, erzeugeZufall(seed), n.glaenzend, { loci: WILDFANGREISE.selteneLoci, seltenBis: WILDFANGREISE.seltenBis });
        expect(Object.keys(g)).toHaveLength(n.glaenzend);
        for (const [locus, [selten]] of Object.entries(g)) {
          const p = artFrequenzen(art, GEN_KATALOG.nachId[locus]!)[selten!]!;
          expect(p).toBeGreaterThan(0);
          expect(p).toBeLessThanOrEqual(WILDFANGREISE.seltenBis);
        }
      }
    }
  });
});

describe('Wildfang-Reisen: kein Gewinn', () => {
  it('auf jedem Grad bringt ein Wildfang nie die Reisekosten ein, auch nicht Jahre später mit Titeln', () => {
    for (const schwierigkeit of SCHWIERIGKEIT_REIHENFOLGE) {
      for (const id of REISEN) {
        const { s: vorher, d } = ersterFang(id);
        const kosten = expeditionen({ ...vorher, schwierigkeit }).find((x) => x.id === id)!.kosten;
        const titel: Drache['titel'] = DISZIPLINEN.flatMap((disziplin) => [{ art: 'champion', disziplin }, { art: 'meister', liga: 'koeniglich', disziplin }] as const);
        const s = aendereDrache({ ...vorher, schwierigkeit, woche: vorher.woche + 40 }, d.id, {
          titel, entwicklung: Object.fromEntries(Object.keys(d.entwicklung).map((k) => [k, 1])) as Drache['entwicklung'],
        });
        const ohneGrenze = aendereDrache(s, d.id, { hoechsterloes: undefined });
        expect(verkaufspreis(ohneGrenze, d.id)).toBeGreaterThan(verkaufspreis(s, d.id));
        expect(verkaufspreis(s, d.id)).toBeLessThan(kosten);
        expect(vermittlungspreis(s, d.id)).toBeLessThan(kosten);
        expect(verkaufeDrache(s, d.id).erloes).toBeLessThan(kosten);
      }
    }
  });

  it('auch der höchste Goldlohn eines Lieferauftrags deckt die Reise nicht', () => {
    const zuschlag = 2 * AUFTRAG_REGELN.goldJeMerkmal + AUFTRAG_REGELN.goldSelteneArt;
    const hoechster = Math.max(AUFTRAG_REGELN.goldBasis, ...SPIEL_ARTEN.map((x) => MARKT.grundwert[x])) + zuschlag;
    for (const id of REISEN) expect(def(id).kosten, id).toBeGreaterThan(hoechster);
  });

  it('die einmaligen Wildweiden bleiben einmalig, ohne Pause und ohne Verkaufsgrenze', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const b = bereit(seed);
      const s: Spielstand = { ...b.s, expeditionen: { unterwegs: [], erlebt: {} }, ausfluege: { ...b.s.ausfluege, geruechte: ['wildweiden'] } };
      const x = reise(s, 'wildweiden', b.a);
      expect(wildfaenge(x)).toEqual([]);
      expect(x.expeditionen.erlebt.wildweiden).not.toHaveProperty('zuletzt');
      const grund = pruefeExpedition(x, 'wildweiden', b.a, 3);
      if (x.expeditionen.erlebt.wildweiden!.gelungen !== undefined) expect(grund).toMatch(/schon gelungen/);
      else expect(grund).toBeNull();
    }
  });
});

describe('Wildfang-Reisen: Spielstand', () => {
  it('ein Stand mit Wildfang und Pause übersteht Speichern und Laden; ohne die Felder gibt es weder Pause noch Grenze', () => {
    const { s, d, a } = ersterFang('steinmoor');
    expect(deserialisiere(serialisiere(s))).toEqual(s);
    const { hoechsterloes: _, ...alt } = d;
    const ohne = ohnePause({ ...s, drachen: { ...s.drachen, [d.id]: alt } }, 'steinmoor');
    const geladen = deserialisiere(serialisiere(ohne));
    expect(geladen).toEqual(ohne);
    expect(pruefeExpedition(geladen, 'steinmoor', a, 4)).toBeNull();
    expect(verkaufspreis(geladen, d.id)).toBeGreaterThan(0);
  });
});

describe('Jahreszeiten der Reisen', () => {
  // Die Reise startet der Spieler selbst, zu jeder Zeit: Statt einer Sperre gibt es Fassungen (Auftraggeber, 2026-12-31).
  const UNPASSEND = {
    fruehling: /Schnee|gefroren|Frost|Laub|Eis\b/, sommer: /Schnee|gefroren|Frost|Laub|Eis\b/, herbst: /Schnee|gefroren|Frost|Blüte/,
    winter: /Blüte|Farn|Gewitter|Regen|gras|Gras|Laub/,
  };
  const wilde = EXPEDITION_IDS.filter((id) => def(id).erfolg.wildfang);

  it('kein Text widerspricht seiner Jahreszeit', () => {
    expect(wilde).toHaveLength(6);
    for (const id of wilde) for (const [zeit, falsch] of Object.entries(UNPASSEND) as [keyof typeof UNPASSEND, RegExp][]) {
      for (const text of Object.values(expeditionsTexte(def(id), zeit))) expect(text, `${id} im ${zeit}`).not.toMatch(falsch);
    }
  });

  it('Planung und Briefe nehmen die Fassung der Woche, in der sie erscheinen', () => {
    const { s, a } = bereit();
    const id = 'funkenlichtung';
    const beschreibung = (woche: number) => expeditionen({ ...s, woche }).find((x) => x.id === id)!.beschreibung;
    expect([2, 8, 14, 20].map(beschreibung)).toEqual((['fruehling', 'sommer', 'herbst', 'winter'] as const).map((z) => expeditionsTexte(def(id), z).beschreibung));
    // Aufbruch in der letzten Herbstwoche: Schon der Brief von unterwegs kommt aus dem Schnee.
    let x = brecheAuf({ ...s, woche: 17 }, id, a, def(id).wochen[0]);
    for (let i = 0; i < def(id).wochen[0]; i++) x = naechsteWoche(x).stand;
    const brief = x.post.find((b) => b.art === 'unterwegs')!;
    expect(brief.text).toContain('ganz still im Schnee');
  });
});
