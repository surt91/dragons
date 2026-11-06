import { describe, expect, it } from 'vitest';
import {
  type Spielstand, beendeWoche, brutdauer, brutkammerInfo, genetischesGeschlecht, genotyp, inzuchtkoeffizient, kalender,
  lebensphase, phaenotypVon, pruefeVerpaarung, setzeBruttemperatur, verpaareDrachen, verpaarungsvorschau,
} from '../../src/index.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, wochen } from './hilfen.ts';

/** Verpaart so lange (Ruhezeiten zurückgesetzt), bis ein Gelege entsteht. */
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

function paar(seed = 1, art: 'glutdrache' | 'funkendrache' = 'funkendrache') {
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
    expect(neuesJahr.finanzen.verbandsgebuehr).toBe(20);
  });
});

describe('Verpaarung und Brut', () => {
  it('prüft Geschlecht, Zuchtreife, Ruhezeit und Kreuzbarkeit', () => {
    let { s, w, m } = paar();
    const jung = fuegeTierHinzu(s, { geschlecht: 'weiblich', alter: 8 });
    s = jung.stand;
    const lind = fuegeTierHinzu(s, { art: 'lindwurm', geschlecht: 'maennlich' });
    s = lind.stand;
    expect(pruefeVerpaarung(s, m, w)).toMatch(/kein Weibchen/);
    expect(pruefeVerpaarung(s, w, w)).toMatch(/selbst/);
    expect(pruefeVerpaarung(s, jung.id, m)).toMatch(/zuchtreif/);
    expect(pruefeVerpaarung(s, w, lind.id)).toMatch(/Ritual/);
    expect(pruefeVerpaarung(s, w, m)).toBeNull();
    s = sicheresGelege(s, w, m);
    expect(pruefeVerpaarung(s, w, m)).toMatch(/schon verpaart|erholt/);
    expect(() => verpaareDrachen(s, w, m)).toThrow();
    // Nach der Erholungszeit geht es wieder.
    s = aendereDrache(s, w, { letzteVerpaarung: s.woche - 4, letztesGelege: s.woche - 4 });
    expect(pruefeVerpaarung(s, w, m)).toBeNull();
  });

  it('Gelegegröße folgt den Zuchtwerten der Mutter, Eier liegen in der Brutkammer', () => {
    const { s, w, m } = paar(2);
    const { min, max } = phaenotypVon(s.drachen[w]!).zucht.eierProGelege;
    const vorschau = verpaarungsvorschau(s, w, m);
    expect(vorschau.eier).toEqual({ min, max });
    expect(vorschau.inzucht).toBe(0);
    expect(vorschau.gelegeChance).toBeGreaterThan(0.3);
    const nach = sicheresGelege(s, w, m);
    const eier = brutkammerInfo(nach);
    expect(eier.length).toBeGreaterThanOrEqual(min);
    expect(eier.length).toBeLessThanOrEqual(max);
    expect(eier[0]).not.toHaveProperty('genom');
    expect(nach.drachen[w]!.letztesGelege).toBe(nach.woche);
  });

  it('Brutdauer hängt von der Temperatur ab, Schlupf genau nach der Brutdauer', () => {
    expect(brutdauer(27)).toBe(3);
    expect(brutdauer(30)).toBe(2);
    expect(brutdauer(33)).toBe(1);
    expect(() => setzeBruttemperatur(paar().s, 40)).toThrow();
    const { s, w, m } = paar(3);
    const gelegt = sicheresGelege(setzeBruttemperatur(s, 30), w, m);
    const n = Object.keys(gelegt.eier).length;
    const nachEiner = wochen(gelegt, 1);
    expect(Object.keys(nachEiner.eier)).toHaveLength(n);
    const { stand, bericht } = beendeWoche(nachEiner);
    expect(Object.keys(stand.eier)).toHaveLength(0);
    const geschluepft = bericht.ereignisse.filter((e) => e.art === 'schlupf');
    expect(geschluepft.length + bericht.ereignisse.filter((e) => e.art === 'taubesEi').length).toBe(n);
    for (const e of geschluepft) {
      const kind = stand.drachen[e.drachenId!]!;
      expect(lebensphase(kind, stand.woche)).toBe('schluepfling');
      expect(stand.stammbaum[kind.id]).toEqual({ mutter: w, vater: m });
    }
  });

  it('hohe Bruttemperatur kehrt genetische Männchen zu Weibchen um', () => {
    let { s, w, m } = paar(4);
    s = setzeBruttemperatur(s, 36);
    for (let i = 0; i < 6; i++) s = sicheresGelege(s, w, m);
    s = wochen(s, 1);
    const kinder = Object.values(s.drachen).filter((d) => d.mutter === w);
    expect(kinder.length).toBeGreaterThan(5);
    for (const k of kinder) {
      expect(k.geschlecht).toBe('weiblich');
      expect(k.umgekehrt).toBe(genetischesGeschlecht(k.genom) === 'ZZ');
    }
    expect(kinder.some((k) => k.umgekehrt)).toBe(true);
  });

  it('Lehrgen: Albino-Träger × Albino-Träger ergibt etwa ein Viertel Albinos', () => {
    let s = leeresGestuet(5);
    const w = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', genotypen: { ALB: ['A', 'a'] } });
    const m = fuegeTierHinzu(w.stand, { art: 'funkendrache', geschlecht: 'maennlich', genotypen: { ALB: ['A', 'a'] } });
    s = m.stand;
    for (let i = 0; i < 60; i++) s = sicheresGelege(s, w.id, m.id);
    const eier = Object.values(s.eier);
    const albinos = eier.filter((e) => genotyp(e.genom, 'ALB').every((a) => a === 'a')).length / eier.length;
    expect(eier.length).toBeGreaterThan(150);
    expect(albinos).toBeGreaterThan(0.17);
    expect(albinos).toBeLessThan(0.33);
  });

  it('Kreuzungen und Inzucht: Schlupfchance sinkt mit der Distanz, Geschwisterkinder haben F = 0,25', () => {
    let s = leeresGestuet(6);
    const glutW = fuegeTierHinzu(s, { art: 'glutdrache', geschlecht: 'weiblich' });
    const glutM = fuegeTierHinzu(glutW.stand, { art: 'glutdrache', geschlecht: 'maennlich' });
    const wyvM = fuegeTierHinzu(glutM.stand, { art: 'wyvern', geschlecht: 'maennlich' });
    s = wyvM.stand;
    expect(verpaarungsvorschau(s, glutW.id, wyvM.id).kreuzbarkeit.schlupfrate).toBeLessThan(verpaarungsvorschau(s, glutW.id, glutM.id).kreuzbarkeit.schlupfrate);
    const rein = sicheresGelege(s, glutW.id, glutM.id);
    const misch = sicheresGelege(s, glutW.id, wyvM.id);
    const mittel = (st: Spielstand) => Object.values(st.eier).reduce((x, e) => x + e.schlupfchance, 0) / Object.keys(st.eier).length;
    expect(mittel(misch)).toBeLessThan(mittel(rein));

    // Geschwister aus eigener Zucht verpaaren
    let t = setzeBruttemperatur(s, 30);
    for (let i = 0; i < 4; i++) t = sicheresGelege(t, glutW.id, glutM.id);
    t = wochen(t, 2);
    const kinder = Object.values(t.drachen).filter((d) => d.mutter === glutW.id);
    const tochter = kinder.find((k) => k.geschlecht === 'weiblich');
    const sohn = kinder.find((k) => k.geschlecht === 'maennlich');
    expect(tochter && sohn).toBeTruthy();
    t = aendereDrache(t, tochter!.id, { geschluepft: t.woche - 20 });
    t = aendereDrache(t, sohn!.id, { geschluepft: t.woche - 20 });
    expect(verpaarungsvorschau(t, tochter!.id, sohn!.id).inzucht).toBe(0.25);
    t = setzeBruttemperatur(sicheresGelege(t, tochter!.id, sohn!.id), 33);
    t = wochen(t, 2);
    const enkel = Object.values(t.drachen).find((d) => d.mutter === tochter!.id);
    if (enkel) expect(inzuchtkoeffizient(t.stammbaum, enkel.id)).toBe(0.25);
  });

  it('Lebensphasen: Schlüpfling → Jungdrache (2) → Halbstarker (6) → Adult (12), mit Bericht', () => {
    let s = leeresGestuet(7);
    const kind = fuegeTierHinzu(s, { geschlecht: 'weiblich', alter: 0 });
    s = kind.stand;
    const phasen: string[] = [];
    const wechsel: number[] = [];
    for (let i = 0; i < 13; i++) {
      phasen.push(lebensphase(s.drachen[kind.id]!, s.woche));
      const r = beendeWoche(s);
      if (r.bericht.ereignisse.some((e) => e.art === 'phasenwechsel' && e.drachenId === kind.id)) wechsel.push(r.stand.woche);
      s = r.stand;
    }
    expect(phasen.slice(0, 3)).toEqual(['schluepfling', 'schluepfling', 'jungdrache']);
    expect(phasen[6]).toBe('halbstarker');
    expect(phasen[12]).toBe('adult');
    expect(wechsel).toEqual([2, 6, 12]);
  });
});
