/**
 * Bewegungen der Gliederfigur: Ruhe, Gehen, Flügelschlag, Fressen, Hinlegen und Schlafen als Stellungen über der Zeit.
 *
 * Jede Bewegung ist eine reine Funktion (Figur, Zeit) → Stellung. Übergänge entstehen durch Mischen zweier Stellungen
 * (`mische`). Lange Drachen (Lindwurm, Himmelsdrache) schlängeln zusätzlich: Eine Biegewelle läuft durch die Leibglieder.
 */
import { beinVersatz, fussBahn } from '../geometrie/haltung.ts';
import type { Gliederfigur } from './gliederung.ts';
import { auf } from './matrix.ts';
import { type Stellung, loese, mische, ruheStellung } from './stellung.ts';

const grad = (g: number): number => (g * Math.PI) / 180;
const TAU = Math.PI * 2;
const klemme = (x: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, x));
const weich = (x: number): number => {
  const t = klemme(x, 0, 1);
  return t * t * (3 - 2 * t);
};

export interface Morphs {
  atmen: boolean;
  stauchen: boolean;
  blinzeln: boolean;
}
export const ALLE_MORPHS: Morphs = { atmen: true, stauchen: true, blinzeln: true };

export type Bewegung = 'ruhe' | 'gehen' | 'fluegel' | 'fressen' | 'schlafen' | 'abfolge' | 'still';
export const BEWEGUNGEN: { id: Bewegung; name: string; dauer: number }[] = [
  { id: 'ruhe', name: 'Ruhe', dauer: 5.6 },
  { id: 'gehen', name: 'Gehen', dauer: 2.2 },
  { id: 'fluegel', name: 'Flügelschlag', dauer: 2.4 },
  { id: 'fressen', name: 'Fressen', dauer: 7 },
  { id: 'schlafen', name: 'Hinlegen und schlafen', dauer: 11 },
  { id: 'abfolge', name: 'Abfolge mit Übergängen', dauer: 33 },
  { id: 'still', name: 'Standbild', dauer: 1 },
];

const halsAb = (f: Gliederfigur): number => f.leib.length - 1 - f.wurzel - f.halsTeile;
/**
 * Beugt den Hals um insgesamt `w` (rad) nach unten, gleichmäßig über die Halsglieder verteilt. Beim Lindwurm senkt
 * sich der aufgerichtete Vorderkörper mit: Sein kurzer, dicker Hals würde sonst an wenigen Laschen stark auffächern.
 */
function halsBeugen(f: Gliederfigur, p: Stellung, w: number): void {
  const ab = Math.max(0, halsAb(f) - (f.aussehen.bauplan === 'wurm' ? 2 : 0));
  const n = Math.max(1, p.vorn.length - ab);
  for (let j = ab; j < p.vorn.length; j++) p.vorn[j] = -w / n;
}
const beinLaenge = (f: Gliederfigur, i: number): number => {
  const b = f.beine[i]!.bein;
  return Math.hypot(b.knie[0] - b.anker[0], b.knie[1] - b.anker[1]) + Math.hypot(b.knoechel[0] - b.knie[0], b.knoechel[1] - b.knie[1]);
};

/**
 * Halswinkel, bei dem die Schnauze die Höhe `ziel` erreicht, per Intervallschachtelung. Die Halsteile drehen sich nach
 * unten, der Kopf dreht um den Anteil `gegen` zurück (0,4: Schnauze zum Boden; 0,9: Kopf bleibt fast waagrecht).
 */
