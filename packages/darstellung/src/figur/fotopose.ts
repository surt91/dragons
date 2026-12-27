/**
 * Fotomodus (ADR 0063): eine vorhandene Pose als Ausgang und wenige Regler darauf.
 *
 * Eine Fotopose ist eine gewöhnliche `Stellung`; `loese` und das Zeichnen bleiben unverändert. Jeder Regler geht von −1
 * bis 1 (0 = wie die Ausgangspose), wie weit das den Drachen biegt, steht je Bauplan in `GRENZEN`. Kein Regler drückt
 * ein Teil in den Boden oder schiebt den Flügel vor das Gesicht: Er wirkt nur so weit, wie das geht
 * (`soWeitErlaubt`).
 */
import { type Bauplan, FOTO_REGLER, type FotoPose, type FotoRegler } from '@drachen/kern';
import type { Punkt } from '../geometrie/vektor.ts';
import { type Bewegung, haltungVon, stellung } from './bewegung.ts';
import { grad, halsAb, klemme } from './bewegung-hilfen.ts';
import { type Figurhaltung, type Gliederfigur, schlagAnteil } from './gliederung.ts';
import { gemischt } from './haut.ts';
import { auf } from './matrix.ts';
import { STANDBILD_MORPHS } from './raum.ts';
import { type Loesung, type Stellung, kieferMaximum, loese, mische } from './stellung.ts';

/** Stellung je Regler, −1 … 1; fehlend = 0. */
export type FotoReglerwerte = Readonly<Partial<Record<FotoRegler, number>>>;

/** Name und Bedeutung der beiden Enden. `braucht`: Körperteil, ohne das der Regler nichts bewirkt. */
export const FOTO_REGLER_TEXT = {
  rumpf: { name: 'Rumpf', minus: 'geneigt', plus: 'aufgerichtet', braucht: null },
  hals: { name: 'Hals', minus: 'gesenkt', plus: 'gereckt', braucht: null },
  kopf: { name: 'Kopf', minus: 'Kinn zur Brust', plus: 'Blick nach oben', braucht: null },
  maul: { name: 'Maul', minus: 'zu', plus: 'weit offen', braucht: 'kiefer' },
  schweif: { name: 'Schweif', minus: 'gesenkt', plus: 'gehoben', braucht: null },
  schweifende: { name: 'Schweifende', minus: 'nach unten', plus: 'eingerollt', braucht: null },
  fluegel: { name: 'Flügel', minus: 'gesenkt', plus: 'gehoben', braucht: 'fluegel' },
  faecher: { name: 'Flügelspitzen', minus: 'geschlossen', plus: 'gespreizt', braucht: 'fluegel' },
} as const satisfies Record<FotoRegler, { name: string; minus: string; plus: string; braucht: 'fluegel' | 'kiefer' | null }>;

/** Regler, die an dieser Figur etwas bewirken (der Lindwurm hat keine Flügel). */
export function fotoReglerFuer(f: Gliederfigur): FotoRegler[] {
  const da = { fluegel: f.fluegel.length > 0, kiefer: f.kiefer !== null };
  return FOTO_REGLER.filter((r) => {
    const teil = FOTO_REGLER_TEXT[r].braucht;
    return teil === null || da[teil];
  });
}

export interface FotoAusgang {
  name: string;
  bewegung: Bewegung;
  /** Augenblick der Bewegung (Sekunden), der gut aussieht. */
  t: number;
}

/** Ausgangsposen: Augenblicke vorhandener Bewegungen. */
export const FOTO_AUSGAENGE = {
  stehen: { name: 'Stehen', bewegung: 'stehen', t: 0 },
  gehen: { name: 'Schreiten', bewegung: 'gehen', t: 0.35 },
  wachsam: { name: 'Wachsam', bewegung: 'kampfstand', t: 1 },
  ducken: { name: 'Geduckt', bewegung: 'ducken', t: 1.2 },
  jubel: { name: 'Triumph', bewegung: 'jubel', t: 1.2 },
  feuer: { name: 'Feuer speien', bewegung: 'feuerspucken', t: 3 },
  fressen: { name: 'Kopf am Boden', bewegung: 'fressen', t: 3.125 },
  liegen: { name: 'Liegen', bewegung: 'liegen', t: 0 },
  schlafen: { name: 'Schlafen', bewegung: 'schlummern', t: 0 },
  fliegen: { name: 'Fliegen', bewegung: 'fliegen', t: 0 },
  fluegelschlag: { name: 'Flügelschlag', bewegung: 'fliegen', t: 1.2 },
} as const satisfies Readonly<Record<FotoPose, FotoAusgang>>;

