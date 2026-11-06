/**
 * Kurven und Röhren: Catmull-Rom-Splines, Röhren mit Dickenprofil, Umrisse, IK.
 */
import { type Punkt, plus, minus, mal, normiert, richtung, drehe, laenge } from './vektor.ts';

/** Kontrollpunkt einer Röhre: Lage, Radius und Faktoren für die obere bzw. untere Seite. */
export type Kontrollpunkt = readonly [x: number, y: number, r: number, oben: number, unten: number];

/** Catmull-Rom über Zahlen-Tupel beliebiger Länge (x, y, Radius, …). */
export function catmull<T extends readonly number[]>(pts: readonly T[], proSegment: number, geschlossen = false): number[][] {
  const n = pts.length;
  if (n === 0) return [];
  if (n === 1) return [pts[0]!.slice()];
  const hole = (i: number): T => (geschlossen ? pts[(i + n) % n]! : pts[Math.max(0, Math.min(n - 1, i))]!);
  const segmente = geschlossen ? n : n - 1;
  const aus: number[][] = [];
  for (let i = 0; i < segmente; i++) {
    const p0 = hole(i - 1), p1 = hole(i), p2 = hole(i + 1), p3 = hole(i + 2);
    for (let j = 0; j < proSegment; j++) {
      const t = j / proSegment, t2 = t * t, t3 = t2 * t;
      const p: number[] = [];
      for (let k = 0; k < p1.length; k++) {
        const a = p0[k]!, b = p1[k]!, c = p2[k]!, d = p3[k]!;
        p.push(0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3));
      }
      aus.push(p);
    }
  }
  if (!geschlossen) aus.push(pts[n - 1]!.slice());
  return aus;
}

/** Glatte Kurve durch 2D-Punkte. */
export function glaetten(pts: readonly Punkt[], geschlossen = true, proSegment = 6): Punkt[] {
  return catmull(pts, proSegment, geschlossen).map((p) => [p[0]!, p[1]!] as const);
}

export function ellipse(c: Punkt, rx: number, ry: number, winkel: number, n = 28): Punkt[] {
  const pts: Punkt[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push(plus(c, drehe([Math.cos(a) * rx, Math.sin(a) * ry], winkel)));
  }
  return pts;
}

/** Abgetastete Röhre entlang einer Mittellinie. */
export interface Roehre {
  /** Abgetastete Kontrollwerte (x, y, r, oben, unten) je Stützstelle. */
  s: Kontrollpunkt[];
  mitte: Punkt[];
  /** Normale = Tangente um +90° gedreht (zeigt zur „oberen“ Seite). */
  norm: Punkt[];
  tang: Punkt[];
  oben: Punkt[];
  unten: Punkt[];
}

export function roehre(ctrl: readonly Kontrollpunkt[], n = 8): Roehre {
  const s = catmull(ctrl, n, false).map((p) => [p[0]!, p[1]!, p[2]!, p[3]!, p[4]!] as const);
  const mitte: Punkt[] = [], norm: Punkt[] = [], tang: Punkt[] = [], oben: Punkt[] = [], unten: Punkt[] = [];
  for (let i = 0; i < s.length; i++) {
    const a = s[Math.max(0, i - 1)]!, b = s[Math.min(s.length - 1, i + 1)]!, p = s[i]!;
    const t = normiert([b[0] - a[0], b[1] - a[1]]);
    const nn: Punkt = [-t[1], t[0]];
    const c: Punkt = [p[0], p[1]];
    const r = Math.max(0, p[2]);
    mitte.push(c); norm.push(nn); tang.push(t);
    oben.push(plus(c, mal(nn, r * p[3])));
    unten.push(minus(c, mal(nn, r * p[4])));
  }
  return { s, mitte, norm, tang, oben, unten };
}

/** Halbkreis-Kappe um Stützstelle i; richtung −1 = Anfang, +1 = Ende. */
function kappe(roe: Roehre, i: number, richtungK: -1 | 1): Punkt[] {
  const [, , r, auf, ab] = roe.s[i]!;
  const c = roe.mitte[i]!, n = roe.norm[i]!, t = roe.tang[i]!;
  const pts: Punkt[] = [];
  for (let k = 1; k < 10; k++) {
    const th = (k / 10) * Math.PI;
    const cs = Math.cos(th);
    const radius = cs > 0 ? r * auf : r * ab;
    pts.push(plus(plus(c, mal(n, cs * radius * richtungK)), mal(t, richtungK * Math.sin(th) * r)));
  }
  return pts;
}

