import { describe, expect, it } from 'vitest';
import {
  ARTKLASSEN, NPC_FELD, RUF, SPIEL_ARTEN, SPIEL_ART, type Spielstand, VERBREITETE_ARTEN, ausdruecken, deckkatalog, deckruedenDerSaison,
  type Zufall, erzeugeZufall, festtageImJahr, gegnerfeld, gelegeChance, gelegeSpanne, genotyp, hauptart, istFlugfaehig, kreuzbarkeit, neuesSpiel,
  phaenotypLabel, pruefePartner, pruefeStart, pruefeVerpaarung, rassestandard, standardvergleich, verdecktIm,
} from '../../src/index.ts';
import { frischesAngebot } from '../../src/spiel/markt.ts';
import { legeEier } from '../../src/spiel/zucht.ts';
import { schluepfling } from '../../src/spiel/erzeugung.ts';
import { fuegeTierHinzu, leeresGestuet } from './hilfen.ts';

const LINDWURM_RUF = (() => {
  const v = SPIEL_ART.lindwurm.verbreitung;
  if (v.art !== 'selten') throw new Error('Lindwurm ist als seltene Art gedacht');
  return v.abRuf;
})();

/** Ein Weibchen der Art `mutter` und ein Männchen der Art `vater`, zuchtreif, im Frühling. */
function paar(mutter: (typeof SPIEL_ARTEN)[number], vater: (typeof SPIEL_ARTEN)[number], seed = 1) {
  let s: Spielstand = { ...leeresGestuet(seed), woche: 0 };
  const m = fuegeTierHinzu(s, { art: mutter, geschlecht: 'weiblich', alter: 60 });
  s = m.stand;
  const v = fuegeTierHinzu(s, { art: vater, geschlecht: 'maennlich', alter: 60 });
  return { s: v.stand, m: m.id, v: v.id };
}

/** Schlüpflinge aus einer Verpaarung (ohne Bruthaus), deterministisch je Zufallsstrom. */
function nachwuchs(s: Spielstand, m: string, v: string, n: number, z: Zufall) {
  const { eier } = legeEier(s, m, v, n, z);
  return eier.map((e, i) => schluepfling(e, { mutter: s.drachen[m], vater: s.drachen[v] }, `T-${i}`, i % 2 ? 'weiblich' : 'maennlich', false, 0, z));
}

