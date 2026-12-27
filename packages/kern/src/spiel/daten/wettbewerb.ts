/**
 * Wettbewerbe: Schau, Rennen und Zielschießen mit Leistungskorridor (wettbewerbe.md, ADR 0002, 0018), drei Ligen
 * (ADR 0011), Festtage und Jahreswertung (ADR 0013), ein selbst geführter Start je Festtag (ADR 0014).
 */
import { SPIEL_ARTEN, type SpielArt } from './arten.ts';
import type { Bauplan } from '../../aussehen.ts';
import type {
  Bindungsstufe, Disziplin, EigenheitId, Jahreszeit, Leistungsattribut, Liga, Rennklasse, Streckenprofil, Zielbahn,
} from '../id-typen.ts';

/** Grammatisches Geschlecht des Disziplinnamens: „die Schau“, „das Rennen“, „der Kampf“. */
export type Genus = 'f' | 'n' | 'm';

/** Artikel je Genus: „die Dorfschau“, „gewinnt den Dorfkampf“, „Platz 2 im Dorfrennen“. */
export const ARTIKEL = {
  f: { nominativ: 'die', akkusativ: 'die', imDativ: 'in der' },
  n: { nominativ: 'das', akkusativ: 'das', imDativ: 'im' },
  m: { nominativ: 'der', akkusativ: 'den', imDativ: 'im' },
} as const satisfies Readonly<Record<Genus, { readonly nominativ: string; readonly akkusativ: string; readonly imDativ: string }>>;

export interface DisziplinDef {
  /** Geschlecht des Namens und der Veranstaltungen (`LigaDef`): „die Dorfschau“, „im Dorfrennen“. */
  readonly genus: Genus;
  /** Berufsbezeichnung des Coaches dieser Disziplin (wettbewerbe.md, Coaches). */
  readonly coach: string;
  /**
   * Eigenheit, die in dieser Disziplin die Korridor-Obergrenze verschiebt (`o`, 0,02 = +2 Prozentpunkte), oder `null`.
   * Lampenfieber und Eigensinn wirken in jeder Disziplin (`EIGENHEIT_WIRKUNG`, `BINDUNG`).
   */
  readonly eigenheit: { readonly id: EigenheitId; readonly o: number } | null;
  /**
   * Wie die Disziplin in der Jahreswertung wertet (`feld`: eine Rangliste; `liga`: Tabellenführung der Kampfliga).
   * Für einzelne Veranstaltungen (z. B. das Kampfturnier zur Kampfmeisterschaft) gilt `Veranstaltung.modus` / `WETTBEWERBSMODUS`.
   */
  readonly modus: Jahreswertungsmodus;
  /** Name der Meisterschaft dieser Disziplin (`FesttagDef.meisterschaft`, ADR 0041), z. B. „Schaumeisterschaft“; vorläufig, abzunehmen. */
  readonly meisterschaft: string;
}

/** Wie eine Disziplin in der Jahreswertung wertet (`DisziplinDef.modus`). */
export type Jahreswertungsmodus = 'feld' | 'liga';

/** Wie eine konkrete Veranstaltung gewertet und begrenzt wird (ADR 0034). */
export type Wettbewerbsmodus = 'feld' | 'liga' | 'turnier';

export interface WettbewerbsmodusDef {
  /** Zählt die Nennung gegen `NENNUNGSLIMIT`? */
  readonly belegtNennung: boolean;
  /** Darf je Gestüt höchstens ein Drache starten? */
  readonly einerJeGestuet: boolean;
  /** Kontingent-Gruppe für `SELBST_GEFUEHRT_JE_FESTTAG` (Auftraggeber 2026-11-24: Turnier zählt zu `kampf`). */
  readonly selbstGruppe: 'feld' | 'kampf';
  /** Zählen Ergebnisse dieses Modus in der Ligatabelle der Kampfliga? */
  readonly inLigatabelle: boolean;
  /** Hat dieser Modus eine Tabelle in der Jahreswertung? */
  readonly inJahreswertung: boolean;
  /** Erzeugt ein Sieg eines Rivalen-Aushängeschilds einen Tagessieg-Zeitungsausschnitt? */
  readonly tagessiegAusschnitt: boolean;
  /** Entscheidet dieser Modus Kämpfe im K.-o.-Kampfmodus mit Lebenspunkten (ADR 0036)? */
  readonly ko: boolean;
}

export const WETTBEWERBSMODUS = {
  feld: { belegtNennung: true, einerJeGestuet: false, selbstGruppe: 'feld', inLigatabelle: false, inJahreswertung: true, tagessiegAusschnitt: true, ko: false },
  liga: { belegtNennung: false, einerJeGestuet: true, selbstGruppe: 'kampf', inLigatabelle: true, inJahreswertung: true, tagessiegAusschnitt: false, ko: false },
  turnier: { belegtNennung: false, einerJeGestuet: true, selbstGruppe: 'kampf', inLigatabelle: false, inJahreswertung: false, tagessiegAusschnitt: false, ko: true },
} as const satisfies Readonly<Record<Wettbewerbsmodus, WettbewerbsmodusDef>>;

/**
 * Die Disziplinen (wettbewerbe.md): was je Disziplin verschieden ist und keine eigene Tabelle hat. Weitere Tabellen je
 * Disziplin (Namen, Korridor, NPC-Felder, Training …) sind ebenfalls vollständige `Record`s; fehlt ein Eintrag, meldet
 * es der Compiler. `coach` ist die Berufsbezeichnung für die Anzeige (die App liest sie noch nicht).
 */
export const DISZIPLIN = {
  schau: { genus: 'f', coach: 'Schau-Handler', eigenheit: { id: 'angeber', o: 0.02 }, modus: 'feld', meisterschaft: 'Schaumeisterschaft' },
  rennen: { genus: 'n', coach: 'Flugjockey', eigenheit: { id: 'draufgaenger', o: 0.02 }, modus: 'feld', meisterschaft: 'Rennmeisterschaft' },
  zielschiessen: {
    genus: 'n', coach: 'Schießmeister', eigenheit: { id: 'scharfschuetze', o: 0.02 }, modus: 'feld', meisterschaft: 'Schießmeisterschaft',
  },
  kampf: { genus: 'm', coach: 'Arenameister', eigenheit: { id: 'kaempferherz', o: 0.02 }, modus: 'liga', meisterschaft: 'Kampfmeisterschaft' },
} as const satisfies Readonly<Record<Disziplin, DisziplinDef>>;

/**
 * Anzeigenamen der Disziplinen: in Zuwendungstexten („Training Rennen“, „Erfahrung Schau“) und Titeln („Champion
 * Schau“, „Dorfmeister Rennen“, „Gestüt des Jahres – Dorfliga Schau“).
 */
export const DISZIPLIN_NAMEN = {
  schau: 'Schau', rennen: 'Rennen', zielschiessen: 'Zielschießen', kampf: 'Kampf',
} as const satisfies Readonly<Record<Disziplin, string>>;

/**
 * Einheit einer Wertung: Rennzeit in Sekunden, Punkte des Schießens, Punkte der Richter, Kampfwertung (Sieg vor
 * Niederlage, dann Punkte; `kampfwertung`).
 */
export type Einheit = 'zeit' | 'punkte' | 'richterpunkte' | 'kampf';

