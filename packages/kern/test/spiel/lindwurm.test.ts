import { describe, expect, it } from 'vitest';
import {
  NPC_FELD, veranstaltungenFuer, RUF, SPIEL_ARTEN, SPIEL_ART, type Spielstand, VERBREITETE_ARTEN, ausdruecken, deckkatalog, deckruedenDerSaison,
  type Zufall, erzeugeZufall, festtageImJahr, gegnerfeld, gelegeChance, gelegeSpanne, genotyp, hauptart, istFlugfaehig, kreuzbarkeit, neuesSpiel,
  auspraegungImTier, phaenotypLabel, pruefeLehrauftrag, pruefePartner, pruefeStart, pruefeVerpaarung, rassestandard, standardvergleich, verdecktIm,
  RENNKLASSE_REIHENFOLGE, type Rennwerte, basiswert, rennwert, stellePersonalEin, veranstaltungFuer, HYBRIDE, artBezeichnung, artMischung,
  kaufeGeraet, nachwuchsVorschau, prognose, sichtbareInfo,
  bereiteStartVor, werteStartAus,
} from '../../src/index.ts';
import { frischesAngebot } from '../../src/spiel/markt.ts';
import { legeEier } from '../../src/spiel/zucht.ts';
import { schluepfling } from '../../src/spiel/erzeugung.ts';
import { OHNE_GRAD, fuegeTierHinzu, leeresGestuet, reich } from './hilfen.ts';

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
    // Die Art der Ausprägung steht als Feld: verdeckt, Zwischenform, offen.
    expect(auspraegungImTier(d.genom, 'WSHAPE', genotyp(d.genom, 'WSHAPE')).auspraegungArt).toBe('verdeckt');
    expect(auspraegungImTier(d.genom, 'WING', ['W', 'w'])).toEqual({ auspraegung: 'Stummelflügel', auspraegungArt: 'zwischenform' });
    expect(auspraegungImTier(d.genom, 'WING', ['w', 'w']).auspraegungArt).toBe('offen');
  });

  it('legt Gelege mit einem Ei (Art-Basis 1, das Gen CLUTCH verschiebt um höchstens eins)', () => {
    // Mehrere Tiere in einem Stand: Im leeren Gestüt bestimmt die Nummer den Zufall, je Seed käme dasselbe Tier.
    let einzeln = 0;
    let s: Spielstand = { ...leeresGestuet(1), woche: 0 };
    for (let i = 0; i < 40; i++) {
      const m = fuegeTierHinzu(s, { art: 'lindwurm', geschlecht: 'weiblich', alter: 60 });
      s = m.stand;
      const g = gelegeSpanne(s.drachen[m.id]!);
      expect(g.min).toBeGreaterThanOrEqual(1);
      expect(g.max).toBeLessThanOrEqual(2);
      if (g.max === 1) einzeln++;
    }
    expect(einzeln).toBeGreaterThanOrEqual(20);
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
    // Ohne eigenen Standard misst ihn der Vergleich am nächsten Standard der spielbaren Arten und sagt das
    const k = kinder[0]!;
    const v2 = standardvergleich({ ...s, drachen: { ...s.drachen, [k.id]: k } }, k.id);
    expect(v2.naechsterStandard).toBe(true);
    expect(SPIEL_ARTEN).toContain(v2.art);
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

describe('Lindwurm im Spiel: Standard, Schau, Händler, Deckkatalog (ADR 0017, ADR 0037)', () => {
  it('ist eine spielbare, aber seltene Art: keine Lieblingsart der Rivalen, nicht in Flugrennen der NPCs', () => {
    expect(SPIEL_ARTEN).toContain('lindwurm');
    expect(VERBREITETE_ARTEN).not.toContain('lindwurm');
    for (const liga of ['dorf', 'regional', 'koeniglich'] as const) expect(NPC_FELD[liga].rennArten.flug.lindwurm).toBe(0);
    expect(rassestandard('lindwurm')).toMatchObject({ idealstandard: true, name: 'Standard Lindwurm' });
  });

  it('startet in der einheitlichen Schau gegen Rivalen und wird gegen den Lindwurm-Standard gemessen', () => {
    const { s, m } = paar('lindwurm', 'lindwurm');
    const fest = festtageImJahr(1)[0]!;
    const t = { ...s, woche: fest.woche };
    const schau = fest.veranstaltungen.find((v) => v.liga === 'dorf' && v.disziplin === 'schau')!;
    expect(pruefeStart(t, schau.id, m)).toBeNull();
    expect(standardvergleich(t, m)).toMatchObject({ art: 'lindwurm', naechsterStandard: false });
    const n = bereiteStartVor(t, schau.id, m);
    const r = werteStartAus(n.stand, n.vorbereitung.start.id, 0.5);
    expect(r.ergebnis.rangliste.filter((x) => x.eigen).every((x) => !x.gast)).toBe(true);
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
      // Auch neben der namhaften Zucht: Sie bleibt das letzte Angebot, davor stehen die seltenen Arten.
      const namhaft = mit(RUF.namhafteZuchtAb);
      expect(namhaft.slice(ohne.length, -1).map((a) => hauptart(a.drache.artanteile))).toContain('lindwurm');
      expect(VERBREITETE_ARTEN).toContain(hauptart(namhaft.at(-1)!.drache.artanteile));
    }
  });

  it('Deckkatalog: ein Lindwurm-Rüde je Jahreszeit, sichtbar und nutzbar erst ab dem Ruf der Art; die übrigen Rüden bleiben', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const basis = { ...neuesSpiel(seed), woche: 30 };
      const roh = deckruedenDerSaison(seed, 30);
      const lw = roh.filter((d) => hauptart(d.artanteile) === 'lindwurm');
      expect(lw).toHaveLength(1);
      // Die Rüden seltener Arten stehen hinter denen der verbreiteten.
      const verbreitet = roh.filter((d) => (VERBREITETE_ARTEN as readonly string[]).includes(hauptart(d.artanteile) ?? ''));
      expect(roh.slice(0, verbreitet.length)).toEqual(verbreitet);
      const unten = { ...basis, gestuet: { ...basis.gestuet, ruf: LINDWURM_RUF - 1, geld: 5000 } };
      const oben = { ...basis, gestuet: { ...basis.gestuet, ruf: LINDWURM_RUF, geld: 5000 } };
      expect(deckkatalog(unten).map((r) => r.id)).toEqual(verbreitet.map((d) => d.id));
      expect(deckkatalog(oben).map((r) => r.id)).toEqual([...verbreitet, lw[0]!].map((d) => d.id));
      expect(pruefePartner(unten, lw[0]!.id)).toMatch(/gibt es in dieser Jahreszeit nicht/);
      expect(pruefePartner(oben, lw[0]!.id)).toBeNull();
      expect(deckkatalog(oben).at(-1)!.artId).toBe('lindwurm');
    }
  });
});

