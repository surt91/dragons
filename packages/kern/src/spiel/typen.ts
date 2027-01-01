/**
 * Spielstand und Spielobjekte (zweiter Vertical Slice, ADR 0007). Alles ist reine, JSON-serialisierbare
 * Datenstruktur; Aktionen liefern immer einen neuen Spielstand und verändern den alten nicht.
 */
import type { FotoAugen, FotoFormat, FotoOrtId, FotoPose, FotoRegler } from './daten/foto.ts';
import type { VorhabenId } from './daten/vorhaben.ts';
import type { HornTyp, RueckenTyp, SchwanzSpitze } from '../aussehen.ts';
import type { Stammbaum } from '../abstammung.ts';
import type { ArtId } from '../daten/referenz-aussehen.ts';
import type { SpielArt } from './daten/arten.ts';
import type { Farbfamilie, MusterWunsch } from './daten/auftraege.ts';
import type { BesuchsGast, BesuchsWunsch } from './daten/besuch.ts';
import type { Ausschreibung } from './daten/eigenes-fest.ts';
import type { BegegnungsAnlass, RivalenAnlass } from './daten/rivalen.ts';
import type { Ligaausgang, RivaleId, Turnierrunde } from './daten/wettbewerb.ts';
import type { FundstueckId } from './daten/trophaeenzimmer.ts';
import type { BeinameId, GegenstandId, GeruechtId } from './daten/abenteuer.ts';
import type { GlueckId } from './daten/gluecksbringer.ts';
import type { BrutModus } from './daten/aufzucht.ts';
import type { WahlIndex } from './daten/ausfluege.ts';
import type { HortstueckId } from './daten/hortstuecke.ts';
import type { ErbkrankheitId } from '../daten/erbkrankheiten.ts';
import type { SzenarioId } from './daten/szenarien.ts';
import type { AllelId, Genom, Geschlecht, LocusId } from '../genetik/typen.ts';
import type { Artanteile } from '../kreuzbarkeit.ts';
import {
  DISZIPLINEN, KAMPFARTEN, LEISTUNGSATTRIBUTE, type Bindungsstufe, type Disziplin, type EigenheitId, type Jahreszeit,
  type Kampfart, type Leistungsattribut, type Liga, type Rennklasse, type Streckenprofil, type Zielbahn,
} from './id-typen.ts';

export {
  DISZIPLINEN, KAMPFARTEN, LEISTUNGSATTRIBUTE, type Bindungsstufe, type Disziplin, type EigenheitId, type Jahreszeit,
  type Kampfart, type Leistungsattribut, type Liga, type Rennklasse, type Streckenprofil, type Zielbahn,
};

/**
 * Version 2: wenige Drachen, Gebäude mit Ausbaustufen, Drachenleben (ADR 0007). Version 1 wird nicht migriert.
 * Version 3: Prägung des Lieblingsfutters in der Aufzucht (`Praegung.futter`), angeschriebenes Nenngeld
 * (`Start.gestundet`, `StartErgebnis.einbehalten`); Version-2-Stände werden migriert.
 * Version 4: Festtage und drei Ligen (ADR 0011, 0013), ein selbst geführter Start je Festtag (`Start.fuehrung`,
 * ADR 0014), Begegnungen mit den Rivalen-Gestüten und Ehrungen der Jahreswertung (`wettbewerb.begegnungen`,
 * `wettbewerb.ehrungen`), Ergebnisse mit Liga, Disziplin und Name der Veranstaltung; Version-3-Stände werden migriert.
 * Block Zucht (ADR 0012, noch Version 4): Halter und Schlupfbriefe, Zuchtbuch, Rückdeckung und Deckkatalog
 * (`stand.zucht`), Kinderstube (`Drache.kinderstube`), Wissen aus dem Ei (`Drache.befund`), seltene Ereignisse
 * (`Ei.besonderheit`), Farbschläge.
 * Block Zeit und Zuwendung (ADR 0013, noch Version 4): „Weiter“ bis zum nächsten Halt (`stand.zeit`), Schwerpunkte
 * und besondere Tage je Jahreszeit statt Tagewerken je Woche (`stand.zuwendung`, `stand.tagewerke` entfällt),
 * Techniken, Schauvorbereitung und Bindungsmomente am Drachen.
 * Version 5: verdichtete Datei – Genome kompakt nach dem Genschema der Hülle (`speicherform.ts`), Ranglisten älter als
 * ein Spieljahr gekürzt (`Platzierung.platz`), alte Einladungen entfernt; Version-4-Stände werden migriert.
 * Version 6: das Gestüt merkt sich dauerhaft, welche Ausflugsszenen es erlebt hat, und hält Platz für Gerüchte und
 * Ausflugsgegenstände (`stand.ausfluege`, Grundlage des späteren Abenteuerbuchs); Version-5-Stände werden migriert,
 * die erlebten Szenen aus den Lebensbüchern.
 */
export const SPIELSTAND_VERSION = 7;

export type Lebensphase = 'schluepfling' | 'jungdrache' | 'halbstarker' | 'adult' | 'alt';
/** Lebensabschnitt (drachenleben.md): Jugend bis erwachsen, Blüte bis etwa 14 Jahre, Veteran ab 16, Alt nach `LIFE`. */
export type Lebensabschnitt = 'jugend' | 'bluete' | 'veteran' | 'alt';
export type FutterId = 'hammel' | 'fisch' | 'kohle' | 'erz' | 'beeren';
export type Naehrstoff = 'protein' | 'fett' | 'mineralien' | 'pigmente' | 'element';
export type GeraetId =
  | 'messstand' | 'pigmentprisma' | 'blutprobenkasten' | 'erbfolgeAbakus' | 'schierlampe'
  | 'knochenleuchte' | 'musterlinse' | 'skelettspiegel' | 'elementarResonator' | 'gemuetspendel';
export type WissenschaftlerFach = 'talentspaeher' | 'tieraerztin' | 'farbkundler' | 'anatomin';

/**
 * Schwierigkeitsgrad eines Spiels (Code-Review F13, `SCHWIERIGKEITEN` in `daten/schwierigkeit.ts`), beim Spielstart als
 * Voreinstellung gewählt (design/systeme/spielstart.md; Entscheidung des Auftraggebers vom 2026-11-17, „Schwer“ am
 * 2026-12-06 gestrichen: „Normal“, „Sandbox“). `ausgewogen` ist „Normal“: der Grad mit den Werten der Tabellen, den es schon vor der Wahl gab (gespeicherte
 * Werte ändern sich nicht). Heute wirkt ein Grad nur auf die Gründungspunkte (`GRUENDUNG_JE_GRAD`); ob er auch das
 * laufende Spiel verstellt, steht in seiner Zeile in `SCHWIERIGKEITEN`.
 */
export type Schwierigkeit = 'ausgewogen' | 'sandbox';

/** Wie das Gestüt zu seinen ersten Drachen kam (design/systeme/spielstart.md, „Startvarianten“). */
export type Gruendungsweg = 'klassisch' | 'markt' | 'werkstatt' | 'szenario';

/**
 * Farben des Wappens (Werte in der App als `--wappen-<kennung>`). Die sieben ersten sind die Tinkturen der ersten
 * Fassung.
 */
export type WappenFarbe =
  | 'gold' | 'silber' | 'rot' | 'blau' | 'gruen' | 'schwarz' | 'purpur'
  | 'sand' | 'strohgelb' | 'kupfer' | 'rosenrot' | 'lavendel' | 'himmelblau' | 'petrol' | 'maigruen' | 'zinngrau'
  | 'braun' | 'weinrot' | 'nachtblau' | 'tannengruen';
/**
 * Gemeine Figuren des Wappens (vom Programm gezeichnet). Die sechs ersten sind die der ersten Fassung.
 */
export type WappenSymbol =
  | 'stern' | 'krone' | 'ei' | 'flamme' | 'schwinge' | 'mond'
  | 'drachenkopf' | 'klaue' | 'schweif' | 'horn' | 'sonne' | 'berg' | 'eiche' | 'aehre' | 'rose' | 'lilie' | 'kleeblatt'
  | 'hufeisen' | 'schluessel' | 'turm' | 'schwert' | 'rad' | 'pokal' | 'herz';

/** Wappen des Gestüts: Feld, Figur in einer zweiten Farbe, Symbol. */
export interface Wappen {
  readonly feld: WappenFarbe;
  readonly figur: WappenFarbe;
  readonly symbol: WappenSymbol;
}
/**
 * Anlagen des Trainingsplatzes (ADR 0022): je Disziplin eine, in zwei Stufen ab Stufe 0 (nicht gebaut). Welche Anlage zu
 * welcher Disziplin gehört, steht in `ANLAGE_DER_DISZIPLIN` (`daten/wirtschaft.ts`); kommt eine Disziplin hinzu, verlangt
 * der Compiler dort ihre Anlage.
 */
export const ANLAGEN = ['praesentationsring', 'flugparcours', 'schiessstand', 'kampfring'] as const;
export type AnlageId = (typeof ANLAGEN)[number];
/**
 * Gebäude mit Ausbaustufen (wirtschaft-und-progression.md), dazu die Anlagen des Trainingsplatzes und die Werkbank mit
 * Esse im Labor (design/systeme/abenteuer.md, „Werkbank“; beginnt ungebaut). Weitere (Ahnengalerie, Personalhaus) folgen
 * später.
 */
export type GebaeudeId = 'stall' | 'bruthaus' | 'labor' | 'kontor' | 'sonnenwiese' | 'werkbank' | AnlageId;

/** Stimmung, wöchentlich neu bestimmt. */
export type Stimmung = 'missmutig' | 'ruhig' | 'zufrieden' | 'uebermuetig';

/** Lieblingsbeschäftigung (sie verstärkt passende Vorhaben, `VORHABEN[…].vorliebe`). */
export type Beschaeftigung = 'spielen' | 'fliegen' | 'schwimmen' | 'graben' | 'sonnenbaden';
export type VorliebeArt = 'lieblingsfutter' | 'abneigung' | 'beschaeftigung';
/** Wie etwas aufgedeckt wurde; die Verhaltensforscherin kommt in Phase 5. */
export type Aufdeckquelle = 'vorhaben' | 'beobachtung' | 'forscherin' | 'ausflug';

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
  /** Zuwendung in der Jugend: je Woche ein Grundwert, mehr durch ein Vorhaben (`ZUWENDUNG.praegungJeWoche`, ADR 0062). */
  readonly zuwendung: number;
  /** Wochen mit abwechslungsreichem Futter (mindestens vier Sorten) in der Jugend. */
  readonly abwechslung: number;
  /** Portionen je Futtersorte in der Jugend (Plan je Woche aufsummiert): prägt das Lieblingsfutter. */
  readonly futter: Readonly<Partial<Record<FutterId, number>>>;
}