export interface WertungDef {
  /**
   * `direkt`: Das Ergebnis des Minispiels ist die Wertung; Gegner und Personal bekommen ihr Ergebnis aus simulierten
   * Bezugsläufen (ADR 0021). `korridor`: Das Ergebnis liegt im Leistungskorridor um den Basiswert (ADR 0002).
   */
  readonly art: 'direkt' | 'korridor';
  readonly einheit: Einheit;
  /** Besser ist das größere (1) oder das kleinere Ergebnis (−1). */
  readonly richtung: 1 | -1;
  /** Nachkommastellen: Auf sie rundet der Kern jedes Ergebnis, so zeigt sie die Anzeige. */
  readonly stellen: number;
}

/**
 * Wertung je Disziplin (ADR 0021): Rennen nach Zeit, Zielschießen nach Punkten, beide direkt aus dem Minispiel; die
 * Schau nach Richterpunkten im Leistungskorridor. Eine neue Disziplin (der Kampf) muss hier ihre Wertung nennen.
 */
export const WERTUNG = {
  schau: { art: 'korridor', einheit: 'richterpunkte', richtung: 1, stellen: 1 },
  rennen: { art: 'direkt', einheit: 'zeit', richtung: -1, stellen: 2 },
  zielschiessen: { art: 'direkt', einheit: 'punkte', richtung: 1, stellen: 0 },
  kampf: { art: 'direkt', einheit: 'kampf', richtung: 1, stellen: 0 },
} as const satisfies Readonly<Record<Disziplin, WertungDef>>;

/**
 * Leistungskorridor [B · (1 − u), B · (1 + o)] der Schau; Bindungsstufe und Eigenheiten verschieben o
 * (siehe BINDUNGSSTUFEN und EIGENHEIT_WIRKUNG in daten/drachenleben.ts). Rennen und Zielschießen werten direkt
 * (`WERTUNG`); dort verschieben Bindung und Eigenheiten das Grundtempo bzw. die Werte des Drachen um denselben Anteil.
 * Die Schau ist seit ADR 0021 breiter (vorher ± 8 %), damit eine gute Vorführung sichtbar mehr bringt.
 */
export const KORRIDOR = {
  schau: { u: 0.12, o: 0.12 },
} as const;
/** Kleines Rauschen auf das Ergebnis der Schau (Streuung relativ zu B). */
export const ERGEBNIS_RAUSCHEN = 0.005;

/**
 * Worte zum Ergebnis (ADR 0021): wie gut ein Start geführt war (Führungsgüte p, ab der Schwelle) und wie der Drache
 * im Feld stand (Platz bei mittlerer Führung, als Anteil des Feldes).
 */
export const FUEHRUNG_WORTE: readonly { readonly ab: number; readonly wort: string }[] = [
  { ab: 0.8, wort: 'hervorragend' },
  { ab: 0.55, wort: 'gut' },
  { ab: 0.3, wort: 'ordentlich' },
  { ab: 0, wort: 'schwach' },
];
export const DRACHE_IM_FELD: readonly { readonly bisAnteil: number; readonly wort: string }[] = [
  { bisAnteil: 0.25, wort: 'stark' },
  { bisAnteil: 0.65, wort: 'ebenbürtig' },
  { bisAnteil: 1, wort: 'unterlegen' },
];
export const TEILNEHMER = 8;
/** Feste p bei aktiviertem Assistenzmodus. */
export const ASSISTENZ_P = 0.5;
/**
 * Mittlere Führung: Mit diesem p misst der Kern, wie stark ein Drache im Feld ist (Worte zum Drachen im Feld,
 * `DRACHE_IM_FELD`) und wie seine Aussichten stehen (Favorit, Podium …), unabhängig von der Führung des Starts.
 */
export const MITTLERE_FUEHRUNG = 0.5;

/** Gewichte der Rennattribute auf einer Strecke (Summe 1). */
export type Renngewichte = Readonly<Partial<Record<keyof Rennwerte, number>>>;

/**
 * Streckenprofile (Name). Die Gewichte der Rennattribute hängen von Strecke und Rennklasse ab und stehen nur in
 * `RENNKLASSEN`; für die Anzeige eines Rennens `rennGewichte(v)` nehmen.
 */
export const STRECKENPROFILE: Readonly<Record<Streckenprofil, { readonly name: string }>> = {
  sprint: { name: 'Sprint' },
  langstrecke: { name: 'Langstrecke' },
  bergpass: { name: 'Bergpass' },
};
/** Gewichte der Attribute des Zielschießens auf einer Zielbahn (Summe 1). */
export type Zielgewichte = Readonly<Partial<Record<keyof Zielwerte, number>>>;

export interface ZielbahnDef {
  /** z. B. „Tonkrüge“ (im Namen der Veranstaltung: „Dorfschießen (Tonkrüge)“). */
  readonly name: string;
  /** Gewichte der Attribute (`zielwert`). */
  readonly gewichte: Zielgewichte;
  /** Fürs Minispiel: Zahl der Ziele, ihre Entfernung (Anteil der weitesten Bahn) und Größe (Anteil der größten). */
  readonly ziele: number;
  readonly entfernung: readonly [number, number];
  readonly zielgroesse: number;
}

/**
 * Zielbahnen des Zielschießens (ADR 0018). Die Bahn wechselt von Festtag zu Festtag wie die Strecke des Rennens.
 * Basiswert aus Präzision, Odem-Reichweite, Odem-Kraft und Gelassenheit, dazu etwas Wendigkeit und Ausdauer
 * (attribute.md, „Bedeutung für Wettbewerbe“); jede Bahn betont eines davon:
 * - Scheiben: kleine, nahe Ziele – Präzision und eine ruhige Hand (Gelassenheit), Wendigkeit für den Wechsel.
 * - Weitziele: ferne Ziele – Odem-Reichweite, Präzision.
 * - Tonkrüge: große Krüge, die nur ein kräftiger Odem zerspringen lässt – Odem-Kraft.
 * So ist keine Art überall vorn: Funkendrachen zielen genau und ruhig, Glutdrachen speien am kräftigsten, Wyvern
 * wechseln am schnellsten, Lindwürmer bleiben am gelassensten.
 */
export const ZIELBAHNEN = {
  scheiben: {
    name: 'Scheiben', ziele: 5, entfernung: [0.3, 0.6], zielgroesse: 0.5,
    gewichte: { praezision: 0.4, gelassenheit: 0.25, wendigkeit: 0.1, odemReichweite: 0.1, odemKraft: 0.1, ausdauer: 0.05 },
  },
  weite: {
    name: 'Weitziele', ziele: 4, entfernung: [0.6, 1], zielgroesse: 0.7,
    gewichte: { odemReichweite: 0.4, praezision: 0.25, gelassenheit: 0.15, odemKraft: 0.1, ausdauer: 0.1 },
  },
  kruege: {
    name: 'Tonkrüge', ziele: 6, entfernung: [0.3, 0.8], zielgroesse: 1,
    gewichte: { odemKraft: 0.4, praezision: 0.2, gelassenheit: 0.15, odemReichweite: 0.1, ausdauer: 0.1, wendigkeit: 0.05 },
  },
} as const satisfies Readonly<Record<Zielbahn, ZielbahnDef>>;
/** Reihenfolge der Zielbahnen im Kalender (die von `ZIELBAHNEN`, damit keine Bahn fehlt). */
export const ZIELBAHN_REIHENFOLGE = Object.keys(ZIELBAHNEN) as readonly Zielbahn[];

