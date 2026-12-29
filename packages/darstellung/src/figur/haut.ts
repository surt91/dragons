/**
 * Leibhaut: Schwanz, Rumpf und Hals werden nicht als Kette starrer Papierteile gezeichnet, sondern als **ein** Bild der
 * Leibebene in Ruhelage, das entlang der Mittellinie in Scheiben geteilt und weich verformt wird (2D-Skinning,
 * Taskliste Leibhaut). Jede Ecke einer Scheibengrenze hängt an zwei benachbarten Leibgliedern; an jeder Gliedgrenze
 * wird über etwa einen halben Leibdurchmesser vom einen zum anderen übergeblendet. Stellungen, Bewegungen und `loese`
 * bleiben unverändert: Die Haut liest nur die Matrizen der Leibglieder.
 *
 * Das Netz (`hautnetz`) ist rein und wird einmal je Figur berechnet; gezeichnet wird in 2D (`haeuteMitSchatten`): je Scheibe
 * (bzw. je Dreieck, wo die Scheibe nicht starr bleibt) eine Clip-Fläche und das Hautbild mit der affinen Abbildung, die
 * die Ecken der Ruhelage genau auf ihre Lage in der Stellung bringt. Benachbarte Scheiben teilen sich die Ecken und
 * stoßen deshalb ohne Lücke an; gegen feine Linien der Kantenglättung überlappen sie an jeder Naht um je einen halben
 * Pixel (die freien Außenränder bleiben). Stark gekrümmte lange Scheiben werden in der Mitte quer geteilt (F2).
 */
import { bogenlaengen } from '../geometrie/kurven.ts';
import { leereGrenzen, umfasse } from '../geometrie/rechteck.ts';
import type { Rechteck } from '../geometrie/typen.ts';
import type { Punkt } from '../geometrie/vektor.ts';
import type { Gliederfigur, Leibhaut } from './gliederung.ts';
import { Bogen, type Bogenplatz } from './bogen.ts';
import { Massstabsvorrat } from './massstab.ts';
import { type Mat, auf, dreheUm, mal } from './matrix.ts';
import { HAUTSCHATTEN_RAND, Hautschatten, type Papierschatten } from './schatten.ts';
import { halbiert, mipIndex } from './stufen.ts';
import type { Loesung } from './stellung.ts';

/** Ungefähre Anzahl der Scheiben je Leib, mindestens (siehe `hautScheiben`). */
export const HAUT_SCHEIBEN = 50;
/** Scheiben je Gliedgrenze, wo der Leib viele Glieder hat: Sonst trüge jede Überblendung kaum mehr als eine Scheibe (Lindwurm, Himmelsdrache). */
const SCHEIBEN_JE_GLIED = 4;

/** Ungefähre Anzahl der Scheiben eines Leibes: an die Zahl der Gliedgrenzen gekoppelt, mindestens `HAUT_SCHEIBEN`. */
export function hautScheiben(g: Pick<Gliederfigur, 'leib'>): number {
  return Math.max(HAUT_SCHEIBEN, (g.leib.length - 1) * SCHEIBEN_JE_GLIED);
}
/** Breite der Überblendung an einer Gliedgrenze als Anteil des Leibdurchmessers dort. */
const UEBERBLENDUNG = 0.5;
/** Anteile der Scheiben: auf die Überblendungen, nach Länge und nach Krümmung der Mittellinie in Ruhe. */
const ANTEIL = { grenzen: 0.4, laenge: 0.3, kruemmung: 0.3 } as const;
/** Rand (Welt, als Vielfaches der Statur) um den gezeichneten Umriss, damit die Scheiben ihn sicher decken. */
export const RAND = 1.5;
/** Überlappung der Clip-Flächen in Zielpixeln je Seite einer Naht (gegen Antialias-Linien zwischen den Scheiben). */
export const UEBERLAPPUNG = 0.5;

/**
 * Zwei Glieder (Indizes in `teile`) und das Gewicht des zweiten; das erste wiegt `1 − w`. Mit `um` (Ruhelage) wird nicht
 * linear gemischt, sondern um diesen Punkt anteilig gedreht: am Kopfgelenk, wo sich der Kopf gegen den Hals weit
 * dreht (im Schlaf liegt er flach vor dem gesenkten Hals) und eine lineare Mischung den Hals einschnüren würde, und an
 * Knie und Fußgelenk (`beinhaut.ts`). `spanne`: Bereich des Winkels (rad, von `teil` zu `nachbar`), in dem mitgedreht
 * wird; darüber hinaus bleibt die Haut stehen (ohne: unbegrenzt).
 */
export interface HautGewicht {
  teil: number;
  nachbar: number;
  w: number;
  um?: Punkt;
  spanne?: readonly [number, number];
}

/** Grenze zwischen zwei Scheiben eines Hautnetzes: Ecken in Ruhelage (Welt) und ihr Gewicht. */
export interface NetzEcke extends HautGewicht {
  oben: Punkt;
  unten: Punkt;
}

/** Scheibengrenze der Leibhaut. */
export interface HautEcke extends NetzEcke {
  /** Stützstelle der Leibröhre. */
  stelle: number;
}

const glatt = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** Was `hautGewichte` von der Figur braucht (die Gewichte selbst stehen danach in `Leibhaut.gewichte`). */
export type HautQuelle = Pick<Gliederfigur, 'geo' | 'stelleTeil' | 'leib' | 'kopf' | 'teile'> & { haut: Pick<Leibhaut, 'ende' | 'oben' | 'unten'> };

/**
 * Gewichte je Stützstelle der Leibröhre bis zum Ende der Haut: An jeder Grenze zweier Leibglieder wird über
 * `UEBERBLENDUNG` des Leibdurchmessers weich übergeblendet (höchstens bis zur Mitte der Nachbarglieder). Zum Kopfgelenk
 * hin schwenkt die Haut über dieselbe Strecke in die Lage des Kopfes ein (Drehung um das Kopfgelenk, höchstens um
 * `KOPF_MITDREHEN`): Dreht sich der Kopf, biegt sich der Hals vor dem Gelenk mit, statt dort abzuknicken; das
 * Kopfgelenk bleibt das Hautende.
 */
