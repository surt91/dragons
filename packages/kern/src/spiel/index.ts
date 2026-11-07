/** Öffentliche API des Spielzustands (Vertical Slice). Übersicht: README.md in diesem Ordner. */
export * from './typen.ts';
export { FUTTER, BEDARF, AUFNAHME, TRAINING, LEBENSPHASEN, AUFZUCHT, BRUT, type FutterDef } from './daten/aufzucht.ts';
export {
  START, KOSTEN, GERAETE, PIGMENT_LOCI, FACHGEBIETE, SPANNE_JE_STUFE, STALLBURSCHE, PERSONAL_KANDIDATEN, COACH, MARKT,
  type GeraetDef, type PersonalKandidat,
} from './daten/wirtschaft.ts';
export {
  KORRIDOR, BINDUNG_KORRIDOR, NENNUNGSLIMIT, TEILNEHMER, ASSISTENZ_P, STRECKENPROFILE, SCHAU, RENNEN, LIGEN, KALENDER,
  NPC_STAERKE,
} from './daten/wettbewerb.ts';
export {
  kalender, absoluteWoche, WOCHEN_JE_JAHR, JAHRESZEIT_NAMEN, lebensphase, istZuchtreif, alterInWochen, auspraegung,
  aussehenVon, artBezeichnung, hauptart, belegteStallplaetze, stallDrachen, planVon, phaenotypVon,
  symmetrieAuspraegung, glanzAuspraegung, zufallsstrom, type Kalenderdatum,
} from './grundlagen.ts';
export { neuesSpiel, START_PLAENE, type NeuesSpielOptionen } from './neues-spiel.ts';
export { beendeWoche } from './woche.ts';
export {
  verpaareDrachen, pruefeVerpaarung, verpaarungsvorschau, setzeBruttemperatur, brutdauer, brutkammerInfo,
  type Verpaarungsergebnis, type Verpaarungsvorschau, type EiInfo,
} from './zucht.ts';
export {
  versorgung, legePlanAn, aenderePlan, weisePlanZu, setzeStandardplan, entfernePlan, trainingsFaktor,
  type Versorgung, type PlanEingabe,
} from './aufzucht.ts';
export {
  veranstaltungenInWoche, kalenderVorschau, veranstaltung, rassestandard, standardtreue, basiswert, korridor,
  gegnerfeld, besterCoach, coachP, pruefeStart, bereiteStartVor, startvorbereitung, werteStartAus, SLICE_ARTEN,
  type Veranstaltung, type Rassestandard, type Basiswert, type Startvorbereitung,
} from './wettbewerb.ts';
export {
  angebotsInfo, kaufeDrache, pruefeKauf, verkaufeDrache, verkaufspreis, marktwert, qualitaet, moeglicheZertifikate,
  type Angebotsinfo,
} from './markt.ts';
export {
  kaufeGeraet, stellePersonalEin, entlassePersonal, personalKandidaten, baueStallplatz, stallplatzPreis, setzeAssistenzmodus,
} from './gestuet.ts';
export {
  sichtbareInfo, zuchtnotizbuch, bekannteGenotypen, prognose, fuenfStufen, NOTIZBUCH_LOCI, hatGeraet, wissenschaftlerStufe,
  type SichtbareInfo, type WertAnzeige, type TraegerAnzeige, type BekannterGenotyp, type Prognose, type LocusPrognose, type Verweis,
} from './wissen.ts';
export { serialisiere, deserialisiere, migriere, MIGRATIONEN, type Migration } from './speichern.ts';