/**
 * Minispiel des Zielschießens (wettbewerbe.md, ADR 0018): Wie die Werte des Drachen das Zielen erschweren oder
 * erleichtern. Je Größe die Spanne vom Wert 0 bis zum Wert 100 des zuständigen Attributs (linear dazwischen); die
 * Abfrage ist `zielschiessAufgabe`. Das Minispiel misst p relativ zum eigenen Drachen (ADR 0002): Ein unruhiger
 * Drache ist schwerer zu führen, sein p vergleicht die App aber mit dem, was mit genau diesem Drachen erreichbar ist.
 */
export const ZIELSCHIESSEN = {
  /** Ausschlag des Fadenkreuzes (Anteil des Zielradius); Präzision zählt mit `praezision`, der Rest Gelassenheit. */
  zittern: { bei0: 1.2, bei100: 0.15, praezision: 0.7 },
  /** Schwingungen des Fadenkreuzes je Sekunde: gelassene Drachen schwanken langsamer. */
  zitterTempo: { bei0: 1.4, bei100: 0.4 },
  /** Sekunden bis zur vollen Ladung des Odems (Odem-Kraft). */
  aufladezeit: { bei0: 2.4, bei100: 0.8 },
  /** Sekunden, die die volle Ladung hält, bevor sie verpufft (Ausdauer). */
  haltezeit: { bei0: 0.6, bei100: 2.5 },
  /** Wie weit der Odem ohne Abfall trägt, als Anteil der weitesten Entfernung (Odem-Reichweite). */
  reichweite: { bei0: 0.55, bei100: 1.1 },
  /** Sekunden für den Schwenk zum nächsten Ziel (Wendigkeit). */
  schwenkzeit: { bei0: 1.6, bei100: 0.4 },
  /** Wie stark der Wind den Odem versetzt (1 = voll); ein kräftiger Odem hält dagegen (Odem-Kraft). */
  abdrift: { bei0: 1, bei100: 0.4 },
  /** Windstärke (0–1) am Festtag je Jahreszeit; fest je Spiel und Veranstaltung, für alle Starter gleich. */
  wind: {
    fruehling: [0.1, 0.5], sommer: [0, 0.3], herbst: [0.3, 0.8], winter: [0.2, 0.6],
  } satisfies Readonly<Record<Jahreszeit, readonly [number, number]>>,
  /** Böen: Anteil der Windstärke, um den der Wind während des Schießens schwankt. */
  boeen: [0.1, 0.4],
} as const;

export const RENNEN = {
  masseMalus: 0.15,
  /** Ab dieser Flügelgröße (`Aussehen.fluegel`) fliegt ein Drache; Himmelsdrachen fliegen ohne Flügel. */
  flugMindestFluegel: 0.6,
} as const;

export interface RennklasseDef {
  /** z. B. „Flugrennen“, „Bodenrennen“. */
  readonly name: string;
  /** Zusatz am Namen der Veranstaltung, z. B. „Dorfrennen am Boden (Sprint)“; leer beim Flugrennen. */
  readonly namenszusatz: string;
  /**
   * Zusatz an der ID der Veranstaltung (eindeutig; die Bedeutung steht in `Veranstaltung.rennklasse`). Die ID wird in
   * Ergebnissen, Starts und Begegnungen gespeichert; das Flugrennen als Grundklasse hat keinen Zusatz.
   */
  readonly idZusatz: string;
  /** Wer startet: flugfähige oder flugunfähige Drachen – aus dem Aussehen, nicht aus der Art. */
  readonly flugfaehig: boolean;
  /** Gewichte je Streckenprofil. */
  readonly gewichte: Readonly<Record<Streckenprofil, Renngewichte>>;
  /** Masse bremst erst über dieser Schwelle. */
  readonly masseSchwelle: number;
  /** Schicken die Rivalen hier oft ihre Lieblingsart (`RIVALE_SCHWERPUNKT`)? Sonst nur die Arten aus `rennArten`. */
  readonly lieblingsart: boolean;
  /** Art der Gastgestüte, die in dieser Klasse mitlaufen (`NPC_FELD[liga].rennGaeste`), oder keine. */
  readonly gastArt: SpielArt | null;
}

/**
 * Rennklassen nach Bauplan (ADR 0017, 0044): An jedem Festtag gibt es je Liga ein Flugrennen für Drachen, die fliegen,
 * und ein Bodenrennen für Vierbeiner und alle, die nicht fliegen (Lindwurm, Glut- und Funkendrache, Kriechwyvern;
 * `BODENLAEUFER`, `darfInRennklasse`). Beide laufen dieselbe Ideallinie, am Boden ohne Tore.
 * Am Boden zählen nach dem Konzept Kraft, Ausdauer und Panzer: Kraft schiebt den Leib über Stein und Gras, Ausdauer
 * trägt über die Langstrecke, der Panzer schützt im Geröll des Bergpasses. Wendigkeit zählt weniger als in der Luft,
 * und schwere Leiber bremsen erst spät, weil sie nicht abheben müssen.
 */
export const RENNKLASSEN: Readonly<Record<Rennklasse, RennklasseDef>> = {
  flug: {
    name: 'Flugrennen', namenszusatz: '', idZusatz: '', flugfaehig: true, masseSchwelle: 40, lieblingsart: true, gastArt: null,
    gewichte: {
      sprint: { geschwindigkeit: 0.65, wendigkeit: 0.2, ausdauer: 0.15 },
      langstrecke: { ausdauer: 0.5, geschwindigkeit: 0.35, wendigkeit: 0.15 },
      bergpass: { wendigkeit: 0.5, geschwindigkeit: 0.3, ausdauer: 0.2 },
    },
  },
  boden: {
    name: 'Bodenrennen', namenszusatz: ' am Boden', idZusatz: '-boden', flugfaehig: false, masseSchwelle: 60, lieblingsart: false, gastArt: 'lindwurm',
    gewichte: {
      sprint: { geschwindigkeit: 0.45, staerke: 0.35, ausdauer: 0.2 },
      langstrecke: { ausdauer: 0.5, staerke: 0.25, geschwindigkeit: 0.25 },
      bergpass: { staerke: 0.35, panzerung: 0.3, ausdauer: 0.2, wendigkeit: 0.15 },
    },
  },
};
/**
 * Welcher Bauplan im Bodenrennen laufen darf, auch wenn er fliegt (ADR 0044): Vierbeiner und Lindwürmer ja; Wyvern
 * (Flügelarme) und Himmelsdrachen (schwebend) nicht. Wer nicht fliegt, läuft immer am Boden.
 */
export const BODENLAEUFER = {
  vierbeiner: true,
  wurm: true,
  wyvern: false,
  himmel: false,
} as const satisfies Readonly<Record<Bauplan, boolean>>;

/** Reihenfolge der Rennklassen am Festtag. */
export const RENNKLASSE_REIHENFOLGE: readonly Rennklasse[] = ['flug', 'boden'];

/**
 * Schau: Anteile am Basiswert (Summe 1), Präsentation als Zustand obendrauf. Der Altersfaktor wirkt wie im
 * Rennen auch auf die Schau (Glanz und Kondition lassen im Alter nach, ADR 0011).
 */