export type LebensbuchArt =
  | 'schlupf' | 'ankunft' | 'namensgebung' | 'phasenwechsel' | 'zuchtreif' | 'eigenheit' | 'vorliebe' | 'bindung'
  | 'ersterStart' | 'sieg' | 'titel' | 'nachkommen' | 'abgabe' | 'ruhestand' | 'abschied'
  | 'kinderstube' | 'zuchtbuch' | 'erfolg' | 'ausflug' | 'fundstueck' | 'technik' | 'expedition' | 'werkbank' | 'blessur'
  | 'beiname' | 'laufbahn' | 'besuch';

/**
 * Was ein Fund im Hort eines Drachen ist (ADR 0038): ein Andenken (`HORTSTUECKE`), ein besonderes Fundstück des
 * Gestüts (`BESONDERE_FUNDSTUECKE`, der Drache hat es gefunden) oder ein Glücksbringer (`GLUECKSBRINGER`).
 */
export type HortQuelle =
  | { readonly art: 'andenken'; readonly id: HortstueckId }
  | { readonly art: 'fundstueck'; readonly id: FundstueckId }
  | { readonly art: 'gluecksbringer'; readonly id: GlueckId };

export interface LebensbuchEintrag {
  readonly woche: number;
  readonly art: LebensbuchArt;
  /** Der Eintrag, wie er geschrieben wurde (nur zum Anzeigen, nie ausgewertet). */
  readonly text: string;
  /** Bezug, z. B. Veranstaltungs-, Ei- oder Drachen-ID. */
  readonly bezug?: string;
  /**
   * Nur bei `art` `ausflug`: Schlüssel des gezeigten Szenenbilds, wenn eine Fassung ein eigenes Bild hatte
   * (`SzenenTextFassung.bild`); sonst ist es das Bild der Szene `bezug`.
   */
  readonly bild?: string;
  /** Nur bei `art` `fundstueck`: was in den Hort kam. */
  readonly hort?: HortQuelle;
}

/**
 * Seltenes Ereignis an einem Ei (ADR 0012): eine bemerkenswerte, sichtbare Mutation oder ein fixiertes
 * Hybrid-Element. Ei- und Schlupftexte erwähnen sie.
 */
export interface EiBesonderheit {
  readonly art: 'mutation' | 'hybrid';
  readonly locus: LocusId;
  readonly allel: AllelId;
  /** Kurzer Name, z. B. „Kristallschuppen“. */
  readonly name: string;
  /** Satz für Briefe und Ei-Fenster. */
  readonly text: string;
}

/** Wo ein Tier der eigenen Linie bei einem Halter lebt (ADR 0012). */
export interface HalterPlatz {
  /** Halter (`HALTER`). */
  readonly id: string;
  /** Woche, seit der das Tier beim Halter ist (Schlupf bzw. Vermittlung). */
  readonly seit: number;
  /** Als Ei abgegeben (Schlupfbrief) oder als Drache vermittelt. */
  readonly weg: 'ei' | 'vermittelt';
}

export interface Drache {
  readonly id: string;
  /** Kauf beim Händler (Woche und Preis); fehlt bei allen anderen. Begrenzt den Erlös kurz danach (`verkaufspreis`). */
  readonly gekauft?: { readonly woche: number; readonly preis: number };
  /** Mehr zahlt niemand für dieses Tier, auch nicht später (Wildfang einer Reise, ADR 0051); fehlt = keine Grenze. */
  readonly hoechsterloes?: number;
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
   * `stall`: im Gestüt (Box, Kinderstube, Schlüpflinge im Bruthaus); `ruhestand`: auf der Sonnenwiese (keine Box);
   * `halter`: Nachzucht bei einem Halter (`beiHalter`, ADR 0012); `verkauft`: an den Händler abgegeben;
   * `verabschiedet`: verstorben (eigene in der Ahnengalerie); `fremd`: fremdes Tier, das nur als Elternteil im
   * Stammbaum steht (Deckrüde des Verbands).
   */
  readonly status: 'stall' | 'ruhestand' | 'halter' | 'verkauft' | 'verabschiedet' | 'fremd';
  readonly herkunft: 'start' | 'zucht' | 'markt';
  readonly zertifikate: readonly Zertifikat[];
  /** Erreichter Anteil des Potenzials je Leistungsattribut (0–1). Ausprägung = Potenzial · Entwicklung · Altersfaktor. */
  readonly entwicklung: Readonly<Record<Leistungsattribut, number>>;
  /** Anteil der genetischen Glanz-Obergrenze, folgt Fett- und Pigmentversorgung und Pflege (bis 1); Vorhaben heben ihn kurz darüber (`hebeGlanz`). */
  readonly glanz: number;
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
  /** Erfahrung je Disziplin (0–100): Basiswert · (1 + `ERFAHRUNG.bonus` · Erfahrung/100). */
  readonly erfahrung: Readonly<Record<Disziplin, number>>;
  /** 2–3 Eigenheiten, festgelegt beim Übergang zum Halbstarken (vorher leer). */
  readonly eigenheiten: readonly Eigenheit[];
  readonly vorlieben: Vorlieben;
  readonly praegung: Praegung;
  readonly lebensbuch: readonly LebensbuchEintrag[];
  /** Eigener Futterplan; `null` = Standardplan der Lebensphase. */
  readonly planId: string | null;
  /**
   * Training, getrennt vom Futter (ADR 0039): eine Disziplin oder `keins` (ab Werk). Eine Disziplin ist erst wählbar,
   * wenn ihre Anlage auf dem Trainingsplatz steht (`pruefeTrainingswahl`). Gewählt im Fenster „Training“ (`waehleTraining`).
   */
  readonly training: TrainingsWahl;
  /** Fruchtbarkeit als Hybrid (1 = voll, ~0,1 = meist steril). */
  readonly fruchtbarkeitsFaktor: number;
  /**
   * Stammt aus einer Kreuzung, die ein Ritual braucht (F1 ferner Arten). Mit Ritual zählt sein niedriger
   * Fruchtbarkeitsfaktor nicht (`RITUAL`, `elternFruchtbarkeit`). Fehlt bei allen anderen Tieren.
   */
  readonly ausRitual?: boolean;
  /**
   * Aktiver Beiname aus einem Abenteuer (`BEINAMEN`, ADR 0032), als Kennung; der Text folgt aus dem Geschlecht.
   * Fehlt = keiner.
   */
  readonly beiname?: BeinameId;
  /**
   * Alle verdienten Beinamen dieses Drachen (`BEINAMEN`, ohne Doppelte). Fehlt bei Drachen ohne oder mit nur einem
   * in `beiname` gespeicherten Beinamen (abwärtskompatibel).
   */
  readonly beinamen?: readonly BeinameId[];
  readonly letzteVerpaarung: number | null;
  readonly letztesGelege: number | null;
  /** Errungene Titel als Kennung (Text: `titelName`), je Titel höchstens einmal. */
  readonly titel: readonly DrachenTitel[];
  /** Nachzucht bei einem Halter (Status `halter`; bleibt nach dem Abschied als Herkunft erhalten). */
  readonly beiHalter?: HalterPlatz;
  /** Jungtier in der Kinderstube (vom Verlassen des Nests bis zur Entscheidung als Erwachsener, ADR 0012). */
  readonly kinderstube?: boolean;
  /**
   * Geräte, deren Bereich für dieses Tier dauerhaft bekannt ist, auch wenn es nicht (mehr) im Gestüt lebt:
   * Blick ins Ei mit der Schierlampe, Untersuchung vor der Vermittlung.
   */
  readonly befund?: readonly GeraetId[];
  /** Seltenes Ereignis aus dem Ei (bemerkenswerte Mutation, fixiertes Hybrid-Element). */
  readonly besonderheit?: EiBesonderheit;
  /** Deckrüde des Verbands: Katalog-Eintrag (Jahr und Jahreszeit), aus dem er stammt. */
  readonly deckkatalog?: string;
  /** Herkunftsgestüt eines fremden Deckrüden (für die persönliche Rivalen-Begegnung ohne Namenszerlegung). */
  readonly herkunftGestuet?: GestuetVerweis;
  /** Techniken (ADR 0013): Fortschritt in geübten Tagen je Technik (`TECHNIKEN`); ab `TECHNIK.tage` gelernt. */
  readonly techniken?: Readonly<Record<string, number>>;
  /** Erreichte Bindungsmomente (Verbunden, Seelenband); `briefId: null`, solange die Szene noch nicht geschrieben ist. */
  readonly bindungsmomente?: readonly BindungsmomentEintrag[];
  /** Woche der Einladung als Ehrengast der Königlichen Liga (ADR 0047, `ehrengast.ts`); fehlt = nicht eingeladen. */
  readonly ehrengast?: number;
  /** Glücksbringer im Hort (`GLUECKSBRINGER`, wirken nur auf Expeditionen dieses Drachen); fehlt = keine. */
  readonly gluecksbringer?: readonly GlueckId[];
  /**
   * Leichte Blessur (Kampf, `BLESSUR`): seit welcher Woche und ab welcher Woche (absolut) der Drache wieder gesund ist.
   * Bis dahin wird er geschont (`schonungsGrund`). `versorgt` zeigt an, ob eine Tierärztin die Schonung bereits verkürzt
   * hat. Fehlt das Feld (alle Drachen ohne Blessur), ist er gesund.
   */
  readonly blessur?: { readonly seit: number; readonly bis: number; readonly versorgt?: boolean };
}

