/**
 * Schnappschüsse der Figur für feste Bilder: Ganzbild (eingepasst, mit Bodenschatten) und Porträt (Kopf und oberer
 * Hals, ohne ferne Glieder). Der Ausschnitt folgt der Lösung – wo Kopf und Hals in der Stellung stehen –, nicht festen
 * Koordinaten; so haben alle Arten, Mischlinge und Jungtiere den Kopf im Bild.
 */
import type { Aussehen } from '@drachen/kern';
import type { Rechteck } from '../geometrie/typen.ts';
import type { Punkt } from '../geometrie/vektor.ts';
import { bogenlaengen } from '../geometrie/kurven.ts';
import { bauen } from '../geometrie/bauen.ts';
import { type BildAusschnitt, type RaumBild, bildRahmen } from '../webgl/bild.ts';
import { bodenschattenGrenzen } from './bodenschatten.ts';
import type { Gliederfigur } from './gliederung.ts';
import { auf, mal } from './matrix.ts';
import { type Papierfigur, type Papierschatten, figurBild, figurGrenzen, zeichneFigur } from './papierfigur.ts';
import type { Loesung } from './stellung.ts';

export interface SchnappschussOptionen {
  /** 'ganz': der ganze Drache mit Bodenschatten; 'portraet': Kopf und oberer Hals. */
  ausschnitt: BildAusschnitt;
  /** Feste Bildgröße in CSS-Pixeln; der Inhalt wird eingepasst (Porträt: der Hals läuft unten aus dem Rahmen). */
  passend: { breite: number; hoehe: number };
  /** Pixeldichte der Bitmap (Standard 1). */
  dichte?: number;
  /** Rand in CSS-Pixeln zwischen Inhalt und Bildkante (Standard 0). */
  rand?: number;
  /** Gesamtschatten wie bei `figurBild` (Standard leicht; null = aus). */
  schatten?: Papierschatten | null;
  /** Ganzbild: Bodenschatten unter Rumpf und Füßen (Standard: ja). Das Porträt hat keinen. */
  bodenschatten?: boolean;
  /** Ganzbild: auf der Unterkante stehend statt mittig eingepasst (`BildOptionen.aufBoden`). */
  aufBoden?: boolean;
}

/** Ferne Beine und Flügel: Sie ragen im Porträt hinter dem Hals hervor und lenken vom Kopf ab. */
function ferneGlieder(g: Gliederfigur): Set<number> {
  const aus = new Set<number>();
  g.teile.forEach((t, i) => { if (t.fern && (t.gruppe === 'bein' || t.gruppe === 'fluegel')) aus.add(i); });
  return aus;
}

/** Kopf (alle Teile der Gruppe Kopf, wie gezeichnet) und oberer Hals in der Stellung (Welt). */
function portraetGrenzen(figur: Papierfigur, l: Loesung): Rechteck {
  const g = figur.glieder, a = g.aussehen, K = g.geo.koerper;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const dazu = (p: Punkt): void => {
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) return;
    minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
  };
  g.teile.forEach((t, i) => {
    const tb = figur.bilder[i]!;
    if (t.gruppe !== 'kopf' || tb.bild.width <= 1) return;
    const M = mal(l.zeichnen[i]!, figur.rasterZuWelt);
    for (const e of [[tb.x, tb.y], [tb.x + tb.bild.width, tb.y], [tb.x, tb.y + tb.bild.height], [tb.x + tb.bild.width, tb.y + tb.bild.height]] as Punkt[]) dazu(auf(M, e));
  });
  // oberer Hals: Mittellinie samt Ober- und Unterkante, wie im Zeichenplan (`portraetGrenzen` dort)
  const bogen = bogenlaengen(K.mitte), laenge = bogen.at(-1) ?? 0;
  const halsStueck = Math.max(a.kopfLaenge * 0.9, a.halsLaenge * 0.7);
  for (let i = K.mitte.length - 1; i >= 0 && laenge - bogen[i]! <= halsStueck; i--) {
    const s = K.s[i]!, m = K.mitte[i]!, n = K.norm[i]!, lage = l.lage[g.stelleTeil[i]!]!;
    const ro = s[2] * s[3] * 1.1, ru = s[2] * s[4] * 1.04;
    dazu(auf(lage, [m[0] + n[0] * ro, m[1] + n[1] * ro]));
    dazu(auf(lage, [m[0] - n[0] * ru, m[1] - n[1] * ru]));
  }
  return Number.isFinite(minX) ? { minX, minY, maxX, maxY } : figurGrenzen(figur, [l]);
}

/** Luft um den Porträtausschnitt: 6 % der längeren Seite, wie im Zeichenplan. */
function mitLuft(r: Rechteck): Rechteck {
  const m = Math.max(r.maxX - r.minX, r.maxY - r.minY) * 0.06;
  return { minX: r.minX - m, minY: r.minY - m, maxX: r.maxX + m, maxY: r.maxY + m };
}

/** Kantenlänge (Pixel) der kleinen Probe, aus der `deckendeGrenzen` den gezeichneten Umriss liest. */
const PROBE = 320;

/**
 * Grenzen dessen, was tatsächlich deckt (Welt): Die Teilbilder haben durchsichtige Ränder, ihre Ecken (`figurGrenzen`)
 * rahmen die Figur zu weit. Eine kleine Probe ohne Schatten zeigt den Umriss auf etwa ein Probenpixel genau.
 */
