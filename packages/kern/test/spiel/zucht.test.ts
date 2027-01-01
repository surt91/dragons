import { describe, expect, it } from 'vitest';
import {
  BRUT, type Spielstand, beendeWoche, bruteAus, brutdauer, bruthausInfo, eiPreis, freieNester, gelegeSpanne,
  genetischesGeschlecht, genotyp, gibEiAb, inzuchtkoeffizient, kalender, lebensphase, naechsteWoche, pruefeAusbrueten,
  pruefeVerpaarung, setzeBrutmodus, setzeGenotyp, unterbringung, verpaareDrachen, verpaarungsvorschau,
} from '../../src/index.ts';
import { aendereDrache, brueteAlle, fuegeTierHinzu, leeresGestuet, wochen } from './hilfen.ts';

/** Verpaart so lange (Legepause zurückgesetzt), bis ein Gelege entsteht. */
function sicheresGelege(stand: Spielstand, mutter: string, vater: string): Spielstand {
  let s = stand;
  for (let i = 0; i < 50; i++) {
    s = aendereDrache(s, mutter, { letzteVerpaarung: null, letztesGelege: null });
    const r = verpaareDrachen(s, mutter, vater);
    s = r.stand;
    if (r.ergebnis.erfolg) return s;
  }
  throw new Error('kein Gelege');
}

function paar(seed = 1, art: 'glutdrache' | 'funkendrache' | 'wyvern' | 'lindwurm' = 'funkendrache') {
  let s = leeresGestuet(seed);
  const w = fuegeTierHinzu(s, { art, geschlecht: 'weiblich' });
  const m = fuegeTierHinzu(w.stand, { art, geschlecht: 'maennlich' });
  s = m.stand;
  return { s, w: w.id, m: m.id };
}

describe('Zeit', () => {
  it('24-Wochen-Jahr mit vier Jahreszeiten zu je sechs Wochen', () => {
    expect(kalender(0)).toEqual({ jahr: 1, wocheImJahr: 1, jahreszeit: 'fruehling' });
    expect(kalender(6)).toEqual({ jahr: 1, wocheImJahr: 7, jahreszeit: 'sommer' });
    expect(kalender(12).jahreszeit).toBe('herbst');
    expect(kalender(23)).toEqual({ jahr: 1, wocheImJahr: 24, jahreszeit: 'winter' });
    expect(kalender(24)).toEqual({ jahr: 2, wocheImJahr: 1, jahreszeit: 'fruehling' });
  });

  it('beendeWoche zählt die Woche weiter und rechnet die Kosten ab', () => {
    const { s } = paar();
    const { stand, bericht } = beendeWoche(s);
    expect(stand.woche).toBe(1);
    expect(bericht.woche).toBe(0);
    expect(bericht.finanzen.ausgaben).toBeGreaterThan(0);
    expect(stand.gestuet.geld).toBe(s.gestuet.geld - bericht.finanzen.ausgaben);
    expect(bericht.finanzen.kontostand).toBe(stand.gestuet.geld);
    const neuesJahr = beendeWoche({ ...s, woche: 23 }).bericht;
    expect(neuesJahr.ereignisse.some((e) => e.art === 'neuesJahr')).toBe(true);
    expect(neuesJahr.finanzen.verbandsgebuehr).toBe(30);
  });
});

