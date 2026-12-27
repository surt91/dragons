/**
 * Boxtür aus der Papierfigur: Der stehende Drache schaut mit Hals und Kopf über die Halbtür seiner Box – wach, dösend
 * (Kopf auf der Tür, Augen zu) oder fressend (Kopf hängt vor der Tür in den Trog, Maul auf, kaut). Türkante, Halsbreite
 * und Bildausschnitt folgen der Lösung und einer kleinen Umrissprobe, nicht festen Koordinaten; so sitzen alle Arten,
 * Mischlinge, Jungtiere und das Skelett über der Tür.
 *
 * Der Kopf bleibt ganz sichtbar (er hängt beim Fressen vor der Tür); vom Übrigen nur, was über der Türkante und vor
 * der Hinterkante des Halses liegt. Beine und Flügel bleiben ganz hinter der Tür.
 */
import type { Aussehen } from '@drachen/kern';
import { type Haltungsprofil, haltungsprofil } from '../geometrie/profil.ts';
import type { Rechteck } from '../geometrie/typen.ts';
import type { Punkt } from '../geometrie/vektor.ts';
import type { RaumBild } from '../webgl/bild.ts';
import { stellung } from './bewegung.ts';
import { grad, halsBeugen } from './bewegung-hilfen.ts';
import type { Gliederfigur, Gruppe } from './gliederung.ts';
import { type Mat, auf, mal } from './matrix.ts';
import { type Papierfigur, type Schnittkante, figurBild, figurGrenzen, zeichneFigur } from './papierfigur.ts';
import { STANDBILD_MORPHS } from './raum.ts';
import { type Loesung, type Stellung, kieferMaximum, loese, mische } from './stellung.ts';

/**
 * Varianten der Boxtür: 'wach' – Kopf erhoben, Blick nach vorn; 'doesen' – Kopf auf der Tür abgelegt, Augen zu;
 * 'fressen' – Kopf gesenkt, hängt vor der Tür in den Trog.
 */
export type BoxtuerVariante = 'wach' | 'doesen' | 'fressen';
export const BOXTUER_VARIANTEN: readonly BoxtuerVariante[] = ['wach', 'doesen', 'fressen'];

/**
 * Öffnung des Mauls an der Boxtür je Variante (Anteil des größten Winkels), je Bild der Kaubewegung (`kauStufe`): Beim
 * Fressen kaut der Drache (das erste Bild ist das Standbild, die App spielt die Stufen hin und zurück ab); wach und
 * dösend bleibt das Maul zu.
 */
export const BOXTUER_MAUL = {
  wach: [0], doesen: [0], fressen: [0.5, 0.36, 0.2, 0.06],
} as const satisfies Record<BoxtuerVariante, readonly number[]>;
/** Dauer eines Bildes der Kaubewegung an der Boxtür (Sekunden). */
export const KAU_TAKT = 0.11;

/** Anteil der Halslänge, um den die Türkante über der Standhöhe des Trägers liegt (Bezug für Jungtiere). */
const TUER_HALS = 0.3;

/**
 * Bezugshöhe der Türkante (Welt-Einheiten) aus den Proportionen: Standhöhe des Trägers plus ein Stück Hals. Zählt nur
 * im Verhältnis – die App gibt für Jungtiere die Höhe des Erwachsenen (`BoxtuerOptionen.tuerHoehe`), die Figur hebt die
 * Tür um das Verhältnis zur eigenen.
 */
export function tuerHoehe(a: Aussehen): number {
  const stand = haltungsprofil(a.bauplan).stand;
  const y = Math.max(0, a.beinHoehe) * stand.bein + Math.max(0, a.rumpfDicke) * stand.rumpf + TUER_HALS * Math.max(0, a.halsLaenge);
  return Number.isFinite(y) ? y : 0;
}

/** Bild der Figur über der Boxtür: ein Raumbild mit Türkante, Halsbreite und (beim Fressen) Schnauzenspitze. */
export interface BoxtuerBild extends RaumBild {
  /**
   * Punkt (CSS-Pixel), an dem die Mittellinie des Halses die Türkante kreuzt. Blick nach links: Bild spiegeln, dann liegt
   * der Punkt bei `breite − tuerkante[0]`.
   */
  tuerkante: Punkt;
  /** Breite des Halses an der Türkante (CSS-Pixel). */
  halsBreite: number;
  /** Nur fressend: Schnauzenspitze (CSS-Pixel), die tiefste Stelle von Schnauze und Unterkiefer. */
  schnauze?: Punkt;
  /**
   * Nur mit `kopfMaske`: Umriss des Kopfes aller Kaustufen, deckungsgleich mit dem Bild (gleiche Größe und Dichte).
   * Damit legt die Bühne den Kopf in eine eigene Ebene, etwa über das Futter im Trog, das den Hals verdeckt.
   */
  kopf?: HTMLCanvasElement;
}