export const SCHAU = {
  standardtreue: 0.65,
  glanz: 0.15,
  symmetrie: 0.1,
  seltenheit: 0.05,
  gelassenheit: 0.05,
  praesentationBonus: 0.08,
} as const;

/** Tagesform: Erschöpfung drückt den Basiswert. */
export const TAGESFORM_JE_ERSCHOEPFUNG = 0.1;

/** Rennattribute, aus denen sich der Renn-Basiswert zusammensetzt. */
export type Rennwerte = Readonly<Record<Extract<Leistungsattribut, 'geschwindigkeit' | 'wendigkeit' | 'ausdauer' | 'masse' | 'staerke' | 'panzerung'>, number>>;

/**
 * Werte, aus denen sich der Basiswert des Zielschießens zusammensetzt: Leistungsattribute (Ausprägung) und die
 * Gelassenheit (Wesen, genetisches Potenzial; sie altert nicht).
 */
export type Zielwerte = Readonly<Record<Extract<Leistungsattribut, 'praezision' | 'odemReichweite' | 'odemKraft' | 'wendigkeit' | 'ausdauer'> | 'gelassenheit', number>>;

/**
 * Werte, aus denen die Kampfwerte entstehen (`kampfwerte`): die Attribute der Kommandos (`KOMMANDO`), Ausdauer
 * (Kraftvorrat), Konstitution (Erholung) und das Wesen (Mut, Aggression; Potenzial, sie altern nicht).
 */
export type Kampfattribute = Readonly<Record<Extract<Leistungsattribut, 'staerke' | 'masse' | 'panzerung' | 'wendigkeit' | 'geschwindigkeit' | 'odemKraft' | 'odemReichweite' | 'ausdauer' | 'konstitution'> | 'mut' | 'aggression', number>>;

/** Werte der NPCs je Art: alles, woraus Renn-, Ziel- und Kampfwerte entstehen. */
export type NpcArtwerte = Rennwerte & Zielwerte & Kampfattribute;

/**
 * Werte der NPCs: typische Ausprägung eines gut gehaltenen, ausgewachsenen Vertreters je Art ohne Erfahrung (etwas
 * Training), die Gelassenheit als Potenzial. Abgeleitet aus erzeugten Wildtieren; ein Test prüft, dass die Tabelle
 * zum Genetik-Katalog passt. Wyvern sind die schnellsten, Funkendrachen die genauesten, Glutdrachen speien am
 * kräftigsten. Die Schau-Stärke steht nicht hier: Sie folgt aus dem Idealstandard (`NPC_FELD[liga].schau`).
 */
export const NPC_ARTWERTE: Readonly<Record<SpielArt, NpcArtwerte>> = {
  glutdrache: {
    geschwindigkeit: 22, wendigkeit: 19, ausdauer: 36, masse: 50, staerke: 45, panzerung: 34,
    praezision: 33, odemReichweite: 39, odemKraft: 57, gelassenheit: 40, konstitution: 33, mut: 62, aggression: 74,
  },
  wyvern: {
    geschwindigkeit: 52, wendigkeit: 55, ausdauer: 46, masse: 23, staerke: 23, panzerung: 15,
    praezision: 34, odemReichweite: 33, odemKraft: 21, gelassenheit: 40, konstitution: 23, mut: 38, aggression: 38,
  },
  funkendrache: {
    geschwindigkeit: 36, wendigkeit: 49, ausdauer: 35, masse: 19, staerke: 22, panzerung: 22,
    praezision: 47, odemReichweite: 34, odemKraft: 22, gelassenheit: 60, konstitution: 34, mut: 38, aggression: 26,
  },
  lindwurm: {
    geschwindigkeit: 34, wendigkeit: 17, ausdauer: 30, masse: 51, staerke: 49, panzerung: 54,
    praezision: 22, odemReichweite: 21, odemKraft: 32, gelassenheit: 58, konstitution: 45, mut: 62, aggression: 38,
  },
  himmelsdrache: {
    geschwindigkeit: 37, wendigkeit: 33, ausdauer: 51, masse: 29, staerke: 18, panzerung: 22,
    praezision: 34, odemReichweite: 47, odemKraft: 35, gelassenheit: 59, konstitution: 34, mut: 40, aggression: 26,
  },
};

/**
 * Wie die Rivalen ihre Schautiere halten (für den Idealwert einer Art): Anteil am genetischen Glanz und
 * Präsentationsschliff.
 */
export const NPC_SCHAU_HALTUNG = { glanz: 0.9, praesentation: 0.5 } as const;

/** Niveau der NPCs einer Liga in einer Disziplin, normalverteilt (begrenzt durch `NPC_NIVEAU_GRENZEN`). */
export interface NpcStaerke {
  readonly mittel: number;
  readonly streuung: number;
}

/**
 * Feld einer Liga: je Disziplin das Niveau (`NpcStaerke`), dazu Erfahrung, Coach-Skill, Bindung und Arten.
 * - Schau: Anteil am Idealwert der Art (Schau-Basiswert des Idealdrachen, siehe `schauIdealwert`). So folgt die Stärke
 *   der Felder aus dem Standard: Dorf auf dem Niveau guter Wildtiere, Königlich fast am Ideal.
 * - Rennen und Zielschießen: Faktor auf die Werte der Art (`NPC_ARTWERTE`).
 */
export interface NpcFeldDef extends Readonly<Record<Disziplin, NpcStaerke>> {
  /** Erfahrung der NPC-Drachen in der Disziplin (gleichverteilt, 0–100). */
  readonly erfahrung: readonly [number, number];
  /** Coach-Skill, aus dem das p der NPCs kommt (gleichverteilt). */
  readonly skill: readonly [number, number];
  /** Anteile der Bindungsstufen – Bindungsboni gibt es auch bei NPCs, aber nur gelegentlich. */
  readonly bindung: Readonly<Partial<Record<Bindungsstufe, number>>>;
  /**
   * Arten je Rennklasse (Gewichte): Dorfrennen sind gemischt, höhere Ligen locken Rennspezialisten an, darunter
   * Himmelsdrachen (seltene Art der höheren Ligen, ADR 0029; im Dorf nur, wenn Zwinger Kaltfurt seine Lieblingsart
   * schickt). Im Bodenrennen schicken die Rivalen Glut- und Funkendrachen (ADR 0044); Lindwürmer kommen dort über
   * die Gastgestüte (`rennGaeste`), in ein Flugrennen schickt sie kein Rivale.
   */
  readonly rennArten: Readonly<Record<Rennklasse, Readonly<Record<SpielArt, number>>>>;
  /**
   * So viele Starter eines Rennens stellen Gastgestüte mit der Gastart der Rennklasse (`RENNKLASSEN[k].gastArt`), der
   * Rest kommt von den Rivalen (ADR 0044: Lindwurm-Gastgestüte mischen ab der Regionalliga im Bodenrennen mit).
   */
  readonly rennGaeste: Readonly<Record<Rennklasse, number>>;
  /**
   * Arten im Zielschießen (Gewichte), dazu die Lieblingsart der Rivalen (`RIVALE_SCHWERPUNKT`): Höhere Ligen locken
   * Glut- und Funkendrachen an. Lindwürmer schickt kein Rivale (seltene Art), ein eigener Lindwurm startet trotzdem;
   * Himmelsdrachen nur Zwinger Kaltfurt als Lieblingsart.
   */
  readonly zielArten: Readonly<Record<SpielArt, number>>;
  /**
   * Arten im Kampf (Gewichte), dazu die Lieblingsart der Rivalen: Glutdrachen kämpfen am liebsten. Lindwürmer schickt kein
   * Rivale (seltene Art); ein eigener Lindwurm kämpft trotzdem mit.
   */
  readonly kampfArten: Readonly<Record<SpielArt, number>>;
}

