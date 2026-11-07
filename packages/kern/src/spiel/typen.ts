/**
 * Spielstand und Spielobjekte (zweiter Vertical Slice, ADR 0007). Alles ist reine, JSON-serialisierbare
 * Datenstruktur; Aktionen liefern immer einen neuen Spielstand und verändern den alten nicht.
 */
import type { Stammbaum } from '../abstammung.ts';
import type { ArtId } from '../daten/referenz-aussehen.ts';
import type { ErbkrankheitId } from '../daten/erbkrankheiten.ts';
import type { AllelId, Genom, Geschlecht, LocusId } from '../genetik/typen.ts';
import type { Artanteile } from '../kreuzbarkeit.ts';

/**
 * Version 2: wenige Drachen, Gebäude mit Ausbaustufen, Drachenleben (ADR 0007). Version 1 wird nicht migriert.
 * Version 3: Prägung des Lieblingsfutters in der Aufzucht (`Praegung.futter`), angeschriebenes Nenngeld
 * (`Start.gestundet`, `StartErgebnis.einbehalten`); Version-2-Stände werden migriert.
 */
export const SPIELSTAND_VERSION = 3;

export type Disziplin = 'schau' | 'rennen';
export type Lebensphase = 'schluepfling' | 'jungdrache' | 'halbstarker' | 'adult' | 'alt';
/** Lebensabschnitt (drachenleben.md): Jugend bis erwachsen, Blüte bis etwa 7 Jahre, Veteran ab 8, Alt nach `LIFE`. */
export type Lebensabschnitt = 'jugend' | 'bluete' | 'veteran' | 'alt';
export type Jahreszeit = 'fruehling' | 'sommer' | 'herbst' | 'winter';
export type FutterId = 'hammel' | 'fisch' | 'kohle' | 'erz' | 'beeren';
export type Naehrstoff = 'protein' | 'fett' | 'mineralien' | 'pigmente' | 'element';
export type GeraetId = 'messstand' | 'pigmentprisma' | 'blutprobenkasten' | 'erbfolgeAbakus' | 'schierlampe';
export type WissenschaftlerFach = 'talentspaeher' | 'tieraerztin';
export type Liga = 'dorf' | 'regional';
export type Streckenprofil = 'sprint' | 'langstrecke' | 'bergpass';
/** Schau-Klasse: Rassestandard einer Art oder offene Klasse (bester passender Standard). */
export type SchauKlasse = ArtId | 'offen';
/** Gebäude mit Ausbaustufen (wirtschaft-und-progression.md). Weitere (Trainingsplatz, Ahnengalerie, Personalhaus) folgen in Phase 5. */
export type GebaeudeId = 'stall' | 'bruthaus' | 'labor' | 'kontor' | 'sonnenwiese';

/** Bindungsstufen (drachenleben.md): Scheu 0–19, Vertraut 20–49, Verbunden 50–79, Seelenband 80–100. */
export type Bindungsstufe = 'scheu' | 'vertraut' | 'verbunden' | 'seelenband';
/** Stimmung, wöchentlich neu bestimmt. */
export type Stimmung = 'missmutig' | 'ruhig' | 'zufrieden' | 'uebermuetig';

export type EigenheitId =
  | 'angeber' | 'lampenfieber' | 'draufgaenger' | 'eitel' | 'sonnenanbeter' | 'gesellig' | 'anhaenglich'
  | 'eigensinnig' | 'naschkatze' | 'lernbegierig' | 'faulpelz' | 'beschuetzer' | 'fuersorglich'
  | 'schmetterlingsjaeger' | 'schnarcher' | 'sternengucker';
/** Lieblingsbeschäftigung (im Slice wirkt sie beim Tagewerk „spielen“). */
export type Beschaeftigung = 'spielen' | 'fliegen' | 'schwimmen' | 'graben' | 'sonnenbaden';
export type VorliebeArt = 'lieblingsfutter' | 'abneigung' | 'beschaeftigung';
/** Wie etwas aufgedeckt wurde; die Verhaltensforscherin kommt in Phase 5. */
export type Aufdeckquelle = 'spielen' | 'beobachtung' | 'forscherin';