/** Figur (Stand oder Flug), aus der eine Ausgangspose geschnitten wird. */
export const fotoHaltung = (id: FotoPose): Figurhaltung => haltungVon(FOTO_AUSGAENGE[id].bewegung);

/** Ausschlag bei −1 und bei 1 (Grad, beide positiv). */
type Spanne = readonly [minus: number, plus: number];

interface Fotogrenzen {
  rumpf: Spanne;
  /** Hals im Ganzen, über seine Glieder verteilt. */
  hals: Spanne;
  kopf: Spanne;
  /** Schweif im Ganzen; `schweifende` biegt nur sein hinteres Ende, zur Spitze hin stärker. */
  schweif: Spanne;
  schweifende: Spanne;
  /** Standfigur: Drehung des Flügels. In der Luft kippt er stattdessen im Schlag (`SCHLAG`). */
  fluegel: Spanne;
  faecher: Spanne;
}

const GRENZEN = {
  vierbeiner: { rumpf: [8, 12], hals: [60, 40], kopf: [35, 35], schweif: [50, 80], schweifende: [90, 170], fluegel: [25, 40], faecher: [45, 25] },
  wyvern: { rumpf: [12, 12], hals: [60, 35], kopf: [35, 35], schweif: [50, 80], schweifende: [90, 170], fluegel: [25, 35], faecher: [45, 25] },
  wurm: { rumpf: [4, 4], hals: [50, 35], kopf: [25, 30], schweif: [0, 45], schweifende: [40, 110], fluegel: [0, 0], faecher: [0, 0] },
  himmel: { rumpf: [10, 10], hals: [60, 40], kopf: [35, 35], schweif: [50, 50], schweifende: [90, 120], fluegel: [25, 35], faecher: [45, 25] },
} as const satisfies Record<Bauplan, Fotogrenzen>;

/** Hebung der Flügel in der Luft (Grad), die ein voller Ausschlag dazugibt, und der erlaubte Bereich. */
const SCHLAG = { ausschlag: 60, tief: -50, hoch: 72 } as const;
/** So viel dreht der Kopf gegen den Hals zurück: Er hält seine Richtung zum Teil, statt starr am Hals zu hängen. */
const KOPF_GEGEN = 0.45;
/** Größte Winkel eines Leibglieds und des Kopfes (rad); weiter nur, wenn die Ausgangspose schon weiter geht. */
const GLIED_MAX = grad(48), KOPF_MAX = grad(55);
/** Richtung von Halsende und Kopf gegenüber der Ruhelage (rad): Darüber hinaus kippte der Kopf über den Nacken oder rollte sich unter die Brust. */
const HALS_RICHTUNG = [grad(-95), grad(50)] as const, KOPF_RICHTUNG = [grad(-70), grad(60)] as const;
/** Abstand vom Flügel (Kopfhöhen), den das Gesicht hält: Der Flügelarm ist breiter als der Umriss der Haut. */
const GESICHT_FREI = 0.45;
/** So viel ihrer Spannweite zeigen beide Flügel im Flug mindestens (Anteil); dazwischen stünde einer auf der Kante. */
const FLUEGEL_SICHTBAR = 0.35;
/** Anteil des Schweifs (vom Rumpf aus), den `schweifende` in Ruhe lässt. */
const ENDE_AB = 0.35;

/** Winkel (rad) eines Reglers in seiner Spanne. */
function ausschlag(wert: number | undefined, [minus, plus]: Spanne): number {
  const w = klemme(Number.isFinite(wert) ? wert! : 0, -1, 1);
  return grad(w < 0 ? w * minus : w * plus);
}

const kopie = (p: Stellung): Stellung => mische(p, p, 0);

