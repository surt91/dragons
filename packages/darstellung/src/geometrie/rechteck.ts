/**
 * Umhüllendes Rechteck Punkt für Punkt, ohne Zwischenlisten: Für die Grenzen einer Bewegung laufen
 * Hunderte Stellungen mit je Hunderten Punkten durch (`bewegungsGrenzen`).
 */
import type { Rechteck } from './typen.ts';
import type { Punkt } from './vektor.ts';

/** Rechteck, das noch nichts umfasst. */
export const leereGrenzen = (): Rechteck => ({ minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });

/** Erweitert `r` (an Ort und Stelle) um den Punkt. */
export function umfasse(r: Rechteck, p: Punkt): void {
  r.minX = Math.min(r.minX, p[0]);
  r.minY = Math.min(r.minY, p[1]);
  r.maxX = Math.max(r.maxX, p[0]);
  r.maxY = Math.max(r.maxY, p[1]);
}