export function hautGewichte(g: HautQuelle): HautGewicht[] {
  const K = g.geo.koerper, st = g.stelleTeil, s = bogenlaengen(K.mitte), ende = g.haut.ende;
  const leib = new Set(g.leib);
  const breite = (i: number): number => ((g.haut.oben[i]! + g.haut.unten[i]!) * UEBERBLENDUNG) / 2;
  const grenzen: { j: number; b: number }[] = [];
  for (let i = 1; i <= ende; i++) {
    if (st[i] === st[i - 1] || !leib.has(st[i]!) || !leib.has(st[i - 1]!)) continue;
    grenzen.push({ j: i, b: breite(i) });
  }
  // Nicht über die Mitte der Nachbarglieder hinaus: Die Überblendungen zweier Grenzen dürfen sich nicht treffen
  grenzen.forEach((x, k) => {
    const vor = k > 0 ? s[grenzen[k - 1]!.j]! : 0, nach = k + 1 < grenzen.length ? s[grenzen[k + 1]!.j]! : s[ende]!;
    x.b = Math.max(1e-3, Math.min(x.b, (s[x.j]! - vor) / 2, (nach - s[x.j]!) / 2));
  });
  // Einschwenken in den Kopf: endet am Kopfgelenk, beginnt frühestens in der Mitte des letzten Halsglieds
  const letzte = grenzen.length > 0 ? s[grenzen[grenzen.length - 1]!.j]! : 0;
  const kopfB = Math.max(1e-3, Math.min(breite(ende), (s[ende]! - letzte) / 2));
  const aus: HautGewicht[] = [];
  for (let i = 0; i <= ende; i++) {
    let gw: HautGewicht = { teil: st[i]!, nachbar: st[i]!, w: 0 };
    for (const { j, b } of grenzen) {
      const d = s[i]! - s[j]!;
      if (Math.abs(d) < b) gw = { teil: st[j - 1]!, nachbar: st[j]!, w: glatt((d + b) / (2 * b)) };
    }
    const dKopf = s[i]! - s[ende]!;
    if (dKopf > -kopfB) gw = { teil: st[ende]!, nachbar: g.kopf, w: glatt((dKopf + kopfB) / kopfB), um: g.teile[g.kopf]!.gelenk, spanne: [-KOPF_MITDREHEN, KOPF_MITDREHEN] };
    aus.push(gw);
  }
  return aus;
}

/** Starre Gewichte (jede Stützstelle hängt allein an ihrem Leibglied): für den Leib ohne Haut (Skelett). */
export function starreGewichte(stelleTeil: readonly number[], ende: number): HautGewicht[] {
  return stelleTeil.slice(0, ende + 1).map((t) => ({ teil: t, nachbar: t, w: 0 }));
}

/** Mischung der Abbildungen zweier Glieder nach einem Gewicht (lineares Skinning; wie `eckeInStellung` je Punkt). */
export function gemischt(M: readonly Mat[], e: HautGewicht): Mat {
  const a = M[e.teil]!;
  if (e.w <= 0 || e.teil === e.nachbar) return a;
  const b = M[e.nachbar]!, w = e.w;
  if (e.um) return gedreht(a, b, w, e.um, e.spanne ?? UNBEGRENZT);
  const m = (k: 0 | 1 | 2 | 3 | 4 | 5): number => a[k] + (b[k] - a[k]) * w;
  return [m(0), m(1), m(2), m(3), m(4), m(5)];
}

/**
 * Größter Winkel (rad), um den die Haut vor dem Kopfgelenk mit dem Kopf mitdreht. Weiter gedreht (der Kopf liegt im
 * Schlaf flach vor dem gesenkten Hals) bliebe sonst eine Lücke zwischen Hals und Hinterkopf: Dort deckt der
 * Hinterkopf das Gelenk wie bei starren Teilen.
 */
const KOPF_MITDREHEN = (25 * Math.PI) / 180;

const UNBEGRENZT = [-Infinity, Infinity] as const;

/** `a`, um `um` (Ruhelage) um den Anteil w des Winkels gedreht, um den sich `b` gegen `a` dreht (begrenzt auf `spanne`). */
function gedreht(a: Mat, b: Mat, w: number, um: Punkt, spanne: readonly [number, number]): Mat {
  const det = a[0] * a[3] - a[1] * a[2];
  if (Math.abs(det) < 1e-9) return a;
  // Drehwinkel von a⁻¹·b (nur der lineare Teil zählt)
  const r0 = (a[3] * b[0] - a[2] * b[1]) / det, r1 = (a[0] * b[1] - a[1] * b[0]) / det;
  const winkel = Math.atan2(r1, r0);
  if (w >= 1 && winkel >= spanne[0] && winkel <= spanne[1]) return b;
  return mal(a, dreheUm(um, w * Math.max(spanne[0], Math.min(spanne[1], winkel))));
}

/**
 * Abbildung der Haut an Stützstelle i der Leibröhre (aus `lage` oder `zeichnen` einer Lösung): Daran richten sich
 * Rückenkamm, Bänder und Zeichen auf dem Leib aus. Hinter dem Hautende (Halsende unter dem Kopf) das Glied der Stelle.
 */
export function hautAbbildung(g: Gliederfigur, M: readonly Mat[], i: number): Mat {
  const gw = g.haut.gewichte[i];
  return gw ? gemischt(M, gw) : M[g.stelleTeil[i]!]!;
}

/**
 * Stützstellen der Scheibengrenzen: dicht in den Überblendungen und in starken Krümmungen, sonst nach Länge verteilt;
 * die erste und letzte Stelle der Haut sind immer dabei.
 */