describe('Bodenrennen: Rennklasse nach Bauplan (ADR 0017)', () => {
  const fest = festtageImJahr(1)[0]!;

  it('je Festtag und Liga ein Flug- und ein Bodenrennen auf derselben Strecke; das Flugrennen behält seine ID', () => {
    for (const f of festtageImJahr(2)) {
      for (const liga of ['dorf', 'regional', 'koeniglich'] as const) {
        const rennen = f.veranstaltungen.filter((v) => v.liga === liga && v.disziplin === 'rennen');
        expect(rennen.map((v) => v.rennklasse)).toEqual(RENNKLASSE_REIHENFOLGE);
        expect(new Set(rennen.map((v) => v.strecke))).toEqual(new Set([f.strecke]));
        expect(rennen.find((v) => v.rennklasse === 'flug')!.id).toBe(`${f.id}-${liga}-rennen`);
        expect(rennen.find((v) => v.rennklasse === 'boden')!.name).toMatch(/am Boden/);
      }
    }
  });

  it('die Klasse folgt dem Aussehen: Lindwurm und Kriechwyvern laufen am Boden, Flieger fliegen, Vierbeiner dürfen auch am Boden', () => {
    let s: Spielstand = { ...leeresGestuet(2), woche: fest.woche };
    const lw = fuegeTierHinzu(s, { art: 'lindwurm', geschlecht: 'weiblich', alter: 60 });
    s = lw.stand;
    const fu = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', alter: 60 });
    s = fu.stand;
    // Ein Lindwurm mit zurückgekehrten Flügeln (W/W) fliegt; ein Wyvern mit Stummelflügeln (W/w) nicht.
    const gefluegelt = fuegeTierHinzu(s, { art: 'lindwurm', geschlecht: 'maennlich', alter: 60, genotypen: { WING: ['W', 'W'], WSPAN: ['weit', 'weit'] } });
    s = gefluegelt.stand;
    const stummel = fuegeTierHinzu(s, { art: 'wyvern', geschlecht: 'maennlich', alter: 60, genotypen: { WING: ['W', 'w'] } });
    s = stummel.stand;
    const fuer = (id: string) => veranstaltungFuer(s, fest.id, 'dorf', 'rennen', id)!.rennklasse;
    expect(fuer(lw.id)).toBe('boden');
    expect(fuer(fu.id)).toBe('flug');
    expect(fuer(gefluegelt.id)).toBe('flug');
    expect(fuer(stummel.id)).toBe('boden');
    const flug = fest.veranstaltungen.find((v) => v.liga === 'dorf' && v.rennklasse === 'flug')!;
    const boden = fest.veranstaltungen.find((v) => v.liga === 'dorf' && v.rennklasse === 'boden')!;
    expect(pruefeStart(s, flug.id, lw.id)).toMatch(/startet im Bodenrennen/);
    // ADR 0044: Vierbeiner dürfen auch ins Bodenrennen, Wyvern nicht
    const wy = fuegeTierHinzu(s, { art: 'wyvern', geschlecht: 'weiblich', alter: 60 });
    s = wy.stand;
    expect(pruefeStart(s, boden.id, fu.id)).toBeNull();
    expect(pruefeStart(s, boden.id, wy.id)).toMatch(/startet im Flugrennen/);
    expect(pruefeStart(s, boden.id, lw.id)).toBeNull();
    // Klassenwahl: Der Vierbeiner darf in beide, die Hauptklasse (Flug) zuerst; Lindwurm und Wyvern nur in eine
    const klassen = (id: string) => veranstaltungenFuer(s, fest.id, 'dorf', 'rennen', id).map((v) => v.rennklasse);
    expect(klassen(fu.id)).toEqual(['flug', 'boden']);
    expect(klassen(lw.id)).toEqual(['boden']);
    expect(klassen(wy.id)).toEqual(['flug']);
    // Kein Flugabzug am Boden: Der Basiswert folgt den Gewichten des Bodenrennens.
    const d = s.drachen[lw.id]!;
    const b = basiswert(d, boden, s.woche);
    expect(b.basiswert).toBeCloseTo(rennwert(b.werte as Rennwerte, boden.strecke!, 'boden') * b.tagesform * b.erfahrung, 0);
    expect(basiswert(d, flug, s.woche).basiswert).toBeLessThan(b.basiswert);
  });

  it('Bodenrennen-Felder: Glut- und Funkendrachen der Rivalen, ab der Regionalliga Lindwurm-Gäste (ADR 0044); Flugrennen ohne Lindwürmer; die Liga-Leiter gilt auch am Boden', () => {
    const mittel: number[] = [];
    for (const liga of ['dorf', 'regional', 'koeniglich'] as const) {
      const b: number[] = [];
      for (const f of festtageImJahr(1)) {
        const boden = f.veranstaltungen.find((v) => v.liga === liga && v.rennklasse === 'boden')!;
        const flug = f.veranstaltungen.find((v) => v.liga === liga && v.rennklasse === 'flug')!;
        for (let seed = 1; seed <= 4; seed++) {
          const feld = gegnerfeld(seed, boden, OHNE_GRAD);
          const gaeste = feld.filter((g) => g.gast);
          expect(gaeste).toHaveLength(NPC_FELD[liga].rennGaeste.boden);
          expect(gaeste.every((g) => g.art === 'lindwurm')).toBe(true);
          expect(feld.filter((g) => !g.gast).every((g) => g.art === 'glutdrache' || g.art === 'funkendrache')).toBe(true);
          expect(gegnerfeld(seed, flug, OHNE_GRAD).some((g) => g.art === 'lindwurm')).toBe(false);
          b.push(...feld.map((g) => g.basiswert));
        }
      }
      mittel.push(b.reduce((x, y) => x + y, 0) / b.length);
    }
    expect(mittel[1]!).toBeGreaterThan(mittel[0]! * 1.1);
    expect(mittel[2]!).toBeGreaterThan(mittel[1]! * 1.05);
  });

  it('Techniken: Flugtechniken nur für Flieger, Bodentechniken für Bodenläufer und Vierbeiner (ADR 0044)', () => {
    let s: Spielstand = { ...reich(leeresGestuet(2)), woche: 3, gebaeude: { ...leeresGestuet(2).gebaeude, flugparcours: 2 } };
    s = stellePersonalEin(s, 'flugjockey-wendel');
    const lw = fuegeTierHinzu(s, { art: 'lindwurm', geschlecht: 'weiblich', alter: 60 });
    s = lw.stand;
    const fu = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', alter: 60 });
    s = fu.stand;
    expect(pruefeLehrauftrag(s, 'flugjockey-wendel', lw.id, 'sogflug')).toMatch(/nur im Flugrennen/);
    expect(pruefeLehrauftrag(s, 'flugjockey-wendel', lw.id, 'langerAtem')).toBeNull();
    expect(pruefeLehrauftrag(s, 'flugjockey-wendel', fu.id, 'langerAtem')).toBeNull();
    const wy = fuegeTierHinzu(s, { art: 'wyvern', geschlecht: 'weiblich', alter: 60 });
    s = wy.stand;
    expect(pruefeLehrauftrag(s, 'flugjockey-wendel', wy.id, 'langerAtem')).toMatch(/nur im Bodenrennen/);
  });
});

