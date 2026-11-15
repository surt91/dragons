/**
 * Bewegungen der Gliederfigur: Ruhe, Gehen, Flügelschlag, Fressen, Gähnen, Feuerspucken, Hinlegen und Schlafen
 * (Standfigur) sowie Fliegen und Gleiten (Flugfigur) als Stellungen über der Zeit. Fressen, Gähnen und Feuerspucken öffnen
 * das Maul am Kiefergelenk (Winkel als Anteil des größten Winkels der Kopfform).
 *
 * Für Räume bleiben „liegen“ (wach) und „schlummern“ in der hingelegten Stellung von „schlafen“; dort atmet der Drache
 * nur noch.
 *
 * Jede Bewegung ist eine reine Funktion (Figur, Zeit) → Stellung. Übergänge entstehen durch Mischen zweier Stellungen
 * (`mische`). Lange Drachen (Lindwurm, Himmelsdrache) schlängeln zusätzlich: Eine Biegewelle läuft durch die Leibglieder.
 */
import { GLEIT_HEBUNG, beinVersatz, fluegelSchlag, fussBahn } from '../geometrie/haltung.ts';
import { type Figurhaltung, type Gliederfigur, istSchlange } from './gliederung.ts';
import { auf } from './matrix.ts';
import { type Stellung, kieferMaximum, loese, mische, ruheStellung } from './stellung.ts';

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

export type Bewegung =
  | 'ruhe' | 'stehen' | 'gehen' | 'fluegel' | 'fressen' | 'gaehnen' | 'feuerspucken' | 'schlafen' | 'liegen' | 'schlummern' | 'abfolge' | 'fliegen'
  | 'gleiten' | 'still';
/** Abstand zweier Gähner beim Stehen (Sekunden); jeder Drache hat in der App seinen eigenen Zeitversatz. */
export const GAEHN_ABSTAND = 40;
/** Dauer einer Schleife von Gähnen und Feuerspucken (Sekunden). */
export const GAEHNEN_DAUER = 6, FEUER_DAUER = 6;

/** Bewegungen mit Dauer einer Schleife (Sekunden) und der Figur, die sie brauchen (Stand- oder Flugfigur). */
export const BEWEGUNGEN: { id: Bewegung; name: string; dauer: number; haltung: Figurhaltung }[] = [
  { id: 'ruhe', name: 'Ruhe', dauer: 5.6, haltung: 'stehend' },
  { id: 'stehen', name: 'Stehen, gähnt gelegentlich', dauer: GAEHN_ABSTAND, haltung: 'stehend' },
  { id: 'gehen', name: 'Gehen', dauer: 2.2, haltung: 'stehend' },
  { id: 'fluegel', name: 'Flügelschlag am Boden', dauer: 2.4, haltung: 'stehend' },
  { id: 'fressen', name: 'Fressen', dauer: 7, haltung: 'stehend' },
  { id: 'gaehnen', name: 'Gähnen', dauer: GAEHNEN_DAUER, haltung: 'stehend' },
  { id: 'feuerspucken', name: 'Feuerspucken', dauer: FEUER_DAUER, haltung: 'stehend' },
  { id: 'schlafen', name: 'Hinlegen und schlafen', dauer: 11, haltung: 'stehend' },
  { id: 'liegen', name: 'Liegen (wach)', dauer: 5.2, haltung: 'stehend' },
  { id: 'schlummern', name: 'Liegen und schlafen', dauer: 5.2, haltung: 'stehend' },
  { id: 'abfolge', name: 'Abfolge mit Übergängen', dauer: 33, haltung: 'stehend' },
  { id: 'fliegen', name: 'Fliegen', dauer: 4.4, haltung: 'fliegend' },
  { id: 'gleiten', name: 'Gleiten', dauer: 4.4, haltung: 'fliegend' },
  { id: 'still', name: 'Standbild', dauer: 1, haltung: 'stehend' },
];
/** Figur, die eine Bewegung braucht. */
export const haltungVon = (b: Bewegung): Figurhaltung => BEWEGUNGEN.find((x) => x.id === b)?.haltung ?? 'stehend';