/** Bindungsmoment (ADR 0013): eine kurze Szene beim ersten Erreichen von „Verbunden“ bzw. „Seelenband“. */
export interface BindungsmomentEintrag {
  readonly stufe: 'verbunden' | 'seelenband';
  readonly woche: number;
  /** Brief mit der Szene (`BriefArt` `'bindungsmoment'`), `null` bis er geschrieben ist. */
  readonly briefId: string | null;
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
  /** Brutmodus ab dem Einlegen ins Nest. */
  readonly brutmodus: BrutModus | null;
  /** Vitalität: Schlupfchance ohne Temperatureinfluss (Kreuzbarkeit · eigenes Genom · Brutpflege der Eltern). */
  readonly vitalitaet: number;
  readonly fruchtbarkeitsFaktor: number;
  /** Aus einer Ritual-Kreuzung (wird an den Schlüpfling weitergegeben, siehe `Drache.ausRitual`). */
  readonly ausRitual?: boolean;
  /** Das erste Ei des Spiels schlüpft sicher (Einstieg). */
  readonly schlupfSicher?: boolean;
  /** Seltenes Ereignis (bemerkenswerte Mutation, fixiertes Hybrid-Element). */
  readonly besonderheit?: EiBesonderheit;
}

/** Ein abgegebenes Ei, das bei einem Halter brütet (zwei Wochen, normale Schlupfchance). */
export interface HalterEi {
  readonly ei: Ei;
  readonly halter: string;
  readonly abgegeben: number;
  readonly schlupfWoche: number;
  /** Geräte, die das Ei vor der Abgabe gesehen haben (bleibt beim Schlüpfling bekannt). */
  readonly befund: readonly GeraetId[];
}

/** Rückdeckung (eingetragenes Halter-Männchen) oder fremder Deckrüde des Verbands – mit Gelege. */
export interface Deckakt {
  readonly woche: number;
  readonly mutter: string;
  readonly vater: string;
  readonly art: 'rueckdeckung' | 'deckrued';
  readonly gebuehr: number;
}

/** Vom Verband anerkannter Farbschlag (ADR 0011). */
export interface AnerkannterFarbschlag {
  readonly id: string;
  /** Vom Spieler gewählter Name. */
  readonly name: string;
  readonly art: ArtId;
  readonly locus: LocusId;
  readonly allel: AllelId;
  /** Ausprägung in Worten, z. B. „Albino“. */
  readonly auspraegung: string;
  readonly woche: number;
  /** Tiere, mit denen er angemeldet wurde. */
  readonly tiere: readonly string[];
}

/** Futterplan: was ein Drache je Woche frisst. Das Training steht am Drachen (`Drache.training`, ADR 0039). */
export interface Plan {
  readonly id: string;
  readonly name: string;
  /** Portionen je Woche. */
  readonly futter: Readonly<Partial<Record<FutterId, number>>>;
}

/** Trainingswahl eines Drachen: eine Disziplin oder kein Training. */
export type TrainingsWahl = Disziplin | 'keins';

export interface Personal {
  readonly id: string;
  readonly name: string;
  readonly rolle: 'coach' | 'wissenschaftler';
  /** Coach: Disziplin oder alle (Stallbursche). */
  readonly disziplin?: Disziplin | 'alle';
  readonly fach?: WissenschaftlerFach;
  /** Coach-Skill (0–10) bzw. Stufe beim Wissenschaftler (1 Anfänger … 3 Experte). */
  readonly stufe: number;
  /** Gehalt je Woche. */
  readonly gehalt: number;
  /**
   * Lehrauftrag eines Coaches (ADR 0022): Er lehrt einem Drachen nebenher eine Meistertechnik. Fehlt das Feld, lehrt er
   * nichts.
   */
  readonly lehrauftrag?: Lehrauftrag;
  /** Gesammelte Erfahrung bis zur nächsten Stufe (optional, fehlt = 0; Spieltest 2, Nr. 32). */
  readonly erfahrung?: number;
  /**
   * Laufende Fortbildung (optional, fehlt = anwesend; Spieltest 2, Nr. 32): fehlt bis `bisWoche` (exkl.), kehrt eine
   * Stufe stärker zurück.
   */
  readonly fortbildung?: PersonalFortbildung;
}

/** Fortbildung einer angestellten Person (fehlt einige Wochen, kehrt eine Stufe besser zurück). */
export interface PersonalFortbildung {
  /** Woche (absolut), in der die Fortbildung begann. */
  readonly seit: number;
  /** Woche (absolut), ab der die Person zurück ist (und aufgestiegen ist). */
  readonly bisWoche: number;
}

/**
 * Ein Coach lehrt einem Drachen eine Meistertechnik (`TECHNIKEN`, Lernweg `lehrauftrag`). Der Fortschritt folgt aus der
 * Woche des Beginns; nach `LEHRAUFTRAG.wochen` Wochen beherrscht der Drache die Technik.
 */
export interface Lehrauftrag {
  readonly drachenId: string;
  readonly technikId: string;
  /** Woche (absolut), in der der Lehrauftrag begann. */
  readonly seit: number;
}

export interface Angebot {
  readonly id: string;
  readonly drache: Drache;
  readonly preis: number;
  readonly quelle: 'wildfang' | 'zuechter';
}

/**
 * NPC-Starter eines Rivalen-Gestüts (vollständig, für Wertung, Tests und Werkzeuge). **Nicht vor dem Start
 * anzeigen:** Die Startaussicht zeigt nur `GegnerAnzeige` (ADR 0014).
 */
export interface Gegner {
  readonly name: string;
  /** Name des Gestüts zur Anzeige (aus dem Katalog); gespeichert wird `gestuetVerweis`. */
  readonly gestuet: string;
  /** Kennung des Rivalen-Gestüts; `null` bei Gastgestüten. */
  readonly rivale: RivaleId | null;
  /** Gastgestüt (`GAST_GESTUETE`, ADR 0017): bestreitet Klassen nur seltener Arten und steht nicht in der Jahreswertung. */
  readonly gast: boolean;
  readonly art: ArtId;
  /** Basiswert einschließlich Erfahrung. */
  readonly basiswert: number;
  /** Erfahrung in der Disziplin (0–100). */
  readonly erfahrung: number;
  /** Bindung zum eigenen Züchter (verschiebt Korridor-Obergrenze bzw. Tempo und Werte wie bei eigenen Drachen). */
  readonly bindungsstufe: Bindungsstufe;
  /** Führungsgüte (aus dem Skill seines Coaches). */
  readonly p: number;
  /** Korridor in der Schau; `null` in direkt gewerteten Disziplinen (ADR 0021). */
  readonly korridor: Korridor | null;
  /** Erwartetes Ergebnis ohne Tagesform und Rauschen – damit rechnet die Einschätzung. */
  readonly erwartet: number;
  /** Ergebnis in der Wertung (Einheit der Disziplin): mit verborgener Tagesform (± 3 %), in der Schau im Korridor. */
  readonly ergebnis: number;
  /** Nur in der Kampfliga (ADR 0033): Bänder am Ende seines Kampfs an diesem Spieltag (mit Tagesform), seine und die des Gegners. */
  readonly ligakampf?: { readonly baender: { readonly eigen: number; readonly gegner: number } };
}

/**
 * Wessen Starter ein gespeicherter Eintrag ist (ADR 0027): ein Rivale über seine Kennung – sein Name kommt beim Anzeigen
 * aus dem Katalog (`gestuetsName`), so übersteht er eine Umbenennung –, sonst (Gastgestüt, eigenes Gestüt) der Name.
 */
export type GestuetVerweis = { readonly rivale: RivaleId } | { readonly gestuetName: string };

/** Letzte bekannte Begegnung mit einem fremden Gestüt in einer Liga und Disziplin (ADR 0014). */
export type Begegnung = GestuetVerweis & {
  readonly liga: Liga;
  readonly disziplin: Disziplin;
  readonly woche: number;
  readonly veranstaltungId: string;
  readonly veranstaltung: string;
  /** Starter des Gestüts damals. */
  readonly drache: string;
  readonly art: ArtId;
  readonly platz: number;
  readonly teilnehmer: number;
  readonly ergebnis: number;
  /** Platz des besten eigenen Drachen bei dieser Veranstaltung. */
  readonly unserPlatz: number;
};

/** Wer einen Start führt (ADR 0014): der Züchter selbst (Minispiel bzw. Assistenzmodus) oder das Personal. */
export type Fuehrung = 'selbst' | 'personal';

/** Ehrung des eigenen Gestüts in der Jahreswertung (Woche 24). */
export interface Ehrung {
  readonly jahr: number;
  readonly liga: Liga;
  readonly disziplin: Disziplin;
  /** Rang 1–3 in der Wertung. */
  readonly rang: number;
  readonly punkte: number;
  readonly preisgeld: number;
  readonly ruf: number;
  /** `true`, wenn der Ruf-Deckel der Liga den Ruf der Ehrung ganz oder teilweise geschluckt hat. */
  readonly rufGedeckelt?: boolean;
}

export interface Korridor {
  readonly min: number;
  readonly max: number;
}

/** Teilnehmer eines Kampfturniers in Setzreihenfolge (`setzplatz` 1–8). */
export type TurnierTeilnehmer = GestuetVerweis & {
  readonly setzplatz: number;
  readonly eigen?: true;
  readonly name: string;
  readonly art: ArtId;
};

/**
 * Ein K.-o.-Kampf im Turnierbaum (Viertelfinale, Halbfinale oder Finale); Indexe verweisen auf `teilnehmer`. Sieger,
 * Lebenspunkte fehlen, solange der Kampf noch nicht ausgetragen ist.
 */
export interface TurnierMatch {
  readonly runde: Turnierrunde;
  readonly paarung: number;
  readonly teilnehmer: readonly [number, number];
  readonly sieger?: 0 | 1;
  /** Verbleibende Lebenspunkte beider Seiten am Ende (ADR 0036). */
  readonly lp?: readonly [number, number];
  /** Maximale Lebenspunkte beider Seiten (ADR 0036). */
  readonly lpMax?: readonly [number, number];
  /** Dauer des Kampfs in Sekunden (ADR 0061); fehlt bei Kämpfen, die noch rundenweise ausgetragen wurden. */
  readonly dauer?: number;
}

/** Ein ausgetragener Kampf im Turnierbaum. */
export interface GespieltesTurnierMatch extends TurnierMatch {
  readonly sieger: 0 | 1;
  readonly lp: readonly [number, number];
  readonly lpMax: readonly [number, number];
}

