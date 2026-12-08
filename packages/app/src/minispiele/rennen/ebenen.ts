/**
 * Gemalte, nahtlos kachelbare Parallax-Ebenen der Rennen als Daten (P8): ein Ebenen-Satz je Strecke. Die Festtagsrennen
 * haben je Rennklasse einen Satz (`FESTTAG_EBENEN`), die Renn-Proben wählen ihren Satz je Ort (`PROBEN_STRECKE` in
 * `../proben.ts`). Bilder entstehen in `werkzeuge/raeume/boden_parallax.py` und werden nach Bedarf geladen.
 * Rein, ohne DOM: Gezeichnet wird in `zeichnen.ts` (Flug) und `felspfad.ts` (Boden) mit `kachelEbenen`.
 */
import type { Rennklasse } from '@drachen/kern';
import type { BildId } from '../../raeume/typen.ts';

/** Eine Ebene: Bild, Parallax-Faktor zur Kamera, Lage und Größe im Spielfeld (960 × 540), Eigenbewegung in px/s. */
export interface ParallaxEbene {
  readonly bild: BildId;
  readonly faktor: number;
  readonly y: number;
  readonly b: number;
  readonly h: number;
  /** Eigenbewegung unabhängig von der Kamera (ziehende Wolken), px je Sekunde. */
  readonly drift?: number;
  /** Im Flugrennen vor den Thermiksäulen gezeichnet (der nahe Boden). */
  readonly vorne?: boolean;
}

/**
 * Ein Einzelbild, das am Ziel der Strecke steht (der Kutter der Hafenausfahrt): Es fährt mit der Strecke (Faktor 1),
 * zieht also in den letzten Sekunden ins Bild und steht beim Zieleinlauf dort. Gezeichnet hinter den vorderen Ebenen.
 */
export interface ZielStueck {
  readonly bild: BildId;
  /** Waagrechte Mitte relativ zur Ziellinie, px (positiv: hinter der Linie). */
  readonly versatz: number;
  readonly y: number;
  readonly b: number;
  readonly h: number;
}

export interface EbenenSatz {
  /** Von hinten nach vorn. */
  readonly ebenen: readonly ParallaxEbene[];
  /** Was am Ziel steht (optional). */
  readonly ziel?: ZielStueck;
}

/** Festtags-Flugrennen: Himmel, ferne Berge, Hügel, Wiese (Qwen-Image 2.1). */
const FESTTAG_FLUG: EbenenSatz = {
  ebenen: [
    { bild: 'minispiele/flug-himmel', faktor: 0.05, y: 0, b: 960, h: 540, drift: 4 },
    { bild: 'minispiele/flug-berge-fern', faktor: 0.16, y: 270, b: 1280, h: 220 },
    { bild: 'minispiele/flug-huegel-mittel', faktor: 0.4, y: 345, b: 1280, h: 175 },
    { bild: 'minispiele/flug-wiese-nah', faktor: 0.85, y: 435, b: 1280, h: 105, vorne: true },
  ],
};

/** Festtags-Bodenrennen: Himmel, ferne Grate, Hang, naher Rand (`boden_parallax.py`). */
const FESTTAG_BODEN: EbenenSatz = {
  ebenen: [
    { bild: 'minispiele/boden-himmel', faktor: 0.03, y: 0, b: 960, h: 540 },
    { bild: 'minispiele/boden-grate-fern', faktor: 0.15, y: -20, b: 1280, h: 173 },
    { bild: 'minispiele/boden-hang', faktor: 1, y: 30, b: 1500, h: 500 },
    { bild: 'minispiele/boden-rand-nah', faktor: 1.15, y: 478, b: 1100, h: 80 },
  ],
};

export const FESTTAG_EBENEN = { flug: FESTTAG_FLUG, boden: FESTTAG_BODEN } as const satisfies Readonly<Record<Rennklasse, EbenenSatz>>;

/** Kristallspalte (P8a): Tiefe mit hellem Lichtband, ferne Eisrippen, Felsdecke mit Zapfen, naher Eisgrund. */
export const KRISTALLSPALTE: EbenenSatz = {
  ebenen: [
    { bild: 'minispiele/spalte-tiefe', faktor: 0.05, y: 0, b: 960, h: 540 },
    { bild: 'minispiele/spalte-rippen-fern', faktor: 0.2, y: 300, b: 1280, h: 251 },
    { bild: 'minispiele/spalte-decke', faktor: 0.45, y: 0, b: 1100, h: 154 },
    { bild: 'minispiele/spalte-grund-nah', faktor: 0.85, y: 460, b: 1280, h: 80, vorne: true },
  ],
};

/**
 * Windscharte (P8b): Himmel mit ziehendem Wolkenmeer (Luftstrom), ferne Gipfel, steile Felsflanken, die von unten im
 * Wechsel hoch und tief aufragen (Q7: nichts hängt von oben), nahe Felszacken.
 */
export const WINDSCHARTE: EbenenSatz = {
  ebenen: [
    { bild: 'minispiele/scharte-himmel', faktor: 0.03, y: 0, b: 960, h: 540, drift: 14 },
    { bild: 'minispiele/scharte-gipfel-fern', faktor: 0.12, y: 358, b: 1280, h: 182 },
    { bild: 'minispiele/scharte-flanken', faktor: 0.45, y: 188, b: 1100, h: 352 },
    { bild: 'minispiele/scharte-zacken-nah', faktor: 0.85, y: 463, b: 1280, h: 77, vorne: true },
  ],
};

