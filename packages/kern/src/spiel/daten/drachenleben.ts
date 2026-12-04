/**
 * Drachenleben (design/systeme/drachenleben.md, ADR 0007, 0013): Bindung, Stimmung, Zuwendung, Eigenheiten,
 * Vorlieben, Erfahrung, Lebensdauer. Startwerte fürs Balancing.
 */
import type {
  Beschaeftigung, Bindungsstufe, EigenheitId, Lebensphase, Stimmung, Taetigkeit,
} from '../typen.ts';

// ---------------------------------------------------------------- Bindung

export interface BindungsstufeDef {
  readonly stufe: Bindungsstufe;
  readonly name: string;
  /** Untergrenze der Stufe (einschließlich). */
  readonly ab: number;
  /** Verschiebung der Korridor-Obergrenze o (Anteil, 0,02 = 2 Prozentpunkte). */
  readonly korridorO: number;
}

/**
 * Bindungsstufen. Scheue Drachen setzen Kommandos unzuverlässig um: Ihre Korridor-Obergrenze sinkt um
 * 2 Prozentpunkte. Verbunden und Seelenband erweitern sie um 2 bzw. 4 Prozentpunkte. Die Untergrenze bleibt
 * unberührt, damit die Garantie aus ADR 0002 erhalten bleibt.
 */
export const BINDUNGSSTUFEN: readonly BindungsstufeDef[] = [
  { stufe: 'scheu', name: 'Scheu', ab: 0, korridorO: -0.02 },
  { stufe: 'vertraut', name: 'Vertraut', ab: 20, korridorO: 0 },
  { stufe: 'verbunden', name: 'Verbunden', ab: 50, korridorO: 0.02 },
  { stufe: 'seelenband', name: 'Seelenband', ab: 80, korridorO: 0.04 },
];

export const BINDUNG = {
  /** Sockel „Vertraut“: Personal hält ihn; ohne Zuwendung sinkt die Bindung nicht darunter. */
  sockel: 20,
  /** Unter dem Sockel heben Pfleger die Bindung langsam an (je Woche). */
  personalJeWoche: 1,
  /** Über dem Sockel sinkt sie ohne persönliche Zuwendung (je Woche, nur Erwachsene). */
  verfallJeWoche: 0.5,
  /**
   * Dämpfung: Zuwachs · (1 − Bindung/100)². Vertraut → Verbunden geht mit regelmäßiger Zuwendung in einigen
   * Monaten, das Seelenband braucht über ein Jahr (in der Aufzucht deutlich schneller).
   */
  daempfungExponent: 2,
  /** Wachstum in der Aufzucht schneller. */
  phasenFaktor: { schluepfling: 2.5, jungdrache: 2, halbstarker: 1.5, adult: 1, alt: 1 } as Readonly<Record<Lebensphase, number>>,
  /** Mehrere Schwerpunkte für denselben Drachen wirken in einer Woche abnehmend. */
  folgeFaktor: [1, 0.7, 0.5, 0.35, 0.25] as readonly number[],
  /** Eigener Start (Minispiel selbst gespielt oder Assistenzmodus); Coaches bauen keine Bindung auf. */
  startSelbst: 1,
  /** Lieblingsfutter im Plan (je Woche). */
  lieblingsfutter: 0.3,
  /** Mentor auf der Sonnenwiese: Jungtiere je Woche (Beschützer doppelt), vor Phasenfaktor und Dämpfung. */
  mentorJeWoche: 0.5,
  /** Eigenheit „Beschützer“ im Stall: Jungtiere je Woche, vor Phasenfaktor und Dämpfung. */
  beschuetzerJeWoche: 0.5,
  /** Bindung beim Schlupf und je Einheit Brutpflege am Ei. */
  schlupf: 22,
  jeBrutpflegeAmEi: 4,
  anhaenglich: 1.5,
  eigensinnig: 0.7,
  /** Eigensinnig ab „Verbunden“: zusätzliche Korridor-Obergrenze. */
  eigensinnigKorridorO: 0.01,
} as const;

// ---------------------------------------------------------------- Stimmung

export interface StimmungDef {
  readonly stufe: Stimmung;
  readonly name: string;
  /** Untergrenze des Stimmungswerts (einschließlich). */
  readonly ab: number;
  /** Faktor auf die Tagesform im Wettbewerb. */
  readonly tagesform: number;
}