/** Eine bereits ausgetragene eigene Runde im laufenden Turnier (Zwischenstand in `Start.turnier`). */
export interface TurnierVerlaufEintrag {
  readonly runde: Turnierrunde;
  /** Index des Gegners in `TurnierStand.teilnehmer`. */
  readonly gegner: number;
  /** Lebenspunkte am Ende (ADR 0036). */
  readonly lp: {
    readonly eigen: number;
    readonly gegner: number;
    readonly eigenMax: number;
    readonly gegnerMax: number;
  };
  /** Dauer des Kampfs in Sekunden (ADR 0061); fehlt bei rundenweise ausgetragenen Runden. */
  readonly dauer?: number;
  readonly p: number;
  readonly wertung: number;
  readonly gegnerWertung: number;
}

/** Zwischenstand eines offenen Kampfturniers (ADR 0034; fehlt bei normalen Feld- und Ligastarts). */
export interface TurnierStand {
  readonly teilnehmer: readonly TurnierTeilnehmer[];
  readonly runde: Turnierrunde;
  readonly spiele: readonly TurnierMatch[];
  readonly verlauf: readonly TurnierVerlaufEintrag[];
}

/** Abgespeicherter Turnierbaum im fertigen Ergebnis (ADR 0034). */
export interface TurnierErgebnis {
  readonly teilnehmer: readonly TurnierTeilnehmer[];
  readonly spiele: readonly GespieltesTurnierMatch[];
  readonly ausgeschiedenIn?: Turnierrunde;
}

/** Was eine Schau bei der Nennung festlegt (`Start.schau`). */
export interface SchauNennung {
  readonly basiswert: number;
  readonly korridor: Korridor;
  /** Rauschen der Richter (Normalverteilung), Eingabe von `schauErgebnis`. */
  readonly rauschen: number;
}

/** Vorbereiteter Start (Nennung angenommen, Startgebühr bezahlt). */
export interface Start {
  readonly id: string;
  readonly veranstaltungId: string;
  readonly drachenId: string;
  readonly woche: number;
  /**
   * Nur in der Schau (ADR 0021): Basiswert, Korridor und Rauschen der Richter, bei der Nennung festgelegt. So rechnet
   * das Minispiel dieselben Richterpunkte wie die Auswertung, auch wenn sich der Spielstand dazwischen ändert. Fehlt in
   * den direkt gewerteten Disziplinen; ihr Basiswert ist nur Auskunft und wird berechnet (`Startvorbereitung.basiswert`).
   */
  readonly schau?: SchauNennung;
  /** Angeschriebene Startgebühr (Dorfliga bei leerer Truhe): wird vom Preisgeld einbehalten. */
  readonly gestundet?: number;
  /** Selbst geführt (höchstens einer je Festtag) oder vom Personal. */
  readonly fuehrung: Fuehrung;
  /** Festtag (z. B. „J1-W2“), zu dem die Veranstaltung gehört. */
  readonly festtag: string;
  /** Zwischenstand eines gestaffelt ausgetragenen Kampfturniers (ADR 0034). */
  readonly turnier?: TurnierStand;
  /**
   * Der Züchter ist im Minispiel angetreten (`treteAn`), das Ergebnis steht noch aus. Ein angetretener Lauf lässt sich
   * nicht wiederholen und nicht mehr ans Personal geben: Wer ihn abbricht (auch durch Neuladen), hat aufgegeben. Im
   * Kampfturnier je Runde.
   */
  readonly angetreten?: true;
}

export type Platzierung = GestuetVerweis & {
  readonly name: string;
  readonly ergebnis: number;
  readonly eigen: boolean;
  /**
   * Starter eines Gastgestüts (`GAST_GESTUETE`, ADR 0017); fehlt bei Rivalen und eigenen Drachen.
   */
  readonly gast?: boolean;
  /** Art des Drachen, sofern bekannt. */
  readonly art?: ArtId;
  /** Nur eigene Drachen. */
  readonly drachenId?: string;
  /**
   * Platz in der vollständigen Rangliste. Nur in archivierten (gekürzten) Ranglisten gesetzt, sonst ist es die Stelle
   * in der Liste; zum Anzeigen `ranglistenZeilen` nutzen.
   */
  readonly platz?: number;
};

export interface StartErgebnis {
  readonly startId: string;
  readonly veranstaltungId: string;
  /** Name, Liga und Disziplin der Veranstaltung (fest gespeichert, damit alte Ergebnisse lesbar bleiben). */
  readonly veranstaltung: string;
  readonly liga: Liga;
  readonly disziplin: Disziplin;
  readonly festtag: string;
  readonly meisterschaft: boolean;
  readonly fuehrung: Fuehrung;
  readonly drachenId: string;
  readonly woche: number;
  /**
   * Führungsgüte 0–1: in der Schau die Leistung aus dem Minispiel, in Rennen und Zielschießen gemessen am Bezug des
   * Drachen (ADR 0021); beim Personal aus dem Skill.
   */
  readonly p: number;
  readonly quelleP: 'spieler' | 'assistenz' | 'coach' | 'aufgegeben';
  /** In der Einheit der Disziplin (`WERTUNG`, ADR 0021). */
  readonly ergebnis: number;
  /** Basiswert und Korridor des Starts (nur Schau, für die Aufschlüsselung). */
  readonly basiswert?: number;
  readonly korridor?: Korridor;
  /** Platz bei mittlerer Führung (p = 0,5) im selben Feld: wie stark der Drache im Feld stand; fehlt ohne Feld (Kampf). */
  readonly platzMittel?: number;
  /**
   * Platz in der Rangliste der Veranstaltung. Fehlt beim Ligakampf (ADR 0033, `ligakampf`): Er hat keinen Platz, und
   * nichts, was an Plätzen hängt (Pokal, Rosette, Titel, Urkunde, Ruf, Podest), gilt für ihn. Zum Lesen `ehrenplatz`.
   */
  readonly platz?: number;
  /** Teilnehmer der Rangliste; beim Ligakampf 2. */
  readonly teilnehmer: number;
  /**
   * Rangliste zum Zeitpunkt des Starts. Nach einem Spieljahr archiviert (`ERGEBNIS_ARCHIV`): nur Podest und eigene
   * Drachen, jeweils mit `platz`. Zum Anzeigen `ranglistenZeilen`.
   */
  readonly rangliste: readonly Platzierung[];
  /**
   * Nur archivierte Ergebnisse: die Starter der Rivalen, die beim Archivieren aus der Rangliste fielen, mit ihrem Platz
   * in der vollständigen Liste. Damit bleibt die Bilanz gegen einen Rivalen (`rivalenBilanz`) fest, auch wenn sich
   * später das Gegnerfeld ändert.
   */
  readonly archivierteRivalen?: readonly {
    readonly rivale: RivaleId; readonly name: string; readonly art?: ArtId; readonly platz: number;
  }[];
  readonly preisgeld: number;
  readonly rufAenderung: number;
  /**
   * `true`, wenn die Platzierung Ruf gebracht hätte, der Ruf-Deckel der Liga ihn aber ganz oder teilweise geschluckt
   * hat (`LIGEN[liga].rufBis`, `rufDeckelText`).
   */
  readonly rufGedeckelt?: boolean;
  /** `true`, wenn der Platz Ruf gebracht hätte, das Gestüt an diesem Festtag aber schon so viel Ruf bekommen hat. */
  readonly rufAmFesttagVergeben?: boolean;
  /** Zuwachs an Erfahrung in der Disziplin. */
  readonly erfahrung: number;
  /** Neue Erfahrungsstufe (Index in `ERFAHRUNGS_STUFEN`), nur wenn dieser Start sie gebracht hat (ADR 0040). */
  readonly neueStufe?: number;
  /** Vom Preisgeld einbehaltene, angeschriebene Startgebühr (höchstens das Preisgeld; ohne Preisgeld verfällt sie). */
  readonly einbehalten?: number;
  /** Nur im Kampf: Der Drache hat sich eine Blessur geholt und ist bis zu dieser Woche (absolut) geschont. */
  readonly blessurBis?: number;
  /**
   * Nur im Kampf (Zweikampf): das Ergebnis des Losgegners aus diesem Kampf. Es ersetzt sein Ergebnis gegen den
   * Gastkämpfer in Rangliste und Jahreswertung (`gegnerImFeld`). Fehlt bei allen anderen Disziplinen.
   */
  readonly zweikampf?: {
    readonly gegnerErgebnis: number;
    /** Bänder, die beide am Ende noch tragen (Anzeige). Fehlt bei Ergebnissen, die vor diesem Feld gespeichert wurden. */
    readonly baender?: { readonly eigen: number; readonly gegner: number };
  };
  /**
   * Nur beim Ligakampf (Kampfliga, ADR 0033): der Gegner laut Spielplan, wie er angezeigt wurde (beim Aushängeschild
   * dessen Name), und der Ausgang nach Bändern. Fehlt bei Kämpfen aus der Zeit der Rangliste (ADR 0028): Sie zählen in
   * der Tabelle als Sieg oder Niederlage (`kampfwertung`) und behalten ihren Platz.
   */
  readonly ligakampf?: {
    /** `aushaengeschild`: Der Gegner war das Aushängeschild des Rivalen (`name` ist dann dessen Name). */
    readonly gegner: { readonly rivale: RivaleId; readonly name: string; readonly art: ArtId; readonly aushaengeschild: boolean };
    readonly ausgang: Ligaausgang;
  };
  /**
   * Nur beim K.-o.-Kampfturnier zur Kampfmeisterschaft (ADR 0034): der komplette Turnierbaum und die Runde des Ausscheidens.
   */
  readonly turnier?: TurnierErgebnis;
}

/** Besondere Tage (`BESONDERE_TAGE` je Jahreszeit, verfallen an ihrem Ende). */
export type BesondererTagArt = 'ausflug' | 'technik';

export type { VorhabenId };

/** Das gewählte Vorhaben der Jahreszeit (ADR 0062). */
export interface GewaehltesVorhaben {
  readonly id: VorhabenId;
  /** Saison („1-fruehling“), für die es gilt. */
  readonly saison: string;
  /** Drachen-ID, wenn das Vorhaben einem Drachen gilt, sonst `null`. */
  readonly ziel: string | null;
  /** Woche der Wahl; bis zu ihrem Ende lässt sie sich ändern. */
  readonly woche: number;
}

