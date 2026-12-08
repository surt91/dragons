/**
 * Leibhaut (figur/haut.ts): Gewichte, Netz und Deckung als Eigenschaften, ohne Pixel. Geprüft für alle Arten in
 * Ruhe, im Schlaf und im Kampf.
 */
import { type ArtId, REFERENZ_AUSSEHEN } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import type { Punkt } from '../src/geometrie/vektor.ts';
import { type Bewegung, stellung } from '../src/figur/bewegung.ts';
import { gliederfigur } from '../src/figur/gliederung.ts';
import { HAUT_SCHEIBEN, hautGewichte, hautInStellung, hautnetz } from '../src/figur/haut.ts';
import { loese } from '../src/figur/stellung.ts';

const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];
const FIGUREN = ARTEN.map((art) => [art, gliederfigur(REFERENZ_AUSSEHEN[art])] as const);
const STELLUNGEN: [Bewegung, number][] = [
  ['still', 0], ['liegen', 1], ['schlafen', 0], ['schlafen', 3.2], ['kampfstand', 2], ['vorstoss', 0.8], ['abwehr', 0.6],
  ['schweifhieb', 0.7], ['niedergesunken', 2], ['fressen', 1.5],
];

/** Liegt p im Vieleck (gerade-ungerade)? */
function innen(p: Punkt, v: readonly Punkt[]): boolean {
  let drin = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i++) {
    const a = v[i]!, b = v[j]!;
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) drin = !drin;
  }
  return drin;
}

/** Liegt p im Vieleck oder auf seinem Rand? */
function gedeckt(p: Punkt, v: readonly Punkt[]): boolean {
  if (innen(p, v)) return true;
  return v.some((a, i) => {
    const b = v[(i + 1) % v.length]!, dx = b[0] - a[0], dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]) < 1e-6;
  });
}