export interface BoxtuerOptionen {
  variante: BoxtuerVariante;
  /** CSS-Pixel je Welt-Einheit. */
  massstab: number;
  /** Pixeldichte der Bitmap (Standard 1). */
  dichte?: number;
  /** Bild der Kaubewegung (Index in `BOXTUER_MAUL[variante]`, Standard 0 = das Standbild). */
  kauStufe?: number;
  /**
   * Türhöhe des erwachsenen Tiers (`tuerHoehe(aussehen)` des Erwachsenen) für Jungtiere: Die Tür steht im Verhältnis
   * dieser Höhe zur eigenen höher, der Kopf schaut gerade so darüber.
   */
  tuerHoehe?: number;
  /** Auch den Umriss des Kopfes liefern (`BoxtuerBild.kopf`). */
  kopfMaske?: boolean;
}

/**
 * Haltung je Variante: Aufrichten des Rumpfes (Grad, Brust hoch an die Tür), Neigung der Halssehne (Grad über der
 * Waagrechten) und Drehung des Kopfes gegen den Stand. Der Hals biegt sich gleichmäßig; steigt er am Grund steiler
 * als seine Sehne, krümmt er sich im Bogen nach vorn über die Kante.
 */
interface BoxtuerHaltung {
  rumpf: number;
  hals: number;
  kopf: number;
  augenZu: boolean;
  /**
   * Verteilung der Halsbeugung (`aufbiegen` von `halsBeugen`): 0 gleichmäßig, negativ zum Kopf hin stärker – der Hals
   * steigt am Grund steil über die Tür und biegt sich erst vorn hinab (S-Bogen beim Fressen).
   */
  biegen: number;
  /**
   * Mindesthöhe des Auges über dem Rücken (Anteil der Kopfhöhe): Senkt die Zielneigung den Kopf tiefer, biegt sich der
   * Hals weniger. Beim Fressen sitzt die Türkante an der Rückenhöhe; so bleibt das Auge über ihr, und vom Leib ragt
   * nichts über die Tür.
   */
  augeUeberRuecken?: number;
  /** Der Hals bleibt über der Türkante ganz zu sehen, auch wo er flach ansetzt (siehe `hintenSchnitt`). */
  ganzerHals?: boolean;
}

/** Haltung je Variante; was vom Bauplan abhängt, kommt aus dessen Profil (`Haltungsprofil.fressHals`). */
const HALTUNG = {
  wach: () => ({ rumpf: 24, hals: 46, kopf: 4, augenZu: false, biegen: 0 }),
  doesen: () => ({ rumpf: 8, hals: 24, kopf: -8, augenZu: true, biegen: 0 }),
  fressen: (p) => ({
    rumpf: 24, hals: p.fressHals.neigung, kopf: -72, augenZu: false, biegen: -2, augeUeberRuecken: p.fressHals.augeUeberRuecken, ganzerHals: true,
  }),
} satisfies Record<BoxtuerVariante, (p: Haltungsprofil) => BoxtuerHaltung>;

const haltung = (g: Gliederfigur, variante: BoxtuerVariante): BoxtuerHaltung => HALTUNG[variante](haltungsprofil(g.aussehen.bauplan));

/**
 * Teilegruppen, die ganz hinter der Tür bleiben und nicht gezeichnet werden. Eine Figur nur für die Boxtür braucht
 * für sie keine Bilder (`PapierfigurOptionen.ohneGruppen`).
 */
export const BOXTUER_OHNE: readonly Gruppe[] = ['bein', 'fluegel'];

function hinterDerTuer(g: Gliederfigur): Set<number> {
  const aus = new Set<number>();
  g.teile.forEach((t, i) => { if (BOXTUER_OHNE.includes(t.gruppe)) aus.add(i); });
  return aus;
}

