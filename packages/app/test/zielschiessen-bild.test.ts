/**
 * Zielschießen: Was man sieht, ist, was gewertet wird (Spieltest des Auftraggebers 2026-11-15: „Es heißt immer
 * ‚daneben‘, auch wenn es so aussieht, als ob ich treffe“).
 */
import { describe, expect, it } from 'vitest';
import {
  SCHIESSSTAND_BREITE, ZIELBAHN_REIHENFOLGE, type Zielbahn, type Zielschiessaufgabe, type Zielwerte, schiessstand, zielfuehrung, zielscheiben, zielwind,
} from '@drachen/kern';
import { schussText } from '../src/minispiele/zielschiessen/texte.ts';
import { FIGUR_HOECHSTENS_ANGESCHNITTEN, FIGUR_RAHMEN, angeschnitten, figurLage, odemStart } from '../src/minispiele/zielschiessen/zeichnen.ts';

const gleich = (w: number): Zielwerte => ({ praezision: w, gelassenheit: w, odemKraft: w, odemReichweite: w, wendigkeit: w, ausdauer: w });
function aufgabe(bahn: Zielbahn, seed: number, werte: Zielwerte): Zielschiessaufgabe {
  const v = { id: `t${seed}`, zielbahn: bahn, woche: 1 + (seed % 4) * 6 };
  return { bahn, aufstellung: 'nacheinander', ziele: zielscheiben(seed, v), wind: zielwind(seed, v), fuehrung: zielfuehrung(werte) };
}