function scheibenStellen(g: Gliederfigur, gw: readonly HautGewicht[], scheiben: number): number[] {
  const K = g.geo.koerper, s = bogenlaengen(K.mitte), ende = g.haut.ende;
  if (ende < 1) return [0];
  const inGrenze = (i: number): boolean => gw[i]!.w > 0 && gw[i]!.w < 1;
  const grenzLaenge = Array.from({ length: ende }, (_, i) => (inGrenze(i) || inGrenze(i + 1) ? s[i + 1]! - s[i]! : 0));
  const summeGrenze = grenzLaenge.reduce((a, b) => a + b, 0) || 1;
  const gesamt = s[ende]! || 1;
  const dreh = Array.from({ length: ende }, (_, i) => {
    const t0 = K.tang[i]!, t1 = K.tang[i + 1]!;
    return Math.abs(Math.atan2(t0[0] * t1[1] - t0[1] * t1[0], t0[0] * t1[0] + t0[1] * t1[1]));
  });
  const summeDreh = dreh.reduce((a, b) => a + b, 0) || 1;
  // Bedarf je Abschnitt (i, i+1) in Scheiben
  const bedarf = grenzLaenge.map((l, i) => scheiben * (
    (ANTEIL.grenzen * l) / summeGrenze + (ANTEIL.laenge * (s[i + 1]! - s[i]!)) / gesamt + (ANTEIL.kruemmung * dreh[i]!) / summeDreh));
  const stellen = [0];
  let summe = 0;
  for (let i = 0; i < ende; i++) {
    summe += bedarf[i]!;
    // Spätestens dort, wo die Scheibe bis i+2 den Umriss im Bogen außen anschnitte, eine neue Grenze
    if ((summe >= 1 || !deckt(g, stellen[stellen.length - 1]!, i + 2)) && i + 1 < ende) {
      stellen.push(i + 1);
      summe -= Math.floor(summe);
    }
  }
  stellen.push(ende);
  return stellen;
}

/** Ecken einer Scheibengrenze an Stelle i in Ruhelage (ohne Verlängerung an den Enden). */
function ecken(g: Gliederfigur, i: number): [Punkt, Punkt] {
  const K = g.geo.koerper, m = K.mitte[i]!, n = K.norm[i]!, rand = RAND * g.geo.statur;
  const ho = g.haut.oben[i]! + rand, hu = g.haut.unten[i]! + rand;
  return [[m[0] + n[0] * ho, m[1] + n[1] * ho], [m[0] - n[0] * hu, m[1] - n[1] * hu]];
}

/** Deckt eine Scheibe von Stelle a bis b den gezeichneten Umriss dazwischen (oben wie unten innerhalb der Sehne)? */
function deckt(g: Gliederfigur, a: number, b: number): boolean {
  if (b > g.haut.ende) return true;
  const K = g.geo.koerper, [oa, ua] = ecken(g, a), [ob, ub] = ecken(g, b);
  /** Seite von p gegenüber der Sehne p0 → p1 (Vorzeichen des Kreuzprodukts). */
  const seite = (p0: Punkt, p1: Punkt, p: Punkt): number => (p1[0] - p0[0]) * (p[1] - p0[1]) - (p1[1] - p0[1]) * (p[0] - p0[0]);
  for (let i = a + 1; i < b; i++) {
    const m = K.mitte[i]!, n = K.norm[i]!, ho = g.haut.oben[i]!, hu = g.haut.unten[i]!;
    if (seite(oa, ob, [m[0] + n[0] * ho, m[1] + n[1] * ho]) * seite(oa, ob, m) < 0) return false;
    if (seite(ua, ub, [m[0] - n[0] * hu, m[1] - n[1] * hu]) * seite(ua, ub, m) < 0) return false;
  }
  return true;
}

/** Netz der Haut: Ecken der Scheibengrenzen vom Schwanzende bis zum Kopfgelenk (Scheibe k liegt zwischen Ecke k und k+1). */
export function hautnetz(g: Gliederfigur, scheiben = hautScheiben(g)): HautEcke[] {
  const K = g.geo.koerper, H = g.haut, rand = RAND * g.geo.statur;
  const gw = H.gewichte;
  const stellen = scheibenStellen(g, gw, scheiben);
  return stellen.map((i, k) => {
    const m = K.mitte[i]!, n = K.norm[i]!, t = K.tang[i]!;
    let ho = H.oben[i]! + rand, hu = H.unten[i]! + rand, p: Punkt = m;
    // An den Enden reicht die Scheibe über die runde Kappe hinaus (Schwanzspitze, Kopfgelenk)
    const kappe = k === 0 ? H.kappen[0] : k === stellen.length - 1 ? H.kappen[1] : 0;
    if (kappe > 0) {
      const weg = (k === 0 ? -1 : 1) * (kappe + rand);
      p = [m[0] + t[0] * weg, m[1] + t[1] * weg];
      ho = Math.max(ho, kappe + rand);
      hu = Math.max(hu, kappe + rand);
    }
    return { stelle: i, ...gw[i]!, oben: [p[0] + n[0] * ho, p[1] + n[1] * ho], unten: [p[0] - n[0] * hu, p[1] - n[1] * hu] };
  });
}

/** Lage einer Ecke in der Stellung: Mischung der Abbildungen beider Glieder (lineares Skinning). */
export function eckeInStellung(l: Loesung, e: HautGewicht, p: Punkt): Punkt {
  if (e.um) return auf(gemischt(l.zeichnen, e), p);
  const a = auf(l.zeichnen[e.teil]!, p);
  if (e.w <= 0 || e.teil === e.nachbar) return a;
  const b = auf(l.zeichnen[e.nachbar]!, p);
  return [a[0] + (b[0] - a[0]) * e.w, a[1] + (b[1] - a[1]) * e.w];
}