/**
 * Stärke der NPC-Felder je Liga (ADR 0011, balancing.md, ADR 0037). Schau: alle Arten und Mischlinge treten in einer
 * Veranstaltung je Liga an. Startwerte:
 * - Dorf: etwa auf dem Niveau guter Wildtiere – die Gründer sind dort von Anfang an Podestkandidaten.
 * - Regional: ein bis zwei Generationen gezielter Zucht voraus; trainierte Gründer kommen nicht sofort aufs Podest.
 * - Königlich: eine fast durchgezüchtete Linie, gut 25 % über der Dorfliga.
 * Das Zielschießen liegt über dem Rennen: Die Gründer (Funkendrachen) zielen genau, und mit einer dritten Disziplin
 * findet ein Gestüt leichter eine Veranstaltung, die ihm liegt (Langzeit-Probe, balancing.md).
 */
export const NPC_FELD: Readonly<Record<Liga, NpcFeldDef>> = {
  dorf: {
    schau: { mittel: 0.57, streuung: 0.11 },
    rennen: { mittel: 0.8, streuung: 0.05 },
    zielschiessen: { mittel: 0.95, streuung: 0.05 },
    kampf: { mittel: 0.95, streuung: 0.05 },
    erfahrung: [0, 40],
    skill: [0, 4],
    bindung: { vertraut: 0.75, verbunden: 0.2, seelenband: 0.05 },
    rennArten: { flug: { glutdrache: 1, wyvern: 1, funkendrache: 1, lindwurm: 0, himmelsdrache: 0 }, boden: { glutdrache: 1, wyvern: 0, funkendrache: 1, lindwurm: 0, himmelsdrache: 0 } },
    rennGaeste: { flug: 0, boden: 0 },
    zielArten: { glutdrache: 1, wyvern: 1, funkendrache: 1, lindwurm: 0, himmelsdrache: 0 },
    kampfArten: { glutdrache: 1, wyvern: 1, funkendrache: 1, lindwurm: 0, himmelsdrache: 0 },
  },
  regional: {
    schau: { mittel: 0.75, streuung: 0.03 },
    rennen: { mittel: 1.13, streuung: 0.03 },
    zielschiessen: { mittel: 1.15, streuung: 0.03 },
    kampf: { mittel: 1.15, streuung: 0.03 },
    erfahrung: [30, 80],
    skill: [2, 7],
    bindung: { vertraut: 0.45, verbunden: 0.4, seelenband: 0.15 },
    rennArten: { flug: { glutdrache: 0.5, wyvern: 3, funkendrache: 1, lindwurm: 0, himmelsdrache: 1 }, boden: { glutdrache: 1.5, wyvern: 0, funkendrache: 1, lindwurm: 0, himmelsdrache: 0 } },
    rennGaeste: { flug: 0, boden: 3 },
    zielArten: { glutdrache: 2, wyvern: 0.5, funkendrache: 2, lindwurm: 0, himmelsdrache: 0 },
    kampfArten: { glutdrache: 3, wyvern: 1, funkendrache: 0.5, lindwurm: 0, himmelsdrache: 0 },
  },
  koeniglich: {
    schau: { mittel: 0.86, streuung: 0.025 },
    rennen: { mittel: 1.26, streuung: 0.03 },
    zielschiessen: { mittel: 1.28, streuung: 0.03 },
    kampf: { mittel: 1.28, streuung: 0.03 },
    erfahrung: [50, 100],
    skill: [4, 9],
    bindung: { vertraut: 0.3, verbunden: 0.45, seelenband: 0.25 },
    rennArten: { flug: { glutdrache: 0.3, wyvern: 4, funkendrache: 1, lindwurm: 0, himmelsdrache: 1.5 }, boden: { glutdrache: 2, wyvern: 0, funkendrache: 1, lindwurm: 0, himmelsdrache: 0 } },
    rennGaeste: { flug: 0, boden: 4 },
    zielArten: { glutdrache: 3, wyvern: 0.3, funkendrache: 3, lindwurm: 0, himmelsdrache: 0 },
    kampfArten: { glutdrache: 4, wyvern: 1, funkendrache: 0.3, lindwurm: 0, himmelsdrache: 0 },
  },
};
/** Grenzen des Niveaus eines NPC (Anteil am Idealwert bzw. Faktor auf die Werte der Art) je Disziplin. */
export const NPC_NIVEAU_GRENZEN = {
  schau: [0.5, 1.05],
  rennen: [0.7, 1.3],
  zielschiessen: [0.7, 1.3],
  kampf: [0.7, 1.3],
} as const satisfies Readonly<Record<Disziplin, readonly [number, number]>>;

/**
 * Verborgene Tagesform der Gegner (ADR 0014): je Gegner und Veranstaltung fest, normalverteilt, begrenzt auf
 * ± `max`. Sie wirkt erst in der Wertung und nur innerhalb des Korridors – die Einschätzung rechnet ohne sie.
 */
export const NPC_TAGESFORM = { streuung: 0.015, max: 0.03 } as const;

/**
 * Startaussicht vor der Nennung: Platz bei schwachem, durchschnittlichem und geübtem Spiel
 * (Kalibrierung der Minispiele, wettbewerbe.md).
 */
export const AUSSICHT_STUFEN: readonly { readonly p: number; readonly name: string }[] = [
  { p: 0.3, name: 'schwach' },
  { p: 0.5, name: 'durchschnittlich' },
  { p: 0.8, name: 'geübt' },
];

/** Absagen rund ums Antreten im Minispiel. */
export const ANTRETEN_TEXTE = {
  schonAngetreten: 'Zu diesem Start bist du schon angetreten.',
  nichtAngetreten: 'Zu diesem Start bist du noch nicht angetreten.',
} as const;

/** Führungsgüte eines aufgegebenen Laufs: wie schwaches Spiel in der Startaussicht (`AUSSICHT_STUFEN`). */
export const AUFGEGEBEN_P = AUSSICHT_STUFEN[0]!.p;