/** Klemmt auf ±max, lässt aber zu, was die Ausgangspose schon hatte. */
const begrenzt = (w: number, basis: number, max: number): number => klemme(w, Math.min(basis, -max), Math.max(basis, max));

function rumpfStellen(basis: Stellung, w: number): Stellung {
  const p = kopie(basis);
  p.dreh += w;
  // der Schweif hält seine Lage, sonst schlüge er beim Aufrichten in den Boden
  if (p.hinten.length > 0) p.hinten[0]! -= w;
  return p;
}

function halsStellen(f: Gliederfigur, basis: Stellung, hals: number, kopf: number): Stellung {
  const p = kopie(basis), ab = Math.max(0, halsAb(f)), n = Math.max(1, p.vorn.length - ab);
  for (let j = ab; j < p.vorn.length; j++) p.vorn[j] = begrenzt(p.vorn[j]! + hals / n, basis.vorn[j]!, GLIED_MAX);
  p.kopf = begrenzt(p.kopf + kopf - hals * KOPF_GEGEN, basis.kopf, KOPF_MAX);
  return p;
}

function schweifStellen(basis: Stellung, schweif: number, ende: number): Stellung {
  const p = kopie(basis), n = p.hinten.length;
  // heben: am Ansatz stärker; das Ende: zur Spitze hin stärker
  const heben = p.hinten.map((_, j) => n - j), rollen = p.hinten.map((_, j) => Math.max(0, (j + 1) / n - ENDE_AB));
  const summe = (g: number[]): number => g.reduce((a, b) => a + b, 0) || 1;
  const sh = summe(heben), sr = summe(rollen);
  for (let j = 0; j < n; j++) p.hinten[j] = begrenzt(p.hinten[j]! - (schweif * heben[j]!) / sh - (ende * rollen[j]!) / sr, basis.hinten[j]!, GLIED_MAX);
  return p;
}

/**
 * Rückt eine Hebung (Grad) aus dem Bereich, in dem ein Flügel nur als Strich zu sehen wäre. In der Bewegung huscht er
 * da durch, auf einem Foto sähe er abgerissen aus. Der Regler springt deshalb dort von „oben“ nach „unten“.
 */
function nichtAufDerKante(hebung: number): number {
  const sichtbar = (h: number): boolean => Math.min(Math.abs(schlagAnteil(h, false)), Math.abs(schlagAnteil(h, true))) >= FLUEGEL_SICHTBAR;
  const seite = hebung < 0 ? -1 : 1;
  let h = hebung;
  while (!sichtbar(h) && Math.abs(h) < 90) h += seite;
  return h;
}

function fluegelStellen(f: Gliederfigur, basis: Stellung, fluegel: number, faecher: number, wert: number): Stellung {
  const p = kopie(basis);
  p.fluegelHand -= faecher;
  if (f.schlagRuhe === null) p.fluegelInnen -= fluegel;
  else if (wert !== 0) p.schlag = nichtAufDerKante(klemme(p.schlag + wert * SCHLAG.ausschlag, Math.min(basis.schlag, SCHLAG.tief), Math.max(basis.schlag, SCHLAG.hoch)));
  return p;
}

function maulStellen(f: Gliederfigur, basis: Stellung, wert: number): Stellung {
  const p = kopie(basis), max = kieferMaximum(f);
  p.kiefer = wert < 0 ? p.kiefer * (1 + wert) : p.kiefer + (max - p.kiefer) * wert;
  // aus einem geschlossenen Maul kommt keine Flamme
  if (wert < 0) p.feuer *= 1 + wert;
  return p;
}

