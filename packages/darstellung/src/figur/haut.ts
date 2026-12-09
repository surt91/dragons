/**
 * Leibhaut: Schwanz, Rumpf und Hals werden nicht als Kette starrer Papierteile gezeichnet, sondern als **ein** Bild der
 * Leibebene in Ruhelage, das entlang der Mittellinie in Scheiben geteilt und weich verformt wird (2D-Skinning,
 * Taskliste Leibhaut). Jede Ecke einer Scheibengrenze hängt an zwei benachbarten Leibgliedern; an jeder Gliedgrenze
 * wird über etwa einen halben Leibdurchmesser vom einen zum anderen übergeblendet. Stellungen, Bewegungen und `loese`
 * bleiben unverändert: Die Haut liest nur die Matrizen der Leibglieder.
 *
 * Das Netz (`hautnetz`) ist rein und wird einmal je Figur berechnet; gezeichnet wird in 2D (`hautebenenVorbereiten`): je Scheibe
 * (bzw. je Dreieck, wo die Scheibe nicht starr bleibt) eine Clip-Fläche und das Hautbild mit der affinen Abbildung, die
 * die Ecken der Ruhelage genau auf ihre Lage in der Stellung bringt. Benachbarte Scheiben teilen sich die Ecken und
 * stoßen deshalb ohne Lücke an; gegen feine Linien der Kantenglättung überlappen sie um einen Bruchteil eines Pixels.
 */
import { bogenlaengen } from '../geometrie/kurven.ts';
import type { Rechteck } from '../geometrie/typen.ts';
import type { Punkt } from '../geometrie/vektor.ts';
import type { Gliederfigur, Leibhaut } from './gliederung.ts';
import { type Mat, auf, dreheUm, mal } from './matrix.ts';
import type { Loesung } from './stellung.ts';

/** Ungefähre Anzahl der Scheiben je Leib. */
export const HAUT_SCHEIBEN = 50;
/** Breite der Überblendung an einer Gliedgrenze als Anteil des Leibdurchmessers dort. */
const UEBERBLENDUNG = 0.5;
/** Anteile der Scheiben: auf die Überblendungen, nach Länge und nach Krümmung der Mittellinie in Ruhe. */
const ANTEIL = { grenzen: 0.4, laenge: 0.3, kruemmung: 0.3 } as const;
/** Rand (Welt, als Vielfaches der Statur) um den gezeichneten Umriss, damit die Scheiben ihn sicher decken. */
export const RAND = 1.5;
/** Überlappung der Clip-Flächen in Zielpixeln (gegen Antialias-Linien zwischen den Scheiben). */
const UEBERLAPPUNG = 0.6;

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
export function hautnetz(g: Gliederfigur, scheiben = HAUT_SCHEIBEN): HautEcke[] {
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
  const r = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const p of hautInStellung(netz, l).flat()) {
    r.minX = Math.min(r.minX, p[0]); r.maxX = Math.max(r.maxX, p[0]); r.minY = Math.min(r.minY, p[1]); r.maxY = Math.max(r.maxY, p[1]);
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

/** Vieleck um `um` Pixel vom Schwerpunkt weg aufgeweitet. */
function aufgeweitet(p: readonly Punkt[], um: number): Punkt[] {
  const cx = p.reduce((a, q) => a + q[0], 0) / p.length, cy = p.reduce((a, q) => a + q[1], 0) / p.length;
  return p.map((q) => {
    const dx = q[0] - cx, dy = q[1] - cy, l = Math.hypot(dx, dy) || 1;
    return [q[0] + (dx / l) * um, q[1] + (dy / l) * um];
  });
}

/** Ein Stück der Haut: Clip-Fläche (Ziel) und Ausschnitt des Hautbildes mit der Abbildung Bild → Ziel. */
function stueckZeichnen(ctx: CanvasRenderingContext2D, bild: HTMLCanvasElement, quelle: readonly Punkt[], ziel: readonly Punkt[], M: Mat): void {
  const flaeche = aufgeweitet(ziel, UEBERLAPPUNG);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const q of quelle) {
    x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]);
  }
  x0 = Math.max(0, Math.floor(x0) - 2); y0 = Math.max(0, Math.floor(y0) - 2);
  x1 = Math.min(bild.width, Math.ceil(x1) + 2); y1 = Math.min(bild.height, Math.ceil(y1) + 2);
  if (x1 <= x0 || y1 <= y0) return;
  ctx.save();
  ctx.beginPath();
  flaeche.forEach((q, k) => (k === 0 ? ctx.moveTo(q[0], q[1]) : ctx.lineTo(q[0], q[1])));
  ctx.closePath();
  ctx.clip();
  ctx.setTransform(M[0], M[1], M[2], M[3], M[4], M[5]);
  ctx.drawImage(bild, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
  ctx.restore();
}