/** Ecken aller Scheibengrenzen in der Stellung (Welt): je Ecke [oben, unten]. */
export function hautInStellung(netz: readonly NetzEcke[], l: Loesung): [Punkt, Punkt][] {
  return netz.map((e) => [eckeInStellung(l, e, e.oben), eckeInStellung(l, e, e.unten)]);
}

/** Grenzen der Haut in einer Stellung (Welt). */
export function hautGrenzen(netz: readonly NetzEcke[], l: Loesung): Rechteck {
  const r = leereGrenzen();
  for (const e of netz) {
    umfasse(r, eckeInStellung(l, e, e.oben));
    umfasse(r, eckeInStellung(l, e, e.unten));
  }
  return r;
}

// ------------------------------------------------------------------ Zeichnen in 2D

/** Bild einer Haut (Leib oder Bein) im Raster der Figur und ihr Netz (siehe `Papierfigur.haut`). */
export interface Hautbild {
  bild: HTMLCanvasElement;
  /** Linke obere Ecke im Raster der Figur. */
  x: number;
  y: number;
  netz: NetzEcke[];
}

/** Affine Abbildung, die die Punkte q0, q1, q2 auf z0, z1, z2 bringt; null, wenn das Dreieck entartet ist. */
function affin(q0: Punkt, q1: Punkt, q2: Punkt, z0: Punkt, z1: Punkt, z2: Punkt): Mat | null {
  const ax = q1[0] - q0[0], ay = q1[1] - q0[1], bx = q2[0] - q0[0], by = q2[1] - q0[1];
  const det = ax * by - bx * ay;
  if (Math.abs(det) < 1e-6) return null;
  const ux = z1[0] - z0[0], uy = z1[1] - z0[1], vx = z2[0] - z0[0], vy = z2[1] - z0[1];
  const a = (ux * by - vx * ay) / det, c = (vx * ax - ux * bx) / det;
  const b = (uy * by - vy * ay) / det, d = (vy * ax - uy * bx) / det;
  return [a, b, c, d, z0[0] - a * q0[0] - c * q0[1], z0[1] - b * q0[0] - d * q0[1]];
}

/**
 * Vieleck, dessen innere Kanten (`innen[i]`: Kante von Ecke i zu i+1 grenzt an ein Nachbarstück) um `um` Pixel längs
 * ihrer Normalen nach außen verschoben sind. Freie Außenränder bleiben auf ihrer Geraden: Nur an den Nähten überlappen
 * die Stücke, dort aber unabhängig von ihrer Form (schmale, hohe Scheiben wie breite). Jede Ecke rückt auf den Schnitt
 * ihrer beiden (verschobenen) Kanten zu, in spitzen Ecken höchstens um `2 · um` (sonst stäche sie als Spitze heraus).
 */
export function anNaehtenGeweitet(p: readonly Punkt[], innen: readonly boolean[], um: number): Punkt[] {
  const n = p.length;
  let flaeche = 0;
  for (let i = 0; i < n; i++) {
    const a = p[i]!, b = p[(i + 1) % n]!;
    flaeche += a[0] * b[1] - b[0] * a[1];
  }
  const aussen = flaeche > 0 ? 1 : -1;
  // Äußere Einheitsnormale und Verschiebung je Kante
  const normale = p.map((a, i): Punkt => {
    const b = p[(i + 1) % n]!, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return [(aussen * dy) / l, (-aussen * dx) / l];
  });
  return p.map((q, i): Punkt => {
    const h = (i + n - 1) % n, dh = innen[h] ? um : 0, di = innen[i] ? um : 0;
    if (dh === 0 && di === 0) return q;
    const nh = normale[h]!, ni = normale[i]!, det = nh[0] * ni[1] - nh[1] * ni[0];
    if (Math.abs(det) < 1e-9) return [q[0] + Math.max(dh, di) * ni[0], q[1] + Math.max(dh, di) * ni[1]];
    const x = (dh * ni[1] - di * nh[1]) / det, y = (nh[0] * di - ni[0] * dh) / det;
    const k = Math.min(1, (2 * um) / (Math.hypot(x, y) || 1));
    return [q[0] + x * k, q[1] + y * k];
  });
}

/** Ein Vieleck der Haut: Ecken im Hautbild (`quelle`) und im Ziel, innere Kanten (`innen`) und die Abbildung Bild → Ziel. */
interface Stueck { quelle: readonly Punkt[]; ziel: readonly Punkt[]; innen: readonly boolean[]; M: Mat }

/** Ausschnitt des Hautbildes (ganze Pixel, mit Rand für die Abtastung) um die Punkte; null, wenn er leer ist. */
function ausschnitt(bild: HTMLCanvasElement, punkte: readonly Punkt[]): { x: number; y: number; b: number; h: number } | null {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const q of punkte) {
    x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]);
  }
  x0 = Math.max(0, Math.floor(x0) - 2); y0 = Math.max(0, Math.floor(y0) - 2);
  x1 = Math.min(bild.width, Math.ceil(x1) + 2); y1 = Math.min(bild.height, Math.ceil(y1) + 2);
  return x1 > x0 && y1 > y0 ? { x: x0, y: y0, b: x1 - x0, h: y1 - y0 } : null;
}

/** Beschneidet `ctx` auf das Vieleck, an den inneren Kanten um `um` geweitet. */
function beschneiden(ctx: CanvasRenderingContext2D, punkte: readonly Punkt[], innen: readonly boolean[], um: number): void {
  ctx.beginPath();
  anNaehtenGeweitet(punkte, innen, um).forEach((q, k) => (k === 0 ? ctx.moveTo(q[0], q[1]) : ctx.lineTo(q[0], q[1])));
  ctx.closePath();
  ctx.clip();
}

