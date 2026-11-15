/**
 * Rennen-Minispiel: Die Logik (Strecke, Physik, Piloten, Bezugsläufe) steht im Kern (`rennlauf`, ADR 0021), weil die
 * Rennzeit die Wertung ist und Gegner wie Personal nach denselben Regeln fliegen. Hier nur die Namen für die App.
 */
import { RENNLAUF, RENN_WELT_HOEHE, rennlauf } from '@drachen/kern';

export type Fahrwerte = rennlauf.Fahrwerte;
export type Strecke = rennlauf.Strecke;
export type Tor = rennlauf.Tor;
export type Thermik = rennlauf.Thermik;
export type RennZustand = rennlauf.RennZustand;
export type RennEingabe = rennlauf.RennEingabe;
export type Pilot = rennlauf.Pilot;
export type PilotArt = rennlauf.PilotArt;
export type Bezugszeiten = rennlauf.Bezugszeiten;

export const RENNEN = RENNLAUF;
export const WELT_HOEHE = RENN_WELT_HOEHE;
export const {
  RENN_EIGENSCHAFTEN, KEINE_EINGABE, erzeugeStrecke, linienHoehe, thermikAn, imWindschatten, windschattenBereich, rivaleY, rivaleTempo, schritt, startZustand,
  verpassteTore, rennzeit, erzeugePilot, simuliere, bezugszeiten, fahrwerte,
} = rennlauf;