/** Abweichung (Pixel), unter der eine Scheibe als starr gilt und in einem Stück gezeichnet wird. */
const STARR = 0.25;

/**
 * Kürzeste Scheibe in Zielpixeln: Bei kleinem Maßstab (Feldrennen, Ställe) fallen Scheibengrenzen weg, die näher
 * beieinander lägen (L5, Leistung: jede Scheibe kostet ein bis zwei Clip-Flächen). Die Bogenhöhe einer so kurzen
 * Sehne bleibt auch in engen Biegungen unter einem halben Pixel; in großen Bildern bleibt jede Scheibe.
 */
const SCHEIBE_MINDESTENS = 4;

/** Indizes der Scheibengrenzen, die bei `sk` Zielpixeln je Bildpixel bleiben (erste und letzte immer). */
export function ausgeduennt(Q: readonly (readonly [Punkt, Punkt])[], sk: number): number[] {
  const bleibt = [0];
  for (let k = 1; k < Q.length; k++) {
    const [o0, u0] = Q[bleibt[bleibt.length - 1]!]!, [o1, u1] = Q[k]!;
    const d = Math.max(Math.hypot(o1[0] - o0[0], o1[1] - o0[1]), Math.hypot(u1[0] - u0[0], u1[1] - u0[1])) * sk;
    if (d >= SCHEIBE_MINDESTENS || k === Q.length - 1) bleibt.push(k);
  }
  return bleibt;
}

/**
 * Zeichnet die verformte Haut in `ctx`. `P` bildet Welt auf Pixel des Kontexts ab (ohne dessen eigene Transformation,
 * die hier überschrieben wird), `versatz` wird von allen Zielpunkten abgezogen. Ruhelage → Bild: `weltZuBild`.
 */
function hautZeichnen(ctx: CanvasRenderingContext2D, haut: Hautbild, l: Loesung, P: Mat, weltZuBild: Mat, versatz: Punkt): void {
  const ziel = (p: Punkt): Punkt => { const q = auf(P, p); return [q[0] - versatz[0], q[1] - versatz[1]]; };
  const quelle = (p: Punkt): Punkt => { const q = auf(weltZuBild, p); return [q[0] - haut.x, q[1] - haut.y]; };
  // Zielpixel je Bildpixel: hängt nur vom Maßstab ab, nicht von der Stellung – die Auswahl der Scheiben flackert nicht
  const sk = Math.sqrt(Math.abs(P[0] * P[3] - P[1] * P[2]) / Math.abs(weltZuBild[0] * weltZuBild[3] - weltZuBild[1] * weltZuBild[2]));
  const alle = haut.netz.map((e) => [quelle(e.oben), quelle(e.unten)] as const);
  const bleibt = ausgeduennt(alle, sk);
  const Q = bleibt.map((k) => alle[k]!);
  const Z = hautInStellung(bleibt.map((k) => haut.netz[k]!), l).map(([o, u]) => [ziel(o), ziel(u)] as const);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let k = 0; k + 1 < Q.length; k++) {
    const [qo0, qu0] = Q[k]!, [qo1, qu1] = Q[k + 1]!, [zo0, zu0] = Z[k]!, [zo1, zu1] = Z[k + 1]!;
    const M = affin(qo0, qu0, qo1, zo0, zu0, zo1);
    if (M) {
      const vorher = auf(M, qu1);
      if (Math.hypot(vorher[0] - zu1[0], vorher[1] - zu1[1]) < STARR) {
        stueckZeichnen(ctx, haut.bild, [qo0, qu0, qu1, qo1], [zo0, zu0, zu1, zo1], M);
        continue;
      }
      stueckZeichnen(ctx, haut.bild, [qo0, qu0, qo1], [zo0, zu0, zo1], M);
    }
    const N = affin(qu0, qu1, qo1, zu0, zu1, zo1);
    if (N) stueckZeichnen(ctx, haut.bild, [qu0, qu1, qo1], [zu0, zu1, zo1], N);
  }
  ctx.restore();
}