/** Eine Liga; je Disziplin der Name ihrer Veranstaltung („Dorfschau“, „Königliches Rennen“). */
export interface LigaDef extends Readonly<Record<Disziplin, string>> {
  readonly name: string;
  /** Bezeichnung im Satz, z. B. „Dorfliga“, „Königliche Liga“. */
  readonly bezeichnung: string;
  /** Name des K.-o.-Kampfturniers zur Kampfmeisterschaft (vorläufig, abzunehmen). */
  readonly kampfturnier: string;
  /** Name des Rennpokals im Feldrennen zur Rennmeisterschaft (C8, ADR 0042, vorläufig). */
  readonly rennpokal: string;
  /** Name der Ehrenrosette zur Schaumeisterschaft (C10, ADR 0043). */
  readonly ehrenrosette: string;
  /** Name des Schützenpokals zur Zielschieß-Meisterschaft (C10, ADR 0043). */
  readonly schuetzenpokal: string;
  /** Titel des Meisters, z. B. „Dorfmeister“ (dazu die Disziplin). */
  readonly meister: string;
  readonly rufMindestens: number;
  /**
   * Ruf-Deckel der Liga: Platzierungen und Jahres-Ehrungen dieser Liga bringen nur Ruf, solange der Ruf darunter liegt,
   * und heben ihn höchstens bis dahin. Bekannter wird ein Gestüt dann erst in der nächsten Liga.
   */
  readonly rufBis: number;
  readonly startgebuehr: number;
  /** Preisgeld für Platz 1, 2, 3 (Meisterschaft mal `MEISTERSCHAFT.preisgeldFaktor`). */
  readonly preisgeld: readonly number[];
  /** Ruf für Platz 1, 2, 3 (nur unter `rufBis`; je Festtag zählt nur der beste eigene Platz). */
  readonly ruf: readonly number[];
  /** Fehlt das Geld für die Startgebühr, wird sie angeschrieben und vom Preisgeld einbehalten. */
  readonly nenngeldStunden: boolean;
}

/** Reihenfolge der Ligen (Leiter). */
export const LIGA_REIHENFOLGE: readonly Liga[] = ['dorf', 'regional', 'koeniglich'];

/**
 * Drei Ligen als Leiter (ADR 0011), alle ganzjährig an jedem Festtag. `nenngeldStunden`: In der Dorfliga kommt
 * ein Gestüt mit leerer Truhe so über Wettbewerbe wieder zu Geld (wirtschaft-und-progression.md).
 * Ruf-Deckel (`rufBis`): Die Dorfliga macht ein Gestüt bis Ruf 25 bekannt (Zugang zur Regionalliga), die Regionalliga
 * bis 60 (Zugang zur Königlichen Liga), die Königliche Liga bis 100 – so läuft der Ruf der Leiter nicht davon.
 */
export const LIGEN: Readonly<Record<Liga, LigaDef>> = {
  dorf: {
    name: 'Dorf', bezeichnung: 'Dorfliga', schau: 'Dorfschau', rennen: 'Dorfrennen', zielschiessen: 'Dorfschießen', kampf: 'Dorfkampf',
    kampfturnier: 'Dorfturnier im Kampf', rennpokal: 'Dorf-Rennpokal', ehrenrosette: 'Dorf-Ehrenrosette', schuetzenpokal: 'Dorf-Schützenpokal', meister: 'Dorfmeister',
    rufMindestens: 0, rufBis: 25, startgebuehr: 15, preisgeld: [190, 110, 70], ruf: [1, 1, 0], nenngeldStunden: true,
  },
  regional: {
    name: 'Regional', bezeichnung: 'Regionalliga', schau: 'Regionalschau', rennen: 'Regionalrennen', zielschiessen: 'Regionalschießen',
    kampf: 'Regionalkampf', kampfturnier: 'Regionalturnier im Kampf', rennpokal: 'Regional-Rennpokal', ehrenrosette: 'Regional-Ehrenrosette', schuetzenpokal: 'Regional-Schützenpokal', meister: 'Regionalmeister',
    rufMindestens: 25, rufBis: 60, startgebuehr: 40, preisgeld: [320, 190, 110], ruf: [1, 0, 0], nenngeldStunden: false,
  },
  koeniglich: {
    name: 'Königlich', bezeichnung: 'Königliche Liga', schau: 'Königliche Schau', rennen: 'Königliches Rennen',
    zielschiessen: 'Königliches Schießen', kampf: 'Königlicher Kampf', kampfturnier: 'Königliches Kampfturnier', rennpokal: 'Königlicher Rennpokal', ehrenrosette: 'Königliche Ehrenrosette', schuetzenpokal: 'Königlicher Schützenpokal', meister: 'Königlicher Meister',
    rufMindestens: 60, rufBis: 100, startgebuehr: 70, preisgeld: [480, 290, 170], ruf: [1, 0, 0], nenngeldStunden: false,
  },
};

/**
 * Ehrengast der Königlichen Liga (ADR 0047): Bedingungen neben dem Seelenband (verschiedene Stücke im Hort, Starts in
 * allen Disziplinen, dazu ab `erfolgAb` so viele Siege oder eine gewonnene Meisterschaft) und `ruf` für jeden Platz in
 * der oberen Hälfte.
 */
export const EHRENGAST = {
  liga: 'koeniglich',
  hortstuecke: 3,
  starts: 50,
  erfolgAb: 'regional',
  siege: 3,
  ruf: 1,
  lebensbuch: 'Vom Königshaus als Ehrengast eingeladen.',
  brief: {
    absender: 'Hofmarschallamt',
    betreff: 'Einladung an den Hof für {name}',
    text: 'man spricht bei Hofe von {name|Ihrem Drachen}. Nicht von Preisen, sondern davon, wie vertraut Sie beide miteinander sind '
      + 'und was Sie gemeinsam erlebt haben.\n\nSeine Majestät wünscht, {name|Ihren Drachen} mit eigenen Augen zu sehen. '
      + 'Wir laden Sie beide herzlich als Ehrengäste zu den Königlichen Wettbewerben ein.\n\nMit vorzüglicher Hochachtung\nDas Hofmarschallamt',
    folgen: [
      '{name} darf in der Königlichen Liga starten: Schau, Rennen und Zielschießen',
      'Dort bringt dir mit {name} schon ein Platz in der oberen Hälfte Ruf',
    ],
  },
} as const satisfies {
  readonly liga: Liga; readonly hortstuecke: number; readonly starts: number; readonly erfolgAb: Liga; readonly siege: number; readonly ruf: number; readonly lebensbuch: string;
  readonly brief: { readonly absender: string; readonly betreff: string; readonly text: string; readonly folgen: readonly string[] };
};

export interface FesttagDef {
  /** Woche im Jahr (1–24). */
  readonly wocheImJahr: number;
  readonly name: string;
  /**
   * Disziplin, deren Meisterschaft an diesem Festtag läuft (ADR 0041): je Disziplin genau ein Festtag im Jahr, jeweils
   * der zweite Festtag einer Jahreszeit. Die übrigen Disziplinen laufen dort als gewöhnlicher Festtag.
   */
  readonly meisterschaft?: Disziplin;
  /**
   * Kampf an diesem Festtag (ADR 0033, ADR 0034, ADR 0041): `spieltag` – ein Spieltag der Kampfliga je Liga
   * (`KAMPFLIGA.gestuete` − 1); `turnier` – das 8er-K.-o.-Kampfturnier, genau am Festtag der Kampfmeisterschaft;
   * `frei` – kein Kampf.
   */
  readonly kampf: 'spieltag' | 'turnier' | 'frei';
  /** Anfang der Einladung (Erzählung, Ton Alltag): wie das Fest aussieht, eine Einladung. Den Rest setzt `EINLADUNG`. */
  readonly einladung: string;
}

