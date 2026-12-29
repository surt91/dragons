/** Die Regeln der Ringvorführung aus dem Kern (`ringvorfuehrung`), unter kurzen Namen für dieses Minispiel. */
import { ringvorfuehrung } from '@drachen/kern';

export { SCHAU_ABLAUF } from '@drachen/kern';
export const {
  SCHAU_MERKMALE, besteWahl, coachEingaben, erscheinungsphase, erzeugeProgramm, gremiumMomentQualitaet, imLaufabschnitt, momentQualitaet,
  pNachRunde, richterDerVeranstaltung, richterQualitaeten, richterTafelPunkte, rundenEnde, rundenZahl, schauP, simuliereEingaben,
  staerkenAusAussehen, trefferStufe, unruheAusGelassenheit, verfuegbareMerkmale, werteRhythmusAus, werteSchauAus, wertungspause,
} = ringvorfuehrung;
export type Moment = ringvorfuehrung.Moment;
export type Programm = ringvorfuehrung.Programm;
export type Richter = ringvorfuehrung.Richter;
export type RichterFigur = ringvorfuehrung.RichterFigur;
export type SchauMerkmal = ringvorfuehrung.SchauMerkmal;
export type Staerken = ringvorfuehrung.Staerken;
export type Treffer = ringvorfuehrung.Treffer;
