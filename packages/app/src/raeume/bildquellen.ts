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

/** URL einer Rahmen- oder Fenstertextur (ui/…). */
export const uiUrl = (name: 'holz' | 'pergament' | 'ecke'): string => bildUrl(`ui/${name}`);