/** Klamm am Wolkenkamm (P8b): kühle Felswand mit Windnebel, ferne Felspfeiler, Felskante mit Moos, naher Grund. */
export const KLAMM: EbenenSatz = {
  ebenen: [
    { bild: 'minispiele/klamm-tiefe', faktor: 0.05, y: 0, b: 960, h: 540 },
    { bild: 'minispiele/klamm-pfeiler-fern', faktor: 0.2, y: 355, b: 1280, h: 185 },
    { bild: 'minispiele/klamm-decke', faktor: 0.45, y: 0, b: 1100, h: 210 },
    { bild: 'minispiele/klamm-grund-nah', faktor: 0.85, y: 455, b: 1280, h: 85, vorne: true },
  ],
};

/**
 * Nebelschlucht (P8b, Bodenrennen der Glocke): ferne bereifte Sandsteinwände im Nebel, darüber eine Wandreihe, der
 * begehbare bereifte Grund (Hang wie im Festtags-Bodenrennen, das Gelände liegt darauf), ziehende Nebelschwaden, naher Rand.
 */
export const NEBELSCHLUCHT: EbenenSatz = {
  ebenen: [
    { bild: 'minispiele/nebel-tiefe', faktor: 0.03, y: 0, b: 960, h: 540, drift: 5 },
    { bild: 'minispiele/nebel-waende-fern', faktor: 0.15, y: -40, b: 1280, h: 207 },
    { bild: 'minispiele/nebel-hang', faktor: 1, y: 36, b: 1500, h: 493 },
    { bild: 'minispiele/nebel-schwaden', faktor: 0.6, y: 10, b: 1280, h: 247, drift: 12 },
    { bild: 'minispiele/nebel-rand-nah', faktor: 1.15, y: 466, b: 1100, h: 84 },
  ],
};

/** Brandung (P8b, Netzdieb): Himmel über offener See, ferne Klippen, ziehende Gischt, nahe Felsen im Schaum. */
export const BRANDUNG: EbenenSatz = {
  ebenen: [
    { bild: 'minispiele/brandung-himmel', faktor: 0.03, y: 0, b: 960, h: 540, drift: 4 },
    { bild: 'minispiele/brandung-klippen-fern', faktor: 0.12, y: 175, b: 1280, h: 151 },
    { bild: 'minispiele/brandung-gischt', faktor: 0.6, y: 330, b: 1280, h: 221, drift: 22 },
    { bild: 'minispiele/brandung-felsen-nah', faktor: 0.85, y: 450, b: 1280, h: 90, vorne: true },
  ],
};

/**
 * Hafenausfahrt von Salzhafen (P8b, Drachenpost, P5): ruhige See, Salzhafen mit Leuchtturm in der Ferne, die Hafenmole
 * vorn; am Ziel liegt der Kutter der Kapitänin, auf dessen Vorschiff der Drache landet.
 */
export const HAFENAUSFAHRT: EbenenSatz = {
  ebenen: [
    { bild: 'minispiele/hafen-himmel', faktor: 0.03, y: 0, b: 960, h: 540, drift: 3 },
    { bild: 'minispiele/hafen-stadt-fern', faktor: 0.1, y: 140, b: 1000, h: 163 },
    { bild: 'minispiele/hafen-mole-nah', faktor: 0.85, y: 444, b: 1280, h: 96, vorne: true },
  ],
  ziel: { bild: 'minispiele/hafen-kutter', versatz: 130, y: 182, b: 240, h: 285 },
};

/** Zeichnet das Ziel-Stück eines Satzes, sobald es im Bild ist; `zielX` ist die Ziellinie auf dem Bildschirm (px). */
export function zeichneZielStueck(
  ctx: CanvasRenderingContext2D, satz: EbenenSatz, zielX: number, breite: number,
  laden: (id: BildId) => HTMLImageElement | null,
): void {
  const z = satz.ziel;
  if (!z) return;
  const x = zielX + z.versatz - z.b / 2;
  if (x > breite || x + z.b < 0) return;
  const bild = laden(z.bild);
  if (bild) ctx.drawImage(bild, x, z.y, z.b, z.h);
}

/** Die Bilder eines Satzes; `null`, solange eines noch lädt (dann zeichnet das Rennen seinen Rückfall). */
export function ebenenBilder(satz: EbenenSatz, laden: (id: BildId) => HTMLImageElement | null): readonly HTMLImageElement[] | null {
  const bilder = satz.ebenen.map((e) => laden(e.bild));
  return bilder.every((x) => x !== null) ? (bilder as HTMLImageElement[]) : null;
}

/** Kachelt die Ebenen eines Satzes (`auswahl` filtert, etwa nur die vorderen) über die Breite. */
export function kachelEbenen(
  ctx: CanvasRenderingContext2D, satz: EbenenSatz, bilder: readonly HTMLImageElement[], kameraX: number, zeit: number,
  breite: number, auswahl: (e: ParallaxEbene) => boolean = () => true,
): void {
  satz.ebenen.forEach((e, i) => {
    if (!auswahl(e)) return;
    const versatz = kameraX * e.faktor + zeit * (e.drift ?? 0);
    const x0 = -(((versatz % e.b) + e.b) % e.b);
    for (let x = x0; x < breite; x += e.b) ctx.drawImage(bilder[i]!, x, e.y, e.b, e.h);
  });
}
