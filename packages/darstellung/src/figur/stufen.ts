/**
 * Auflösungsstufen der Papierfigur (E2). Die Teile einer Figur entstehen nicht in beliebiger Auflösung, sondern in
 * Stufen im Abstand √2: Eine Stufe für eine Auflösung z (Gerätepixel je Welt-Einheit) liegt in z … √2·z, so
 * teilen sich nahe Größen eine Figur. Wird die Figur kleiner gezeichnet als ihre Teile, nimmt `zeichneFigur` eine
 * verkleinerte Fassung (Mip-Stufe): jede entsteht aus der vorigen durch Halbieren, nie in einem großen Sprung –
 * sonst Körnung und Moiré in den Schuppen und Flimmern in Bewegung. Feste Bilder (`figurBild`) entstehen in doppelter
 * Auflösung und werden einmal halbiert, damit das zweite Abtasten der Teile (gedreht, mit Bruchteil-Versatz) nicht
 * weichzeichnet.
 */
import type { Rechteck } from '../geometrie/typen.ts';
import { type Mat, mal } from './matrix.ts';
import type { KieferBilder, Papierfigur, Teilbild } from './papierfigur.ts';
import type { KopfSchicht } from './gliederung.ts';
import type { Hautbild } from './haut.ts';

/** Schritt zwischen zwei Stufen (Faktor der Auflösung). */
const STUFENSCHRITT = Math.SQRT2;
/** Längste Seite des Rasters einer Figur in Pixeln: Darüber wird die Stufe gesenkt (Leinwandgrenzen, Grafikspeicher). */
export const RASTER_GRENZE = 4096;
/** Kleinste Auflösung (Pixel je Welt-Einheit). */
const MINDEST = 0.05;
/** Überabtastung fester Bilder: in dieser Auflösung zusammengesetzt, dann in Halbierungsschritten verkleinert. */
export const BILD_UEBERABTASTUNG = 2;

/**
 * Bewegte Figuren: Teile in √2- bis 2-facher Zielauflösung. Sie werden je Bild nur einmal (gedreht) abgetastet; etwas
 * größere Teile halten sie so scharf wie möglich, ohne dass das Verkleinern körnt.
 */
const BEWEGT_UEBERABTASTUNG = Math.SQRT2;

/** Wofür eine Figur gebaut wird: bewegt gezeichnet (Teile √2–2-fach) oder als festes Bild (Teile 2–2√2-fach). */
export type FigurZweck = 'bewegt' | 'bild';

/**
 * Stufe der Teile für eine Zielauflösung `ziel` (Gerätepixel je Welt-Einheit): die kleinste Stufe √2^k ≥ ziel.
 * Deterministisch und monoton; liegt in [ziel, √2 · ziel].
 */
export function aufloesungsStufe(ziel: number): number {
  const z = Math.max(MINDEST, Number.isFinite(ziel) ? ziel : MINDEST);
  const k = Math.ceil(Math.log(z) / Math.log(STUFENSCHRITT) - 1e-9);
  return Math.max(MINDEST, STUFENSCHRITT ** k);
}

/** Auflösung der Teile für einen Anzeigeort: Maßstab (CSS-Pixel je Welt-Einheit) · Pixeldichte, je nach Zweck. */
export function figurAufloesung(massstab: number, dichte: number, zweck: FigurZweck): number {
  switch (zweck) {
    case 'bewegt': return aufloesungsStufe(massstab * dichte * BEWEGT_UEBERABTASTUNG);
    case 'bild': return aufloesungsStufe(massstab * dichte * BILD_UEBERABTASTUNG);
    default: { const nie: never = zweck; return nie; }
  }
}

/** Stufe für ein Raster: so lange um eine Stufe gesenkt, bis die längste Seite in `RASTER_GRENZE` passt. */
export function begrenzteStufe(stufe: number, rahmen: Rechteck): number {
  const seite = Math.max(1e-6, rahmen.maxX - rahmen.minX, rahmen.maxY - rahmen.minY);
  // über den Exponenten, nicht durch fortgesetztes Teilen: gleiche Stufen bleiben bitgleich
  let k = Math.round(Math.log(stufe) / Math.log(STUFENSCHRITT));
  while (Math.ceil(STUFENSCHRITT ** k * seite) > RASTER_GRENZE && STUFENSCHRITT ** (k - 1) >= MINDEST) k--;
  return Math.min(stufe, STUFENSCHRITT ** k);
}

// ------------------------------------------------------------------ Mip-Stufen