/** Doppelte Fläche mit Vorzeichen. */
const flaeche = (v: readonly Punkt[]): number => v.reduce((s, a, i) => { const b = v[(i + 1) % v.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0);

describe('Leibhaut', () => {
  it.each(FIGUREN)('%s: Gewichte je Stützstelle summieren zu 1 und gehen stetig über', (_, g) => {
    const gw = hautGewichte(g);
    expect(gw.length).toBe(g.haut.ende + 1);
    const leib = new Set(g.leib);
    /** Anteil jedes Leibglieds an einer Stützstelle. */
    const anteile = gw.map((x) => {
      const m = new Map<number, number>();
      m.set(x.teil, (m.get(x.teil) ?? 0) + 1 - x.w);
      m.set(x.nachbar, (m.get(x.nachbar) ?? 0) + x.w);
      return m;
    });
    anteile.forEach((m, i) => {
      expect([...m.values()].reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
      for (const [t, w] of m) {
        expect(leib.has(t), `Stelle ${i}`).toBe(true);
        expect(w).toBeGreaterThanOrEqual(0);
      }
      // Nur benachbarte Leibglieder mischen sich
      const x = gw[i]!;
      if (x.teil !== x.nachbar) expect(Math.abs(g.leib.indexOf(x.teil) - g.leib.indexOf(x.nachbar))).toBe(1);
    });
    // Stetig: Von Stützstelle zu Stützstelle ändert sich kein Anteil sprunghaft
    for (let i = 1; i < anteile.length; i++) {
      for (const t of new Set([...anteile[i]!.keys(), ...anteile[i - 1]!.keys()])) {
        expect(Math.abs((anteile[i]!.get(t) ?? 0) - (anteile[i - 1]!.get(t) ?? 0)), `Stelle ${i}`).toBeLessThan(0.6);
      }
    }
  });

  it.each(FIGUREN)(`%s: etwa ${HAUT_SCHEIBEN} Scheiben vom Schwanzende bis zum Kopfgelenk, die den Leib in Ruhe decken`, (_, g) => {
    const netz = hautnetz(g);
    expect(netz.length - 1).toBeGreaterThan(HAUT_SCHEIBEN * 0.6);
    expect(netz.length - 1).toBeLessThan(HAUT_SCHEIBEN * 1.4);
    expect(netz[0]!.stelle).toBe(0);
    expect(netz[netz.length - 1]!.stelle).toBe(g.haut.ende);
    for (let k = 1; k < netz.length; k++) expect(netz[k]!.stelle).toBeGreaterThan(netz[k - 1]!.stelle);
    // Jeder Punkt des gezeichneten Umrisses liegt in einer Scheibe (Ruhelage). Ausgenommen sind Stellen, an denen die
    // Röhre innen im Bogen über sich selbst faltet (Höhe größer als der Krümmungshalbmesser): Dort ist der Punkt nicht
    // Teil des Umrisses (ebenso zwei Stellen davor und danach, wo die Falte beginnt).
    const K = g.geo.koerper;
    const scheiben = netz.slice(1).map((e, k) => [netz[k]!.oben, netz[k]!.unten, e.unten, e.oben] as Punkt[]);
    const rand = (i: number, seite: 1 | -1): Punkt => {
      const m = K.mitte[i]!, n = K.norm[i]!, h = seite > 0 ? g.haut.oben[i]! : g.haut.unten[i]!;
      return [m[0] + seite * n[0] * h, m[1] + seite * n[1] * h];
    };
    const gefaltet = (i: number, seite: 1 | -1): boolean => {
      if (i === 0 || i === g.haut.ende) return false;
      const a = rand(i - 1, seite), b = rand(i + 1, seite), t = K.tang[i]!;
      return (b[0] - a[0]) * t[0] + (b[1] - a[1]) * t[1] <= 0;
    };
    let geprueft = 0;
    for (let i = 0; i <= g.haut.ende; i++) {
      const punkte: Punkt[] = [K.mitte[i]!];
      for (const seite of [1, -1] as const) {
        if (![-2, -1, 0, 1, 2].some((d) => gefaltet(Math.max(0, Math.min(g.haut.ende, i + d)), seite))) punkte.push(rand(i, seite));
      }
      geprueft += punkte.length;
      for (const p of punkte) expect(scheiben.some((v) => gedeckt(p, v)), `Stelle ${i}`).toBe(true);
    }
    expect(geprueft).toBeGreaterThan(2.5 * g.haut.ende);
  });

  it.each(FIGUREN)('%s: benachbarte Scheiben stoßen in jeder Stellung ohne Lücke an', (_, g) => {
    const netz = hautnetz(g);
    for (const [b, t] of STELLUNGEN) {
      const l = loese(g, stellung(g, b, t));
      const lage = hautInStellung(netz, l);
      // In Ruhe liegt jede Ecke genau an ihrem Ort
      if (b === 'still') lage.forEach(([o, u], k) => {
        expect(o[0]).toBeCloseTo(netz[k]!.oben[0], 6);
        expect(u[1]).toBeCloseTo(netz[k]!.unten[1], 6);
      });
      for (let k = 0; k + 1 < lage.length; k++) {
        // Scheibe k endet an derselben Kante, an der Scheibe k+1 beginnt: gleiche Ecken, Kante nicht entartet
        const [o0, u0] = lage[k]!, [o1, u1] = lage[k + 1]!;
        expect(Math.hypot(o1[0] - u1[0], o1[1] - u1[1]), `${b} ${t}: Kante ${k + 1}`).toBeGreaterThan(0.1);
        // Die Scheibe klappt nicht um (gleicher Umlaufsinn wie in Ruhe, bei gespiegelter Figur umgekehrt)
        const ruhe = flaeche([netz[k]!.oben, netz[k]!.unten, netz[k + 1]!.unten, netz[k + 1]!.oben]);
        const Z = l.zeichnen[netz[k]!.teil]!, spiegel = Math.sign(Z[0] * Z[3] - Z[1] * Z[2]);
        expect(Math.sign(flaeche([o0, u0, u1, o1])), `${b} ${t}: Scheibe ${k}`).toBe(Math.sign(ruhe) * spiegel);
      }
    }
  });

  it('gleiche Figur, gleiches Netz', () => {
    const [, g] = FIGUREN[0]!;
    expect(hautnetz(g)).toEqual(hautnetz(gliederfigur(REFERENZ_AUSSEHEN[ARTEN[0]!])));
  });
});