/** Körperliche Leistungsattribute mit Ausprägung (entwickeln sich durch Wachstum und Training). */
export type Leistungsattribut =
  | 'staerke' | 'masse' | 'panzerung' | 'ausdauer' | 'geschwindigkeit' | 'wendigkeit'
  | 'odemKraft' | 'odemReichweite' | 'praezision' | 'konstitution';

export const LEISTUNGSATTRIBUTE: readonly Leistungsattribut[] = [
  'staerke', 'masse', 'panzerung', 'ausdauer', 'geschwindigkeit', 'wendigkeit',
  'odemKraft', 'odemReichweite', 'praezision', 'konstitution',
];

export const DISZIPLINEN: readonly Disziplin[] = ['schau', 'rennen'];

/** Zertifikat eines Verkäufers – wahr, aber nur für einen Bereich. */
export type Zertifikat =
  | { readonly typ: 'frei'; readonly krankheit: ErbkrankheitId }
  | { readonly typ: 'reinerbig'; readonly locus: LocusId; readonly allel: AllelId };

export interface Aufdeckung {
  readonly woche: number;
  readonly quelle: Aufdeckquelle;
}

export interface Eigenheit {
  readonly id: EigenheitId;
  /** `null` = noch unbekannt; wirkt trotzdem. */
  readonly aufgedeckt: Aufdeckung | null;
}

export interface Vorlieben {
  readonly lieblingsfutter: FutterId;
  readonly abneigung: FutterId;
  readonly beschaeftigung: Beschaeftigung;
  readonly aufgedeckt: Readonly<Record<VorliebeArt, Aufdeckung | null>>;
}

/** Prägung in der Aufzucht (bis zum Halbstarken): Grundlage für Eigenheiten. */
export interface Praegung {
  /** Tagewerke persönlicher Zuwendung in der Jugend. */
  readonly zuwendung: number;
  /** Wochen mit abwechslungsreichem Futter (mindestens vier Sorten) in der Jugend. */
  readonly abwechslung: number;
  /** Portionen je Futtersorte in der Jugend (Plan je Woche aufsummiert): prägt das Lieblingsfutter. */
  readonly futter: Readonly<Partial<Record<FutterId, number>>>;
}

export type LebensbuchArt =
  | 'schlupf' | 'ankunft' | 'namensgebung' | 'phasenwechsel' | 'zuchtreif' | 'eigenheit' | 'vorliebe' | 'bindung'
  | 'ersterStart' | 'sieg' | 'titel' | 'nachkommen' | 'abgabe' | 'ruhestand' | 'abschied';

export interface LebensbuchEintrag {
  readonly woche: number;
  readonly art: LebensbuchArt;
  readonly text: string;
  /** Bezug, z. B. Veranstaltungs-, Ei- oder Drachen-ID. */
  readonly bezug?: string;
}