describe('Verpaarung', () => {
  it('prüft Geschlecht, Zuchtreife (ab 24 Wochen), Legepause (12 Wochen) und Kreuzbarkeit', () => {
    let { s, w, m } = paar();
    const erwachsen = fuegeTierHinzu(s, { geschlecht: 'weiblich', alter: 20 });
    s = erwachsen.stand;
    const lind = fuegeTierHinzu(s, { art: 'lindwurm', geschlecht: 'maennlich' });
    s = lind.stand;
    expect(lebensphase(s.drachen[erwachsen.id]!, s.woche)).toBe('adult');
    expect(pruefeVerpaarung(s, m, w)).toMatch(/kein Weibchen/);
    expect(pruefeVerpaarung(s, w, w)).toMatch(/selbst/);
    expect(pruefeVerpaarung(s, erwachsen.id, m)).toMatch(/nicht zuchtreif/);
    expect(pruefeVerpaarung(aendereDrache(s, erwachsen.id, { geschluepft: s.woche - 24 }), erwachsen.id, m)).toBeNull();
    expect(pruefeVerpaarung(s, w, lind.id)).toMatch(/Ritual/);
    expect(pruefeVerpaarung(s, w, m)).toBeNull();
    s = sicheresGelege(s, w, m);
    expect(pruefeVerpaarung(s, w, m)).toMatch(/schon verpaart|Legepause/);
    expect(() => verpaareDrachen(s, w, m)).toThrow();
    // Legepause: 11 Wochen nach dem Gelege noch nicht, nach 12 Wochen wieder.
    s = aendereDrache(s, w, { letzteVerpaarung: s.woche - 11, letztesGelege: s.woche - 11 });
    expect(pruefeVerpaarung(s, w, m)).toMatch(/Legepause/);
    s = aendereDrache(s, w, { letzteVerpaarung: s.woche - 12, letztesGelege: s.woche - 12 });
    expect(pruefeVerpaarung(s, w, m)).toBeNull();
    expect(BRUT.legepause).toBe(12);
  });

  it('Gelegegröße: Art-Basis (Funken 2, Wyvern 2, Glut 1–2, Lindwurm 1), CLUTCH verschiebt um höchstens ±1', () => {
    const spanne = (art: 'glutdrache' | 'funkendrache' | 'wyvern' | 'lindwurm', clutch?: string[]) => {
      const { s, w } = paar(3, art);
      const d = s.drachen[w]!;
      return gelegeSpanne(clutch ? { ...d, genom: setzeGenotyp(d.genom, 'CLUTCH', clutch) } : d);
    };
    // Art-typische CLUTCH-Werte ergeben die Basis.
    expect(spanne('funkendrache', ['s2', 's2'])).toEqual({ min: 2, max: 2 });
    expect(spanne('wyvern', ['s1', 's1'])).toEqual({ min: 2, max: 2 });
    expect(spanne('glutdrache', ['s0', 's1'])).toEqual({ min: 1, max: 2 });
    expect(spanne('lindwurm', ['s1', 's1'])).toEqual({ min: 1, max: 1 });
    // Höchstens ±1 und immer 1–3.
    expect(spanne('funkendrache', ['s3', 's3'])).toEqual({ min: 3, max: 3 });
    expect(spanne('funkendrache', ['s0', 's0'])).toEqual({ min: 1, max: 1 });
    expect(spanne('glutdrache', ['s3', 's3'])).toEqual({ min: 2, max: 3 });
    expect(spanne('lindwurm', ['s0', 's0'])).toEqual({ min: 1, max: 1 });
    expect(spanne('lindwurm', ['s3', 's3'])).toEqual({ min: 2, max: 2 });
  });

  it('Statistik: Gelege mit 1–3 Eiern, Mittel nahe der Art-Basis', () => {
    for (const [art, lo, hi] of [['funkendrache', 1.6, 2.4], ['glutdrache', 1.1, 1.9], ['wyvern', 1.6, 2.4], ['lindwurm', 0.95, 1.3]] as const) {
      const groessen: number[] = [];
      for (let seed = 1; seed <= 8; seed++) {
        let { s, w, m } = paar(seed, art);
        for (let i = 0; i < 25; i++) {
          s = aendereDrache(s, w, { letzteVerpaarung: null, letztesGelege: null });
          const r = verpaareDrachen(s, w, m);
          s = { ...r.stand, eier: {} };
          if (r.ergebnis.erfolg) groessen.push(r.ergebnis.eier.length);
        }
      }
      expect(groessen.length).toBeGreaterThan(80);
      expect(Math.min(...groessen)).toBeGreaterThanOrEqual(1);
      expect(Math.max(...groessen)).toBeLessThanOrEqual(3);
      const mittel = groessen.reduce((a, b) => a + b, 0) / groessen.length;
      expect(mittel, art).toBeGreaterThan(lo);
      expect(mittel, art).toBeLessThan(hi);
    }
  });

  it('Statistik: höchstens zwei Gelege je Jahr und Weibchen', () => {
    let { s, w, m } = paar(4);
    let gelege = 0;
    for (let woche = 0; woche < 48; woche++) {
      if (pruefeVerpaarung(s, w, m) === null) {
        const r = verpaareDrachen(s, w, m);
        s = r.stand;
        if (r.ergebnis.erfolg) gelege++;
      }
      s = { ...beendeWoche(s).stand, eier: {} };
    }
    expect(gelege).toBeGreaterThanOrEqual(3);
    expect(gelege).toBeLessThanOrEqual(4);
  });

  it('Vorschau: Kreuzbarkeit, Inzucht, Gelegechance, Eierzahl, freie Nester', () => {
    const { s, w, m } = paar(2);
    const vorschau = verpaarungsvorschau(s, w, m);
    expect(vorschau.eier).toEqual(gelegeSpanne(s.drachen[w]!));
    expect(vorschau.inzucht).toBe(0);
    expect(vorschau.gelegeChance).toBeGreaterThan(0.3);
    expect(vorschau.freieNester).toBe(2);
  });
});