/** Ein starres Bild unter der Haut (Rückenkamm): `M` bildet seine Pixel auf die Welt in der Stellung ab. */
export interface Unterlage {
  bild: CanvasImageSource & { width: number; height: number };
  M: Mat;
}

/** Zeichnet die Unterlagen mit der Abbildung Welt → Pixel `P`, um `versatz` verschoben. */
function unterlagenZeichnen(ctx: CanvasRenderingContext2D, unter: readonly Unterlage[], P: Mat, versatz: Punkt): void {
  if (unter.length === 0) return;
  ctx.save();
  for (const u of unter) {
    const C = mal(P, u.M);
    ctx.setTransform(C[0], C[1], C[2], C[3], C[4] - versatz[0], C[5] - versatz[1]);
    ctx.drawImage(u.bild, 0, 0);
  }
  ctx.restore();
}

/** Schatten wie `Papierschatten` (Zielpixel des Kontexts). */
interface Schatten { farbe: string; weich: number; dx: number; dy: number }

/** Eine Haut, die auf eine Ebene kommt, samt Unterlagen (Rückenkamm), die mit ihr den Schatten werfen. */
export interface Hautauftrag {
  haut: Hautbild;
  unter: readonly Unterlage[];
}

/** Eine fertige Hautebene: Ausschnitt `sx, sy, b, h` der Sammelleinwand, der an `x0, y0` des Kontexts (Pixel) gehört. */
export interface Hautebene {
  leinwand: HTMLCanvasElement;
  sx: number;
  sy: number;
  b: number;
  h: number;
  x0: number;
  y0: number;
}

/** Abstand (Pixel) zwischen den Ausschnitten der Sammelleinwand. */
const FUGE = 2;

/** Sammelleinwand je Figur (Schlüssel vom Aufrufer), jedes Bild neu belegt. */
const sammlungen = new WeakMap<object, HTMLCanvasElement>();

/** Abbildung Welt → Pixel des Kontexts aus `V` (vor dessen eigener Transformation, wie in `zeichneFigur`). */
function zuPixeln(ctx: CanvasRenderingContext2D, V: Mat): Mat {
  const m = ctx.getTransform();
  return mal([m.a, m.b, m.c, m.d, m.e, m.f], V);
}

/** Grenzen einer Haut samt Unterlagen in Zielpixeln, auf die Leinwand des Kontexts beschnitten; null, wenn nichts bleibt. */
function pixelGrenzen(ctx: CanvasRenderingContext2D, a: Hautauftrag, l: Loesung, P: Mat): { x0: number; y0: number; b: number; h: number } | null {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const ecken = hautInStellung(a.haut.netz, l).flat().map((p) => auf(P, p));
  for (const u of a.unter) {
    const C = mal(P, u.M), b = u.bild.width, h = u.bild.height;
    ecken.push(auf(C, [0, 0]), auf(C, [b, 0]), auf(C, [0, h]), auf(C, [b, h]));
  }
  for (const q of ecken) {
    x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]);
  }
  x0 = Math.max(0, Math.floor(x0) - 1); y0 = Math.max(0, Math.floor(y0) - 1);
  x1 = Math.min(ctx.canvas.width, Math.ceil(x1) + 1); y1 = Math.min(ctx.canvas.height, Math.ceil(y1) + 1);
  return x1 > x0 && y1 > y0 ? { x0, y0, b: x1 - x0, h: y1 - y0 } : null;
}

/**
 * Zeichnet alle Häute einer Figur in einer Stellung auf eine gemeinsame Leinwand (`schluessel`: eine je Figur), jede in
 * ihren eigenen Ausschnitt in Zielpixeln; gesetzt werden sie danach einzeln mit `hautebeneSetzen`, jede an ihrer Stelle
 * der Zeichenreihenfolge und mit ihrem eigenen Schatten. Eine Leinwand statt einer je Haut (L5, Leistung): Firefox
 * rechnet den Schatten einer Leinwand, die sich seit dem letzten Setzen geändert hat, teuer neu – je geänderter
 * Leinwand, nicht je Fläche; mit einer Leinwand je Haut fiel die Bildrate im Feldrennen von 60 auf 35 Bilder/s.
 */
