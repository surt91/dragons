/**
 * Zielschießen-Minispiel: Die Logik (Ziele, Fadenkreuz, Wind, Ladung, Schuss, Schützen) steht im Kern
 * (`schiessstand`, ADR 0021), weil die Punkte die Wertung sind und Gegner wie Personal nach denselben Regeln schießen.
 * Hier nur die Namen für die App.
 */
import { BAHN_REGEL, KRUG_BAUCH, KRUG_LADUNG, SCHIESSSTAND, SCHIESSSTAND_BREITE, SCHIESSSTAND_HOEHE, schiessstand } from '@drachen/kern';

export type ZielForm = import('@drachen/kern').ZielForm;
export type Wertung = schiessstand.Wertung;
export type ZielLage = schiessstand.ZielLage;
export type Wackeln = schiessstand.Wackeln;
export type Stand = schiessstand.Stand;
export type Phase = schiessstand.Phase;
export type Fehlgrund = schiessstand.Fehlgrund;
export type Schuss = schiessstand.Schuss;
export type Zustand = schiessstand.Zustand;
export type Eingabe = schiessstand.Eingabe;
export type Schuetze = schiessstand.Schuetze;
export type SchuetzenArt = schiessstand.SchuetzenArt;
export type Bezugspunkte = schiessstand.Bezugspunkte;

export const BREITE = SCHIESSSTAND_BREITE;
export const HOEHE = SCHIESSSTAND_HOEHE;
export const ZIELSCHIESSEN_SPIEL = SCHIESSSTAND;
export { BAHN_REGEL, KRUG_BAUCH, KRUG_LADUNG };
export const {
  FORM_WERTUNG, RINGE, KRUG_UMRISS, KEINE_EINGABE, wertungVon, zerspringtAb, ring, imZiel, tiefenMassstab, bodenY, zielLage, atem, wackeln,
  boe, windVersatz, abfall, erzeugeStand, startZustand, unruhe, handpunkt, einschlag, flugpunkt, bogenhoehe, zeitFuer, restzeit,
  flugzeit, aufgestellt, schiesse, schritt, punkte, erzeugeSchuetze, simuliere, hoechstpunkte, bezugspunkte,
} = schiessstand;
