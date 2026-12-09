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
import { haltungsprofil } from '../geometrie/profil.ts';
import type { Bein } from '../geometrie/typen.ts';
import {
  ALLE_MORPHS, type Morphs, TAU, beinLaenge, blinzeln, fussLiegend, grad, halsAb, halsBeugen, halsLegen, halsSenkung, schlaengeln, schnauzeAufHoehe, schwebt,
  spitzeNach, weich,
} from './bewegung-hilfen.ts';
import { type Figurhaltung, type Gliederfigur, istSchlange } from './gliederung.ts';
import { KAMPF_BEWEGUNG, kampfStellung } from './kampf.ts';
import { KAMPF_BEWEGUNGEN, type KampfBewegung } from './kampf-namen.ts';
import { auf } from './matrix.ts';
import { type Stellung, kieferMaximum, loese, mische, ruheStellung } from './stellung.ts';

export { ALLE_MORPHS, type Morphs } from './bewegung-hilfen.ts';

export type Bewegung =
  | 'ruhe' | 'stehen' | 'gehen' | 'fluegel' | 'fressen' | 'gaehnen' | 'feuerspucken' | 'schlafen' | 'liegen' | 'schlummern' | 'abfolge' | 'fliegen'
  | 'gleiten' | 'still' | KampfBewegung;
/** Abstand zweier Gähner beim Stehen (Sekunden); jeder Drache hat in der App seinen eigenen Zeitversatz. */
export const GAEHN_ABSTAND = 40;
/** Dauer einer Schleife von Gähnen und Feuerspucken (Sekunden). */
export const GAEHNEN_DAUER = 6, FEUER_DAUER = 6;

/** Dauer einer Gleitwelle (Flügel gehalten, Rumpf, Schwanz und Spitze wiegen langsam), Sekunden. */
export const GLEITDAUER = 4.4;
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
  { id: 'gleiten', name: 'Gleiten', dauer: GLEITDAUER, haltung: 'fliegend' },
  { id: 'still', name: 'Standbild', dauer: 1, haltung: 'stehend' },
  // Kampf (kampf.ts): Ansagen werden gehalten, Ausführungen kehren in die Grundstellung zurück
  ...KAMPF_BEWEGUNGEN.map((id) => ({ id, name: `Kampf: ${KAMPF_BEWEGUNG[id].name}`, dauer: KAMPF_BEWEGUNG[id].schleife, haltung: 'stehend' as const })),
];
const istKampf = (b: Bewegung): b is KampfBewegung => (KAMPF_BEWEGUNGEN as readonly string[]).includes(b);
/** Figur, die eine Bewegung braucht. */
export const haltungVon = (b: Bewegung): Figurhaltung => BEWEGUNGEN.find((x) => x.id === b)?.haltung ?? 'stehend';