export function hautebenenVorbereiten(
  ctx: CanvasRenderingContext2D, schluessel: object, auftraege: readonly Hautauftrag[], l: Loesung, V: Mat, weltZuBild: Mat,
): (Hautebene | null)[] {
  const P = zuPixeln(ctx, V);
  const grenzen = auftraege.map((a) => pixelGrenzen(ctx, a, l, P));
  // Regale: nebeneinander bis zur Breite des Kontexts (bzw. der breitesten Ebene), dann eine neue Reihe
  const reihe = Math.max(ctx.canvas.width, ...grenzen.map((g) => g?.b ?? 0));
  const lage: { sx: number; sy: number }[] = [];
  let x = 0, y = 0, hoehe = 0, breite = 0;
  for (const g of grenzen) {
    if (!g) { lage.push({ sx: 0, sy: 0 }); continue; }
    if (x > 0 && x + g.b > reihe) { x = 0; y += hoehe + FUGE; hoehe = 0; }
    lage.push({ sx: x, sy: y });
    x += g.b + FUGE; hoehe = Math.max(hoehe, g.h); breite = Math.max(breite, x);
  }
  const gesamtH = y + hoehe;
  if (breite === 0) return grenzen.map(() => null);
  let leinwand = sammlungen.get(schluessel);
  if (!leinwand) {
    leinwand = document.createElement('canvas');
    sammlungen.set(schluessel, leinwand);
  }
  if (leinwand.width < breite || leinwand.height < gesamtH) {
    leinwand.width = Math.max(leinwand.width, breite);
    leinwand.height = Math.max(leinwand.height, gesamtH);
  }
  const ectx = leinwand.getContext('2d')!;
  ectx.setTransform(1, 0, 0, 1, 0, 0);
  ectx.clearRect(0, 0, breite, gesamtH);
  return auftraege.map((a, k) => {
    const g = grenzen[k], o = lage[k]!;
    if (!g) return null;
    const versatz: Punkt = [g.x0 - o.sx, g.y0 - o.sy];
    // Nur in den eigenen Ausschnitt: Ragt die Haut über den Kontext hinaus (Ausschnitt beschnitten, etwa im Porträt),
    // fiele der Rest sonst in den Ausschnitt der nächsten Haut und würde mit dieser gesetzt (Kinnlappen, E1).
    ectx.save();
    ectx.beginPath();
    ectx.rect(o.sx, o.sy, g.b, g.h);
    ectx.clip();
    unterlagenZeichnen(ectx, a.unter, P, versatz);
    hautZeichnen(ectx, a.haut, l, P, weltZuBild, versatz);
    ectx.restore();
    return { leinwand, sx: o.sx, sy: o.sy, ...g };
  });
}

/** Setzt eine vorbereitete Hautebene in einem Zug mit Schatten – sonst fiele jede Scheibe auf ihre Nachbarn. */
export function hautebeneSetzen(ctx: CanvasRenderingContext2D, e: Hautebene, schatten: Schatten): void {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.shadowColor = schatten.farbe;
  ctx.shadowBlur = schatten.weich;
  ctx.shadowOffsetX = schatten.dx;
  ctx.shadowOffsetY = schatten.dy;
  ctx.drawImage(e.leinwand, e.sx, e.sy, e.b, e.h, e.x0, e.y0, e.b, e.h);
  ctx.restore();
}

/** Haut ohne Schatten unmittelbar auf den Kontext (`V` wie in `hautebenenVorbereiten`). */
export function zeichneHautOhneSchatten(ctx: CanvasRenderingContext2D, a: Hautauftrag, l: Loesung, V: Mat, weltZuBild: Mat): void {
  const P = zuPixeln(ctx, V);
  unterlagenZeichnen(ctx, a.unter, P, [0, 0]);
  hautZeichnen(ctx, a.haut, l, P, weltZuBild, [0, 0]);
}