describe('Namen der Hybride (arten-und-hybride.md)', () => {
  it('benannte Kreuzungen tragen ihren Namen, andere heißen „Mischling“; die Mischung steht getrennt und ohne Klammern', () => {
    expect(artBezeichnung({ wyvern: 0.5, lindwurm: 0.5 })).toBe('Kriechwyvern');
    expect(artMischung({ wyvern: 0.5, lindwurm: 0.5 })).toBe('Wyvern × Lindwurm');
    expect(artBezeichnung({ glutdrache: 0.5, wyvern: 0.5 })).toBe('Glutwyvern');
    expect(artBezeichnung({ funkendrache: 0.5, wyvern: 0.5 })).toBe('Mischling');
    expect(artBezeichnung({ wyvern: 0.75, lindwurm: 0.25 })).toBe('Wyvern');
    expect(artMischung({ wyvern: 0.75, lindwurm: 0.25 })).toBeNull();
    expect(artBezeichnung({ wyvern: 0.375, lindwurm: 0.375, funkendrache: 0.25 })).toBe('Kriechwyvern');
    expect(artBezeichnung({ wyvern: 0.4, lindwurm: 0.3, funkendrache: 0.3 })).toBe('Mischling');
    // Passen zwei Hybride, zählt der größere gemeinsame Anteil.
    expect(artBezeichnung({ glutdrache: 0.5, lindwurm: 0.3, wyvern: 0.2 })).toBe('Magmawurm');
    expect(artBezeichnung({ glutdrache: 0.5, wyvern: 0.3, lindwurm: 0.2 })).toBe('Glutwyvern');
    for (const h of HYBRIDE) expect(artBezeichnung({ [h.arten[0]]: 0.5, [h.arten[1]]: 0.5 })).toBe(h.name);
    for (const a of SPIEL_ARTEN) expect(artMischung({ [a]: 1 })).toBeNull();
    expect(artMischung({ funkendrache: 0.25, glutdrache: 0.5, wyvern: 0.25 })).toMatch(/^Glutdrache × /);
    for (const x of [artBezeichnung({ funkendrache: 0.5, wyvern: 0.5 }), artMischung({ funkendrache: 0.5, wyvern: 0.5 })!]) expect(x).not.toMatch(/[()]/);
  });

  it('Deckrüden heißen „Rufname, Zucht“ ohne Klammern', () => {
    for (const d of deckruedenDerSaison(3, 30)) expect(d.name).toMatch(/^[^()]+, [^()]+$/);
  });
});