/** Teile des Kopfes (sie bleiben auch unter der Türkante zu sehen). */
function kopfTeile(g: Gliederfigur): Set<number> {
  const k = new Set<number>();
  g.teile.forEach((t, i) => { if (t.gruppe === 'kopf') k.add(i); });
  return k;
}

const winkel = (m: Mat): number => Math.atan2(m[1], m[0]);
/** Winkelunterschied in (−π, π]. */
const differenz = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** Halspunkte (Mittellinie, Welt) von der Schulter bis zum Kopf. */
function halsLinie(g: Gliederfigur, l: Loesung): Punkt[] {
  const K = g.geo.koerper, punkte: Punkt[] = [];
  for (let i = g.geo.index.schulter; i < K.mitte.length; i++) punkte.push(auf(l.lage[g.stelleTeil[i]!]!, K.mitte[i]!));
  return punkte;
}

/**
 * Hinterkante des Halses über der Türkante (Welt-x): Links davon ragen über der Tür nur Rücken, Kamm und Schwanz auf,
 * die hinter ihr bleiben. Die Halsstellen tragen ihren Radius (Ober- bzw. Unterseite, der größere) mit etwas Luft.
 */
function halsHinten(g: Gliederfigur, l: Loesung, y: number): number {
  const K = g.geo.koerper;
  let x = Infinity;
  for (let i = g.geo.index.schulter; i < K.mitte.length; i++) {
    const s = K.s[i]!, p = auf(l.lage[g.stelleTeil[i]!]!, K.mitte[i]!), r = s[2] * Math.max(s[3], s[4]) * 1.15;
    if (p[1] >= y) x = Math.min(x, p[0] - r);
  }
  return Number.isFinite(x) ? x : -Infinity;
}

/**
 * Linke Grenze des Schnitts (Welt-x): die Hinterkante des Halses, bei `ganzerHals` zudem der Punkt, an dem seine
 * Oberkante die Türkante kreuzt – so endet ein flach ansetzender Hals nicht mit einer senkrechten Schnittkante.
 */
function hintenSchnitt(g: Gliederfigur, l: Loesung, y: number, h: BoxtuerHaltung): number {
  const x = halsHinten(g, l, y);
  return h.ganzerHals ? Math.min(x, schnittX(halsKanten(g, l)[0], y) ?? Infinity) : x;
}

/** Neigung der Halssehne (rad über der Waagrechten, Blick nach rechts). */
function halsNeigung(g: Gliederfigur, l: Loesung): number {
  const h = halsLinie(g, l), a = h[0]!, b = h.at(-1)!;
  return Math.atan2(b[1] - a[1], b[0] - a[0]);
}

const STELLUNGEN = new WeakMap<Gliederfigur, Map<BoxtuerVariante, Stellung>>();

/**
 * Stellung an der Boxtür: Stand (wie das Standbild), Hals auf die Neigung der Variante gehoben bzw. gesenkt, Kopf
 * gegen seine Lage im Stand gedreht, beim Fressen das Maul der Kaustufe. Je Figur und Variante einmal gesucht.
 */
export function boxtuerStellung(g: Gliederfigur, variante: BoxtuerVariante, kauStufe = 0): Stellung {
  let je = STELLUNGEN.get(g);
  if (!je) STELLUNGEN.set(g, (je = new Map()));
  let p0 = je.get(variante);
  if (!p0) je.set(variante, (p0 = haltungSuchen(g, variante)));
  const p = mische(p0, p0, 0);
  const stufen: readonly number[] = BOXTUER_MAUL[variante];
  p.kiefer = (stufen[Math.max(0, Math.min(stufen.length - 1, Math.round(kauStufe)))] ?? 0) * kieferMaximum(g);
  return p;
}

/** Steilste Halssehne (Grad über der Waagrechten), auf die sich der Hals für die Augenhöhe aufrichtet. */
const STEIL = 75;