/** Zeichnet ein Stück unmittelbar aus dem Hautbild, im Ziel zugeschnitten. */
function stueckZeichnen(ctx: CanvasRenderingContext2D, bild: HTMLCanvasElement, s: Stueck): void {
  const a = ausschnitt(bild, s.quelle), M = s.M;
  if (!a) return;
  ctx.save();
  beschneiden(ctx, s.ziel, s.innen, UEBERLAPPUNG);
  ctx.setTransform(M[0], M[1], M[2], M[3], M[4], M[5]);
  ctx.drawImage(bild, a.x, a.y, a.b, a.h, a.x, a.y, a.b, a.h);
  ctx.restore();
}

/** Fertig ausgeschnittenes Stück: Platz auf seinem Bogen und im Hautbild (`x`, `y`). */
interface Schnittbild { platz: Bogenplatz; x: number; y: number }

/** Platz auf dem Bogen im Verhältnis zur Fläche der Häute: Die Rechtecke der Stücke überlappen sich. */
const STUECKPLATZ = 2;
/** Bogen der Hautstücke je Figur (Schlüssel vom Aufrufer) und Maßstab. */
const stueckboegen = new Massstabsvorrat<object, Bogen>();

/** Ein Stück der Haut mit seiner Kennung (je Haut und Maßstab für dasselbe Vieleck im Hautbild immer dieselbe). */
interface Teilstueck { readonly kennung: number; readonly s: Stueck }

/**
 * Ausgeschnittene Stücke einer Haut für einen Maßstab. In der Bewegung ändert sich nur, wohin ein Stück kommt, nicht
 * sein Ausschnitt im Hautbild: Einmal im Hautbild zugeschnitten, ist es danach ein fertiges Bild. Der Zuschnitt je Stück
 * und Bild (über hundert je Drache) bremste Safari und Firefox auf Handys auf die halbe Bildrate (ADR 0066).
 */
class Stuecke {
  private readonly bild: HTMLCanvasElement;
  /** Zielpixel je Bildpixel. */
  private readonly sk: number;
  private readonly bogen: Bogen;
  private readonly fertig = new Map<number, Schnittbild | null>();

  constructor(bild: HTMLCanvasElement, sk: number, bogen: Bogen) {
    this.bild = bild;
    this.sk = sk;
    this.bogen = bogen;
  }

  /** Schneidet, was noch fehlt. Vor dem Malen: Im Wechsel kopierte der Browser bei jedem Stück den ganzen Bogen (ADR 0066). */
  bereiten(liste: readonly Teilstueck[]): void {
    for (const { kennung, s } of liste) if (!this.fertig.has(kennung)) this.fertig.set(kennung, this.schneiden(s));
  }

  /** Zeichnet bereitete Stücke in ihrer Reihenfolge; `ctx` behält danach die Abbildung des letzten. */
  zeichnen(ctx: CanvasRenderingContext2D, liste: readonly Teilstueck[]): void {
    for (const { kennung, s } of liste) {
      const f = this.fertig.get(kennung);
      if (!f) continue;
      const { platz: p } = f;
      ctx.setTransform(s.M[0], s.M[1], s.M[2], s.M[3], s.M[4], s.M[5]);
      ctx.drawImage(p.bild, p.sx, p.sy, p.b, p.h, f.x, f.y, p.b, p.h);
    }
  }

  private schneiden(s: Stueck): Schnittbild | null {
    // die Überlappung ist in Zielpixeln gemeint, geschnitten wird im Hautbild
    const um = UEBERLAPPUNG / this.sk;
    const a = ausschnitt(this.bild, anNaehtenGeweitet(s.quelle, s.innen, um));
    if (!a) return null;
    const { ctx, platz } = this.bogen.platz(a.b, a.h);
    ctx.save();
    ctx.translate(platz.sx - a.x, platz.sy - a.y);
    beschneiden(ctx, s.quelle, s.innen, um);
    ctx.drawImage(this.bild, a.x, a.y, a.b, a.h, a.x, a.y, a.b, a.h);
    ctx.restore();
    return { platz, x: a.x, y: a.y };
  }
}

/** Abweichung (Pixel), unter der eine Scheibe als starr gilt und in einem Stück gezeichnet wird. */
const STARR = 0.25;
/**
 * Abweichung (Pixel), ab der eine gekrümmte Scheibe bei q = 0,5 quer geteilt wird: Zwei Dreiecke mit derselben Diagonalen
 * knicken Bauchplatten und Tuschelinien sichtbar, wo wenige Scheiben eine starke Biegung tragen (Lindwurm, Himmelsdrache).
 * Nur Scheiben, die oben wie unten mindestens zwei Mindestlängen lang sind: In kurzen Scheiben bleibt der Knick kurz, und
 * auf der Innenseite enger Biegungen falten sich die Ecken (Rand um den Umriss) – dort misst die Abweichung nur die Falte.
 */
const KNICK = 1.5;

/**
 * Kürzeste Scheibe in Zielpixeln: Bei kleinem Maßstab (Feldrennen, Ställe) fallen Scheibengrenzen weg, die näher
 * beieinander lägen (Leistung: jede Scheibe kostet ein bis zwei Stücke). Die Bogenhöhe einer so kurzen
 * Sehne bleibt auch in engen Biegungen unter einem halben Pixel; in großen Bildern bleibt jede Scheibe.
 */
const SCHEIBE_MINDESTENS = 8;
/** Dasselbe für die Schatten, in Pixeln der kleinen Leinwand: Gröber schnitte der Schatten das gebeugte Knie ab. */
const SCHATTENSCHEIBE_MINDESTENS = 2;

/** Indizes der Scheibengrenzen, die bei `sk` Zielpixeln je Bildpixel bleiben (erste und letzte immer). */
export function ausgeduennt(Q: readonly (readonly [Punkt, Punkt])[], sk: number, mindestens = SCHEIBE_MINDESTENS): number[] {
  const bleibt = [0];
  for (let k = 1; k < Q.length; k++) {
    const [o0, u0] = Q[bleibt[bleibt.length - 1]!]!, [o1, u1] = Q[k]!;
    const d = Math.max(Math.hypot(o1[0] - o0[0], o1[1] - o0[1]), Math.hypot(u1[0] - u0[0], u1[1] - u0[1])) * sk;
    if (d >= mindestens || k === Q.length - 1) bleibt.push(k);
  }
  return bleibt;
}

