/**
 * Packen mehrerer Bilder auf Atlasseiten (F8): Die Ebenen einer Papierfigur entstehen in einem Durchgang des Renderers
 * auf einer gemeinsamen Leinwand statt je Ebene mit eigener Leinwand und eigenem Kopieren.
 *
 * Regalpacken: nach Höhe absteigend, Zeile für Zeile; was nicht mehr auf eine Seite passt, beginnt eine neue. Plätze und
 * Maße liegen auf geraden Pixeln: Die Ableitungen im Shader (`dFdx`) rechnen in 2×2-Blöcken des Bildschirms, ein
 * ungerader Versatz änderte sie an Kanten – so bleibt jedes Bild pixelgleich mit einem einzeln gezeichneten.
 */

export interface AtlasGroesse {
  readonly breite: number;
  readonly hoehe: number;
}

/**
 * Platz eines Bildes: Seite und linke obere Ecke seines Feldes (Pixel, y nach unten). Das Feld ist auf das Raster
 * aufgerundet; ein Bild ungerader Höhe liegt an dessen Unterkante (WebGL zählt von unten).
 */
export interface AtlasPlatz {
  readonly seite: number;
  readonly x: number;
  readonly y: number;
}

/** Raster der Plätze in Pixeln (siehe oben). */
const RASTER = 2;
/** Auf das Raster aufgerundet: so viel Platz belegt ein Maß im Atlas. */
export const aufRaster = (n: number): number => Math.ceil(n / RASTER) * RASTER;

/** Packt `groessen` auf Seiten mit höchstens `grenze` Pixeln Kantenlänge; jedes Bild muss einzeln hineinpassen. */
export function atlasPacken(groessen: readonly AtlasGroesse[], grenze: number): { plaetze: AtlasPlatz[]; seiten: AtlasGroesse[] } {
  const g = groessen.map((m) => ({ breite: aufRaster(Math.max(1, m.breite)), hoehe: aufRaster(Math.max(1, m.hoehe)) }));
  if (g.some((m) => m.breite > grenze || m.hoehe > grenze)) throw new Error('Bild größer als eine Atlasseite');
  const flaeche = g.reduce((a, m) => a + m.breite * m.hoehe, 0);
  const breite = Math.min(grenze, Math.max(aufRaster(Math.sqrt(flaeche)), ...g.map((m) => m.breite)));
  const reihenfolge = g.map((_, i) => i).sort((a, b) => g[b]!.hoehe - g[a]!.hoehe || a - b);
  const plaetze: AtlasPlatz[] = new Array<AtlasPlatz>(g.length);
  const seiten: AtlasGroesse[] = [];
  let seite = 0, x = 0, y = 0, zeile = 0, genutzt = 0;
  const seiteSchliessen = (): void => { seiten.push({ breite, hoehe: Math.max(RASTER, y + zeile) }); };
  for (const i of reihenfolge) {
    const m = g[i]!;
    if (x + m.breite > breite) { y += zeile; x = 0; zeile = 0; }
    if (y + m.hoehe > grenze) { seiteSchliessen(); seite++; x = 0; y = 0; zeile = 0; }
    plaetze[i] = { seite, x, y };
    x += m.breite;
    zeile = Math.max(zeile, m.hoehe);
    genutzt++;
  }
  if (genutzt > 0) seiteSchliessen();
  return { plaetze, seiten };
}
