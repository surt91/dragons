import { describe, expect, it } from 'vitest';
import {
  ARTKLASSEN, GAST_GESTUETE, TEILNEHMER, NPC_ARTWERTE, NPC_FELD, RIVALEN, aushaengeschild, aushaengeschilderImFeld, RENNKLASSE_REIHENFOLGE, SELTENE_ARTEN, SPIEL_ART, SPIEL_ARTEN, type Spielstand, VERBREITETE_ARTEN,
  ausdruecken, bereiteStartVor, deckkatalog, deckruedenDerSaison, erzeugeZufall, festtageImJahr, gegnerfeld, gelegeSpanne, genotyp,
  hauptart, istFlugfaehig, kreuzbarkeit, neuesSpiel, pruefeLehrauftrag, pruefeStart, pruefeVerpaarung, rassestandard, rennwert, standardtreue,
  standardvergleich, stellePersonalEin, veranstaltungFuer, werteStartAus, zielwert,
} from '../../src/index.ts';
import { frischesAngebot } from '../../src/spiel/markt.ts';
import { OHNE_GRAD, fuegeTierHinzu, leeresGestuet, reich } from './hilfen.ts';

/** Ruf, ab dem eine seltene Art bei Händler und Deckkatalog erscheint. */
function abRuf(art: 'lindwurm' | 'himmelsdrache'): number {
  const v = SPIEL_ART[art].verbreitung;
  if (v.art !== 'selten') throw new Error(`${art} ist als seltene Art gedacht`);
  return v.abRuf;
}
const HIMMEL_RUF = abRuf('himmelsdrache');

function tier(s: Spielstand, art: (typeof SPIEL_ARTEN)[number], geschlecht: 'weiblich' | 'maennlich', genotypen = {}) {
  return fuegeTierHinzu(s, { art, geschlecht, alter: 60, genotypen });
}