/** Intervallschachtelung: größtes `m` in [lo, hi], für das `oben(m)` noch gilt (`oben` fällt in `m`). */
function schachteln(oben: (m: number) => boolean, lo = grad(-150), hi = grad(150), schritte = 16): number {
  for (let i = 0; i < schritte; i++) {
    const m = (lo + hi) / 2;
    if (oben(m)) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

function haltungSuchen(g: Gliederfigur, variante: BoxtuerVariante): Stellung {
  const h = haltung(g, variante);
  const basis = stellung(g, 'stehen', 0, STANDBILD_MORPHS);
  const kopf0 = winkel(loese(g, basis).lage[g.kopf]!);
  const mit = (w: number, kopf: number): Stellung => {
    const p = mische(basis, basis, 0);
    p.dreh += grad(h.rumpf);
    halsBeugen(g, p, w, h.biegen);
    p.kopf = kopf;
    p.augenZu = h.augenZu ? 1 : 0;
    return p;
  };
  // Kopf auf die Zieldrehung: zwei Schritte genügen, die Drehung wirkt fast linear
  const kopfZu = (w: number): number => {
    let kopf = 0;
    for (let k = 0; k < 2; k++) kopf += differenz(kopf0 + grad(h.kopf) - winkel(loese(g, mit(w, kopf)).lage[g.kopf]!));
    return kopf;
  };
  // Halsbeugung per Intervallschachtelung auf die Zielneigung (positives w senkt den Hals)
  const neigung = (m: number): number => halsNeigung(g, loese(g, mit(m, 0)));
  let w = schachteln((m) => neigung(m) > grad(h.hals));
  // Hängt der Kopf dabei zu tief, senkt sich der Hals nur so weit, dass das Auge über dem Rücken bleibt – höchstens
  // bis die Halssehne steil steht
  if (h.augeUeberRuecken !== undefined) {
    const ruecken = rueckenOben(g, loese(g, mit(0, 0))), mindestens = ruecken + h.augeUeberRuecken * Math.max(1e-3, g.aussehen.kopfHoehe);
    const hoch = (m: number): boolean => augeY(g, loese(g, mit(m, kopfZu(m)))) > mindestens;
    if (!hoch(w)) w = schachteln(hoch, schachteln((m) => neigung(m) > grad(STEIL), grad(-150), w, 12), w, 12);
  }
  const kopf = kopfZu(w);
  return mit(w, kopf);
}

/** Höchster Punkt des Rückens (Leib bis zur Schulter, Oberkante), Welt-y. */
function rueckenOben(g: Gliederfigur, l: Loesung): number {
  const K = g.geo.koerper;
  let oben = -Infinity;
  for (let i = 0; i <= g.geo.index.schulter; i++) {
    const s = K.s[i]!, m = K.mitte[i]!, n = K.norm[i]!, ro = s[2] * s[3];
    oben = Math.max(oben, auf(l.lage[g.stelleTeil[i]!]!, [m[0] + n[0] * ro, m[1] + n[1] * ro])[1]);
  }
  return oben;
}

/** Augenhöhe (Welt-y), ersatzweise die Schnauze. */
function augeY(g: Gliederfigur, l: Loesung): number {
  const auge = g.plan.auge ?? g.schnauze;
  return auf(l.lage[g.kopf]!, auge)[1];
}

/**
 * Höhe der Türkante (Welt-y) in der gelösten Stellung: knapp unter der Rückenhöhe an der Schulter (nur Hals und Kopf
 * ragen darüber, auch fressend: der Kopf hängt vor der Tür in den Trog), dösend unter dem Kinn (der Kopf liegt auf). Für
 * Jungtiere im Verhältnis der Erwachsenen-Türhöhe höher, aber nie so hoch, dass das Auge verschwindet.
 */
function tuerLinie(g: Gliederfigur, l: Loesung, o: BoxtuerOptionen, spitze: Punkt): number {
  const a = g.aussehen, kh = Math.max(1e-3, a.kopfHoehe), ruecken = rueckenOben(g, l), unten = spitze[1];
  let y: number;
  switch (o.variante) {
    case 'wach': case 'fressen': y = ruecken; break;
    case 'doesen': y = unten + 0.12 * kh; break;
    default: { const nie: never = o.variante; return nie; }
  }
  if (o.tuerHoehe !== undefined) {
    const eigen = tuerHoehe(a);
    if (eigen > 0) y *= Math.max(1, o.tuerHoehe / eigen);
  }
  const frei = kh * (o.tuerHoehe === undefined ? 0.25 : o.variante === 'fressen' ? 0.45 : 0.3);
  return Math.min(y, augeY(g, l) - frei);
}

/** Waagrechter Schnitt des Halses mit der Türkante (aufsteigender Teil, von der Schulter aus), Welt-x. */
function halsKreuzung(g: Gliederfigur, l: Loesung, y: number): number | null {
  const h = halsLinie(g, l);
  for (let i = 1; i < h.length; i++) {
    const [a, b] = [h[i - 1]!, h[i]!];
    if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) return a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]);
  }
  return null;
}

