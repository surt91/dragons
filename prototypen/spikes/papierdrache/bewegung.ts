/**
 * Bewegung der Gliederfigur: Posen als Zahlen (Gelenkwinkel, Fußziele, Morphs) und ihre Umsetzung in Matrizen.
 *
 * Eine Pose ist ein kleiner Satz Zahlen und lässt sich deshalb mischen: Übergänge zwischen Bewegungen entstehen durch
 * lineares Überblenden. Der Rumpf ist die Wurzel; Hals, Kopf und Schwanz hängen als Ketten daran (Vorwärtskinematik),
 * die Beine werden rückwärts gelöst (die Füße bleiben am Boden, Knie und Hüfte folgen).
 *
 * Morphs sind alles, was über das Drehen am Gelenk hinausgeht: Atmen (Rumpf dehnt sich quer), Flügel stauchen (Schlag
 * in die Tiefe), Blinzeln (zweites Kopfbild) und das leichte Wackeln von Hand bewegter Papierteile.
 */
import { beinVersatz, fussBahn } from '../../../packages/darstellung/src/geometrie/haltung.ts';
import type { Punkt } from '../../../packages/darstellung/src/index.ts';
import type { Figur } from './figur.ts';

/** Affine Abbildung wie im Canvas: x' = a·x + c·y + e, y' = b·x + d·y + f. */
export type Mat = readonly [a: number, b: number, c: number, d: number, e: number, f: number];
export const EINS: Mat = [1, 0, 0, 1, 0, 0];
/** m ∘ n: erst n, dann m. */
export const mal = (m: Mat, n: Mat): Mat => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];
export const schiebe = (x: number, y: number): Mat => [1, 0, 0, 1, x, y];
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
export const auf = (m: Mat, p: Punkt): Punkt => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];

const grad = (g: number): number => (g * Math.PI) / 180;
const TAU = Math.PI * 2;
const klemme = (x: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, x));
const weich = (x: number): number => {
  const t = klemme(x, 0, 1);
  return t * t * (3 - 2 * t);
};
const winkel = (a: Punkt, b: Punkt): number => Math.atan2(b[1] - a[1], b[0] - a[0]);

// ------------------------------------------------------------------ Pose

export interface Pose {
  /** Rumpf: Versatz in Welt-Einheiten und Drehung (rad) um die Rumpfmitte. */
  dx: number;
  dy: number;
  dreh: number;
  /** Atmen: relative Dehnung des Rumpfes quer zur Achse. */
  atem: number;
  /** Drehung je Leibteil vom Rumpf zum Kopf hin (rad). */
  vorn: number[];
  /** Drehung je Leibteil vom Rumpf zum Schwanzende hin (rad). */
  hinten: number[];
  kopf: number;
  /** Flügel: Drehung des Innenteils (rad), Schließen der Hand (rad, + = zum Rücken), Stauchung 0 … 1. */
  fluegelInnen: number;
  fluegelHand: number;
  stauch: number;
  /** Je Bein: Versatz des Knöchelziels gegenüber dem Stand und Drehung des Fußes. */
  fuss: { dx: number; dy: number; dreh: number }[];
  /** Augen zu (ab 0,5 geschlossen). */
  augenZu: number;
  /** Drehung der Schwanzspitze (Quaste, Spaten …) um das Schwanzende (rad). */
  spitze: number;
}

export function ruhePose(f: Figur): Pose {
  return {
    dx: 0, dy: 0, dreh: 0, atem: 0, vorn: new Array<number>(f.leib.length - 1 - f.wurzel).fill(0),
    hinten: new Array<number>(f.wurzel).fill(0), kopf: 0, fluegelInnen: 0, fluegelHand: 0, stauch: 0,
    fuss: f.beine.map(() => ({ dx: 0, dy: 0, dreh: 0 })), augenZu: 0, spitze: 0,
  };
}

