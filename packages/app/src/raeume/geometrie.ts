/**
 * Geometrie der Bühne (rein, testbar): Skalierung mit Letterbox, Panorama, Treffertest über Polygon und Alphamaske,
 * Lage der Objekte und ein stabiler Zufallswert je Schlüssel.
 */
import { bild } from './bilder.ts';
import type { Beschriftung, DrachenObjekt, EiObjekt, Objekt, Polygon, Punkt, Szene } from './typen.ts';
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

/** Acht Richtungen um einen Punkt, für den Umkreis eines Fingers. */
const UMKREIS: readonly Punkt[] = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)]);

/**
 * Treffer eines Fingers: zuerst genau der Punkt, dann der halbe und der ganze Umkreis (`radius` in Bühnenpixeln). Ein Finger
 * deckt mehr ab als eine Mausspitze, und kleine Dinge (Ei, Ball) sind auf dem Tablet nur wenige Millimeter groß. Im
 * Umkreis zählen nur Objekte: Flächen sind groß genug und sollen dem Objekt daneben nichts wegnehmen.
 */
export function sucheTrefferFinger<O, F>(
  objekte: readonly TrefferZiel<O>[], flaechen: readonly { ziel: F; punkte: Polygon }[], x: number, y: number,
  masken: readonly Polygon[], radius: number,
): { art: 'objekt'; ziel: O } | { art: 'flaeche'; ziel: F } | null {
  const genau = sucheTreffer(objekte, flaechen, x, y, masken);
  if (genau?.art === 'objekt') return genau;
  for (const r of [radius / 2, radius]) {
    for (const [dx, dy] of UMKREIS) {
      const nah = sucheTreffer<O, F>(objekte, [], x + dx * r, y + dy * r, masken);
      if (nah) return nah;
    }
  }
  return genau;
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
function beschriftungGroesse(t: Beschriftung, fb: number, fh: number): number {
  const mass = SCHRIFT_MASS[t.schrift];
  let g = Math.min(fh / (t.zeilen.length + 0.8), fb / 6.5);
  for (const z of t.zeilen) {
    const em = z.groesse ?? (z.gross ? mass.gross : 1);
    // Druck setzt große Zeilen in Großbuchstaben („ß“ wird „SS“)
    const text = t.schrift === 'druck' && z.gross ? z.text.toLocaleUpperCase('de') : z.text;
    g = Math.min(g, fb / (Math.max(1, text.length) * mass.zeichen * em));
  }
  return g;
}

/** Kleinste Schrift auf der Bühne in CSS-Pixeln (Auftraggeber 2026-12-26); in Bühnenpixeln: geteilt durch die Skala. */
export const LESEGRENZE = 12;

/** Zeilenhöhe (em) samt Abstand, mit der gesetzte Zeilen in die Fläche passen müssen. */
const ZEILENHOEHE = 1.08;

/** Eine gesetzte Zeile: der Text, wie er auf dem Träger steht, mit seiner Schriftgröße in Bühnenpixeln. */
export interface GesetzteZeile {
  readonly text: string;
  readonly gross: boolean;
  readonly groesse: number;
}

/** Bricht einen Text an Leerzeichen in höchstens `zeilen` Zeilen zu je `zeichen` Zeichen; was nicht passt, endet mit „…“. */
export function umbrochen(text: string, zeichen: number, zeilen: number): string[] {
  const kuerzen = (t: string): string => (t.length <= zeichen ? t : `${t.slice(0, Math.max(1, zeichen - 1)).trimEnd()}…`);
  const fertig: string[] = [];
  let rest = text;
  while (rest.length > zeichen && fertig.length < zeilen - 1) {
    const schnitt = rest.lastIndexOf(' ', zeichen);
    if (schnitt <= 0) break;
    fertig.push(rest.slice(0, schnitt));
    rest = rest.slice(schnitt + 1);
  }
  return [...fertig, kuerzen(rest)];
}

/** Eine einzelne Zeile, am Leerzeichen nahe der Mitte auf zwei verteilt, wenn sie so größer steht (langer Name). */
function verteilt(t: Beschriftung, fb: number, fh: number): Beschriftung {
  const [z, ...weitere] = t.zeilen;
  if (!z || weitere.length) return t;
  const mitte = z.text.length / 2;
  const luecken = [...z.text.matchAll(/ /g)].map((m) => m.index).sort((a, b) => Math.abs(a - mitte) - Math.abs(b - mitte));
  if (luecken[0] === undefined) return t;
  const zwei = { ...t, zeilen: [{ ...z, text: z.text.slice(0, luecken[0]) }, { ...z, text: z.text.slice(luecken[0] + 1) }] };
  return beschriftungGroesse(zwei, fb, fh) > beschriftungGroesse(t, fb, fh) ? zwei : t;
}

/** Setzt die Kurzform ein, wo der volle Text an der Lesegrenze zu breit ist; eine leere Kurzform lässt die Zeile weg. */
function mitKurzform(t: Beschriftung, fb: number, mindestens: number): Beschriftung {
  if (t.zeilen.every((z) => z.kurz === undefined)) return t;
  const zeichen = Math.floor(fb / (SCHRIFT_MASS[t.schrift].zeichen * mindestens));
  return { ...t, zeilen: t.zeilen.map((z) => (z.kurz !== undefined && z.text.length > zeichen ? { ...z, text: z.kurz } : z)).filter((z) => z.text) };
}

/** Bis zu so vielen Zeichen samt „…“ sagt eine gekürzte Zeile nichts mehr („Tra…“). */
const STUMMEL = 4;

/**
 * Setzt eine Beschriftung in eine Fläche `fb` × `fh` (Bühnenpixel): so groß wie möglich (`beschriftungGroesse`), aber
 * keine Zeile unter `mindestens`. Reicht der Platz dafür nicht, werden erst die größeren Zeilen kleiner, dann entfallen
 * Zeilen vom Ende her; eine zu lange Zeile wird umbrochen, solange die Höhe reicht, sonst gekürzt. Bliebe von ihr nur ein
 * Stummel („Wo…“), entfällt sie, solange eine andere Zeile steht. Den vollen Text nennt der Hinweistext des Hotspots. Nur
 * `zierschrift` darf kleiner sein.
 */
export function setzeBeschriftung(beschriftung: Beschriftung, fb: number, fh: number, mindestens: number): GesetzteZeile[] {
  const t = verteilt(mitKurzform(beschriftung, fb, mindestens), fb, fh);
  const mass = SCHRIFT_MASS[t.schrift];
  const g = beschriftungGroesse(t, fb, fh);
  const wunsch = t.zeilen.map((z) => ({ text: z.text, gross: z.gross === true, groesse: g * (z.groesse ?? (z.gross ? mass.gross : 1)) }));
  if (t.zierschrift || wunsch.every((z) => z.groesse >= mindestens)) return wunsch;
  const platz = fh / ZEILENHOEHE;
  const zeilen = wunsch.slice(0, Math.max(1, Math.floor(platz / mindestens))).map((z) => ({ ...z, groesse: Math.max(z.groesse, mindestens) }));
  const summe = zeilen.reduce((n, z) => n + z.groesse, 0);
  const ueber = summe - zeilen.length * mindestens;
  const anteil = summe > platz && ueber > 0 ? Math.max(0, (platz - zeilen.length * mindestens) / ueber) : 1;
  let frei = Math.max(0, platz - zeilen.length * mindestens - ueber * anteil);
  const gesetzt = zeilen.map((z) => {
    const groesse = mindestens + (z.groesse - mindestens) * anteil;
    const teile = umbrochen(z.text, Math.floor(fb / (mass.zeichen * groesse)), 1 + Math.floor(frei / groesse));
    frei -= (teile.length - 1) * groesse;
    const stummel = teile.some((text) => text.length <= STUMMEL && text.endsWith('…') && !z.text.endsWith('…'));
    return { stummel, teile: teile.map((text) => ({ text, gross: z.gross, groesse })) };
  });
  const lesbar = gesetzt.filter((z) => !z.stummel);
  return (lesbar.length ? lesbar : gesetzt).flatMap((z) => z.teile);
}

/** Schrittweite, in der Träger wachsen. */
const WACHSTUM = 0.05;

/**
 * Vergrößert die Träger mit `waechstBis` um den kleinsten gemeinsamen Faktor, bei dem an der Lesegrenze keine ihrer
 * Beschriftungen gekürzt wird. Sie behalten ihren Fußpunkt. Reicht der Platz ohnehin, bleibt die Szene dieselbe.
 */
export function mitLesbarenTraegern(szene: Szene, mindestens: number): Szene {
  let faktor = 1;
  for (const o of szene.objekte) {
    const t = o.art === 'bild' ? o.beschriftung : undefined;
    const r = t?.waechstBis ? objektRahmen(o) : null;
    if (!t?.waechstBis || !r) continue;
    const [fb, fh] = [(t.flaeche[2] - t.flaeche[0]) * (r.x1 - r.x0), (t.flaeche[3] - t.flaeche[1]) * (r.y1 - r.y0)];
    const ganz = t.zeilen.map((z) => z.text).join(' ');
    while (faktor < t.waechstBis && setzeBeschriftung(t, fb * faktor, fh * faktor, mindestens).map((z) => z.text).join(' ') !== ganz) {
      faktor = Math.min(t.waechstBis, faktor + WACHSTUM);
    }
  }
  if (faktor === 1) return szene;
  return {
    ...szene,
    objekte: szene.objekte.map((o) => (o.art !== 'bild' || !o.beschriftung?.waechstBis ? o
      : { ...o, ...(o.b !== undefined ? { b: o.b * faktor } : {}), ...(o.h !== undefined ? { h: o.h * faktor } : {}) })),
  };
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