/**
 * Halbiert ein Bild (eine Mip-Stufe). Der Inhalt wird genau mit ½ gezeichnet und am Ursprung ausgerichtet; bei ungerader Seite bleibt am
 * Ende ein halbes Pixel leer (aufgerundete Größe). Gezeichnet wird in natürlicher Größe ab `x / 2`, so entsteht kein
 * Versatz.
 */
export function halbiert(c: HTMLCanvasElement): HTMLCanvasElement {
  const n = document.createElement('canvas');
  n.width = Math.max(1, Math.ceil(c.width / 2));
  n.height = Math.max(1, Math.ceil(c.height / 2));
  const ctx = n.getContext('2d');
  if (!ctx) throw new Error('2D-Kontext nicht verfügbar');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (c.width > 0 && c.height > 0) ctx.drawImage(c, 0, 0, c.width / 2, c.height / 2);
  return n;
}

const halbeTeile = (t: Teilbild): Teilbild => ({ bild: halbiert(t.bild), x: t.x / 2, y: t.y / 2 });
const halbeHaut = (h: Hautbild | null): Hautbild | null => h && { ...h, bild: halbiert(h.bild), x: h.x / 2, y: h.y / 2 };
const halbePunkte = (p: [number, number][]): [number, number][] => p.map(([x, y]) => [x / 2, y / 2]);
const HALB: Mat = [0.5, 0, 0, 0.5, 0, 0];
const DOPPELT: Mat = [2, 0, 0, 2, 0, 0];

function halberKiefer(k: KieferBilder | null): KieferBilder | null {
  if (!k) return null;
  const schichten = {} as Record<KopfSchicht, HTMLCanvasElement>;
  for (const [name, c] of Object.entries(k.schichten) as [KopfSchicht, HTMLCanvasElement][]) schichten[name] = halbiert(c);
  return {
    schichten, drehpunkt: [k.drehpunkt[0] / 2, k.drehpunkt[1] / 2], maullinie: halbePunkte(k.maullinie),
    hinterkante: halbePunkte(k.hinterkante), falteBreite: k.falteBreite / 2,
  };
}

/** Die Figur mit allen Bildern halbiert: Raster in halber Auflösung, gleiche Glieder. */
function halbeFigur(f: Papierfigur): Papierfigur {
  return {
    glieder: f.glieder, aufloesung: f.aufloesung / 2, bilder: f.bilder.map(halbeTeile), haut: halbeHaut(f.haut),
    beinhaut: f.beinhaut.map(halbeHaut), fluegelhaut: f.fluegelhaut.map(halbeHaut), kopfZu: halbiert(f.kopfZu), rasterZuWelt: mal(f.rasterZuWelt, DOPPELT),
    weltZuRaster: mal(HALB, f.weltZuRaster), kiefer: halberKiefer(f.kiefer),
  };
}

/** Gebrauchte Mip-Stufen je Figur nach Index; Zwischenstufen entstehen nur auf dem Weg dorthin und werden nicht gehalten. */
const MIP = new WeakMap<Papierfigur, Map<number, Papierfigur>>();
/** Höchstens so viele Halbierungen (1/64 der Auflösung). */
const MIP_TIEFE = 6;

/**
 * Index der Mip-Stufe für eine Zielauflösung: die kleinste Stufe, deren Auflösung noch ≥ √2 · `ziel` ist (wie bei
 * bewegten Figuren: einmal gedreht abgetastet, bleibt das Bild so scharf, ohne zu körnen).
 */
export function mipIndex(aufloesung: number, ziel: number): number {
  if (!(ziel > 0) || !Number.isFinite(ziel)) return 0;
  let n = 0;
  while (n < MIP_TIEFE && aufloesung / 2 ** (n + 1) >= ziel * BEWEGT_UEBERABTASTUNG * (1 - 1e-9)) n++;
  return n;
}

/** Die Fassung der Figur, deren Teile für `ziel` Gerätepixel je Welt-Einheit passen (Halbierungsschritte, zwischengespeichert). */
export function mipStufe(figur: Papierfigur, ziel: number): Papierfigur {
  const n = mipIndex(figur.aufloesung, ziel);
  if (n === 0) return figur;
  let stufen = MIP.get(figur);
  if (!stufen) MIP.set(figur, (stufen = new Map()));
  const fertig = stufen.get(n);
  if (fertig) return fertig;
  // von der nächstgrößeren gehaltenen Stufe aus halbieren
  let k = n - 1;
  while (k > 0 && !stufen.has(k)) k--;
  let f = k === 0 ? figur : stufen.get(k)!;
  for (; k < n; k++) f = halbeFigur(f);
  stufen.set(n, f);
  return f;
}