/** Tiefste Punkte (Welt-y) von Vorderleib mit Kopf, Schweif und Flügeln in einer gelösten Stellung. */
export function fotoTiefen(f: Gliederfigur, l: Loesung): { vorn: number; schweif: number; fluegel: number } {
  const K = f.geo.koerper, H = f.haut, wurzel = f.leib[f.wurzel]!, hinten = new Set(f.leib.slice(0, f.wurzel));
  const tief = { vorn: Infinity, schweif: Infinity, fluegel: Infinity };
  const merke = (wo: keyof typeof tief, p: Punkt): void => { tief[wo] = Math.min(tief[wo], p[1]); };
  for (let i = 0; i <= H.ende; i++) {
    if (f.stelleTeil[i] === wurzel) continue;
    const M = gemischt(l.lage, H.gewichte[i]!), wo = hinten.has(f.stelleTeil[i]!) ? 'schweif' : 'vorn';
    merke(wo, auf(M, K.oben[i]!));
    merke(wo, auf(M, K.unten[i]!));
  }
  merke('vorn', auf(l.lage[f.kopf]!, f.schnauze));
  if (f.kiefer) for (const q of f.kiefer.lage.kiefer) merke('vorn', auf(l.lage[f.kiefer.teil]!, q));
  if (f.spitze >= 0 && f.geo.spitze) {
    const s = f.geo.spitze, p = auf(l.lage[f.spitze]!, s.p);
    merke('schweif', [p[0], p[1] - s.w]);
  }
  for (const r of f.fluegel) for (const q of r.fluegel.F) merke('fluegel', auf(l.lage[r.hand >= 0 ? r.hand : r.innen]!, q));
  return tief;
}

/** Abstand eines Punkts zu einem Vieleck, innen 0. */
function abstandZu(p: Punkt, ecken: readonly Punkt[]): number {
  let innen = false, nah = Infinity;
  ecken.forEach((a, i) => {
    const b = ecken[(i + 1) % ecken.length]!, dx = b[0] - a[0], dy = b[1] - a[1];
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < a[0] + ((p[1] - a[1]) / dy) * dx) innen = !innen;
    const u = klemme(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    nah = Math.min(nah, Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy));
  });
  return innen ? 0 : nah;
}

/** Wie frei das Gesicht (Auge bis Schnauze) von den nahen Flügeln ist: 0 = verdeckt, 1 = genug Abstand. */
export function fotoGesichtFrei(f: Gliederfigur, l: Loesung): number {
  const s = f.schnauze, a = f.plan.auge ?? s, K = l.lage[f.kopf]!, genug = GESICHT_FREI * f.aussehen.kopfHoehe;
  const gesicht = [a, s, [(a[0] + s[0]) / 2, (a[1] + s[1]) / 2] as Punkt].map((p) => auf(K, p));
  let frei = 1;
  for (const { fluegel: w, innen, hand } of f.fluegel) {
    if (w.fern) continue;
    const I = l.lage[innen]!, H = l.lage[hand >= 0 ? hand : innen]!;
    const umriss = [auf(I, w.R), auf(I, w.E), auf(I, w.W), ...w.F.map((q) => auf(H, q)), auf(I, w.B)];
    for (const p of gesicht) frei = Math.min(frei, abstandZu(p, umriss) / genug);
  }
  return frei;
}

/** Richtung von Halsende und Kopf gegenüber der Ruhelage (rad, + = nach oben). */
function richtungen(p: Stellung): { hals: number; kopf: number } {
  const hals = p.vorn.reduce((s, w) => s + w, p.dreh);
  return { hals, kopf: hals + p.kopf };
}

const SCHRITTE = 16;

/**
 * Größter Anteil 0 … 1, bis zu dem `mit(s)` nichts verschlechtert: nichts tiefer im Boden, das Gesicht frei vom Flügel,
 * Hals und Kopf nicht überdreht. Was schon `mit(0)` nicht einhält, darf bleiben, aber nicht schlimmer werden. Von 0 aus
 * gesucht: Der Regler bleibt an der Grenze stehen, statt hinter einem verbotenen Stück wieder weiterzuspringen.
 */
function soWeitErlaubt(f: Gliederfigur, mit: (s: number) => Stellung): Stellung {
  const lage = (s: number) => {
    const p = mit(s), l = loese(f, p);
    return { tief: Object.values(fotoTiefen(f, l)), frei: fotoGesichtFrei(f, l), ...richtungen(p) };
  };
  const EPS = 1e-6, anfang = lage(0);
  const zwischen = (w: number, basis: number, [min, max]: readonly [number, number]): boolean => w >= Math.min(basis, min) - EPS && w <= Math.max(basis, max) + EPS;
  const geht = (s: number): boolean => {
    const x = lage(s);
    return x.frei >= Math.min(1, anfang.frei) - EPS && x.tief.every((y, i) => y >= Math.min(0, anfang.tief[i]!) - EPS)
      && zwischen(x.hals, anfang.hals, HALS_RICHTUNG) && zwischen(x.kopf, anfang.kopf, KOPF_RICHTUNG);
  };
  let lo = 0, hi = 1;
  for (let i = 1; i <= SCHRITTE; i++) {
    hi = i / SCHRITTE;
    if (!geht(hi)) break;
    lo = hi;
  }
  if (lo === 1) return mit(1);
  for (let i = 0; i < 10; i++) {
    const m = (lo + hi) / 2;
    if (geht(m)) lo = m;
    else hi = m;
  }
  return mit(lo);
}

