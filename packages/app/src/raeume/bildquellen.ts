/**
 * URLs der Raumbilder: Vite übernimmt jede Datei aus src/raeume/bilder/ als Asset (mit Hash im Build).
 * Neue Bilder brauchen keinen Code – nur Datei ablegen und das Manifest neu schreiben (README.md).
 */
import { bild } from './bilder.ts';
import type { BildId } from './typen.ts';

const DATEIEN = import.meta.glob<string>('./bilder/**/*.{webp,png,jpg,jpeg,svg}', { eager: true, query: '?url', import: 'default' });

export function bildUrl(id: BildId): string {
  const datei = bild(id).datei;
  const url = DATEIEN[`./bilder/${datei}`];
  if (!url) throw new Error(`Raumbild „${id}“: Datei ${datei} fehlt in src/raeume/bilder/`);
  return url;
}

/** 2×-Fassung eines Bilds für 4K/HiDPI, falls im Manifest vorhanden. */
function bildUrl2x(id: BildId): string | null {
  const datei = bild(id).zweiX;
  if (!datei) return null;
  return DATEIEN[`./bilder/${datei}`] ?? null;
}

/**
 * URL eines großflächig gezeigten Bilds (Raum-Hintergrund, Minispiel-Kulisse, großes Bildteil): auf 4K-/HiDPI-Bildschirmen
 * (effektive Höhe > 1100 physische Pixel) die 2×-Fassung, sonst oder ohne eine solche die kompakte einfache.
 */
export function scharfeBildUrl(id: BildId): string {
  if (typeof window !== 'undefined' && window.innerHeight * (window.devicePixelRatio || 1) > 1100) {
    const gross = bildUrl2x(id);
    if (gross) return gross;
  }
  return bildUrl(id);
}