/**
 * Saisonkalender (ADR 0013, ADR 0037, ADR 0041): acht Festtage je Jahr, an jedem Festtag je Liga eine Schau (alle Arten
 * und Mischlinge), Flug- und Bodenrennen auf dem Streckenprofil des Festtags, ein Zielschießen auf der Zielbahn des
 * Festtags sowie der Kampf (7 Spieltage der Kampfliga + K.-o.-Kampfturnier zur Kampfmeisterschaft). Je Jahreszeit hat
 * der zweite Festtag die Meisterschaft einer Disziplin (Auftraggeber 2026-12-03): Schau im Frühling, Rennen im Sommer,
 * Zielschießen im Herbst, Kampf im Winter.
 */
export const FESTTAGE: readonly FesttagDef[] = [
  { wocheImJahr: 2, name: 'Frühlingsfest', kampf: 'spieltag',
    einladung: 'Der Winter ist vorbei, und auf der Festwiese blühen die ersten Krokusse. Zum Frühlingsfest laden wir dich und deine Drachen herzlich ein.' },
  { wocheImJahr: 5, name: 'Blütenfest', meisterschaft: 'schau', kampf: 'spieltag',
    einladung: 'Die Obstbäume stehen in voller Blüte, und das Dorf schmückt sich mit Girlanden. Komm zum Blütenfest und bring deine Drachen mit: Es geht um die Schaumeisterschaft.' },
  { wocheImJahr: 8, name: 'Mittsommerfest', kampf: 'spieltag',
    einladung: 'In der kürzesten Nacht des Jahres brennen die Feuer bis zum Morgen. Wir laden dich herzlich zum Mittsommerfest ein.' },
  { wocheImJahr: 11, name: 'Rosenfest', meisterschaft: 'rennen', kampf: 'spieltag',
    einladung: 'Die Heckenrosen blühen, und über den Wiesen flirrt die Sommerluft. Wir laden dich herzlich zum Rosenfest ein: Es geht um die Rennmeisterschaft.' },
  { wocheImJahr: 14, name: 'Erntefest', kampf: 'spieltag',
    einladung: 'Die Scheunen sind voll, und auf dem Festplatz duftet es nach frischem Brot. Sei unser Gast beim Erntefest.' },
  { wocheImJahr: 17, name: 'Herbstmarkt', meisterschaft: 'zielschiessen', kampf: 'spieltag',
    einladung: 'Händler aus dem ganzen Tal bauen ihre Stände auf. Zwischen den Buden ist Platz für die Drachen. Wir laden dich zum Herbstmarkt ein: Es geht um die Schießmeisterschaft.' },
  { wocheImJahr: 20, name: 'Lichterfest', kampf: 'spieltag',
    einladung: 'Wenn die Tage kurz werden, hängen wir Laternen in alle Bäume. Komm zum Lichterfest! Es wird ein heller Abend.' },
  { wocheImJahr: 23, name: 'Wintersonnwende', meisterschaft: 'kampf', kampf: 'turnier',
    einladung: 'Zur Wintersonnwende feiern wir die Rückkehr des Lichts, mit heißem Würzpunsch und warmen Ställen für die Drachen. Komm vorbei: Es geht um die Kampfmeisterschaft.' },
];

/** Meisterschaft (je Disziplin ein Festtag im Jahr, ADR 0041): höheres Preisgeld, der Sieger trägt den Meistertitel seiner Liga und Disziplin. */
export const MEISTERSCHAFT = {
  preisgeldFaktor: 1.5,
} as const;

/**
 * Das frühere Regal im Kontor (Spieltest 2026-11-13, abgelöst vom Pokalschrank des Trophäenzimmers) hatte
 * `regalPlaetze` Plätze; so viele fasst der Pokalschrank schon auf der ersten Stufe.
 */
export const TROPHAEEN = { regalPlaetze: 8 } as const;

/**
 * Nennungen (ADR 0013, 0014): höchstens drei Starts je Festtag (über alle Ligen und Disziplinen), je Drache
 * ein Start. Einen davon führt der Züchter selbst (Minispiel oder Assistenzmodus), die übrigen das Personal.
 * Ausnahme Kampfliga (ADR 0033, vorläufig): Der Ligakampf ist ein fester Termin des Gestüts, belegt keine der drei
 * Nennungen und darf zusätzlich selbst geführt werden.
 */
export const NENNUNGSLIMIT = 3;
/** Selbst geführte Starts je Festtag: einer im Feld, einer im Kampf (Ligakampf oder Turnier; ADR 0014, 0033, Auftraggeber 2026-11-24). */
export const SELBST_GEFUEHRT_JE_FESTTAG = { feld: 1, kampf: 1 } as const satisfies Readonly<Record<WettbewerbsmodusDef['selbstGruppe'], number>>;

/**
 * Archiv der Ergebnisse (Speicherplatz, Spielstand-Version 5): Ist ein Ergebnis mindestens `nachWochen` alt, behält
 * seine Rangliste nur die ersten `podest` Plätze und die eigenen Drachen, jeweils mit ihrem Platz. Alles andere
 * (Platz, Teilnehmerzahl, Pokale, Titel, Begegnungen, Jahreswertung) hängt nicht an der vollständigen Rangliste.
 */
export const ERGEBNIS_ARCHIV = { nachWochen: 24, podest: 3 } as const;

/**
 * Jahreswertung der Gestüte (ADR 0013): je Liga und Disziplin Punkte für Platz 1–4 bei jeder Veranstaltung; bei
 * Flug- und Bodenrennen zählt je Gestüt nur sein bester Platz in einer der beiden Klassen. In Woche `ehrungWoche` ehrt
 * der Verband die drei besten Gestüte jeder Wertung; das eigene Gestüt bekommt dann Brief, Preisgeld und Ruf (Ruf
 * nur unter dem Deckel der Liga, `LigaDef.rufBis`).
 */
export const JAHRESWERTUNG = {
  punkte: [5, 3, 2, 1],
  ehrungWoche: 24,
  ehrung: {
    dorf: { preisgeld: [200, 120, 60], ruf: [1, 0, 0] },
    regional: { preisgeld: [400, 240, 120], ruf: [1, 0, 0] },
    koeniglich: { preisgeld: [600, 360, 180], ruf: [1, 0, 0] },
  } as Readonly<Record<Liga, { readonly preisgeld: readonly number[]; readonly ruf: readonly number[] }>>,
} as const;

/** Ausgang eines Ligakampfs (ADR 0033): nach Bändern am Ende des letzten Gangs. */
export type Ligaausgang = 'sieg' | 'unentschieden' | 'niederlage';
export const LIGAAUSGAENGE = ['sieg', 'unentschieden', 'niederlage'] as const satisfies readonly Ligaausgang[];
/** Name je Ausgang für die Anzeige. */
export const LIGAAUSGANG_NAMEN = {
  sieg: 'Sieg', unentschieden: 'Unentschieden', niederlage: 'Niederlage',
} as const satisfies Readonly<Record<Ligaausgang, string>>;