export const STIMMUNGEN: readonly StimmungDef[] = [
  { stufe: 'missmutig', name: 'missmutig', ab: -Infinity, tagesform: 0.94 },
  { stufe: 'ruhig', name: 'ruhig', ab: -1, tagesform: 1 },
  { stufe: 'zufrieden', name: 'zufrieden', ab: 1, tagesform: 1.02 },
  { stufe: 'uebermuetig', name: 'übermütig', ab: 2.5, tagesform: 1.05 },
];

/** Beiträge zum wöchentlichen Stimmungswert (gestrafft auf klare, sichtbare Faktoren, ADR 0037). */
export const STIMMUNG = {
  lieblingsfutter: 1,
  abneigung: -1,
  /** Je Punkt Zuwendung in der Woche (höchstens `zuwendungMax`). */
  zuwendung: 1,
  zuwendungMax: 2,
  /** Ab dieser Erschöpfung drückt Müdigkeit die Stimmung. */
  erschoepftAb: 0.35,
  erschoepft: -1,
  uebertrainiert: -2,
  krank: -1,
  verdauung: -1,
  /** Kein anderer Drache im Stall. */
  allein: -1,
  /** Gesellig: mindestens drei andere Drachen im Stall. */
  geselligAb: 3,
  gesellig: 1,
  /** Einzelgänger: bei mindestens `geselligAb` anderen Drachen im Stall unruhig. */
  einzelgaengerVoll: -1,
  ueberbelegt: -1,
  sonnenanbeterSommer: 1,
  sonnenanbeterWinter: -1,
  winterkindWinter: 1,
  winterkindSommer: -1,
} as const;

// ---------------------------------------------------------------- Zuwendung (ADR 0013)

/**
 * Fünf Schwerpunkte je Jahreszeit: Jeder wirkt jede Woche so wie früher ein Tagewerk (fünf je Woche), bis der
 * Spieler ihn umstellt. So bleibt die Wirkung im Jahresmittel wie bisher.
 */
export const SCHWERPUNKTE_JE_JAHRESZEIT = 5;

export interface TaetigkeitDef {
  readonly id: Taetigkeit;
  readonly name: string;
  /** Schwerpunkt (wirkt jede Woche) oder besonderer Tag (einzeln eingesetzt). */
  readonly art: 'schwerpunkt' | 'besondererTag';
  /** Grund-Zuwachs an Bindung (vor Phasen-, Folge- und Dämpfungsfaktor). */
  readonly bindung: number;
  readonly beschreibung: string;
}

export const TAETIGKEITEN: Readonly<Record<Taetigkeit, TaetigkeitDef>> = {
  pflegen: {
    id: 'pflegen', name: 'Pflegen', art: 'schwerpunkt', bindung: 2,
    beschreibung: 'Jede Woche Schuppen polieren und Krallen pflegen: mehr Glanz, Stimmung und Bindung.',
  },
  spielen: {
    id: 'spielen', name: 'Spielen', art: 'schwerpunkt', bindung: 3.5,
    beschreibung: 'Jede Woche gemeinsame Zeit: viel Bindung, gute Stimmung und oft eine neue Entdeckung.',
  },
  technik: {
    id: 'technik', name: 'Technik üben', art: 'besondererTag', bindung: 1,
    beschreibung: 'Ein Tag Üben für eine Kampftechnik.',
  },
  ausflug: {
    id: 'ausflug', name: 'Ausflug', art: 'besondererTag', bindung: 2,
    beschreibung: 'Ein Tag unterwegs mit einem Drachen, zu Fuß oder im Flug.',
  },
};

export const ZUWENDUNG = {
  pflegeGlanz: 0.05,
  pflegePraesentation: 0.01,
  /** Spielen: Chance, eine Eigenheit oder Vorliebe aufzudecken. */
  spielenAufdecken: 0.35,
  /** Spielen mit bekannter Lieblingsbeschäftigung bringt mehr Bindung. */
  lieblingsbeschaeftigung: 1.5,
  /** Brutpflege am Ei: Schlupfchance je Einheit; Startwert der Entwicklung je Einheit. */
  brutpflegeSchlupf: 0.03,
  brutpflegeEntwicklung: 0.01,
  /** Zeit im Gestüt: Chance je Woche, dass dem Personal etwas auffällt. */
  beobachtungJeWoche: 0.05,
  /** Lieblingsfutter bzw. Abneigung im Plan fällt schnell auf (Chance je Woche). */
  futterBeobachtung: 0.25,
  /** Nach einem Start: Chance, eine beteiligte Wettbewerbs-Eigenheit zu erkennen. */
  wettbewerbBeobachtung: 0.5,
} as const;