export interface Drache {
  readonly id: string;
  /** Voller Name (bei eigener Zucht mit Zwingername, z. B. „Funkel vom Aschenhorst“). */
  readonly name: string;
  /** Rufname für knappe Anzeigen („Funkel“). */
  readonly rufname: string;
  /** Schlüpflinge sind zunächst unbenannt (Platzhaltername + Kennzeichen). */
  readonly benannt: boolean;
  /** Verbandskennzeichen, z. B. „AS-17“. */
  readonly kennzeichen: string;
  readonly genom: Genom;
  readonly geschlecht: Geschlecht;
  /** Genetisch ZZ, durch Bruttemperatur zum Weibchen umgekehrt (nur mit Schierlampe/Labor erkennbar). */
  readonly umgekehrt: boolean;
  readonly musterSeed: number;
  readonly artanteile: Artanteile;
  /** Absolute Woche des Schlupfs (negativ bei älteren Gründern). */
  readonly geschluepft: number;
  readonly mutter: string | null;
  readonly vater: string | null;
  /**
   * `stall`: im Gestüt (Box, Schlüpflinge im Bruthaus); `ruhestand`: auf der Sonnenwiese (keine Box);
   * `verkauft`: abgegeben, bleibt im Zuchtbuch; `verabschiedet`: verstorben, in der Ahnengalerie.
   */
  readonly status: 'stall' | 'ruhestand' | 'verkauft' | 'verabschiedet';
  readonly herkunft: 'start' | 'zucht' | 'markt';
  readonly zertifikate: readonly Zertifikat[];
  /** Erreichter Anteil des Potenzials je Leistungsattribut (0–1). Ausprägung = Potenzial · Entwicklung · Altersfaktor. */
  readonly entwicklung: Readonly<Record<Leistungsattribut, number>>;
  /** Anteil der genetischen Glanz-Obergrenze (0–1), folgt Fett- und Pigmentversorgung und Pflege. */
  readonly glanz: number;
  /** Futter-Pigmente (0–1): verschieben die Farbintensität leicht. */
  readonly pigmentierung: number;
  /** Endgrößenfaktor (0,75–1); sinkt bei Mangel im kritischen Wachstumsfenster dauerhaft. */
  readonly endgroesse: number;
  /** Bindung 0–100, Stufen siehe `bindungsstufe`. */
  readonly bindung: number;
  /** Stimmung der letzten Woche. */
  readonly stimmung: Stimmung;
  readonly erschoepfung: number;
  readonly uebergewicht: number;
  /** Präsentationsschliff aus dem Schautraining (0–1). */
  readonly praesentation: number;
  /** Erfahrung je Disziplin (0–100): Basiswert · (1 + 0,08 · Erfahrung/100). */
  readonly erfahrung: Readonly<Record<Disziplin, number>>;
  /** 2–3 Eigenheiten, festgelegt beim Übergang zum Halbstarken (vorher leer). */
  readonly eigenheiten: readonly Eigenheit[];
  readonly vorlieben: Vorlieben;
  readonly praegung: Praegung;
  readonly lebensbuch: readonly LebensbuchEintrag[];
  /** Eigener Futter-/Trainingsplan; `null` = Standardplan der Lebensphase. */
  readonly planId: string | null;
  /** Fruchtbarkeit als Hybrid (1 = voll, ~0,1 = meist steril). */
  readonly fruchtbarkeitsFaktor: number;
  readonly letzteVerpaarung: number | null;
  readonly letztesGelege: number | null;
  readonly titel: readonly string[];
}

/**
 * Ei im Bruthaus. Frisch gelegte Eier lagern ungebrütet (höchstens zwei Wochen); der Spieler entscheidet,
 * ob er sie in ein Nest legt (`bruteAus`) oder abgibt (`gibEiAb`).
 */
export interface Ei {
  readonly id: string;
  readonly genom: Genom;
  readonly musterSeed: number;
  readonly mutter: string;
  readonly vater: string;
  readonly artanteile: Artanteile;
  readonly gelegt: number;
  readonly zustand: 'gelagert' | 'nest';
  /** Woche, ab der das Ei im Nest liegt. */
  readonly brutBeginn: number | null;
  readonly schlupfWoche: number | null;
  /** Bruttemperatur ab dem Einlegen ins Nest. */
  readonly bruttemperatur: number | null;
  /** Vitalität: Schlupfchance ohne Temperatureinfluss (Kreuzbarkeit · eigenes Genom · Brutpflege der Eltern). */
  readonly vitalitaet: number;
  /** Tagewerke Brutpflege durch den Züchter. */
  readonly brutpflege: number;
  readonly fruchtbarkeitsFaktor: number;
  /** Das erste Ei des Spiels schlüpft sicher (Einstieg). */
  readonly schlupfSicher?: boolean;
}

export interface Plan {
  readonly id: string;
  readonly name: string;
  /** Portionen je Woche. */
  readonly futter: Readonly<Partial<Record<FutterId, number>>>;
  readonly training: Disziplin | null;
}

