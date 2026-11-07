import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  type ArtId, type Drache, KORRIDOR, NPC_ARTWERTE, NPC_FELD, REFERENZ_AUSSEHEN, SLICE_ARTEN, type Spielstand, type Veranstaltung,
  auspraegung, basiswert, beendeWoche, bereiteStartVor, coachP, erzeugeZufall, gegnerfeld, gestundeteGebuehr, korridor,
  korridorEinfluesse, kalender, neuesSpiel, pokale, pruefeStart, rennwert, setzeAssistenzmodus, setzeGenotyp, standardtreue,
  stallDrachen, startaussicht, veranstaltung, veranstaltungenInWoche, werteStartAus,
} from '../../src/index.ts';
import { erzeugeWildDrache } from '../../src/spiel/erzeugung.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, tiefFrieren } from './hilfen.ts';

/** Erste Woche ab `ab` mit einer Veranstaltung der Disziplin. */
function wocheMit(disziplin: 'schau' | 'rennen', ab = 0): number {
  for (let w = ab; w < ab + 24; w++) if (veranstaltungenInWoche(w).some((v) => v.disziplin === disziplin)) return w;
  throw new Error('keine Veranstaltung');
}

function rennen(woche = wocheMit('rennen')) {
  return veranstaltungenInWoche(woche).find((v) => v.disziplin === 'rennen')!;
}

/** Gestüt mit Wyvern-Renntieren unterschiedlicher Stärke in einer Rennwoche. */
function rennstall(seed = 1) {
  const woche = wocheMit('rennen');
  let s: Spielstand = { ...leeresGestuet(seed), woche };
  const ids: string[] = [];
  for (let i = 0; i < 4; i++) {
    const r = fuegeTierHinzu(s, { art: 'wyvern', geschlecht: 'maennlich' });
    s = r.stand;
    ids.push(r.id);
  }
  return { s, ids, v: rennen(woche) };
}

describe('Kalender', () => {
  it('Schauen und Rennen übers Jahr, im Sommer Regionalturniere mit höherem Preisgeld', () => {
    const jahr = Array.from({ length: 24 }, (_, w) => veranstaltungenInWoche(w)).flat();
    expect(jahr.filter((v) => v.disziplin === 'schau').length).toBeGreaterThanOrEqual(8);
    expect(jahr.filter((v) => v.disziplin === 'rennen').length).toBeGreaterThanOrEqual(8);
    for (const v of jahr) {
      expect(veranstaltung(v.id)).toEqual(v);
      expect(v.liga).toBe(kalender(v.woche).jahreszeit === 'sommer' ? 'regional' : 'dorf');
    }
    const dorf = jahr.find((v) => v.liga === 'dorf')!;
    const regional = jahr.find((v) => v.liga === 'regional')!;
    expect(regional.preisgeld[0]).toBeGreaterThan(dorf.preisgeld[0]!);
    expect(() => veranstaltung('J1-W1-kampf')).toThrow();
  });
});

describe('Basiswert und Korridor', () => {
  it('Rassestandard: das typische Aussehen erfüllt den eigenen Standard voll', () => {
    for (const art of ['glutdrache', 'wyvern', 'funkendrache'] as const) {
      expect(standardtreue(REFERENZ_AUSSEHEN[art], art)).toBe(100);
      expect(standardtreue(REFERENZ_AUSSEHEN[art], 'offen')).toBe(100);
    }
    expect(standardtreue(REFERENZ_AUSSEHEN.wyvern, 'glutdrache')).toBeLessThan(60);
  });

  it('Korridor: Schau ±8 %, Rennen ±15 %; Bindungsstufe verschiebt nur die Obergrenze', () => {
    expect(korridor('schau', 100, 20)).toEqual({ min: 92, max: 108 });
    expect(korridor('rennen', 100, 49)).toEqual({ min: 85, max: 115 });
    // Scheu −2, Verbunden +2, Seelenband +4 Prozentpunkte
    expect(korridor('schau', 100, 19)).toEqual({ min: 92, max: 106 });
    expect(korridor('schau', 100, 50)).toEqual({ min: 92, max: 110 });
    expect(korridor('rennen', 100, 79)).toEqual({ min: 85, max: 117 });
    expect(korridor('rennen', 100, 80)).toEqual({ min: 85, max: 119 });
    expect(korridor('rennen', 100, 100)).toEqual({ min: 85, max: 119 });
    // Eigenheiten verschieben ebenfalls nur o.
    expect(korridor('schau', 100, 20, 0.02)).toEqual({ min: 92, max: 110 });
  });

  it('Erfahrung hebt den Basiswert um bis zu 8 %, Stimmung wirkt klein auf die Tagesform', () => {
    const { s, ids, v } = rennstall();
    const d = s.drachen[ids[0]!]!;
    const b0 = basiswert({ ...d, erfahrung: { schau: 0, rennen: 0 } }, v, s.woche);
    const b100 = basiswert({ ...d, erfahrung: { schau: 0, rennen: 100 } }, v, s.woche);
    expect(b100.erfahrung).toBeCloseTo(1.08, 9);
    expect(b100.basiswert / b0.basiswert).toBeCloseTo(1.08, 2);
    const missmutig = basiswert({ ...d, stimmung: 'missmutig' }, v, s.woche).basiswert;
    const uebermuetig = basiswert({ ...d, stimmung: 'uebermuetig' }, v, s.woche).basiswert;
    const ruhig = basiswert({ ...d, stimmung: 'ruhig' }, v, s.woche).basiswert;
    expect(missmutig).toBeLessThan(ruhig);
    expect(uebermuetig).toBeGreaterThan(ruhig);
    expect(uebermuetig / missmutig).toBeLessThan(1.06);
  });

  it('Rennen: bessere Leistungsgene → höherer Basiswert; Erschöpfung drückt die Tagesform', () => {
    const { s, ids, v } = rennstall();
    const d = s.drachen[ids[0]!]!;
    let schnell = { ...d, genom: d.genom };
    for (const l of ['SPD', 'AGI', 'END']) schnell = { ...schnell, genom: setzeGenotyp(schnell.genom, l, ['h5', 'h5']) };
    expect(basiswert(schnell, v, s.woche).basiswert).toBeGreaterThan(basiswert(d, v, s.woche).basiswert);
    expect(basiswert({ ...d, erschoepfung: 1 }, v, s.woche).basiswert).toBeLessThan(basiswert(d, v, s.woche).basiswert);
  });
});