/** Scheibengrenze: [oben, unten]. */
type Grenze = readonly [Punkt, Punkt];

/** Bleibende Ecken einer Haut im Hautbild für einen Maßstab: hängen nur von Netz und Maßstab ab, nicht von der Stellung. */
interface Auswahl { netz: NetzEcke[]; Q: Grenze[] }
const auswahlen = new Massstabsvorrat<Hautbild, Auswahl>();

function auswahl(haut: Hautbild, weltZuBild: Mat, massstab: number, mindestens: number): Auswahl {
  return auswahlen.hole(haut, massstab, (sk) => {
    const alle = haut.netz.map((e): Grenze => {
      const o = auf(weltZuBild, e.oben), u = auf(weltZuBild, e.unten);
      return [[o[0] - haut.x, o[1] - haut.y], [u[0] - haut.x, u[1] - haut.y]];
    });
    const bleibt = ausgeduennt(alle, sk, mindestens);
    return { netz: bleibt.map((k) => haut.netz[k]!), Q: bleibt.map((k) => alle[k]!) };
  });
}

/** Eine Haut in einer Stellung: bleibende Ecken im Hautbild (`Q`) und in Zielpixeln des Kontexts (`Z`, ohne Versatz). */
interface Hautlage { haut: Hautbild; netz: readonly NetzEcke[]; Q: readonly Grenze[]; Z: Grenze[]; P: Mat; l: Loesung; sk: number; mindestens: number }

/** Zielpixel je Bildpixel: hängt nur vom Maßstab ab, nicht von der Stellung – die Auswahl der Scheiben flackert nicht. */
const zielpixel = (P: Mat, weltZuBild: Mat): number =>
  Math.sqrt(Math.abs(P[0] * P[3] - P[1] * P[2]) / Math.abs(weltZuBild[0] * weltZuBild[3] - weltZuBild[1] * weltZuBild[2]));

/** Lage einer Haut in einer Stellung; `P` bildet Welt auf Pixel des Kontexts ab, Ruhelage → Bild: `weltZuBild`. */
function hautlage(haut: Hautbild, l: Loesung, P: Mat, weltZuBild: Mat, mindestens = SCHEIBE_MINDESTENS): Hautlage {
  const sk = zielpixel(P, weltZuBild), { netz, Q } = auswahl(haut, weltZuBild, sk, mindestens);
  const Z = hautInStellung(netz, l).map(([o, u]): Grenze => [auf(P, o), auf(P, u)]);
  return { haut, netz, Q, Z, P, l, sk, mindestens };
}

/**
 * Eine Scheibe zwischen den Grenzen `q0`→`q1` (Hautbild) bzw. `z0`→`z1` (Ziel): starr in einem Stück, sonst als zwei
 * Dreiecke. `vorn`/`hinten`: grenzt die Scheibe dort an eine Nachbarscheibe (dann überlappen die Clip-Flächen dort).
 * Belegt die Kennungen `kennung` bis `kennung + 2`.
 */
function scheibeZeichnen(male: Stueckmaler, kennung: number, q0: Grenze, q1: Grenze, z0: Grenze, z1: Grenze, vorn: boolean, hinten: boolean): void {
  const [qo0, qu0] = q0, [qo1, qu1] = q1, [zo0, zu0] = z0, [zo1, zu1] = z1;
  const M = affin(qo0, qu0, qo1, zo0, zu0, zo1);
  if (M) {
    const vorher = auf(M, qu1);
    if (Math.hypot(vorher[0] - zu1[0], vorher[1] - zu1[1]) < STARR) {
      male(kennung, { quelle: [qo0, qu0, qu1, qo1], ziel: [zo0, zu0, zu1, zo1], innen: [vorn, false, hinten, false], M });
      return;
    }
    male(kennung + 1, { quelle: [qo0, qu0, qo1], ziel: [zo0, zu0, zo1], innen: [vorn, true, false], M });
  }
  const N = affin(qu0, qu1, qo1, zu0, zu1, zo1);
  if (N) male(kennung + 2, { quelle: [qu0, qu1, qo1], ziel: [zu0, zu1, zo1], innen: [false, hinten, true], M: N });
}

/** Wie weit (Zielpixel) die vierte Ecke einer langen Scheibe von der affinen Abbildung der drei anderen abweicht (kurze: 0). */
function kruemmung(q0: Grenze, q1: Grenze, z0: Grenze, z1: Grenze, mindestens: number): number {
  const kante = (a: Punkt, b: Punkt): number => Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (Math.min(kante(z0[0], z1[0]), kante(z0[1], z1[1])) < 2 * mindestens) return 0;
  const M = affin(q0[0], q0[1], q1[0], z0[0], z0[1], z1[0]);
  if (!M) return Infinity;
  const p = auf(M, q1[1]);
  return Math.hypot(p[0] - z1[1][0], p[1] - z1[1][1]);
}

/** Grenze in der Mitte zwischen Scheibengrenze k und k+1: Ruhelage halbiert, Lage gemittelt aus den Gewichten beider Grenzen. */
function mittelgrenze(lage: Hautlage, k: number, versatz: Punkt): { q: Grenze; z: Grenze } {
  const a = lage.netz[k]!, b = lage.netz[k + 1]!, qa = lage.Q[k]!, qb = lage.Q[k + 1]!;
  const halb = (p: Punkt, q: Punkt): Punkt => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const ziel = (p: Punkt): Punkt => {
    const m = auf(lage.P, halb(eckeInStellung(lage.l, a, p), eckeInStellung(lage.l, b, p)));
    return [m[0] - versatz[0], m[1] - versatz[1]];
  };
  return { q: [halb(qa[0], qb[0]), halb(qa[1], qb[1])], z: [ziel(halb(a.oben, b.oben)), ziel(halb(a.unten, b.unten))] };
}

