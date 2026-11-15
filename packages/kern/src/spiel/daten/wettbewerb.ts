/**
 * Wettbewerbe: Schau und Rennen mit Leistungskorridor (wettbewerbe.md, ADR 0002), drei Ligen (ADR 0011),
 * Festtage und Jahreswertung (ADR 0013), ein selbst geführter Start je Festtag (ADR 0014).
 */
import { SPIEL_ARTEN, type SpielArt } from './arten.ts';
import type { Bindungsstufe, Disziplin, EigenheitId, Leistungsattribut, Liga, Rennklasse, Streckenprofil } from '../typen.ts';

/** Grammatisches Geschlecht des Disziplinnamens: „die Schau“, „das Rennen“. */
export type Genus = 'f' | 'n';

/** Artikel je Genus: „gewinnt die Dorfschau“, „Platz 2 im Dorfrennen“. */
export const ARTIKEL = {
  f: { nominativ: 'die', imDativ: 'in der' },
  n: { nominativ: 'das', imDativ: 'im' },
} as const satisfies Readonly<Record<Genus, { readonly nominativ: string; readonly imDativ: string }>>;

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
  /** Wirkt die Schauvorbereitung (`SCHAUVORBEREITUNG`) auf den Basiswert? */
  readonly schauvorbereitung: boolean;
}

/**
 * Die Disziplinen (wettbewerbe.md): alles, was je Disziplin verschieden ist und keine eigene Tabelle hat. Eigene
 * vollständige Tabellen je Disziplin sind `DISZIPLIN_NAMEN`, `KORRIDOR`, `NPC_NIVEAU_GRENZEN`, die Namen der Veranstaltungen in `LIGEN`,
 * die Stärke der NPC-Felder in `NPC_FELD` und das Training (`TRAINING` in `daten/aufzucht.ts`); wie der Basiswert
 * entsteht, entscheidet `basiswert` je Disziplin.
 */
export const DISZIPLIN = {
  schau: { genus: 'f', coach: 'Schau-Handler', eigenheit: { id: 'angeber', o: 0.02 }, schauvorbereitung: true },
  rennen: { genus: 'n', coach: 'Flugjockey', eigenheit: { id: 'draufgaenger', o: 0.02 }, schauvorbereitung: false },
} as const satisfies Readonly<Record<Disziplin, DisziplinDef>>;

/**
 * Anzeigenamen der Disziplinen: in Zuwendungstexten („Training Rennen“, „Erfahrung Schau“) und Titeln („Champion
 * Schau“, „Dorfmeister Rennen“, „Gestüt des Jahres – Dorfliga Schau“).
 */
export const DISZIPLIN_NAMEN = { schau: 'Schau', rennen: 'Rennen' } as const satisfies Readonly<Record<Disziplin, string>>;

/**
 * Leistungskorridor [B · (1 − u), B · (1 + o)]; Bindungsstufe und Eigenheiten verschieben o
 * (siehe BINDUNGSSTUFEN und EIGENHEIT_WIRKUNG in daten/drachenleben.ts).
 */
export const KORRIDOR = {
  schau: { u: 0.08, o: 0.08 },
  rennen: { u: 0.15, o: 0.15 },
} as const satisfies Readonly<Record<Disziplin, { readonly u: number; readonly o: number }>>;
/** Kleines Rauschen auf das Ergebnis (Streuung relativ zu B). */
export const ERGEBNIS_RAUSCHEN = 0.005;
export const TEILNEHMER = 8;
/** Feste p bei aktiviertem Assistenzmodus. */
export const ASSISTENZ_P = 0.5;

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
   * Ergebnissen, Starts und Begegnungen gespeichert: nicht ändern; das Flugrennen hat keinen Zusatz wegen alter Stände.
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
}

/**
 * Rennklassen nach Bauplan (ADR 0017): An jedem Festtag gibt es je Liga ein Flugrennen für Drachen, die fliegen, und
 * ein Bodenrennen für die übrigen (Lindwurm, Kriechwyvern) – nach dem Muster der Artklassen der Schau. Beide laufen
 * dieselbe Strecke.
 * Am Boden zählen nach dem Konzept Kraft, Ausdauer und Panzer: Kraft schiebt den Leib über Stein und Gras, Ausdauer
 * trägt über die Langstrecke, der Panzer schützt im Geröll des Bergpasses. Wendigkeit zählt weniger als in der Luft,
 * und schwere Leiber bremsen erst spät, weil sie nicht abheben müssen.
 */