/** Ein Vorhaben, dessen Drache weggefallen ist (verkauft, vermittelt, Abschied) – Hinweis, bis der Spieler neu wählt. */
export interface EntfallenesVorhaben {
  readonly id: VorhabenId;
  /** Drachen-ID. */
  readonly ziel: string;
  /** z. B. „Funkel wurde verkauft.“ */
  readonly grund: string;
  readonly woche: number;
}

/** Ein genutzter besonderer Tag dieser Jahreszeit. */
export interface GenutzterTag {
  readonly art: BesondererTagArt;
  /** Drachen- oder Ei-ID. */
  readonly ziel: string;
  readonly woche: number;
  /** Kurzer Satz, z. B. „Ausflug mit Funkel an den Bergsee“. */
  readonly text: string;
}

/** Ein begonnener Ausflug, dessen Wahl noch aussteht. */
export interface LaufenderAusflug {
  readonly drachenId: string;
  /** Ausflugsziel (`AUSFLUGSZIELE`). */
  readonly ziel: string;
  /** Szene (`AUSFLUG_SZENEN`). */
  readonly szene: string;
  readonly woche: number;
  /**
   * Folgeszene am selben Tag (ADR 0032): Der Ausflug hat seine Grundbindung schon in der Szene davor gebracht.
   * Fehlt das Feld (Erststation eines Ausflugs), zählt die volle Bindung des Ausflugs.
   */
  readonly folge?: true;
  /**
   * Die Probe dieser Wahl ist im Minispiel begonnen (`beginneProbe`), das Ergebnis steht noch aus: Es bleibt bei dieser
   * Wahl, und wer abbricht, hat aufgegeben.
   */
  readonly probeBegonnen?: WahlIndex;
}

/**
 * Briefarten. `zeitraum` ist der Bericht des Stallburschen über die Zeit seit dem letzten Halt ; `bindungsmoment` ist eine kurze Szene beim Erreichen einer Bindungsstufe.
 */
export type BriefArt =
  | 'zeitraum' | 'einladung' | 'urkunde' | 'verband' | 'ehrung' | 'abschied' | 'mitteilung' | 'schlupfbrief'
  | 'halterbrief' | 'bindungsmoment' | 'unterwegs' | 'rueckkehr' | 'rivale' | 'auftrag' | 'deckanfrage' | 'abenteuerbrief' | 'ehreneinladung' | 'besuch' | 'atelier' | 'vorhaben';

/**
 * Ton eines Briefs (Texte und Hilfen, „Ton der Briefe“): `amtlich` siezt und ist gehoben formuliert (Urkunden,
 * Ehrungen, Bescheide des Verbands), `alltag` duzt schlicht und freundlich (Halter, Stallbursche, Einladungen,
 * Bindungsmomente). Festgelegt je Briefart in `BRIEF_TON` (`daten/post.ts`).
 */
export type BriefTon = 'amtlich' | 'alltag';

export interface Brief {
  readonly id: string;
  readonly woche: number;
  readonly absender: string;
  readonly betreff: string;
  /** Ton des Briefs, gesetzt von `schreibeBrief` nach `BRIEF_TON`. */
  readonly ton: BriefTon;
  /**
   * Erzählung (ADR 0016): kurze Absätze durch Leerzeilen, keine Regeln und keine Zahlenkolonnen. Der Bericht über
   * den Zeitraum besteht aus kurzen Zeilen, je eine mit „– “.
   */
  readonly text: string;
  /**
   * Folgen für das Spiel als eigene kurze Zeilen unter dem Brief, z. B. „Preisgeld 190 Gold“, „Ruf +1“,
   * „Kein Ruf mehr aus der Dorfliga“. Fehlt bei Briefen ohne Folgen.
   */
  readonly folgen?: readonly string[];
  readonly art: BriefArt;
  readonly gelesen: boolean;
  readonly drachenId?: string;
  readonly veranstaltungId?: string;
  /** Festtag (Einladungen), z. B. „J1-W2“. */
  readonly festtagId?: string;
  /** Schlupfbrief: das Ei, aus dem der Schlüpfling kam (auch bei taubem Ei). */
  readonly eiId?: string;
  /** Schlupf- und Halterbriefe: der Halter (`HALTER`). */
  readonly halterId?: string;
  /** Briefe eines Rivalen (`art` = `rivale`, ADR 0027): wer schreibt und wozu. Fehlt bei allen anderen Briefen. */
  readonly rivale?: {
    readonly id: RivaleId;
    readonly anlass: RivalenAnlass;
    /** Welche Fassung des Anlasses (`RIVALEN_BRIEFE`, Index). */
    readonly fassung: number;
  };
  /** Lieferauftrag (`art` = `auftrag`, ADR 0035): ID des Auftrags in `stand.auftraege`. */
  readonly auftragId?: string;
  /** Deckanfrage (`art` = `deckanfrage`, ADR 0035): ID der Anfrage in `stand.auftraege`. */
  readonly deckanfrageId?: string;
  /** Brief der Malerin (`art` = `atelier`, ADR 0010): worum es geht. */
  readonly atelier?: AtelierBriefziel;
  /** Aufnahmen zum Vorlesen (ADR 0059, `aufnahmeId`), in dieser Reihenfolge. Fehlt bei Briefen, die niemand vorliest. */
  readonly aufnahmen?: readonly string[];
}

// ---------------------------------------------------------------- Lieferaufträge & Deckanfragen (ADR 0035)

/** Wunsch an das sichtbare Aussehen (Lieferaufträge und eigene Zuchtziele). */
export type AussehensWunsch =
  | { readonly art: 'farbe'; readonly wert: Farbfamilie }
  | { readonly art: 'muster'; readonly wert: MusterWunsch }
  | { readonly art: 'horn'; readonly wert: HornTyp }
  | { readonly art: 'ruecken'; readonly wert: RueckenTyp }
  | { readonly art: 'schwanz'; readonly wert: SchwanzSpitze }
  | { readonly art: 'schillern' };

/** Einzelner Merkmalswunsch eines Lieferauftrags (rein über sichtbares Aussehen oder Geschlecht). */
export type AuftragWunsch = AussehensWunsch | { readonly art: 'geschlecht'; readonly wert: Geschlecht };

/** Besondere Dreingabe eines Lieferauftrags neben Gold und Ruf. */
export type AuftragDreingabe =
  | { readonly art: 'andenken'; readonly fundstueck: FundstueckId }
  | { readonly art: 'ei'; readonly spielArt: SpielArt }
  | { readonly art: 'deckrecht' }
  | { readonly art: 'gegenstand'; readonly gegenstand: GegenstandId };

/** Lohn eines Lieferauftrags: mäßiges Gold, Ruf und optionale Dreingabe. */
export interface AuftragLohn {
  readonly gold: number;
  readonly ruf: number;
  readonly dreingabe?: AuftragDreingabe;
}

export type LieferauftragStatus = 'offen' | 'angenommen' | 'erfuellt' | 'abgelehnt' | 'abgelaufen';

export interface Lieferauftrag {
  readonly id: string;
  readonly briefId: string;
  readonly kunde: string;
  readonly ort: string;
  /** Gewünschte Art (`SpielArt`) oder `null` für beliebige Art. */
  readonly drachenArt: SpielArt | null;
  readonly wuensche: readonly AuftragWunsch[];
  readonly lohn: AuftragLohn;
  readonly gestelltWoche: number;
  /** Bis zu dieser Woche (einschließlich) kann das Angebot angenommen werden. */
  readonly angebotBisWoche: number;
  /** Bis zu dieser Woche (einschließlich) muss ein angenommener Auftrag geliefert werden. */
  readonly fristWoche: number;
  readonly status: LieferauftragStatus;
  /** Bei `erfuellt`: ID des gelieferten Drachen. */
  readonly gelieferterDrache?: string;
}

export type DeckanfrageStatus = 'offen' | 'unterwegs' | 'erfuellt' | 'abgelehnt' | 'abgelaufen';

export interface Deckanfrage {
  readonly id: string;
  readonly briefId: string;
  readonly anfrager: string;
  readonly gestuet: string;
  readonly drachenId: string;
  readonly gebuehr: number;
  readonly gestelltWoche: number;
  /** Bis zu dieser Woche (einschließlich) bleibt die Anfrage offen. */
  readonly angebotBisWoche: number;
  /** Bei `unterwegs`: absolute Woche, in der der Drache zurückkehrt. */
  readonly zurueckWoche?: number;
  readonly status: DeckanfrageStatus;
}

/** Gespeicherter Stand der Lieferaufträge und Deckanfragen (ADR 0035). Optional im `Spielstand`. */
export interface AuftragsStand {
  readonly lieferauftraege: readonly Lieferauftrag[];
  readonly deckanfragen: readonly Deckanfrage[];
  /** Verdiente kostenlose Deckrechte (gilt je für eine Verpaarung im Deckkatalog). */
  readonly deckrechte: number;
  readonly naechsteId: number;
  readonly letzterAuftragWoche: number;
  readonly letzteDeckanfrageWoche: number;
  /** Woche des ersten erfüllten Lieferauftrags; fehlt, solange keiner erfüllt ist. Trägt nach 1.0 das Wandstück „Dankschreiben des Königs“ (Roadmap, Königliche Aufträge). */
  readonly ersterErfuellt?: number;
}

/**
 * Titel eines Drachen (ADR 0038): Sieger einer Veranstaltung (ohne Jahr: Festtag, Liga, Disziplin, Rennklasse wie
 * `VeranstaltungsArt`), Meister einer Liga und Disziplin oder Champion (mehrere Meisterschaften, `CHAMPION_MEISTERSCHAFTEN`). Gespeichert wird die Bedeutung, der Text entsteht beim Anzeigen (`titelName`).
 */
export type DrachenTitel =
  | { readonly art: 'sieger'; readonly festtag: number | 'eigen'; readonly liga: Liga; readonly disziplin: Disziplin; readonly rennklasse: Rennklasse | null }
  | { readonly art: 'meister'; readonly liga: Liga; readonly disziplin: Disziplin }
  | { readonly art: 'champion' };

