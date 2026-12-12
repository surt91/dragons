/**
 * Dreiecksnetze für den Renderer – reine Funktionen ohne GL.
 *
 * Jede Ecke trägt:
 * - `pos`: Weltkoordinate (y nach oben),
 * - `uv`: Texturkoordinate,
 * - `q`: Querkoordinate 0 (Oberkante) … 1 (Unterkante) bzw. 0 (Mitte) … 1 (Rand),
 * - `s`: Längskoordinate 0 … 1,
 * - `mu`: Musterkoordinate in Welt-Einheiten (folgt beim Körper der Krümmung),
 * - `al`: Deckkraft-Faktor je Ecke (weiche Übergänge, z. B. am Flügelansatz).
 */
import { bogenlaengen } from '../geometrie/kurven.ts';
import { type Punkt, plus, minus, mal, laenge, normiert, senkrecht } from '../geometrie/vektor.ts';

export interface Netz {
  pos: number[];
  uv: number[];
  q: number[];
  s: number[];
  mu: number[];
  al: number[];
  idx: number[];
}

export const leeresNetz = (): Netz => ({ pos: [], uv: [], q: [], s: [], mu: [], al: [], idx: [] });

function ecke(n: Netz, p: Punkt, u: number, v: number, q: number, s: number, mu: Punkt, al = 1): number {
  const i = n.pos.length / 2;
  n.pos.push(p[0], p[1]);
  n.uv.push(u, v);
  n.q.push(q);
  n.s.push(s);
  n.mu.push(mu[0], mu[1]);
  n.al.push(al);
  return i;
}

/** Mittellinie mit Normalen (Normale = Tangente um +90° gedreht). */
export function linie(punkte: readonly Punkt[]): { mitte: Punkt[]; norm: Punkt[] } {
  const norm = punkte.map((_, i) => {
    const a = punkte[Math.max(0, i - 1)]!, b = punkte[Math.min(punkte.length - 1, i + 1)]!;
    return senkrecht(normiert(minus(b, a)));
  });
  return { mitte: punkte.slice(), norm };
}

export interface SeilOptionen {
  /** Feste u-Spanne über die ganze Länge (Standard [0, 1]). */
  u?: readonly [number, number];
  /** Kachelung: u wächst mit Bogenlänge / (aspekt · (rOben + rUnten)). */
  kachel?: { aspekt: number; start?: number };
  /** v-Spanne von Ober- zu Unterkante (Standard [0, 1]). */
  v?: readonly [number, number];
  /** v vertauschen (Bild steht sonst auf dem Kopf). */
  flip?: boolean;
  /** Unterteilungen quer (Standard 4). */
  quer?: number;
  /** Musterkoordinate längs am Anfang. */
  muStart?: number;
  /** Faktor für die Musterkoordinate quer (Abwicklung des Zylinders, Standard 1,5). */
  muQuer?: number;
  /**
   * Schuppen in fester Weltgröße (Gliedmaßen): u wächst mit Bogenlänge / kachel,
   * v trägt die Zahl der Schuppenreihen über den Querschnitt ((rOben + rUnten) / zeile).
   */
  welt?: { kachel: number; zeile: number };
}

/** Streifen entlang einer Mittellinie mit getrennten Radien nach oben und unten. */
export function seil(
  mitte: readonly Punkt[],
  norm: readonly Punkt[],
  rOben: readonly number[],
  rUnten: readonly number[],
  opt: SeilOptionen = {},
): Netz {
  const netz = leeresNetz();
  const n = mitte.length;
  if (n < 2) return netz;
  const laengen = bogenlaengen(mitte);
  const gesamt = laengen[n - 1]! || 1;
  const [vVon, vBis] = opt.v ?? [0, 1];
  const [uVon, uBis] = opt.u ?? [0, 1];
  const quer = Math.max(1, Math.round(opt.quer ?? 4));
  const muQuer = opt.muQuer ?? 1.5;
  let u = opt.kachel?.start ?? 0;
  for (let i = 0; i < n; i++) {
    const rO = Math.max(0, rOben[i] ?? 0), rU = Math.max(0, rUnten[i] ?? 0);
    if (opt.welt) {
      if (i > 0) u += (laengen[i]! - laengen[i - 1]!) / Math.max(1e-6, opt.welt.kachel);
    } else if (opt.kachel) {
      if (i > 0) {
        const rMittel = (rO + rU + Math.max(0, rOben[i - 1] ?? 0) + Math.max(0, rUnten[i - 1] ?? 0)) / 2;
        u += (laengen[i]! - laengen[i - 1]!) / (opt.kachel.aspekt * (rMittel + 1e-3));
      }
    } else {
      u = uVon + (uBis - uVon) * (laengen[i]! / gesamt);
    }
    const oben = plus(mitte[i]!, mal(norm[i]!, rO));
    const unten = minus(mitte[i]!, mal(norm[i]!, rU));
    const sl = laengen[i]! / gesamt;
    const muL = (opt.muStart ?? 0) + laengen[i]!;
    for (let j = 0; j <= quer; j++) {
      const q = j / quer;
      const p: Punkt = [oben[0] + (unten[0] - oben[0]) * q, oben[1] + (unten[1] - oben[1]) * q];
      const v = opt.welt
        ? (rO + rU) / Math.max(1e-6, opt.welt.zeile)
        : opt.flip ? vBis + (vVon - vBis) * q : vVon + (vBis - vVon) * q;
      ecke(netz, p, u, v, q, sl, [muL, (rO - (rO + rU) * q) * muQuer]);
    }
    if (i > 0) {
      const a0 = (i - 1) * (quer + 1), b0 = i * (quer + 1);
      for (let j = 0; j < quer; j++) {
        netz.idx.push(a0 + j, a0 + j + 1, b0 + j, a0 + j + 1, b0 + j + 1, b0 + j);
      }
    }
  }
  return netz;
}

