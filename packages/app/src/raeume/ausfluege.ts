/**
 * Szenenbilder der Ausflüge und Abenteuer (ADR 0032, Bauabschnitt 1):
 * Jede Szene bekommt ein eigenes 3:2-Bild unter `ausfluege/<szene-id>` (Bedarfsbild, `vorladen: 'bedarf'`), mit
 * Rückfall auf das Bild des Ausflugsziels `ausfluege/ziel-<ziel-id>`, bis alle Szenen gemalt sind.
 */
import type { AusflugszielId } from '@drachen/kern';
import { gibtBild } from './bilder.ts';
import type { BildId } from './typen.ts';

/** Manifest-Schlüssel des Szenenbilds für eine Ausflugsszene, sonst Bild des Ziels, sonst `null`. */
export function ausflugSzeneBild(szeneId: string, zielId?: AusflugszielId): BildId | null {
  const eigen = `ausfluege/${szeneId}`;
  if (gibtBild(eigen)) return eigen;
  if (zielId) {
    const ziel = `ausfluege/ziel-${zielId}`;
    if (gibtBild(ziel)) return ziel;
  }
  return null;
}
