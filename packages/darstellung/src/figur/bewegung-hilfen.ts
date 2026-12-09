/**
 * Bausteine der Bewegungen (bewegung.ts, kampf.ts): Winkel, weiche Übergänge und die Griffe an der Gliederfigur, die
 * mehrere Bewegungen brauchen (Hals beugen, Schwanzspitze nachschwingen, Schlängeln, Blinzeln).
 */
import { type Gliederfigur, istSchlange } from './gliederung.ts';
import type { Punkt } from '../geometrie/vektor.ts';
import { auf } from './matrix.ts';
import { type Stellung, loese, mische } from './stellung.ts';

export interface Morphs {
  atmen: boolean;
  stauchen: boolean;
  blinzeln: boolean;
  /**
   * Wellen der ruhigen Bewegungen (Stehen, Liegen, Schlummern): Wiegen von Hals und Kopf, Schwanzwelle, Schlängeln,
   * Heben und Senken. Ohne sie ruht der Drache in der Stellung der Pose (Ruhebilder im Raum).
   */
  wellen: boolean;
}
export const ALLE_MORPHS: Morphs = { atmen: true, stauchen: true, blinzeln: true, wellen: true };
/** Ohne Atmen, Stauchen, Blinzeln und Wellen (zum Ausmessen fester Stellungen). */
export const OHNE_MORPHS: Morphs = { atmen: false, stauchen: false, blinzeln: false, wellen: false };

export const grad = (g: number): number => (g * Math.PI) / 180;
export const TAU = Math.PI * 2;
export const klemme = (x: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, x));
/** Weicher Übergang 0 → 1 für x von 0 bis 1 (außerhalb geklemmt), ohne Knick an den Enden. */
export const weich = (x: number): number => {
  const t = klemme(x, 0, 1);
  return t * t * (3 - 2 * t);
};

/** Der Himmelsdrache schwebt auch in Ruhe; er wogt im Ganzen. */
export const schwebt = (f: Gliederfigur): boolean => f.aussehen.bauplan === 'himmel';

/** Index (in `Stellung.vorn`) des ersten Halsglieds; davor liegen beim langen Drachen die Rumpfglieder vor der Wurzel. */
export const halsAb = (f: Gliederfigur): number => f.leib.length - 1 - f.wurzel - f.halsTeile;

/**
 * Beugt den Hals um insgesamt `w` (rad) nach unten. Beim Lindwurm senkt sich der aufgerichtete Vorderkörper mit: Sein
 * kurzer, dicker Hals würde sonst an wenigen Laschen stark auffächern. `aufbiegen` (0 … < 2) verteilt die Beugung
 * ungleich: Das k-te von n Gliedern bekommt den Anteil 1 − aufbiegen · k/(n−1), am Grund also mehr, vorn biegt sich der
 * Hals wieder auf (Liegen und Schlafen, `Haltungsprofil.liegeHals`); 0 = gleichmäßig. Die Summe bleibt `w`.
 */
export function halsBeugen(f: Gliederfigur, p: Stellung, w: number, aufbiegen = 0): void {
  const ab = Math.max(0, halsAb(f) - (f.aussehen.bauplan === 'wurm' ? 2 : 0));
  const n = Math.max(1, p.vorn.length - ab);
  const anteil = (k: number): number => (n > 1 ? 1 - (aufbiegen * k) / (n - 1) : 1);
  const summe = n * (n > 1 ? 1 - aufbiegen / 2 : 1);
  for (let j = ab; j < p.vorn.length; j++) p.vorn[j] = (-w * anteil(j - ab)) / summe;
}

export const beinLaenge = (f: Gliederfigur, i: number): number => {
  const b = f.beine[i]!.bein;
  return Math.hypot(b.knie[0] - b.anker[0], b.knie[1] - b.anker[1]) + Math.hypot(b.knoechel[0] - b.knie[0], b.knoechel[1] - b.knie[1]);
};

/**
 * Die Schwanzspitze schwingt dem letzten Schwanzglied nach: `w` ist dessen Ausschlag (rad), `phase` seine Phase.
 * Eine Quaste hängt lose, Spaten, Keule und Stachel sitzen fast starr.
 */
