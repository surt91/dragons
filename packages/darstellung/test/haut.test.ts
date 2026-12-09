/**
 * Leibhaut (figur/haut.ts): Gewichte, Netz und Deckung als Eigenschaften, ohne Pixel. Geprüft für alle Arten in
 * Ruhe, im Schlaf und im Kampf.
 */
import { type ArtId, REFERENZ_AUSSEHEN } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import type { Punkt } from '../src/geometrie/vektor.ts';
import { type Bewegung, stellung } from '../src/figur/bewegung.ts';
import { gliederfigur } from '../src/figur/gliederung.ts';
import { HAUT_SCHEIBEN, UEBERLAPPUNG, anNaehtenGeweitet, ausgeduennt, hautScheiben, gemischt, hautGewichte, hautInStellung, hautnetz } from '../src/figur/haut.ts';
import { auf } from '../src/figur/matrix.ts';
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

/** Affine Abbildung, die das Dreieck q auf z bringt (als Funktion der sechs Koeffizienten). */
function affin(q: readonly Punkt[], z: readonly Punkt[]): number[] {
  const [q0, q1, q2] = q as [Punkt, Punkt, Punkt], [z0, z1, z2] = z as [Punkt, Punkt, Punkt];
  const ax = q1[0] - q0[0], ay = q1[1] - q0[1], bx = q2[0] - q0[0], by = q2[1] - q0[1], det = ax * by - bx * ay;
  const ux = z1[0] - z0[0], uy = z1[1] - z0[1], vx = z2[0] - z0[0], vy = z2[1] - z0[1];
  const a = (ux * by - vx * ay) / det, c = (vx * ax - ux * bx) / det, b = (uy * by - vy * ay) / det, d = (vy * ax - uy * bx) / det;
  return [a, b, c, d, z0[0] - a * q0[0] - c * q0[1], z0[1] - b * q0[0] - d * q0[1]];
}
const anwenden = (m: readonly number[], p: Punkt): Punkt => [m[0]! * p[0] + m[2]! * p[1] + m[4]!, m[1]! * p[0] + m[3]! * p[1] + m[5]!];

