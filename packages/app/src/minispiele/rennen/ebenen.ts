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

export interface EbenenSatz {
  /** Von hinten nach vorn. */
  readonly ebenen: readonly ParallaxEbene[];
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

/** Windscharte (P8b): Himmel mit ziehendem Wolkenmeer (Luftstrom), ferne Gipfel, Felszacken oben und unten. */
export const WINDSCHARTE: EbenenSatz = {
  ebenen: [
    { bild: 'minispiele/scharte-himmel', faktor: 0.03, y: 0, b: 960, h: 540, drift: 14 },
    { bild: 'minispiele/scharte-gipfel-fern', faktor: 0.12, y: 358, b: 1280, h: 182 },
    { bild: 'minispiele/scharte-decke', faktor: 0.45, y: 0, b: 1100, h: 166 },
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
