/** Öffentliche API des Spielzustands (Langzeit-Slice). Übersicht: README.md in diesem Ordner. */
export * from './typen.ts';
export { HORTSTUECKE, HORTSTUECK_IDS, type HortstueckId, type HortstueckDef } from './daten/hortstuecke.ts';
export { FUTTER, BEDARF, AUFNAHME, TRAINING, LEBENSPHASEN, AUFZUCHT, BRUT, BRUT_MODI, type BrutModus, type BrutModusDef, type FutterDef } from './daten/aufzucht.ts';
export {
  START, KOSTEN, RUF, GEBAEUDE, KONTOR_VERKAUFSBONUS, GERAETE, PIGMENT_LOCI, MUSTER_LOCI, SKELETT_LOCI, ELEMENT_LOCI, WESEN_LOCI, GERAET_LOCI,
  FACHGEBIETE, WISSENSCHAFTLER_BONUS, SPANNE_JE_STUFE, STALLBURSCHE, KUNDSCHAFTERIN_ID,
  PERSONAL_KANDIDATEN, PERSONAL_HOECHSTSTUFE, PERSONAL_ENTWICKLUNG, FORTBILDUNG, COACH, MARKT, TRAININGSANLAGE, ANLAGE_DER_DISZIPLIN, type GebaeudeDef, type GebaeudeStufe, type GeraetDef, type PersonalKandidat,
} from './daten/wirtschaft.ts';
export {
  KORRIDOR, ERGEBNIS_RAUSCHEN, ERGEBNIS_ARCHIV, NENNUNGSLIMIT, TEILNEHMER, ASSISTENZ_P, STRECKENPROFILE, SCHAU,
  RENNEN, LIGEN, LIGA_REIHENFOLGE, FESTTAGE, MEISTERSCHAFT, TROPHAEEN, JAHRESWERTUNG, NPC_ARTWERTE, NPC_FELD,
  NPC_SCHAU_HALTUNG, NPC_TAGESFORM, AUSSICHT_STUFEN, RIVALEN, RIVALE_SCHWERPUNKT, GAST_GESTUETE, BODENLAEUFER,
  RENNKLASSEN, RENNKLASSE_REIHENFOLGE, NPC_NIVEAU_GRENZEN, DISZIPLIN, DISZIPLIN_NAMEN, ARTIKEL, ZIELBAHNEN, ZIELBAHN_REIHENFOLGE,
  ZIELSCHIESSEN, WERTUNG, FUEHRUNG_WORTE, DRACHE_IM_FELD, type Einheit, type WertungDef, type Zielwerte, type Zielgewichte, type ZielbahnDef, type DisziplinDef, type Genus, type NpcStaerke, type NpcArtwerte, type NpcFeldDef, type Rennwerte, type Renngewichte, type RennklasseDef, type LigaDef, type FesttagDef, type RivaleDef,
  RIVALEN_IDS, type RivaleId, type RivalenGestuetDef, type Kampfattribute,
  KAMPFLIGA, LIGAAUSGAENGE, LIGAAUSGANG_NAMEN, type Ligaausgang, type Jahreswertungsmodus, type Wettbewerbsmodus,
  type WettbewerbsmodusDef, WETTBEWERBSMODUS, TURNIERRUNDEN, TURNIERRUNDE, TURNIER_PAARUNGEN, type Turnierrunde,
} from './daten/wettbewerb.ts';
export {
  RENNLAUF, RENNSTRECKEN, BODENLAUF, BODENSTRECKEN, type BodenstreckeDef, RENN_WELT_HOEHE, SCHRITTMACHER, type Schrittmacher, STRECKENHILFEN, type Streckenhilfen, RENN_FORMATE, RENNFORMAT, type Rennformat,
  SCHAU_ABLAUF, SCHAU_FORMATE, SCHAUFORMAT, type Schauformat, type SchauformatDef,
  SCHIESS_FORMATE, SCHIESSFORMAT, type Schiessformat, type SchiessEtappeDef, MEISTER_SCHEIBE,
  type ZielAufstellung, type ZielStellung, STEHENDE_ZIELE, SCHIESSSTAND, SCHIESSSTAND_BREITE, SCHIESSSTAND_HOEHE, SCHUSS_PUNKTE, BAHN_REGEL, KRUG_LADUNG,
  KRUG_BAUCH, FUEHRUNG, KEINE_HANDHABUNG, type Handhabung, type ZielForm, type BahnRegel, type RennstreckeDef,
  PROBEN_KULISSEN, PROBE, KARTE_LESEN, KARTE_LESEN_GRUENDE, GELAENDE, LANDMARKEN, HIMMELSRICHTUNGEN, type ProbenKulisse,
  type ProbenAufgabeDef, type ProbenDisziplin, type ProbenMass, type SchiessProbenWertung, type GelaendeId, type LandmarkeId, type Himmelsrichtung, type HinweisArt, type KartenDef,
  KOMMANDOS, KOMMANDO, ZEICHEN, FEINE_ZEICHEN, AUFLOESUNG, KAMPF_STUFEN, KAMPF_LAGE, KAMPF_AUSSICHT, type KampfStufe, KAMPF, KAMPF_ECHTZEIT, type Angriffskommando, type Schutzkommando, KAMPFART_NAMEN, KAMPFART_REGEL, type KampfartRegelDef, KAMPF_PUNKTE, ANSAGE, KAMPF_TECHNIK,
  type Kommando, type KommandoDef, type Zeichen, type FeinesZeichen, type PaarungDef, type KampfAttribut,
} from './daten/minispiele.ts';
/** Minispiele, deren Ergebnis die Wertung ist (ADR 0021): die Logik von Rennen und Zielschießen ohne DOM. */
export {
  SCHIESS_CUTS, coachSchuetze, cutPlatz, duellAusgang, duellant, etappenGegner, schauProgramm, stechschuss,
} from './wettbewerb-lauf.ts';
export * as ringvorfuehrung from './minispiele/ringvorfuehrung.ts';
export * as rennlauf from './minispiele/rennlauf.ts';
export * as schiessstand from './minispiele/schiessstand.ts';
/** „Karte lesen“, das Minispiel der Schatzsuchen: Karte, Hinweise, Zeiger, Grabung (ohne DOM). */
export * as kartelesen from './minispiele/kartelesen.ts';
/** Bänderkampf (wettbewerbe.md, ADR 0028): Gang für Gang, Ansage und Finte, Piloten und Bezug (ohne DOM). */
export * as kampf from './minispiele/kampf.ts';
/** Echtzeit-Kampf mit Lebensleiste (ADR 0061, Prototyp): Schrittfunktion, Piloten, Nachspielen (ohne DOM). */
export * as echtzeitkampf from './minispiele/echtzeitkampf.ts';
export {
  kampfVerlauf, kampfBilanz, type KampfBilanz, blickMitAuge, kampfLage, koSiegerAus, type Lage as KampfLage, KAMPF_HOECHSTWERTUNG, type Kampfaufgabe, type Kampfzustand, type KampfZug, type Ansage, type Gang,
  type Gangausgang, type Kampfwerte, type Kaempfer, type Kampfbezug, type Kampfergebnis, type Seite,
} from './minispiele/kampf.ts';
export {
  P_SAUBER, SPIELSTAERKEN, auf01, pAusLeistung, leistungBeiP, wert, type Spielstaerke, type Leistungsbezug, type Leistungswerte,
} from './minispiele/fuehrung.ts';
export {
  rundeErgebnis, besserAls, ordnung, platzUnter, ergebnisText, ergebnisZahl, wertungsName, abstandText, ordnungFuer,
  gespeichertesErgebnisText, kampfwertung, ehrenplatz, gestuetVerweis, gestuetsName, rivaleVon,
} from './wettbewerb-einheit.ts';
export {
  rennstrecke, schiessaufgabe, rennbezug, schiessbezug, alsLeistung, ergebnisBeiP, pAusErgebnis, pruefeRennzeit, pruefePunkte,
} from './wettbewerb-leistung.ts';
export {
  STANDARD_MERKMALE, STANDARD_REIHENFOLGE, IDEALSTANDARD, DURCHSCHNITTSSTANDARD, STANDARD_ERFUELLT, STANDARD_NAH,
  type StandardMerkmal, type StandardMerkmalDef, type IdealstandardDef,
} from './daten/standard.ts';
export {
  SPIEL_ARTEN, SPIEL_ART, ART_GENITIV, VERBREITETE_ARTEN, SELTENE_ARTEN, istSpielArt, type SpielArt, type SpielArtDef, type Verbreitung,
} from './daten/arten.ts';
export {
  BINDUNG, BINDUNGSSTUFEN, STIMMUNG, STIMMUNGEN, TAG_ARTEN, ZUWENDUNG, COACH_TRAINING_JE_SKILL,
  EIGENHEITEN, EIGENHEIT_WIRKUNG, BESCHAEFTIGUNGEN, ERFAHRUNG, ERFAHRUNGS_STUFEN, LEBEN, VORLIEBEN_ERBGANG, VORLIEBEN_PRAEGUNG,
  type BindungsstufeDef, type StimmungDef, type BesondererTagDef, type EigenheitDef, BLESSUR, BLESSUR_TEXTE, LEBENSBUCH_ARCHIV,
} from './daten/drachenleben.ts';
export { anwesendeTieraerztin, blessurChance, koBlessurChance, blessurWochen, ziehBlessur, ziehKoBlessur, mitBlessur } from './blessur.ts';
export { NAMENSVORSCHLAEGE_ANZAHL, RUFNAMEN } from './daten/namen.ts';
export { EI_SCHALE, EI_MUSTER, EI_FORM, EI_ZEICHNUNG } from './daten/eier.ts';
export {
  BESONDERE_TAGE, TECHNIKEN, TECHNIK, MEISTERTECHNIK, LEHRAUFTRAG, TAG_TEXTE, type TechnikDef,
  type TechnikAnwendung, type TechnikLernweg, type TechnikWirkungDef,
} from './daten/zuwendung.ts';
export {
  AUSFLUGSZIELE, ALLTAGSSZENEN, AUSFLUG, WESEN_ZUEGE, WESEN_ZUG_NAMEN, type AusflugszielId, type AusflugszielDef, type AusflugSzeneDef,
  type AusflugWahlDef, type AusflugWahlen, type WahlIndex, type WahlOeffner, WERT_OEFFNET_TEXTE, OEFFNER_ANMERKUNG, wahlAn, bildeWahlenAb, type AusflugErgebnisDef, type AusflugProbeDef, type AusflugVoraussetzung, type WesenZug,
} from './daten/ausfluege.ts';
export {
  GEGENSTAENDE, GEGENSTAND_IDS, GERUECHTE, GERUECHT_IDS, ABENTEUER_TEXTE, type GegenstandDef, type GegenstandHerkunft, type GeruechtDef,
  BEINAMEN, BEINAME_IDS, beinameDef, type BeinameDef, type BeinameId,
} from './daten/abenteuer.ts';
export {
  SCHATZSUCHEN, SCHATZSUCHE_IDS, SCHATZSUCHE_DER_SZENE, ABENTEUER_DER_SZENE, AUSFLUG_SZENEN, SZENEN_KETTEN, kettenSzenen, schatzsucheSzenen, quelleAlsVoraussetzung,
  type SchatzsucheDef, type SchatzsucheId, type SchatzsucheSchritt, type HinweisQuelle, type SzenenKette, type KettenInfo,
} from './daten/schatzsuchen.ts';
export {
  ABENTEUER, ABENTEUER_IDS, abenteuerAbschnitte, abenteuerDef, abenteuerSzenen, type AbenteuerDef, type AbenteuerId, type AbenteuerStation,
} from './daten/abenteuerketten.ts';
export {
  REZEPTE, REZEPT_IDS, WERKBANK_TEXTE, WERKBANK_SZENEN, type RezeptDef, type RezeptId, type RezeptErgebnis,
} from './daten/werkbank.ts';
export {
  EXPEDITIONEN, EXPEDITION_IDS, EXPEDITION, EXPEDITION_TEXTE, EINFLUSS_NAMEN, GUETE_NAMEN, REISE_ANTWORTEN, REISE_ANTWORT_IDS, WERTE_STUFEN, WILDFANGREISE, expeditionsTexte, type ExpeditionDef, type ExpeditionFassung,
  type ExpeditionId, type ExpeditionErfolgDef, type ExpeditionZugabeDef, type EinflussArt,
} from './daten/expeditionen.ts';
export {
  GLUECKSBRINGER, GLUECK_IDS, type GluecksbringerDef,
} from './daten/gluecksbringer.ts';
export {
  werkbank, pruefeFertigen, fertige, werkbankGebaut, rezeptFuer, gefertigterGegenstand, LEERE_WERKBANK,
  type WerkbankInfo, type RezeptInfo, type RezeptZustand, type ZutatInfo, type EsseDrache,
} from './werkbank.ts';
export {
  expeditionen, expeditionsPlanung, pruefeExpedition, pruefeExpeditionsplanung, brecheAuf,
  type EinflussPosten, type ExpeditionInfo, type ExpeditionZustand, type ExpeditionsPlanung, type ExpeditionsKandidat, type AusruestungsZeile,
} from './expedition.ts';
export { reisefrage, offeneReisefragen, pruefeReiseantwort, beantworteReisefrage, type Reisefrage } from './reisefrage.ts';
export {
  unterwegs, istUnterwegs, abwesenheitsGrund, schonungsGrund, einsatzGrund, expeditionDes, deckdienstDes, halbzeitWoche, rueckkehrWoche, KEINE_EXPEDITIONEN, type Unterwegs,
} from './unterwegs.ts';
export {
  KEINE_AUFTRAEGE, auftraegeVon, deckrechteVon, aktiveLieferauftraege, angenommeneLieferauftraege, aktiveDeckanfragen,
  trifftFarbfamilie, erfuelltWunsch, erfuelltAuftrag, trifftAussehen, wunschText, auftragWuenscheText, dreingabeText, auftragLohnText,
  passendeDrachenFuerAuftrag, auftragInfo, deckanfrageInfo,
  pruefeAuftragAnnehmen, nehmeAuftragAn, lehneAuftragAb, gebeAuftragAuf, pruefeAuftragLiefern, liefereAuftrag,
  pruefeDeckanfrageAnnehmen, nehmeDeckanfrageAn, lehneDeckanfrageAb, verbraucheDeckrecht, auftraegeImWochenwechsel,
  berechneDeckgebuehr, moeglicheAuftragWuensche,
  type LieferauftragKandidat, type LieferauftragInfo, type DeckanfrageInfo,
} from './auftraege.ts';
export {
  AUFTRAG_REGELN, DECKANFRAGE_REGELN, FARBFAMILIEN, FARBFAMILIE_TEXT, MUSTER_WUENSCHE, MUSTER_WUNSCH_TEXT,
  HORN_WUNSCH_TEXT, RUECKEN_WUNSCH_TEXT, SCHWANZ_WUNSCH_TEXT, GESCHLECHT_WUNSCH_TEXT,
  AUFTRAGGEBER, DECK_ANFRAGER, AUFTRAG_ANDENKEN, AUFTRAG_TEXTE, beiGestuet,
  type Farbfamilie, type MusterWunsch, type AuftraggeberDef, type DeckAnfragerDef,
} from './daten/auftraege.ts';
export { hortInfo, hortName, type HortEintrag, type HortGroesse, type HortInfo } from './hort.ts';
export {
  WUNSCHZIEL_AUSWAHL, loescheWunschziel, pruefeWunschziel, setzeWunschziel, wunschzielStand, wunschzielStandEi, wunschziele,
  type WunschzielArt, type WunschzielStand, type WunschzielStufe,
} from './wunschziele.ts';
export { WUNSCHZIEL_ARTEN, WUNSCHZIEL_ART_NAME } from './daten/wunschziele.ts';
export {
  chronik, chronikJahre, type ChronikAbschied, type ChronikBild, type ChronikGeburt, type ChronikMoment, type ChronikSeite,
} from './chronik.ts';
export { CHRONIK, CHRONIK_MOMENT_ARTEN, type ChronikMomentArt } from './daten/chronik.ts';
export { BINDUNGSMOMENTE, BINDUNGSMOMENT_MOEGLICHKEIT, BINDUNGSMOMENT_ABSENDER, type MomentWesen } from './daten/bindungsmomente.ts';
export { HALTE, HALT_TEXTE } from './daten/halte.ts';
export {
  HALTER, HALTER_BRUT, ZUCHTBUCH, RUECKDECKUNG, DECKKATALOG, KINDERSTUBE, VERMITTLUNG, SELTENE_EREIGNISSE,
  BEMERKENSWERTE_MUTATIONEN, FARBSCHLAG, NACHWUCHS_VORSCHAU, GRUENDERPAAR, GRUENDER_START,
  type HalterDef, type BemerkenswerteMutationDef, type VorschauBereich,
} from './daten/zucht.ts';
export {
  kalender, absoluteWoche, WOCHEN_JE_JAHR, JAHRESZEIT_NAMEN, lebensphase, lebensabschnitt, istZuchtreif, alterInWochen,
  alterInJahren, altAbWochen, lebensendeAlter, altersfaktor, auspraegung, aussehenVon, artBezeichnung, artMischung, hybridVon, hauptart,
  istEigen, stallDrachen, ruhestaendler, eigeneDrachen, planVon, phaenotypVon, symmetrieAuspraegung, glanzAuspraegung,
  zufallsstrom, gebaeudeStufe, anlagenStufe, anlagenTrainingsFaktor, kapazitaet, boxDrachen, belegteBoxen, freieBoxen, schluepflinge, belegteNester,
  freieNester, freieWiesenplaetze, unterbringung, drachenNachWohnort, nachbardrachen, kinderstubenPlaetze, kinderstubenTiere, freieKinderstubenPlaetze,
  geraeteAmEi, lebtInDerLinie, kannFliegen, rennklasseVon, darfInRennklasse, pruefeRufname, type Kalenderdatum, type Unterbringung, type NestBelegung,
  fuelleText, halterDef,
} from './grundlagen.ts';
/** Sprachausgabe (ADR 0059): welche Aufnahme zu welchem Text gehört und die Liste aller Sprechtexte. */
export { STIMMEN, type StimmeId } from './daten/stimmen.ts';
export { aufnahmeId, aufnahmen, sprechfassung, type Sprechtext } from './sprechen.ts';
export { alleSprechtexte, sprichAuftrag, sprichDeckanfrage, sprichGesuch, sprichSzenario, sprichSzene, type SprechtextEintrag } from './sprechtexte.ts';
export { neuesSpiel, pruefeNeuesSpiel, gestuetKuerzel, START_PLAENE, type NeuesSpielOptionen, type Gruenderwahl } from './neues-spiel.ts';
/** Gründung (ADR 0031): Urkunde, Gründerwerkstatt mit Punktesystem, Gründungsmarkt. */
export {
  type GruenderEntwurf, type GruenderPaar, type Kostenart, type Punktestand, type WerkstattAllel, type WerkstattGen, type GruendungsAngebot,
  type GruendungsUrkunde, WERKSTATT_GRUPPEN, wildAllel, wildtypGenotyp, wildtypEntwurf, gruenderNamenVorschlag, entwurfGenotyp, setzeEntwurfGen, entwurfIndividuum, entwurfAussehen,
  wildFrequenzen, allelKosten, istWaehlbar, entwurfKosten, punktestand, gruendungsPunkte, gruendungsArten, werkstattGene, pruefeGruenderpaar,
  zufallsPaar, gruendungsmarkt, neuGewuerfelt, marktPreis, pruefeMarktwahl, marktSumme, pruefeUrkunde, urkundeVon,
} from './gruendung.ts';
export {
  GRUENDUNGSWEGE, GRUENDUNGSWEG_NAME, GRUENDUNG_START_EI, GRUENDUNG_JE_GRAD, WERKSTATT_KOSTEN, WERKSTATT_ZUFALL, GRUENDUNGSMARKT, WAPPEN_FARBEN, WAPPEN_SYMBOLE,
  WAPPEN_VORGABE, URKUNDE, GRUENDUNG_GRUENDE,
} from './daten/gruendung.ts';
export { beendeWoche, einladungsDisziplin, summeFinanzen } from './woche.ts';
export {
  weiter, naechsteWoche, pruefeWeiter, haltInfo, starteZeit, leererZeitraum,
  type WeiterErgebnis, type WeiterOptionen, type Zeitraumbericht, type HaltInfo, type HaltEintrag,
} from './zeit.ts';
export {
  moeglicheTage, type MoeglicherTag,
} from './zuwendung.ts';
export {
  ALBUM, FOTO_AUGEN, FOTO_FORMATE, FOTO_GRENZEN, FOTO_ORTE, FOTO_POSEN, FOTO_REGLER,
  type FotoAugen, type FotoFormat, type FotoOrtDef, type FotoOrtId, type FotoPose, type FotoRegler,
} from './daten/foto.ts';
export {
  album, entferneFoto, fotoAnsicht, fotoOrte, fotoPosen, macheFoto, pruefeFoto, pruefeFotoDrache, type FotoAnsicht, type FotoOrt,
} from './foto.ts';
export { VORHABEN, type VorhabenDef, type VorhabenFuer, type VorhabenId } from './daten/vorhaben.ts';
export {
  aktivesVorhaben, jahreszeitplan, pruefeVorhaben, pruefeVorhabenZiel, vorhabenFuer, waehleVorhaben,
  type Jahreszeitplan, type VorhabenAngebot, type VorhabenKandidat,
} from './vorhaben.ts';
export {
  besondereTage, pruefeBesondererTag,
  pruefeTechnik, pruefeTechnikUeben, uebeTechnik, technikInfo, gelernteTechniken, technikWirkung,
  technikWirkt, technikMentor, technikTage, lehrauftragFuer,
  type BesondereTage, type TagErgebnis, type TechnikInfo, type TechnikLernart,
} from './besondere-tage.ts';
export {
  GEGNER_FUEHRUNGEN, GEGNER_FUEHRUNG_NAMEN, trainingsplatz, trainingsstand, type TrainingsZeile, disziplinenDerAnlage, meistertechnikenDerAnlage, uebungsziele, uebungsRennklassen, pruefeUebungslauf, pruefeUebenden, uebungsgegner, uebungslauf, uebungsErgebnis,
  pruefeLehrauftrag, beginneLehrauftrag, pruefeLehrauftragAbbruch, brecheLehrauftragAb, lehrauftraege,
  type Trainingsplatz, type AnlagenInfo, type GegnerFuehrung, type Uebungsziel, type Uebungslauf, type Uebungsergebnis, type LehrauftragInfo,
} from './trainingsplatz.ts';
export {
  ausflugsziele, pruefeAufbruch, pruefeAusflug, beginneAusflug, laufenderAusflug, pruefeAusflugswahl, pruefeProbenbeginn, beginneProbe, waehleImAusflug, wahlOffen, fehlendeGegenstaende,
  type AusflugszielInfo, type AusflugSzene, type AusflugWahl, type AusflugErgebnis,
} from './ausflug.ts';
export {
  geruechtSpuren, pruefeGeruechtNachgehen, geheGeruechtNach, werkbankSpuren, pruefeWerkbankSzene, geheWerkbankSzeneNach,
  type GeruechtSpur, type WerkbankSpur,
} from './geruecht-spur.ts';
export { type Erreichbares, type Erzaehltext, type Verbindung, type Verbindungsart, type Wissensluecke, erreichbar, erzaehltexte, verbindungen, wissensluecken } from './abenteuer-graph.ts';
export { ERZAEHLWISSEN, ERZAEHLWISSEN_IDS, type ErzaehlwissenDef, type ErzaehlwissenId } from './daten/erzaehlwissen.ts';
export { geruechtBezuege, geruechtSperre, type GeruechtBezug } from './geruecht-folge.ts';
export {
  voraussetzungErfuellt, alleErfuellt, fehlendeGegenstandIds, szeneFehlt, szeneMoeglich, ketteErfuellt, VORAUSSETZUNG_ROLLE,
  wahlErscheint, szenenBild, szenenText, lageVon, type Lage,
} from './voraussetzungen.ts';
export {
  ausflugsProbe, probenSchwierigkeit, schatzkarte, sichereHinweise, quellenName,
  type ProbenAusfuehrung, type ProbenEinschaetzung, zieleBeiFuehrung, mindestRingDerProbe, type ProbeAufgabe, type DisziplinProbe, type KartenProbe, type ProbenErgebnis,
} from './abenteuer-probe.ts';
export { waechterName, grauschwingeStaerke, artMassGegenGrauschwinge } from './grauschwinge.ts';
export { GRAUSCHWINGE_STAERKE, GRAUSCHWINGE_ART_MASS, type GrauschwingeStaerke } from './daten/grauschwinge.ts';
export {
  abenteuerbuch, abenteuerbuchSeite, pruefeAbenteuerbuchSeite, liesAbenteuerbuchSeite, karte, schatzsucheAbgeschlossen, andererWeg, geoeffneterWeg,
  abenteuerAbgeschlossen,
  type Abenteuerbuch, type AbenteuerbuchSeite, type AbenteuerbuchEintrag, type SzenenEintrag, type SchatzsucheEintrag, type SchrittEintrag,
  type NaechsterSchritt, type ExpeditionEintrag, type AbenteuerEintrag,
  type EintragZustand, type ErstesMal, type KartenZustand, type KartenOrt,
} from './abenteuerbuch.ts';
export { ausruestung, gegenstandsAngebot, pruefeGegenstandkauf, kaufeGegenstand, type GegenstandInfo } from './ausruestung.ts';
export {
  bindungsmomentInfo, bindungsmomentSzene, hofbegleiter, reitGrund, istFlugfaehig, schreibeBindungsmomente, type BindungsmomentInfo,
} from './bindungsmomente.ts';
export {
  gelegeSpanne, gelegeChance, elternFruchtbarkeit, setzeBrutmodus, brutdauer, schlupfchance, bruteAus, pruefeAusbrueten, pruefeEiAbgabe,
  eiPreis, eiErloes, kennzeichenFuer, rufFaktor, bemerkenswerteMutation,
} from './zucht.ts';
export {
  verpaareDrachen, pruefeVerpaarung, verpaarungsvorschau, type Verpaarungsergebnis, type Verpaarungsvorschau,
} from './verpaarung.ts';
export {
  deckkatalog, deckgebuehr, deckruedenDerSaison, deckruedAusKatalog, istDeckrued, mitPartner, partnerArt, partnerGebuehr,
  pruefePartner, rueckdeckungenImJahr, deckruedGenutzt, deckruedZugaenglich, saisonVon, type DeckruedInfo, type PartnerArt,
} from './deckdienst.ts';
export {
  gibEiAb, eierBeiHaltern, halterFuerEi, halterFuerVermittlung, waehleHalter, nachzuchtBeiHaltern, vermittleDrache, pruefeVermittlung,
  vermittlungspreis, schlupfbriefInfo, type SchlupfbriefInfo,
} from './halter.ts';
export {
  zuchtbuch, trageInZuchtbuchEin, pruefeEintragung, trageAusZuchtbuch, pruefeAustragung, istEingetragen,
  freieZuchtbuchPlaetze, zuchtbuchGebuehr, generation, anlagen, erfolgsChance, type LinienEintrag, type LinienOrt,
} from './zuchtbuch.ts';
export { merkmalsspur, type AllelSpur, type SpurEnde } from './merkmalsspur.ts';
export {
  behalteJungtier, pruefeBehalten, kinderstubeInfo, kinderstubeEntscheidungBis, ERWACHSEN_AB_WOCHE,
  type KinderstubeInfo, type KinderstubenPlatz,
} from './kinderstube.ts';
export {
  farbschlagKandidaten, farbschlagFortschritt, pruefeFarbschlag, meldeFarbschlagAn, anerkannteFarbschlaege,
  type FarbschlagKandidat, type FarbschlagFortschritt, type FarbschlagAnmeldung,
} from './farbschlag.ts';
export { nachwuchsVorschau, type NachwuchsVorschau, type VorschauKind } from './vorschau.ts';
export { offeneEntscheidungen, type OffeneEntscheidung, type EntscheidungsArt } from './entscheidungen.ts';
export {
  eiAussehen, eiInfo, bruthausInfo, type EiInfo, type BruthausInfo, type SchierlampenBefund, type EiGenbefund, type EiZuchtziel,
} from './eier.ts';
export {
  bindungsstufe, bindungsstufeDef, stimmungDef, hatEigenheit, verborgenes, benenneDrache, pruefeName, namensvorschlaege,
  schickeInRuhestand, pruefeRuhestand, ahnengalerie, abschiedInfo, type AbschiedInfo, erfahrungsFaktor, erfahrungsStufe, mitErfahrung, type ErfahrungsStufe, istGepraegt, wesenZuege, beinameVon, beinamenIdsVon, pruefeBeinameWahl, waehleBeiname, staerksterWesenszug, type Verborgenes,
} from './drachenleben.ts';
export {
  ehrengaeste, ehrengastWeg, istEhrengastBei, veranstaltungsGrund, type EhrengastBedingung, type EhrengastSchritt, type EhrengastWeg,
} from './ehrengast.ts';
export { bestleistungen, laufbahn, type Bestleistung, type Laufbahn, type LaufbahnDisziplin } from './laufbahn.ts';
export { markiereGelesen, markiereAlleGelesen, ungelesenePost, raeumeEinladungenAuf, briefAnrede, briefTon, ABSENDER } from './post.ts';
export { POST_MAX, ZEITRAUM_BRIEFE_MAX, EINLADUNG_AUFBEWAHREN_WOCHEN, BRIEF_ANREDE, BRIEF_TON, AMTLICHER_GRUSS, type BriefAnredeArt } from './daten/post.ts';
export {
  versorgung, legePlanAn, aenderePlan, weisePlanZu, setzeStandardplan, entfernePlan, trainingsFaktor,
  trainingsDisziplin, anlagenGrund, pruefeTrainingswahl, waehleTraining,
  type Versorgung, type PlanEingabe,
} from './aufzucht.ts';
export {
  veranstaltungenInWoche, kalenderVorschau, veranstaltung, veranstaltungsArt, grundname, type VeranstaltungsArt, festtag, festtagInWoche, festtageImJahr, naechsterFesttag,
  festtagDerWoche, naechsterFesttagFuer, festtagVorschau, naechsterAnlass, type NaechsterAnlass, rennart, rennformatVon, schauformatVon, schiessformatVon, zielbahnVon, imWettbewerb, wettbewerbImAkkusativ, meisterschaftsWoche, naechsteMeisterschaft,
  type Veranstaltung, type Festtag,
} from './festtage.ts';
export {
  rassestandard, standardtreue, standardvergleich, vergleicheAussehen, idealPhaenotyp, idealstandardVon, standardArtVon, type Zuchtziel,
  ERBGANG_NAMEN, type Rassestandard,
  type StandardEintrag, type Standardvergleich, type MerkmalVergleich, type Erbgang,
} from './standard.ts';
export {
  basiswert, schauwert, schauIdealwert, korridor, korridorFuer, korridorEinfluesse, gegnerfeld, feldBesetzung, coachP, erwartungP, rennwert, startFahrwerte, startZielwerte, verschiebung,
  rennGewichte, zielwert, zielwerteVon, zielGewichte, startbedingungen, leistungsbezug, imKorridor, schauErgebnis, schauTeilpunkte, schauBeitraege, SCHAU_TEILE, type SchauTeil, type Basiswert, type KorridorEinfluss,
  type Minispielaufgabe, type FeldStarter, type FeldRenngegner, type SchauGegner, schauMeisterschaftsGegner, type SchiessGegner, type GegnerSchuss, schiessMeisterschaftsGegner, gegnerImFeld, kampfgegner, kampfgegnerIndex, kampfBeiP, startKampfwerte,
  type Kampfgegner, type Kampfgegnerwahl, type Kampfausgang, type Kampfende,
} from './wettbewerb-wertung.ts';
export { kampfwerte, kampfattributeVon, kampfBasiswert, probeKampfaufgabe, probeEchtzeitaufgabe, kampfreflexe, ligaausgangAus, kampfdauer, type KampfNpc, type JedeKampfaufgabe } from './wettbewerb-kampf.ts';
export {
  ligaMitglieder, ligaPaarungen, spieltagIndex, wertetAlsLiga, istGesetztImKampf, SPIELTAG_WOCHEN, type Ligateam, type Ligapaarung,
} from './kampfliga-plan.ts';
export {
  ligatabelle, ligatabelleBisWoche, eigeneZeile, spielplan, naechsterSpieltag, ligaGegner, stammkaempfer, eigenerLigaausgang, baenderStand, ligakampfText,
  startAusgangText, eigeneLiga, type Ligatabelle, type LigaZeile, type SpielplanEintrag, type LigaGegner,
} from './kampfliga.ts';
export {
  turnierSetzliste, turnierTeilnehmerListe, neuesTurnier, aktuellesTurnierMatch, turnierViertelfinalGegner,
  turnierKampfaufgabe, simuliereNpcTurnierMatch, schliesseTurnierRunde, turnierSimuliereOhneUns,
  turnierStatusImJahr, turnierRangliste,
} from './kampfturnier.ts';
export {
  zielfuehrung, zielwind, WINDSTILL, zielscheiben, zieleAufstellen, type Zielschiessaufgabe, type Zielfuehrung, type Zielwind, type Zielscheibe,
} from './zielschiessen.ts';
export { archiviereDrachen, verdichteLebensbuch } from './archiv.ts';
export { titelName, hatTitel, gleicherTitel, goldenerTitel } from './titel.ts';
export {
  besterCoach, pruefeStart, bereiteStartVor, pruefeAntreten, treteAn, startvorbereitung, werteStartAus, werteTurnierRundeAus, personalLauf, zuschauStarts, gestundeteGebuehr, nennungen,
  vorgeschlageneFuehrung, pruefeFuehrung, setzeFuehrung, startzahlenSichtbar, festtagNennbar, offenerSelbstStart, offeneSelbstStarts, belegtNennung, einerJeGestuet,
  einerJeGestuetText, festtagErledigt, ligaRuf, rufDeckelText,
  RUF_JE_FESTTAG_TEXT, veranstaltungFuer, veranstaltungenFuer, klassenGrund, zuchtRuf, zuchtRufDeckel, zuchtRufText, letzteBegegnung, begegnungsSchluessel,
  begegnungsText, meistertitel, zielschiessAufgabe, feldVor, type Ausfuehrung, CHAMPION_MEISTERSCHAFTEN, istChampion, istMeistersieg, archivierteRangliste, archiviereErgebnisse, archiviereWettbewerb,
  type Startvorbereitung, type GegnerAnzeige, type Nennung, type Nennungen, type NennungsOptionen, type PersonalFuehrung, type StartAusgang, type TurnierRundenAusgang, EINER_JE_GESTUET_TEXT,
} from './wettbewerb.ts';
export {
  startaussicht, kampfSiegquote, anschlagbrett, kampfAushang, pokale, ranglistenZeilen, ergebnisWorte, type ErgebnisWorte, EINSCHAETZUNG_NAMEN, type RanglistenZeile, type Pokal, type Startaussicht,
  type Aussichtsstufe, type Einschaetzung, type AussichtZahlen, type Anschlagbrett, type AnschlagEintrag, type KampfAushang,
} from './wettbewerb-anzeige.ts';
export {
  trophaeen, type Trophaee, type TrophaeenArt,
  championtitel, championWeg, type Meistersieg, trophaeenGroesse, trophaeenHerkunft, trophaeenAnlass, preisansage, preiseAmFesttag, preiseDerEhrung, ehrentitel, type TrophaeenGewinn, type Preis,
} from './trophaeen.ts';
export {
  trophaeenzimmer, ausstellbareStuecke, darfAnOrt, erinnerungen, groessteErfolge, wandstuecke, ahnentafel, meisterurkundeVon, moeglicheLagen, moeglicheEhrenplaetze, moeglicheWandplaetze, hatEhrentitel,
  grauschwingeZurRuhe,
  waechterhalleOffen,
  stueckSchluessel, erinnerungsSchluessel,
  pruefeAufstellen, stelleAuf, pruefeInsLager, legeInsLager, raeumePokalschrankAutomatisch,
  pruefeAufhaengen, haengeAuf, pruefeAbnehmen, nimmAb, pruefeWidmung, widmeGedenktafel, pruefeBriefFreigabe, gibBriefFrei,
  pruefeGemaelde, setzeGemaelde, gedenktafelBeimAbschied,
  type TrophaeenzimmerInfo, type RasterInfo, type AusstellstueckInfo, type Besitzstueck, type FundstueckInfo, type StueckOrt,
  type Ausstellplatz, type RasterMoebel, type ErinnerungInfo, type SchleifenAnlass, type WandstueckInfo, type MeisterurkundeInfo,
} from './trophaeenzimmer.ts';
export {
  besitztFundstueck, nimmFundstueckAuf, zimmerMasse, aufbewahrteBriefe, LEERES_TROPHAEENZIMMER, geloesteBannstuecke,
} from './fundstuecke.ts';
export { pruefeLage, freieLagen, gueltigeBelegung, type Belegung, type RasterGrund } from './raster.ts';
export {
  TROPHAEEN_ARTEN, TROPHAEEN_FORM, TROPHAEEN_GROESSE, SELTENHEITEN, SELTENHEIT, BESONDERE_FUNDSTUECKE, LOESBARE_BANNSTUECKE, AUSSTELLORTE,
  RASTER_ORTE, AUSSTELLORT, TROPHAEENZIMMER_STUFEN, ERINNERUNGSARTEN, ERINNERUNGSART, ERINNERUNGSWUERDIGER_BRIEF, ERINNERUNGSWAND, WANDSTUECKE,
  TROPHAEENZIMMER_GRUENDE,
  type Groesse, type Rastermass, type Seltenheit, type FundstueckHerkunft, type FundstueckDef, type FundstueckId, type Ausstellort,
  type Rasterort, type StueckArt, type Wandtauglich, type ErinnerungsArt, type WandstueckBedingung, type WandstueckId,
} from './daten/trophaeenzimmer.ts';
export {
  ZUECHTER, LAUFBAHN, AUSHAENGESCHILD, RIVALEN_POST, RIVALEN_BRIEFE, RIVALEN_ANLASS, BEGEGNUNGS_ANLAESSE, BEGEGNUNG_LABEL, RIVALEN_VORSTELLUNG,
  VERHAELTNIS_STUFEN, VERHAELTNIS_STUFE, VERHAELTNIS_HOECHSTENS, type Verhaeltnisstufe,
  type ZuechterDef, type Charakterzug, type Laufbahnphase, type LaufbahnDef, type RivalenAnlass, type BriefVorlage,
  type BegegnungsAnlass, type VorstellungsVorlage,
} from './daten/rivalen.ts';
export {
  RIVALEN_MIT_GESICHT, bekannteRivalen, rivaleBegegnet, ersteBegegnung, merkeRivalenBegegnungen, rivalenVorstellung,
  istRivaleId, aushaengeschildImBrief, rivalenGestuet, zuechter, zuechterName, aushaengeschild, aushaengeschildGeneration,
  fruehereAushaengeschilder, aushaengeschilderImFeld, aushaengeschildFuer, istAushaengeschild, mitAushaengeschildern, rivalenBilanz, rivalenKarte,
  rivalenUebersicht, rivalenAkten, type RivalenAkten, type Aushaengeschild, type AushaengeschildImJahr, type AushaengeschildImFeld, type Ausgang,
  type RivalenBegegnung, type RivalenBilanz, type RivalenKarte, type RivalenVorstellung,
} from './rivalen.ts';
export { rivalenPost } from './rivalen-post.ts';
/** Besuch auf dem Gestüt (ADR 0054). */
export {
  besuchInfo, offenerBesuch, besuchBis, besuchsRivale, besuchsWunschText, erfuelltBesuchswunsch, pruefeBesuchZeigen, zeigeBesuch, pruefeBesuchAbsagen, sageBesuchAb,
  type BesuchInfo, type BesuchsKandidat, type BesuchsStatus,
} from './besuch.ts';
export { BESUCH_REGELN, BESUCH_GAESTE, BESUCH_GAESTE_IDS, type BesuchsGast, type BesuchsWunsch } from './daten/besuch.ts';
/** Verhältnis zu den Rivalen und eigener Festtag (ADR 0049). */
export { rivalenVerhaeltnis, verhaeltnisMindestens, mitVerhaeltnis, type RivalenVerhaeltnis } from './rivalen-verhaeltnis.ts';
export {
  festkosten, festRuf, naechsterFesttermin, moeglicheGaeste, festGrund, festStufeGrund, pruefeEigenesFest, richteFestAus, angesetztesFest, type Festkosten,
} from './eigenes-fest.ts';
/** Szenario-Modus (ADR 0056). */
export { szenarioInfo, szenarioKarte, szenarioKarten, szenarioZielText, zielErreicht, type SzenarioInfo, type SzenarioKarte } from './szenario.ts';
export {
  SZENARIEN, SZENARIO_IDS, SZENARIO_STUFEN, type SzenarioDef, type SzenarioId, type SzenarioStufe, type SzenarioZiel,
  SZENARIO_TEXTE,
} from './daten/szenarien.ts';
/** Ankauf beim Krämer (ADR 0055). */
export { kraemerGesuch, kraemerAnkauf, pruefeFundverkauf, verkaufeFunde, type KraemerGesuch, type KraemerAnkauf } from './kraemer.ts';
export { KRAEMER_ANKAUF, type KraemerWare, type KraemerZiel } from './daten/kraemer.ts';
/** Zuchttausch mit Rivalen (ADR 0053). */
export { TAUSCH } from './daten/zuchttausch.ts';
export {
  tauschGrund, tauschangebot, gegengaben, pruefeGegengabe, pruefeZuchttausch, tauscheEi, type Tauschangebot, type TauschEiInfo,
} from './zuchttausch.ts';
export {
  FEST_STUFEN, FEST_STUFE, FEST_ARTEN, FEST_ART, FEST_NAME, FEST_VORLAUF, type FestStufe, type FestStufeDef, type FestArt, type FestArtDef, type Ausschreibung,
} from './daten/eigenes-fest.ts';
export {
  PINNWAND, PINNWAND_ART, PINNWAND_ARTEN, PINNWAND_GRUPPE, PINNWAND_GRUPPEN, PINNWAND_BRIEF, ZETTELFORMEN, AUSSCHNITT_ANLAESSE, AUSSCHNITT_TEXTE,
  PINNWAND_TEXTE, ZIEL_AB, ZIEL_ARTEN, type ZielArt, type PinnwandArt, type PinnwandGruppe, type Zettelform, type AusschnittAnlass,
} from './daten/pinnwand.ts';
export {
  pinnwand, sehePinnwandAn, zeitungsausschnitte, type Pinnwand, type PinnwandEintrag, type PinnwandGruppeInfo, type PinnwandZiel,
  type Zeitungsausschnitt,
} from './pinnwand.ts';
export { naechstesZiel, type NaechstesZiel } from './naechstes-ziel.ts';
export {
  jahreswertung, jahreswertungVorrechnen, wertungsRangliste, wertungsTitel, ehreGestuete, type Jahreswertung, type Wertungstabelle, type GestuetPunkte,
} from './jahreswertung.ts';
export {
  angebotsInfo, kaufeDrache, pruefeKauf, pruefeVerkauf, verkaufeDrache, verkaufspreis, verkaufsRuf, marktwert, qualitaet, moeglicheZertifikate,
  type Angebotsinfo,
} from './markt.ts';
export {
  baueAus, ausbauPreis, pruefeAusbau, gebaeudeInfo, kaufeGeraet, pruefeGeraetekauf, laborSperre, belegteStellplaetze, geraetPreis,
  stellePersonalEin, pruefeEntlassen, entlassePersonal, personalKandidaten, personalAusgelernt, personalErfahrungSchwelle, personalAbwesend,
  personalStatus, fortbildungPreis, pruefeFortbildung, schickeAufFortbildung, setzeAssistenzmodus, setzeOhneAbschied,
  wappenAendernPreis, pruefeWappenAenderung, aendereWappen,
  type GebaeudeInfo, type PersonalEntwicklungInfo,
} from './gestuet.ts';
/** Atelier der Malerin (ADR 0010): Umdekorieren als laufender Auftrag, Briefe der Malerin. */
export {
  DEKO_RAUM_GEBAEUDE, dekoRaumStufe, istUmdekorierenKostenlosNachAusbau, umdekorierPreis, pruefeUmdekorieren,
  beauftrageUmdekorieren, liefereEntwuerfe, erstatteUmdekorieren, meldePortraet,
} from './atelier.ts';
export { DEKO_RAUM_AKKUSATIV } from './daten/atelier.ts';
/** Stellwerte eines Schwierigkeitsgrads (Code-Review F13): die eine Stelle für Startgold, Preise und Gegnerstärke. */
export {
  STELLGROESSEN, SCHWIERIGKEITEN, SCHWIERIGKEIT_OHNE_WAHL, SCHWIERIGKEIT_REIHENFOLGE, SCHWIERIGKEIT_NAME, type Stellgroesse, type Stellwerte,
} from './daten/schwierigkeit.ts';
export { stellwerte, startgeld, preisNachGrad, futterpreis, gegnerStaerke, gegnerFuehrungHoechstens, type GegnerStaerke } from './stellwerte.ts';
export {
  sichtbareInfo, artmass, zuchtnotizbuch, bekannteGenotypen, prognose, fuenfStufen, NOTIZBUCH_LOCI, PROGNOSE_LOCI, hatGeraet,
  wissenschaftlerStufe, bekannteGeraete, genGeraete, phaenotypLabel, verdecktIm, auspraegungImTier, type AuspraegungArt,
  type SichtbareInfo, type WertAnzeige, type TraegerAnzeige, type BekannterGenotyp, type Prognose, type LocusPrognose,
  type ElternAnlagen, type KopienAnteile, type ZuchtzielAussicht, type ZuchtzielPrognose,
  type Verweis, type BindungsAnzeige, type EigenheitAnzeige,
} from './wissen.ts';
export {
  codex,
  type CodexArt, type CodexHybrid, type CodexFarbschlag, type CodexAllel, type CodexLocus, type CodexGenGruppe, type CodexBesonderheit,
  type CodexZaehler, type CodexInfo,
} from './codex.ts';
export {
  serialisiere, deserialisiere, leseSpielstand, migriere, MIGRATIONEN, AELTESTE_LADBARE_VERSION, type GelesenerSpielstand, type Migration,
} from './speichern.ts';
export { genschema, kompaktesGenom, leseKompaktesGenom, type Genschema } from './speicherform.ts';