/** Nimmt ein Stück entgegen. */
type Stueckmaler = (kennung: number, s: Stueck) => void;
/** Kennungen je Scheibe: ganz, vordere und hintere Hälfte mit je drei Formen (Viereck, zwei Dreiecke). */
const FORMEN = 3, KENNUNGEN = 3 * FORMEN;

/** Zerlegt die verformte Haut in ihre Stücke, in Zeichenreihenfolge; `versatz` wird von allen Zielpunkten abgezogen. */
function hautZerlegen(lage: Hautlage, versatz: Punkt, male: Stueckmaler): void {
  const { Q } = lage;
  const Z = lage.Z.map(([o, u]): Grenze => [[o[0] - versatz[0], o[1] - versatz[1]], [u[0] - versatz[0], u[1] - versatz[1]]]);
  for (let k = 0; k + 1 < Q.length; k++) {
    const vorn = k > 0, hinten = k + 2 < Q.length;
    if (kruemmung(Q[k]!, Q[k + 1]!, Z[k]!, Z[k + 1]!, lage.mindestens) < KNICK) {
      scheibeZeichnen(male, k * KENNUNGEN, Q[k]!, Q[k + 1]!, Z[k]!, Z[k + 1]!, vorn, hinten);
      continue;
    }
    const m = mittelgrenze(lage, k, versatz);
    scheibeZeichnen(male, k * KENNUNGEN + FORMEN, Q[k]!, m.q, Z[k]!, m.z, vorn, true);
    scheibeZeichnen(male, k * KENNUNGEN + 2 * FORMEN, m.q, Q[k + 1]!, m.z, Z[k + 1]!, true, hinten);
  }
}

/** Stücke je Haut und Maßstab, auf dem gemeinsamen Bogen ihrer Figur. */
const stueckvorrat = new Massstabsvorrat<Hautbild, { bogen: Bogen; stuecke: Stuecke }>();

/**
 * Bereitet eine verformte Haut für viele Bilder in einem Maßstab vor und liefert, was sie malt (die Transformation des
 * Kontexts wird dabei überschrieben und wiederhergestellt).
 */
function hautBereiten(lage: Hautlage, versatz: Punkt, bogen: Bogen): (ctx: CanvasRenderingContext2D) => void {
  const { stuecke } = stueckvorrat.hole(lage.haut, lage.sk, (sk) => ({ bogen, stuecke: new Stuecke(lage.haut.bild, sk, bogen) }), (v) => v.bogen === bogen);
  const liste: Teilstueck[] = [];
  hautZerlegen(lage, versatz, (kennung, s) => liste.push({ kennung, s }));
  stuecke.bereiten(liste);
  return (ctx) => {
    ctx.save();
    stuecke.zeichnen(ctx, liste);
    ctx.restore();
  };
}

/** Bogen der Hautstücke einer Figur (`schluessel`) in einem Maßstab. */
const stueckbogen = (schluessel: object, lagen: readonly Hautlage[]): Bogen =>
  stueckboegen.hole(schluessel, lagen[0]!.sk, () => new Bogen(STUECKPLATZ * lagen.reduce((s, { haut }) => s + haut.bild.width * haut.bild.height, 0)));

/**
 * Ein starres Bild unter der Haut (Rückenkamm): Ausschnitt `sx, sy, b, h` von `bild`; `M` bildet dessen Pixel (ab der
 * Ecke des Ausschnitts) auf die Welt in der Stellung ab.
 */
export interface Unterlage {
  bild: HTMLCanvasElement;
  sx: number;
  sy: number;
  b: number;
  h: number;
  M: Mat;
}

/** Zeichnet die Unterlagen mit der Abbildung Welt → Pixel `P`, um `versatz` verschoben. */
function unterlagenZeichnen(ctx: CanvasRenderingContext2D, unter: readonly Unterlage[], P: Mat, versatz: Punkt): void {
  if (unter.length === 0) return;
  ctx.save();
  for (const u of unter) {
    const C = mal(P, u.M);
    ctx.setTransform(C[0], C[1], C[2], C[3], C[4] - versatz[0], C[5] - versatz[1]);
    if (u.b > 0 && u.h > 0) ctx.drawImage(u.bild, u.sx, u.sy, u.b, u.h, 0, 0, u.b, u.h);
  }
  ctx.restore();
}

/** Eine Haut samt Unterlagen (Rückenkamm), die mit ihr den Schatten werfen. */
export interface Hautauftrag {
  haut: Hautbild;
  unter: readonly Unterlage[];
}

/** Abbildung Welt → Pixel des Kontexts aus `V` (vor dessen eigener Transformation, wie in `zeichneFigur`). */
function zuPixeln(ctx: CanvasRenderingContext2D, V: Mat): Mat {
  const m = ctx.getTransform();
  return mal([m.a, m.b, m.c, m.d, m.e, m.f], V);
}

/** Kleine Leinwand mit den Schatten je Figur (Schlüssel vom Aufrufer), jedes Bild neu belegt. */
const hautschatten = new WeakMap<object, Hautschatten>();

/** Verkleinerte Fassungen der Hautbilder und Kammblätter für die Schatten: Eintrag n ist n + 1 Mal halbiert. */
const verkleinerungen = new WeakMap<HTMLCanvasElement, HTMLCanvasElement[]>();

/** Das Bild `n` Mal halbiert (in Schritten: Ein großer Sprung ließe Pixel aus, der Schatten flimmerte). */
function verkleinert(bild: HTMLCanvasElement, n: number): HTMLCanvasElement {
  let fertig = verkleinerungen.get(bild);
  if (!fertig) verkleinerungen.set(bild, (fertig = []));
  while (fertig.length < n) fertig.push(halbiert(fertig[fertig.length - 1] ?? bild));
  return n === 0 ? bild : fertig[n - 1]!;
}

