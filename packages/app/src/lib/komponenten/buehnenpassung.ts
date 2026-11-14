/**
 * Passung der Bühne ohne Rahmen und ohne Beschnitt (Auftraggeber: „mir gefällt es nicht etwas abzuschneiden … beim
 * breiten Bild … mehr von den Seiten des Raumes zeigen“).
 *
 * - Das Raumbild ist immer in voller Höhe zu sehen (900 Bühnenpixel) und nie schmaler als der Kern (1600).
 * - Breitere Formate zeigen mehr vom Raum zur Seite: Panoramen mehr Breite, Räume mit `seitenreserve` (Bühnenpixel je
 *   Seite, die das Hintergrundbild über den Kern hinausreicht) so viel davon, wie das Format hergibt.
 * - Was dann noch frei bleibt (oben und unten bei schmalen Formaten, seitlich bei sehr breiten), füllt die gezeichnete
 *   Füllung der Bühnenfläche (spiel.css, `--buehnenfuellung`).
 *
 * Koordinaten: Die Welt läuft von −links bis breite + rechts (Seitenreserve je Seite); Anker bleiben im Kern (0 … breite).
 */

/**
 * Seitenreserve: Bühnenpixel, die das Hintergrundbild links bzw. rechts über den Kern hinausreicht. Eine Zahl gilt für
 * beide Seiten; ein Panorama, das aus einem Raum mit Reserve verlängert wurde (Kontor), hat nur noch links eine.
 */
export type Seitenreserve = number | { readonly links: number; readonly rechts: number };

export function reserveSeiten(r: Seitenreserve | undefined): { links: number; rechts: number } {
  if (r === undefined) return { links: 0, rechts: 0 };
  if (typeof r === 'number') return { links: Math.max(0, r), rechts: Math.max(0, r) };
  return { links: Math.max(0, r.links), rechts: Math.max(0, r.rechts) };
}

/** Breite der ganzen Welt samt Reserve (= Breite des Hintergrundbilds). */
export function weltBreite(breite: number, r: Seitenreserve | undefined): number {
  const { links, rechts } = reserveSeiten(r);
  return breite + links + rechts;
}

export const KERN = { breite: 1600, hoehe: 900 } as const;

export interface Passung {
  /** CSS-Pixel je Bühnenpixel. */
  readonly skala: number;
  /** Sichtbare Breite der Bühne in Bühnenpixeln (≥ 1600). */
  readonly sicht: number;
  /** Lage der Bühne in der Fläche (CSS-Pixel). */
  readonly links: number;
  readonly oben: number;
}

/**
 * @param welt Breite der ganzen Welt in Bühnenpixeln (Kern bzw. Panorama plus 2 · Seitenreserve)
 */
export function buehnePassen(verfuegbarB: number, verfuegbarH: number, welt: number = KERN.breite): Passung {
  if (!(verfuegbarB > 0 && verfuegbarH > 0)) return { skala: 1, sicht: KERN.breite, links: 0, oben: 0 };
  const skala = Math.min(verfuegbarH / KERN.hoehe, verfuegbarB / KERN.breite);
  const sicht = Math.max(KERN.breite, Math.min(verfuegbarB / skala, Math.max(welt, KERN.breite)));
  return { skala, sicht, links: (verfuegbarB - sicht * skala) / 2, oben: (verfuegbarH - KERN.hoehe * skala) / 2 };
}

/** Blickgrenzen (linke Kante des Sichtfensters in Weltkoordinaten); passt die Welt ganz hinein, steht sie mittig. */
export function blickGrenzen(breite: number, reserve: Seitenreserve, sicht: number): { min: number; max: number } {
  const { links, rechts } = reserveSeiten(reserve);
  const min = -links;
  const max = breite + rechts - sicht;
  if (max < min) {
    const mitte = (min + max) / 2;
    return { min: mitte, max: mitte };
  }
  return { min, max };
}

export function begrenzeBlick(blick: number, breite: number, reserve: Seitenreserve, sicht: number): number {
  const g = blickGrenzen(breite, reserve, sicht);
  return Math.min(Math.max(g.min, blick), g.max);
}

/** Kann der Blick wandern (mehr Welt als Sicht)? */
export function wandert(breite: number, reserve: Seitenreserve, sicht: number): boolean {
  const g = blickGrenzen(breite, reserve, sicht);
  return g.max - g.min > 0.5;
}

/** Rand-Scrollen: −1 links, 1 rechts, 0 sonst (x in Sichtkoordinaten, Randbreite in Bühnenpixeln). */
export function randRichtung(x: number, breite: number, reserve: Seitenreserve, sicht: number, rand = 70): -1 | 0 | 1 {
  if (!wandert(breite, reserve, sicht)) return 0;
  if (x < rand) return -1;
  if (x > sicht - rand) return 1;
  return 0;
}

/** Blick, bei dem ein Weltbereich [x0, x1] sichtbar ist; bleibt, wenn schon sichtbar. */
export function blickFuer(blick: number, x0: number, x1: number, breite: number, reserve: Seitenreserve, sicht: number, rand = 120): number {
  if (x0 >= blick + rand && x1 <= blick + sicht - rand) return begrenzeBlick(blick, breite, reserve, sicht);
  return begrenzeBlick((x0 + x1) / 2 - sicht / 2, breite, reserve, sicht);
}