function deckendeGrenzen(figur: Papierfigur, l: Loesung, ohne: ReadonlySet<number> | undefined): Rechteck {
  const g = figurGrenzen(figur, [l]);
  const s = PROBE / Math.max(1e-6, g.maxX - g.minX, g.maxY - g.minY);
  const b = Math.max(1, Math.ceil((g.maxX - g.minX) * s)), h = Math.max(1, Math.ceil((g.maxY - g.minY) * s));
  const c = document.createElement('canvas');
  c.width = b;
  c.height = h;
  // ohne `willReadFrequently`: Eine Leinwand im Hauptspeicher müsste jedes Teilbild erst aus dem Grafikspeicher holen
  const ctx = c.getContext('2d');
  if (!ctx) return g;
  zeichneFigur(ctx, figur, l, { abbildung: [s, 0, 0, -s, -g.minX * s, g.maxY * s], schatten: null, ...(ohne ? { ohne } : {}) });
  const a = ctx.getImageData(0, 0, b, h).data;
  let x0 = b, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < b; x++) {
      if (a[(y * b + x) * 4 + 3]! <= 8) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return g;
  // ein Probenpixel Luft je Seite
  return { minX: g.minX + (x0 - 1) / s, maxX: g.minX + (x1 + 2) / s, maxY: g.maxY - (y0 - 1) / s, minY: g.maxY - (y1 + 2) / s };
}

function geschnitten(a: Rechteck, b: Rechteck): Rechteck {
  const r = { minX: Math.max(a.minX, b.minX), minY: Math.max(a.minY, b.minY), maxX: Math.min(a.maxX, b.maxX), maxY: Math.min(a.maxY, b.maxY) };
  return r.minX < r.maxX && r.minY < r.maxY ? r : a;
}

function vereinigt(a: Rechteck, b: Rechteck | null): Rechteck {
  return b ? { minX: Math.min(a.minX, b.minX), minY: Math.min(a.minY, b.minY), maxX: Math.max(a.maxX, b.maxX), maxY: Math.max(a.maxY, b.maxY) } : a;
}

/**
 * Festes Bild der Figur in einer Stellung, in fester Größe: Ganzbild (mittig eingepasst, mit Bodenschatten) oder
 * Porträt (Kopf oben, Hals läuft unten aus dem Rahmen, ferne Glieder ausgeblendet). Platzierungsdaten wie `figurBild`.
 */
export function figurSchnappschuss(figur: Papierfigur, l: Loesung, o: SchnappschussOptionen): RaumBild {
  const portraet = o.ausschnitt === 'portraet', boden = !portraet && o.bodenschatten !== false;
  const ohne = portraet ? ferneGlieder(figur.glieder) : undefined;
  const deckend = deckendeGrenzen(figur, l, ohne);
  const inhalt = portraet ? mitLuft(geschnitten(portraetGrenzen(figur, l), deckend)) : vereinigt(deckend, boden ? bodenschattenGrenzen(figur.glieder, l) : null);
  const rahmen = bildRahmen(inhalt, {
    ausschnitt: o.ausschnitt, passend: o.passend, fest: true, rand: o.rand ?? 0, dichte: o.dichte ?? 1, aufBoden: o.aufBoden ?? false,
  });
  return figurBild(figur, l, {
    massstab: rahmen.massstab, dichte: rahmen.dichte, rand: 0, grenzen: rahmen.welt,
    bodenschatten: boden, ...(ohne ? { ohne } : {}),
    ...(o.schatten !== undefined ? { schatten: o.schatten } : {}),
  });
}

/**
 * Umriss des Drachen (Welt), geschätzt aus der Geometrie, bevor es die Figur gibt: das ganze Tier in der Haltung bzw.
 * beim Porträt Kopf samt Hörnern und ein Stück Hals darunter. Für Maßstab und Auflösungsstufe; die Stufen sind grob,
 * kleine Abweichungen zum späteren Rahmen der Figur ändern sie nicht.
 */
export function umrissGeschaetzt(aussehen: Aussehen, o: { haltung?: 'stehend' | 'fliegend'; ausschnitt?: BildAusschnitt } = {}): Rechteck {
  const geo = bauen(aussehen, { pose: o.haltung ?? 'stehend' });
  if (o.ausschnitt !== 'portraet') return geo.bbox;
  const punkte = [...geo.kopf.umriss, ...geo.hoerner.nah.umrisse.flat(), ...geo.hoerner.fern.umrisse.flat()];
  const xs = punkte.map((p) => p[0]), ys = punkte.map((p) => p[1]);
  const r = { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
  if (![r.minX, r.maxX, r.minY, r.maxY].every(Number.isFinite)) return geo.bbox;
  // ein Stück Hals unter dem Kopf, wie im Porträt der Figur
  const hals = Math.max(aussehen.kopfLaenge * 0.9, aussehen.halsLaenge * 0.7) * 0.5;
  const rand = Math.max(r.maxX - r.minX, r.maxY - r.minY) * 0.06;
  return { minX: r.minX - rand, maxX: r.maxX + rand, minY: r.minY - hals - rand, maxY: r.maxY + rand };
}

/**
 * Maßstab (CSS-Pixel je Welt-Einheit), in dem ein Schnappschuss etwa erscheinen wird – aus `umrissGeschaetzt`, bevor es
 * die Figur gibt. Daraus folgt die Auflösungsstufe der Figur (`figurAufloesung(…, 'bild')`).
 */
export function schnappschussMassstab(aussehen: Aussehen, o: Pick<SchnappschussOptionen, 'ausschnitt' | 'passend' | 'rand'>): number {
  return bildRahmen(umrissGeschaetzt(aussehen, { ausschnitt: o.ausschnitt }), { ausschnitt: o.ausschnitt, passend: o.passend, fest: true, rand: o.rand ?? 0 }).massstab;
}
