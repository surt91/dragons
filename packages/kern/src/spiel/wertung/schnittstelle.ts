/**
 * Was eine Disziplin zur Wertung beiträgt: die Schnittstelle, die jedes Modul in diesem Ordner erfüllt, und die Typen
 * dazu. Zusammengeführt werden die Module in der vollständigen Tabelle `DISZIPLINWERTUNG` (`disziplinen.ts`).
 */
import type { Phaenotyp } from '../../genetik/phaenotyp.ts';
import type { Zufall } from '../../zufall.ts';
import type { SpielArt } from '../daten/arten.ts';
import type { Handhabung } from '../daten/minispiele.ts';
import type { Stellwerte } from '../daten/schwierigkeit.ts';
import type { RivaleDef } from '../daten/wettbewerb.ts';
import type { Veranstaltung } from '../festtage.ts';
import type { Leistungsbezug } from '../minispiele/fuehrung.ts';
import type { Bindungsstufe, Disziplin, Drache, Gegner, Korridor } from '../typen.ts';
import type { Kampfgegnerwahl, Kampfminispiel } from './kampf.ts';
import type { Rennaufgabe } from './rennen.ts';
import type { Schauaufgabe } from './schau.ts';
import type { Schiessaufgabe } from './zielschiessen.ts';

export interface Basiswert {
  readonly basiswert: number;
  /** Für das Minispiel relevante Werte (Ausprägung, 0–100). */
  readonly werte: Readonly<Record<string, number>>;
  /** Tagesform: Erschöpfung und Stimmung. */
  readonly tagesform: number;
  /** Faktor aus der Erfahrung in der Disziplin (1 bis 1,08). */
  readonly erfahrung: number;
  /** Altersfaktor (1 bis zum 14. Lebensjahr, dann sinkend) – wirkt in jeder Disziplin. */
  readonly alter: number;
  /**
   * Handhabung im Minispiel aus gelernten Meister- und Kampftechniken, die hier wirken (ADR 0022, ADR 0037). Ihr
   * `korridorO` läuft hier nur mit; in der Schau wirkt er über den Einfluss der Technik (`korridorEinfluesse`).
   */
  readonly handhabung: Handhabung;
}

/** Was außer den Werten der Disziplin in jeden Basiswert eingeht. */
export type Faktoren = Pick<Basiswert, 'tagesform' | 'erfahrung' | 'handhabung'>;

/**
 * Die Zufallszüge eines Starters im Gegnerfeld, in der Reihenfolge, in der `npcZuege` sie zieht. Sie hängen nur an
 * Spiel (Seed) und Veranstaltung, nicht am Grad: Der Grad verstellt erst, was daraus gerechnet wird.
 */
export interface NpcZug {
  readonly rivale: RivaleDef;
  /** Starter eines Gastgestüts (`GAST_GESTUETE`)? */
  readonly gast: boolean;
  readonly art: SpielArt;
  readonly niveauZug: number;
  readonly erfahrungZug: number;
  readonly bindung: Bindungsstufe;
  readonly p: number;
  readonly tagesformZug: number;
  readonly name: string;
  readonly rauschen: number;
}

/**
 * Wer im Gegnerfeld einer Veranstaltung steht: je Starter das Gestüt, die Art und der gezogene Name, ohne Ergebnisse
 * (schnell, ohne Bezugsläufe). Dieselben Züge wie `gegnerfeld`; die Rivalen mit Gesichtern (`rivalen.ts`) erkennen
 * daran ihr Aushängeschild.
 */
export interface FeldStarter {
  readonly rivale: RivaleDef;
  readonly gast: boolean;
  readonly art: SpielArt;
  readonly name: string;
}

/** Ein Gegner, wie er antritt: aus den Zufallszügen gerechnet, mit dem Niveau seiner Liga und des Grades. */
export interface Npc {
  readonly art: SpielArt;
  readonly niveau: number;
  readonly erfahrung: number;
  readonly b: number;
  readonly bindungO: number;
  readonly p: number;
  readonly tagesform: number;
  readonly rauschen: number;
  readonly name: string;
}

/** Das Feld einer Veranstaltung: alle Gegner in der Reihenfolge des Gegnerfelds. */
export interface Feld {
  readonly seed: number;
  readonly v: Veranstaltung;
  readonly w: Stellwerte;
  readonly gegner: readonly { readonly zug: NpcZug; readonly npc: Npc }[];
}

/** Ergebnis eines Gegners: ohne (`erwartet`) und mit Tagesform (`ergebnis`). */
export type NpcErgebnis = { readonly erwartet: number; readonly ergebnis: number; readonly korridor: Korridor | null } & Pick<Gegner, 'ligakampf'>;

/** Die Aufgabe des Minispiels je Disziplin. */
export interface Aufgaben {
  readonly schau: Schauaufgabe;
  readonly rennen: Rennaufgabe;
  readonly zielschiessen: Schiessaufgabe;
  readonly kampf: Kampfminispiel;
}

/** Was das Minispiel eines Starts braucht (ADR 0021): je Disziplin die Aufgabe und der Bezug des Drachen. */
export type Minispielaufgabe = Aufgaben[Disziplin];

/** Ein eigener Drache vor seinem Start. */
export interface Startlage {
  readonly seed: number;
  readonly drache: Drache;
  readonly phaenotyp: Phaenotyp;
  readonly v: Veranstaltung;
  readonly woche: number;
  readonly basis: Basiswert;
  /** Summe der Einflüsse von Bindung und Eigenheiten (`verschiebung`). */
  readonly o: number;
  /** Legt das Wackeln der Hand, den Ablauf der Schau und den Kampf fest (Veranstaltung und Drache). */
  readonly schuetze: string;
  readonly w: Stellwerte;
  readonly kampf: Kampfgegnerwahl;
  /** Das Gegnerfeld; erst gerechnet, wenn die Disziplin es braucht. */
  readonly feld: () => Feld;
}

export interface Disziplinwertung<D extends Disziplin> {
  basiswert(d: Drache, v: Veranstaltung, woche: number, phaenotyp: Phaenotyp, f: Faktoren): Basiswert;
  /** Arten, die in einer Veranstaltung antreten können. */
  arten(v: Veranstaltung): readonly SpielArt[];
  /** Art eines Gegners; `rivale` ist das Gestüt, das ihn schickt. */
  npcArt(v: Veranstaltung, rivale: RivaleDef, zufall: Zufall): SpielArt;
  /** Gastgestüte, die neben den Rivalen antreten, und wie viele von ihnen. */
  gaeste(v: Veranstaltung): { readonly gestuete: readonly RivaleDef[]; readonly anzahl: number };
  /** Grundwert eines Gegners ohne Niveau und Erfahrung. */
  npcGrundwert(art: SpielArt, v: Veranstaltung): number;
  /** Ergebnis eines Gegners im Feld (Modus `feld`). */
  npcErgebnis(feld: Feld, index: number): NpcErgebnis;
  /** Aufgabe des Minispiels für einen eigenen Drachen; der Korridor nur, wo er wertet. */
  start(x: Startlage): { readonly korridor: Korridor | null; readonly aufgabe: Aufgaben[D] };
  /** Ergebnis und Führungsgüte aus dem, was das Minispiel meldet; geprüft und gerundet. */
  direktesErgebnis(a: Aufgaben[D], ausfuehrung: object): { readonly ergebnis: number; readonly p: number };
  /** Bezug der Aufgabe als Leistung (größer = besser); `null`, wo der Korridor wertet. */
  leistungsbezug(a: Aufgaben[D]): Leistungsbezug | null;
}