/** Training nach Plan: Wirkung des Coaches der Disziplin (Stallbursche Skill 0 = 1). */
export const COACH_TRAINING_JE_SKILL = 0.03;

// ---------------------------------------------------------------- Eigenheiten

/** Wesenszüge, aus denen Eigenheiten eher entstehen. */
export type Neigung = 'mut' | 'aggression' | 'gelassenheit' | 'ehrgeiz' | 'intelligenz' | 'brutpflege' | 'zuwendung' | 'abwechslung';

export interface EigenheitDef {
  readonly id: EigenheitId;
  readonly name: string;
  /** Satzteil für Meldungen: „Funkel ist ein Angeber“, „… hat Lampenfieber“. */
  readonly satz: string;
  readonly beschreibung: string;
  /** Spielwirkung in Worten; `null` bei rein charmanten Eigenheiten. */
  readonly wirkung: string | null;
  readonly bereich: 'schau' | 'rennen' | 'zielschiessen' | 'kampf' | 'wettbewerb' | 'stimmung' | 'bindung' | 'training' | 'brut' | 'ausflug' | 'charme';
  /**
   * Neigung: Gewicht · exp(Σ k · Abweichung). Wesen und Brutpflege: (Wert − 50)/50;
   * Aufzucht (Zuwendung, Abwechslung): 2 · Grad − 1 mit Grad 0–1.
   */
  readonly neigung: Readonly<Partial<Record<Neigung, number>>>;
  readonly ausschluss?: readonly EigenheitId[];
}

const E = (d: EigenheitDef): EigenheitDef => d;