export interface AhnenEintrag {
  readonly drachenId: string;
  readonly name: string;
  readonly geschluepft: number;
  /** Woche des Abschieds. */
  readonly verabschiedet: number;
  readonly titel: readonly DrachenTitel[];
  readonly siege: number;
  /** Rahmen des Porträts nach Titeln. */
  readonly rahmen: 'holz' | 'silber' | 'gold';
}

/** Zahlen eines abgeschlossenen Jahres (ADR 0052), die sich später nicht mehr ableiten lassen. */
export interface ChronikEintrag {
  readonly jahr: number;
  /** Am Hof geschlüpfte Drachen. */
  readonly geburten: number;
  /** Bei Haltern geschlüpfte Drachen aus eigenen Eiern. */
  readonly beiHaltern: number;
  /** Verkaufte, vermittelte und für Aufträge übergebene Drachen. */
  readonly abgegeben: number;
  /** Ruf am Jahresende. */
  readonly ruf: number;
  /** Gold am Jahresende, nach der Abrechnung der letzten Woche samt Jahresbeitrag. */
  readonly gold: number;
}

/** Wie ein Szenario ausging, `woche`: die Woche, an deren Ende es entschieden war; `drachenId`: der Drache, der das Ziel erfüllt hat (vielleicht nicht mehr im Stand). */
export type SzenarioAusgang =
  | { readonly art: 'geschafft'; readonly woche: number; readonly drachenId: string }
  | { readonly art: 'verfehlt'; readonly woche: number };

export interface SzenarioStand {
  readonly id: SzenarioId;
  /** Fehlt, solange das Szenario läuft. */
  readonly ausgang?: SzenarioAusgang;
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
    /** Name des Züchters bzw. der Züchterin (Gründungsurkunde). Fehlt das Feld (leer gelassen), steht dort keiner. */
    readonly zuechter?: string;
    /** Wappen des Gestüts (Gründungsurkunde); ohne Wahl `WAPPEN_VORGABE`. */
    readonly wappen: Wappen;
  };
  /** Ausbaustufe je Gebäude (1 = Grundstufe; 0 = noch nicht gebaut, so beginnen die Anlagen des Trainingsplatzes). */
  readonly gebaeude: Readonly<Record<GebaeudeId, number>>;
  readonly drachen: Readonly<Record<string, Drache>>;
  readonly eier: Readonly<Record<string, Ei>>;
  readonly stammbaum: Stammbaum;
  readonly bruthaus: { readonly modus: BrutModus };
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
    /** Letzte bekannte Begegnung je Rivalen-Gestüt, Liga und Disziplin (Schlüssel `begegnungsSchluessel`). */
    readonly begegnungen: Readonly<Record<string, Begegnung>>;
    /** Ehrungen des eigenen Gestüts in der Jahreswertung. */
    readonly ehrungen: readonly Ehrung[];
  };
  /** Zuwendung (ADR 0013, ADR 0062): Vorhaben und besondere Tage der Jahreszeit. */
  readonly zuwendung: Zuwendungsstand;
  /** Zeit im Fluss (ADR 0013): Halte, schon gesehene Anlässe, Zeitraum seit dem letzten Halt. */
  readonly zeit: Zeitstand;
  /** Was das Gestüt auf Ausflügen erlebt hat und mitbringt (design/systeme/abenteuer.md). */
  readonly ausfluege: Ausflugsstand;
  /**
   * Trophäenzimmer (ADR 0023). Im neuen Spiel leer (`LEERES_TROPHAEENZIMMER`): Pokalschrank automatisch, Vitrine und
   * Rahmen leer, keine besonderen Fundstücke. Alles Errungene liegt dann im Lager.
   */
  readonly trophaeenzimmer: TrophaeenzimmerStand;
  /**
   * Pinnwand im Kontor (ADR 0030): welche Einträge die Übersicht zuletzt gezeigt hat (Schlüssel → Signatur), für die
   * Markierung „neu“. Im neuen Spiel leer: alles ist neu. Wird beim Ansehen ganz ersetzt und ist
   * nie länger als die Pinnwand selbst. Sonst steht nichts von der Pinnwand im Stand; sie ist abgeleitet. Die Schlüssel
   * sind eine Merkliste mit festem Rückfall, keine gespeicherten IDs im Sinn von Kern-Regel 5: Ändert sich ihr Aufbau,
   * ist ein Eintrag einmal wieder neu, ohne Migration.
   */
  readonly pinnwand: { readonly gesehen: Readonly<Record<string, string>> };
  /**
   * Werkbank mit Esse (design/systeme/abenteuer.md, „Werkbank“). Im neuen Spiel ist noch nichts gefertigt
   * (`LEERE_WERKBANK`).
   */
  readonly werkbank: WerkbankStand;
  /**
   * Expeditionen (design/systeme/abenteuer.md). Im neuen Spiel ist kein Drache unterwegs und noch keine Expedition
   * versucht (`KEINE_EXPEDITIONEN`).
   */
  readonly expeditionen: ExpeditionsStand;
  /**
   * Erste persönliche Begegnungen mit Rivalen-Gestüten (Zweikampf, gemeinsames Podest, Deckdienst).
   */
  readonly rivalen: RivalenStand;
  /** Das letzte oder angesetzte eigene Hoffest (ADR 0049) mit seiner absoluten Woche; fehlt = noch nie eingeladen. */
  readonly eigenesFest?: EigenesFest;
  /** Der letzte Besuch auf dem Gestüt (ADR 0054), auch wenn er vorbei ist; fehlt = es kam noch keiner. */
  readonly besuch?: Besuch;
  /**
   * Für Krämer Kaspar mitgebrachte Ware (ADR 0055), je Jahreszeit ein Eintrag; fehlt = noch nichts mitgebracht. Behält
   * nur, was er noch annimmt (`KRAEMER_ANKAUF.nachfrist`), also höchstens zwei Einträge.
   */
  readonly kraemer?: readonly KraemerFund[];
  /**
   * Lieferaufträge und Deckanfragen per Brief (ADR 0035). Im neuen Spiel gibt es noch keine Aufträge, keine
   * Deckanfragen und keine freien Deckrechte (`KEINE_AUFTRAEGE`).
   */
  readonly auftraege: AuftragsStand;
  /** Eigene Zuchtziele (ADR 0048), je Merkmal höchstens eines, in fester Reihenfolge; fehlt = keine. */
  readonly wunschziele?: readonly AussehensWunsch[];
  /**
   * Gestütschronik (ADR 0052): Zahlen je abgeschlossenem Jahr, ältestes zuerst, höchstens `CHRONIK.jahreMax`. Fehlt das
   * Feld oder ein Jahr, wurde es nicht festgehalten (Stand von vor der Chronik oder noch im ersten Jahr).
   */
  readonly chronik?: readonly ChronikEintrag[];
  /** Atelier der Malerin (ADR 0010, Entscheidung 2026-11-29): gemerkte Raum-Umdekorationen für kostenlose Ausbau-Anpassung. */
  readonly atelier: AtelierStand;
  /** Briefe, neueste zuletzt. */
  readonly post: readonly Brief[];
  readonly ahnengalerie: readonly AhnenEintrag[];
  /** Zucht über das eigene Gestüt hinaus (ADR 0012, 0011). */
  readonly zucht: {
    /** Abgegebene Eier, die bei Haltern brüten. */
    readonly halterEier: readonly HalterEi[];
    /** Eingetragene Halter-Tiere im Zuchtbuch (älteste Eintragung zuerst, höchstens `ZUCHTBUCH.plaetze`). */
    readonly zuchtbuch: readonly string[];
    /** Rückdeckungen und fremde Deckrüden mit Gelege (für Grenzen je Jahr bzw. Jahreszeit). */
    readonly deckakte: readonly Deckakt[];
    readonly farbschlaege: readonly AnerkannterFarbschlag[];
  };
  readonly einstellungen: {
    readonly assistenzmodus: boolean;
    /** Spielmodus ohne Abschied (Entscheidung 2026-11-25): Drachen bleiben dauerhaft im Ruhestand und nehmen keinen Abschied. Optional, fehlt = `false`. */
    readonly ohneAbschied?: boolean;
  };
  /**
   * Schwierigkeitsgrad, beim Spielstart gewählt; ohne Wahl (etwa `?seed=`) `SCHWIERIGKEIT_OHNE_WAHL`.
   */
  readonly schwierigkeit: Schwierigkeit;
  /**
   * Gründung (Gründungsurkunde): wie das Gestüt zu seinen ersten Drachen kam; ohne Wahl (`?seed=`) der klassische Start.
   */
  readonly gruendung: { readonly weg: Gruendungsweg };
  /** Szenario dieses Gestüts (ADR 0056); fehlt = gewöhnliches Spiel ohne Ziel und Frist. */
  readonly szenario?: SzenarioStand;
  /** Fotoalbum (ADR 0063), ältestes zuerst, höchstens `ALBUM.plaetze`; fehlt = noch kein Foto. */
  readonly fotos?: readonly Foto[];
  /** Laufende Nummer für IDs. */
  readonly naechsteNummer: number;
}

/** Zuwendung je Jahreszeit (ADR 0013). */
export interface Zuwendungsstand {
  /** Vorhaben der Jahreszeit (ADR 0062), `null`: noch keines gewählt. */
  readonly vorhaben: GewaehltesVorhaben | null;
  /** Hinweis auf ein weggefallenes Vorhaben dieser Jahreszeit. */
  readonly entfallen: EntfallenesVorhaben | null;
  /** Besondere Tage der Saison; aus einer anderen Saison gelten sie als verfallen. */
  readonly tage: { readonly saison: string; readonly genutzt: readonly GenutzterTag[] };
  /** Begonnener Ausflug, dessen Wahl noch aussteht. */
  readonly ausflug: LaufenderAusflug | null;
  /** Zuletzt erlebte Ausflugsszenen (neueste zuletzt) – damit sie sich nicht zu schnell wiederholen. */
  readonly szenen: readonly string[];
  /** Stimmungspunkte aus besonderen Tagen dieser Woche (je Drache), gehen in die Stimmung der Woche ein. */
  readonly stimmung: Readonly<Record<string, number>>;
}

/** Gerücht (`GERUECHTE`) und Gegenstand für Ausflüge (`GEGENSTAENDE`, wirkt nur als Schlüssel). */
export type { GegenstandId, GeruechtId, GlueckId };