describe('Himmelsdrache: spielbar und selten (ADR 0029)', () => {
  it('ist spielbar, selten, kommt nach dem Lindwurm ins Spiel und hat eine eigene Artklasse', () => {
    expect(SPIEL_ARTEN).toContain('himmelsdrache');
    expect(ARTKLASSEN).toContain('himmelsdrache');
    expect(VERBREITETE_ARTEN).not.toContain('himmelsdrache');
    expect(SELTENE_ARTEN.map((x) => x.art)).toEqual(['lindwurm', 'himmelsdrache']);
    expect(HIMMEL_RUF).toBeGreaterThan(abRuf('lindwurm'));
    expect(rassestandard('himmelsdrache')).toMatchObject({ idealstandard: true, name: 'Standard Himmelsdrache' });
  });

  it('Händler: ab dem Ruf der Art zusätzlich ein Himmelsdrache, hinter dem Lindwurm; das übrige Angebot bleibt dasselbe', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const basis = neuesSpiel(seed);
      const mit = (ruf: number) => frischesAngebot({ ...basis, gestuet: { ...basis.gestuet, ruf } }, erzeugeZufall(seed * 31)).markt.angebot;
      const ohne = mit(HIMMEL_RUF - 1);
      const mitHd = mit(HIMMEL_RUF);
      const arten = (a: typeof ohne) => a.map((x) => hauptart(x.drache.artanteile));
      expect(arten(ohne)).not.toContain('himmelsdrache');
      expect(arten(mitHd).filter((a) => a === 'himmelsdrache')).toHaveLength(1);
      expect(mitHd.slice(0, ohne.length).map((a) => a.id)).toEqual(ohne.map((a) => a.id));
      // Der Lindwurm darunter bleibt derselbe (eigener Strom je seltener Art).
      const lw = (a: typeof ohne) => a.find((x) => hauptart(x.drache.artanteile) === 'lindwurm')!.drache.genom;
      expect(lw(mitHd)).toEqual(lw(ohne));
      // Preis nach dem Grundwert der Art: teurer als ein Funkendrache im Mittel.
      const preis = mitHd.find((x) => hauptart(x.drache.artanteile) === 'himmelsdrache')!.preis;
      expect(preis).toBeGreaterThan(0);
    }
  });

  it('Deckkatalog: ein Himmelsdrachen-Rüde je Jahreszeit von der Wolkenterrasse, sichtbar erst ab dem Ruf der Art', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const basis = { ...neuesSpiel(seed), woche: 30 };
      const roh = deckruedenDerSaison(seed, 30);
      const hd = roh.filter((d) => hauptart(d.artanteile) === 'himmelsdrache');
      expect(hd).toHaveLength(1);
      expect(roh.at(-1)!.id).toBe(hd[0]!.id);
      const heimat = GAST_GESTUETE.filter((g) => g.schwerpunkt === 'himmelsdrache').map((g) => g.name);
      expect(heimat.some((n) => hd[0]!.name.endsWith(n))).toBe(true);
      const mitRuf = (ruf: number) => ({ ...basis, gestuet: { ...basis.gestuet, ruf, geld: 5000 } });
      expect(deckkatalog(mitRuf(HIMMEL_RUF - 1)).some((r) => r.artId === 'himmelsdrache')).toBe(false);
      expect(deckkatalog(mitRuf(HIMMEL_RUF)).at(-1)!.artId).toBe('himmelsdrache');
    }
  });

  it('jede seltene Art hat genug Gastgestüte für ein volles Feld', () => {
    for (const { art } of SELTENE_ARTEN) expect(GAST_GESTUETE.filter((g) => g.schwerpunkt === art).length, art).toBeGreaterThanOrEqual(TEILNEHMER - 1);
  });

  it('Artklasse Himmelsdrache: ein Feld aus Himmelsdrachen der Gastgestüte von der Wolkenterrasse', () => {
    const fest = festtageImJahr(1).find((f) => f.klasse === 'art')!;
    const heimat = GAST_GESTUETE.filter((g) => g.schwerpunkt === 'himmelsdrache').map((g) => g.name);
    expect(heimat.length).toBeGreaterThanOrEqual(7);
    for (const liga of ['dorf', 'regional', 'koeniglich'] as const) {
      const klasse = fest.veranstaltungen.find((v) => v.liga === liga && v.klasse === 'himmelsdrache')!;
      for (let seed = 1; seed <= 4; seed++) {
        const feld = gegnerfeld(seed, klasse, OHNE_GRAD);
        expect(feld).toHaveLength(7);
        for (const g of feld) expect(g).toMatchObject({ art: 'himmelsdrache', gast: true });
        for (const g of feld) expect(heimat).toContain(g.gestuet);
      }
    }
    // Ein eigener Himmelsdrache startet dort, in anderen Artklassen nicht; die Rangliste nennt die Gäste als Feld.
    let s: Spielstand = { ...leeresGestuet(2), woche: fest.woche };
    const hd = tier(s, 'himmelsdrache', 'weiblich');
    s = hd.stand;
    const klasse = fest.veranstaltungen.find((v) => v.liga === 'dorf' && v.klasse === 'himmelsdrache')!;
    const funken = fest.veranstaltungen.find((v) => v.liga === 'dorf' && v.klasse === 'funkendrache')!;
    expect(pruefeStart(s, klasse.id, hd.id)).toBeNull();
    expect(pruefeStart(s, funken.id, hd.id)).toMatch(/Artklasse/);
    expect(standardvergleich(s, hd.id)).toMatchObject({ art: 'himmelsdrache', naechsterStandard: false, zuchtziele: 7 });
    const n = bereiteStartVor(s, klasse.id, hd.id);
    const r = werteStartAus(n.stand, n.vorbereitung.start.id, 0.5);
    expect(r.ergebnis.rangliste.filter((x) => !x.eigen).every((x) => x.gast === true)).toBe(true);
  });
});

