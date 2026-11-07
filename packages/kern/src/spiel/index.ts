/** Öffentliche API des Spielzustands (zweiter Vertical Slice). Übersicht: README.md in diesem Ordner. */
export * from './typen.ts';
export { FUTTER, BEDARF, AUFNAHME, TRAINING, LEBENSPHASEN, AUFZUCHT, BRUT, type FutterDef } from './daten/aufzucht.ts';
export {
  START, KOSTEN, RUF, GEBAEUDE, KONTOR_VERKAUFSBONUS, GERAETE, PIGMENT_LOCI, FACHGEBIETE, SPANNE_JE_STUFE, STALLBURSCHE,
  PERSONAL_KANDIDATEN, COACH, MARKT, type GebaeudeDef, type GebaeudeStufe, type GeraetDef, type PersonalKandidat,
} from './daten/wirtschaft.ts';
export {
  KORRIDOR, NENNUNGSLIMIT, TEILNEHMER, ASSISTENZ_P, STRECKENPROFILE, SCHAU, RENNEN, LIGEN, KALENDER, NPC_ARTWERTE,
  NPC_FELD, NPC_OFFENE_KLASSE, AUSSICHT_STUFEN, type NpcArtwerte, type NpcFeldDef, type Rennwerte,
} from './daten/wettbewerb.ts';
export {
  BINDUNG, BINDUNGSSTUFEN, STIMMUNG, STIMMUNGEN, TAGEWERKE_JE_WOCHE, TAETIGKEITEN, ZUWENDUNG, COACH_TRAINING_JE_SKILL,
  EIGENHEITEN, EIGENHEIT_WIRKUNG, BESCHAEFTIGUNGEN, ERFAHRUNG, LEBEN, VORLIEBEN_ERBGANG, VORLIEBEN_PRAEGUNG,
  type BindungsstufeDef, type StimmungDef, type TaetigkeitDef, type EigenheitDef,
} from './daten/drachenleben.ts';
export { EI_SCHALE, EI_MUSTER, EI_FORM, EI_ZEICHNUNG } from './daten/eier.ts';
export {
  kalender, absoluteWoche, WOCHEN_JE_JAHR, JAHRESZEIT_NAMEN, lebensphase, lebensabschnitt, istZuchtreif, alterInWochen,
  alterInJahren, altAbWochen, lebensendeAlter, altersfaktor, auspraegung, aussehenVon, artBezeichnung, hauptart,
  istEigen, stallDrachen, ruhestaendler, eigeneDrachen, planVon, phaenotypVon, symmetrieAuspraegung, glanzAuspraegung,
  zufallsstrom, gebaeudeStufe, kapazitaet, boxDrachen, belegteBoxen, freieBoxen, schluepflinge, belegteNester,
  freieNester, freieWiesenplaetze, unterbringung, type Kalenderdatum, type Unterbringung, type NestBelegung,
} from './grundlagen.ts';
export { neuesSpiel, gestuetKuerzel, START_PLAENE, type NeuesSpielOptionen } from './neues-spiel.ts';
export { beendeWoche } from './woche.ts';
export {
  verpaareDrachen, pruefeVerpaarung, verpaarungsvorschau, gelegeSpanne, setzeBruttemperatur, brutdauer, schlupfchance,
  bruteAus, pruefeAusbrueten, gibEiAb, pruefeEiAbgabe, eiPreis, kennzeichenFuer, rufFaktor,
  type Verpaarungsergebnis, type Verpaarungsvorschau,
} from './zucht.ts';
export { eiAussehen, eiInfo, bruthausInfo, type EiInfo, type BruthausInfo, type SchierlampenBefund } from './eier.ts';
export {
  bindungsstufe, bindungsstufeDef, stimmungDef, hatEigenheit, verborgenes, benenneDrache, pruefeName,
  schickeInRuhestand, pruefeRuhestand, ahnengalerie, erfahrungsFaktor, istGepraegt, type Verborgenes,
} from './drachenleben.ts';
export {
  planeTagewerk, pruefeTagewerk, entferneTagewerk, wieLetzteWoche, freieTagewerke, verplanteTagewerke, moeglicheTagewerke,
  type MoeglichesTagewerk,
} from './tagewerke.ts';
export { markiereGelesen, markiereAlleGelesen, ungelesenePost, ABSENDER, POST_MAX } from './post.ts';
export {
  versorgung, legePlanAn, aenderePlan, weisePlanZu, setzeStandardplan, entfernePlan, trainingsFaktor,
  type Versorgung, type PlanEingabe,
} from './aufzucht.ts';
export {
  veranstaltungenInWoche, kalenderVorschau, veranstaltung, rassestandard, standardtreue, basiswert, korridor, korridorFuer,
  korridorEinfluesse, gegnerfeld, besterCoach, coachP, pruefeStart, bereiteStartVor, startvorbereitung, werteStartAus,
  pokale, rennwert, startaussicht, gestundeteGebuehr, SLICE_ARTEN, CHAMPION_SIEGE, EINSCHAETZUNG_NAMEN,
  type Veranstaltung, type Rassestandard, type Basiswert, type Startvorbereitung, type KorridorEinfluss, type Pokal,
  type Startaussicht, type Aussichtsstufe, type Einschaetzung,
} from './wettbewerb.ts';
export {
  angebotsInfo, kaufeDrache, pruefeKauf, verkaufeDrache, verkaufspreis, marktwert, qualitaet, moeglicheZertifikate,
  type Angebotsinfo,
} from './markt.ts';
export {
  baueAus, ausbauPreis, pruefeAusbau, gebaeudeInfo, kaufeGeraet, pruefeGeraetekauf, belegteStellplaetze,
  stellePersonalEin, entlassePersonal, personalKandidaten, setzeAssistenzmodus, type GebaeudeInfo,
} from './gestuet.ts';
export {
  sichtbareInfo, zuchtnotizbuch, bekannteGenotypen, prognose, fuenfStufen, NOTIZBUCH_LOCI, hatGeraet, wissenschaftlerStufe,
  type SichtbareInfo, type WertAnzeige, type TraegerAnzeige, type BekannterGenotyp, type Prognose, type LocusPrognose,
  type Verweis, type BindungsAnzeige, type EigenheitAnzeige,
} from './wissen.ts';
export {
  serialisiere, deserialisiere, migriere, MIGRATIONEN, AELTESTE_LADBARE_VERSION, type Migration,
} from './speichern.ts';