/** Kantenlänge (Pixel) der Probe des Kopfes. */
const PROBE = 128;

/**
 * Kleine Probe nur der Kopfteile (ein Rücklesen; es wartet auf die Grafikkarte, darum nur der Kopf und nicht die
 * ganze Haut): was deckt und wo die tiefste Stelle liegt (waagrecht die Mitte der deckenden Punkte der untersten
 * Zeile) – beim Fressen die Schnauzenspitze, beim Dösen das Kinn. Die Probe gilt auch für Köpfe, deren Bild nicht zur
 * Geometrie passt (Schädel des Skeletts).
 */
function kopfProbe(figur: Papierfigur, l: Loesung, kopf: ReadonlySet<number>): { grenzen: Rechteck; spitze: Punkt } | null {
  const r = teileGrenzen(figur, l, kopf);
  const s = PROBE / Math.max(1e-6, r.maxX - r.minX, r.maxY - r.minY);
  const b = Math.max(1, Math.ceil((r.maxX - r.minX) * s)), h = Math.max(1, Math.ceil((r.maxY - r.minY) * s));
  const c = document.createElement('canvas');
  c.width = b;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const ohne = new Set<number>();
  figur.glieder.teile.forEach((_, i) => { if (!kopf.has(i)) ohne.add(i); });
  zeichneFigur(ctx, figur, l, { abbildung: [s, 0, 0, -s, -r.minX * s, r.maxY * s], schatten: null, ohne });
  const a = ctx.getImageData(0, 0, b, h).data;
  let x0 = b, y0 = h, x1 = -1, y1 = -1, summe = 0, n = 0;
  for (let y = 0; y < h; y++) {
    let zs = 0, zn = 0;
    for (let x = 0; x < b; x++) {
      const al = a[(y * b + x) * 4 + 3]!;
      if (al > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      if (al > 128) { zs += x + 0.5; zn++; }
    }
    if (zn > 0) { summe = zs; n = zn; }
  }
  if (x1 < 0 || n === 0) return null;
  const wx = (x: number): number => r.minX + x / s, wy = (y: number): number => r.maxY - y / s;
  return { grenzen: { minX: wx(x0 - 1), maxX: wx(x1 + 2), maxY: wy(y0 - 1), minY: wy(y1 + 2) }, spitze: [wx(summe / n), wy(y1 + 1)] };
}

/** Grenzen einiger Teile in der Stellung (Ecken ihrer Bilder, Welt). */
function teileGrenzen(figur: Papierfigur, l: Loesung, teile: ReadonlySet<number>): Rechteck {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const i of teile) {
    const tb = figur.bilder[i]!, M = mal(l.zeichnen[i]!, figur.rasterZuWelt);
    for (const e of [[tb.x, tb.y], [tb.x + tb.bild.width, tb.y], [tb.x, tb.y + tb.bild.height], [tb.x + tb.bild.width, tb.y + tb.bild.height]] as Punkt[]) {
      const p = auf(M, e);
      minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
    }
  }
  return Number.isFinite(minX) ? { minX, minY, maxX, maxY } : figurGrenzen(figur, [l]);
}

/** Ober- und Unterkante des Halses (Welt) von der Schulter bis zum Kopf, wie die Haut sie zieht (mit etwas Luft). */
function halsKanten(g: Gliederfigur, l: Loesung): [Punkt[], Punkt[]] {
  const K = g.geo.koerper, oben: Punkt[] = [], unten: Punkt[] = [];
  for (let i = g.geo.index.schulter; i < K.mitte.length; i++) {
    const s = K.s[i]!, m = K.mitte[i]!, n = K.norm[i]!, lage = l.lage[g.stelleTeil[i]!]!;
    const ro = s[2] * s[3] * 1.1, ru = s[2] * s[4] * 1.04;
    oben.push(auf(lage, [m[0] + n[0] * ro, m[1] + n[1] * ro]));
    unten.push(auf(lage, [m[0] - n[0] * ru, m[1] - n[1] * ru]));
  }
  return [oben, unten];
}

/** Erster Schnitt eines Linienzugs mit der Waagrechten y (Welt-x), sonst null. */
function schnittX(zug: readonly Punkt[], y: number): number | null {
  for (let i = 1; i < zug.length; i++) {
    const [a, b] = [zug[i - 1]!, zug[i]!];
    if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) return a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]);
  }
  return null;
}

