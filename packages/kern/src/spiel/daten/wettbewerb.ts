/**
 * Wettbewerbe des Vertical Slice: Schau und Rennen (wettbewerbe.md, ADR 0002).
 */
import type { ArtId } from '../../daten/referenz-aussehen.ts';
import type { Bindungsstufe, Disziplin, Leistungsattribut, Liga, Streckenprofil } from '../typen.ts';

/**
 * Leistungskorridor [B · (1 − u), B · (1 + o)]; Bindungsstufe und Eigenheiten verschieben o
 * (siehe BINDUNGSSTUFEN und EIGENHEIT_WIRKUNG in daten/drachenleben.ts).
 */
export const KORRIDOR: Readonly<Record<Disziplin, { readonly u: number; readonly o: number }>> = {
  schau: { u: 0.08, o: 0.08 },
  rennen: { u: 0.15, o: 0.15 },
};
/** Kleines Rauschen auf das Ergebnis (Streuung relativ zu B). */
export const ERGEBNIS_RAUSCHEN = 0.005;
export const NENNUNGSLIMIT = 3;
export const TEILNEHMER = 8;
/** Feste p bei aktiviertem Assistenzmodus. */
export const ASSISTENZ_P = 0.5;

/** Rennen: Gewichte je Streckenprofil; Masse bremst über der Schwelle. */
export const STRECKENPROFILE: Readonly<Record<Streckenprofil, { readonly name: string; readonly gewichte: Readonly<Partial<Record<Leistungsattribut, number>>> }>> = {
  sprint: { name: 'Sprint', gewichte: { geschwindigkeit: 0.65, wendigkeit: 0.2, ausdauer: 0.15 } },
  langstrecke: { name: 'Langstrecke', gewichte: { ausdauer: 0.5, geschwindigkeit: 0.35, wendigkeit: 0.15 } },
  bergpass: { name: 'Bergpass', gewichte: { wendigkeit: 0.5, geschwindigkeit: 0.3, ausdauer: 0.2 } },
};
export const RENNEN = {
  masseSchwelle: 40,
  masseMalus: 0.15,
  /** Nicht flugfähige Drachen (Stummelflügel, flügellos) im Flugrennen. */
  flugunfaehigFaktor: 0.75,
  flugMindestFluegel: 0.6,
} as const;

/** Schau: Anteile am Basiswert (Summe 1), Präsentation als Zustand obendrauf. */
export const SCHAU = {
  standardtreue: 0.45,
  glanz: 0.15,
  symmetrie: 0.2,
  seltenheit: 0.05,
  gelassenheit: 0.15,
  praesentationBonus: 0.08,
} as const;

/** Tagesform: Erschöpfung drückt den Basiswert. */
export const TAGESFORM_JE_ERSCHOEPFUNG = 0.1;

/** Rennattribute, aus denen sich der Renn-Basiswert zusammensetzt. */
export type Rennwerte = Readonly<Record<'geschwindigkeit' | 'wendigkeit' | 'ausdauer' | 'masse', number>>;

export interface NpcArtwerte {
  /** Schau-Basiswert im Standard der eigenen Art (ohne Erfahrung). */
  readonly schau: number;
  /** Ausprägung der Rennattribute; daraus folgt der Renn-Basiswert je Streckenprofil. */
  readonly rennen: Rennwerte;
}

/**
 * NPC-Felder (wettbewerbe.md): typische Werte eines gut gehaltenen, ausgewachsenen Vertreters je Art ohne
 * Erfahrung (Glanz 0,9, Präsentation 0,5, etwas Training). Abgeleitet aus erzeugten Wildtieren; ein Test prüft,
 * dass die Tabelle zum Genetik-Katalog passt. Funkendrachen sind die besten Schautiere, Wyvern die schnellsten.
 */
export const NPC_ARTWERTE: Readonly<Partial<Record<ArtId, NpcArtwerte>>> = {
  glutdrache: { schau: 85, rennen: { geschwindigkeit: 22, wendigkeit: 19, ausdauer: 36, masse: 50 } },
  wyvern: { schau: 84, rennen: { geschwindigkeit: 52, wendigkeit: 55, ausdauer: 46, masse: 23 } },
  funkendrache: { schau: 87, rennen: { geschwindigkeit: 36, wendigkeit: 49, ausdauer: 35, masse: 19 } },
};

export interface NpcFeldDef {
  /** Faktor auf die Artwerte (Normalverteilung, auf 0,7–1,3 begrenzt): wie gut die Rivalen ihre Tiere halten. */
  readonly niveau: { readonly mittel: number; readonly streuung: number };
  /** Erfahrung der NPC-Drachen in der Disziplin (gleichverteilt, 0–100). */
  readonly erfahrung: readonly [number, number];
  /** Coach-Skill, aus dem das p der NPCs kommt (gleichverteilt). */
  readonly skill: readonly [number, number];
  /** Anteile der Bindungsstufen – Bindungsboni gibt es auch bei NPCs, aber nur gelegentlich. */
  readonly bindung: Readonly<Partial<Record<Bindungsstufe, number>>>;
  /** Arten im Rennen (Gewichte): Dorfrennen sind gemischt, Regionalrennen locken Rennspezialisten an. */
  readonly rennArten: Readonly<Partial<Record<ArtId, number>>>;
}

