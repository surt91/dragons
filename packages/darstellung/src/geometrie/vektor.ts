/**
 * Kleine 2D-Vektor-Hilfen. Punkte sind unveränderliche Paare [x, y]; alle Funktionen
 * liefern neue Punkte. Winkel in Grad, gegen den Uhrzeigersinn, y zeigt nach oben.
 */
export type Punkt = readonly [number, number];

export const plus = (a: Punkt, b: Punkt): Punkt => [a[0] + b[0], a[1] + b[1]];
export const minus = (a: Punkt, b: Punkt): Punkt => [a[0] - b[0], a[1] - b[1]];
export const mal = (a: Punkt, s: number): Punkt => [a[0] * s, a[1] * s];
export const laenge = (a: Punkt): number => Math.hypot(a[0], a[1]);
export const abstand = (a: Punkt, b: Punkt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const skalar = (a: Punkt, b: Punkt): number => a[0] * b[0] + a[1] * b[1];

/** Einheitsvektor; der Nullvektor bleibt der Nullvektor (kein NaN). */
export function normiert(a: Punkt): Punkt {
  const l = Math.hypot(a[0], a[1]) || 1;
  return [a[0] / l, a[1] / l];
}

/** Einheitsvektor in Richtung `grad`. */
export function richtung(grad: number): Punkt {
  const w = (grad * Math.PI) / 180;
  return [Math.cos(w), Math.sin(w)];
}

export function drehe(a: Punkt, grad: number): Punkt {
  const w = (grad * Math.PI) / 180;
  const c = Math.cos(w), s = Math.sin(w);
  return [a[0] * c - a[1] * s, a[0] * s + a[1] * c];
}

export const lerp = (a: Punkt, b: Punkt, t: number): Punkt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Um +90° gedreht (links von der Laufrichtung). */
export const senkrecht = (a: Punkt): Punkt => [-a[1], a[0]];

/** Winkel des Vektors in Grad. */
export const winkelVon = (a: Punkt): number => (Math.atan2(a[1], a[0]) * 180) / Math.PI;