/** Winkel je Schwanzteil, um den sich der Schwanz hebt, damit sein Ende über der Höhe `ziel` bleibt. */
function schwanzHebung(f: Gliederfigur, basis: Stellung, ziel: number): number {
  const ende = f.geo.koerper.mitte[0]!;
  const tief = f.geo.spitze ? f.geo.spitze.w * 1.2 : 0;
  const hoehe = (w: number): number => {
    const p = mische(basis, basis, 0);
    p.hinten = basis.hinten.map((x) => x - w);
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

function ruhe(f: Gliederfigur, t: number, m: Morphs): Stellung {
  const p = ruheStellung(f), st = f.geo.statur, a = (TAU * t) / 3.6, ab = halsAb(f);
  p.atem = m.atmen ? 0.024 * Math.sin(a) : 0;
  // ohne Wellen bleibt die Ruhestellung (bis auf Atmen und Blinzeln)
  const w = m.wellen ? 1 : 0;
  p.dy = w * st * 0.7 * Math.sin(a);
  p.vorn = p.vorn.map((_, j) => w * grad(j >= ab ? 1.5 : 0.35) * Math.sin((TAU * t) / 5.6 + j * 0.55));
  p.kopf = w * (grad(2.4) * Math.sin((TAU * t) / 5.6 + 2.2) + grad(1.1) * Math.sin((TAU * t) / 2.3));
  p.hinten = p.hinten.map((_, j) => w * grad(Math.min(7, 2 + 0.9 * j)) * Math.sin((TAU * t) / 3.1 - j * 0.75));
  p.spitze = spitzeNach(f, w * grad(7), (TAU * t) / 3.1 - p.hinten.length * 0.75);
  // der schwebende Himmelsdrache wogt im Ganzen, der Lindwurm nur hinter dem aufgestützten Vorderkörper
  schlaengeln(f, p, t, 4.4, w * (schwebt(f) ? grad(2.4) : 0), w * (schwebt(f) ? grad(3) : grad(1.2)));
  p.fluegelInnen = w * grad(1.6) * Math.sin(a + 0.8);
  p.fluegelHand = w * grad(2.6) * Math.sin(a + 0.2);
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

/** Rumpfneigung im Liegen (rad, bei Anteil 1) nach `Haltungsprofil.liegeNeigung`. */
const neigung = (f: Gliederfigur): number => grad(haltungsprofil(f.aussehen.bauplan).liegeNeigung);

/** Anteile (Summe 1), mit denen sich die `n` Schwanzglieder (vom Rumpf zur Spitze) einrollen: zum Ende hin stärker. */
const rollAnteile = (n: number): number[] => Array.from({ length: n }, (_, j) => (2 * (j + 1)) / (n * (n + 1)));

/**
 * Schwanzglieder im Liegen (Anteil `e`): Der Schwanzansatz dreht die Neigung des Rumpfes zurück, damit sich der Schwanz
 * nicht mit dem Becken hebt.
 */
const schwanzAusgleich = (f: Gliederfigur, n: number, e: number): number[] => Array.from({ length: n }, (_, j) => (j === 0 ? -neigung(f) * e : 0));

/** Stellung eines liegenden Drachen, die `senkungen` als Grundlage nimmt: gesenkt und nach `liegeNeigung` geneigt. */
function hingelegt(f: Gliederfigur): Stellung {
  const p = ruheStellung(f);
  p.dy = -absenkung(f);
  p.dreh = neigung(f);
  p.hinten = schwanzAusgleich(f, p.hinten.length, 1);
  return p;
}

/** Fußgelenk und Fuß im Liegen (Anteil `e`); wer schwebt, lässt die Füße baumeln. */
const fussAmBoden = (f: Gliederfigur, b: Bein, e: number): { dy: number; dreh: number } =>
  (f.geo.boden.amBoden ? fussLiegend(b, f.geo.statur, e) : { dy: 0, dreh: 0 });

/** Hals zum Liegen gesenkt (`halsLegen` mit dem Rückdrehen des Kopfes im Schlaf bzw. wach). */
const KOPF_SCHLAF = 0.92, KOPF_WACH = 0.85;

/** Flügel im Liegen angelegt (rad, bei Anteil 1): Innenteil nach `Haltungsprofil.liegeFluegel`, Hand am Leib entlang. */
const angelegt = (f: Gliederfigur): { innen: number; hand: number } => ({ innen: grad(haltungsprofil(f.aussehen.bauplan).liegeFluegel), hand: grad(75) });

/**
 * Tiefster Punkt eines Flügels (Welt-y) in einer gelösten Stellung: Arm (R, E, W) am Innenteil, Finger und Hautrand
 * an der Hand. Der hintere Ansatz B bleibt am Rücken (`fluegelhaut.ts`) und zählt nicht.
 */
function fluegelTief(f: Gliederfigur, l: ReturnType<typeof loese>): number {
  let tief = Infinity;
  for (const r of f.fluegel) {
    const fl = r.fluegel, innen = l.lage[r.innen]!, hand = r.hand >= 0 ? l.lage[r.hand]! : innen;
    for (const q of [fl.R, fl.E, fl.W]) tief = Math.min(tief, auf(innen, q)[1]);
    for (const q of [...fl.F, ...fl.hautUmriss.slice(3, -1)]) tief = Math.min(tief, auf(hand, q)[1]);
  }
  return tief;
}

/**
 * Aufbiegen des Halses im Liegen (`Haltungsprofil.liegeHals`): Der Kopf dreht dadurch weniger gegen das letzte
 * Halsglied, die Haut am Kopfgelenk muss weniger mitschwenken. Das Skelett hat keine Haut, und seine kurzen Laschen
 * (Wirbelkette) vertragen die stärkeren Knicke am Halsgrund nicht: Es beugt den Hals gleichmäßig.
 */
const liegeAufbiegen = (f: Gliederfigur): number => (f.skelett ? 0 : haltungsprofil(f.aussehen.bauplan).liegeHals);

function senkungen(f: Gliederfigur): Senkungen {
  let s = SENKUNG.get(f);
  if (!s) {
    const st = f.geo.statur, basis = ruheStellung(f);
    const liegend = hingelegt(f);
    const aufbiegen = liegeAufbiegen(f);
    const gelegt = (gegen: number) => (w: number): Stellung => {
      const p = mische(liegend, liegend, 0);
      halsLegen(f, p, w, gegen, aufbiegen);
      return p;
    };
    const liegen = schnauzeAufHoehe(f, f.geo.kopf.hoehe * 0.55, gelegt(KOPF_SCHLAF));
    // wach im Liegen: Kopf erhoben, etwa auf Schulterhöhe des liegenden Drachen
    const liegenWach = schnauzeAufHoehe(f, Math.max(f.geo.kopf.hoehe * 1.4, f.bauchTief), gelegt(KOPF_WACH)) * 0.75;
    // Flügel anlegen, so weit keine Spitze den Boden durchstößt
    const mitFluegel = (k: number): Stellung => {
      const p = gelegt(KOPF_SCHLAF)(liegen);
      p.fluegelInnen = angelegt(f).innen * k;
      p.fluegelHand = angelegt(f).hand * k;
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
        p.fuss = f.beine.map((x, j) => ({ dx: j === i ? c * l0 : (x.bein.vorne ? 1 : -0.35) * beinLaenge(f, j) * 0.3, ...fussAmBoden(f, x.bein, 1) }));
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
    const nH = f.wurzel, anteile = rollAnteile(nH), einrollen = grad(haltungsprofil(f.aussehen.bauplan).liegeEinrollen);
    const schwanzOben = (w: number): number => {
      const p = hingelegt(f);
      p.hinten = p.hinten.map((x, j) => x - schwanz - w * anteile[j]!);
      const l = loese(f, p);
      let oben = auf(l.lage[f.leib[0]!]!, K.mitte[0]!)[1];
      for (let k = 0; k < f.wurzel; k++) oben = Math.max(oben, auf(l.lage[f.leib[k]!]!, f.teile[f.leib[k]!]!.gelenk)[1]);
      return oben;
    };
    // die Höhe des Schwanzes wächst beim Einrollen nicht stetig (erst hebt er sich, dann legt er sich zum Ring):
    // vom vollen Winkel abwärts den ersten nehmen, bei dem er höchstens etwas über den Rücken ragt
    let rollen = 0;
    if (nH > 0 && einrollen > 0) {
      for (let w = einrollen; w > 0; w -= grad(10)) {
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
  // ohne Wellen liegt der Drache still in der Stellung der Pose (bis auf Atmen und Blinzeln)
  const w = m.wellen ? 1 : 0;
  p.dy = -absenkung(f) * e + w * st * 0.7 * Math.sin(a) * (1 - 0.6 * e);
  p.dreh = neigung(f) * e;
  p.atem = m.atmen ? (0.024 + 0.022 * e) * Math.sin(a) : 0;
  // im Schlaf liegt der Kopf am Boden; wach bleibt er erhoben und wiegt sich leicht
  const beuge = (wach ? s.liegenWach : s.liegen) * e;
  halsLegen(f, p, beuge, wach ? KOPF_WACH : KOPF_SCHLAF, liegeAufbiegen(f));
  p.kopf += wach ? w * grad(2) * Math.sin((TAU * t) / 5.6 + 2.2) * tief : w * grad(1.2) * Math.sin(a) * tief;
  const hebung = s.schwanz * e;
  // im Schlaf rollt sich der Drache ein: der Schwanz biegt sich nach oben zum Rücken (zum Ende hin stärker); lange
  // Drachen liegen ohnehin in Bögen
  const anteile = rollAnteile(p.hinten.length);
  const rollen = wach ? 0 : s.rollen * e;
  const ausgleich = schwanzAusgleich(f, p.hinten.length, e);
  p.hinten = p.hinten.map((_, j) => ausgleich[j]! - hebung - rollen * anteile[j]! + w * grad(Math.min(6, 1.6 + 0.7 * j)) * Math.sin((TAU * t) / 3.3 - j * 0.75) * (1 - 0.8 * e));
  p.spitze = spitzeNach(f, w * grad(6) * (1 - 0.8 * e), (TAU * t) / 3.3 - p.hinten.length * 0.75);
  // Flügel am Leib angelegt (so weit, dass keine Spitze in den Boden reicht)
  const an = angelegt(f);
  p.fluegelInnen = an.innen * s.fluegel * e;
  p.fluegelHand = an.hand * s.fluegel * e;
  p.fuss = f.beine.map((r, i) => ({ dx: (s.fuss[i] ?? 0) * e, ...fussAmBoden(f, r.bein, e) }));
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
  const hatFluegel = f.schlagRuhe !== null;
  // Im Gleiten gibt es keinen Schlag: Schwanz, Spitze und Atem folgen der langsamen Gleitwelle statt dem Schlagtakt.
  const ph = t / (hatFluegel && gleitend ? GLEITDAUER : SCHLAGDAUER), a = (TAU * t) / GLEITDAUER;
  const spannweite = f.geo.fluegel?.nah.spannweite ?? 0;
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

const ABFOLGE: { bewegung: Exclude<Bewegung, 'abfolge' | 'still' | 'fliegen' | 'gleiten' | 'gaehnen' | 'feuerspucken' | 'stehen' | KampfBewegung>; dauer: number }[] = [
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
  if (istKampf(bewegung)) return kampfStellung(f, bewegung, t, { morphe: m });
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
