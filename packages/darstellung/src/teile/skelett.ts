/**
 * Skelett-Teilesatz für Grauschwinge (`assets/teile-skelett/*.webp`, erzeugt von
 * `werkzeuge/teile/skelett_aufbereiten.py`). Wird erst bei Bedarf geladen (nicht beim normalen Spielstart)
 * und nutzt dieselben Maße und Metadaten wie die deckungsgleichen Basisteile in `manifest.ts`.
 */
import type { TeilName, Wiederholung } from './manifest.ts';

/** Die Flügel des Skeletts haben keine Haut (nur Arm- und Fingerknochen aus `glied`), darum kein Membran-Bild. */
export type SkelettTeilName = 'kopf-schlank' | 'koerper' | 'glied' | 'knochen';

export interface SkelettTeil {
  readonly url: string;
  readonly wiederholung: Wiederholung;
}

const URLS = import.meta.glob<string>('../../assets/teile-skelett/*.webp', { eager: true, query: '?url', import: 'default' });

function datei(stamm: string): string {
  const url = URLS[`../../assets/teile-skelett/${stamm}.webp`];
  if (!url) throw new Error(`Skelett-Teil fehlt: assets/teile-skelett/${stamm}.webp (werkzeuge/teile/skelett_aufbereiten.py)`);
  return url;
}

export const SKELETT_TEILE: Readonly<Record<SkelettTeilName, SkelettTeil>> = {
  'kopf-schlank': { url: datei('skelett-kopf'), wiederholung: 'keine' },
  koerper: { url: datei('skelett-koerper'), wiederholung: 'u' },
  glied: { url: datei('skelett-glied'), wiederholung: 'u' },
  /** PROTOTYP (BEIN_PROBE „bild“): Röhrenknochen mit Gelenkköpfen, je Beinabschnitt zwischen zwei Gelenke gespannt. */
  knochen: { url: datei('skelett-knochen'), wiederholung: 'keine' },
};

export const SKELETT_DATEIEN: readonly string[] = Object.values(SKELETT_TEILE).map((t) => t.url);

export function istSkelettTeil(n: TeilName | SkelettTeilName | null | undefined): n is SkelettTeilName {
  return n !== null && n !== undefined && n in SKELETT_TEILE;
}
