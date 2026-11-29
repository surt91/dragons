/**
 * Geometrie der Bühne (rein, testbar): Skalierung mit Letterbox, Panorama, Treffertest über Polygon und Alphamaske,
 * Lage der Objekte und ein stabiler Zufallswert je Schlüssel.
 */
import { bild } from './bilder.ts';
import type { Beschriftung, DrachenObjekt, EiObjekt, Objekt, Polygon, Punkt } from './typen.ts';
import { BUEHNE } from './typen.ts';

// ------------------------------------------------------------------ Skalierung

export interface Einpassung {
  /** Faktor Bühnenpixel → CSS-Pixel. */
  readonly skala: number;
  /** Lage der linken oberen Ecke im verfügbaren Bereich (Letterbox). */
  readonly links: number;
  readonly oben: number;
}

/** Passt eine Fläche `inhalt` als Ganzes in `verfuegbar` ein (Seitenverhältnis bleibt, Rest wird Letterbox). */
export function einpassen(verfuegbarB: number, verfuegbarH: number, inhaltB: number, inhaltH: number): Einpassung {
  if (!(verfuegbarB > 0 && verfuegbarH > 0 && inhaltB > 0 && inhaltH > 0)) return { skala: 1, links: 0, oben: 0 };
  const skala = Math.min(verfuegbarB / inhaltB, verfuegbarH / inhaltH);
  return { skala, links: (verfuegbarB - inhaltB * skala) / 2, oben: (verfuegbarH - inhaltH * skala) / 2 };
}

/** Bildschirmpunkt (relativ zur Bühne, CSS-Pixel) → Weltpunkt (Bühnenpixel inklusive Panorama-Blick). */
export function buehnenPunkt(px: number, py: number, skala: number, blick: number): Punkt {
  return [px / skala + blick, py / skala];
}

// ------------------------------------------------------------------ Panorama

/** Größter Blick (Scrollstellung) eines Raums der Breite `breite`. */
export function maxBlick(breite: number): number {
  return Math.max(0, breite - BUEHNE.breite);
}

export function begrenzeBlick(blick: number, breite: number): number {
  return Math.min(Math.max(0, blick), maxBlick(breite));
}

/** Rand-Scrollen: −1 links, 1 rechts, 0 sonst (Randbreite in Bühnenpixeln). */
export function randRichtung(x: number, breite: number, rand = 70): -1 | 0 | 1 {
  if (breite <= BUEHNE.breite) return 0;
  if (x < rand) return -1;
  if (x > BUEHNE.breite - rand) return 1;
  return 0;
}

/** Blick, bei dem ein Weltbereich [x0, x1] sichtbar ist (z. B. fokussierter Hotspot); bleibt, wenn schon sichtbar. */
export function blickFuer(blick: number, x0: number, x1: number, breite: number, rand = 120): number {
  if (x0 >= blick + rand && x1 <= blick + BUEHNE.breite - rand) return begrenzeBlick(blick, breite);
  const mitte = (x0 + x1) / 2;
  return begrenzeBlick(mitte - BUEHNE.breite / 2, breite);
}

// ------------------------------------------------------------------ Treffertest

