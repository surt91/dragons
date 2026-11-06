/**
 * Spielstand und Spielobjekte des Vertical Slice. Alles ist reine, JSON-serialisierbare
 * Datenstruktur; Aktionen liefern immer einen neuen Spielstand und verändern den alten nicht.
 */
import type { Stammbaum } from '../abstammung.ts';
import type { ArtId } from '../daten/referenz-aussehen.ts';
import type { ErbkrankheitId } from '../daten/erbkrankheiten.ts';
import type { AllelId, Genom, Geschlecht, LocusId } from '../genetik/typen.ts';
import type { Artanteile } from '../kreuzbarkeit.ts';

export const SPIELSTAND_VERSION = 1;

export type Disziplin = 'schau' | 'rennen';
export type Lebensphase = 'schluepfling' | 'jungdrache' | 'halbstarker' | 'adult' | 'alt';
export type Jahreszeit = 'fruehling' | 'sommer' | 'herbst' | 'winter';
export type FutterId = 'hammel' | 'fisch' | 'kohle' | 'erz' | 'beeren';
export type Naehrstoff = 'protein' | 'fett' | 'mineralien' | 'pigmente' | 'element';
export type GeraetId = 'messstand' | 'pigmentprisma' | 'blutprobenkasten' | 'erbfolgeAbakus';
export type WissenschaftlerFach = 'talentspaeher' | 'tieraerztin';
export type Liga = 'dorf' | 'regional';
export type Streckenprofil = 'sprint' | 'langstrecke' | 'bergpass';
/** Schau-Klasse: Rassestandard einer Art oder offene Klasse (bester passender Standard). */
export type SchauKlasse = ArtId | 'offen';

/** Körperliche Leistungsattribute mit Ausprägung (entwickeln sich durch Wachstum und Training). */
export type Leistungsattribut =
  | 'staerke' | 'masse' | 'panzerung' | 'ausdauer' | 'geschwindigkeit' | 'wendigkeit'
  | 'odemKraft' | 'odemReichweite' | 'praezision' | 'konstitution';

export const LEISTUNGSATTRIBUTE: readonly Leistungsattribut[] = [
  'staerke', 'masse', 'panzerung', 'ausdauer', 'geschwindigkeit', 'wendigkeit',
  'odemKraft', 'odemReichweite', 'praezision', 'konstitution',
];

/** Zertifikat eines Verkäufers – wahr, aber nur für einen Bereich. */
export type Zertifikat =
  | { readonly typ: 'frei'; readonly krankheit: ErbkrankheitId }
  | { readonly typ: 'reinerbig'; readonly locus: LocusId; readonly allel: AllelId };

export interface Drache {
  readonly id: string;
  readonly name: string;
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
  /** Verkaufte Tiere bleiben im Zuchtbuch. */
  readonly status: 'stall' | 'verkauft';
  readonly herkunft: 'start' | 'zucht' | 'markt';
  readonly zertifikate: readonly Zertifikat[];
  /** Erreichter Anteil des Potenzials je Leistungsattribut (0–1). Ausprägung = Potenzial · Entwicklung. */
  readonly entwicklung: Readonly<Record<Leistungsattribut, number>>;
  /** Anteil der genetischen Glanz-Obergrenze (0–1), folgt Fett- und Pigmentversorgung. */
  readonly glanz: number;
  /** Futter-Pigmente (0–1): verschieben die Farbintensität leicht. */
  readonly pigmentierung: number;
  /** Endgrößenfaktor (0,75–1); sinkt bei Mangel im kritischen Wachstumsfenster dauerhaft. */
  readonly endgroesse: number;
  readonly bindung: number;
  readonly erschoepfung: number;
  readonly uebergewicht: number;
  /** Präsentationsschliff aus dem Schautraining (0–1). */
  readonly praesentation: number;
  /** Eigener Futter-/Trainingsplan; `null` = Standardplan der Lebensphase. */
  readonly planId: string | null;
  /** Fruchtbarkeit als Hybrid (1 = voll, ~0,1 = meist steril). */
  readonly fruchtbarkeitsFaktor: number;
  readonly letzteVerpaarung: number | null;
  readonly letztesGelege: number | null;
  readonly titel: readonly string[];
}

export interface Ei {
  readonly id: string;
  readonly genom: Genom;
  readonly musterSeed: number;
  readonly mutter: string;
  readonly vater: string;
  readonly artanteile: Artanteile;
  readonly gelegt: number;
  readonly schlupfWoche: number;
  readonly bruttemperatur: number;
  /** Schlupfchance des Eis (Kreuzbarkeit · eigenes Genom · Brutpflege · Temperatur). */
  readonly schlupfchance: number;
  readonly fruchtbarkeitsFaktor: number;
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
  readonly basiswert: number;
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
}

export interface Spielstand {
  readonly version: number;
  /** Zustand des Zufallsgenerators: jede zufällige Aktion verbraucht einen Strom (Seed + Zähler). */
  readonly zufall: { readonly seed: number; readonly zaehler: number };
  /** Absolute Spielwoche (0 = Jahr 1, Woche 1). */
  readonly woche: number;
  readonly gestuet: {
    readonly name: string;
    readonly geld: number;
    readonly ruf: number;
    readonly stallplaetze: number;
    readonly goennerHilfen: number;
  };
  readonly drachen: Readonly<Record<string, Drache>>;
  readonly eier: Readonly<Record<string, Ei>>;
  readonly stammbaum: Stammbaum;
  readonly brutkammer: { readonly temperatur: number };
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
  readonly einstellungen: { readonly assistenzmodus: boolean };
  /** Laufende Nummer für IDs. */
  readonly naechsteNummer: number;
}

export type EreignisArt =
  | 'schlupf' | 'taubesEi' | 'phasenwechsel' | 'jahreszeit' | 'neuesJahr' | 'markt' | 'wettbewerb'
  | 'warnung' | 'mangel' | 'insolvenz' | 'notizbuch' | 'kosten';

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