export function mische(a: Pose, b: Pose, t: number): Pose {
  const m = (x: number, y: number): number => x + (y - x) * t;
  return {
    dx: m(a.dx, b.dx), dy: m(a.dy, b.dy), dreh: m(a.dreh, b.dreh), atem: m(a.atem, b.atem),
    vorn: a.vorn.map((x, i) => m(x, b.vorn[i] ?? 0)), hinten: a.hinten.map((x, i) => m(x, b.hinten[i] ?? 0)), kopf: m(a.kopf, b.kopf),
    fluegelInnen: m(a.fluegelInnen, b.fluegelInnen), fluegelHand: m(a.fluegelHand, b.fluegelHand), stauch: m(a.stauch, b.stauch),
    fuss: a.fuss.map((x, i) => ({ dx: m(x.dx, b.fuss[i]?.dx ?? 0), dy: m(x.dy, b.fuss[i]?.dy ?? 0), dreh: m(x.dreh, b.fuss[i]?.dreh ?? 0) })),
    augenZu: m(a.augenZu, b.augenZu), spitze: m(a.spitze, b.spitze),
  };
}

// ------------------------------------------------------------------ Lösen: Pose → Matrizen

export interface Loesung {
  /** Je Teil: Lage des Teils in Welt-Koordinaten (Abbildung aus der Ruhelage). */
  lage: Mat[];
  /** Je Teil: Abbildung zum Zeichnen (Lage mit Morph). */
  zeichnen: Mat[];
  augenZu: boolean;
}