describe('Zielschießen: Bild und Wertung', () => {
  it('das Fadenkreuz zeigt beim Loslassen genau den Einschlag', () => {
    for (const bahn of ZIELBAHN_REIHENFOLGE) {
      for (let seed = 1; seed <= 10; seed++) {
        const s = schiessstand.erzeugeStand(aufgabe(bahn, seed, gleich(30)), seed);
        const l = s.lagen[0]!;
        for (const ladung of [0.4, 1]) {
          const z = { ...schiessstand.startZustand(s), phase: 'laden' as const, ladung, x: l.x, y: l.y, t: 2 + seed * 0.3 };
          const [kx, ky] = schiessstand.einschlag(s, z);
          const schuss = schiessstand.schiesse(s, z);
          expect(schuss.x).toBeCloseTo(kx, 6);
          expect(schuss.y).toBeCloseTo(ky, 6);
        }
      }
    }
  });

  it('ein Krug zählt nur dort als getroffen, wo er gezeichnet ist (nicht neben dem Hals)', () => {
    const a = { ...aufgabe('kruege', 1, gleich(100)), wind: { staerke: 0, richtung: 1 as const, boeen: 0 } };
    const s = schiessstand.erzeugeStand({ ...a, fuehrung: { ...a.fuehrung, zittern: 0, reichweite: 2 } }, 1);
    const l = s.lagen[0]!;
    const z = { ...schiessstand.startZustand(s), phase: 'laden' as const, ladung: 1, x: l.x + 0.6 * l.r, y: l.y - 0.7 * l.r, t: 1 };
    expect(schiessstand.schiesse(s, z).art).toBe('daneben');
  });

  it('Eigenschaft: der gewertete Punkt ist das Ende der gezeichneten Flugbahn, getroffen genau im gezeichneten Umriss', () => {
    const start = [200, 330] as const;
    for (const bahn of ZIELBAHN_REIHENFOLGE) {
      for (let seed = 1; seed <= 6; seed++) {
        const s = schiessstand.erzeugeStand(aufgabe(bahn, seed, gleich(20 + seed * 10)), seed);
        const l = s.lagen[0]!;
        // Schüsse kreuz und quer über das Ziel und daneben
        for (let k = 0; k < 60; k++) {
          const z: schiessstand.Zustand = { ...schiessstand.startZustand(s), phase: 'laden', ladung: (k % 5) / 4, x: l.x + (((k * 37) % 41) / 20 - 1) * 1.8 * l.r, y: l.y + (((k * 53) % 43) / 21 - 1) * 1.8 * l.r, t: k * 0.17 };
          const schuss = schiessstand.schiesse(s, z);
          const [ex, ey] = schiessstand.flugpunkt(start, [schuss.abX, schuss.abY], [schuss.x, schuss.y], schiessstand.bogenhoehe(s, 0), 1);
          expect(ex).toBeCloseTo(schuss.x, 6);
          expect(ey).toBeCloseTo(schuss.y, 6);
          expect(schuss.art === 'treffer').toBe(schiessstand.imZiel(bahn, (schuss.x - l.x) / l.r, (schuss.y - l.y) / l.r));
          expect(schuss.wert > 0).toBe(schuss.art === 'treffer');
          // ein Fehlschuss nennt immer einen Grund, ein sauberer Treffer keinen
          if (schuss.art === 'daneben') expect(schuss.grund).not.toBeNull();
          expect(schussText(s, schuss).titel.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('der Krug-Umriss ist geschlossen und symmetrisch; die Mitte und der Bauch liegen im Krug', () => {
    expect(schiessstand.KRUG_UMRISS.length).toBeGreaterThan(20);
    for (const [x, y] of schiessstand.KRUG_UMRISS) expect(schiessstand.KRUG_UMRISS.some(([a, b]) => Math.abs(a + x) < 1e-9 && Math.abs(b - y) < 1e-9)).toBe(true);
    expect(schiessstand.imZiel('kruege', 0, 0)).toBe(true);
    for (let a = 0; a < 6.28; a += 0.3) expect(schiessstand.imZiel('kruege', 0.4 * Math.cos(a), 0.4 * Math.sin(a))).toBe(true);
    expect(schiessstand.imZiel('kruege', 0.95, 0)).toBe(false);
  });

  it('nie stehen zwei Ziele zugleich: Die Ziele überdecken sich nicht', () => {
    for (const bahn of ZIELBAHN_REIHENFOLGE) {
      for (let seed = 1; seed <= 5; seed++) {
        const s = schiessstand.erzeugeStand(aufgabe(bahn, seed, gleich(50)), seed);
        const schuetze = schiessstand.erzeugeSchuetze('mittel', s, seed);
        let z = schiessstand.startZustand(s);
        while (z.phase !== 'fertig') {
          const stehen = schiessstand.aufgestellt(s, z).filter((x) => x.hoehe > 0);
          expect(stehen.length).toBeLessThanOrEqual(1);
          if (z.phase === 'zielen' || z.phase === 'laden') expect(stehen).toEqual([{ ziel: z.ziel, hoehe: 1 }]);
          z = schiessstand.schritt(s, z, schuetze(z));
        }
      }
    }
  });

  it('die Rückmeldung nennt den Grund: Wind, zu früh losgelassen, Krug nicht mittig', () => {
    // Wind von links, sonst nichts: Hand auf die Mitte, der Odem treibt rechts vorbei
    const a = aufgabe('scheiben', 2, gleich(0));
    const ruhig = { ...a.fuehrung, zittern: 0, reichweite: 2, abdrift: 1 };
    const sw = schiessstand.erzeugeStand({ ...a, wind: { staerke: 1, richtung: 1, boeen: 0 }, fuehrung: ruhig }, 2);
    const l = sw.lagen[0]!;
    const wind = schiessstand.schiesse(sw, { ...schiessstand.startZustand(sw), phase: 'laden', ladung: 1, x: l.x, y: l.y, t: 1 });
    expect(wind.art).toBe('daneben');
    expect(wind.grund).toBe('wind');
    expect(schussText(sw, wind).grund).toContain('weiter links');
    // Windstill, ferne Ziele, kurze Reichweite: halbe Ladung fällt zu kurz, volle trifft
    const w = aufgabe('weite', 3, gleich(0));
    const sf = schiessstand.erzeugeStand({ ...w, wind: { staerke: 0, richtung: 1, boeen: 0 }, fuehrung: { ...w.fuehrung, zittern: 0, reichweite: 0.95 } }, 3);
    const lf = sf.lagen.reduce((m, x, i) => (sf.aufgabe.ziele[i]!.entfernung > sf.aufgabe.ziele[m]!.entfernung ? i : m), 0);
    const zf = { ...schiessstand.startZustand(sf), ziel: lf, phase: 'laden' as const, x: sf.lagen[lf]!.x, y: sf.lagen[lf]!.y, t: 1 };
    const halb = schiessstand.schiesse(sf, { ...zf, ladung: 0 });
    if (halb.art === 'daneben') expect(halb.grund).toBe('frueh');
    expect(schiessstand.schiesse(sf, { ...zf, ladung: 1 }).art).toBe('treffer');
    // Krug: voll geladen, aber am Rand → nur ein Sprung, nicht mittig
    const k = aufgabe('kruege', 1, gleich(100));
    const sk = schiessstand.erzeugeStand({ ...k, wind: { staerke: 0, richtung: 1, boeen: 0 }, fuehrung: { ...k.fuehrung, zittern: 0, reichweite: 2 } }, 1);
    const lk = sk.lagen[0]!;
    const rand = schiessstand.schiesse(sk, { ...schiessstand.startZustand(sk), phase: 'laden', ladung: 1, x: lk.x, y: lk.y + 0.7 * lk.r, t: 1 });
    expect(rand.art).toBe('treffer');
    expect(rand.zersprungen).toBe(false);
    expect(rand.grund).toBe('rand');
  });
});

describe('Zielschießen: der Drache am Stand', () => {
  // Befund des Auftraggebers 2026-11-16: „der drache beim zielschießen wirkt horizontal gestaucht“ – die Figur wurde mit
  // getrennten Maßstäben auf den Rahmen gezogen. Seit 2026-11-17 füllt sie wieder die Höhe des Rahmens und ragt dafür
  // links aus dem Bild. Formen der Figur (Breite, Höhe, Maul als Anteil): wie Glutdrache, Wyvern, Himmelsdrache,
  // Lindwurm, dazu hoch, klein und ohne bekanntes Maul.
  const FORMEN = [
    [470, 250, [0.85, 0.3]], [367, 250, [0.8, 0.25]], [685, 250, [0.9, 0.4]], [765, 250, [0.86, 0.35]],
    [120, 400, [0.7, 0.1]], [90, 60, [0.9, 0.3]], [600, 300, null], [330, 250, null],
  ] as const;
  const figuren = FORMEN.map(([breite, hoehe, m]) => ({ breite, hoehe, mund: m ? ([m[0] * breite, m[1] * hoehe] as const) : null, zeichne: () => {} }));
  const r = FIGUR_RAHMEN;

  it('die Figur behält ihr Seitenverhältnis, steht unten auf dem Stand und füllt die Höhe, soweit die Grenze reicht', () => {
    for (const f of figuren) {
      const l = figurLage(f);
      const b = f.breite * l.skala, h = f.hoehe * l.skala;
      expect(b / h).toBeCloseTo(f.breite / f.hoehe, 9);
      expect(l.y + h).toBeCloseTo(r.unten, 9);
      expect(h).toBeLessThanOrEqual(r.hoehe + 1e-9);
      // entweder volle Höhe, oder genau so viel abgeschnitten, wie höchstens erlaubt
      if (h < r.hoehe - 1e-6) expect(angeschnitten(f)).toBeCloseTo(FIGUR_HOECHSTENS_ANGESCHNITTEN, 9);
      expect(angeschnitten(f)).toBeLessThanOrEqual(FIGUR_HOECHSTENS_ANGESCHNITTEN + 1e-9);
      // rechts nichts abgeschnitten
      expect(l.x + b).toBeLessThanOrEqual(SCHIESSSTAND_BREITE);
    }
    // die langen Drachen ragen wirklich hinaus, der hohe nicht
    expect(angeschnitten(figuren[0]!)).toBeGreaterThan(0.1);
    expect(angeschnitten(figuren[4]!)).toBe(0);
  });

  it('der Odem setzt am Maul an; das Maul steht im Bild und waagrecht dort, wo es vor dem Entzerren stand', () => {
    for (const f of figuren) {
      const l = figurLage(f);
      const mund = f.mund ?? [f.breite * 0.62, f.hoehe * 0.3];
      const [x, y] = odemStart(f);
      expect(x).toBeCloseTo(l.x + mund[0] * l.skala, 9);
      expect(y).toBeCloseTo(l.y + mund[1] * l.skala, 9);
      expect(x).toBeCloseTo(r.x + (mund[0] / f.breite) * r.breite, 9);
      expect(x).toBeGreaterThan(0);
      expect(y).toBeGreaterThan(r.unten - r.hoehe - 1e-9);
      expect(y).toBeLessThan(r.unten);
    }
  });
});