/** Punkt im Polygon (Strahlverfahren, gerade-ungerade). */
export function imPolygon(punkte: Polygon, x: number, y: number): boolean {
  let drin = false;
  for (let i = 0, j = punkte.length - 1; i < punkte.length; j = i++) {
    const [xi, yi] = punkte[i]!;
    const [xj, yj] = punkte[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin;
  }
  return drin;
}

export function polygonRahmen(punkte: Polygon): Rechteck {
  const xs = punkte.map((p) => p[0]), ys = punkte.map((p) => p[1]);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

export const rechteck = (x0: number, y0: number, x1: number, y1: number): Polygon => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

export interface Rechteck {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

/** Alphamaske in geringer Auflösung (Werte 0–255, zeilenweise). */
export interface Alphamaske {
  readonly w: number;
  readonly h: number;
  readonly a: Uint8Array;
}

/** Trifft (x, y) den Rahmen und – falls vorhanden – einen deckenden Teil der Maske? */
export function trifftMaske(r: Rechteck, maske: Alphamaske | null | undefined, x: number, y: number, schwelle = 60): boolean {
  if (x < r.x0 || y < r.y0 || x >= r.x1 || y >= r.y1) return false;
  if (!maske) return true;
  const mx = Math.min(maske.w - 1, Math.floor(((x - r.x0) / (r.x1 - r.x0)) * maske.w));
  const my = Math.min(maske.h - 1, Math.floor(((y - r.y0) / (r.y1 - r.y0)) * maske.h));
  return (maske.a[my * maske.w + mx] ?? 0) > schwelle;
}

/** Lage einer gerenderten Figur auf der Bühne (für Treffertest und Tastaturbedienung). */
export interface Lage {
  readonly rahmen: Rechteck;
  readonly maske: Alphamaske | null;
  readonly gespiegelt: boolean;
  /** Begrenzung samt Schatten-Ebene (Editor). */
  readonly umfang?: Rechteck;
}

/** Ein Treffer-Kandidat der Bühne: Rahmen, optionale Maske, Zeichenreihenfolge. */
export interface TrefferZiel<T> {
  readonly ziel: T;
  readonly rahmen: Rechteck;
  readonly maske?: Alphamaske | null;
  /** Gespiegelt gezeichnet: Maske waagrecht spiegeln. */
  readonly gespiegelt?: boolean;
  readonly z: number;
}

/**
 * Oberster Treffer: zuerst Objekte (höchstes z zuerst, Alphamaske), dann Flächen (zuletzt angelegte zuerst).
 * Prioritätsmasken (`masken`), die den Punkt enthalten, verdecken alle Objekte mit `z <= maskenZ(m)` (genau wie
 * die DOM-Reihenfolge der Bühne: Masken liegen nach den Objekten bei `2 · maskenZ + 1`).
 */
export function sucheTreffer<O, F>(
  objekte: readonly TrefferZiel<O>[], flaechen: readonly { ziel: F; punkte: Polygon }[], x: number, y: number,
  masken: readonly Polygon[] = [],
): { art: 'objekt'; ziel: O } | { art: 'flaeche'; ziel: F } | null {
  let verdecktBisZ = -Infinity;
  for (const m of masken) {
    if (imPolygon(m, x, y)) verdecktBisZ = Math.max(verdecktBisZ, maskenZ(m));
  }
  const sortiert = [...objekte].sort((a, b) => b.z - a.z);
  for (const o of sortiert) {
    if (o.z <= verdecktBisZ) break;
    const px = o.gespiegelt ? o.rahmen.x1 - (x - o.rahmen.x0) - 1e-6 : x;
    if (trifftMaske(o.rahmen, o.maske, px, y)) return { art: 'objekt', ziel: o.ziel };
  }
  for (let i = flaechen.length - 1; i >= 0; i--) {
    const f = flaechen[i]!;
    if (imPolygon(f.punkte, x, y)) return { art: 'flaeche', ziel: f.ziel };
  }
  return null;
}

// ------------------------------------------------------------------ Lage der Objekte

/**
 * Rahmen eines Bild- oder Requisit-Objekts auf der Bühne (Fußpunkt auf dem Anker). Drachen und Eier hängen von der
 * gerenderten Bitmap ab (Bodenpunkt) und werden in der Bühne berechnet, siehe `drachenRahmen`.
 */
export function objektRahmen(o: Objekt): Rechteck | null {
  if (o.art === 'requisit') return { x0: o.x - o.b / 2, y0: o.y - o.h, x1: o.x + o.b / 2, y1: o.y };
  if (o.art !== 'bild') return null;
  const e = bild(o.bild);
  const b = o.b ?? (o.h !== undefined ? (o.h * e.breite) / e.hoehe : e.breite);
  const h = o.h ?? (b * e.hoehe) / e.breite;
  const [fu, fv] = e.fuss ?? [0.5, 1];
  const u = o.spiegeln ? 1 - fu : fu;
  return { x0: o.x - u * b, y0: o.y - fv * h, x1: o.x - u * b + b, y1: o.y - fv * h + h };
}

/** Breite (Bühnenpixel) einer Figur, deren Bild noch fehlt. */
const GESCHAETZTE_BREITE = { drache: 260, ei: 60 } as const satisfies Record<(DrachenObjekt | EiObjekt)['art'], number>;

/**
 * Geschätzter Rahmen eines Drachen oder Eis, solange sein Bild fehlt (noch nicht gezeichnet oder ohne Grafik):
 * Fußpunkt auf dem Anker, Größe eines mittleren Tiers bzw. Eis.
 */
export function figurRahmenGeschaetzt(o: DrachenObjekt | EiObjekt): Rechteck {
  const b = GESCHAETZTE_BREITE[o.art];
  return { x0: o.x - b / 2, y0: o.y - b * 0.6, x1: o.x + b / 2, y1: o.y };
}

/** Rahmen einer gerenderten Bitmap mit Bodenpunkt `boden` (CSS-Pixel der Bitmap) auf dem Anker (x, y). */
export function drachenRahmen(x: number, y: number, breite: number, hoehe: number, boden: Punkt, spiegeln = false): Rechteck {
  const bx = spiegeln ? breite - boden[0] : boden[0];
  return { x0: x - bx, y0: y - boden[1], x1: x - bx + breite, y1: y - boden[1] + hoehe };
}

/**
 * Verschiebt einen Rahmen waagrecht in die Grenzen [g0, g1] (Drache in seiner Box); ist er breiter als die Grenzen,
 * steht er mittig darin.
 */
export function inGrenzen(r: Rechteck, g?: readonly [number, number]): Rechteck {
  if (!g) return r;
  const [g0, g1] = g;
  let dx = 0;
  if (r.x1 - r.x0 >= g1 - g0) dx = (g0 + g1) / 2 - (r.x0 + r.x1) / 2;
  else if (r.x0 < g0) dx = g0 - r.x0;
  else if (r.x1 > g1) dx = g1 - r.x1;
  return dx ? { ...r, x0: r.x0 + dx, x1: r.x1 + dx } : r;
}

/**
 * Boxtür: CSS-`clip-path` (Polygon in Pixeln des Objektrahmens `r`), der verbirgt, was unter der Türkante liegt – mit
 * Halsbreite nur einen Streifen um den Hals (die Pose zeichnet Hals und Kopf; beim Fressen hängt der Kopf vor der Tür
 * und bleibt sichtbar), ohne Halsbreite (Platzhalter) die ganze Türbreite. `halsX` ist die Bühnen-x der Türkante im
 * Bild. Liegt nichts unter der Kante, gibt es keinen Ausschnitt.
 */
export function tuerAusschnitt(
  r: Rechteck, t: { readonly kante: number; readonly tuer: readonly [number, number] }, halsX: number, halsBreite: number | null,
): string | undefined {
  const w = r.x1 - r.x0, h = r.y1 - r.y0;
  const k = Math.max(0, t.kante - r.y0);
  if (k >= h - 0.5) return undefined;
  const [a, b] = halsBreite !== null ? [halsX - halsBreite * 0.75, halsX + halsBreite * 0.75] : t.tuer;
  const x0 = Math.max(0, a - r.x0), x1 = Math.min(w, b - r.x0);
  if (x1 <= x0) return undefined;
  const px = (v: number): string => `${Math.round(v * 10) / 10}px`;
  return `polygon(0px 0px, ${px(w)} 0px, ${px(w)} ${px(h)}, ${px(x1)} ${px(h)}, ${px(x1)} ${px(k)}, ${px(x0)} ${px(k)}, ${px(x0)} ${px(h)}, 0px ${px(h)})`;
}

/** Zeichenbreite (in em) und Faktor der hervorgehobenen Zeile je Schrift (Fraunces; Druck in Großbuchstaben). */
const SCHRIFT_MASS: Readonly<Record<Beschriftung['schrift'], { zeichen: number; gross: number }>> = {
  kreide: { zeichen: 0.56, gross: 1.35 },
  tinte: { zeichen: 0.55, gross: 1.35 },
  druck: { zeichen: 0.78, gross: 1.12 },
  gravur: { zeichen: 0.66, gross: 1.25 },
};

/**
 * Grundschriftgröße (Bühnenpixel) einer Beschriftung in einer Fläche `fb` × `fh`: nach der Zeilenzahl, höchstens
 * ein Sechstel der Breite, und so klein, dass die längste Zeile (auch ein langer Name) ohne Umbruch hineinpasst.
 */
export function beschriftungGroesse(t: Beschriftung, fb: number, fh: number): number {
  const mass = SCHRIFT_MASS[t.schrift];
  let g = Math.min(fh / (t.zeilen.length + 0.8), fb / 6.5);
  for (const z of t.zeilen) {
    const em = z.groesse ?? (z.gross ? mass.gross : 1);
    g = Math.min(g, fb / (Math.max(1, z.text.length) * mass.zeichen * em));
  }
  return g;
}

/** Zeichenreihenfolge eines Objekts. */
export const objektZ = (o: Pick<Objekt, 'y' | 'z'>): number => Math.round(o.z ?? o.y);

/** Zeichenreihenfolge einer Prioritätsmaske: ihr unterster Punkt (liegt vor allem, was weiter oben steht). */
export function maskenZ(p: Polygon): number {
  return Math.round(Math.max(...p.map((q) => q[1])));
}

// ------------------------------------------------------------------ Stabiler Zufall

/** Stabiler Wert in [0, 1) aus einem Schlüssel (FNV-1a) – z. B. Pose je Drache und Woche, ohne Flackern. */
export function stabilerWert(schluessel: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < schluessel.length; i++) {
    h ^= schluessel.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  // etwas nachmischen, damit ähnliche Schlüssel nicht ähnliche Werte liefern
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d) >>> 0;
  h ^= h >>> 12;
  return (h >>> 0) / 4294967296;
}