describe('Starts', () => {
  it('Nennung: Startgebühr, Vorbereitung fürs Minispiel, Nennungslimit 3', () => {
    const { s, ids, v } = rennstall();
    let t = s;
    const r = bereiteStartVor(t, v.id, ids[0]!);
    t = r.stand;
    expect(t.gestuet.geld).toBe(s.gestuet.geld - v.startgebuehr);
    const vb = r.vorbereitung;
    expect(vb.gegner).toHaveLength(7);
    expect(vb.werte).toHaveProperty('geschwindigkeit');
    expect(vb.korridor.min).toBeLessThan(vb.basiswert);
    expect(vb.korridor.max).toBeGreaterThan(vb.basiswert);
    expect(vb.coach).toMatchObject({ skill: 0, erwartungP: 0.3 });
    expect(vb.drache.aussehen.bauplan).toBe('wyvern');
    expect(pruefeStart(t, v.id, ids[0]!)).toMatch(/bereits/);
    t = bereiteStartVor(t, v.id, ids[1]!).stand;
    t = bereiteStartVor(t, v.id, ids[2]!).stand;
    expect(pruefeStart(t, v.id, ids[3]!)).toMatch(/Höchstens 3/);
    expect(() => bereiteStartVor(t, v.id, ids[3]!)).toThrow();
  });

  it('nur Halbstarke und Ältere, keine Ruheständler, nur in der Woche der Veranstaltung, Liga nach Ruf', () => {
    const { s, v, ids } = rennstall();
    expect(pruefeStart(aendereDrache(s, ids[0]!, { status: 'ruhestand' }), v.id, ids[0]!)).toMatch(/Ruhestand/);
    const jung = fuegeTierHinzu(s, { geschlecht: 'weiblich', alter: 4 });
    expect(pruefeStart(jung.stand, v.id, jung.id)).toMatch(/zu jung/);
    const spaeter = rennen(wocheMit('rennen', v.woche + 1));
    expect(pruefeStart(s, spaeter.id, Object.keys(s.drachen)[0]!)).toMatch(/nicht in dieser Woche/);
    const sommer = veranstaltungenInWoche(8).find((x) => x.liga === 'regional')!;
    const imSommer = fuegeTierHinzu({ ...leeresGestuet(), woche: 8 }, { geschlecht: 'weiblich' });
    expect(pruefeStart(imSommer.stand, sommer.id, imSommer.id)).toMatch(/Ruf/);
  });

  it('p = 0 landet am unteren, p = 1 am oberen Korridorrand; Preisgeld und Ruf nach Platz', () => {
    const { s, ids, v } = rennstall(2);
    const a = bereiteStartVor(s, v.id, ids[0]!);
    const unten = werteStartAus(a.stand, a.vorbereitung.start.id, 0).ergebnis;
    const oben = werteStartAus(a.stand, a.vorbereitung.start.id, 1).ergebnis;
    const rauschen = 0.03 * a.vorbereitung.basiswert;
    expect(Math.abs(unten.ergebnis - a.vorbereitung.korridor.min)).toBeLessThan(rauschen);
    expect(Math.abs(oben.ergebnis - a.vorbereitung.korridor.max)).toBeLessThan(rauschen);
    expect(oben.platz).toBeLessThanOrEqual(unten.platz);
    const r = werteStartAus(a.stand, a.vorbereitung.start.id, 0.7);
    const e = r.ergebnis;
    expect(e.rangliste).toHaveLength(8);
    expect(e.rangliste.filter((x) => x.ergebnis > e.ergebnis)).toHaveLength(e.platz - 1);
    expect(e.preisgeld).toBe(v.preisgeld[e.platz - 1] ?? 0);
    expect(r.stand.gestuet.geld).toBe(a.stand.gestuet.geld + e.preisgeld);
    expect(r.stand.wettbewerb.offeneStarts).toHaveLength(0);
    expect(r.stand.wettbewerb.ergebnisse).toEqual([e]);
    expect(() => werteStartAus(r.stand, a.vorbereitung.start.id, 0.5)).toThrow();
  });

  it('Garantie: ein klar überlegener Drache gewinnt auch mit p = 0, ein klar unterlegener verliert auch mit p = 1', () => {
    const { s, ids, v } = rennstall(3);
    let stark = s.drachen[ids[0]!]!;
    for (const l of ['SPD', 'AGI', 'END', 'NERV', 'MUSK', 'LUNG']) {
      stark = { ...stark, genom: setzeGenotyp(stark.genom, l, l.length === 3 ? ['h5', 'h5'] : ['m++', 'm++']) };
    }
    stark = { ...stark, entwicklung: Object.fromEntries(Object.keys(stark.entwicklung).map((k) => [k, 1])) as typeof stark.entwicklung };
    const schwach = { ...s.drachen[ids[1]!]!, entwicklung: Object.fromEntries(Object.keys(stark.entwicklung).map((k) => [k, 0.1])) as typeof stark.entwicklung };
    let t: Spielstand = { ...s, drachen: { ...s.drachen, [stark.id]: stark, [schwach.id]: schwach } };
    const gegner = gegnerfeld(t.zufall.seed, v);
    const a = bereiteStartVor(t, v.id, stark.id);
    expect(a.vorbereitung.korridor.min).toBeGreaterThan(Math.max(...gegner.map((g) => g.ergebnis)));
    t = a.stand;
    const sieg = werteStartAus(t, a.vorbereitung.start.id, 0);
    expect(sieg.ergebnis.platz).toBe(1);
    expect(sieg.stand.drachen[stark.id]!.titel).toHaveLength(1);
    expect(sieg.stand.gestuet.ruf).toBeGreaterThan(t.gestuet.ruf);
    const b = bereiteStartVor(sieg.stand, v.id, schwach.id);
    expect(b.vorbereitung.korridor.max).toBeLessThan(Math.min(...gegner.map((g) => g.ergebnis)));
    expect(werteStartAus(b.stand, b.vorbereitung.start.id, 1).ergebnis.platz).toBe(9);
  });

  it('Garantie mit Bindung und Erfahrung: Seelenband und volle Erfahrung retten keinen klar unterlegenen Drachen', () => {
    const { s, ids, v } = rennstall(7);
    let stark = s.drachen[ids[0]!]!;
    for (const l of ['SPD', 'AGI', 'END']) stark = { ...stark, genom: setzeGenotyp(stark.genom, l, ['h5', 'h5']) };
    stark = { ...stark, bindung: 5, erfahrung: { schau: 0, rennen: 0 }, stimmung: 'missmutig', entwicklung: Object.fromEntries(Object.keys(stark.entwicklung).map((k) => [k, 1])) as Drache['entwicklung'] };
    const schwach = { ...s.drachen[ids[1]!]!, bindung: 100, erfahrung: { schau: 100, rennen: 100 }, stimmung: 'uebermuetig' as const, entwicklung: Object.fromEntries(Object.keys(stark.entwicklung).map((k) => [k, 0.4])) as Drache['entwicklung'] };
    let t: Spielstand = { ...s, drachen: { ...s.drachen, [stark.id]: stark, [schwach.id]: schwach } };
    const a = bereiteStartVor(t, v.id, stark.id);
    t = a.stand;
    const b = bereiteStartVor(t, v.id, schwach.id);
    t = b.stand;
    // Die Bedingung der Garantie ist erfüllt: Untergrenze des Starken über der (erweiterten) Obergrenze des Schwachen.
    expect(a.vorbereitung.korridor.min).toBeGreaterThan(b.vorbereitung.korridor.max * 1.03);
    expect(b.vorbereitung.einfluesse).toContainEqual(expect.objectContaining({ quelle: 'bindung', o: 0.04 }));
    expect(a.vorbereitung.einfluesse).toContainEqual(expect.objectContaining({ quelle: 'bindung', o: -0.02 }));
    const schwachOben = werteStartAus(t, b.vorbereitung.start.id, 1);
    const starkUnten = werteStartAus(schwachOben.stand, a.vorbereitung.start.id, 0);
    expect(starkUnten.ergebnis.ergebnis).toBeGreaterThan(schwachOben.ergebnis.ergebnis);
    expect(starkUnten.ergebnis.platz).toBeLessThan(schwachOben.stand.wettbewerb.ergebnisse.find((e) => e.drachenId === schwach.id)!.platz + 1);
  });

  it('Eigenschaft: das Ergebnis liegt immer im Korridor, Bindung und Eigenheiten berühren nie die Untergrenze', () => {
    const { s, ids, v } = rennstall(8);
    fc.assert(fc.property(
      fc.integer({ min: 0, max: 100 }), fc.integer({ min: 0, max: 100 }), fc.double({ min: 0, max: 1, noNaN: true }),
      fc.subarray(['angeber', 'draufgaenger', 'lampenfieber', 'eigensinnig'] as const),
      (bindung, erfahrung, p, eigen) => {
        const d = { ...s.drachen[ids[0]!]!, bindung, erfahrung: { schau: erfahrung, rennen: erfahrung }, eigenheiten: eigen.map((id) => ({ id, aufgedeckt: null })) };
        const t = aendereDrache(s, d.id, d);
        const r = bereiteStartVor(t, v.id, d.id);
        const { basiswert: b, korridor: k } = r.vorbereitung;
        expect(k.min).toBeCloseTo(b * (1 - KORRIDOR.rennen.u), 1);
        expect(k.max).toBeGreaterThanOrEqual(k.min);
        expect(k.max).toBeLessThanOrEqual(b * (1 + KORRIDOR.rennen.o + 0.04 + 0.03) + 0.1);
        const e = werteStartAus(r.stand, r.vorbereitung.start.id, p).ergebnis.ergebnis;
        expect(e).toBeGreaterThan(k.min - 0.03 * b);
        expect(e).toBeLessThan(k.max + 0.03 * b);
      },
    ), { numRuns: 60 });
  });

  it('Eigenheiten im Wettbewerb: Draufgänger im Rennen, Lampenfieber nur bei den ersten zwei Starts der Saison', () => {
    const { s, ids, v } = rennstall(9);
    const id = ids[0]!;
    const mit = (eigen: Drache['eigenheiten']) => aendereDrache(s, id, { bindung: 30, eigenheiten: eigen });
    const ohne = bereiteStartVor(mit([]), v.id, id).vorbereitung.korridor.max;
    const drauf = bereiteStartVor(mit([{ id: 'draufgaenger', aufgedeckt: null }]), v.id, id).vorbereitung;
    expect(drauf.korridor.max).toBeGreaterThan(ohne);
    expect(drauf.einfluesse).toContainEqual(expect.objectContaining({ text: 'unbekannte Eigenheit', o: 0.02 }));
    const bekannt = bereiteStartVor(mit([{ id: 'draufgaenger', aufgedeckt: { woche: 0, quelle: 'spielen' } }]), v.id, id).vorbereitung;
    expect(bekannt.einfluesse).toContainEqual(expect.objectContaining({ text: 'Draufgänger' }));
    // Angeber wirkt nur in der Schau.
    expect(bereiteStartVor(mit([{ id: 'angeber', aufgedeckt: null }]), v.id, id).vorbereitung.korridor.max).toBe(ohne);
    // Lampenfieber: zwei frühere Starts in dieser Saison → keine Wirkung mehr.
    const lampe = mit([{ id: 'lampenfieber', aufgedeckt: null }]);
    expect(korridorEinfluesse(lampe, lampe.drachen[id]!, v)).toContainEqual(expect.objectContaining({ o: -0.03 }));
    const frueher = { ...lampe, wettbewerb: { ...lampe.wettbewerb, ergebnisse: [0, 1].map(() => ({ ...werteStartAus(bereiteStartVor(lampe, v.id, id).stand, `S${lampe.naechsteNummer}`, 0.5).ergebnis })) } };
    expect(korridorEinfluesse(frueher, frueher.drachen[id]!, v).some((e) => e.o === -0.03)).toBe(false);
  });

  it('nach dem Start: Erfahrung, Lebensbuch, Bindung nur bei eigenem Spiel, Urkunde und Pokal beim Sieg', () => {
    const { s, ids, v } = rennstall(10);
    let stark = s.drachen[ids[0]!]!;
    for (const l of ['SPD', 'AGI', 'END']) stark = { ...stark, genom: setzeGenotyp(stark.genom, l, ['h5', 'h5']) };
    stark = { ...stark, bindung: 40, entwicklung: Object.fromEntries(Object.keys(stark.entwicklung).map((k) => [k, 1])) as Drache['entwicklung'] };
    const t = aendereDrache(s, stark.id, stark);
    const a = bereiteStartVor(t, v.id, stark.id);
    const selbst = werteStartAus(a.stand, a.vorbereitung.start.id, 0.5);
    const d = selbst.stand.drachen[stark.id]!;
    expect(selbst.ergebnis.platz).toBe(1);
    expect(selbst.ergebnis.erfahrung).toBeGreaterThan(5);
    expect(d.erfahrung.rennen).toBeCloseTo(stark.erfahrung.rennen + selbst.ergebnis.erfahrung, 6);
    expect(d.bindung).toBeGreaterThan(stark.bindung);
    expect(d.lebensbuch.map((e) => e.art)).toEqual(expect.arrayContaining(['ersterStart', 'sieg']));
    expect(d.titel).toHaveLength(1);
    expect(selbst.stand.post.at(-1)).toMatchObject({ art: 'urkunde', drachenId: stark.id, veranstaltungId: v.id, gelesen: false });
    expect(pokale(selbst.stand)).toEqual([expect.objectContaining({ drachenId: stark.id, platz: 1, art: 'gold', veranstaltungId: v.id, woche: v.woche })]);
    expect(pokale(selbst.stand, ids[1]!)).toEqual([]);
    const coach = werteStartAus(a.stand, a.vorbereitung.start.id, 'coach').stand.drachen[stark.id]!;
    expect(coach.bindung).toBe(stark.bindung);
  });

  it('Champion nach drei Siegen in einer Disziplin', () => {
    const { s, ids } = rennstall(11);
    let stark = s.drachen[ids[0]!]!;
    for (const l of ['SPD', 'AGI', 'END']) stark = { ...stark, genom: setzeGenotyp(stark.genom, l, ['h5', 'h5']) };
    stark = { ...stark, entwicklung: Object.fromEntries(Object.keys(stark.entwicklung).map((k) => [k, 1])) as Drache['entwicklung'] };
    let t = aendereDrache(s, stark.id, stark);
    let siege = 0;
    for (let w = t.woche; siege < 3 && w < t.woche + 30; w++) {
      const r = veranstaltungenInWoche(w).find((x) => x.disziplin === 'rennen' && x.liga === 'dorf');
      if (!r) continue;
      const a = bereiteStartVor({ ...t, woche: w }, r.id, stark.id);
      const e = werteStartAus(a.stand, a.vorbereitung.start.id, 1);
      t = { ...e.stand, woche: s.woche };
      if (e.ergebnis.platz === 1) siege++;
    }
    expect(siege).toBe(3);
    expect(t.drachen[stark.id]!.titel).toContain('Champion Rennen');
  });

  it('Coach-Verteilung: Erwartung 0,30 + 0,06 · Skill, Streuung sinkt mit dem Skill', () => {
    const z = erzeugeZufall(4);
    const statistik = (skill: number) => {
      const werte = Array.from({ length: 4000 }, () => coachP(skill, z));
      const mittel = werte.reduce((a, b) => a + b, 0) / werte.length;
      const streuung = Math.sqrt(werte.reduce((a, b) => a + (b - mittel) ** 2, 0) / werte.length);
      return { mittel, streuung };
    };
    const s0 = statistik(0);
    const s5 = statistik(5);
    const s10 = statistik(10);
    expect(s0.mittel).toBeCloseTo(0.3, 1);
    expect(s5.mittel).toBeCloseTo(0.6, 1);
    expect(s10.mittel).toBeGreaterThan(0.85);
    expect(s10.streuung).toBeLessThan(s5.streuung);
    expect(s5.streuung).toBeLessThan(s0.streuung);
  });

  it('Coach übernimmt auf Wunsch, Assistenzmodus setzt p = 0,5', () => {
    const { s, ids, v } = rennstall(5);
    const a = bereiteStartVor(s, v.id, ids[0]!);
    expect(werteStartAus(a.stand, a.vorbereitung.start.id, 'coach').ergebnis.quelleP).toBe('coach');
    const assistiert = bereiteStartVor(setzeAssistenzmodus(s, true), v.id, ids[0]!);
    expect(assistiert.vorbereitung.assistenzmodus).toBe(true);
    const e = werteStartAus(assistiert.stand, assistiert.vorbereitung.start.id, 1).ergebnis;
    expect(e).toMatchObject({ p: 0.5, quelleP: 'assistenz' });
  });

  it('offene Starts löst am Wochenende der Coach auf; das Gegnerfeld ist fest je Veranstaltung', () => {
    const { s, ids, v } = rennstall(6);
    const a = bereiteStartVor(s, v.id, ids[0]!);
    const { stand, bericht } = beendeWoche(a.stand);
    expect(stand.wettbewerb.offeneStarts).toHaveLength(0);
    expect(stand.wettbewerb.ergebnisse[0]).toMatchObject({ drachenId: ids[0], quelleP: 'coach' });
    expect(bericht.ereignisse.some((e) => e.art === 'wettbewerb')).toBe(true);
    expect(gegnerfeld(1, v)).toEqual(gegnerfeld(1, v));
    expect(gegnerfeld(1, v)).not.toEqual(gegnerfeld(2, v));
  });
});

