/** Voraussetzungen, die mehrere Abenteuer teilen. */
import type { AusflugVoraussetzung } from '../ausfluege.ts';

/** Grauschwinge hat seine Ruhe gefunden (C12): der Sieg in der Gruft ist vorbei. */
export const GRAUSCHWINGE_RUHT: AusflugVoraussetzung = { art: 'abgeschlossen', szene: 'gruft-ruhe' };

/** Das Gestüt war in Odilas Stube und kennt ihr Gießerzeichen, die Dohle über der Welle (ADR 0065). */
export const KENNT_ODILAS_ZEICHEN: AusflugVoraussetzung = { art: 'abgeschlossen', szene: 'odila-zeichen' };

/** Das Gestüt hat die stumme Glocke und den bleichen Drachen auf der Burgmauer gesehen (ADR 0065). */
export const KENNT_DIE_GLOCKE: AusflugVoraussetzung = { art: 'abgeschlossen', szene: 'glocke-sichtung' };

/** Es ist Winter (Fassungen für Schnee und Eis). */
export const IM_WINTER: AusflugVoraussetzung = { art: 'jahreszeit', jahreszeit: 'winter' };