export interface Personal {
  readonly id: string;
  readonly name: string;
  readonly rolle: 'coach' | 'wissenschaftler';
  /** Coach: Disziplin oder alle (Stallbursche). */
  readonly disziplin?: Disziplin | 'alle';
  readonly fach?: WissenschaftlerFach;
  /** Coach-Skill (0–10) bzw. Wissenschaftler-Stufe (1 Anfänger … 3 Experte). */
  readonly stufe: number;
  /** Gehalt je Woche. */
  readonly gehalt: number;
}

export interface Angebot {
  readonly id: string;
  readonly drache: Drache;
  readonly preis: number;
  readonly quelle: 'wildfang' | 'zuechter';
}

export interface Gegner {
  readonly name: string;
  readonly gestuet: string;
  readonly art: ArtId;
  /** Basiswert einschließlich Erfahrung. */
  readonly basiswert: number;
  /** Erfahrung in der Disziplin (0–100). */
  readonly erfahrung: number;
  /** Bindung zum eigenen Züchter (verschiebt die Korridor-Obergrenze wie bei eigenen Drachen). */
  readonly bindungsstufe: Bindungsstufe;
  readonly korridor: Korridor;
  readonly ergebnis: number;
}

export interface Korridor {
  readonly min: number;
  readonly max: number;
}

/** Vorbereiteter Start (Nennung angenommen, Startgebühr bezahlt). */
export interface Start {
  readonly id: string;
  readonly veranstaltungId: string;
  readonly drachenId: string;
  readonly woche: number;
  readonly basiswert: number;
  readonly korridor: Korridor;
  /** Angeschriebene Startgebühr (Dorfliga bei leerer Truhe): wird vom Preisgeld einbehalten. */
  readonly gestundet?: number;
}

export interface Platzierung {
  readonly name: string;
  readonly gestuet: string;
  readonly ergebnis: number;
  readonly eigen: boolean;
}

export interface StartErgebnis {
  readonly startId: string;
  readonly veranstaltungId: string;
  readonly drachenId: string;
  readonly woche: number;
  readonly p: number;
  readonly quelleP: 'spieler' | 'assistenz' | 'coach';
  readonly ergebnis: number;
  readonly platz: number;
  readonly teilnehmer: number;
  readonly rangliste: readonly Platzierung[];
  readonly preisgeld: number;
  readonly rufAenderung: number;
  /** Zuwachs an Erfahrung in der Disziplin. */
  readonly erfahrung: number;
  /** Vom Preisgeld einbehaltene, angeschriebene Startgebühr (ohne Preisgeld als Schuld abgebucht). */
  readonly einbehalten?: number;
}

/**
 * Persönliche Zuwendung (drachenleben.md, „Tagewerke“). Im Slice: trainieren, pflegen, spielen, Brutpflege.
 * `technik` und `ausflug` sind für Phase 5 vorgesehen und noch nicht planbar.
 */
export type Taetigkeit = 'trainieren' | 'pflegen' | 'spielen' | 'brutpflege' | 'technik' | 'ausflug';

export interface Tagewerk {
  readonly taetigkeit: Taetigkeit;
  /** Drachen-ID; bei Brutpflege auch eine Ei-ID. */
  readonly ziel: string;
  /** Nur „trainieren“ (später auch „technik“). */
  readonly disziplin?: Disziplin;
  /** Phase 5: geübte Technik. */
  readonly technik?: string;
  /** Phase 5: Ausflugsziel. */
  readonly ausflugsziel?: string;
}

export type BriefArt = 'wochenbrief' | 'einladung' | 'urkunde' | 'verband' | 'abschied' | 'mitteilung';

export interface Brief {
  readonly id: string;
  readonly woche: number;
  readonly absender: string;
  readonly betreff: string;
  /** Absätze durch Leerzeilen, Aufzählungen mit „– “. */
  readonly text: string;
  readonly art: BriefArt;
  readonly gelesen: boolean;
  readonly drachenId?: string;
  readonly veranstaltungId?: string;
}