export interface GitterEcke {
  q?: number;
  s?: number;
  mu?: Punkt;
  al?: number;
}

/**
 * Regelmäßiges Gitter über das Einheitsquadrat (u, v), abgebildet durch `abb`.
 * Standard: uv = (u, v), q = v, s = u, mu = Weltposition.
 */
export function gitter(
  abb: (u: number, v: number) => Punkt,
  nu = 12,
  nv = 8,
  extra?: (u: number, v: number, p: Punkt) => GitterEcke,
): Netz {
  const netz = leeresNetz();
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv;
      const p = abb(u, v);
      const e = extra?.(u, v, p) ?? {};
      ecke(netz, p, u, v, e.q ?? v, e.s ?? u, e.mu ?? p, e.al ?? 1);
      if (i > 0 && j > 0) {
        const k = j * (nu + 1) + i;
        netz.idx.push(k - nu - 2, k - 1, k - nu - 1, k - 1, k, k - nu - 1);
      }
    }
  }
  return netz;
}

/** Fächer um ein Zentrum; q = 0 im Zentrum, 1 am Rand; s = Anteil entlang des Randes. */
export function faecher(zentrum: Punkt, rand: readonly Punkt[], uvVon: (p: Punkt) => Punkt = () => [0.5, 0.5]): Netz {
  const netz = leeresNetz();
  ecke(netz, zentrum, ...uvVon(zentrum), 0, 0, zentrum);
  rand.forEach((p, i) => ecke(netz, p, ...uvVon(p), 1, rand.length > 1 ? i / (rand.length - 1) : 0, p));
  for (let i = 1; i < rand.length; i++) netz.idx.push(0, i, i + 1);
  return netz;
}

/**
 * Feld mit Spitze `apex` und Randlinie `rand`: radiales Gitter.
 * q = Anteil entlang des Randes (0 … 1, quer zum Feld), s = radialer Anteil (0 an der Spitze).
 * `uvVon(q, s, randAbstand)` liefert die Texturkoordinate.
 */
export function feld(
  apex: Punkt,
  rand: readonly Punkt[],
  radial: number,
  uvVon: (q: number, s: number, p: Punkt, bogen: number, radius: number) => Punkt,
  alphaVon?: (q: number, s: number, i: number) => number,
  bogenVon?: (i: number) => number,
): Netz {
  const netz = leeresNetz();
  const n = rand.length;
  if (n < 2) return netz;
  const bogen = bogenlaengen(rand);
  const gesamt = bogen[n - 1]! || 1;
  for (let i = 0; i < n; i++) {
    const q = bogen[i]! / gesamt;
    const r = rand[i]!;
    const dx = r[0] - apex[0], dy = r[1] - apex[1];
    const radius = Math.hypot(dx, dy);
    const kr = bogenVon?.(i) ?? 0;
    for (let j = 0; j <= radial; j++) {
      const s = j / radial;
      const w = kr !== 0 ? Math.sin(s * Math.PI) * kr : 0;
      const p: Punkt = [apex[0] + dx * s + dy * w, apex[1] + dy * s - dx * w];
      const uv = uvVon(q, s, p, bogen[i]!, radius);
      ecke(netz, p, uv[0], uv[1], q, s, p, alphaVon?.(q, s, i) ?? 1);
    }
    if (i > 0) {
      const a0 = (i - 1) * (radial + 1), b0 = i * (radial + 1);
      for (let j = 0; j < radial; j++) netz.idx.push(a0 + j, a0 + j + 1, b0 + j, a0 + j + 1, b0 + j + 1, b0 + j);
    }
  }
  return netz;
}

/** Netze zusammenfügen (gleiches Material). */
export function verbinde(...netze: Netz[]): Netz {
  const aus = leeresNetz();
  for (const n of netze) {
    const basis = aus.pos.length / 2;
    aus.pos.push(...n.pos);
    aus.uv.push(...n.uv);
    aus.q.push(...n.q);
    aus.s.push(...n.s);
    aus.mu.push(...n.mu);
    aus.al.push(...n.al);
    for (const i of n.idx) aus.idx.push(i + basis);
  }
  return aus;
}

/** Achsenparalleles Rechteck um alle Ecken. */
export function netzGrenzen(n: Netz): { minX: number; minY: number; maxX: number; maxY: number } | null {
  if (n.pos.length < 2) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < n.pos.length; i += 2) {
    const x = n.pos[i]!, y = n.pos[i + 1]!;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { minX, minY, maxX, maxY };
}