export const EIGENHEITEN: Readonly<Record<EigenheitId, EigenheitDef>> = {
  angeber: E({
    id: 'angeber', name: 'Angeber', satz: 'ist ein Angeber', bereich: 'schau', neigung: { ehrgeiz: 1.2, mut: 0.4 }, ausschluss: ['lampenfieber'],
    beschreibung: 'Zeigt sich gern und genießt jedes Publikum.', wirkung: 'Zeigt in der Schau etwas mehr.',
  }),
  lampenfieber: E({
    id: 'lampenfieber', name: 'Lampenfieber', satz: 'hat Lampenfieber', bereich: 'wettbewerb', neigung: { mut: -1.2, gelassenheit: -0.6 },
    ausschluss: ['angeber', 'draufgaenger', 'scharfschuetze', 'kaempferherz'],
    beschreibung: 'Wird vor dem ersten Auftritt einer Jahreszeit unruhig.',
    wirkung: 'Zeigt beim ersten Start jeder Jahreszeit etwas weniger.',
  }),
  draufgaenger: E({
    id: 'draufgaenger', name: 'Draufgänger', satz: 'ist ein Draufgänger', bereich: 'rennen', neigung: { mut: 1.2, aggression: 0.5 }, ausschluss: ['lampenfieber'],
    beschreibung: 'Fliegt jede Kurve enger als nötig.', wirkung: 'Zeigt im Rennen etwas mehr.',
  }),
  scharfschuetze: E({
    id: 'scharfschuetze', name: 'Scharfschütze', satz: 'ist ein Scharfschütze', bereich: 'zielschiessen', neigung: { intelligenz: 1, gelassenheit: 0.6 }, ausschluss: ['lampenfieber'],
    beschreibung: 'Hält die Luft an und zielt noch auf den letzten Span.', wirkung: 'Zeigt im Zielschießen etwas mehr.',
  }),
  kaempferherz: E({
    id: 'kaempferherz', name: 'Kämpferherz', satz: 'hat ein Kämpferherz', bereich: 'kampf', neigung: { mut: 1, aggression: 0.8 }, ausschluss: ['lampenfieber'],
    beschreibung: 'Wächst im Ring über sich hinaus.', wirkung: 'Zeigt im Kampf etwas mehr.',
  }),
  eitel: E({
    id: 'eitel', name: 'Eitel', satz: 'ist eitel', bereich: 'schau', neigung: { ehrgeiz: 0.5 },
    beschreibung: 'Bewundert sich in jeder Pfütze.', wirkung: 'Pflegen wirkt doppelt auf Glanz und Stimmung.',
  }),
  sonnenanbeter: E({
    id: 'sonnenanbeter', name: 'Sonnenanbeter', satz: 'ist ein Sonnenanbeter', bereich: 'stimmung', neigung: { gelassenheit: 0.6 }, ausschluss: ['winterkind'],
    beschreibung: 'Liegt am liebsten in der Sonne.', wirkung: 'Im Sommer gut gelaunt, im Winter eher missmutig.',
  }),
  winterkind: E({
    id: 'winterkind', name: 'Winterkind', satz: 'ist ein Winterkind', bereich: 'stimmung', neigung: { gelassenheit: 0.4, mut: 0.4 }, ausschluss: ['sonnenanbeter'],
    beschreibung: 'Blüht im Frost erst richtig auf.', wirkung: 'Im Winter gut gelaunt, im Sommer eher träge.',
  }),
  gesellig: E({
    id: 'gesellig', name: 'Gesellig', satz: 'ist gesellig', bereich: 'stimmung', neigung: { aggression: -1 }, ausschluss: ['einzelgaenger'],
    beschreibung: 'Braucht Gesellschaft im Stall.',
    wirkung: 'Froh mit vielen Drachen im Stall, allein missmutig.',
  }),
  einzelgaenger: E({
    id: 'einzelgaenger', name: 'Einzelgänger', satz: 'ist ein Einzelgänger', bereich: 'stimmung', neigung: { gelassenheit: 0.5, aggression: 0.6 }, ausschluss: ['gesellig'],
    beschreibung: 'Hat am liebsten seine Ruhe in der Box.',
    wirkung: 'Allein im Stall gelassen, in einem vollen Stall eher unruhig.',
  }),
  genuegsam: E({
    id: 'genuegsam', name: 'Genügsam', satz: 'ist genügsam', bereich: 'stimmung', neigung: { gelassenheit: 1 }, ausschluss: ['naschkatze'],
    beschreibung: 'Nimmt auch einfaches Futter ohne Murren.',
    wirkung: 'Verdirbt sich durch ungeliebtes Futter nicht die Laune.',
  }),
  anhaenglich: E({
    id: 'anhaenglich', name: 'Anhänglich', satz: 'ist anhänglich', bereich: 'bindung', neigung: { zuwendung: 1.2 }, ausschluss: ['eigensinnig'],
    beschreibung: 'Folgt dir auf Schritt und Tritt.', wirkung: 'Die Bindung wächst schneller.',
  }),
  eigensinnig: E({
    id: 'eigensinnig', name: 'Eigensinnig', satz: 'ist eigensinnig', bereich: 'bindung', neigung: { ehrgeiz: 0.6, aggression: 0.6, zuwendung: -0.6 },
    ausschluss: ['anhaenglich'],
    beschreibung: 'Lässt sich nur langsam gewinnen, dann aber ganz.',
    wirkung: 'Die Bindung wächst langsamer, ab „Verbunden“ hilft sie im Wettbewerb mehr.',
  }),
  naschkatze: E({
    id: 'naschkatze', name: 'Naschkatze', satz: 'ist eine Naschkatze', bereich: 'bindung', neigung: { abwechslung: 1.2 }, ausschluss: ['genuegsam'],
    beschreibung: 'Bettelt um Leckerbissen.', wirkung: 'Lieblingsfutter wirkt doppelt auf Stimmung und Bindung.',
  }),
  lernbegierig: E({
    id: 'lernbegierig', name: 'Lernbegierig', satz: 'ist lernbegierig', bereich: 'training', neigung: { intelligenz: 1.2 }, ausschluss: ['faulpelz'],
    beschreibung: 'Will alles sofort können.', wirkung: 'Training wirkt stärker.',
  }),
  faulpelz: E({
    id: 'faulpelz', name: 'Faulpelz', satz: 'ist ein Faulpelz', bereich: 'training', neigung: { ehrgeiz: -1.2 }, ausschluss: ['lernbegierig'],
    beschreibung: 'Findet, dass Ruhe auch eine Leistung ist.', wirkung: 'Training wirkt schwächer, erschöpft aber auch weniger.',
  }),
  beschuetzer: E({
    id: 'beschuetzer', name: 'Beschützer', satz: 'ist ein Beschützer', bereich: 'bindung', neigung: { mut: 1, brutpflege: 0.5 },
    beschreibung: 'Passt auf die Kleinen auf.',
    wirkung: 'Jungtiere gewinnen jede Woche etwas Bindung, auf der Sonnenwiese doppelt.',
  }),
  fuersorglich: E({
    id: 'fuersorglich', name: 'Fürsorglich', satz: 'ist fürsorglich', bereich: 'brut', neigung: { brutpflege: 1.2 },
    beschreibung: 'Wacht über jedes Gelege.', wirkung: 'Eigene Eier schlüpfen öfter.',
  }),
  wasserratte: E({
    id: 'wasserratte', name: 'Wasserratte', satz: 'ist eine Wasserratte', bereich: 'ausflug', neigung: { mut: 0.4, gelassenheit: 0.4 },
    beschreibung: 'Springt in jedes Wasser, das tief genug ist.',
    wirkung: 'Ausflüge an Küste und Bergsee bringen mehr Bindung und Erfahrung.',
  }),
  zaeh: E({
    id: 'zaeh', name: 'Zäh', satz: 'ist zäh', bereich: 'kampf', neigung: { mut: 0.6, gelassenheit: 0.6 },
    beschreibung: 'Schüttelt Stöße einfach ab.',
    wirkung: 'Holt sich nach einer Niederlage im Kampf seltener eine Blessur.',
  }),
  schmetterlingsjaeger: E({
    id: 'schmetterlingsjaeger', name: 'Schmetterlingsjäger', satz: 'ist ein Schmetterlingsjäger', bereich: 'charme', neigung: {},
    beschreibung: 'Jagt im Sommer Schmetterlinge und erwischt nie einen.', wirkung: null,
  }),
  schnarcher: E({
    id: 'schnarcher', name: 'Schnarcher', satz: 'ist ein Schnarcher', bereich: 'charme', neigung: { gelassenheit: 0.5 },
    beschreibung: 'Schnarcht so laut, dass die Stallkatze umgezogen ist.', wirkung: null,
  }),
  sternengucker: E({
    id: 'sternengucker', name: 'Sternengucker', satz: 'ist ein Sternengucker', bereich: 'charme', neigung: { intelligenz: 0.4 },
    beschreibung: 'Liegt nachts lange wach und schaut in den Himmel.', wirkung: null,
  }),
  schattenfaenger: E({
    id: 'schattenfaenger', name: 'Schattenfänger', satz: 'ist ein Schattenfänger', bereich: 'charme', neigung: { intelligenz: 0.5 },
    beschreibung: 'Jagt im Abendlicht dem eigenen Schatten über den Hof nach.', wirkung: null,
  }),
};