function halsSenkung(f: Gliederfigur, basis: Stellung, ziel: number, gegen: number): number {
  const mit = (w: number): Stellung => {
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
function schwanzHebung(f: Gliederfigur, basis: Stellung, ziel: number): number {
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
function spitzeNach(f: Gliederfigur, w: number, phase: number): number {
  const lose = f.geo.spitze?.typ === 'quaste' ? 1.7 : 0.35;
  return w * lose * Math.sin(phase - 0.9);
}

/**
 * Schlängeln der langen Drachen: eine Biegewelle läuft vom Kopf zum Schwanzende durch die Leibglieder. `vorn` ist die
 * Stärke am Rumpf vor der Wurzel (0 = dort still, etwa wenn die Vorderbeine am Boden stehen), `hinten` dahinter.
 * Gleiche Krümmung heißt: Glieder zum Kopf hin drehen links herum, Glieder zum Schwanz hin rechts herum.
 */
function schlaengeln(f: Gliederfigur, p: Stellung, t: number, periode: number, vorn: number, hinten: number): void {
  if (f.aussehen.bauplan !== 'wurm' && !f.geo.schwebt) return;
  const w = (TAU * t) / periode, k = 0.85, ab = halsAb(f);
  for (let j = 0; j < Math.min(ab, p.vorn.length); j++) p.vorn[j]! += vorn * Math.sin(w + k * (j + 1));
  for (let j = 0; j < p.hinten.length; j++) p.hinten[j]! -= hinten * Math.min(1, 0.55 + 0.12 * j) * Math.sin(w - k * (j + 1));
}

function blinzeln(t: number): number {
  const u = t % 4.4;
  return u < 0.13 || (u > 0.32 && u < 0.42) ? 1 : 0;
}

function ruhe(f: Gliederfigur, t: number, m: Morphs): Stellung {
  const p = ruheStellung(f), st = f.geo.statur, a = (TAU * t) / 3.6, ab = halsAb(f);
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

function gehen(f: Gliederfigur, t: number, m: Morphs): Stellung {
  const p = ruheStellung(f), st = f.geo.statur, ph = t / 1.1, ab = halsAb(f);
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

function fluegelschlag(f: Gliederfigur, t: number, m: Morphs): Stellung {
  const p = ruheStellung(f), st = f.geo.statur, ph = t / 1.2, s = Math.sin(TAU * ph), ab = halsAb(f);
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

/** Strecke, um die sich der Rumpf zum Liegen senkt; ein Drache, der schon am Boden liegt (Lindwurm), bleibt, wo er ist. */
const absenkung = (f: Gliederfigur): number => Math.max(0, f.bauchTief - 1.5 * f.geo.statur);

const SENKUNG = new WeakMap<Gliederfigur, { fressen: number; liegen: number; schwanz: number }>();
function senkungen(f: Gliederfigur): { fressen: number; liegen: number; schwanz: number } {
  let s = SENKUNG.get(f);
  if (!s) {
    const st = f.geo.statur, basis = ruheStellung(f);
    const liegend = ruheStellung(f);
    liegend.dy = -absenkung(f);
    s = {
      fressen: halsSenkung(f, basis, 5 * st, 0.4), liegen: halsSenkung(f, liegend, f.geo.kopf.hoehe * 0.55, 0.92),
      schwanz: schwanzHebung(f, liegend, 3 * st),
    };
    SENKUNG.set(f, s);
  }
  return s;
}

function fressen(f: Gliederfigur, t: number, m: Morphs): Stellung {
  const p = ruheStellung(f), st = f.geo.statur, u = t % 7;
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

function schlafen(f: Gliederfigur, t: number, m: Morphs): Stellung {
  const p = ruheStellung(f), st = f.geo.statur, u = t % 11;
  const e = weich((u - 0.4) / 2.2) * (1 - weich((u - 8.2) / 2));
  const tief = e > 0.98 ? 1 : 0;
  const a = (TAU * t) / (3.6 + 1.6 * e);
  p.dy = -absenkung(f) * e + st * 0.7 * Math.sin(a) * (1 - 0.6 * e);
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

const ABFOLGE: { bewegung: Exclude<Bewegung, 'abfolge' | 'still'>; dauer: number }[] = [
  { bewegung: 'ruhe', dauer: 5 }, { bewegung: 'gehen', dauer: 5.5 }, { bewegung: 'fressen', dauer: 7 }, { bewegung: 'fluegel', dauer: 3.6 },
  { bewegung: 'schlafen', dauer: 11 },
];
const BLENDE = 0.6;

const EINZELN = { ruhe, gehen, fluegel: fluegelschlag, fressen, schlafen };

/** Stellung der Figur in einer Bewegung zur Zeit t (Sekunden). */
export function stellung(f: Gliederfigur, bewegung: Bewegung, t: number, m: Morphs = ALLE_MORPHS): Stellung {
  if (bewegung === 'still') return ruheStellung(f);
  if (bewegung !== 'abfolge') return EINZELN[bewegung](f, t, m);
  const gesamt = ABFOLGE.reduce((s, x) => s + x.dauer, 0);
  let u = ((t % gesamt) + gesamt) % gesamt;
  for (let i = 0; i < ABFOLGE.length; i++) {
    const teil = ABFOLGE[i]!;
    if (u < teil.dauer) {
      const p = EINZELN[teil.bewegung](f, u, m);
      // am Ende in die nächste Bewegung überblenden: beide Bewegungen laufen, gemischt wird linear
      const rest = teil.dauer - u;
      if (rest < BLENDE) {
        const naechste = ABFOLGE[(i + 1) % ABFOLGE.length]!;
        return mische(p, EINZELN[naechste.bewegung](f, 0, m), weich(1 - rest / BLENDE));
      }
      return p;
    }
    u -= teil.dauer;
  }
  return ruheStellung(f);
}