/**
 * Ausflüge über die Jahreszeit hinaus: Grundlage des Abenteuerbuchs und der Voraussetzungen von Szenen. Alle Listen
 * wachsen nur mit ihrem Katalog (Szenen, Gerüchte, Gegenstände), nicht mit der Spielzeit.
 */
export interface Ausflugsstand {
  /** Je Szene (`AusflugSzeneDef.id`), die das Gestüt schon erlebt hat; unerlebte Szenen fehlen. */
  readonly erlebt: Readonly<Record<string, ErlebteSzene>>;
  /** Bekannte Gerüchte, in der Reihenfolge, in der das Gestüt sie gehört hat, ohne Doppelte. */
  readonly geruechte: readonly GeruechtId[];
  /** Gegenstände für Ausflüge, die das Gestüt besitzt, ohne Doppelte. */
  readonly gegenstaende: readonly GegenstandId[];
  /**
   * Was der Spieler im Abenteuerbuch zuletzt gesehen hat: je Eintrag (`AbenteuerbuchEintrag.schluessel`) dessen Stand
   * (`signatur`). Ein Eintrag, dessen Stand hier fehlt oder anders ist, gilt als neu. Fehlt das Feld (neues Spiel), ist
   * nichts gelesen. Wächst nur mit den Katalogen (Szenen, Schatzsuchen).
   */
  readonly gelesen?: Readonly<Record<string, string>>;
}

/**
 * Werkbank: Was gefertigt ist (je Rezept, `REZEPTE`; jedes nur einmal). Wächst nur mit dem
 * Katalog der Rezepte.
 */
export interface WerkbankStand {
  /** Je gefertigtem Rezept die Woche und der Drache, der die Esse geheizt hat (fehlt, wenn keine Esse nötig war). */
  readonly gefertigt: Readonly<Record<string, { readonly woche: number; readonly drachenId?: string }>>;
}

/** Ein Drache auf Expedition: wohin, seit wann, wie lange (`EXPEDITIONEN`). */
export interface LaufendeExpedition {
  readonly expedition: string;
  readonly drachenId: string;
  /** Woche des Aufbruchs; zur Halbzeit kommt ein Brief, nach `wochen` Wochen ist der Drache zurück. */
  readonly aufbruch: number;
  /** Geplante Dauer; wann er wirklich zurückkommt, sagt `rueckkehrWoche`. */
  readonly wochen: number;
  /** Antwort auf Merles Frage zur Halbzeit (ADR 0071); fehlt = nicht beantwortet, es bleibt beim Plan. */
  readonly antwort?: ReiseAntwort;
}

/** Antwort auf Merles Frage von unterwegs (`REISE_ANTWORTEN`): eine Woche mehr oder ein Wagnis. */
export type ReiseAntwort = 'zeit' | 'wagnis';

/** Ein Versuch je Expedition: wie oft, das erste Mal (Woche, Drache) und wann sie gelungen ist. */
export interface ErlebteExpedition {
  readonly versuche: number;
  readonly ersteWoche: number;
  readonly ersterDrache: string;
  /** Woche der gelungenen Rückkehr; fehlt = noch nicht gelungen. */
  readonly gelungen?: number;
  /** Woche des ersten Gelingens einer Wildfang-Reise (ADR 0051), deren `gelungen` mitwandert; fehlt = `gelungen` ist das erste. */
  readonly erstmalsGelungen?: number;
  /** Güte des Gelingens; fehlt bei nicht gelungenen. */
  readonly guete?: ExpeditionsGuete;
  /** Woche der letzten Rückkehr einer Wildfang-Reise (ADR 0051), für die Pause; fehlt = keine Pause. */
  readonly zuletzt?: number;
}

/** Wie eine gelungene Expedition ausging: knapp, gelungen, glänzend. */
export type ExpeditionsGuete = 'knapp' | 'gelungen' | 'glaenzend';

/**
 * Expeditionen: wer gerade unterwegs ist (je Expedition höchstens ein Drache, ein Drache auf höchstens einer) und je
 * Expedition ihr Verlauf. Beide wachsen nur mit dem Katalog.
 */
export interface ExpeditionsStand {
  readonly unterwegs: readonly LaufendeExpedition[];
  readonly erlebt: Readonly<Record<string, ErlebteExpedition>>;
  /** Glücksbringer des Gestüts (wirken auf jede Expedition); fehlt = keine. Wächst nur mit dem Katalog. */
  readonly gluecksbringer?: readonly GlueckId[];
}

/** Eine erlebte Ausflugsszene (zählt, sobald die Wahl getroffen ist). */
export interface ErlebteSzene {
  readonly anzahl: number;
  /** Woche des ersten Males und der Drache, der dabei war (ID). */
  readonly ersteWoche: number;
  readonly ersterDrache: string;
  /** Schon getroffene Wahlen (Indizes, aufsteigend). */
  readonly gewaehlt: readonly number[];
  /** Woche, in der eine Wahl die Szene abgeschlossen hat (z. B. Schatz gefunden); fehlt = nicht abgeschlossen. */
  readonly abgeschlossen?: number;
}

/** Stelle im Raster von Pokalschrank oder Vitrine: Spalte von links, Zeile von oben (Zeile 0 = oberstes Fach). */
export interface Rasterlage {
  readonly spalte: number;
  readonly zeile: number;
}

/**
 * Ein ausstellbares Stück (Gegenständliches), als Verweis auf Vorhandenes, nie als Kopie: eine Trophäe (Schlüssel aus
 * `trophaeen`) oder ein besonderes Fundstück des Gestüts (`TrophaeenzimmerStand.fundstuecke`).
 */
export type Ausstellstueck =
  | { readonly art: 'trophaee'; readonly schluessel: string }
  | { readonly art: 'fundstueck'; readonly id: FundstueckId };

/** Ein Stück an seiner Stelle im Raster (linke obere Ecke). */
export interface Aufstellung<S> {
  readonly stueck: S;
  readonly lage: Rasterlage;
}

/**
 * Eine Erinnerung für die Erinnerungswand (design/systeme/trophaeenzimmer.md), als Verweis auf Vorhandenes:
 * - `bildnis`: ein eigener Drache; nach seinem Abschied ist es seine Gedenktafel (abgeleitet aus `Drache.status`).
 * - `moment`: ein Bindungsmoment (`Drache.bindungsmomente`, je Stufe einmal) oder ein Ausflug (Lebensbuch `ausflug`,
 *   Woche und Szene, dazu das gesehene Bild einer Fassung).
 * - `schleife`: ein Sieg, der ein erster war – des Gestüts, eines Drachen oder in einer Disziplin (`StartErgebnis.startId`).
 * - `zuchterfolg`: ein anerkannter Farbschlag (`AnerkannterFarbschlag.id`) oder die Ahnentafel der Gründertiere (der
 *   erste im Gestüt geschlüpfte Enkel eines Gründertiers, `ahnentafelEnkel`).
 * - `brief`: ein Brief aus dem Poststapel (`Brief.id`), den der Schubladenschrank aufbewahrt.
 * - `jahresbild`: das Gestüt am Tag der Ehrung eines Jahres.
 */
export type Erinnerung =
  | { readonly art: 'bildnis'; readonly drachenId: string }
  | { readonly art: 'moment'; readonly herkunft: 'bindung'; readonly drachenId: string; readonly stufe: 'verbunden' | 'seelenband' }
  | {
    readonly art: 'moment'; readonly herkunft: 'ausflug'; readonly drachenId: string; readonly woche: number; readonly szene: string;
    /** Das damals gezeigte Bild der Fassung (Lebensbuch `bild`), sonst das der Szene; nicht Teil des Schlüssels. */
    readonly bild?: string;
  }
  | { readonly art: 'schleife'; readonly startId: string }
  | { readonly art: 'zuchterfolg'; readonly erfolg: 'farbschlag'; readonly farbschlagId: string }
  | { readonly art: 'zuchterfolg'; readonly erfolg: 'ahnentafel' }
  | { readonly art: 'brief'; readonly briefId: string }
  | { readonly art: 'jahresbild'; readonly jahr: number };

/** Ein besonderes Fundstück des Gestüts mit dem Vermerk, wann und von welchem Drachen es gefunden wurde. */
export interface BesitzFundstueck {
  readonly id: FundstueckId;
  readonly woche: number;
  readonly drachenId: string;
}

/**
 * Das Trophäenzimmer (design/systeme/trophaeenzimmer.md, ADR 0023). Gespeichert ist nur, was der Spieler entschieden hat,
 * und die besonderen Fundstücke. Was nicht ausgestellt ist, liegt im Lager (Truhe bzw. Schubladenschrank) – das wird
 * abgeleitet, nicht gespeichert. Verweise auf Stücke, die es nicht (mehr) gibt oder die nicht (mehr) passen, zählen
 * beim Lesen nicht: Das Stück liegt dann im Lager.
 */
export interface TrophaeenzimmerStand {
  /** Besondere Fundstücke, je Katalogeintrag höchstens einmal (wächst nur mit `BESONDERE_FUNDSTUECKE`). */
  readonly fundstuecke: readonly BesitzFundstueck[];
  /** Trophäen im Pokalschrank (Schlüssel aus `trophaeen`); `null`: automatisch die wertvollsten, große oben. */
  readonly pokalschrank: readonly Aufstellung<string>[] | null;
  readonly vitrine: readonly Aufstellung<FundstueckId>[];
  /** Stücke auf den Ehrenplätzen (Podeste, Platz 0 …; ADR 0026), höchstens eines je Platz und je Stück. */
  readonly ehrenplaetze: readonly { readonly platz: number; readonly stueck: Ausstellstueck }[];
  /** Stücke an den Wandplätzen (Platz 0 …; Entscheidung 2026-11-25), höchstens eines je Platz und je Stück. */
  readonly wandplaetze: readonly { readonly platz: number; readonly stueck: Ausstellstueck }[];
  /** Aufgehängte Erinnerungen je Rahmen (Platz 0 …); höchstens eine je Rahmen. */
  readonly rahmen: readonly { readonly platz: number; readonly erinnerung: Erinnerung }[];
  /**
   * Verstorbene Drachen mit Gedenktafel, die nicht von selbst entsteht: vom Spieler gewidmet oder beim Abschied als
   * Bildnis an der Wand. Höchstens einmal je Drache.
   */
  readonly gedenktafeln: readonly string[];
  /** Aufbewahrte Briefe (aufgehängt oder in der Schublade), höchstens `ERINNERUNGSWAND.briefeHoechstens`. */
  readonly briefe: readonly string[];
  /**
   * Erinnerungen, von denen die Malerin ein Gemälde gemalt hat, das gerade statt des gezeichneten Bildes hängt
   * (Vorbereitung: Die Malerin gibt es im Kern noch nicht). Höchstens einmal je Erinnerung.
   */
  readonly gemalt: readonly Erinnerung[];
}