/** Kleine Fassungen der Häute je Hautbild und Halbierungen: Ihre Stücke hängen am Hautbild und sollen das Bild überdauern. */
const kleineHaeute = new WeakMap<Hautbild, Map<number, Hautbild>>();

function kleineHaut(haut: Hautbild, n: number): Hautbild {
  let je = kleineHaeute.get(haut);
  if (!je) kleineHaeute.set(haut, (je = new Map()));
  let klein = je.get(n);
  if (!klein) je.set(n, (klein = { bild: verkleinert(haut.bild, n), x: haut.x / 2 ** n, y: haut.y / 2 ** n, netz: haut.netz }));
  return klein;
}

function kleineUnterlage(u: Unterlage, n: number): Unterlage {
  const k = 2 ** n;
  return { bild: verkleinert(u.bild, n), sx: u.sx / k, sy: u.sy / k, b: u.b / k, h: u.h / k, M: mal(u.M, [k, 0, 0, k, 0, 0]) };
}

/** Grenzen einer Haut samt Unterlagen in Pixeln der Abbildung `P` (ganze Pixel). */
function pixelGrenzen(unter: readonly Unterlage[], lage: Hautlage, P: Mat): { x0: number; y0: number; b: number; h: number } {
  const r = leereGrenzen();
  for (const q of lage.Z.flat()) umfasse(r, q);
  for (const u of unter) {
    const C = mal(P, u.M), { b, h } = u;
    for (const q of [[0, 0], [b, 0], [0, h], [b, h]] as const) umfasse(r, auf(C, [q[0], q[1]]));
  }
  const x0 = Math.floor(r.minX) - 1, y0 = Math.floor(r.minY) - 1;
  return { x0, y0, b: Math.ceil(r.maxX) + 1 - x0, h: Math.ceil(r.maxY) + 1 - y0 };
}

/**
 * Bereitet alle Häute einer Figur in einer Stellung vor (`schluessel`: einer je Figur) und liefert je Haut eine Funktion, die
 * sie an ihrer Stelle der Zeichenreihenfolge samt Schatten auf den Kontext malt. Die Schatten entstehen hier in einem
 * Zug (`Hautschatten`), jeder als Ganzes – sonst fiele jede Scheibe auf ihre Nachbarn.
 */
export function haeuteMitSchatten(
  ctx: CanvasRenderingContext2D, schluessel: object, auftraege: readonly Hautauftrag[], l: Loesung, V: Mat, weltZuBild: Mat, schatten: Papierschatten,
): (() => void)[] {
  if (auftraege.length === 0) return [];
  const P = zuPixeln(ctx, V), f = Math.max(1, schatten.weich);
  const klein: Mat = mal([1 / f, 0, 0, 1 / f, 0, 0], P);
  const n = mipIndex(1, zielpixel(klein, weltZuBild)), k = 0.5 ** n;
  const kleinZuBild: Mat = mal([k, 0, 0, k, 0, 0], weltZuBild);
  const mindestens = Math.max(SCHATTENSCHEIBE_MINDESTENS, SCHEIBE_MINDESTENS / f);
  const umrisse = auftraege.map((a) => {
    const unter = a.unter.map((u) => kleineUnterlage(u, n)), lage = hautlage(kleineHaut(a.haut, n), l, klein, kleinZuBild, mindestens);
    return { unter, lage, g: pixelGrenzen(unter, lage, klein) };
  });
  // Regale: nebeneinander, bis eine Reihe etwa so breit ist wie der Kontext, dann eine neue
  const rand = HAUTSCHATTEN_RAND, reihe = ctx.canvas.width / f;
  let x = rand, y = rand, hoehe = 0, breite = 0;
  const plaetze = umrisse.map(({ g }) => {
    if (x > rand && x + g.b > reihe) { x = rand; y += hoehe + 2 * rand; hoehe = 0; }
    const platz = { sx: x, sy: y, ...g };
    breite = Math.max(breite, x + g.b + rand); x += g.b + 2 * rand; hoehe = Math.max(hoehe, g.h);
    return platz;
  });
  let sammlung = hautschatten.get(schluessel);
  if (!sammlung) hautschatten.set(schluessel, (sammlung = new Hautschatten()));
  const fertig = sammlung, sctx = fertig.beginnen(breite, y + hoehe + rand, f);
  const kleinbogen = stueckbogen(fertig, umrisse.map((u) => u.lage));
  const kleine = umrisse.map(({ lage }, i) => {
    const o = plaetze[i]!, versatz: Punkt = [o.x0 - o.sx, o.y0 - o.sy];
    return { versatz, malen: hautBereiten(lage, versatz, kleinbogen) };
  });
  kleine.forEach(({ versatz, malen }, i) => {
    unterlagenZeichnen(sctx, umrisse[i]!.unter, klein, versatz);
    malen(sctx);
  });
  fertig.faerben(schatten);
  const lagen = auftraege.map((a) => hautlage(a.haut, l, P, weltZuBild)), bogen = stueckbogen(schluessel, lagen);
  const haeute = lagen.map((lage) => hautBereiten(lage, [0, 0], bogen));
  return auftraege.map((a, i) => () => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    fertig.setzen(ctx, plaetze[i]!, schatten);
    ctx.restore();
    unterlagenZeichnen(ctx, a.unter, P, [0, 0]);
    haeute[i]!(ctx);
  });
}

/** Haut ohne Schatten unmittelbar auf den Kontext (`V` wie in `hautebenenVorbereiten`). */
export function zeichneHautOhneSchatten(ctx: CanvasRenderingContext2D, a: Hautauftrag, l: Loesung, V: Mat, weltZuBild: Mat): void {
  const P = zuPixeln(ctx, V);
  unterlagenZeichnen(ctx, a.unter, P, [0, 0]);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  hautZerlegen(hautlage(a.haut, l, P, weltZuBild), [0, 0], (_, s) => stueckZeichnen(ctx, a.haut.bild, s));
  ctx.restore();
}