/** Drache mit voller Entwicklung und Spitzengenen bzw. kaum entwickelt (für klare Abstände). */
function starkUndSchwach(s: Spielstand, ids: readonly string[]): Spielstand {
  let stark = s.drachen[ids[0]!]!;
  for (const l of ['SPD', 'AGI', 'END']) stark = { ...stark, genom: setzeGenotyp(stark.genom, l, ['h5', 'h5']) };
  const voll = (e: number) => Object.fromEntries(Object.keys(stark.entwicklung).map((k) => [k, e])) as Drache['entwicklung'];
  stark = { ...stark, entwicklung: voll(1) };
  const schwach = { ...s.drachen[ids[1]!]!, entwicklung: voll(0.1) };
  return { ...s, drachen: { ...s.drachen, [stark.id]: stark, [schwach.id]: schwach } };
}

describe('NPC-Felder (an die Art gekoppelt)', () => {
  const zweiJahre = Array.from({ length: 48 }, (_, w) => veranstaltungenInWoche(w)).flat();
  const probe = (liga: 'dorf' | 'regional', i: number, klasse: Veranstaltung['klasse'] = 'funkendrache'): Veranstaltung => ({
    id: `Probe-${liga}-${i}`, woche: 0, name: 'Probe', disziplin: 'schau', liga, klasse, startgebuehr: 0, preisgeld: [], rufMindestens: 0,
  });

  it('Artklasse nur mit Vertretern der Art; Erfahrung, Bindung und Ergebnis im Korridor wie bei eigenen Drachen', () => {
    for (const v of zweiJahre) {
      const feld = gegnerfeld(5, v);
      expect(feld).toHaveLength(7);
      const [eMin, eMax] = NPC_FELD[v.liga].erfahrung;
      for (const g of feld) {
        if (v.disziplin === 'schau' && v.klasse !== 'offen') expect(g.art).toBe(v.klasse);
        else expect(SLICE_ARTEN).toContain(g.art);
        expect(g.erfahrung).toBeGreaterThanOrEqual(eMin);
        expect(g.erfahrung).toBeLessThanOrEqual(eMax);
        expect(['vertraut', 'verbunden', 'seelenband']).toContain(g.bindungsstufe);
        // Bindung verschiebt nur die Obergrenze: Die Garantie gilt auch gegen NPCs.
        expect(g.korridor.min).toBeCloseTo(g.basiswert * (1 - KORRIDOR[v.disziplin].u), 0);
        expect(g.korridor.max).toBeGreaterThanOrEqual(g.basiswert * (1 + KORRIDOR[v.disziplin].o) - 0.1);
        expect(g.ergebnis).toBeGreaterThan(g.korridor.min - 0.03 * g.basiswert);
        expect(g.ergebnis).toBeLessThan(g.korridor.max + 0.03 * g.basiswert);
      }
    }
  });

  it('Rennen: Wyvern sind die schnellsten NPCs, Regionalrennen locken Rennspezialisten an', () => {
    const rennen = zweiJahre.filter((v) => v.disziplin === 'rennen');
    const nachArt = new Map<ArtId, number[]>();
    for (const v of rennen) for (const g of gegnerfeld(9, v)) nachArt.set(g.art, [...(nachArt.get(g.art) ?? []), g.basiswert]);
    const mittel = (art: ArtId) => { const x = nachArt.get(art) ?? []; return x.reduce((a, b) => a + b, 0) / x.length; };
    expect(mittel('wyvern')).toBeGreaterThan(mittel('funkendrache'));
    expect(mittel('funkendrache')).toBeGreaterThan(mittel('glutdrache'));
    const anteilWyvern = (liga: 'dorf' | 'regional') => {
      const g = rennen.filter((v) => v.liga === liga).flatMap((v) => gegnerfeld(9, v));
      return g.filter((x) => x.art === 'wyvern').length / g.length;
    };
    expect(anteilWyvern('regional')).toBeGreaterThan(anteilWyvern('dorf'));
  });

  it('die Regionalliga ist stärker und ausgeglichener als die Dorfliga; Bindungsboni gibt es nur gelegentlich', () => {
    const werte = (liga: 'dorf' | 'regional') => Array.from({ length: 80 }, (_, i) => gegnerfeld(3, probe(liga, i))).flat();
    const kennzahlen = (liga: 'dorf' | 'regional') => {
      const b = werte(liga).map((g) => g.basiswert);
      const m = b.reduce((x, y) => x + y, 0) / b.length;
      return { mittel: m, variation: Math.sqrt(b.reduce((x, y) => x + (y - m) ** 2, 0) / b.length) / m };
    };
    const dorf = kennzahlen('dorf');
    const regional = kennzahlen('regional');
    expect(regional.mittel).toBeGreaterThan(dorf.mittel);
    expect(regional.variation).toBeLessThan(dorf.variation);
    // Funkendrachen-Klasse in der Dorfliga: auf Augenhöhe mit einem gut gehaltenen Funkendrachen.
    expect(dorf.mittel).toBeGreaterThan(0.9 * NPC_ARTWERTE.funkendrache!.schau);
    const vertraut = werte('dorf').filter((g) => g.bindungsstufe === 'vertraut').length / werte('dorf').length;
    expect(vertraut).toBeGreaterThan(0.6);
  });

  it('die Artwerte passen zum Genetik-Katalog (gut gehaltene, erzeugte Tiere)', () => {
    const z = erzeugeZufall(77);
    for (const art of SLICE_ARTEN) {
      const tiere = Array.from({ length: 80 }, (_, i) => ({
        ...erzeugeWildDrache(art, z, { id: `K${i}`, name: 'K', woche: 100, alter: 40, herkunft: 'markt', bindung: 30, trainiert: 0.25 }),
        glanz: 0.9, praesentation: 0.5,
      }));
      const schau: Veranstaltung = { ...probe('dorf', 0, art), woche: 100 };
      const mittel = (f: (d: Drache) => number) => tiere.reduce((x, d) => x + f(d), 0) / tiere.length;
      const tabelle = NPC_ARTWERTE[art]!;
      expect(Math.abs(mittel((d) => basiswert(d, schau, 100).basiswert) / tabelle.schau - 1)).toBeLessThan(0.06);
      for (const [attribut, wert] of Object.entries(tabelle.rennen)) {
        expect(Math.abs(mittel((d) => auspraegung(d, 100)[attribut as keyof typeof tabelle.rennen]) - wert)).toBeLessThan(5);
      }
      expect(rennwert(tabelle.rennen, 'sprint')).toBeGreaterThan(0);
    }
  });

  it('Funkendrachen-Schau: Die Gründer gewinnen nicht mehr unabhängig vom Spiel – p macht Plätze aus', () => {
    let entscheidend = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const s = neuesSpiel(seed);
      const w = Array.from({ length: 24 }, (_, i) => i).find((x) => veranstaltungenInWoche(x).some((v) => v.disziplin === 'schau' && v.klasse === 'funkendrache'))!;
      const t: Spielstand = { ...s, woche: w };
      const v = veranstaltungenInWoche(w).find((x) => x.disziplin === 'schau')!;
      for (const d of stallDrachen(t)) {
        const a = startaussicht(t, v.id, d.id);
        if (a.stufen[0]!.platz - a.stufen[2]!.platz >= 1) entscheidend++;
      }
    }
    expect(entscheidend).toBeGreaterThanOrEqual(12);
  });
});