/** Erste persönliche Begegnung mit einem Rivalen mit Züchter. */
export interface RivalenErstbegegnung {
  readonly rivale: RivaleId;
  readonly anlass: BegegnungsAnlass;
  readonly woche: number;
  readonly veranstaltungId?: string;
  /** Name des gegnerischen Drachen bzw. Deckrüden bei dieser Begegnung. */
  readonly drache?: string;
  /** Rufname des beteiligten eigenen Drachen. */
  readonly unser?: string;
}

/** Gespeicherte Erstbegegnungen mit Rivalen. */
export interface RivalenStand {
  readonly begegnet: Readonly<Partial<Record<RivaleId, RivalenErstbegegnung>>>;
  /** Punkte im Verhältnis je Rivale (ADR 0049, `rivalenVerhaeltnis`); fehlt das Feld oder ein Rivale, sind es 0. */
  readonly verhaeltnis?: Readonly<Partial<Record<RivaleId, number>>>;
  /** Woche des letzten Zuchttauschs je Rivale (ADR 0053); fehlt das Feld oder ein Rivale, gab es noch keinen. */
  readonly tausch?: Readonly<Partial<Record<RivaleId, number>>>;
}

/** Ein eigenes Hoffest (ADR 0049): was ausgeschrieben ist und wann. */
export interface EigenesFest extends Ausschreibung {
  readonly woche: number;
}

/** Ware einer Jahreszeit für den Krämer (ADR 0055); welche es ist, folgt aus der Woche (`kraemer.ts`). */
export interface KraemerFund {
  /** Woche des letzten Funds; sie bestimmt die Jahreszeit. */
  readonly woche: number;
  readonly gefunden: number;
  readonly verkauft: number;
}

/** Ein Besuch auf dem Gestüt (ADR 0054): wer kommt, was er sehen möchte, wann er sich angekündigt hat und wie es ausging. */
export interface Besuch {
  readonly gast: BesuchsGast;
  readonly wunsch: BesuchsWunsch;
  /** Welcher Brief des Gasts es war (Stelle in `BESUCH_GAESTE[gast].briefe`); fehlt in älteren Ständen (dann der erste). */
  readonly brief?: number;
  /** Woche der Ankündigung (absolut). Die Frist folgt daraus (`besuchBis`). */
  readonly woche: number;
  /** `offen` bleibt auch nach Ablauf der Frist stehen; verstrichen ist abgeleitet. */
  readonly ausgang: { readonly art: 'offen' } | { readonly art: 'abgesagt' } | { readonly art: 'gezeigt'; readonly drachenId: string };
}

/** Begehbare Haupträume, die die Malerin über den Bildserver umdekorieren kann (ADR 0010, Entscheidung 2026-11-29). */
export const DEKO_RAEUME = ['kontor', 'stall', 'bruthaus', 'labor', 'box', 'trainingsplatz', 'trophaeenzimmer'] as const;
export type DekoRaumId = (typeof DEKO_RAEUME)[number];

/** Gemerkter Stand einer Raum-Umdekoration (nur Meta-Daten; Bilder liegen getrennt in IndexedDB). */
export interface AtelierDekoEintrag {
  /** Ausbaustufe, für die der Raum zuletzt umdekoriert wurde (ermöglicht kostenloses Neumalen nach Ausbau). */
  readonly stufe: number;
  /** Zuletzt gewählte Stilbeschreibung. */
  readonly beschreibung: string;
}

/** Bezahlter Auftrag, an dem die Malerin gerade arbeitet. */
export interface AtelierAuftrag {
  readonly raum: DekoRaumId;
  /** Welches Bild des Raums (Schlüssel der App; der Kern deutet ihn nicht). */
  readonly ansicht: string;
  readonly beschreibung: string;
  readonly bezahlt: number;
  /** Eintrag des Raums vor dem Auftrag; gilt wieder, wenn der Auftrag ohne Entwürfe endet. */
  readonly vorher: AtelierDekoEintrag | null;
}

export interface AtelierStand {
  readonly deko: Readonly<Partial<Record<DekoRaumId, AtelierDekoEintrag>>>;
  /** Laufender Auftrag, höchstens einer; fehlt = die Malerin hat nichts zu tun. */
  readonly auftrag?: AtelierAuftrag;
}

/** Worum es in einem Brief der Malerin geht und was das Atelier dazu aufschlägt. */
export type AtelierBriefziel =
  | { readonly art: 'entwuerfe'; readonly raum: DekoRaumId; readonly ansicht: string }
  | { readonly art: 'ohneEntwurf'; readonly raum: DekoRaumId; readonly ansicht: string }
  | { readonly art: 'portraet' };

/** Warum „Weiter“ anhält (ADR 0013). */
export type HaltArt =
  | 'festtag' | 'jahreszeit' | 'verpaarung' | 'gelege' | 'schlupf' | 'namenGeben' | 'kinderstube' | 'brief' | 'farbschlag'
  | 'warnung' | 'abschied' | 'bindungsmoment' | 'rueckkehr' | 'rivalenBegegnung' | 'szenario';

/** Wohin die App führt, um den Halt zu behandeln. */
export type HaltOrt =
  | 'anschlagbrett' | 'jahreszeitplan' | 'bruthaus' | 'kinderstube' | 'box' | 'post' | 'verbandshaus' | 'kontor' | 'stall'
  | 'rivale' | 'szenario';

export interface Halt {
  readonly art: HaltArt;
  /** Lesbarer Satz, z. B. „Festtag Blütenfest: Wen nennst du, wen führst du selbst?“ */
  readonly text: string;
  /** Anlass; derselbe Anlass hält nur einmal. */
  readonly schluessel: string;
  readonly ort: HaltOrt;
  /** Verlangt der Halt eine Entscheidung (sonst ist er eine Nachricht)? */
  readonly entscheidung: boolean;
  readonly dringend: boolean;
  readonly drachenId?: string;
  readonly eiId?: string;
  readonly festtagId?: string;
  readonly briefId?: string;
  readonly rivaleId?: RivaleId;
}

export interface Finanzen {
  readonly futter: number;
  readonly unterhalt: number;
  readonly personal: number;
  readonly notunterbringung: number;
  readonly verbandsgebuehr: number;
  readonly ausgaben: number;
  readonly kontostand: number;
}

/** Ein Ereignis mit der Woche, in der es geschah (absolute Woche, abgeschlossene Woche). */
export interface ZeitraumEreignis extends Ereignis {
  readonly woche: number;
}

/** Was seit dem letzten Halt geschah – daraus wird beim nächsten Halt der Brief über den Zeitraum. */
export interface Zeitraum {
  /** Erste Woche des Zeitraums (absolut). */
  readonly von: number;
  /** Abgeschlossene Wochen. */
  readonly wochen: number;
  readonly ereignisse: readonly ZeitraumEreignis[];
  /** Summen über den Zeitraum; `kontostand` am Ende. */
  readonly finanzen: Finanzen;
}

export interface Zeitstand {
  /** Schon gesehene Anlässe (`Halt.schluessel` → Woche, in der sie zuletzt bestanden). */
  readonly gesehen: Readonly<Record<string, number>>;
  /** Die Halte des letzten Anhaltens (für `haltInfo`, auch nach dem Laden). */
  readonly halte: readonly Halt[];
  readonly zeitraum: Zeitraum;
}

export type EreignisArt =
  | 'schlupf' | 'taubesEi' | 'eiVerfallen' | 'phasenwechsel' | 'jahreszeit' | 'neuesJahr' | 'markt' | 'wettbewerb'
  | 'warnung' | 'mangel' | 'insolvenz' | 'notizbuch' | 'kosten' | 'vorhaben' | 'entdeckung' | 'bindung' | 'abschied'
  | 'eiAbgegeben' | 'schlupfbrief' | 'kinderstube' | 'zuchtbuch' | 'mutation' | 'besondererTag' | 'lehrauftrag'
  | 'personal' | 'expedition' | 'werkbank' | 'blessur' | 'auftrag' | 'deckdienst' | 'besuch';

export interface Ereignis {
  readonly art: EreignisArt;
  readonly text: string;
  readonly drachenId?: string;
  /** Das taube Ei aus dem eigenen Nest (`taubesEi`); bei Haltern fehlt es. */
  readonly eiId?: string;
}

export interface Wochenbericht {
  /** Die abgeschlossene Woche (absolut). */
  readonly woche: number;
  readonly jahr: number;
  readonly wocheImJahr: number;
  readonly jahreszeit: Jahreszeit;
  readonly ereignisse: readonly Ereignis[];
  readonly finanzen: Finanzen;
}

/** Einstellung eines Fotos: Pose des Drachen, sein Platz im Bild und der Ausschnitt. */
export interface FotoEinstellung {
  readonly pose: FotoPose;
  /** Augenblick in der Bewegung der Pose (Sekunden). */
  readonly t: number;
  readonly regler: Readonly<Partial<Record<FotoRegler, number>>>;
  readonly augen: FotoAugen;
  readonly format: FotoFormat;
  /** Lage (Anteil der Breite), Höhe über dem Boden (Anteil der Höhe), Größe und Blickrichtung. */
  readonly platz: { readonly x: number; readonly hoehe: number; readonly groesse: number; readonly gespiegelt: boolean };
  /** Ausschnitt: `zoom` 1 = ganzes Bild; Mitte in Anteilen des Bilds. */
  readonly kamera: { readonly zoom: number; readonly x: number; readonly y: number };
}

/** Ein Foto im Album (ADR 0063): ein Rezept, kein Bild. */
export interface Foto {
  readonly id: string;
  readonly woche: number;
  readonly drachenId: string;
  readonly ort: FotoOrtId;
  readonly einstellung: FotoEinstellung;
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