export const RENNKLASSEN: Readonly<Record<Rennklasse, RennklasseDef>> = {
  flug: {
    name: 'Flugrennen', namenszusatz: '', idZusatz: '', flugfaehig: true, masseSchwelle: 40, lieblingsart: true,
    gewichte: {
      sprint: { geschwindigkeit: 0.65, wendigkeit: 0.2, ausdauer: 0.15 },
      langstrecke: { ausdauer: 0.5, geschwindigkeit: 0.35, wendigkeit: 0.15 },
      bergpass: { wendigkeit: 0.5, geschwindigkeit: 0.3, ausdauer: 0.2 },
    },
  },
  boden: {
    name: 'Bodenrennen', namenszusatz: ' am Boden', idZusatz: '-boden', flugfaehig: false, masseSchwelle: 60, lieblingsart: false,
    gewichte: {
      sprint: { geschwindigkeit: 0.45, staerke: 0.35, ausdauer: 0.2 },
      langstrecke: { ausdauer: 0.5, staerke: 0.25, geschwindigkeit: 0.25 },
      bergpass: { staerke: 0.35, panzerung: 0.3, ausdauer: 0.2, wendigkeit: 0.15 },
    },
  },
};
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

export interface NpcArtwerte {
  /** Ausprägung der Rennattribute; daraus folgt der Renn-Basiswert je Streckenprofil. */
  readonly rennen: Rennwerte;
}

/**
 * Rennwerte der NPCs: typische Ausprägung eines gut gehaltenen, ausgewachsenen Vertreters je Art ohne Erfahrung
 * (etwas Training). Abgeleitet aus erzeugten Wildtieren; ein Test prüft, dass die Tabelle zum Genetik-Katalog
 * passt. Wyvern sind die schnellsten. Die Schau-Stärke steht nicht hier: Sie folgt aus dem Idealstandard
 * (`NPC_FELD[liga].schau`).
 */