/**
 * Kampfliga (ADR 0033; Zahlen vorläufig, abzunehmen): je Liga und Jahr eine Tabelle von `gestuete` Gestüten – sieben
 * Rivalen und das eigene (ersatzweise ein Gastkämpfer). Einfache Runde über die Spieltage (`FesttagDef.kampf`).
 * - `punkte`: Tabellenpunkte je Ausgang (2 / 1 / 0); gleich viele Bänder nach dem letzten Gang sind ein Unentschieden.
 * - `praemie`: Anteil der Siegprämie (`siegpraemie` je Liga) je Ausgang; Preisgelder laufen wie alle nicht über die Stellwerte.
 * - `erfahrung`: Zuschlag auf `ERFAHRUNG.jeStart` je Ausgang.
 * Am Jahresende ehrt der Verband die besten drei der Tabelle wie jede Jahreswertung (`JAHRESWERTUNG.ehrung`); der Erste
 * bekommt den Ligapokal statt des Ehrentellers.
 */
export const KAMPFLIGA = {
  gestuete: 8,
  punkte: { sieg: 2, unentschieden: 1, niederlage: 0 },
  praemie: { sieg: 1, unentschieden: 0.5, niederlage: 0 },
  erfahrung: { sieg: 2, unentschieden: 1, niederlage: 0 },
  siegpraemie: { dorf: 60, regional: 140, koeniglich: 240 },
} as const satisfies {
  readonly gestuete: number;
  readonly punkte: Readonly<Record<Ligaausgang, number>>;
  readonly praemie: Readonly<Record<Ligaausgang, number>>;
  readonly erfahrung: Readonly<Record<Ligaausgang, number>>;
  readonly siegpraemie: Readonly<Record<Liga, number>>;
};

/** Runden des Kampfturniers zur Kampfmeisterschaft (8 Starter im K.-o.-System, ADR 0034). */
export const TURNIERRUNDEN = ['viertelfinale', 'halbfinale', 'finale'] as const;
export type Turnierrunde = (typeof TURNIERRUNDEN)[number];

export const TURNIERRUNDE = {
  viertelfinale: { name: 'Viertelfinale', kurz: 'VF', nr: 0 },
  halbfinale: { name: 'Halbfinale', kurz: 'HF', nr: 1 },
  finale: { name: 'Finale', kurz: 'Finale', nr: 2 },
} as const satisfies Readonly<Record<Turnierrunde, { readonly name: string; readonly kurz: string; readonly nr: number }>>;

/** Setzbaum für 8 Teilnehmer (Index 0 = Setzplatz 1): obere Hälfte 1–8 / 4–5, untere Hälfte 2–7 / 3–6. */
export const TURNIER_PAARUNGEN: readonly (readonly [number, number])[] = [
  [0, 7],
  [3, 4],
  [1, 6],
  [2, 5],
] as const;

export interface RivaleDef {
  readonly name: string;
  /** Lieblingsart: In Schau, Rennen, Zielschießen und Kampf schickt das Gestüt sie mit `RIVALE_SCHWERPUNKT`. */
  readonly schwerpunkt: SpielArt;
  /** Zuschlag auf die Stärke seiner Tiere (0,02 = +2 %): Manche Gestüte sind beständig stärker. */
  readonly staerke: number;
}

/**
 * Kennungen der acht Rivalen-Gestüte (Rivalen mit Gesichtern, ADR 0027): Je Kennung steht in `ZUECHTER`
 * (`daten/rivalen.ts`), ob das Gestüt einen Züchter mit Gesicht hat. Die Reihenfolge ist die von `RIVALEN`.
 * Gespeichert wird ein Rivale nur mit seiner Kennung (Briefe, Ranglisten, Begegnungen, Turniere, Ligakämpfe:
 * `GestuetVerweis`); seinen Namen holt die Anzeige aus `RIVALEN`. So übersteht er eine Umbenennung ohne Migration.
 */
export const RIVALEN_IDS = ['ammerland', 'nebelmoor', 'kaltfurt', 'rabenstein', 'silberquell', 'dornenhag', 'wolkenweid', 'glutgrund'] as const;
export type RivaleId = (typeof RIVALEN_IDS)[number];

/** Ein Rivalen-Gestüt mit Kennung (die Gastgestüte haben keine). */
export interface RivalenGestuetDef extends RivaleDef {
  readonly id: RivaleId;
}

/**
 * Die acht Rivalen-Gestüte: Je Veranstaltung schicken sieben von ihnen einen Drachen. Die Reihenfolge gehört zu den
 * Gegnerfeldern (sie wird gemischt) und bleibt deshalb, wie sie ist.
 */
export const RIVALEN: readonly RivalenGestuetDef[] = [
  { id: 'ammerland', name: 'Haus Ammerland', schwerpunkt: 'funkendrache', staerke: 0.02 },
  { id: 'nebelmoor', name: 'Gestüt Nebelmoor', schwerpunkt: 'wyvern', staerke: 0 },
  { id: 'kaltfurt', name: 'Zwinger Kaltfurt', schwerpunkt: 'himmelsdrache', staerke: 0.01 },
  { id: 'rabenstein', name: 'Hof Rabenstein', schwerpunkt: 'glutdrache', staerke: -0.01 },
  { id: 'silberquell', name: 'Gestüt Silberquell', schwerpunkt: 'funkendrache', staerke: 0.01 },
  { id: 'dornenhag', name: 'Zucht Dornenhag', schwerpunkt: 'glutdrache', staerke: 0 },
  { id: 'wolkenweid', name: 'Hof Wolkenweid', schwerpunkt: 'wyvern', staerke: -0.02 },
  { id: 'glutgrund', name: 'Gestüt Glutgrund', schwerpunkt: 'glutdrache', staerke: 0.02 },
];

/**
 * Gastgestüte (ADR 0017, ADR 0037): Kaum ein Gestüt des Landes züchtet seltene Arten. Das Bodenrennen bestreiten
 * deshalb Lindwurm-Gastgestüte aus dem Felsengrund statt der Rivalen (sie zählen nicht in der Jahreswertung);
 * aus den Gastgestüten stammen auch die Deckrüden seltener Arten (Felsengrund für Lindwürmer, Wolkenterrasse für
 * Himmelsdrachen). Für das Bodenrennen stehen mindestens `TEILNEHMER - 1` Lindwurm-Gestüte bereit.
 */
export const GAST_GESTUETE: readonly RivaleDef[] = [
  { name: 'Hof Felsengrund', schwerpunkt: 'lindwurm', staerke: 0.02 },
  { name: 'Steinhof Grauwacke', schwerpunkt: 'lindwurm', staerke: 0 },
  { name: 'Zucht am Kalkbruch', schwerpunkt: 'lindwurm', staerke: 0.01 },
  { name: 'Gestüt Schieferhang', schwerpunkt: 'lindwurm', staerke: -0.01 },
  { name: 'Hof Basaltquell', schwerpunkt: 'lindwurm', staerke: 0.01 },
  { name: 'Haus Granitfels', schwerpunkt: 'lindwurm', staerke: 0 },
  { name: 'Gestüt Lehmkuhle', schwerpunkt: 'lindwurm', staerke: -0.02 },
  { name: 'Hof Tiefengrund', schwerpunkt: 'lindwurm', staerke: 0.02 },
  { name: 'Gestüt Wolkenterrasse', schwerpunkt: 'himmelsdrache', staerke: 0.02 },
  { name: 'Hof Himmelsstiege', schwerpunkt: 'himmelsdrache', staerke: 0 },
];
/** Anteil der Starts, in denen ein Rivale seine Lieblingsart schickt (Schau, Rennen). */
export const RIVALE_SCHWERPUNKT = 0.5;