/** Pseudozufall −1 … 1 aus zwei ganzen Zahlen. */
function rausch(i: number, k: number): number {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

export interface LoeseOptionen {
  /** Stärke des Papierwackelns in rad (0 = aus) und der Bildtakt, in dem es wechselt. */
  wackeln?: number;
  takt?: number;
}

export function loese(f: Figur, p: Pose, optionen: LoeseOptionen = {}): Loesung {
  const lage: Mat[] = f.teile.map(() => EINS), zeichnen: Mat[] = f.teile.map(() => EINS);
  const zittern = (i: number): number => (optionen.wackeln ? optionen.wackeln * rausch(i + 1, optionen.takt ?? 0) : 0);
  const K = f.geo.koerper;
  const wurzelTeil = f.leib[f.wurzel]!;
  const mitte = f.teile[wurzelTeil]!.gelenk;
  const rumpfWinkel = winkel(K.mitte[f.geo.index.huefte]!, K.mitte[f.geo.index.schulter]!);

  const W = mal(schiebe(p.dx, p.dy), dreheUm(mitte, p.dreh));
  lage[wurzelTeil] = W;
  zeichnen[wurzelTeil] = mal(W, dehne(mitte, rumpfWinkel, 1 - p.atem * 0.2, 1 + p.atem));

  // Leibkette zum Kopf hin, dann der Kopf
  let F = W;
  for (let k = f.wurzel + 1; k < f.leib.length; k++) {
    const ti = f.leib[k]!;
    F = mal(F, dreheUm(f.teile[ti]!.gelenk, (p.vorn[k - f.wurzel - 1] ?? 0) + zittern(ti)));
    lage[ti] = zeichnen[ti] = F;
  }
  lage[f.kopf] = zeichnen[f.kopf] = mal(F, dreheUm(f.teile[f.kopf]!.gelenk, p.kopf + zittern(f.kopf)));
  // Leibkette zum Schwanzende hin
  F = W;
  for (let k = f.wurzel - 1; k >= 0; k--) {
    const ti = f.leib[k]!;
    F = mal(F, dreheUm(f.teile[ti]!.gelenk, (p.hinten[f.wurzel - 1 - k] ?? 0) + zittern(ti)));
    lage[ti] = zeichnen[ti] = F;
  }
  // Schwanzspitze am Schwanzende; aufgeklebte Teile (Rückenkamm) folgen ihrem Leibteil
  if (f.spitze >= 0 && f.geo.spitze) lage[f.spitze] = zeichnen[f.spitze] = mal(F, dreheUm(f.geo.spitze.p, p.spitze + zittern(f.spitze)));
  for (const x of f.anhang) {
    lage[x.teil] = lage[x.eltern]!;
    zeichnen[x.teil] = zeichnen[x.eltern]!;
  }

  // Flügel: Innenteil am Rumpf, Hand am Innenteil; der ferne Flügel läuft leicht nach
  for (const r of f.fluegel) {
    const fl = r.fluegel;
    const nach = fl.fern ? 0.82 : 1;
    let Fi = mal(lage[f.leib[r.eltern]!]!, dreheUm(fl.R, p.fluegelInnen * nach + zittern(r.innen)));
    if (p.stauch > 1e-4) Fi = mal(Fi, dehne(fl.R, winkel(fl.R, fl.W), 1, 1 - p.stauch));
    lage[r.innen] = zeichnen[r.innen] = Fi;
    if (r.hand >= 0) lage[r.hand] = zeichnen[r.hand] = mal(Fi, dreheUm(fl.W, p.fluegelHand * r.schliessen * nach + zittern(r.hand)));
  }

  // Beine: rückwärts gelöst – Hüfte bzw. Schulter folgt dem Rumpf, der Knöchel bleibt am Ziel
  f.beine.forEach((r, i) => {
    const b = r.bein, ziel = p.fuss[i] ?? { dx: 0, dy: 0, dreh: 0 };
    const A = auf(lage[f.leib[r.eltern]!]!, b.anker);
    const l1 = Math.hypot(b.knie[0] - b.anker[0], b.knie[1] - b.anker[1]), l2 = Math.hypot(b.knoechel[0] - b.knie[0], b.knoechel[1] - b.knie[1]);
    let T: Punkt;
    if (f.geo.boden.amBoden) {
      T = [b.knoechel[0] + ziel.dx, Math.max(b.knoechel[1] + ziel.dy, b.knoechel[1] - 0.001)];
    } else {
      // schwebende Drachen: die Beine baumeln mit dem Rumpf mit; legt sich der Drache hin, bleiben die Füße auf dem Boden
      T = auf(lage[f.leib[r.eltern]!]!, [b.knoechel[0] + ziel.dx, b.knoechel[1] + ziel.dy]);
      T = [T[0], Math.max(T[1], b.knoechel[1] - Math.min(b.zehe[1], b.fuss[1]) + b.zehR)];
    }
    const dMin = Math.abs(l1 - l2) + 0.02 * (l1 + l2), dMax = (l1 + l2) * 0.999;
    let d = Math.hypot(T[0] - A[0], T[1] - A[1]);
    if (d < dMin) {
      // zu nah (hingelegt): das Fußziel weicht waagrecht aus, das Bein klappt zusammen
      const hy = T[1] - A[1];
      const hx = Math.sqrt(Math.max(0, dMin * dMin - hy * hy));
      T = [A[0] + (b.vorne ? 1 : -1) * hx, T[1]];
      d = Math.max(dMin, Math.hypot(T[0] - A[0], T[1] - A[1]));
    } else if (d > dMax) {
      T = [A[0] + ((T[0] - A[0]) / d) * dMax, A[1] + ((T[1] - A[1]) / d) * dMax];
      d = dMax;
    }
    const ex = (T[0] - A[0]) / d, ey = (T[1] - A[1]) / d;
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    // Knie auf derselben Seite wie in der Ruhelage
    const seite = Math.sign((b.knoechel[0] - b.anker[0]) * (b.knie[1] - b.anker[1]) - (b.knoechel[1] - b.anker[1]) * (b.knie[0] - b.anker[0])) || 1;
    const knie: Punkt = [A[0] + ex * a - ey * h * seite, A[1] + ey * a + ex * h * seite];
    const von = (ruhe: Punkt, neu: Punkt, w: number): Mat => mal(schiebe(neu[0] - ruhe[0], neu[1] - ruhe[1]), dreheUm(ruhe, w));
    lage[r.oben] = zeichnen[r.oben] = von(b.anker, A, winkel(A, knie) - winkel(b.anker, b.knie));
    lage[r.unten] = zeichnen[r.unten] = von(b.knie, knie, winkel(knie, T) - winkel(b.knie, b.knoechel));
    lage[r.fuss] = zeichnen[r.fuss] = von(b.knoechel, T, ziel.dreh);
  });

  return { lage, zeichnen, augenZu: p.augenZu >= 0.5 };
}

// ------------------------------------------------------------------ Bewegungen

export interface Morphs {
  atmen: boolean;
  stauchen: boolean;
  blinzeln: boolean;
}

export type Szene = 'ruhe' | 'gehen' | 'fluegel' | 'fressen' | 'schlafen' | 'abfolge' | 'still';
export const SZENEN: { id: Szene; name: string; dauer: number }[] = [
  { id: 'ruhe', name: 'Ruhe', dauer: 5.6 },
  { id: 'gehen', name: 'Gehen', dauer: 2.2 },
  { id: 'fluegel', name: 'Flügelschlag', dauer: 2.4 },
  { id: 'fressen', name: 'Fressen', dauer: 7 },
  { id: 'schlafen', name: 'Hinlegen und schlafen', dauer: 11 },
  { id: 'abfolge', name: 'Abfolge mit Übergängen', dauer: 33 },
  { id: 'still', name: 'Standbild', dauer: 1 },
];

const halsAb = (f: Figur): number => f.leib.length - 1 - f.wurzel - f.halsTeile;
/**
 * Beugt den Hals um insgesamt `w` (rad) nach unten, gleichmäßig über die Halsglieder verteilt. Beim Lindwurm senkt
 * sich der aufgerichtete Vorderkörper mit: Sein kurzer, dicker Hals würde sonst an wenigen Laschen stark auffächern.
 */
function halsBeugen(f: Figur, p: Pose, w: number): void {
  const ab = Math.max(0, halsAb(f) - (f.aussehen.bauplan === 'wurm' ? 2 : 0));
  const n = Math.max(1, p.vorn.length - ab);
  for (let j = ab; j < p.vorn.length; j++) p.vorn[j] = -w / n;
}
const beinLaenge = (f: Figur, i: number): number => {
  const b = f.beine[i]!.bein;
  return Math.hypot(b.knie[0] - b.anker[0], b.knie[1] - b.anker[1]) + Math.hypot(b.knoechel[0] - b.knie[0], b.knoechel[1] - b.knie[1]);
};

/**
 * Halswinkel, bei dem die Schnauze die Höhe `ziel` erreicht, per Intervallschachtelung. Die Halsteile drehen sich nach
 * unten, der Kopf dreht um den Anteil `gegen` zurück (0,4: Schnauze zum Boden; 0,9: Kopf bleibt fast waagrecht).
 */
function halsSenkung(f: Figur, basis: Pose, ziel: number, gegen: number): number {
  const mit = (w: number): Pose => {
    const p = mische(basis, basis, 0);
    halsBeugen(f, p, w);
    p.kopf = w * gegen;
    return p;
  };
  const hoehe = (w: number): number => auf(loese(f, mit(w)).lage[f.kopf]!, f.schnauze)[1];
  if (hoehe(0) <= ziel) return 0;
  let lo = 0, hi = grad(150);
  for (let i = 0; i < 22; i++) {
    const m = (lo + hi) / 2;
    if (hoehe(m) > ziel) lo = m;
    else hi = m;
  }
  return hi;
}

/** Winkel je Schwanzteil, um den sich der Schwanz hebt, damit sein Ende über der Höhe `ziel` bleibt. */
function schwanzHebung(f: Figur, basis: Pose, ziel: number): number {
  const ende = f.geo.koerper.mitte[0]!;
  const tief = f.geo.spitze ? f.geo.spitze.w * 1.2 : 0;
  const hoehe = (w: number): number => {
    const p = mische(basis, basis, 0);
    p.hinten = p.hinten.map(() => -w);
    return auf(loese(f, p).lage[f.leib[0]!]!, ende)[1] - tief;
  };
  if (hoehe(0) >= ziel) return 0;
  let lo = 0, hi = grad(40);
  for (let i = 0; i < 20; i++) {
    const m = (lo + hi) / 2;
    if (hoehe(m) < ziel) lo = m;
    else hi = m;
  }
  return hi;
}

/**
 * Die Schwanzspitze schwingt dem letzten Schwanzglied nach: `w` ist dessen Ausschlag (rad), `phase` seine Phase.
 * Eine Quaste hängt lose, Spaten, Keule und Stachel sitzen fast starr.
 */
function spitzeNach(f: Figur, w: number, phase: number): number {
  const lose = f.geo.spitze?.typ === 'quaste' ? 1.7 : 0.35;
  return w * lose * Math.sin(phase - 0.9);
}

/**
 * Schlängeln der langen Drachen: eine Biegewelle läuft vom Kopf zum Schwanzende durch die Leibglieder. `vorn` ist die
 * Stärke am Rumpf vor der Wurzel (0 = dort still, etwa wenn die Vorderbeine am Boden stehen), `hinten` dahinter.
 * Gleiche Krümmung heißt: Glieder zum Kopf hin drehen links herum, Glieder zum Schwanz hin rechts herum.
 */
function schlaengeln(f: Figur, p: Pose, t: number, periode: number, vorn: number, hinten: number): void {
  if (f.aussehen.bauplan !== 'wurm' && !f.geo.schwebt) return;
  const w = (TAU * t) / periode, k = 0.85, ab = halsAb(f);
  for (let j = 0; j < Math.min(ab, p.vorn.length); j++) p.vorn[j]! += vorn * Math.sin(w + k * (j + 1));
  for (let j = 0; j < p.hinten.length; j++) p.hinten[j]! -= hinten * Math.min(1, 0.55 + 0.12 * j) * Math.sin(w - k * (j + 1));
}

function blinzeln(t: number): number {
  const u = t % 4.4;
  return u < 0.13 || (u > 0.32 && u < 0.42) ? 1 : 0;
}

function ruhe(f: Figur, t: number, m: Morphs): Pose {
  const p = ruhePose(f), st = f.geo.statur, a = (TAU * t) / 3.6, ab = halsAb(f);
  p.atem = m.atmen ? 0.024 * Math.sin(a) : 0;
  p.dy = st * 0.7 * Math.sin(a);
  p.vorn = p.vorn.map((_, j) => grad(j >= ab ? 1.5 : 0.35) * Math.sin((TAU * t) / 5.6 + j * 0.55));
  p.kopf = grad(2.4) * Math.sin((TAU * t) / 5.6 + 2.2) + grad(1.1) * Math.sin((TAU * t) / 2.3);
  p.hinten = p.hinten.map((_, j) => grad(Math.min(7, 2 + 0.9 * j)) * Math.sin((TAU * t) / 3.1 - j * 0.75));
  p.spitze = spitzeNach(f, grad(7), (TAU * t) / 3.1 - p.hinten.length * 0.75);
  // der schwebende Himmelsdrache wogt im Ganzen, der Lindwurm nur hinter dem aufgestützten Vorderkörper
  schlaengeln(f, p, t, 4.4, f.geo.schwebt ? grad(2.4) : 0, f.geo.schwebt ? grad(3) : grad(1.2));
  p.fluegelInnen = grad(1.6) * Math.sin(a + 0.8);
  p.fluegelHand = grad(2.6) * Math.sin(a + 0.2);
  p.augenZu = m.blinzeln ? blinzeln(t) : 0;
  return p;
}

function gehen(f: Figur, t: number, m: Morphs): Pose {
  const p = ruhePose(f), st = f.geo.statur, ph = t / 1.1, ab = halsAb(f);
  p.atem = m.atmen ? 0.012 * Math.sin(TAU * ph) : 0;
  p.dy = st * 1.6 * Math.sin(2 * TAU * ph + 0.5);
  p.dreh = grad(0.9) * Math.sin(TAU * ph);
  p.vorn = p.vorn.map((_, j) => grad(j >= ab ? 1.4 : 0.5) * Math.sin(2 * TAU * ph + 0.6 + j * 0.4));
  p.kopf = grad(2.6) * Math.sin(2 * TAU * ph + 1.9);
  p.hinten = p.hinten.map((_, j) => grad(Math.min(8, 2.5 + 1.1 * j)) * Math.sin(TAU * ph - j * 0.8));
  p.spitze = spitzeNach(f, grad(8), TAU * ph - p.hinten.length * 0.8);
  schlaengeln(f, p, t, 2.2, f.geo.schwebt ? grad(3.2) : 0, f.geo.schwebt ? grad(4) : grad(1.5));
  p.fluegelInnen = grad(2) * Math.sin(2 * TAU * ph);
  p.fluegelHand = grad(2.5) * Math.sin(2 * TAU * ph + 0.9);
  p.fuss = f.beine.map((r, i) => {
    const bahn = fussBahn(ph + beinVersatz(f.aussehen, r.bein.vorne, r.bein.fern), 0.56);
    const l = beinLaenge(f, i);
    return { dx: bahn.vor * l * 0.24, dy: bahn.hub * l * 0.17, dreh: -grad(24) * bahn.hub };
  });
  p.augenZu = m.blinzeln ? blinzeln(t) : 0;
  return p;
}

function fluegelschlag(f: Figur, t: number, m: Morphs): Pose {
  const p = ruhePose(f), st = f.geo.statur, ph = t / 1.2, s = Math.sin(TAU * ph), ab = halsAb(f);
  p.fluegelInnen = grad(22) * s;
  p.fluegelHand = grad(16) * Math.sin(TAU * ph - 0.9) + grad(6);
  p.stauch = m.stauchen ? 0.3 * (0.5 - 0.5 * Math.cos(TAU * ph + 0.4)) : 0;
  p.dy = st * 2.4 * Math.sin(TAU * ph - 1.3);
  p.dreh = grad(1.2) * Math.sin(TAU * ph - 1.0);
  p.atem = m.atmen ? 0.015 * s : 0;
  p.vorn = p.vorn.map((_, j) => (j >= ab ? grad(1.8) * Math.sin(TAU * ph - 1.6 + j * 0.3) : 0));
  p.kopf = grad(2.5) * Math.sin(TAU * ph - 2.2);
  p.hinten = p.hinten.map((_, j) => grad(Math.min(6, 1.5 + 0.8 * j)) * Math.sin(TAU * ph - 0.6 - j * 0.6));
  p.spitze = spitzeNach(f, grad(6), TAU * ph - 0.6 - p.hinten.length * 0.6);
  p.augenZu = m.blinzeln ? blinzeln(t) : 0;
  return p;
}

const SENKUNG = new WeakMap<Figur, { fressen: number; liegen: number; schwanz: number }>();
function senkungen(f: Figur): { fressen: number; liegen: number; schwanz: number } {
  let s = SENKUNG.get(f);
  if (!s) {
    const st = f.geo.statur, basis = ruhePose(f);
    const liegend = ruhePose(f);
    liegend.dy = -(f.bauchTief - 1.5 * st);
    s = {
      fressen: halsSenkung(f, basis, 5 * st, 0.4), liegen: halsSenkung(f, liegend, f.geo.kopf.hoehe * 0.55, 0.92),
      schwanz: schwanzHebung(f, liegend, 3 * st),
    };
    SENKUNG.set(f, s);
  }
  return s;
}

function fressen(f: Figur, t: number, m: Morphs): Pose {
  const p = ruhePose(f), st = f.geo.statur, u = t % 7;
  const e = weich(u / 1.3) * (1 - weich((u - 5) / 1.3));
  const w = senkungen(f).fressen * e;
  halsBeugen(f, p, w);
  const kauen = e > 0.95 ? grad(3.2) * Math.sin(TAU * u * 2.4) : 0;
  p.kopf = w * 0.4 + kauen;
  p.dreh = -grad(2.5) * e;
  p.dy = -st * 1.5 * e + st * 0.5 * Math.sin((TAU * t) / 3.6);
  p.atem = m.atmen ? 0.02 * Math.sin((TAU * t) / 3.6) : 0;
  p.hinten = p.hinten.map((_, j) => grad(Math.min(7, 2 + 0.9 * j)) * Math.sin((TAU * t) / 2.6 - j * 0.75));
  p.spitze = spitzeNach(f, grad(7), (TAU * t) / 2.6 - p.hinten.length * 0.75);
  p.fluegelInnen = grad(2) * e;
  p.fluegelHand = grad(8) * e;
  p.augenZu = m.blinzeln && e < 0.5 ? blinzeln(t) : 0;
  return p;
}

function schlafen(f: Figur, t: number, m: Morphs): Pose {
  const p = ruhePose(f), st = f.geo.statur, u = t % 11;
  const e = weich((u - 0.4) / 2.2) * (1 - weich((u - 8.2) / 2));
  const tief = e > 0.98 ? 1 : 0;
  const a = (TAU * t) / (3.6 + 1.6 * e);
  p.dy = -(f.bauchTief - 1.5 * st) * e + st * 0.7 * Math.sin(a) * (1 - 0.6 * e);
  p.atem = m.atmen ? (0.024 + 0.022 * e) * Math.sin(a) : 0;
  const w = senkungen(f).liegen * e;
  halsBeugen(f, p, w);
  p.kopf = w * 0.92 + grad(1.2) * Math.sin(a) * tief;
  const hebung = senkungen(f).schwanz * e;
  p.hinten = p.hinten.map((_, j) => -hebung + grad(Math.min(6, 1.6 + 0.7 * j)) * Math.sin((TAU * t) / 3.3 - j * 0.75) * (1 - 0.8 * e));
  p.spitze = spitzeNach(f, grad(6) * (1 - 0.8 * e), (TAU * t) / 3.3 - p.hinten.length * 0.75);
  p.fluegelInnen = grad(14) * e;
  p.fluegelHand = grad(34) * e;
  p.fuss = f.beine.map((r, i) => ({ dx: (r.bein.vorne ? 1 : -0.35) * beinLaenge(f, i) * 0.3 * e, dy: 0, dreh: 0 }));
  p.augenZu = e > 0.85 ? 1 : m.blinzeln ? blinzeln(t) : 0;
  return p;
}

const ABFOLGE: { szene: Exclude<Szene, 'abfolge' | 'still'>; dauer: number }[] = [
  { szene: 'ruhe', dauer: 5 }, { szene: 'gehen', dauer: 5.5 }, { szene: 'fressen', dauer: 7 }, { szene: 'fluegel', dauer: 3.6 },
  { szene: 'schlafen', dauer: 11 },
];
const BLENDE = 0.6;

const EINZELN = { ruhe, gehen, fluegel: fluegelschlag, fressen, schlafen };

/** Pose einer Szene zur Zeit t (Sekunden). */
export function pose(f: Figur, szene: Szene, t: number, m: Morphs): Pose {
  if (szene === 'still') return ruhePose(f);
  if (szene !== 'abfolge') return EINZELN[szene](f, t, m);
  const gesamt = ABFOLGE.reduce((s, x) => s + x.dauer, 0);
  let u = ((t % gesamt) + gesamt) % gesamt;
  for (let i = 0; i < ABFOLGE.length; i++) {
    const teil = ABFOLGE[i]!;
    if (u < teil.dauer) {
      const p = EINZELN[teil.szene](f, u, m);
      // am Ende in die nächste Bewegung überblenden: beide Posen laufen, gemischt wird linear
      const rest = teil.dauer - u;
      if (rest < BLENDE) {
        const naechste = ABFOLGE[(i + 1) % ABFOLGE.length]!;
        return mische(p, EINZELN[naechste.szene](f, 0, m), weich(1 - rest / BLENDE));
      }
      return p;
    }
    u -= teil.dauer;
  }
  return ruhePose(f);
}