export interface AhnenEintrag {
  readonly drachenId: string;
  readonly name: string;
  readonly geschluepft: number;
  /** Woche des Abschieds. */
  readonly verabschiedet: number;
  readonly titel: readonly string[];
  readonly siege: number;
  /** Rahmen des Porträts nach Titeln. */
  readonly rahmen: 'holz' | 'silber' | 'gold';
}

export interface Spielstand {
  readonly version: number;
  /** Zustand des Zufallsgenerators: jede zufällige Aktion verbraucht einen Strom (Seed + Zähler). */
  readonly zufall: { readonly seed: number; readonly zaehler: number };
  /** Absolute Spielwoche (0 = Jahr 1, Woche 1). */
  readonly woche: number;
  readonly gestuet: {
    readonly name: string;
    /** Kürzel für Verbandskennzeichen, z. B. „AS“. */
    readonly kuerzel: string;
    readonly geld: number;
    readonly ruf: number;
    readonly goennerHilfen: number;
  };
  /** Ausbaustufe je Gebäude (1 = Grundstufe; 0 wäre ein Bauplatz). */
  readonly gebaeude: Readonly<Record<GebaeudeId, number>>;
  readonly drachen: Readonly<Record<string, Drache>>;
  readonly eier: Readonly<Record<string, Ei>>;
  readonly stammbaum: Stammbaum;
  readonly bruthaus: { readonly temperatur: number };
  readonly plaene: Readonly<Record<string, Plan>>;
  readonly standardPlaene: Readonly<Record<Lebensphase, string>>;
  readonly personal: readonly Personal[];
  readonly geraete: readonly GeraetId[];
  readonly markt: {
    readonly angebot: readonly Angebot[];
    /** Marktsättigung je Art bzw. „mischling“ (0–0,6), erholt sich wöchentlich. */
    readonly saettigung: Readonly<Record<string, number>>;
    readonly aufgefrischt: number;
  };
  readonly wettbewerb: {
    readonly offeneStarts: readonly Start[];
    readonly ergebnisse: readonly StartErgebnis[];
  };
  /** Tagewerke dieser Woche und der Vorwoche („wie letzte Woche“). */
  readonly tagewerke: { readonly geplant: readonly Tagewerk[]; readonly vorwoche: readonly Tagewerk[] };
  /** Briefe, neueste zuletzt. */
  readonly post: readonly Brief[];
  readonly ahnengalerie: readonly AhnenEintrag[];
  readonly einstellungen: { readonly assistenzmodus: boolean };
  /** Laufende Nummer für IDs. */
  readonly naechsteNummer: number;
}

export type EreignisArt =
  | 'schlupf' | 'taubesEi' | 'eiVerfallen' | 'phasenwechsel' | 'jahreszeit' | 'neuesJahr' | 'markt' | 'wettbewerb'
  | 'warnung' | 'mangel' | 'insolvenz' | 'notizbuch' | 'kosten' | 'tagewerk' | 'entdeckung' | 'bindung' | 'abschied';

export interface Ereignis {
  readonly art: EreignisArt;
  readonly text: string;
  readonly drachenId?: string;
}

export interface Wochenbericht {
  /** Die abgeschlossene Woche (absolut). */
  readonly woche: number;
  readonly jahr: number;
  readonly wocheImJahr: number;
  readonly jahreszeit: Jahreszeit;
  readonly ereignisse: readonly Ereignis[];
  readonly finanzen: {
    readonly futter: number;
    readonly unterhalt: number;
    readonly personal: number;
    readonly notunterbringung: number;
    readonly verbandsgebuehr: number;
    readonly ausgaben: number;
    readonly kontostand: number;
  };
}

/** Fehler bei unzulässigen Aktionen; `code` für die App, `message` lesbar auf Deutsch. */
export class Spielfehler extends Error {
  readonly code: string;
  constructor(code: string, nachricht: string) {
    super(nachricht);
    this.name = 'Spielfehler';
    this.code = code;
  }
}
