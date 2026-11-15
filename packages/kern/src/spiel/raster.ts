/**
 * Raster mit Stücken verschiedener Größe (design/systeme/trophaeenzimmer.md): der gemeinsame Baustein von Pokalschrank
 * und Vitrine. Reine Rechnung ohne Spielstand; Stücke sind über einen Schlüssel unterscheidbar.
 */
import type { Groesse, Rastermass } from './daten/trophaeenzimmer.ts';
import type { Rasterlage } from './typen.ts';

/** Ein Stück im Raster (linke obere Ecke `lage`). */
export interface Belegung {
  readonly schluessel: string;
  readonly lage: Rasterlage;
  readonly groesse: Groesse;
}

/** Warum ein Stück nicht an eine Stelle passt. */
export type RasterGrund = 'ausserhalb' | 'belegt' | 'nurOben';

function ueberlappt(a: Belegung, lage: Rasterlage, g: Groesse): boolean {
  return a.lage.spalte < lage.spalte + g.breite && lage.spalte < a.lage.spalte + a.groesse.breite
    && a.lage.zeile < lage.zeile + g.hoehe && lage.zeile < a.lage.zeile + a.groesse.hoehe;
}

/**
 * Passt ein Stück der Größe `groesse` mit der linken oberen Ecke an `lage`? `belegt` sind die übrigen Stücke; ein Stück
 * mit dem Schlüssel `ohne` (das Stück selbst beim Umstellen) zählt nicht. `nurOben`: Das Stück darf nur in Zeile 0.
 */
export function pruefeLage(
  mass: Rastermass, belegt: readonly Belegung[], groesse: Groesse, lage: Rasterlage,
  optionen: { readonly nurOben?: boolean; readonly ohne?: string } = {},
): RasterGrund | null {
  const { spalte, zeile } = lage;
  if (!Number.isInteger(spalte) || !Number.isInteger(zeile) || spalte < 0 || zeile < 0
    || spalte + groesse.breite > mass.spalten || zeile + groesse.hoehe > mass.zeilen) return 'ausserhalb';
  if (optionen.nurOben && zeile !== 0) return 'nurOben';
  if (belegt.some((b) => b.schluessel !== optionen.ohne && ueberlappt(b, lage, groesse))) return 'belegt';
  return null;
}

/** Alle Stellen, an die ein Stück passt, zeilenweise von oben links. */
export function freieLagen(
  mass: Rastermass, belegt: readonly Belegung[], groesse: Groesse,
  optionen: { readonly nurOben?: boolean; readonly ohne?: string } = {},
): Rasterlage[] {
  const lagen: Rasterlage[] = [];
  for (let zeile = 0; zeile < mass.zeilen; zeile++) {
    for (let spalte = 0; spalte < mass.spalten; spalte++) {
      if (pruefeLage(mass, belegt, groesse, { spalte, zeile }, optionen) === null) lagen.push({ spalte, zeile });
    }
  }
  return lagen;
}

/**
 * Liest eine gespeicherte Belegung: Stücke in ihrer Reihenfolge, die passen, stehen (`drin`); was außerhalb liegt, sich
 * mit einem früheren überschneidet, doppelt ist oder gegen `nurOben` verstößt, nicht (`draussen`). So bleibt die
 * Belegung gültig, auch wenn sich Größen oder Maße ändern; nichts geht verloren, es liegt dann im Lager.
 */
export function gueltigeBelegung(
  mass: Rastermass, eintraege: readonly (Belegung & { readonly nurOben?: boolean })[],
): { readonly drin: Belegung[]; readonly draussen: Belegung[] } {
  const drin: Belegung[] = [];
  const draussen: Belegung[] = [];
  for (const e of eintraege) {
    const doppelt = drin.some((b) => b.schluessel === e.schluessel);
    const grund = pruefeLage(mass, drin, e.groesse, e.lage, { nurOben: e.nurOben ?? false });
    (doppelt || grund ? draussen : drin).push({ schluessel: e.schluessel, lage: e.lage, groesse: e.groesse });
  }
  return { drin, draussen };
}

/** Zahl der Felder eines Rasters. */
export function felder(mass: Rastermass): number {
  return mass.spalten * mass.zeilen;
}