describe('Himmelsdrache: fliegt ohne Flügel (ADR 0029)', () => {
  it('ist flügellos (w/w), fliegt aber und startet im Flugrennen; Flugtechniken, keine Bodentechniken', () => {
    const fest = festtageImJahr(1)[0]!;
    let s: Spielstand = { ...leeresGestuet(3), woche: fest.woche };
    const hd = tier(s, 'himmelsdrache', 'weiblich');
    s = hd.stand;
    const d = s.drachen[hd.id]!;
    expect(genotyp(d.genom, 'WING')).toEqual(['w', 'w']);
    const a = ausdruecken(d.genom, { musterSeed: d.musterSeed }).aussehen;
    expect(a.bauplan).toBe('himmel');
    expect(a.fluegel).toBe(0);
    expect(istFlugfaehig(d)).toBe(true);
    expect(veranstaltungFuer(s, fest.id, 'dorf', 'rennen', hd.id)!.rennklasse).toBe('flug');
    const boden = fest.veranstaltungen.find((v) => v.liga === 'dorf' && v.rennklasse === 'boden')!;
    expect(pruefeStart(s, boden.id, hd.id)).toMatch(/startet im Flugrennen/);
    const mitCoach = stellePersonalEin({ ...reich(s), gebaeude: { ...s.gebaeude, flugparcours: 2 } }, 'flugjockey-wendel');
    expect(pruefeLehrauftrag(mitCoach, 'flugjockey-wendel', hd.id, 'sogflug')).toBeNull();
    expect(pruefeLehrauftrag(mitCoach, 'flugjockey-wendel', hd.id, 'langerAtem')).toMatch(/nur im Bodenrennen/);
  });

  it('weder nutzlos noch übermächtig: im Flugrennen zwischen Funkendrache und Wyvern, auf der Langstrecke stark; Weitziele liegen ihm', () => {
    const flug = (art: (typeof SPIEL_ARTEN)[number], strecke: 'sprint' | 'langstrecke' | 'bergpass') => rennwert(NPC_ARTWERTE[art], strecke, 'flug');
    expect(flug('himmelsdrache', 'langstrecke')).toBeGreaterThan(flug('funkendrache', 'langstrecke'));
    expect(flug('himmelsdrache', 'langstrecke')).toBeLessThan(flug('wyvern', 'langstrecke'));
    for (const strecke of ['sprint', 'bergpass'] as const) {
      expect(flug('himmelsdrache', strecke)).toBeLessThan(flug('wyvern', strecke));
      expect(flug('himmelsdrache', strecke)).toBeGreaterThan(flug('glutdrache', strecke));
    }
    // Schwach in Kraft und Panzer (Nahkampf), stark in Ausdauer.
    const w = NPC_ARTWERTE.himmelsdrache;
    expect(w.staerke).toBeLessThan(Math.min(...SPIEL_ARTEN.filter((a) => a !== 'himmelsdrache').map((a) => NPC_ARTWERTE[a].staerke)));
    expect(w.ausdauer).toBeGreaterThan(Math.max(...SPIEL_ARTEN.filter((a) => a !== 'himmelsdrache').map((a) => NPC_ARTWERTE[a].ausdauer)));
    const weite = SPIEL_ARTEN.map((a) => [a, zielwert(NPC_ARTWERTE[a], 'weite')] as const).sort((x, y) => y[1] - x[1]);
    expect(weite[0]![0]).toBe('himmelsdrache');
    for (const k of RENNKLASSE_REIHENFOLGE) expect(rennwert(w, 'sprint', k)).toBeGreaterThan(0);
  });
});

describe('Himmelsdrache: Zucht (ADR 0029)', () => {
  it('legt Gelege mit einem Ei (Art-Basis 1, das Gen CLUTCH verschiebt um höchstens eins)', () => {
    let einzeln = 0;
    let s: Spielstand = { ...leeresGestuet(1), woche: 0 };
    for (let i = 0; i < 40; i++) {
      const m = tier(s, 'himmelsdrache', 'weiblich');
      s = m.stand;
      const g = gelegeSpanne(s.drachen[m.id]!);
      expect(g.min).toBeGreaterThanOrEqual(1);
      expect(g.max).toBeLessThanOrEqual(2);
      if (g.max === 1) einzeln++;
    }
    expect(einzeln).toBeGreaterThanOrEqual(20);
  });

  it('kreuzt sich ohne Ritual mit keiner anderen spielbaren Art: Wyvern, Glut- und Funkendrache sind zu fern, der Lindwurm ist Element-Gegensatz', () => {
    for (const art of SPIEL_ARTEN.filter((a) => a !== 'himmelsdrache')) {
      const k = kreuzbarkeit(art, 'himmelsdrache');
      expect(k.ritualNoetig, art).toBe(true);
      let s: Spielstand = { ...leeresGestuet(4), woche: 0 };
      const m = tier(s, art, 'weiblich');
      s = m.stand;
      const v = tier(s, 'himmelsdrache', 'maennlich');
      s = v.stand;
      expect(pruefeVerpaarung(s, m.id, v.id)).toMatch(/Ritual/);
    }
    expect(kreuzbarkeit('lindwurm', 'himmelsdrache')).toMatchObject({ distanz: 3, elementGegensatz: true, instabil: true });
    expect(kreuzbarkeit('wyvern', 'himmelsdrache').distanz).toBe(5);
  });

  it('Idealstandard: Opalschimmer ist Z-gebunden; Weibchen zeigen ihr einziges Allel, mischerbige Männchen liegen dazwischen', () => {
    let s: Spielstand = { ...leeresGestuet(5), woche: 0 };
    const w = tier(s, 'himmelsdrache', 'weiblich', { IRI: ['opal'] });
    s = w.stand;
    const mOpal = tier(s, 'himmelsdrache', 'maennlich', { IRI: ['opal', 'opal'] });
    s = mOpal.stand;
    const mMisch = tier(s, 'himmelsdrache', 'maennlich', { IRI: ['opal', 'perl'] });
    s = mMisch.stand;
    const mPerl = tier(s, 'himmelsdrache', 'maennlich', { IRI: ['perl', 'perl'] });
    s = mPerl.stand;
    expect(genotyp(s.drachen[w.id]!.genom, 'IRI')).toEqual(['opal']);
    const treffer = (id: string) => standardvergleich(s, id).merkmale.find((m) => m.merkmal === 'schillern')!;
    expect(treffer(w.id)).toMatchObject({ stufe: 'erfuellt', zuchtziel: true, ideal: 'Opalschimmer' });
    expect(treffer(mOpal.id).stufe).toBe('erfuellt');
    expect(treffer(mMisch.id).treffer).toBeGreaterThan(treffer(mPerl.id).treffer);
    expect(treffer(mMisch.id).treffer).toBeLessThan(1);
    // Die übrigen Arten werten das Schillern nicht.
    for (const art of SPIEL_ARTEN.filter((a) => a !== 'himmelsdrache')) {
      expect(rassestandard(art).merkmale.some((m) => m.merkmal === 'schillern')).toBe(false);
    }
    // Ein weibliches Wildtier mit allen Ideal-Allelen erfüllt den Standard (auch am Z-Chromosom hemizygot).
    const ideal = tier(s, 'himmelsdrache', 'weiblich', {
      HUE: ['flieder', 'flieder'], PAT: ['netz', 'netz'], PSCALE: ['riesig', 'riesig'], PCONT: ['mittel', 'mittel'], SNOUT: ['fein', 'fein'],
      CREST: ['klein', 'klein'], IRI: ['opal', 'opal'],
    });
    const d = ideal.stand.drachen[ideal.id]!;
    expect(standardtreue(ausdruecken(d.genom, { musterSeed: d.musterSeed }).aussehen, 'himmelsdrache')).toBeGreaterThanOrEqual(92);
  });
});