/** Setzt die Regler auf eine Ausgangsstellung. Ohne Ausschlag bleibt sie genau, wie sie ist. */
export function fotoStellen(f: Gliederfigur, basis: Stellung, r: FotoReglerwerte): Stellung {
  const g: Fotogrenzen = GRENZEN[f.aussehen.bauplan];
  const wert = (id: FotoRegler): number => klemme(Number.isFinite(r[id]) ? r[id]! : 0, -1, 1);
  const w = (id: Exclude<FotoRegler, 'maul'>): number => ausschlag(r[id], g[id]);
  // vom Rumpf nach außen: Jeder Schritt findet seine eigene Grenze über dem, was schon steht
  const schritte: { regler: readonly FotoRegler[]; mit: (p: Stellung, s: number) => Stellung }[] = [
    { regler: ['rumpf'], mit: (p, s) => rumpfStellen(p, w('rumpf') * s) },
    { regler: ['hals', 'kopf'], mit: (p, s) => halsStellen(f, p, w('hals') * s, w('kopf') * s) },
    { regler: ['maul'], mit: (p, s) => maulStellen(f, p, wert('maul') * s) },
    { regler: ['schweif', 'schweifende'], mit: (p, s) => schweifStellen(p, w('schweif') * s, w('schweifende') * s) },
    { regler: ['fluegel', 'faecher'], mit: (p, s) => fluegelStellen(f, p, w('fluegel') * s, w('faecher') * s, wert('fluegel') * s) },
  ];
  const da = new Set(fotoReglerFuer(f));
  return schritte
    .filter((x) => x.regler.some((id) => da.has(id) && wert(id) !== 0))
    .reduce((p, x) => soWeitErlaubt(f, (s) => x.mit(p, s)), basis);
}

/** Stellung eines Fotos: Augenblick der Ausgangspose, darauf die Regler. `f` muss die Figur aus `fotoHaltung` sein. */
export function fotoStellung(f: Gliederfigur, ausgang: FotoPose, r: FotoReglerwerte, t: number = FOTO_AUSGAENGE[ausgang].t): Stellung {
  const p = stellung(f, FOTO_AUSGAENGE[ausgang].bewegung, t, STANDBILD_MORPHS);
  return fotoStellen(f, f.schlagRuhe === null ? p : { ...p, schlag: nichtAufDerKante(p.schlag) }, r);
}

/** Körperteile, an denen man die Pose direkt ziehen kann, mit dem Regler, den das bewegt. */
export const FOTO_GRIFFE = { kopf: 'hals', schweif: 'schweif', fluegel: 'fluegel' } as const satisfies Readonly<Record<string, FotoRegler>>;
export type FotoGriff = keyof typeof FOTO_GRIFFE;

/** Wo die Griffe in einer Stellung sitzen (Welt): Schnauze, Schweifspitze und Handgelenk des nahen Flügels, falls es einen gibt. */
export function fotoGriffe(f: Gliederfigur, l: Loesung): Partial<Record<FotoGriff, Punkt>> {
  const nah = f.fluegel.find((r) => !r.fluegel.fern);
  const H = f.geo.koerper;
  return {
    kopf: auf(l.lage[f.kopf]!, f.schnauze),
    schweif: f.spitze >= 0 && f.geo.spitze ? auf(l.lage[f.spitze]!, f.geo.spitze.p) : auf(gemischt(l.lage, f.haut.gewichte[0]!), H.oben[0]!),
    ...(nah ? { fluegel: auf(l.lage[nah.innen]!, nah.fluegel.W) } : {}),
  };
}