export function spitzeNach(f: Gliederfigur, w: number, phase: number): number {
  const lose = f.geo.spitze?.typ === 'quaste' ? 1.7 : 0.35;
  return w * lose * Math.sin(phase - 0.9);
}

/**
 * Schlängeln der langen Drachen: eine Biegewelle läuft vom Kopf zum Schwanzende durch die Leibglieder. `vorn` ist die
 * Stärke am Rumpf vor der Wurzel (0 = dort still, etwa wenn die Vorderbeine am Boden stehen), `hinten` dahinter.
 * Gleiche Krümmung heißt: Glieder zum Kopf hin drehen links herum, Glieder zum Schwanz hin rechts herum.
 */
export function schlaengeln(f: Gliederfigur, p: Stellung, t: number, periode: number, vorn: number, hinten: number): void {
  if (!istSchlange(f.aussehen)) return;
  const w = (TAU * t) / periode, k = 0.85, ab = halsAb(f);
  for (let j = 0; j < Math.min(ab, p.vorn.length); j++) p.vorn[j]! += vorn * Math.sin(w + k * (j + 1));
  for (let j = 0; j < p.hinten.length; j++) p.hinten[j]! -= hinten * Math.min(1, 0.55 + 0.12 * j) * Math.sin(w - k * (j + 1));
}

export function blinzeln(t: number): number {
  const u = t % 4.4;
  return u < 0.13 || (u > 0.32 && u < 0.42) ? 1 : 0;
}

/**
 * Halswinkel, bei dem die Schnauze die Höhe `ziel` erreicht, per Intervallschachtelung. Die Halsteile drehen sich nach
 * unten (verteilt wie bei `halsBeugen` mit `aufbiegen`), der Kopf dreht um den Anteil `gegen` zurück (0,4: Schnauze
 * zum Boden; 0,9: Kopf bleibt fast waagrecht).
 */
export function halsSenkung(f: Gliederfigur, basis: Stellung, ziel: number, gegen: number, aufbiegen = 0): number {
  return schnauzeAufHoehe(f, ziel, (w) => {
    const p = mische(basis, basis, 0);
    halsBeugen(f, p, w, aufbiegen);
    p.kopf = w * gegen;
    return p;
  });
}

/**
 * Winkel w, bei dem die Stellung `mit(w)` Schnauze und Unterkiefer auf die Höhe `ziel` senkt (Intervallschachtelung
 * bis 150°). `mit` muss die Stellung so bauen, wie sie später gezeigt wird, sonst verfehlt der Winkel sein Ziel.
 */
export function schnauzeAufHoehe(f: Gliederfigur, ziel: number, mit: (w: number) => Stellung): number {
  // tiefster Punkt von Schnauze und (mit dem Kiefer der Stellung geöffnetem) Unterkiefer
  const hoehe = (w: number): number => {
    const l = loese(f, mit(w));
    const kinn = f.kiefer ? Math.min(...f.kiefer.lage.kiefer.map((q) => auf(l.lage[f.kiefer!.teil]!, q)[1])) : Infinity;
    return Math.min(auf(l.lage[f.kopf]!, f.schnauze)[1], kinn);
  };
  if (hoehe(0) <= ziel) return 0;
  let lo = 0, hi = grad(150);
  for (let i = 0; i < 22; i++) {
    const m = (lo + hi) / 2;
    if (hoehe(m) > ziel) lo = m;
    else hi = m;
  }
  return hi;
}

/** Füße, die im Kampf graben bzw. sich heben: die vorderen (Wyvern ohne Vorderbeine: seine beiden). */
export function grabendeFuesse(f: Gliederfigur): Gliederfigur['beine'] {
  const vorn = f.beine.filter((r) => r.bein.vorne);
  return vorn.length > 0 ? vorn : f.beine;
}

/** Ende des Schwanzes in der Ruhelage und das Teil, das es trägt (Schwanzspitze bzw. letztes Schwanzglied). */
export function schwanzEnde(f: Gliederfigur): { teil: number; p: Punkt } {
  return f.spitze >= 0 && f.geo.spitze ? { teil: f.spitze, p: f.geo.spitze.p } : { teil: f.leib[0]!, p: f.geo.koerper.mitte[0]! };
}