/**
 * Ausschnitt mit der Kante (Welt): der Kopf (Probe), der Hals über der Kante (seine Kanten samt Schnittpunkten) und
 * der Kamm über der Kante rechts von `hinten` (Ecken seiner Bilder).
 */
function boxtuerGrenzen(figur: Papierfigur, l: Loesung, kante: Schnittkante, kopf: Rechteck): Rechteck {
  const g = figur.glieder;
  let { minX, minY, maxX, maxY } = kopf;
  const dazu = (p: Punkt): void => {
    if (p[1] < kante.y - 1e-6 || p[0] < kante.hinten) return;
    minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
  };
  for (const zug of halsKanten(g, l)) {
    zug.forEach(dazu);
    const x = schnittX(zug, kante.y);
    if (x !== null) dazu([x, kante.y]);
  }
  const kamm = new Set<number>();
  g.teile.forEach((t, i) => { if (t.gruppe === 'ruecken') kamm.add(i); });
  for (const i of kamm) {
    const r = teileGrenzen(figur, l, new Set([i]));
    if (r.maxY < kante.y || r.maxX < kante.hinten) continue;
    dazu([Math.max(r.minX, kante.hinten), Math.max(r.minY, kante.y)]);
    dazu([r.maxX, r.maxY]);
  }
  return { minX, minY, maxX, maxY };
}

/** Hals an der Türkante: Mitte und Breite (Welt) zwischen den Schnitten von Ober- und Unterkante. */
function halsAnDerKante(g: Gliederfigur, l: Loesung, y: number): { x: number; breite: number } | null {
  const [oben, unten] = halsKanten(g, l);
  const a = schnittX(oben, y), b = schnittX(unten, y);
  if (a === null || b === null) return null;
  return { x: (a + b) / 2, breite: Math.abs(a - b) };
}

/** Was alle Bilder einer Variante teilen: Lösungen je Kaustufe, Schnittkante, Ausschnitt, Hals und Schnauze. */
interface BoxtuerAufbau {
  loesungen: Loesung[];
  ohne: Set<number>;
  kante: Schnittkante;
  welt: Rechteck;
  hals: { x: number; breite: number } | null;
  spitze: Punkt;
  /** Breite (Welt), in der das Bild an der Hinterkante des Schnitts ausläuft; 0: gar nicht. */
  auslauf: number;
}

const AUFBAUTEN = new WeakMap<Papierfigur, Map<string, BoxtuerAufbau>>();

/** Rand (Anteil der Kopfhöhe), um den der Ausschnitt des Standbilds für die übrigen Kaustufen wächst. */
const KAU_LUFT = 0.06;

/**
 * Auslaufen eines flach ansetzenden Halses (`ganzerHals`) an der Hinterkante des Schnitts, Anteil der Kopfhöhe: Ragt der
 * Rücken über die Tür (Lindwurm, Himmelsdrache), endet das Bild sonst mit einer senkrechten Kante; so verliert er sich im
 * Dunkel der Box.
 */
const HALS_AUSLAUF = 0.45;

/**
 * Aufbau der Boxtür für eine Figur und Variante, in Schritten (je Figur gemerkt): Die Türkante folgt dem Standbild
 * (Kaustufe 0, das Maul am weitesten offen); dessen Ausschnitt mit etwas Luft gilt für alle Kaustufen, damit ihre
 * Bilder deckungsgleich übereinanderliegen.
 */