describe('Lindwurm: Erbgut und verdeckte Flügel (ADR 0017)', () => {
  it('ist flügellos (w/w), trägt aber Flügelform und Spannweite verdeckt; der Skelettspiegel liest sie als „verdeckt“', () => {
    const { s, m } = paar('lindwurm', 'lindwurm');
    const d = s.drachen[m]!;
    expect(genotyp(d.genom, 'WING')).toEqual(['w', 'w']);
    expect(istFlugfaehig(d)).toBe(false);
    const ph = ausdruecken(d.genom, { musterSeed: d.musterSeed });
    expect(ph.aussehen.bauplan).toBe('wurm');
    expect(ph.aussehen.fluegel).toBe(0);
    expect(genotyp(d.genom, 'WSHAPE')).toHaveLength(2);
    expect(verdecktIm(d.genom, 'WSHAPE')).toBe(true);
    expect(verdecktIm(d.genom, 'WING')).toBe(false);
    expect(phaenotypLabel('WSHAPE', genotyp(d.genom, 'WSHAPE'), true)).toMatch(/^verdeckt: .*flügel/);
    expect(phaenotypLabel('WING', ['W', 'w'])).toBe('Stummelflügel');
    expect(phaenotypLabel('WING', ['w', 'w'])).toBe('flügellos');
  });

  it('legt Gelege mit einem Ei (Art-Basis 1, das Gen CLUTCH verschiebt um höchstens eins)', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { s, m } = paar('lindwurm', 'lindwurm', seed);
      const g = gelegeSpanne(s.drachen[m]!);
      expect(g.min).toBe(1);
      expect(g.max).toBeLessThanOrEqual(2);
    }
  });

  it('Kreuzungen: Wyvern × Lindwurm ist fern und meist steril, Glut- und Funkendrache × Lindwurm brauchen ein Ritual', () => {
    const fern = kreuzbarkeit('wyvern', 'lindwurm');
    expect(fern).toMatchObject({ distanz: 4, stufe: 'fern', ritualNoetig: false });
    expect(fern.nachwuchsFruchtbarkeit).toBeLessThanOrEqual(0.1);
    for (const art of ['glutdrache', 'funkendrache'] as const) {
      expect(kreuzbarkeit(art, 'lindwurm').ritualNoetig).toBe(true);
      const { s, m, v } = paar(art, 'lindwurm');
      expect(gelegeChance(s, s.drachen[m]!, s.drachen[v]!, kreuzbarkeit(art, 'lindwurm'))).toBe(0);
      expect(pruefeVerpaarung(s, m, v)).toMatch(/Ritual/);
      const r = paar('lindwurm', art);
      expect(pruefeVerpaarung(r.s, r.m, r.v)).toMatch(/Ritual/);
    }
    const w = paar('wyvern', 'lindwurm');
    expect(pruefeVerpaarung(w.s, w.m, w.v)).toBeNull();
  });

  it('Kriechwyvern (Wyvern × Lindwurm): zweibeinig mit Stummelflügeln, fliegt nicht, meist steril', () => {
    const { s, m, v } = paar('wyvern', 'lindwurm');
    const z = erzeugeZufall(4);
    const kinder = [1, 2, 3, 4].flatMap(() => nachwuchs(s, m, v, 3, z));
    expect(kinder.length).toBeGreaterThan(0);
    for (const k of kinder) {
      expect(genotyp(k.genom, 'WING').sort()).toEqual(['W', 'w']);
      const a = ausdruecken(k.genom, { musterSeed: k.musterSeed }).aussehen;
      expect(a.bauplan).toBe('wyvern');
      expect(a.fluegel).toBeGreaterThan(0);
      expect(a.fluegel).toBeLessThan(0.6);
      expect(istFlugfaehig(k)).toBe(false);
      expect(hauptart(k.artanteile)).toBeNull();
      expect(k.fruchtbarkeitsFaktor).toBeLessThanOrEqual(0.1);
    }
  });

  it('verdeckte Flügel kehren zurück: Unter den Enkeln zweier Kriechwyvern fliegen manche wieder, auch mit der Flügelform des Lindwurms', () => {
    // Zwei Kriechwyvern, die (selten) fruchtbar sind: Der Lindwurm-Elternteil trägt Segelflügel verdeckt.
    let s: Spielstand = { ...leeresGestuet(3), woche: 0 };
    const segel = { WSHAPE: ['segel', 'segel'] as const };
    const lw = fuegeTierHinzu(s, { art: 'lindwurm', geschlecht: 'maennlich', alter: 60, genotypen: segel });
    s = lw.stand;
    const wy = fuegeTierHinzu(s, { art: 'wyvern', geschlecht: 'weiblich', alter: 60 });
    s = wy.stand;
    const z = erzeugeZufall(5);
    const f1 = nachwuchs(s, wy.id, lw.id, 2, z);
    const ma = fuegeTierHinzu(s, { art: 'wyvern', geschlecht: 'weiblich', alter: 60, aenderung: { genom: f1[0]!.genom, artanteile: f1[0]!.artanteile, fruchtbarkeitsFaktor: 1 } });
    s = ma.stand;
    const pa = fuegeTierHinzu(s, { art: 'wyvern', geschlecht: 'maennlich', alter: 60, aenderung: { genom: f1[1]!.genom, artanteile: f1[1]!.artanteile, fruchtbarkeitsFaktor: 1 } });
    s = pa.stand;
    const f2 = Array.from({ length: 20 }, () => nachwuchs(s, ma.id, pa.id, 3, z)).flat();
    const fluegel = f2.map((k) => [...genotyp(k.genom, 'WING')].sort().join(''));
    // 1 : 2 : 1 – Flügel, Stummelflügel, flügellos
    expect(fluegel.some((g) => g === 'WW')).toBe(true);
    expect(fluegel.some((g) => g === 'ww')).toBe(true);
    const fliegen = f2.filter((k) => genotyp(k.genom, 'WING').join('') === 'WW');
    expect(fliegen.every((k) => istFlugfaehig(k))).toBe(true);
    // Segelflügel (vom Lindwurm, dominant über die Sichel des Wyvern) zeigen sich bei einem Teil der fliegenden Enkel.
    expect(fliegen.some((k) => genotyp(k.genom, 'WSHAPE').includes('segel'))).toBe(true);
  });
});

