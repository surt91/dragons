/** Voraussetzungen, die mehrere Abenteuer teilen. */
import type { AusflugVoraussetzung } from '../ausfluege.ts';

/** Grauschwinge hat seine Ruhe gefunden (C12): der Sieg in der Gruft ist vorbei. */
export const GRAUSCHWINGE_RUHT: AusflugVoraussetzung = { art: 'abgeschlossen', szene: 'gruft-ruhe' };

/** Grauschwinge wacht noch (C12). */
export const GRAUSCHWINGE_WACHT: AusflugVoraussetzung = { art: 'nicht', voraussetzung: GRAUSCHWINGE_RUHT };

/** Es ist Winter (Fassungen für Schnee und Eis). */
export const IM_WINTER: AusflugVoraussetzung = { art: 'jahreszeit', jahreszeit: 'winter' };