describe('Himmelsdrachen im Feld: Zwinger Kaltfurt und die höheren Ligen (ADR 0029)', () => {
  it('Ricarda Kaltfurt züchtet Himmelsdrachen; ihr Aushängeschild ist einer und fliegt im Flugrennen', () => {
    expect(RIVALEN.find((r) => r.id === 'kaltfurt')!.schwerpunkt).toBe('himmelsdrache');
    expect(RIVALEN.filter((r) => r.schwerpunkt === 'himmelsdrache').map((r) => r.id)).toEqual(['kaltfurt']);
    let begegnet = 0;
    for (let seed = 1; seed <= 6; seed++) {
      for (let jahr = 1; jahr <= 6; jahr++) {
        const a = aushaengeschild(seed, 'kaltfurt', jahr)!;
        expect(a.schild).toMatchObject({ art: 'himmelsdrache', disziplin: 'rennen' });
        expect(istFlugfaehig(a.schild.drache)).toBe(true);
      }
      for (const f of festtageImJahr(2)) {
        for (const v of f.veranstaltungen.filter((x) => x.disziplin === 'rennen')) {
          const im = aushaengeschilderImFeld(seed, v).filter((x) => x.rivale === 'kaltfurt');
          if (im.length) expect(v.rennklasse).toBe('flug');
          begegnet += im.length;
        }
      }
    }
    expect(begegnet).toBeGreaterThan(0);
  });

  it('Flugrennen: Himmelsdrachen der Rivalen in Regional- und Königlicher Liga, im Dorf nur von Kaltfurt; kein Gast im Flugrennen', () => {
    expect(NPC_FELD.dorf.rennArten.flug.himmelsdrache).toBe(0);
    expect(NPC_FELD.regional.rennArten.flug.himmelsdrache).toBeGreaterThan(0);
    expect(NPC_FELD.koeniglich.rennArten.flug.himmelsdrache).toBeGreaterThanOrEqual(NPC_FELD.regional.rennArten.flug.himmelsdrache);
    for (const liga of ['dorf', 'regional', 'koeniglich'] as const) expect(NPC_FELD[liga].rennArten.boden.himmelsdrache).toBe(0);
    const anteil: Record<string, { hd: number; alle: number; fremd: number }> = {};
    for (let seed = 1; seed <= 6; seed++) {
      for (const f of festtageImJahr(1)) {
        for (const v of f.veranstaltungen.filter((x) => x.disziplin === 'rennen' && x.rennklasse === 'flug')) {
          const a = (anteil[v.liga] ??= { hd: 0, alle: 0, fremd: 0 });
          for (const g of gegnerfeld(seed, v, OHNE_GRAD)) {
            expect(g.gast).toBe(false);
            a.alle++;
            if (g.art === 'himmelsdrache') {
              a.hd++;
              if (g.gestuet !== 'Zwinger Kaltfurt') a.fremd++;
            }
          }
        }
      }
    }
    expect(anteil.dorf!.fremd).toBe(0);
    expect(anteil.dorf!.hd / anteil.dorf!.alle).toBeLessThan(0.1);
    expect(anteil.regional!.fremd).toBeGreaterThan(0);
    expect(anteil.koeniglich!.hd / anteil.koeniglich!.alle).toBeGreaterThan(anteil.dorf!.hd / anteil.dorf!.alle);
  });
});