export const NPC_ARTWERTE: Readonly<Record<SpielArt, NpcArtwerte>> = {
  glutdrache: { rennen: { geschwindigkeit: 22, wendigkeit: 19, ausdauer: 36, masse: 50, staerke: 45, panzerung: 34 } },
  wyvern: { rennen: { geschwindigkeit: 52, wendigkeit: 55, ausdauer: 46, masse: 23, staerke: 23, panzerung: 15 } },
  funkendrache: { rennen: { geschwindigkeit: 36, wendigkeit: 49, ausdauer: 35, masse: 19, staerke: 22, panzerung: 22 } },
  lindwurm: { rennen: { geschwindigkeit: 34, wendigkeit: 17, ausdauer: 30, masse: 51, staerke: 49, panzerung: 54 } },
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
 * - Rennen: Faktor auf die Rennwerte der Art (`NPC_ARTWERTE`).
 */
export interface NpcFeldDef extends Readonly<Record<Disziplin, NpcStaerke>> {
  /** Erfahrung der NPC-Drachen in der Disziplin (gleichverteilt, 0–100). */
  readonly erfahrung: readonly [number, number];
  /** Coach-Skill, aus dem das p der NPCs kommt (gleichverteilt). */
  readonly skill: readonly [number, number];
  /** Anteile der Bindungsstufen – Bindungsboni gibt es auch bei NPCs, aber nur gelegentlich. */
  readonly bindung: Readonly<Partial<Record<Bindungsstufe, number>>>;
  /**
   * Arten je Rennklasse (Gewichte): Dorfrennen sind gemischt, höhere Ligen locken Rennspezialisten an. Im Bodenrennen
   * laufen Lindwürmer; in ein Flugrennen schickt sie kein Rivale.
   */
  readonly rennArten: Readonly<Record<Rennklasse, Readonly<Record<SpielArt, number>>>>;
}

/**
 * Stärke der NPC-Felder je Liga (ADR 0011, balancing.md). Schau: In einer Artklasse treten nur Vertreter dieser
 * Art an, in der offenen Klasse Schau-Spezialisten aller Arten (Aufschlag `NPC_OFFENE_KLASSE`). Startwerte:
 * - Dorf: etwa auf dem Niveau guter Wildtiere – die Gründer sind dort von Anfang an Podestkandidaten.
 * - Regional: ein bis zwei Generationen gezielter Zucht voraus; trainierte Gründer kommen nicht sofort aufs Podest.
 * - Königlich: eine fast durchgezüchtete Linie, gut 25 % über der Dorfliga.
 */
export const NPC_FELD: Readonly<Record<Liga, NpcFeldDef>> = {
  dorf: {
    schau: { mittel: 0.57, streuung: 0.11 },
    rennen: { mittel: 0.8, streuung: 0.05 },
    erfahrung: [0, 40],
    skill: [0, 4],
    bindung: { vertraut: 0.75, verbunden: 0.2, seelenband: 0.05 },
    rennArten: { flug: { glutdrache: 1, wyvern: 1, funkendrache: 1, lindwurm: 0 }, boden: { glutdrache: 0, wyvern: 0, funkendrache: 0, lindwurm: 1 } },
  },
  regional: {
    schau: { mittel: 0.75, streuung: 0.03 },
    rennen: { mittel: 1.05, streuung: 0.03 },
    erfahrung: [30, 80],
    skill: [2, 7],
    bindung: { vertraut: 0.45, verbunden: 0.4, seelenband: 0.15 },
    rennArten: { flug: { glutdrache: 0.5, wyvern: 3, funkendrache: 1, lindwurm: 0 }, boden: { glutdrache: 0, wyvern: 0, funkendrache: 0, lindwurm: 1 } },
  },
  koeniglich: {
    schau: { mittel: 0.86, streuung: 0.025 },
    rennen: { mittel: 1.18, streuung: 0.03 },
    erfahrung: [50, 100],
    skill: [4, 9],
    bindung: { vertraut: 0.3, verbunden: 0.45, seelenband: 0.25 },
    rennArten: { flug: { glutdrache: 0.3, wyvern: 4, funkendrache: 1, lindwurm: 0 }, boden: { glutdrache: 0, wyvern: 0, funkendrache: 0, lindwurm: 1 } },
  },
};
/** Grenzen des Niveaus eines NPC (Anteil am Idealwert bzw. Faktor auf die Rennwerte) je Disziplin. */
export const NPC_NIVEAU_GRENZEN = {
  schau: [0.5, 1.05],
  rennen: [0.7, 1.3],
} as const satisfies Readonly<Record<Disziplin, readonly [number, number]>>;
/** Offene Schauklasse: Aufschlag auf das Niveau der NPCs (Schau-Spezialisten). */
export const NPC_OFFENE_KLASSE = 0.02;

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

/** Eine Liga; je Disziplin der Name ihrer Veranstaltung („Dorfschau“, „Königliches Rennen“). */
export interface LigaDef extends Readonly<Record<Disziplin, string>> {
  readonly name: string;
  /** Bezeichnung im Satz, z. B. „Dorfliga“, „Königliche Liga“. */
  readonly bezeichnung: string;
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
    name: 'Dorf', bezeichnung: 'Dorfliga', schau: 'Dorfschau', rennen: 'Dorfrennen', meister: 'Dorfmeister',
    rufMindestens: 0, rufBis: 25, startgebuehr: 15, preisgeld: [190, 110, 70], ruf: [1, 1, 0], nenngeldStunden: true,
  },
  regional: {
    name: 'Regional', bezeichnung: 'Regionalliga', schau: 'Regionalschau', rennen: 'Regionalrennen', meister: 'Regionalmeister',
    rufMindestens: 25, rufBis: 60, startgebuehr: 40, preisgeld: [320, 190, 110], ruf: [1, 0, 0], nenngeldStunden: false,
  },
  koeniglich: {
    name: 'Königlich', bezeichnung: 'Königliche Liga', schau: 'Königliche Schau', rennen: 'Königliches Rennen', meister: 'Königlicher Meister',
    rufMindestens: 60, rufBis: 100, startgebuehr: 70, preisgeld: [480, 290, 170], ruf: [1, 0, 0], nenngeldStunden: false,
  },
};

export interface FesttagDef {
  /** Woche im Jahr (1–24). */
  readonly wocheImJahr: number;
  readonly name: string;
  /**
   * Schau dieses Festtags: Artklassen (je Art von `ARTKLASSEN` eine eigene Schau, jeder reinrassige Drache startet in
   * der Klasse seiner Art) oder die offene Klasse (alle Arten, auch Mischlinge).
   */
  readonly schau: 'art' | 'offen';
  readonly meisterschaft?: boolean;
}

/**
 * Saisonkalender (ADR 0013): acht Festtage je Jahr, an jedem Festtag je Liga Schau und Rennen.
 * Die Schau wechselt zwischen Artklassen (je Art eine Schau) und offener Klasse, das Rennen zwischen den
 * Streckenprofilen. Der Festtag in Woche 11 ist die Meisterschaft aller Ligen.
 */
export const FESTTAGE: readonly FesttagDef[] = [
  { wocheImJahr: 2, name: 'Frühlingsfest', schau: 'art' },
  { wocheImJahr: 5, name: 'Blütenfest', schau: 'offen' },
  { wocheImJahr: 8, name: 'Mittsommerfest', schau: 'art' },
  { wocheImJahr: 11, name: 'Meisterschaft', schau: 'offen', meisterschaft: true },
  { wocheImJahr: 14, name: 'Erntefest', schau: 'art' },
  { wocheImJahr: 17, name: 'Herbstmarkt', schau: 'offen' },
  { wocheImJahr: 20, name: 'Lichterfest', schau: 'art' },
  { wocheImJahr: 23, name: 'Wintersonnwende', schau: 'offen' },
];