export const EIGENHEITEN_ZUWEISUNG = {
  /** Gewicht rein charmanter Eigenheiten relativ zu wirksamen (1). */
  charmeGewicht: 0.6,
  /** Chance auf eine dritte Eigenheit. */
  dritteChance: 0.4,
  /** Prägung: so viele Wochen mit Zuwendung (je Schwerpunkt) bzw. abwechslungsreichem Futter ergeben den vollen Grad 1. */
  zuwendungVoll: 10,
  abwechslungVoll: 8,
  /** Prägung zugekaufter Tiere (Grad 0,5 = neutral). */
  neutral: { zuwendung: 5, abwechslung: 4 },
  /** Mindestzahl an Futtersorten für „abwechslungsreich“. */
  abwechslungSorten: 4,
} as const;

export const EIGENHEIT_WIRKUNG = {
  lampenfieberO: -0.03,
  /** Lampenfieber: so viele Starts je Jahreszeit sind betroffen (ADR 0037: nur der 1. Start, 2. Festtag ist frei). */
  lampenfieberStarts: 1,
  lernbegierig: 1.2,
  faulpelz: 0.85,
  faulpelzErschoepfung: 0.7,
  fuersorglichMutter: 0.06,
  fuersorglichVater: 0.03,
  /** Wasserratte: Faktor auf Bindung und Erfahrung bei Ausflügen an Küste und Bergsee. */
  wasserratteFaktor: 1.5,
  wasserratteZiele: ['kueste', 'bergsee'] as readonly string[],
  /** Zäh: Faktor auf die Wahrscheinlichkeit einer Blessur nach einer klaren Niederlage im Kampf. */
  zaehBlessur: 0.5,
} as const;