describe('Verdeckte Anlagen in Steckbrief, Prognose und Vorschau', () => {
  it('bekannte Gene tragen ihre Ausprägung samt „verdeckt“; Prognose und Vorschau nennen verdeckte Flügelformen', () => {
    let s: Spielstand = { ...leeresGestuet(4), woche: 0 };
    const m = fuegeTierHinzu(s, { art: 'lindwurm', geschlecht: 'weiblich', alter: 60, genotypen: { WSHAPE: ['segel', 'segel'] } });
    s = m.stand;
    const v = fuegeTierHinzu(s, { art: 'lindwurm', geschlecht: 'maennlich', alter: 60, genotypen: { WSHAPE: ['sichel', 'sichel'] } });
    s = v.stand;
    s = kaufeGeraet(kaufeGeraet({ ...s, gestuet: { ...s.gestuet, geld: 99999 }, gebaeude: { ...s.gebaeude, labor: 3 } }, 'skelettspiegel'), 'erbfolgeAbakus');
    const gene = sichtbareInfo(s, m.id).genotyp;
    expect(gene.WSHAPE!.auspraegung).toBe('verdeckt: Segelflügel');
    expect(gene.WING!.auspraegung).toBe('flügellos');
    const p = prognose(s, m.id, v.id).loci.find((l) => l.locus === 'WSHAPE')!;
    expect(p.phaenotypen).toEqual([{ auspraegung: 'verdeckt: Segelflügel', anteil: 1 }]);
    const vorschau = nachwuchsVorschau(s, m.id, v.id, 4);
    for (const k of vorschau.kinder) expect(k.auspraegungen.WSHAPE).toBe('verdeckt: Segelflügel');
  });
});