describe('Startaussicht vor der Nennung', () => {
  it('Gegnerfeld, Plätze bei p = 0,3 / 0,5 / 0,8 und Coach – ohne den Spielstand zu ändern', () => {
    const { s, ids, v } = rennstall(4);
    const t = tiefFrieren(s);
    const a = startaussicht(t, v.id, ids[0]!);
    expect(a.grund).toBeNull();
    expect(a.gegner).toEqual(gegnerfeld(t.zufall.seed, v));
    expect(a.teilnehmer).toBe(8);
    expect(a.stufen.map((x) => [x.p, x.name])).toEqual([[0.3, 'schwach'], [0.5, 'durchschnittlich'], [0.8, 'geübt']]);
    const plaetze = [a.schlechtestenfalls, ...a.stufen.map((x) => x.platz), a.bestenfalls];
    expect(plaetze).toEqual([...plaetze].sort((x, y) => y - x));
    for (const x of a.stufen) expect(x.preisgeld).toBe(v.preisgeld[x.platz - 1] ?? 0);
    expect(a.coach).toMatchObject({ p: 0.3, name: 'Stallbursche Jost' });
    expect(a.startgebuehr).toBe(v.startgebuehr);
    expect(a.gestundet).toBe(0);
    expect(a.text.length).toBeGreaterThan(10);
    // Dieselben Werte wie nach der Nennung; das Ergebnis liegt bis aufs Rauschen auf dem vorhergesagten Platz.
    const n = bereiteStartVor(t, v.id, ids[0]!);
    expect(n.vorbereitung.basiswert).toBe(a.basiswert);
    expect(n.vorbereitung.korridor).toEqual(a.korridor);
    for (const x of a.stufen) {
      const e = werteStartAus(n.stand, n.vorbereitung.start.id, x.p).ergebnis;
      expect(Math.abs(e.platz - x.platz)).toBeLessThanOrEqual(1);
    }
  });

  it('Einschätzung: Favorit, chancenlos; Grund wie bei pruefeStart; gewertete eigene Starts zählen mit', () => {
    const { s, ids, v } = rennstall(3);
    const t = starkUndSchwach(s, ids);
    const favorit = startaussicht(t, v.id, ids[0]!);
    expect(favorit.einschaetzung).toBe('favorit');
    expect(favorit.schlechtestenfalls).toBe(1);
    expect(favorit.text).toMatch(/^Favorit: Platz 1 von 8, fast unabhängig vom Spiel\.$/);
    const chancenlos = startaussicht(t, v.id, ids[1]!);
    expect(chancenlos.einschaetzung).toBe('chancenlos');
    expect(chancenlos.bestenfalls).toBe(8);
    expect(chancenlos.text).toMatch(/^Chancenlos: selbst mit perfektem Spiel nur Platz 8 von 8/);
    const jung = fuegeTierHinzu(t, { art: 'wyvern', geschlecht: 'weiblich', alter: 4 });
    expect(startaussicht(jung.stand, v.id, jung.id).grund).toBe(pruefeStart(jung.stand, v.id, jung.id));
    expect(startaussicht(jung.stand, v.id, jung.id).grund).toMatch(/zu jung/);
    // Nach dem gewerteten Sieg des Starken steht er mit in der Rangliste.
    const a = bereiteStartVor(t, v.id, ids[0]!);
    const nach = werteStartAus(a.stand, a.vorbereitung.start.id, 0.5).stand;
    const danach = startaussicht(nach, v.id, ids[2]!);
    expect(danach.teilnehmer).toBe(9);
    expect(danach.bestenfalls).toBeGreaterThanOrEqual(2);
    expect(startaussicht(nach, v.id, ids[0]!).grund).toMatch(/bereits genannt/);
  });
});