/**
 * Artklassen an einem Artklassen-Festtag: je spielbarer Art eine Schau mit einem Feld dieser Art. So hat jeder
 * reinrassige Drache an jedem Festtag eine Schau (Mischlinge starten in der offenen Klasse).
 */
export const ARTKLASSEN: readonly SpielArt[] = SPIEL_ARTEN;

/** Meisterschaft: höheres Preisgeld, der Sieger trägt den Meistertitel seiner Liga und Disziplin. */
export const MEISTERSCHAFT = { preisgeldFaktor: 1.5 } as const;

/**
 * Trophäen im Kontor (Spieltest 2026-11-13): Das Regal hat `regalPlaetze` Plätze. Ohne Wahl des Spielers stehen dort
 * die wertvollsten Stücke (`trophaeen`, `ausgestellteTrophaeen`).
 */
export const TROPHAEEN = { regalPlaetze: 8 } as const;

/**
 * Nennungen (ADR 0013, 0014): höchstens drei Starts je Festtag (über alle Ligen und Disziplinen), je Drache
 * ein Start. Einen davon führt der Züchter selbst (Minispiel oder Assistenzmodus), die übrigen das Personal.
 */
export const NENNUNGSLIMIT = 3;
export const SELBST_GEFUEHRT_JE_FESTTAG = 1;

/**
 * Archiv der Ergebnisse (Speicherplatz, Spielstand-Version 5): Ist ein Ergebnis mindestens `nachWochen` alt, behält
 * seine Rangliste nur die ersten `podest` Plätze und die eigenen Drachen, jeweils mit ihrem Platz. Alles andere
 * (Platz, Teilnehmerzahl, Pokale, Titel, Begegnungen, Jahreswertung) hängt nicht an der vollständigen Rangliste.
 */
export const ERGEBNIS_ARCHIV = { nachWochen: 24, podest: 3 } as const;

/**
 * Jahreswertung der Gestüte (ADR 0013): je Liga und Disziplin Punkte für Platz 1–4 bei jeder Veranstaltung; an
 * Artklassen-Festtagen zählt je Gestüt nur sein bester Platz in einer der Artklassen. In Woche `ehrungWoche` ehrt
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

export interface RivaleDef {
  readonly name: string;
  /** Lieblingsart: In der offenen Klasse und im Rennen schickt das Gestüt sie mit `RIVALE_SCHWERPUNKT`. */
  readonly schwerpunkt: SpielArt;
  /** Zuschlag auf die Stärke seiner Tiere (0,02 = +2 %): Manche Gestüte sind beständig stärker. */
  readonly staerke: number;
}

/** Die acht Rivalen-Gestüte: Je Veranstaltung schicken sieben von ihnen einen Drachen. */
export const RIVALEN: readonly RivaleDef[] = [
  { name: 'Haus Ammerland', schwerpunkt: 'funkendrache', staerke: 0.02 },
  { name: 'Gestüt Nebelmoor', schwerpunkt: 'wyvern', staerke: 0 },
  { name: 'Zwinger Kaltfurt', schwerpunkt: 'wyvern', staerke: 0.01 },
  { name: 'Hof Rabenstein', schwerpunkt: 'glutdrache', staerke: -0.01 },
  { name: 'Gestüt Silberquell', schwerpunkt: 'funkendrache', staerke: 0.01 },
  { name: 'Zucht Dornenhag', schwerpunkt: 'glutdrache', staerke: 0 },
  { name: 'Hof Wolkenweid', schwerpunkt: 'wyvern', staerke: -0.02 },
  { name: 'Gestüt Glutgrund', schwerpunkt: 'glutdrache', staerke: 0.02 },
];
export const RIVALEN_GESTUETE: readonly string[] = RIVALEN.map((r) => r.name);

/**
 * Gastgestüte (ADR 0017): Kaum ein Gestüt des Landes züchtet seltene Arten. Klassen, in denen nur seltene Arten
 * antreten (die Artklasse Lindwurm, das Bodenrennen), bestreiten deshalb Gäste aus deren Heimat statt der Rivalen.
 * Sie zählen nicht in der Jahreswertung; so bläht eine weitere Klasse die Punkte der Rivalen nicht auf. Aus ihnen
 * kommen auch die Deckrüden seltener Arten.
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
];
/** Anteil der Starts, in denen ein Rivale seine Lieblingsart schickt (offene Klasse, Rennen). */
export const RIVALE_SCHWERPUNKT = 0.5;