function* boxtuerAufbau(figur: Papierfigur, o: BoxtuerOptionen): Generator<void, BoxtuerAufbau, void> {
  let je = AUFBAUTEN.get(figur);
  if (!je) AUFBAUTEN.set(figur, (je = new Map()));
  const schluessel = `${o.variante}|${o.tuerHoehe ?? ''}`;
  const fertig = je.get(schluessel);
  if (fertig) return fertig;
  const g = figur.glieder;
  const loesungen = BOXTUER_MAUL[o.variante].map((_, i) => loese(g, boxtuerStellung(g, o.variante, i)));
  yield;
  const l0 = loesungen[0]!, ohne = hinterDerTuer(g), kopf = kopfTeile(g);
  const pr = kopfProbe(figur, l0, kopf);
  const spitze = pr?.spitze ?? auf(l0.lage[g.kopf]!, g.schnauze);
  const y = tuerLinie(g, l0, o, spitze);
  const h = haltung(g, o.variante);
  const kante: Schnittkante = { y, hinten: hintenSchnitt(g, l0, y, h), frei: kopf };
  const r = boxtuerGrenzen(figur, l0, kante, pr?.grenzen ?? teileGrenzen(figur, l0, kopf));
  const luft = (loesungen.length > 1 ? KAU_LUFT : 0.02) * g.aussehen.kopfHoehe;
  const welt = { minX: r.minX - luft, minY: r.minY - luft, maxX: r.maxX + luft, maxY: r.maxY + luft };
  const aufbau = { loesungen, ohne, kante, welt, hals: halsAnDerKante(g, l0, y), spitze, auslauf: h.ganzerHals ? HALS_AUSLAUF * g.aussehen.kopfHoehe : 0 };
  je.set(schluessel, aufbau);
  yield;
  return aufbau;
}

/**
 * Bild der Figur über der Boxtür, in Schritten für den Zeitplaner: mit `tuerkante` (Schnitt der Halsmitte mit der
 * Türkante, Bildpixel), `halsBreite` und beim Fressen `schnauze`. Alle Kaustufen einer Variante haben denselben
 * Ausschnitt.
 */
export function* figurBoxtuerSchritte(figur: Papierfigur, o: BoxtuerOptionen): Generator<void, BoxtuerBild, void> {
  const { loesungen, ohne, kante, welt, hals, spitze, auslauf } = yield* boxtuerAufbau(figur, o);
  const l = loesungen[Math.max(0, Math.min(loesungen.length - 1, Math.round(o.kauStufe ?? 0)))]!;
  const bild = figurBild(figur, l, { massstab: o.massstab, dichte: o.dichte ?? 1, rand: 2, grenzen: welt, ohne, kante });
  const kopf = o.kopfMaske ? yield* kopfUmriss(figur, loesungen, { massstab: o.massstab, dichte: o.dichte ?? 1, rand: 2, grenzen: welt }) : null;
  const m = bild.massstab;
  const x = hals?.x ?? halsKreuzung(figur.glieder, loesungen[0]!, kante.y) ?? (welt.minX + welt.maxX) / 2;
  const zuBild = (p: Punkt): Punkt => [(p[0] - bild.welt.minX) * m, (bild.welt.maxY - p[1]) * m];
  if (auslauf > 0 && Number.isFinite(kante.hinten)) auslaufenLassen(bild.canvas, zuBild([kante.hinten, 0])[0], auslauf * m, o.dichte ?? 1);
  return {
    ...bild,
    tuerkante: zuBild([x, kante.y]),
    halsBreite: (hals?.breite ?? 0) * m,
    ...(o.variante === 'fressen' ? { schnauze: zuBild(spitze) } : {}),
    ...(kopf ? { kopf } : {}),
  };
}

/** Blendet das Bild von der Hinterkante `x0` an über `breite` (beides CSS-Pixel) weich ein; links davon bleibt nichts. */
function auslaufenLassen(canvas: HTMLCanvasElement, x0: number, breite: number, dichte: number): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const verlauf = ctx.createLinearGradient(x0 * dichte, 0, (x0 + breite) * dichte, 0);
  verlauf.addColorStop(0, 'rgba(0, 0, 0, 1)');
  verlauf.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = verlauf;
  ctx.fillRect(0, 0, (x0 + breite) * dichte, canvas.height);
  ctx.restore();
}

/** Umriss des Kopfes aller Lösungen (Kaustufen) in einem Bild: nur die Kopfteile, ohne Schatten, übereinander. */
function* kopfUmriss(figur: Papierfigur, loesungen: readonly Loesung[], o: { massstab: number; dichte: number; rand: number; grenzen: Rechteck }): Generator<void, HTMLCanvasElement, void> {
  const kopf = kopfTeile(figur.glieder), ohne = new Set<number>();
  figur.glieder.teile.forEach((_, i) => { if (!kopf.has(i)) ohne.add(i); });
  let ziel: HTMLCanvasElement | null = null;
  for (const l of loesungen) {
    const c = figurBild(figur, l, { ...o, ohne, schatten: null }).canvas;
    if (!ziel) ziel = c;
    else ziel.getContext('2d')?.drawImage(c, 0, 0);
    yield;
  }
  return ziel!;
}