/**
 * Stärke der NPC-Felder je Liga (balancing.md). Schau: In einer Artklasse treten nur Vertreter dieser Art an,
 * in der offenen Klasse Schau-Spezialisten aller Arten (Aufschlag `NPC_OFFENE_KLASSE`). Ziel: In der Dorfliga
 * gewinnt ein guter Drache oft, aber nicht immer, und gutes Spiel macht typischerweise 1–3 Plätze aus; die
 * Regionalliga ist stärker und ausgeglichener, dort entscheidet p öfter.
 */
export const NPC_FELD: Readonly<Record<Liga, NpcFeldDef>> = {
  dorf: {
    niveau: { mittel: 0.95, streuung: 0.05 },
    erfahrung: [0, 40],
    skill: [0, 4],
    bindung: { vertraut: 0.75, verbunden: 0.2, seelenband: 0.05 },
    rennArten: { glutdrache: 1, wyvern: 1, funkendrache: 1 },
  },
  regional: {
    niveau: { mittel: 1, streuung: 0.03 },
    erfahrung: [30, 80],
    skill: [2, 7],
    bindung: { vertraut: 0.45, verbunden: 0.4, seelenband: 0.15 },
    rennArten: { glutdrache: 0.5, wyvern: 3, funkendrache: 1 },
  },
};
/** Offene Schauklasse: Aufschlag auf das Niveau der NPCs (Schau-Spezialisten). */
export const NPC_OFFENE_KLASSE = 0.02;

/**
 * Startaussicht vor der Nennung: Platz bei schwachem, durchschnittlichem und geübtem Spiel
 * (Kalibrierung der Minispiele, wettbewerbe.md).
 */
export const AUSSICHT_STUFEN: readonly { readonly p: number; readonly name: string }[] = [
  { p: 0.3, name: 'schwach' },
  { p: 0.5, name: 'durchschnittlich' },
  { p: 0.8, name: 'geübt' },
];

/**
 * Ligen. `nenngeldStunden`: Fehlt das Geld für die Startgebühr, wird sie angeschrieben und vom Preisgeld
 * einbehalten (ohne Preisgeld bleibt sie als Schuld, die am Wochenende notfalls der Gönner übernimmt).
 * So kommt ein Gestüt mit leerer Truhe über Dorfwettbewerbe wieder zu Geld (wirtschaft-und-progression.md).
 */
export const LIGEN: Readonly<Record<Liga, {
  readonly name: string; readonly rufMindestens: number; readonly startgebuehr: number; readonly preisgeld: readonly number[];
  readonly ruf: readonly number[]; readonly nenngeldStunden: boolean;
}>> = {
  dorf: { name: 'Dorf', rufMindestens: 0, startgebuehr: 15, preisgeld: [190, 110, 70], ruf: [3, 2, 1], nenngeldStunden: true },
  regional: { name: 'Regional', rufMindestens: 20, startgebuehr: 40, preisgeld: [300, 180, 100], ruf: [6, 3, 2], nenngeldStunden: false },
};

/** Sommer: große Turniere mit höherem Preisgeld. */
export const SOMMER_PREISFAKTOR = 1.5;

/**
 * Kalender je Spieljahr (Wochen 1–24): Schauen und Rennen etwa alle drei Wochen,
 * im Sommer Regionalturniere, im Winter zusätzliche Hallenschauen.
 */
export const KALENDER = {
  schauWochen: [2, 5, 8, 11, 14, 17, 19, 20, 22, 23],
  rennWochen: [3, 6, 7, 9, 10, 12, 15, 18, 21, 24],
  regionalWochen: [7, 8, 9, 10, 11, 12],
} as const;

export const RIVALEN_GESTUETE = [
  'Haus Ammerland', 'Gestüt Nebelmoor', 'Zwinger Kaltfurt', 'Hof Rabenstein',
  'Gestüt Silberquell', 'Zucht Dornenhag', 'Hof Wolkenweid', 'Gestüt Glutgrund',
] as const;

/** Gewichte der Merkmale im Rassestandard (aus REFERENZ_AUSSEHEN abgeleitet) und Toleranzen. */
export const STANDARD_MERKMALE = {
  diskret: { bauplan: 2, hornTyp: 1, rueckenTyp: 1, schwanzSpitze: 1, musterTyp: 1 },
  farbton: { gewicht: 2, toleranz: 25 },
  fluegel: { gewicht: 1, toleranz: 0.3 },
  rumpfLaenge: { gewicht: 1, toleranz: 0.2 },
  schnauze: { gewicht: 0.5, toleranz: 0.2 },
  kontrast: { gewicht: 0.5, toleranz: 0.25 },
} as const;