/** Doppelte Fläche mit Vorzeichen. */
const flaeche = (v: readonly Punkt[]): number => v.reduce((s, a, i) => { const b = v[(i + 1) % v.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0);

describe('Leibhaut', () => {
  it.each(FIGUREN)('%s: Gewichte je Stützstelle summieren zu 1 und gehen stetig über', (_, g) => {
    const gw = g.haut.gewichte;
    expect(gw).toEqual(hautGewichte(g));
    expect(gw.length).toBe(g.haut.ende + 1);
    // Zum Hautende hin schwenkt die Haut in den Kopf ein; am Kopfgelenk folgt sie ihm ganz
    const leib = new Set([...g.leib, g.kopf]);
    expect(gw[g.haut.ende]).toMatchObject({ nachbar: g.kopf, w: 1 });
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
      // Nur benachbarte Leibglieder mischen sich (das letzte Halsglied mit dem Kopf)
      const x = gw[i]!;
      if (x.nachbar === g.kopf) expect(x.teil).toBe(g.leib[g.leib.length - 1]);
      else if (x.teil !== x.nachbar) expect(Math.abs(g.leib.indexOf(x.teil) - g.leib.indexOf(x.nachbar))).toBe(1);
    });
    // Stetig: Von Stützstelle zu Stützstelle ändert sich kein Anteil sprunghaft
    for (let i = 1; i < anteile.length; i++) {
      for (const t of new Set([...anteile[i]!.keys(), ...anteile[i - 1]!.keys()])) {
        expect(Math.abs((anteile[i]!.get(t) ?? 0) - (anteile[i - 1]!.get(t) ?? 0)), `Stelle ${i}`).toBeLessThan(0.6);
      }
    }
  });

  it.each(FIGUREN)(`%s: etwa ${HAUT_SCHEIBEN} Scheiben (mehr bei vielen Gliedern) vom Schwanzende bis zum Kopfgelenk, die den Leib in Ruhe decken`, (_, g) => {
    const netz = hautnetz(g), soll = hautScheiben(g);
    expect(soll).toBeGreaterThanOrEqual(HAUT_SCHEIBEN);
    expect(soll).toBeGreaterThanOrEqual((g.leib.length - 1) * 4);
    expect(netz.length - 1).toBeGreaterThan(soll * 0.6);
    expect(netz.length - 1).toBeLessThan(soll * 1.4);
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

  it.each(FIGUREN)('%s: Kammfuß liegt in jeder Stellung auf der Haut, das Kopfgelenk ist das Hautende', (_, g) => {
    const netz = hautnetz(g);
    for (const [b, t] of STELLUNGEN) {
      const p = stellung(g, b, t), l = loese(g, p), lage = hautInStellung(netz, l);
      // gesträubt hebt sich der Kamm ab (figur.test.ts); hinter dem Hautende sitzt er am Kopf
      for (const x of p.fein.schuppen > 0 ? [] : g.anhang) {
        const r = g.geo.ruecken.find((e) => e.basis === g.teile[x.teil]!.gelenk);
        if (!r || r.index > g.haut.ende) continue;
        // Scheibe, in der der Fuß liegt, und ihre Abbildung Ruhe → Stellung (wie beim Zeichnen: Dreieck oben-unten-oben).
        // Die Scheiben sind Sehnen der weichen Überblendung; im stark gebeugten Hals weichen sie um wenige Prozent ab.
        // (Ein Fuß genau am Hautende hat keine Scheibe dahinter: dann die letzte.)
        const hinter = netz.findIndex((e) => e.stelle > r.index);
        const k = Math.min(netz.length - 2, Math.max(0, (hinter < 0 ? netz.length : hinter) - 1));
        const M = affin([netz[k]!.oben, netz[k]!.unten, netz[k + 1]!.oben], [lage[k]![0], lage[k]![1], lage[k + 1]![0]]);
        const ziel = anwenden(M, r.basis), fuss = auf(l.zeichnen[x.teil]!, r.basis);
        const dicke = g.haut.oben[r.index]! + g.haut.unten[r.index]!;
        expect(Math.hypot(ziel[0] - fuss[0], ziel[1] - fuss[1]), `${b} ${t}: Kamm an Stelle ${r.index}`).toBeLessThan(dicke * 0.12);
      }
      // Das Kopfgelenk ist das Hautende: dort tragen Haut und Kopf denselben Punkt
      const kg = g.teile[g.kopf]!.gelenk, h = auf(gemischt(l.zeichnen, g.haut.gewichte[g.haut.ende]!), kg), z = auf(l.zeichnen[g.kopf]!, kg);
      expect(Math.hypot(h[0] - z[0], h[1] - z[1]), `${b} ${t}: Hautende`).toBeLessThan(1e-9);
    }
  });

  it.each(FIGUREN)(`%s: Clip-Flächen überlappen an jeder Naht um ${UEBERLAPPUNG} px je Seite, Außenränder bleiben`, (_, g) => {
    const netz = hautnetz(g), P = 20;
    // Konvex und ohne spitze Ecken (unter 30°): Dort rückt die Ecke nur begrenzt nach außen (`anNaehtenGeweitet`)
    const konvex = (v: readonly Punkt[]): boolean => {
      const s = v.map((a, i) => {
        const b = v[(i + 1) % 4]!, c = v[(i + 2) % 4]!, ux = b[0] - a[0], uy = b[1] - a[1], wx = c[0] - b[0], wy = c[1] - b[1];
        return (ux * wy - uy * wx) / (Math.hypot(ux, uy) * Math.hypot(wx, wy) || 1);
      });
      return s.every((x) => x > 0.5) || s.every((x) => x < -0.5);
    };
    let geprueft = 0;
    for (const [b, t] of STELLUNGEN) {
      const Z = hautInStellung(netz, loese(g, stellung(g, b, t))).map(([o, u]) => [[o[0] * P, o[1] * P], [u[0] * P, u[1] * P]] as [Punkt, Punkt]);
      for (let k = 0; k + 1 < Z.length; k++) {
        const [o0, u0] = Z[k]!, [o1, u1] = Z[k + 1]!, v = [o0, u0, u1, o1];
        if (!konvex(v)) continue;
        const vorn = k > 0, hinten = k + 2 < Z.length;
        const w = anNaehtenGeweitet(v, [vorn, false, hinten, false], UEBERLAPPUNG);
        const m = [(v[0]![0] + v[1]![0] + v[2]![0] + v[3]![0]) / 4, (v[0]![1] + v[1]![1] + v[2]![1] + v[3]![1]) / 4];
        for (let i = 0; i < 4; i++) {
          const a = v[i]!, c = v[(i + 1) % 4]!, l = Math.hypot(c[0] - a[0], c[1] - a[1]);
          if (l < 1) continue;
          // Einheitsnormale der Kante, vom Schwerpunkt weg
          let n: Punkt = [(c[1] - a[1]) / l, -(c[0] - a[0]) / l];
          if ((a[0] - m[0]!) * n[0] + (a[1] - m[1]!) * n[1] < 0) n = [-n[0], -n[1]];
          const abstand = (p: Punkt): number => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1];
          const soll = [vorn, false, hinten, false][i] ? UEBERLAPPUNG : 0;
          expect(abstand(w[i]!), `${b} Scheibe ${k} Kante ${i}`).toBeGreaterThanOrEqual(soll - 1e-6);
          expect(abstand(w[(i + 1) % 4]!), `${b} Scheibe ${k} Kante ${i}`).toBeGreaterThanOrEqual(soll - 1e-6);
          if (!soll) expect(Math.abs(abstand(w[i]!)) + Math.abs(abstand(w[(i + 1) % 4]!)), `${b} Scheibe ${k} Außenrand ${i}`).toBeLessThan(1e-6);
          geprueft++;
        }
      }
    }
    expect(geprueft).toBeGreaterThan(STELLUNGEN.length * netz.length * 2.5);
  });

  it('gleiche Figur, gleiches Netz', () => {
    const [, g] = FIGUREN[0]!;
    expect(hautnetz(g)).toEqual(hautnetz(gliederfigur(REFERENZ_AUSSEHEN[ARTEN[0]!])));
  });

  it('ausgedünnte Scheiben: Enden bleiben, im großen Bild jede, im kleinen keine unter der Mindestlänge', () => {
    for (const [b, g] of FIGUREN) {
      const netz = hautnetz(g), Q = netz.map((e) => [e.oben, e.unten] as [Punkt, Punkt]);
      expect(ausgeduennt(Q, 1000), b).toEqual(netz.map((_, k) => k));
      const klein = ausgeduennt(Q, 0.5);
      expect(klein[0]).toBe(0);
      expect(klein.at(-1)).toBe(netz.length - 1);
      expect(klein.length, b).toBeLessThan(netz.length);
      for (let i = 1; i + 1 < klein.length; i++) {
        const [o0, u0] = Q[klein[i - 1]!]!, [o1, u1] = Q[klein[i]!]!;
        expect(Math.max(Math.hypot(o1[0] - o0[0], o1[1] - o0[1]), Math.hypot(u1[0] - u0[0], u1[1] - u0[1])) * 0.5).toBeGreaterThanOrEqual(4);
      }
    }
  });
});