describe('Leere Truhe: angeschriebenes Nenngeld (Dorfliga)', () => {
  it('die Startgebühr wird angeschrieben und vom Preisgeld einbehalten', () => {
    const { s, ids, v } = rennstall(3);
    expect(v.liga).toBe('dorf');
    const t = starkUndSchwach({ ...s, gestuet: { ...s.gestuet, geld: 5 } }, ids);
    expect(pruefeStart(t, v.id, ids[0]!)).toBeNull();
    expect(gestundeteGebuehr(t, v)).toBe(v.startgebuehr);
    expect(startaussicht(t, v.id, ids[0]!).gestundet).toBe(v.startgebuehr);
    const a = bereiteStartVor(t, v.id, ids[0]!);
    expect(a.stand.gestuet.geld).toBe(5);
    expect(a.vorbereitung.start.gestundet).toBe(v.startgebuehr);
    const sieg = werteStartAus(a.stand, a.vorbereitung.start.id, 0.5);
    expect(sieg.ergebnis).toMatchObject({ platz: 1, einbehalten: v.startgebuehr });
    expect(sieg.stand.gestuet.geld).toBe(5 + v.preisgeld[0]! - v.startgebuehr);
    expect(sieg.stand.post.at(-1)!.text).toMatch(/abzüglich 15 Gold angeschriebenes Nenngeld/);
  });

  it('ohne Preisgeld bleibt die Gebühr als Schuld, die am Wochenende der Gönner übernimmt', () => {
    const { s, ids, v } = rennstall(3);
    const t = starkUndSchwach({ ...s, gestuet: { ...s.gestuet, geld: 0 } }, ids);
    const a = bereiteStartVor(t, v.id, ids[1]!);
    const r = werteStartAus(a.stand, a.vorbereitung.start.id, 1);
    expect(r.ergebnis.preisgeld).toBe(0);
    expect(r.stand.gestuet.geld).toBe(-v.startgebuehr);
    const w = beendeWoche(r.stand);
    expect(w.stand.gestuet.geld).toBe(0);
    expect(w.bericht.ereignisse.some((e) => e.art === 'insolvenz')).toBe(true);
  });

  it('mit genug Geld wird normal bezahlt; die Regionalliga schreibt nicht an', () => {
    const { s, ids, v } = rennstall(3);
    expect(gestundeteGebuehr(s, v)).toBe(0);
    expect(bereiteStartVor(s, v.id, ids[0]!).vorbereitung.start.gestundet).toBeUndefined();
    const sommer = veranstaltungenInWoche(8).find((x) => x.liga === 'regional')!;
    const im = fuegeTierHinzu({ ...leeresGestuet(), woche: 8 }, { geschlecht: 'weiblich' });
    const pleite: Spielstand = { ...im.stand, gestuet: { ...im.stand.gestuet, geld: 0, ruf: 30 } };
    expect(gestundeteGebuehr(pleite, sommer)).toBe(0);
    expect(pruefeStart(pleite, sommer.id, im.id)).toMatch(/Nicht genug Geld/);
  });
});