/** Der Himmelsdrache schwebt auch in Ruhe; er wogt im Ganzen. */
const schwebt = (f: Gliederfigur): boolean => f.aussehen.bauplan === 'himmel';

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
  if (!istSchlange(f.aussehen)) return;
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
  schlaengeln(f, p, t, 4.4, schwebt(f) ? grad(2.4) : 0, schwebt(f) ? grad(3) : grad(1.2));
  p.fluegelInnen = grad(1.6) * Math.sin(a + 0.8);
  p.fluegelHand = grad(2.6) * Math.sin(a + 0.2);
  p.augenZu = m.blinzeln ? blinzeln(t) : 0;
  return p;
}

/** Dauer eines Gangzyklus (Sekunden): jedes Bein setzt einmal auf. */
export const GANGDAUER = 1.1;
/** Anteil des Zyklus, in dem ein Fuß am Boden steht, und Ausschlag des Fußes nach vorn bzw. hinten (Anteil der Beinlänge). */
const STAND_ANTEIL = 0.56, SCHRITT = 0.24;

/**
 * Strecke (Welt-Einheiten), um die der Drache je Gangzyklus vorankommt, wenn seine Füße nicht rutschen: Ein Fuß
 * wandert im Stand um 2 · 0,24 Beinlängen nach hinten, in 0,56 des Zyklus (Mittel über alle Beine).
 */
export function gangWeite(f: Gliederfigur): number {
  if (f.beine.length === 0) return 0;
  const mittel = f.beine.reduce((summe, _, i) => summe + beinLaenge(f, i), 0) / f.beine.length;
  return (2 * SCHRITT * mittel) / STAND_ANTEIL;
}

