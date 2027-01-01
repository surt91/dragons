/**
 * Bilder der Wildfang-Regionen (`reisen/`, je Region vier Jahreszeiten, ADR 0051) und der Szenarien (`szenarien/`, ADR 0056).
 * Solange ein Bild nicht geliefert ist, kommt das Fenster ohne aus (`null`). Prompts: Herkunftsdateien neben den Bildern.
 */
import { type ExpeditionId, type Jahreszeit, type SzenarioId, kalender } from '@drachen/kern';
import { gibtBild } from './bilder.ts';
import type { BildId } from './typen.ts';

/** Bild der Region je Expedition; `null`: kein eigenes Bild vorgesehen. Die Weiden liegen auf denselben Inseln. */
export const REISEBILD = {
  nordklippen: null, kristallhoehlen: null, himmelsgletscher: null,
  wildweiden: 'region-ferne-weiden', ferneWeiden: 'region-ferne-weiden',
  funkenlichtung: 'region-funkenlichtung', glutkluefte: 'region-glutkluefte', steinmoor: 'region-steinmoor', wolkenterrassen: 'region-wolkenterrassen',
} as const satisfies Readonly<Record<ExpeditionId, string | null>>;

/** Das Grundbild einer Region ist ihr Sommer. */
export const REISEBILD_ENDUNG = {
  fruehling: '-fruehling', sommer: '', herbst: '-herbst', winter: '-winter',
} as const satisfies Readonly<Record<Jahreszeit, string>>;

/** Das Bild der Region, wie sie in dieser Woche aussieht; ohne Fassung für die Jahreszeit keines, nie eine falsche. */
export function reisebild(expedition: ExpeditionId, woche: number): BildId | null {
  const name = REISEBILD[expedition];
  const id = name && `reisen/${name}${REISEBILD_ENDUNG[kalender(woche).jahreszeit]}`;
  return id && gibtBild(id) ? id : null;
}

/** Vignette je Szenario. */
export const SZENARIOBILD = {
  vertrauen: 'szenario-vertrauen', schleife: 'szenario-schleife', schneekleid: 'szenario-schneekleid',
  maerchengeweih: 'szenario-maerchengeweih', glutnetz: 'szenario-glutnetz', weisserHirsch: 'szenario-weisser-hirsch',
} as const satisfies Readonly<Record<SzenarioId, string>>;

export function szenariobild(szenario: SzenarioId): BildId | null {
  const id = `szenarien/${SZENARIOBILD[szenario]}`;
  return gibtBild(id) ? id : null;
}
