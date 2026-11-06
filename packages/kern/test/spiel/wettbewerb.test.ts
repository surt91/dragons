import { describe, expect, it } from 'vitest';
import {
  REFERENZ_AUSSEHEN, type Spielstand, basiswert, beendeWoche, bereiteStartVor, coachP, erzeugeZufall, gegnerfeld, korridor,
  kalender, pruefeStart, setzeAssistenzmodus, setzeGenotyp, standardtreue, veranstaltung, veranstaltungenInWoche,
  werteStartAus,
} from '../../src/index.ts';
import { fuegeTierHinzu, leeresGestuet } from './hilfen.ts';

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

  it('Korridor: Schau ±8 %, Rennen ±15 %, Bindung erweitert nach oben', () => {
    expect(korridor('schau', 100, 0)).toEqual({ min: 92, max: 108 });
    expect(korridor('rennen', 100, 0)).toEqual({ min: 85, max: 115 });
    expect(korridor('rennen', 100, 100)).toEqual({ min: 85, max: 120 });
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

  it('nur Halbstarke und Ältere, nur in der Woche der Veranstaltung, Liga nach Ruf', () => {
    const { s, v } = rennstall();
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