describe('Eier im Bruthaus', () => {
  it('ein Gelege lagert ungebrütet; Lebensbuch beider Eltern', () => {
    const { s, w, m } = paar(2);
    const nach = sicheresGelege(s, w, m);
    const eier = bruthausInfo(nach).eier;
    expect(eier.length).toBeGreaterThanOrEqual(1);
    expect(eier.length).toBeLessThanOrEqual(3);
    for (const e of eier) {
      expect(e).toMatchObject({ zustand: 'gelagert', schlupfWoche: null, verfaelltWoche: nach.woche + 2 });
      expect(e).not.toHaveProperty('genom');
      expect(e.schierlampe).toBeNull();
    }
    expect(nach.drachen[w]!.letztesGelege).toBe(nach.woche);
    expect(nach.drachen[w]!.lebensbuch.at(-1)).toMatchObject({ art: 'nachkommen' });
    expect(nach.drachen[m]!.lebensbuch.at(-1)).toMatchObject({ art: 'nachkommen' });
  });

  it('ungebrütete Eier gehen nach zwei Wochen an einen Halter (mit Warnung eine Woche vorher und Erlös)', () => {
    const { s, w, m } = paar(5);
    const gelegt = sicheresGelege(s, w, m);
    const n = Object.keys(gelegt.eier).length;
    const preis = Object.keys(gelegt.eier).reduce((x, id) => x + eiPreis(gelegt, id), 0);
    const eins = beendeWoche(gelegt);
    expect(Object.keys(eins.stand.eier)).toHaveLength(n);
    expect(eins.bericht.ereignisse.filter((e) => e.art === 'warnung' && /braucht bis nächste Woche ein Nest/.test(e.text))).toHaveLength(n);
    const zwei = beendeWoche(eins.stand);
    expect(Object.keys(zwei.stand.eier)).toHaveLength(0);
    expect(zwei.bericht.ereignisse.filter((e) => e.art === 'eiAbgegeben')).toHaveLength(n);
    expect(zwei.stand.zucht.halterEier).toHaveLength(n);
    // Erlös wie bei der Abgabe von Hand (die Woche kostet nur Unterhalt und Futter).
    expect(zwei.stand.gestuet.geld).toBeCloseTo(eins.stand.gestuet.geld - zwei.bericht.finanzen.ausgaben + preis, 5);
  });

  it('ausbrüten braucht ein freies Nest; Schlupf genau nach der Brutdauer, Schlüpfling bleibt im Nest', () => {
    // Mindestens eine Jahreszeit, in beiden Modi gleich
    expect(brutdauer('normal')).toBeGreaterThanOrEqual(6);
    expect(brutdauer('warm')).toBe(brutdauer('normal'));
    let { s, w, m } = paar(3);
    s = setzeBrutmodus(s, 'normal');
    for (let i = 0; i < 5 && Object.keys(s.eier).length < 3; i++) s = sicheresGelege(s, w, m);
    const ids = Object.keys(s.eier);
    expect(ids.length).toBeGreaterThanOrEqual(3);
    s = bruteAus(s, ids[0]!);
    s = bruteAus(s, ids[1]!);
    expect(freieNester(s)).toBe(0);
    expect(pruefeAusbrueten(s, ids[2]!)).toMatch(/Kein freies Nest/);
    expect(pruefeAusbrueten(s, ids[0]!)).toMatch(/schon im Nest/);
    expect(() => bruteAus(s, ids[2]!)).toThrow(/Kein freies Nest/);
    expect(s.eier[ids[0]!]).toMatchObject({ zustand: 'nest', brutBeginn: s.woche, schlupfWoche: s.woche + brutdauer('normal'), brutmodus: 'normal' });
    const kurzVorher = wochen(s, brutdauer('normal') - 1);
    expect(kurzVorher.eier[ids[0]!]).toBeDefined();
    const { stand, bericht } = beendeWoche(kurzVorher);
    expect(stand.eier[ids[0]!]).toBeUndefined();
    const geschluepft = bericht.ereignisse.filter((e) => e.art === 'schlupf');
    expect(geschluepft.length + bericht.ereignisse.filter((e) => e.art === 'taubesEi').length).toBe(2);
    for (const e of geschluepft) {
      const kind = stand.drachen[e.drachenId!]!;
      expect(lebensphase(kind, stand.woche)).toBe('schluepfling');
      expect(stand.stammbaum[kind.id]).toEqual({ mutter: w, vater: m });
      expect(kind.benannt).toBe(false);
      expect(unterbringung(stand).nester.some((n) => n?.id === kind.id)).toBe(true);
      expect(stand.post.some((b) => b.art === 'verband' && b.drachenId === kind.id)).toBe(true);
    }
  });

  it('ein taubes Ei hält die Zeit an wie ein Schlupf', () => {
    let { s, w, m } = paar(3);
    s = sicheresGelege(s, w, m);
    const id = Object.keys(s.eier)[0]!;
    s = { ...s, eier: { [id]: { ...s.eier[id]!, vitalitaet: 0 } } };
    s = wochen(bruteAus(s, id), brutdauer('normal') - 1);
    const r = naechsteWoche(s);
    expect(r.halte.find((h) => h.schluessel === `taub:${id}`)).toMatchObject({ art: 'schlupf', ort: 'bruthaus', entscheidung: false });
    expect(r.stand.eier[id]).toBeUndefined();
  });

  it('Eier abgeben: kleiner Erlös, mehr bei Eltern mit Titeln', () => {
    let { s, w, m } = paar(6);
    s = sicheresGelege(s, w, m);
    const id = Object.keys(s.eier)[0]!;
    const preis = eiPreis(s, id);
    expect(preis).toBeGreaterThan(20);
    expect(preis).toBeLessThan(80);
    const mitTitel = aendereDrache(s, w, { titel: [{ art: 'sieger' as const, festtag: 14, liga: 'dorf' as const, disziplin: 'schau' as const, rennklasse: null }, { art: 'sieger' as const, festtag: 14, liga: 'dorf' as const, disziplin: 'rennen' as const, rennklasse: 'flug' as const }] });
    expect(eiPreis(mitTitel, id)).toBeGreaterThan(preis);
    const r = gibEiAb(s, id);
    expect(r.erloes).toBe(preis);
    expect(r.stand.gestuet.geld).toBe(s.gestuet.geld + preis);
    expect(r.stand.eier[id]).toBeUndefined();
    expect(r.stand.zucht.halterEier.map((h) => h.ei.id)).toEqual([id]);
    expect(r.halter.name.length).toBeGreaterThan(0);
    expect(() => gibEiAb(r.stand, id)).toThrow(/gibt es nicht/);
  });

  it('Brutmodus Warm (34 °C) kehrt etwa die Hälfte der genetischen Männchen zu Weibchen um', () => {
    let { s, w, m } = paar(4);
    s = setzeBrutmodus(s, 'warm');
    for (let i = 0; i < 14; i++) s = sicheresGelege(s, w, m);
    s = wochen(brueteAlle(s), brutdauer('warm'));
    const kinder = Object.values(s.drachen).filter((d) => d.mutter === w);
    expect(kinder.length).toBeGreaterThan(10);
    for (const k of kinder) {
      if (k.umgekehrt) {
        expect(k.geschlecht).toBe('weiblich');
        expect(genetischesGeschlecht(k.genom)).toBe('ZZ');
      }
    }
    expect(kinder.some((k) => k.umgekehrt)).toBe(true);
  });

  it('Lehrgen: Albino-Träger × Albino-Träger ergibt etwa ein Viertel Albinos', () => {
    let s = leeresGestuet(5);
    const w = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', genotypen: { ALB: ['A', 'a'] } });
    const m = fuegeTierHinzu(w.stand, { art: 'funkendrache', geschlecht: 'maennlich', genotypen: { ALB: ['A', 'a'] } });
    s = m.stand;
    for (let i = 0; i < 90; i++) s = sicheresGelege(s, w.id, m.id);
    const eier = Object.values(s.eier);
    const albinos = eier.filter((e) => genotyp(e.genom, 'ALB').every((a) => a === 'a')).length / eier.length;
    expect(eier.length).toBeGreaterThan(150);
    expect(albinos).toBeGreaterThan(0.17);
    expect(albinos).toBeLessThan(0.33);
  });

  it('Kreuzungen und Inzucht: Vitalität sinkt mit der Distanz, Geschwisterkinder haben F = 0,25', () => {
    let s = leeresGestuet(6);
    const glutW = fuegeTierHinzu(s, { art: 'glutdrache', geschlecht: 'weiblich' });
    const glutM = fuegeTierHinzu(glutW.stand, { art: 'glutdrache', geschlecht: 'maennlich' });
    const wyvM = fuegeTierHinzu(glutM.stand, { art: 'wyvern', geschlecht: 'maennlich' });
    s = wyvM.stand;
    expect(verpaarungsvorschau(s, glutW.id, wyvM.id).kreuzbarkeit.schlupfrate).toBeLessThan(verpaarungsvorschau(s, glutW.id, glutM.id).kreuzbarkeit.schlupfrate);
    let rein = s;
    let misch = s;
    for (let i = 0; i < 6; i++) {
      rein = sicheresGelege(rein, glutW.id, glutM.id);
      misch = sicheresGelege(misch, glutW.id, wyvM.id);
    }
    const mittel = (st: Spielstand) => Object.values(st.eier).reduce((x, e) => x + e.vitalitaet, 0) / Object.keys(st.eier).length;
    expect(mittel(misch)).toBeLessThan(mittel(rein));

    // Geschwister aus eigener Zucht verpaaren
    let t = setzeBrutmodus(s, 'normal');
    for (let i = 0; i < 6; i++) t = sicheresGelege(t, glutW.id, glutM.id);
    t = wochen(brueteAlle(t), brutdauer('normal'));
    const kinder = Object.values(t.drachen).filter((d) => d.mutter === glutW.id);
    const tochter = kinder.find((k) => k.geschlecht === 'weiblich');
    const sohn = kinder.find((k) => k.geschlecht === 'maennlich');
    expect(tochter && sohn).toBeTruthy();
    t = aendereDrache(t, tochter!.id, { geschluepft: t.woche - 30 });
    t = aendereDrache(t, sohn!.id, { geschluepft: t.woche - 30 });
    expect(verpaarungsvorschau(t, tochter!.id, sohn!.id).inzucht).toBe(0.25);
    t = setzeBrutmodus(sicheresGelege(t, tochter!.id, sohn!.id), 'warm');
    t = wochen(brueteAlle(t), brutdauer('warm'));
    const enkel = Object.values(t.drachen).find((d) => d.mutter === tochter!.id);
    if (enkel) expect(inzuchtkoeffizient(t.stammbaum, enkel.id)).toBe(0.25);
  });

  it('Lebensphasen: Schlüpfling → Jungdrache (2) → Halbstarker (6) → Adult (12), zuchtreif mit 24 Wochen', () => {
    let s = leeresGestuet(7);
    const kind = fuegeTierHinzu(s, { geschlecht: 'weiblich', alter: 0 });
    s = kind.stand;
    const phasen: string[] = [];
    const wechsel: number[] = [];
    let zuchtreif = -1;
    for (let i = 0; i < 25; i++) {
      phasen.push(lebensphase(s.drachen[kind.id]!, s.woche));
      const r = beendeWoche(s);
      for (const e of r.bericht.ereignisse.filter((x) => x.art === 'phasenwechsel' && x.drachenId === kind.id)) {
        if (/zuchtreif/.test(e.text)) zuchtreif = r.stand.woche;
        else wechsel.push(r.stand.woche);
      }
      s = r.stand;
    }
    expect(phasen.slice(0, 3)).toEqual(['schluepfling', 'schluepfling', 'jungdrache']);
    expect(phasen[6]).toBe('halbstarker');
    expect(phasen[12]).toBe('adult');
    expect(wechsel).toEqual([2, 6, 12]);
    expect(zuchtreif).toBe(24);
    expect(s.drachen[kind.id]!.lebensbuch.map((e) => e.art)).toEqual(expect.arrayContaining(['phasenwechsel', 'zuchtreif']));
  });
});