function gehen(f: Gliederfigur, t: number, m: Morphs): Stellung {
  const p = ruheStellung(f), st = f.geo.statur, ph = t / GANGDAUER, ab = halsAb(f);
  p.atem = m.atmen ? 0.012 * Math.sin(TAU * ph) : 0;
  p.dy = st * 1.6 * Math.sin(2 * TAU * ph + 0.5);
  p.dreh = grad(0.9) * Math.sin(TAU * ph);
  p.vorn = p.vorn.map((_, j) => grad(j >= ab ? 1.4 : 0.5) * Math.sin(2 * TAU * ph + 0.6 + j * 0.4));
  p.kopf = grad(2.6) * Math.sin(2 * TAU * ph + 1.9);
  p.hinten = p.hinten.map((_, j) => grad(Math.min(8, 2.5 + 1.1 * j)) * Math.sin(TAU * ph - j * 0.8));
  p.spitze = spitzeNach(f, grad(8), TAU * ph - p.hinten.length * 0.8);
  schlaengeln(f, p, t, 2.2, schwebt(f) ? grad(3.2) : 0, schwebt(f) ? grad(4) : grad(1.5));
  p.fluegelInnen = grad(2) * Math.sin(2 * TAU * ph);
  p.fluegelHand = grad(2.5) * Math.sin(2 * TAU * ph + 0.9);
  p.fuss = f.beine.map((r, i) => {
    const bahn = fussBahn(ph + beinVersatz(f.aussehen, r.bein.vorne, r.bein.fern), STAND_ANTEIL);
    const l = beinLaenge(f, i);
    return { dx: bahn.vor * l * SCHRITT, dy: bahn.hub * l * 0.17, dreh: -grad(24) * bahn.hub };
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

interface Senkungen {
  fressen: number;
  /** Halswinkel im Schlaf (Kopf am Boden) und wach im Liegen (Kopf erhoben). */
  liegen: number;
  liegenWach: number;
  schwanz: number;
  /** Anteil (0 … 1) der angelegten Flügel, bei dem keine Flügelspitze unter den Boden reicht. */
  fluegel: number;
  /** Je Bein: Versatz des Fußziels im Liegen (Welt-Einheiten), so dass kein Knie unter den Boden klappt. */
  fuss: number[];
  /** Winkel (rad), um den sich der Schwanz im Schlaf einrollt; höchstens so weit, dass er nicht über den Rücken ragt. */
  rollen: number;
}
const SENKUNG = new WeakMap<Gliederfigur, Senkungen>();

/** Gesamtwinkel, um den sich der Schwanz im Schlaf höchstens einrollt (rad). */
const EINROLLEN = grad(250);

/** Flügel im Liegen angelegt: Innenteil und Hand zum Rücken bzw. am Leib entlang (rad, bei Anteil 1). */
const ANGELEGT = { innen: grad(32), hand: grad(75) };

/** Tiefster Punkt eines Flügels (Welt-y) in einer gelösten Stellung. */
function fluegelTief(f: Gliederfigur, l: ReturnType<typeof loese>): number {
  let tief = Infinity;
  for (const r of f.fluegel) {
    const fl = r.fluegel, innen = l.lage[r.innen]!, hand = r.hand >= 0 ? l.lage[r.hand]! : innen;
    for (const q of [fl.E, fl.W]) tief = Math.min(tief, auf(innen, q)[1]);
    for (const q of [...fl.F, ...fl.hautUmriss]) tief = Math.min(tief, auf(hand, q)[1]);
  }
  return tief;
}

function senkungen(f: Gliederfigur): Senkungen {
  let s = SENKUNG.get(f);
  if (!s) {
    const st = f.geo.statur, basis = ruheStellung(f);
    const liegend = ruheStellung(f);
    liegend.dy = -absenkung(f);
    const liegen = halsSenkung(f, liegend, f.geo.kopf.hoehe * 0.55, 0.92);
    // wach im Liegen: Kopf erhoben, etwa auf Schulterhöhe des liegenden Drachen
    const liegenWach = halsSenkung(f, liegend, Math.max(f.geo.kopf.hoehe * 1.4, f.bauchTief), 0.85) * 0.75;
    // Flügel anlegen, so weit keine Spitze den Boden durchstößt
    const mitFluegel = (k: number): Stellung => {
      const p = mische(liegend, liegend, 0);
      halsBeugen(f, p, liegen);
      p.fluegelInnen = ANGELEGT.innen * k;
      p.fluegelHand = ANGELEGT.hand * k;
      return p;
    };
    let fluegel = 1;
    if (f.fluegel.length > 0 && fluegelTief(f, loese(f, mitFluegel(1))) < 2 * st) {
      let lo = 0, hi = 1;
      for (let i = 0; i < 18; i++) {
        const m = (lo + hi) / 2;
        if (fluegelTief(f, loese(f, mitFluegel(m))) >= 2 * st) lo = m;
        else hi = m;
      }
      fluegel = lo;
    }
    // Füße: unter den Kandidaten den nächsten am Standardversatz, bei dem das Knie über dem Boden bleibt
    const fuss = f.beine.map((r, i) => {
      const b = r.bein, l0 = beinLaenge(f, i) * 0.3, standard = r.bein.vorne ? 1 : -0.35;
      const knie = (c: number): number => {
        const p = mitFluegel(fluegel);
        p.fuss = f.beine.map((x, j) => ({ dx: j === i ? c * l0 : (x.bein.vorne ? 1 : -0.35) * beinLaenge(f, j) * 0.3, dy: 0, dreh: 0 }));
        return auf(loese(f, p).lage[r.unten]!, b.knie)[1];
      };
      const grenze = Math.max(0.5, b.dicke * 0.6);
      const kandidaten = [standard, 0.6, 0.2, -0.2, -0.6, -1, 1.3, -1.4].sort((x, y) => Math.abs(x - standard) - Math.abs(y - standard));
      let beste = standard, besteKnie = -Infinity;
      for (const c of kandidaten) {
        const k = knie(c);
        if (k >= grenze) return c * l0;
        if (k > besteKnie) {
          besteKnie = k;
          beste = c;
        }
      }
      return beste * l0;
    });
    const schwanz = schwanzHebung(f, liegend, 3 * st);
    // Einrollen: der Schwanz reicht höchstens bis knapp über den Rücken des liegenden Drachen
    const K = f.geo.koerper, rumpf = f.teile[f.leib[f.wurzel]!]!.gelenk;
    const ruecken = auf(loese(f, liegend).lage[f.leib[f.wurzel]!]!, rumpf)[1] + Math.max(0, rumpf[1] - f.bauchTief);
    const nH = f.wurzel, summe = (nH * (nH + 1)) / 2;
    const schwanzOben = (w: number): number => {
      const p = ruheStellung(f);
      p.dy = -absenkung(f);
      p.hinten = p.hinten.map((_, j) => -schwanz - (w * (j + 1)) / summe);
      const l = loese(f, p);
      let oben = auf(l.lage[f.leib[0]!]!, K.mitte[0]!)[1];
      for (let k = 0; k < f.wurzel; k++) oben = Math.max(oben, auf(l.lage[f.leib[k]!]!, f.teile[f.leib[k]!]!.gelenk)[1]);
      return oben;
    };
    // die Höhe des Schwanzes wächst beim Einrollen nicht stetig (erst hebt er sich, dann legt er sich zum Ring):
    // vom vollen Winkel abwärts den ersten nehmen, bei dem er höchstens etwas über den Rücken ragt
    let rollen = 0;
    // der Wyvern (aufrecht, langer Schwanz) lässt den Schwanz liegen: eingerollt stünde er über dem Leib
    if (!istSchlange(f.aussehen) && f.aussehen.bauplan !== 'wyvern' && nH > 0) {
      for (let w = EINROLLEN; w > 0; w -= grad(10)) {
        if (schwanzOben(w) <= 1.3 * ruecken + 2 * st) {
          rollen = w;
          break;
        }
      }
    }
    // beim Fressen geht das Maul weit auf: Auch der offene Unterkiefer bleibt über dem Boden
    const offen = mische(basis, basis, 0);
    offen.kiefer = FRESSEN_MAUL * kieferMaximum(f);
    offen.dy = -st * 2;
    offen.dreh = FRESSEN_DREH;
    s = { fressen: halsSenkung(f, offen, 5 * st, 0.4), liegen, liegenWach, schwanz, fluegel, fuss, rollen };
    SENKUNG.set(f, s);
  }
  return s;
}

/** Öffnung des Mauls beim Fressen (Anteil des größten Winkels): weit vor dem ersten Bissen, beim Kauen halb. */
const FRESSEN_MAUL = 0.72, KAUEN_MAUL = 0.52;
/** Beim Fressen neigt sich der Rumpf nach vorn (rad). */
const FRESSEN_DREH = -grad(2.5);

function fressen(f: Gliederfigur, t: number, m: Morphs): Stellung {
  const p = ruheStellung(f), st = f.geo.statur, u = t % 7;
  const e = weich(u / 1.3) * (1 - weich((u - 5) / 1.3));
  const w = senkungen(f).fressen * e;
  halsBeugen(f, p, w);
  const kauen = e > 0.95 ? grad(3.2) * Math.sin(TAU * u * 2.4) : 0;
  p.kopf = w * 0.4 + kauen;
  // Maul: vor dem ersten Bissen weit auf, dann im Takt des Kauens
  const vorBiss = weich((u - 0.6) / 0.7) * (1 - weich((u - 1.6) / 0.4));
  const kau = e > 0.95 ? 0.5 - 0.5 * Math.cos(TAU * u * 2.4) : 0;
  p.kiefer = kieferMaximum(f) * Math.max(FRESSEN_MAUL * vorBiss, KAUEN_MAUL * kau);
  p.dreh = FRESSEN_DREH * e;
  p.dy = -st * 1.5 * e + st * 0.5 * Math.sin((TAU * t) / 3.6);
  p.atem = m.atmen ? 0.02 * Math.sin((TAU * t) / 3.6) : 0;
  p.hinten = p.hinten.map((_, j) => grad(Math.min(7, 2 + 0.9 * j)) * Math.sin((TAU * t) / 2.6 - j * 0.75));
  p.spitze = spitzeNach(f, grad(7), (TAU * t) / 2.6 - p.hinten.length * 0.75);
  p.fluegelInnen = grad(2) * e;
  p.fluegelHand = grad(8) * e;
  p.augenZu = m.blinzeln && e < 0.5 ? blinzeln(t) : 0;
  return p;
}

/**
 * Gähnen (gelegentliche Ruhebewegung): Kopf heben, Maul langsam ganz auf, Augen zu, wieder zu. Dazwischen Ruhe.
 */
function gaehnen(f: Gliederfigur, t: number, m: Morphs): Stellung {
  return gaehnenDazu(f, ruhe(f, t, m), t % GAEHNEN_DAUER, m);
}

/** Stehen im Raum: Ruhe, alle `GAEHN_ABSTAND` Sekunden einmal Gähnen. */
function stehen(f: Gliederfigur, t: number, m: Morphs): Stellung {
  const u = ((t % GAEHN_ABSTAND) + GAEHN_ABSTAND) % GAEHN_ABSTAND;
  return gaehnenDazu(f, ruhe(f, t, m), u, m);
}

/** Gähnen über eine Stellung legen; `u` Sekunden seit Beginn des Gähnens (außerhalb von 0,5 … 4,5 s ohne Wirkung). */
function gaehnenDazu(f: Gliederfigur, p: Stellung, u: number, m: Morphs): Stellung {
  const auf = weich((u - 0.5) / 1.5) * (1 - weich((u - 3.2) / 1.1));
  p.kopf += grad(9) * auf;
  const ab = halsAb(f);
  p.vorn = p.vorn.map((x, j) => x + (j >= ab ? grad(1.5) * auf : 0));
  p.atem += m.atmen ? 0.03 * auf : 0;
  p.kiefer = kieferMaximum(f) * auf;
  if (auf > 0.55) p.augenZu = 1;
  return p;
}

/** Bildtakt des Flackerns der Flamme (je Sekunde). */
const FLACKERN = 12;

/**
 * Feuerspucken: Kopf zurück und einatmen (die Brust hebt sich), dann vor, Maul ganz auf und eine Flamme. Für die
 * Disziplin Zielschießen; Stärke und Flackern der Flamme stehen in der Stellung (`feuer`, `flackern`).
 */
function feuerspucken(f: Gliederfigur, t: number, m: Morphs): Stellung {
  const p = ruhe(f, t, m), u = t % FEUER_DAUER;
  const einatmen = weich(u / 1.2) * (1 - weich((u - 1.4) / 0.3));
  const spucken = weich((u - 1.4) / 0.25) * (1 - weich((u - 4.2) / 0.5));
  const ab = halsAb(f);
  // einatmen: Kopf zurück und hoch; spucken: Hals vor, Schnauze nach vorn gerichtet (die Kopfform ist leicht gesenkt gemalt)
  p.kopf += grad(12) * einatmen + grad(8) * spucken;
  p.vorn = p.vorn.map((x, j) => x + (j >= ab ? grad(2) * einatmen - grad(1.2) * spucken : 0));
  p.dreh += grad(1.5) * einatmen - grad(1) * spucken;
  p.atem += m.atmen ? 0.06 * einatmen : 0;
  p.kiefer = kieferMaximum(f) * Math.max(0.2 * einatmen, spucken);
  p.feuer = spucken;
  p.flackern = Math.floor(t * FLACKERN);
  if (spucken > 0.3) p.augenZu = 0;
  return p;
}

function schlafen(f: Gliederfigur, t: number, m: Morphs): Stellung {
  const u = t % 11;
  return liegeStellung(f, t, m, weich((u - 0.4) / 2.2) * (1 - weich((u - 8.2) / 2)));
}

/**
 * Hingelegt (Anteil `e` von 0 = steht bis 1 = liegt). Ab e > 0,85 sind die Augen zu; `wach` hält sie offen (der Drache
 * liegt wach und blinzelt).
 */
function liegeStellung(f: Gliederfigur, t: number, m: Morphs, e: number, wach = false): Stellung {
  const p = ruheStellung(f), st = f.geo.statur, s = senkungen(f);
  const tief = e > 0.98 ? 1 : 0;
  const a = (TAU * t) / (3.6 + 1.6 * e);
  p.dy = -absenkung(f) * e + st * 0.7 * Math.sin(a) * (1 - 0.6 * e);
  p.atem = m.atmen ? (0.024 + 0.022 * e) * Math.sin(a) : 0;
  // im Schlaf liegt der Kopf am Boden; wach bleibt er erhoben und wiegt sich leicht
  const w = (wach ? s.liegenWach : s.liegen) * e;
  halsBeugen(f, p, w);
  p.kopf = wach ? w * 0.85 + grad(2) * Math.sin((TAU * t) / 5.6 + 2.2) * tief : w * 0.92 + grad(1.2) * Math.sin(a) * tief;
  const hebung = s.schwanz * e;
  // im Schlaf rollt sich der Drache ein: der Schwanz biegt sich nach oben zum Rücken (zum Ende hin stärker); lange
  // Drachen liegen ohnehin in Bögen
  const n = p.hinten.length, summe = (n * (n + 1)) / 2;
  const rollen = wach ? 0 : s.rollen * e;
  p.hinten = p.hinten.map((_, j) => -hebung - (rollen * (j + 1)) / summe + grad(Math.min(6, 1.6 + 0.7 * j)) * Math.sin((TAU * t) / 3.3 - j * 0.75) * (1 - 0.8 * e));
  p.spitze = spitzeNach(f, grad(6) * (1 - 0.8 * e), (TAU * t) / 3.3 - p.hinten.length * 0.75);
  // Flügel am Leib angelegt (so weit, dass keine Spitze in den Boden reicht)
  p.fluegelInnen = ANGELEGT.innen * s.fluegel * e;
  p.fluegelHand = ANGELEGT.hand * s.fluegel * e;
  p.fuss = f.beine.map((_, i) => ({ dx: (s.fuss[i] ?? 0) * e, dy: 0, dreh: 0 }));
  p.augenZu = e > 0.85 && !wach ? 1 : m.blinzeln ? blinzeln(t) : 0;
  return p;
}

/** Dauer eines Flügelschlags in Sekunden. */
export const SCHLAGDAUER = 0.88;
/** Dauer einer Schlängelwelle im Flug (Drachen ohne Flügel), Sekunden. */
export const WELLENDAUER = 2.2;
/** Dauer eines Zyklus von „fliegen“: ein Flügelschlag bzw. ohne Flügel eine Welle. */
export const flugZyklus = (f: Gliederfigur): number => (f.schlagRuhe !== null ? SCHLAGDAUER : WELLENDAUER);

/**
 * Fliegen (Flugfigur): Die Flügel schlagen wie in der Flugpose des Renderers – kräftiger Abschlag, im Aufschlag
 * angewinkelt. Der Rumpf wippt mit, Hals und Schwanz schwingen nach. Drachen ohne Flügel schlängeln durch die Luft.
 */
function fliegen(f: Gliederfigur, t: number, m: Morphs, gleitend = false): Stellung {
  const p = ruheStellung(f), st = f.geo.statur, ab = halsAb(f);
  const ph = t / SCHLAGDAUER, a = (TAU * t) / 4.4;
  const spannweite = f.fluegel[0]?.fluegel.spannweite ?? 0;
  const hatFluegel = f.schlagRuhe !== null;
  let wippen = 0, schwung = 1;
  if (hatFluegel && gleitend) {
    p.schlag = GLEIT_HEBUNG + f.aussehen.fluegelHebung * 0.3 + 5 * Math.sin(a);
    p.fluegelHand = grad(3) * Math.sin(a + 0.6);
    p.dy = st * 2.5 * Math.sin(a - 0.8);
    p.dreh = grad(1.5) * Math.sin(a);
    schwung = 0.25;
  } else if (hatFluegel) {
    const s = fluegelSchlag(ph, f.aussehen.fluegelHebung);
    const beug = 1 - s.streckung;
    wippen = s.wippen;
    p.schlag = s.hebung;
    p.fluegelInnen = grad(16) * beug;
    p.fluegelHand = grad(30) * beug;
    p.stauch = m.stauchen ? 0.12 * beug : 0;
    p.dy = wippen * spannweite * 0.035;
    p.dreh = grad(1.2) * wippen;
  } else {
    p.dy = st * 3 * Math.sin(a * 2);
    schlaengeln(f, p, t, WELLENDAUER, grad(4), grad(5));
  }
  const n = Math.max(1, f.halsTeile);
  p.vorn = p.vorn.map((w, j) => w + (j >= ab ? -grad(4) * wippen / n : 0) + grad(0.4) * Math.sin(a + j * 0.5));
  p.kopf = grad(2.5) * wippen + grad(1.2) * Math.sin(a + 1.4);
  // Schwanz: schwingt im Schlag mit, zum Ende hin stärker (Ausschlag gegenüber der Schnittlage bei Phase 0)
  const aus = (u: number, phase: number): number => grad(7) * (0.3 + u) * Math.sin(TAU * (phase - 0.3 - 0.6 * u));
  const weg = (u: number): number => (aus(u, hatFluegel ? ph : t / WELLENDAUER) - aus(u, 0)) * schwung;
  if (hatFluegel || !istSchlange(f.aussehen)) {
    const teile = p.hinten.length;
    p.hinten = p.hinten.map((w, j) => w + weg((j + 1) / teile) - weg(j / teile));
  }
  p.spitze = spitzeNach(f, grad(6) * schwung, TAU * ph - 2.4);
  p.fuss = f.beine.map(() => ({ dx: 0, dy: 0, dreh: grad(5) * wippen }));
  p.atem = m.atmen ? 0.014 * Math.sin(TAU * ph) : 0;
  p.augenZu = m.blinzeln ? blinzeln(t) : 0;
  return p;
}

const ABFOLGE: { bewegung: Exclude<Bewegung, 'abfolge' | 'still' | 'fliegen' | 'gleiten' | 'gaehnen' | 'feuerspucken' | 'stehen'>; dauer: number }[] = [
  { bewegung: 'ruhe', dauer: 5 }, { bewegung: 'gehen', dauer: 5.5 }, { bewegung: 'fressen', dauer: 7 }, { bewegung: 'fluegel', dauer: 3.6 },
  { bewegung: 'schlafen', dauer: 11 },
];
const BLENDE = 0.6;

/** Liegen bleiben (Räume): die Stellung von „schlafen“ auf dem Höhepunkt, nur Atmen und leichte Bewegung laufen weiter. */
const liegen = (f: Gliederfigur, t: number, m: Morphs): Stellung => liegeStellung(f, t, m, 1, true);
const schlummern = (f: Gliederfigur, t: number, m: Morphs): Stellung => liegeStellung(f, t, m, 1);

const EINZELN = {
  ruhe, stehen, gehen, fluegel: fluegelschlag, fressen, gaehnen, feuerspucken, schlafen, liegen, schlummern, fliegen,
  gleiten: (f: Gliederfigur, t: number, m: Morphs): Stellung => fliegen(f, t, m, true),
};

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