describe('Lindwurm im Spiel: Standard, Artklasse, Händler, Deckkatalog (ADR 0017)', () => {
  it('ist eine spielbare, aber seltene Art: eigene Artklasse, keine Lieblingsart der Rivalen, nicht in Flugrennen der NPCs', () => {
    expect(SPIEL_ARTEN).toContain('lindwurm');
    expect(ARTKLASSEN).toContain('lindwurm');
    expect(VERBREITETE_ARTEN).not.toContain('lindwurm');
    for (const liga of ['dorf', 'regional', 'koeniglich'] as const) expect(NPC_FELD[liga].rennArten.lindwurm).toBe(0);
    expect(rassestandard('lindwurm')).toMatchObject({ idealstandard: true, name: 'Standard Lindwurm' });
  });

  it('startet in der Artklasse Lindwurm gegen ein Feld aus Lindwürmern; Gründer und Wildtiere anderer Arten nicht', () => {
    const { s, m } = paar('lindwurm', 'lindwurm');
    const fest = festtageImJahr(1).find((f) => f.klasse === 'art')!;
    const t = { ...s, woche: fest.woche };
    const klasse = fest.veranstaltungen.find((v) => v.liga === 'dorf' && v.klasse === 'lindwurm')!;
    expect(pruefeStart(t, klasse.id, m)).toBeNull();
    const funken = fest.veranstaltungen.find((v) => v.liga === 'dorf' && v.klasse === 'funkendrache')!;
    expect(pruefeStart(t, funken.id, m)).toMatch(/Artklasse/);
    for (let seed = 1; seed <= 5; seed++) expect(gegnerfeld(seed, klasse).every((g) => g.art === 'lindwurm')).toBe(true);
    expect(standardvergleich(t, m).art).toBe('lindwurm');
  });

  it('Händler: ab dem Ruf der Art zusätzlich ein Lindwurm; das übrige Angebot bleibt dasselbe', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const basis = neuesSpiel(seed);
      const mit = (ruf: number) => frischesAngebot({ ...basis, gestuet: { ...basis.gestuet, ruf } }, erzeugeZufall(seed * 31)).markt.angebot;
      const ohne = mit(LINDWURM_RUF - 1);
      const mitLw = mit(LINDWURM_RUF);
      expect(ohne.some((a) => hauptart(a.drache.artanteile) === 'lindwurm')).toBe(false);
      expect(mitLw.filter((a) => hauptart(a.drache.artanteile) === 'lindwurm')).toHaveLength(1);
      expect(mitLw.slice(0, ohne.length)).toEqual(ohne);
      // Auch neben der namhaften Zucht: Sie bleibt das letzte Angebot.
      const namhaft = mit(RUF.namhafteZuchtAb);
      expect(hauptart(namhaft.at(-2)!.drache.artanteile)).toBe('lindwurm');
    }
  });

  it('Deckkatalog: ein Lindwurm-Rüde je Jahreszeit, sichtbar und nutzbar erst ab dem Ruf der Art; die übrigen Rüden bleiben', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const basis = { ...neuesSpiel(seed), woche: 30 };
      const roh = deckruedenDerSaison(seed, 30);
      const lw = roh.filter((d) => hauptart(d.artanteile) === 'lindwurm');
      expect(lw).toHaveLength(1);
      expect(roh.at(-1)!.id).toBe(lw[0]!.id);
      const unten = { ...basis, gestuet: { ...basis.gestuet, ruf: LINDWURM_RUF - 1, geld: 5000 } };
      const oben = { ...basis, gestuet: { ...basis.gestuet, ruf: LINDWURM_RUF, geld: 5000 } };
      expect(deckkatalog(unten).map((r) => r.id)).toEqual(roh.slice(0, -1).map((d) => d.id));
      expect(deckkatalog(oben).map((r) => r.id)).toEqual(roh.map((d) => d.id));
      expect(pruefePartner(unten, lw[0]!.id)).toMatch(/gibt es in dieser Jahreszeit nicht/);
      expect(pruefePartner(oben, lw[0]!.id)).toBeNull();
      expect(deckkatalog(oben).at(-1)!.artId).toBe('lindwurm');
    }
  });
});