export const BESCHAEFTIGUNGEN: Readonly<Record<Beschaeftigung, { readonly name: string; readonly neigung: Readonly<Partial<Record<Neigung, number>>> }>> = {
  spielen: { name: 'Spielen', neigung: { intelligenz: 0.4 } },
  fliegen: { name: 'Fliegen', neigung: { mut: 0.8 } },
  schwimmen: { name: 'Schwimmen', neigung: {} },
  graben: { name: 'Graben', neigung: { aggression: 0.8 } },
  sonnenbaden: { name: 'Sonnenbaden', neigung: { gelassenheit: 0.8 } },
};

export const VORLIEBEN_ERBGANG = {
  /** Chance, das Lieblingsfutter von Mutter bzw. Vater zu übernehmen. */
  lieblingsfutterJeElternteil: 0.35,
  abneigungJeElternteil: 0.2,
} as const;

/**
 * Prägung in der Aufzucht (drachenleben.md): Beim Übergang zum Halbstarken wird das Lieblingsfutter mit dieser
 * Chance eines der Futter, die der Drache als Jungtier bekam – gewichtet nach Portionen, nie die Abneigung.
 * Bis dahin ist es noch nicht festgelegt und lässt sich nicht aufdecken.
 */
export const VORLIEBEN_PRAEGUNG = {
  chance: 0.5,
} as const;

// ---------------------------------------------------------------- Erfahrung

export const ERFAHRUNG = {
  max: 100,
  /** Basiswert · (1 + bonus · Erfahrung/100). */
  bonus: 0.15,
  /** Zuwachs je Start; abnehmend mit (1 − Erfahrung/100). */
  jeStart: 3,
  /** Zusätzlich nach Platz 1, 2, 3. */
  platzBonus: [3, 2, 1.5] as readonly number[],
  /** Zusätzlich für einen Platz in der oberen Hälfte (ab Platz 4). */
  obereHaelfte: 1,
  jeTrainingswoche: 0.4,
} as const;

/**
 * Erfahrungsstufen je Disziplin (B6, abzunehmen): ab welcher Erfahrung (0–100) ein Drache wie gilt. Die Wirkung bleibt
 * stetig (`ERFAHRUNG.bonus`); die Stufe benennt sie und schreibt beim Aufstieg ins Lebensbuch.
 */
export const ERFAHRUNGS_STUFEN = [
  { ab: 0, name: 'Neuling' },
  { ab: 10, name: 'Geübt' },
  { ab: 25, name: 'Erfahren' },
  { ab: 45, name: 'Routiniert' },
  { ab: 70, name: 'Gestanden' },
] as const satisfies readonly { readonly ab: number; readonly name: string }[];

// ---------------------------------------------------------------- Lebensdauer und Leistungskurve

export const LEBEN = {
  /** Zuchtreife ab einem Jahr (ADR 0007). */
  zuchtreifAbWochen: 24,
  /** Leistungsplateau bis etwa zum 14. Lebensjahr. Alle Altersgrenzen sind seit dem 2026-11-13 verdoppelt (Entscheidung des Auftraggebers: lange Drachenleben). */
  plateauBisJahre: 14,
  veteranAbJahre: 16,
  /** „Alt“ ab 20–32 Jahren nach der Lebensdauer-Anlage (`LIFE`, Potenzial 20–92). */
  altMinJahre: 20,
  altMaxJahre: 32,
  lebensdauerMin: 20,
  lebensdauerMax: 92,
  /** Lebensende: alt + endeNachAlt + (alt − altMin) · endeJeAltjahr, also etwa 28–44 Jahre. */
  endeNachAltJahre: 8,
  endeJeAltjahr: 1 / 3,
  /** Individuelle Streuung des Lebensendes (± Wochen, fest je Drache). */
  endeStreuungWochen: 12,
  /** Leistungsabbau je Jahr nach dem Plateau bzw. ab „Alt“ zusätzlich. */
  abbauJeJahr: 0.0075,
  abbauAltJeJahr: 0.025,
  altersfaktorMin: 0.5,
  /** In den Ruhestand ab diesem Alter (Veteran) oder ab „Alt“. */
  ruhestandAbJahre: 16,
  /** Mentor-Bonus je Ruheständler (höchstens zwei zählen) auf das Training der Jungtiere. */
  mentorTraining: 0.05,
  mentorMax: 2,
} as const;

