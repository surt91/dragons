/**
 * Lädt gemalte 16:9-Minispiel-Kulissen (Prio 3, Phase 6) nach Bedarf über das Raumbild-Manifest und hält sie im Cache.
 * Solange ein Bild noch lädt (oder außerhalb des Browsers), liefert `kulissenBild` `null`, und das Minispiel fällt
 * nahtlos auf seine prozedurale Zeichnung zurück.
 */
import { scharfeBildUrl } from '../raeume/bildquellen.ts';
import type { BildId } from '../raeume/typen.ts';

const cache = new Map<BildId, HTMLImageElement>();

export function kulissenBild(id: BildId): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = cache.get(id);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = scharfeBildUrl(id);
    cache.set(id, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

/** Lädt die Kulisse schon vor dem Start (Vorschau des Minispiels), damit sie im ersten Bild steht; `null`: keine gemalte. */
export function ladeKulisse(id: BildId | null): void {
  if (id) kulissenBild(id);
}
