/** Affine Abbildungen in 2D für die Gliederfigur (Schreibweise wie im Canvas). */
import type { Punkt } from '../geometrie/vektor.ts';

/** Affine Abbildung wie im Canvas: x' = a·x + c·y + e, y' = b·x + d·y + f. */
export type Mat = readonly [a: number, b: number, c: number, d: number, e: number, f: number];

export const EINS: Mat = [1, 0, 0, 1, 0, 0];

/** m ∘ n: erst n, dann m. */
export const mal = (m: Mat, n: Mat): Mat => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];

export const schiebe = (x: number, y: number): Mat => [1, 0, 0, 1, x, y];

/** Drehung um den Punkt p (rad, gegen den Uhrzeigersinn bei y nach oben). */
export const dreheUm = (p: Punkt, w: number): Mat => {
  const c = Math.cos(w), s = Math.sin(w);
  return [c, s, -s, c, p[0] - c * p[0] + s * p[1], p[1] - s * p[0] - c * p[1]];
};

/** Dehnung um p: Faktor `laengs` entlang der Richtung `winkel`, `quer` senkrecht dazu. */
export const dehne = (p: Punkt, winkel: number, laengs: number, quer: number): Mat => {
  const c = Math.cos(winkel), s = Math.sin(winkel);
  const a = laengs * c * c + quer * s * s, b = (laengs - quer) * c * s, d = laengs * s * s + quer * c * c;
  return [a, b, b, d, p[0] - a * p[0] - b * p[1], p[1] - b * p[0] - d * p[1]];
};

/** Wendet die Abbildung auf einen Punkt an. */
export const auf = (m: Mat, p: Punkt): Punkt => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