// ---------------------------------------------------------------- Blessur

/**
 * Leichte Blessur nach einem harten Kampf (wettbewerbe.md, drachenleben.md, ADR 0037). Nichts Bleibendes: Der Drache
 * wird drei Wochen geschont (zwei Wochen mit anwesender Tierärztin Hella) – er startet nicht, trainiert nicht, geht
 * nicht auf Expedition und bestreitet keine körperlichen Ausflugs-Proben (Abfrage `einsatzGrund` / `schonungsGrund`).
 * Gepflegt, gespielt, verpaart und vermittelt werden kann er; ruhige Ausflugswahlen, Karte lesen und ein Lehrauftrag
 * des Coaches gehen weiter.
 * - Sportlicher Bänderkampf (Kampfliga): selten bei klarer Niederlage ab `abRueckstand` Bändern Rückstand.
 * - K.-o.-Kampf (Turnier & Abenteuer-Kämpfe Grauschwinge/Steinkreis): richtet sich nach dem eigenen Rest-LP-Anteil
 *   (`ko`): 0 LP → sichere Blessur (nur bei hoher Konstitution / Eigenheit `zäh` bis ~75 % gemildert), 1–25 % Rest-LP
 *   → spürbare Chance (~40 %, nach Konstitution/`zäh`), über 25 % → keine Blessur.
 */
export const BLESSUR = {
  abRueckstand: 2,
  chance: 0.12,
  jeWeiteresBand: 1.5,
  konstitution: 1,
  hoechstens: 0.35,
  wochen: [3, 3] as const,
  langsamUnter: 40,
  /** Eine anwesende Tierärztin verkürzt die Schonung um so viele Wochen (Mindestdauer 1 Woche). */
  tieraerztinKuerzung: 1,
  /** K.-o.-Blessur nach eigenem Rest-LP-Anteil (ADR 0037). */
  ko: {
    abRestLpAnteil: 0.25,
    beiKoChance: 1.0,
    koMindestChance: 0.75,
    koKonstitutionAbzug: 0.15,
    koZaehFaktor: 0.85,
    beiNiedrigChance: 0.4,
    niedrigKonstitution: 0.5,
    niedrigHoechstens: 0.6,
  },
} as const;

/** Texte zur Blessur (Platzhalter wie bei den Ausflügen, dazu `{woche}`, `{anlass}`, `{tieraerztin}`). */
export const BLESSUR_TEXTE = {
  schonung: '{name} hat eine Blessur und wird geschont; ab Woche {woche} ist {er} wieder einsatzbereit.',
  lebensbuch: 'Blessur {anlass}: {er} wird ein paar Wochen geschont.',
  ereignis: '{name} hat {anlass} eine Blessur erlitten; einsatzbereit ab Woche {woche}.',
  ereignisVersorgt: '{name} hat {anlass} eine Blessur; {tieraerztin} versorgt {ihn} bis Woche {woche}.',
  versorgt: '{tieraerztin} versorgt die Blessur von {name}; ab Woche {woche} ist {er} wieder einsatzbereit.',
  geheilt: '{name} ist wieder ganz gesund.',
} as const;

/**
 * Kappung langer Lebensbücher im Wochenlauf (Speicherplatz bei langen Partien):
 * Meilensteine (Schlupf, Titel, Bindung, Ausflüge, Expeditionen, Fundstücke, Techniken, Abschied …) bleiben immer
 * vollständig erhalten; nur wiederholte Routine-Einträge (`nachkommen`, `sieg`) werden gekappt, sobald sie
 * `anfang + ende` übersteigen (die ältesten `anfang` und die neuesten `ende` bleiben).
 */
export const LEBENSBUCH_ARCHIV = {
  routineArten: ['nachkommen', 'sieg'] as const,
  anfang: 3,
  ende: 15,
  /** Verabschiedete/verkaufte Tiere ohne Referenzen werden erst nach dieser Schonfrist (Wochen seit letztem Eintrag) entfernt. */
  drachenNachWochen: 24,
} as const;