/** Geschlossener Umriss einer Röhre, optional mit runden Kappen. */
export function umriss(roe: Roehre, kappeAnfang = false, kappeEnde = false): Punkt[] {
  const letzte = roe.s.length - 1;
  if (letzte < 0) return [];
  let pts = roe.oben.slice();
  if (kappeEnde) pts = pts.concat(kappe(roe, letzte, 1));
  pts = pts.concat(roe.unten.slice().reverse());
  if (kappeAnfang) pts = pts.concat(kappe(roe, 0, -1));
  return pts;
}

/** Band entlang der Röhre zwischen zwei relativen Abständen (−1 = Unterkante, +1 = Oberkante). */
export function band(
  roe: Roehre,
  von: number | ((i: number) => number),
  bis: number | ((i: number) => number),
  i0 = 0,
  i1 = roe.s.length - 1,
): Punkt[] {
  const f = (x: number | ((i: number) => number), i: number): number => (typeof x === 'function' ? x(i) : x);
  const versatz = (i: number, a: number): Punkt => {
    const [, , r, auf, ab] = roe.s[i]!;
    return plus(roe.mitte[i]!, mal(roe.norm[i]!, a >= 0 ? a * r * auf : a * r * ab));
  };
  const A: Punkt[] = [], B: Punkt[] = [];
  for (let i = i0; i <= i1; i++) {
    A.push(versatz(i, f(von, i)));
    B.push(versatz(i, f(bis, i)));
  }
  return A.concat(B.reverse());
}

/** Zweigelenkige inverse Kinematik: liefert das Mittelgelenk (Knie). */
export function ik(a: Punkt, b: Punkt, l1: number, l2: number, knieVorne: boolean): Punkt {
  const d = minus(b, a);
  const dist = Math.max(1e-6, Math.min(laenge(d), (l1 + l2) * 0.999));
  const winkel = Math.atan2(d[1], d[0]);
  const cosA = l1 > 0 ? (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist) : 1;
  const A = Math.acos(Math.max(-1, Math.min(1, cosA)));
  const w = winkel + (knieVorne ? A : -A);
  return [a[0] + l1 * Math.cos(w), a[1] + l1 * Math.sin(w)];
}

export interface Segment {
  len: number;
  winkel: number;
  r: number;
  oben: number;
  unten: number;
}

/** Schildkröten-Grafik: Segmente aneinanderhängen → Kontrollpunkte. */
export function turtle(start: Punkt, segmente: readonly Segment[]): Kontrollpunkt[] {
  const pts: Kontrollpunkt[] = [];
  let p = start;
  for (const s of segmente) {
    p = plus(p, mal(richtung(s.winkel), s.len));
    pts.push([p[0], p[1], s.r, s.oben, s.unten]);
  }
  return pts;
}

/** Quadratische Bézierkurve von a über c nach b, ohne den Startpunkt. */
export function quadratisch(a: Punkt, c: Punkt, b: Punkt, n = 8): Punkt[] {
  const pts: Punkt[] = [];
  for (let j = 1; j <= n; j++) {
    const u = j / n;
    pts.push(plus(plus(mal(a, (1 - u) ** 2), mal(c, 2 * u * (1 - u))), mal(b, u * u)));
  }
  return pts;
}

/** Kumulierte Bogenlängen einer Polylinie (erster Eintrag 0). */
export function bogenlaengen(pts: readonly Punkt[]): number[] {
  const l = [0];
  for (let i = 1; i < pts.length; i++) l.push(l[i - 1]! + laenge(minus(pts[i]!, pts[i - 1]!)));
  return l;
}

/** Punkt auf einer Polylinie bei Bogenlänge `d` (geklemmt). */
export function punktBeiLaenge(pts: readonly Punkt[], laengen: readonly number[], d: number): { p: Punkt; i: number; t: number } {
  const n = pts.length;
  if (n === 0) return { p: [0, 0], i: 0, t: 0 };
  if (d <= 0 || n === 1) return { p: pts[0]!, i: 0, t: 0 };
  const gesamt = laengen[n - 1]!;
  if (d >= gesamt) return { p: pts[n - 1]!, i: n - 2, t: 1 };
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (laengen[m]! <= d) lo = m; else hi = m;
  }
  const l0 = laengen[lo]!, l1 = laengen[hi]!;
  const t = l1 > l0 ? (d - l0) / (l1 - l0) : 0;
  const a = pts[lo]!, b = pts[hi]!;
  return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], i: lo, t };
}
