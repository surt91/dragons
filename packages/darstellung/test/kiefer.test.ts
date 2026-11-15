import { type Aussehen, type ArtId, REFERENZ_AUSSEHEN, berechneAussehen, erzeugeGruender, erzeugeNachkomme, erzeugeZufall } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import {
  type Bewegung, GAEHN_ABSTAND, type Gliederfigur, KIEFER, KOPF_NAMEN, KOPF_TEIL, type Punkt, auf, flammenUmrisse, gliederfigur, kieferMaximum, loese,
  ruheStellung, stellung, zeichenplan,
} from '../src/index.ts';
import { ersteUnendliche } from './hilfen.ts';

const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];
const grad = (g: number): number => (g * Math.PI) / 180;
const abstand = (a: Punkt, b: Punkt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

const gruender = (art: ArtId, seed: number, geschlecht: 'weiblich' | 'maennlich') =>
  erzeugeGruender(art, erzeugeZufall(seed), { id: `kiefer-${art}-${seed}`, geschlecht });
const mischling = erzeugeNachkomme(gruender('glutdrache', 101, 'weiblich'), gruender('wyvern', 707, 'maennlich'), erzeugeZufall(808));
/** Extreme Gene: lange und kurze Schnauze, hoher und flacher Kopf. */
const extrem = (art: ArtId, schnauze: number, hoehe: number): Aussehen => ({
  ...structuredClone(REFERENZ_AUSSEHEN[art]), schnauze, kopfHoehe: REFERENZ_AUSSEHEN[art].kopfHoehe * hoehe,
});
const FAELLE: [string, Aussehen][] = [
  ...ARTEN.map((art): [string, Aussehen] => [art, REFERENZ_AUSSEHEN[art]]),
  ['mischling', berechneAussehen(mischling.genom, { musterSeed: mischling.musterSeed })],
  ['glutdrache-lange-schnauze', extrem('glutdrache', 1.6, 0.7)],
  ['wyvern-kurze-schnauze-hoher-kopf', extrem('wyvern', 0.6, 1.5)],
];
const FIGUREN = new Map(FAELLE.map(([n, a]) => [n, gliederfigur(a)]));
const figur = (n: string): Gliederfigur => FIGUREN.get(n)!;
const NAMEN = FAELLE.map(([n]) => n);
const MAUL: Bewegung[] = ['fressen', 'gaehnen', 'feuerspucken'];

describe('Kiefergelenk – Daten', () => {
  it('jede Kopfform hat Drehpunkt, Maullinie und Unterkiefer im Bild und einen Öffnungswinkel', () => {
    for (const k of KOPF_NAMEN) {
      const d = KIEFER[k];
      for (const p of [d.drehpunkt, ...d.maullinie, ...d.hinterkante, ...d.kiefer]) {
        expect(p[0], k).toBeGreaterThanOrEqual(0);
        expect(p[0], k).toBeLessThanOrEqual(1.01);
        expect(p[1], k).toBeGreaterThanOrEqual(0);
        expect(p[1], k).toBeLessThanOrEqual(1.01);
      }
      expect(d.maullinie.length, k).toBeGreaterThan(5);
      expect(d.kiefer.length, k).toBeGreaterThan(3);
      expect(d.winkel, k).toBeGreaterThan(10);
      expect(d.winkel, k).toBeLessThanOrEqual(30);
      // die Maullinie läuft vom Mundwinkel nach vorn zur Maulspitze
      expect(d.maullinie.at(-1)![0], k).toBeGreaterThan(d.maullinie[0]![0]);
    }
  });
});

describe('Kiefergelenk – Zeichenplan', () => {
  it.each(ARTEN)('%s: ohne Winkel ein Kopf wie bisher, mit Winkel Stücke; Stücke deterministisch und endlich', (art) => {
    const a = REFERENZ_AUSSEHEN[art];
    const ganz = zeichenplan(a), zu = zeichenplan(a, { kieferWinkel: 0 }), offen = zeichenplan(a, { kieferWinkel: grad(18) });
    const namen = (p: typeof ganz): string[] => p.befehle.filter((b) => b.name.startsWith('kopf')).map((b) => b.name);
    expect(namen(ganz)).toEqual(['kopf']);
    expect(namen(zu)).toEqual(['kopf-kehle', 'kopf-kiefer', 'kopf']);
    // Falte an der Wange nur, wo kein gemalter Wangenpanzer die Naht deckt
    const falte = KIEFER[KOPF_TEIL[a.kopfTyp]].falte ? ['kopf-falte'] : [];
    expect(namen(offen)).toEqual(['kopf-maul-oben', 'kopf-maul-unten', 'kopf-kehle', 'kopf-kiefer', 'kopf', ...falte]);
    expect(zeichenplan(structuredClone(a), { kieferWinkel: grad(18) })).toEqual(offen);
    expect(ersteUnendliche(offen.befehle.map((b) => [b.netz, b.material]))).toBeNull();
    // geschlossen liegen Kiefer und Oberkopf auf dem Netz des ganzen Kopfes
    const kopf = ganz.befehle.find((b) => b.name === 'kopf')!;
    for (const b of zu.befehle.filter((x) => x.name.startsWith('kopf'))) expect(b.netz.pos).toEqual(kopf.netz.pos);
    expect(offen.kiefer).toEqual(ganz.kiefer);
  });

  it.each(ARTEN)('%s: der Kiefer dreht starr um das Gelenk; das Maulinnere liegt im Keil', (art) => {
    const a = REFERENZ_AUSSEHEN[art], w = grad(20);
    const zu = zeichenplan(a, { kieferWinkel: 0 }), offen = zeichenplan(a, { kieferWinkel: w });
    const g = offen.kiefer!.drehpunkt;
    const vorher = zu.befehle.find((b) => b.name === 'kopf-kiefer')!.netz.pos, nachher = offen.befehle.find((b) => b.name === 'kopf-kiefer')!.netz.pos;
    for (let i = 0; i < vorher.length; i += 50) {
      const p: Punkt = [vorher[i]!, vorher[i + 1]!], q: Punkt = [nachher[i]!, nachher[i + 1]!];
      expect(abstand(q, g)).toBeCloseTo(abstand(p, g), 6);
    }
    // die Maulspitze öffnet nach unten
    const spitze = offen.kiefer!.maullinie.at(-1)!;
    const c = Math.cos(-w), s = Math.sin(-w), d = [spitze[0] - g[0], spitze[1] - g[1]] as const;
    expect(g[1] + d[0] * s + d[1] * c).toBeLessThan(spitze[1]);
    // Texturkoordinaten des Maulinneren bleiben im Bild (der Keil liegt im gemalten Kopf)
    for (const b of offen.befehle.filter((x) => x.name.startsWith('kopf-maul'))) {
      for (const u of b.netz.uv) {
        expect(u).toBeGreaterThan(-0.2);
        expect(u).toBeLessThan(1.2);
      }
    }
  });

  it('Tiere ohne Zähne bekommen das zahnlose Maulinnere', () => {
    const mit = zeichenplan({ ...REFERENZ_AUSSEHEN.glutdrache, zaehne: true }, { kieferWinkel: grad(10) });
    const ohne = zeichenplan({ ...REFERENZ_AUSSEHEN.glutdrache, zaehne: false }, { kieferWinkel: grad(10) });
    const zahnlos = (p: typeof mit): boolean[] => p.befehle.filter((b) => b.name.startsWith('kopf-maul')).map((b) => !!b.material.zahnlos);
    expect(zahnlos(mit)).toEqual([false, false]);
    expect(zahnlos(ohne)).toEqual([true, true]);
  });

  it('der Winkel wird auf 0 … größten Winkel der Kopfform begrenzt', () => {
    const a = REFERENZ_AUSSEHEN.funkendrache, max = grad(KIEFER[KOPF_TEIL[a.kopfTyp]].winkel);
    expect(zeichenplan(a, { kieferWinkel: 5 })).toEqual(zeichenplan(a, { kieferWinkel: max }));
    expect(zeichenplan(a, { kieferWinkel: -1 })).toEqual(zeichenplan(a, { kieferWinkel: 0 }));
  });
});

describe('Kiefergelenk – Gliederfigur', () => {
  it.each(NAMEN)('%s: der Unterkiefer ist ein Glied am Kopf, in Ruhe geschlossen', (name) => {
    const f = figur(name), k = f.kiefer!;
    expect(k).not.toBeNull();
    expect(f.teile[k.teil]!.gelenk).toEqual(k.lage.drehpunkt);
    expect(f.reihenfolge).not.toContain(k.teil);
    const l = loese(f, ruheStellung(f));
    expect(l.kiefer).toBe(0);
    expect(l.lage[k.teil]).toEqual(l.lage[f.kopf]);
    expect(kieferMaximum(f)).toBeCloseTo(grad(KIEFER[KOPF_TEIL[f.aussehen.kopfTyp]].winkel), 12);
  });

  it.each(NAMEN)('%s: in jeder Bewegung bleibt der Kiefer am Gelenk; Winkel in den Grenzen', (name) => {
    const f = figur(name), k = f.kiefer!, max = kieferMaximum(f);
    for (const b of MAUL) {
      for (let t = 0; t < 7; t += 0.25) {
        const l = loese(f, stellung(f, b, t));
        expect(abstand(auf(l.lage[k.teil]!, k.lage.drehpunkt), auf(l.lage[f.kopf]!, k.lage.drehpunkt)), `${b} t=${t}`).toBeLessThan(1e-6);
        expect(l.kiefer).toBeGreaterThanOrEqual(0);
        expect(l.kiefer).toBeLessThanOrEqual(max + 1e-12);
      }
    }
    const p = ruheStellung(f);
    p.kiefer = 3;
    expect(loese(f, p).kiefer).toBeCloseTo(max, 12);
    p.kiefer = -1;
    expect(loese(f, p).kiefer).toBe(0);
  });

  it.each(NAMEN)('%s: Fressen, Gähnen und Feuerspucken öffnen das Maul; Feuer nur beim Feuerspucken', (name) => {
    const f = figur(name), max = kieferMaximum(f);
    const groesste = (b: Bewegung): number => Math.max(...Array.from({ length: 60 }, (_, i) => stellung(f, b, i * 0.1).kiefer));
    expect(groesste('fressen')).toBeGreaterThan(0.5 * max);
    expect(groesste('gaehnen')).toBeGreaterThan(0.95 * max);
    expect(groesste('feuerspucken')).toBeGreaterThan(0.95 * max);
    for (const b of ['ruhe', 'gehen', 'schlafen', 'fressen', 'gaehnen'] as const) {
      for (let t = 0; t < 6; t += 0.5) expect(stellung(f, b, t).feuer, `${b} ${t}`).toBe(0);
    }
    expect(stellung(f, 'feuerspucken', 2.5).feuer).toBeGreaterThan(0.9);
    // das Standbild „fressend“ zeigt das Maul offen
    expect(stellung(f, 'fressen', 3.125).kiefer).toBeGreaterThan(0.3 * max);
  });

  it.each(NAMEN.filter((n) => figur(n).geo.boden.amBoden))('%s: nichts unter dem Boden – auch nicht der offene Unterkiefer', (name) => {
    const f = figur(name), k = f.kiefer!;
    for (const b of MAUL) {
      for (let t = 0; t < 7; t += 0.1) {
        const l = loese(f, stellung(f, b, t));
        const tief = Math.min(...k.lage.kiefer.map((q) => auf(l.lage[k.teil]!, q)[1]), auf(l.lage[f.kopf]!, f.schnauze)[1]);
        expect(tief, `${b} t=${t.toFixed(1)}`).toBeGreaterThan(-0.5 * f.geo.statur);
      }
    }
  });

  it.each(NAMEN)('%s: die Flamme kommt vorn aus dem Maul, endlich und deterministisch', (name) => {
    const f = figur(name), k = f.kiefer!;
    const l = loese(f, stellung(f, 'feuerspucken', 2.5));
    const umrisse = flammenUmrisse(f, l);
    expect(umrisse.length).toBe(3);
    expect(ersteUnendliche(umrisse)).toBeNull();
    expect(flammenUmrisse(f, loese(f, stellung(f, 'feuerspucken', 2.5)))).toEqual(umrisse);
    // weiter vorn als die Maulspitze (Blick nach rechts)
    const spitze = auf(l.lage[f.kopf]!, k.lage.maullinie.at(-1)!);
    expect(Math.max(...umrisse[0]!.map((p) => p[0]))).toBeGreaterThan(spitze[0] + f.aussehen.kopfLaenge * 0.5);
    expect(flammenUmrisse(f, loese(f, ruheStellung(f)))).toEqual([]);
  });

  it('Stehen im Raum: Ruhe, alle GAEHN_ABSTAND Sekunden einmal Gähnen', () => {
    const f = figur('glutdrache'), max = kieferMaximum(f);
    expect(stellung(f, 'stehen', 0)).toEqual(stellung(f, 'ruhe', 0));
    expect(stellung(f, 'stehen', 10)).toEqual(stellung(f, 'ruhe', 10));
    expect(stellung(f, 'stehen', GAEHN_ABSTAND + 2.4).kiefer).toBeGreaterThan(0.9 * max);
    expect(stellung(f, 'stehen', 2 * GAEHN_ABSTAND + 2.4).kiefer).toBeGreaterThan(0.9 * max);
  });
});
