/**
 * Wirtschaft, Personal, Labor und Markt (wirtschaft-und-progression.md, forschung-und-wissen.md).
 * Startwerte fürs Balancing.
 */
import type { ArtId } from '../../daten/referenz-aussehen.ts';
import type { LocusId } from '../../genetik/typen.ts';
import type { AnlageId, Disziplin, GebaeudeId, GeraetId, Jahreszeit, Lebensphase, WissenschaftlerFach } from '../typen.ts';

export const START = {
  geld: 1200,
  ruf: 10,
  gestuetName: 'Aschenhorst',
} as const;

export const KOSTEN = {
  /** Grundpflege je Drache und Woche (Schlüpflinge im Bruthaus und Ruheständler zählen mit). */
  unterhaltJeDrache: 3,
  /** Ruheständler auf der Sonnenwiese: geringere Grundpflege. */
  unterhaltRuhestand: 1,
  /** Zusatzkosten je Tier ohne eigene Box und Woche. */
  notunterbringung: 20,
  /** Verbandsgebühr je erwachsenem Zuchttier, fällig zu Jahresbeginn. */
  verbandsgebuehr: 15,
  /** Weiche Insolvenz: Rufverlust, wenn der Gönner Schulden übernimmt. */
  goennerRufverlust: 8,
  /** Gebühr der Malerin für das Neuzeichnen des Gestütswappens (Atelier, Kern-1.0, vorläufig). */
  wappenAendern: 50,
  /** Gebühr der Malerin für das Umdekorieren eines Raums (Atelier, ADR 0010, Entscheidung 2026-11-29). */
  umdekorieren: 180,
} as const;

/** Gründe, warum ein Drache nicht abgegeben werden kann (Verkauf, Vermittlung, Lieferauftrag). */
export const ABGABE_TEXTE = {
  letzterDrache: 'Deinen letzten Drachen im Stall gibst du nicht ab.',
} as const;

/**
 * Ruf (wirtschaft-und-progression.md): Ab 25 ist die Regionalliga offen, ab 60 die Königliche (`LIGEN`). Darüber
 * wirkt er im Slice auf den Handel; Aufträge und Personal nach Ruf folgen in Phase 5.
 */
export const RUF = {
  /** Verkaufserlöse (Drachen und Eier): + Anteil je Rufpunkt über `verkaufAb` – bei Ruf 100 also +20 %. */
  verkaufAb: 20,
  verkaufJePunkt: 0.0025,
  /** Ab diesem Ruf bietet beim Händler zusätzlich eine namhafte Zucht ein gut ausgebildetes Tier an. */
  namhafteZuchtAb: 50,
  /** Tier der namhaften Zucht: Trainingsstand über der Reife, Erfahrung, Zertifikate. */
  namhaftTrainiert: 0.25,
  namhaftErfahrung: [15, 35] as readonly [number, number],
  namhaftZertifikate: 2,
  /**
   * Ruf aus Zucht und Handel (Halterbriefe, Vermittlung, Verkauf, Farbschlag, Lieferaufträge, Deckdienste) reicht bis zum Ruf-Deckel der höchsten
   * Liga, in der das Gestüt auf dem Podest stand (ohne Podest der Dorfliga), aber nie über `zuchtHoechstens`: Über 60
   * macht ein Gestüt nur die Königliche Liga bekannter (`zuchtRuf`).
   */
  zuchtHoechstens: 60,
} as const;

// ---------------------------------------------------------------- Gebäude

export interface GebaeudeStufe {
  readonly name: string;
  /** Boxen, Nester, Stellplätze bzw. Plätze (Kontor: 0). */
  readonly kapazitaet: number;
  /** Baupreis dieser Stufe (Stufe 1 ist beim Start vorhanden). */
  readonly preis: number;
  readonly beschreibung: string;
}

export interface GebaeudeDef {
  readonly id: GebaeudeId;
  readonly name: string;
  /** Bezeichnung der Kapazität (z. B. „Boxen“); leer, wenn das Gebäude keine hat. */
  readonly einheit: string;
  readonly stufen: readonly GebaeudeStufe[];
  /** Stufe beim Spielstart (0: noch nicht gebaut, wie die Anlagen des Trainingsplatzes). */
  readonly start: number;
  /** Erst baubar, wenn dieses Gebäude die Stufe hat (die Werkbank steht im Labor ab der Werkstatt). */
  readonly braucht?: { readonly gebaeude: GebaeudeId; readonly stufe: number };
}

/**
 * Trainingsplatz (ADR 0022): je Disziplin eine Anlage in zwei Stufen. Stufe 1 beschleunigt das Training dieser
 * Disziplin mäßig, Stufe 2 erlaubt dazu, dass ein Coach der Disziplin ihre Meistertechnik lehrt (`TECHNIKEN`, Lernweg
 * `lehrauftrag`). Keine Anlage hebt eine Obergrenze: Das Potenzial setzen die Gene. Vorläufige Werte, an den übrigen
 * Gebäuden orientiert; die Abstimmung wartet auf den Spieltest.
 */
export const TRAININGSANLAGE = {
  /** Baupreis der Stufen 1 und 2 (je Anlage). */
  preise: [600, 1500] as readonly [number, number],
  /** Faktor auf das Training der Disziplin je Stufe (0, 1, 2; ADR 0037: Stufe 2 spürbar stärker). */
  trainingsFaktor: [1, 1.1, 1.25] as readonly [number, number, number],
} as const;

/**
 * Welche Anlage zu einer Disziplin gehört. Vollständig über die Disziplinen: Kommt der Kampf dazu, verlangt der
 * Compiler hier den Kampfring. Flug- und Bodenrennen sind eine Disziplin und teilen sich den Flugparcours.
 */
export const ANLAGE_DER_DISZIPLIN = {
  schau: 'praesentationsring',
  rennen: 'flugparcours',
  zielschiessen: 'schiessstand',
  kampf: 'kampfring',
} as const satisfies Readonly<Record<Disziplin, AnlageId>>;

function anlage(id: AnlageId, name: string, stufen: readonly [Omit<GebaeudeStufe, 'preis' | 'kapazitaet'>, Omit<GebaeudeStufe, 'preis' | 'kapazitaet'>]): GebaeudeDef {
  return {
    id, name, einheit: '', start: 0,
    stufen: stufen.map((x, i) => ({ ...x, kapazitaet: 0, preis: TRAININGSANLAGE.preise[i]! })),
  };
}

/**
 * Gebäude mit sichtbaren Ausbaustufen (wirtschaft-und-progression.md, ADR 0007). Zu Beginn stehen nur Kontor, Stall,
 * Bruthaus und Sonnenwiese (`start: 1`); alles andere wird erst gebaut (ADR 0031, Nachtrag Startgebäude). Wirkungen:
 * - Stall: Boxen (3/5/8), höhere Stufen heben die Stimmung leicht
 * - Bruthaus: Nester (2/4/6) für Eier in Brut und Schlüpflinge; Kinderstube mit 1/1/2 Plätzen (`KINDERSTUBE`)
 * - Labor: Stellplätze (6/10/14) für Geräte
 * - Kontor: Verkaufserlöse (Drachen, Eier) +5 % je Stufe über 1; Größe des Trophäenzimmers (`TROPHAEENZIMMER_STUFEN`)
 * - Sonnenwiese: Plätze für Ruheständler (2/4)
 * - Anlagen des Trainingsplatzes (Präsentationsring, Flugparcours, Schießstand, Kampfring): siehe `TRAININGSANLAGE`
 * - Werkbank mit Esse (design/systeme/abenteuer.md, „Werkbank“): eine Stufe, im Labor ab der Werkstatt; dort entsteht
 *   aus Gefundenem ein Einzelstück (`REZEPTE`). Preis vorläufig, abzunehmen.
 */
export const GEBAEUDE: Readonly<Record<GebaeudeId, GebaeudeDef>> = {
  stall: {
    id: 'stall', name: 'Stall', einheit: 'Boxen', start: 1,
    stufen: [
      { name: 'Holzstall', kapazitaet: 3, preis: 0, beschreibung: 'Drei Boxen aus Holz, Stroh auf dem Boden.' },
      { name: 'Fachwerkstall', kapazitaet: 5, preis: 1400, beschreibung: 'Fünf Boxen unter einem Ziegeldach, dazu eine Futterkammer.' },
      { name: 'Steinstall', kapazitaet: 8, preis: 3600, beschreibung: 'Acht Boxen in einem Steinbau mit Türmchen.' },
    ],
  },
  bruthaus: {
    id: 'bruthaus', name: 'Bruthaus', einheit: 'Nester', start: 1,
    stufen: [
      { name: 'Brutschuppen', kapazitaet: 2, preis: 0, beschreibung: 'Zwei Nester mit Feuerbecken und Thermometer.' },
      { name: 'Bruthaus', kapazitaet: 4, preis: 700, beschreibung: 'Vier Nester und ein Feuchteregler.' },
      { name: 'Brutgewölbe', kapazitaet: 6, preis: 1800, beschreibung: 'Sechs Nester unter warmem Gewölbe und zwei Plätze in der Kinderstube.' },
    ],
  },
  labor: {
    // Steht nicht von Anfang an (Spieltest 2, Entscheidung des Auftraggebers): Preis der Kammer vorläufig, abzunehmen.
    id: 'labor', name: 'Labor', einheit: 'Stellplätze', start: 0,
    stufen: [
      { name: 'Laborkammer', kapazitaet: 6, preis: 400, beschreibung: 'Eine Kammer mit sechs Stellplätzen für Geräte.' },
      { name: 'Werkstatt', kapazitaet: 10, preis: 900, beschreibung: 'Zehn Stellplätze, Archivregal und Platz für eine Werkbank.' },
      { name: 'Turmlabor', kapazitaet: 14, preis: 2400, beschreibung: 'Vierzehn Stellplätze über zwei Etagen.' },
    ],
  },
  kontor: {
    id: 'kontor', name: 'Kontor', einheit: '', start: 1,
    stufen: [
      { name: 'Stube', kapazitaet: 0, preis: 0, beschreibung: 'Schreibtisch, Poststapel und ein kleiner Pokalschrank.' },
      { name: 'Arbeitszimmer', kapazitaet: 0, preis: 800, beschreibung: 'Mit ordentlicher Buchführung bringen Verkäufe 5 % mehr.' },
      { name: 'Bibliothek', kapazitaet: 0, preis: 2000, beschreibung: 'Mit Bibliothek und Handelskontakten bringen Verkäufe 10 % mehr.' },
    ],
  },
  sonnenwiese: {
    id: 'sonnenwiese', name: 'Sonnenwiese', einheit: 'Plätze', start: 1,
    stufen: [
      { name: 'Sonnenwiese', kapazitaet: 2, preis: 0, beschreibung: 'Platz für zwei Ruheständler.' },
      { name: 'Große Sonnenwiese', kapazitaet: 4, preis: 500, beschreibung: 'Platz für vier Ruheständler und ein Unterstand.' },
    ],
  },
  praesentationsring: anlage('praesentationsring', 'Präsentationsring', [
    { name: 'Präsentationsring', beschreibung: 'Ein Sandring mit Holzbande, in dem das Schautraining schneller vorangeht.' },
    { name: 'Schauring mit Tribüne', beschreibung: 'Mit Tribüne und Richterpult: deutlich schnelleres Schautraining, und der Schau-Coach lehrt die Meistertechnik.' },
  ]),
  flugparcours: anlage('flugparcours', 'Flugparcours', [
    { name: 'Flugparcours', beschreibung: 'Wimpelmasten als Tore und ein Geröllpfad, auf denen das Renntraining schneller vorangeht.' },
    { name: 'Großer Flugparcours', beschreibung: 'Hohe Masten und ein langer Geröllhang: deutlich schnelleres Renntraining, und der Flugjockey lehrt Meistertechniken.' },
  ]),
  werkbank: {
    id: 'werkbank', name: 'Werkbank', einheit: '', start: 0, braucht: { gebaeude: 'labor', stufe: 2 },
    stufen: [
      { name: 'Werkbank mit Esse', kapazitaet: 0, preis: 400, beschreibung: 'Eine Werkbank mit Schraubstock und eine Esse, die ein Drache mit seinem Odem heizt.' },
    ],
  },
  schiessstand: anlage('schiessstand', 'Schießstand', [
    { name: 'Schießstand', beschreibung: 'Strohscheiben und Tonkrüge, an denen das Schießtraining schneller vorangeht.' },
    { name: 'Großer Schießstand', beschreibung: 'Eine lange Bahn mit Windfahnen: deutlich schnelleres Schießtraining, und der Schießmeister lehrt die Meistertechnik.' },
  ]),
  // Namen und Texte vorläufig, abzunehmen (Kampf, wettbewerbe.md).
  kampfring: anlage('kampfring', 'Kampfring', [
    { name: 'Kampfring', beschreibung: 'Ein Sandkreis mit Pfosten und Bändern, in dem das Kampftraining schneller vorangeht.' },
    { name: 'Arena mit Richterbank', beschreibung: 'Ein Ring mit Feuerschalen und Richterbank: deutlich schnelleres Kampftraining, und der Arenameister lehrt die Meistertechnik.' },
  ]),
};

/** Kontor: Aufschlag auf Verkaufserlöse je Ausbaustufe über 1. */
export const KONTOR_VERKAUFSBONUS = 0.05;

// ---------------------------------------------------------------- Geräte

export interface GeraetDef {
  readonly id: GeraetId;
  readonly name: string;
  readonly preis: number;
  readonly zeigt: string;
  /** Aufstellort: Laborgeräte belegen Stellplätze, die Schierlampe steht im Bruthaus. */
  readonly ort: 'labor' | 'bruthaus';
  readonly stellplaetze: number;
  /**
   * Liest Gene oder Anlagen und zeigt seinen Bereich deshalb mit der Schierlampe schon im Ei (ADR 0012).
   * Der Messstand misst Ausprägungen – die hat ein Ei noch nicht.
   */
  readonly amEi: boolean;
}

export const GERAETE: Readonly<Record<GeraetId, GeraetDef>> = {
  messstand: { id: 'messstand', name: 'Messstand', preis: 300, zeigt: 'die genauen Werte deiner Drachen', ort: 'labor', stellplaetze: 2, amEi: false },
  pigmentprisma: { id: 'pigmentprisma', name: 'Pigmentprisma', preis: 400, zeigt: 'die Gene für Farbe und Schimmer', ort: 'labor', stellplaetze: 2, amEi: true },
  blutprobenkasten: { id: 'blutprobenkasten', name: 'Blutprobenkasten', preis: 350, zeigt: 'wer Erbkrankheiten verdeckt trägt', ort: 'labor', stellplaetze: 1, amEi: true },
  erbfolgeAbakus: { id: 'erbfolgeAbakus', name: 'Erbfolge-Abakus', preis: 600, zeigt: 'mögliche Kinder einer Verpaarung', ort: 'labor', stellplaetze: 2, amEi: false },
  schierlampe: { id: 'schierlampe', name: 'Schierlampe', preis: 250, zeigt: 'Geschlecht, Lebenskraft und Element schon im Ei', ort: 'bruthaus', stellplaetze: 0, amEi: true },
  knochenleuchte: { id: 'knochenleuchte', name: 'Knochenleuchte', preis: 450, zeigt: 'das Potenzial eines Drachen', ort: 'labor', stellplaetze: 2, amEi: true },
  musterlinse: { id: 'musterlinse', name: 'Musterlinse', preis: 350, zeigt: 'die Gene für das Muster', ort: 'labor', stellplaetze: 1, amEi: true },
  skelettspiegel: { id: 'skelettspiegel', name: 'Skelettspiegel', preis: 400, zeigt: 'die Gene für Körperbau und Kopf, auch verdeckte', ort: 'labor', stellplaetze: 2, amEi: true },
  // 1.0-Ausbau (vorläufig, abzunehmen): insgesamt 14 Labor-Stellplätze für alle 9 Laborgeräte.
  elementarResonator: { id: 'elementarResonator', name: 'Elementar-Resonator', preis: 400, zeigt: 'die Gene für Element und Drüse', ort: 'labor', stellplaetze: 1, amEi: true },
  gemuetspendel: { id: 'gemuetspendel', name: 'Gemütspendel', preis: 350, zeigt: 'die Gene für das Wesen', ort: 'labor', stellplaetze: 1, amEi: true },
};

/** Loci, die das Pigmentprisma zeigt. */
export const PIGMENT_LOCI = ['HUE', 'SAT', 'MEL', 'ALB', 'IRI'] as const;
/** Loci, die die Musterlinse zeigt. */
export const MUSTER_LOCI = ['PAT', 'PSCALE', 'PCONT'] as const;
/** Loci, die der Skelettspiegel zeigt (Bauplan und Kopf). */
export const SKELETT_LOCI = ['LIMB', 'WING', 'WSPAN', 'WSHAPE', 'BODY', 'DORS', 'TAIL', 'HEAD', 'HORN', 'SNOUT', 'CREST'] as const;
/** Loci, die der Elementar-Resonator zeigt (Element und Drüse). */
export const ELEMENT_LOCI = ['ELEM', 'GLAND'] as const;
/** Loci, die das Gemütspendel zeigt (Wesens-Gene). */
export const WESEN_LOCI = ['AGGR', 'INT', 'HIRN', 'CALM', 'BRAVE', 'AMBI'] as const;

/** Welche Loci ein Gerät als Genotyp zeigt (Knochenleuchte und Blutprobenkasten zeigen Anlagen bzw. Trägerstatus). */
export const GERAET_LOCI: Readonly<Partial<Record<GeraetId, readonly LocusId[]>>> = {
  pigmentprisma: PIGMENT_LOCI,
  musterlinse: MUSTER_LOCI,
  skelettspiegel: SKELETT_LOCI,
  elementarResonator: ELEMENT_LOCI,
  gemuetspendel: WESEN_LOCI,
};

export interface FachgebietDef {
  readonly name: string;
  /** Gerätebereiche, die diese Fachkraft abdeckt (ein Wissenschaftler kann mehrere Bereiche vereinen). */
  readonly deckt: readonly GeraetId[];
  /** Grammatikalisch fertiger Gerätetext (z. B. „der Messstand“, „Pigmentprisma und Musterlinse“). */
  readonly geraetText: string;
  /** Dauerhafter Gestüts-Vorteil neben den Laborgeräten (ADR 0037). */
  readonly dauerBonusText: string;
}

/** Dauerhafte Vorteile anwesender Wissenschaftler neben den Laborgeräten (ADR 0037; eine Wahrheit). */
export const WISSENSCHAFTLER_BONUS = {
  /** Talentspäher: beschleunigt das Training aller Drachen (+10 %). */
  talentspaeherTraining: 1.1,
  /** Tierärztin: beschleunigt die wöchentliche Erholung (+25 %); Schonungskürzung steht in `BLESSUR.tieraerztinKuerzung`. */
  tieraerztinErholung: 1.25,
  /** Farbkundler: hebt jede Woche Glanz und Präsentation aller Stalldrachen. */
  farbkundlerGlanz: 0.04,
  farbkundlerPraesentation: 0.02,
  /** Anatomin: stärkt die Vitalität neuer Gelege (+6 %) und halbiert Endgrößen-Verluste bei leichtem Mangel. */
  anatominEiVitalitaet: 0.06,
  anatominMangelFaktor: 0.5,
} as const;

/** Was ein Wissenschaftler abdeckt (entspricht einem oder mehreren Geräten) und sein dauerhafter Gestüts-Vorteil. */
export const FACHGEBIETE = {
  talentspaeher: {
    name: 'Talentspäher', deckt: ['messstand'], geraetText: 'der Messstand',
    dauerBonusText: 'Beschleunigt das Training um 10 %.',
  },
  tieraerztin: {
    name: 'Tierärztin', deckt: ['blutprobenkasten'], geraetText: 'der Blutprobenkasten',
    dauerBonusText: 'Verkürzt Schonung nach Blessuren auf 2 Wochen und beschleunigt die Erholung.',
  },
  farbkundler: {
    name: 'Farbkundler', deckt: ['pigmentprisma', 'musterlinse'], geraetText: 'das Pigmentprisma und die Musterlinse',
    dauerBonusText: 'Hebt jede Woche Glanz und Präsentation aller Stalldrachen.',
  },
  anatomin: {
    name: 'Anatomin', deckt: ['skelettspiegel', 'knochenleuchte'], geraetText: 'der Skelettspiegel und die Knochenleuchte',
    dauerBonusText: 'Stärkt die Lebenskraft neuer Gelege und schützt Jungtiere im Wachstum.',
  },
} as const satisfies Readonly<Record<WissenschaftlerFach, FachgebietDef>>;

/** Breite der Spannen bzw. Sicherheit (Genotyp) je Wissenschaftler-Stufe (Stufe 3 = exakt). */
export const SPANNE_JE_STUFE: Readonly<Record<number, { readonly attribut: number; readonly traeger: number; readonly genotyp: number }>> = {
  1: { attribut: 24, traeger: 0.3, genotyp: 0.7 },
  2: { attribut: 10, traeger: 0.12, genotyp: 0.9 },
  3: { attribut: 0, traeger: 0, genotyp: 1 },
};

export interface PersonalKandidat {
  readonly id: string;
  readonly name: string;
  readonly rolle: 'coach' | 'wissenschaftler';
  readonly disziplin?: Disziplin | 'alle';
  readonly fach?: WissenschaftlerFach;
  readonly stufe: number;
  readonly gehalt: number;
  /** Einstellungsgebühr (Handgeld). */
  readonly handgeld: number;
}

/** Kennung und Name der festen Expeditions-Begleiterin (ADR 0037: gegen Expeditions-Honorar statt Dauergehalt). */
export const KUNDSCHAFTERIN_ID = 'kundschafterin-merle';
export const KUNDSCHAFTERIN_NAME = 'Kundschafterin Merle';

export const STALLBURSCHE: PersonalKandidat = {
  id: 'stallbursche', name: 'Stallbursche Jost', rolle: 'coach', disziplin: 'alle', stufe: 0, gehalt: 5, handgeld: 0,
};

/**
 * Gehälter (ADR 0014): Ein Coach der Stufe 3 (p ≈ 0,55 statt 0,40 beim Stallburschen) bringt einem umkämpften
 * Dorf-Starter etwa 25 Gold mehr Preisgeld je Start; mit zwei regelmäßigen Startern an acht Festtagen sind das
 * rund 400 Gold im Jahr – gut das Gehalt von 15 Gold je Woche (360 im Jahr). In höheren Ligen lohnt er mehr.
 *
 * Eine eigene Obergrenze je Person gibt es nicht (Auftraggeber 2026-12-26): Mit genug Zeit erreicht jeder die
 * Höchststufe seiner Rolle (`PERSONAL_HOECHSTSTUFE`). Wer mehr Handgeld und Gehalt kostet, fängt weiter oben an.
 */
export const PERSONAL_KANDIDATEN: readonly PersonalKandidat[] = [
  { id: 'flugjockey-wendel', name: 'Flugjockey Wendel', rolle: 'coach', disziplin: 'rennen', stufe: 3, gehalt: 15, handgeld: 100 },
  { id: 'flugjockey-ilka', name: 'Flugjockey Ilka', rolle: 'coach', disziplin: 'rennen', stufe: 6, gehalt: 30, handgeld: 300 },
  { id: 'handlerin-ammerland', name: 'Schau-Handlerin Helene Ammerland', rolle: 'coach', disziplin: 'schau', stufe: 3, gehalt: 15, handgeld: 100 },
  { id: 'schiessmeister-konrad', name: 'Schießmeister Konrad', rolle: 'coach', disziplin: 'zielschiessen', stufe: 3, gehalt: 15, handgeld: 100 },
  // Name vorläufig, abzunehmen.
  { id: 'arenameister-bruno', name: 'Arenameister Bruno', rolle: 'coach', disziplin: 'kampf', stufe: 3, gehalt: 15, handgeld: 100 },
  { id: 'talentspaeher-rudi', name: 'Talentspäher Rudi', rolle: 'wissenschaftler', fach: 'talentspaeher', stufe: 1, gehalt: 6, handgeld: 30 },
  { id: 'talentspaeherin-marga', name: 'Talentspäherin Marga', rolle: 'wissenschaftler', fach: 'talentspaeher', stufe: 3, gehalt: 16, handgeld: 140 },
  { id: 'tieraerztin-hella', name: 'Tierärztin Hella', rolle: 'wissenschaftler', fach: 'tieraerztin', stufe: 2, gehalt: 10, handgeld: 70 },
  // 1.0-Fachleute (Namen und Werte vorläufig, abzunehmen).
  { id: 'farbkundler-lorenz', name: 'Farbkundler Lorenz', rolle: 'wissenschaftler', fach: 'farbkundler', stufe: 2, gehalt: 11, handgeld: 80 },
  { id: 'anatomin-verena', name: 'Anatomin Verena', rolle: 'wissenschaftler', fach: 'anatomin', stufe: 2, gehalt: 12, handgeld: 90 },
];

/** Höchste Stufe je Rolle; jede angestellte Person kann sie erreichen (Auftraggeber 2026-12-26). */
export const PERSONAL_HOECHSTSTUFE = {
  coach: 10,
  wissenschaftler: 3,
} as const satisfies Readonly<Record<PersonalKandidat['rolle'], number>>;

/**
 * Erfahrung des Personals im Alltag (Spieltest 2, Nr. 32; abgenommen 2026-12-26):
 * - Coaches sammeln `jeStart` bei jedem geführten Start und `jeLehrauftrag` je abgeschlossenem Lehrauftrag; alle
 *   `coachJeStufe` Punkte steigt ihr Können um 1 (bis `PERSONAL_HOECHSTSTUFE`).
 * - Wissenschaftler sammeln `jeWoche` je anwesender Woche im Gestüt; alle `wissenschaftlerJeStufe` Punkte steigt ihre
 *   Stufe um 1 (bis `PERSONAL_HOECHSTSTUFE`).
 */
export const PERSONAL_ENTWICKLUNG = {
  jeStart: 1,
  jeLehrauftrag: 4,
  coachJeStufe: 12,
  jeWoche: 1,
  wissenschaftlerJeStufe: 36,
} as const;

/**
 * Fortbildung gegen Gold (Spieltest 2, Nr. 32; abgenommen 2026-12-26): Die angestellte Person fehlt `wochen` Wochen und
 * kehrt eine Stufe stärker zurück. Grundpreis = `preisBasis + stufe · preisJeStufe`, nach dem Grad (`preisNachGrad`).
 * Das Gehalt läuft weiter und steigt nach dem Aufstieg nicht (Treue lohnt sich).
 */
export const FORTBILDUNG = {
  coach: { preisBasis: 160, preisJeStufe: 40, wochen: 4 },
  wissenschaftler: { preisBasis: 100, preisJeStufe: 50, wochen: 4 },
} as const satisfies Readonly<Record<PersonalKandidat['rolle'], { readonly preisBasis: number; readonly preisJeStufe: number; readonly wochen: number }>>;

/**
 * Personal im Wettbewerb (ADR 0014): p-Verteilung mit Erwartung 0,40 + 0,05 · Skill (Stallbursche mit Skill 0:
 * 0,40; Skill 10: 0,90), die Streuung sinkt mit dem Skill.
 */
export const COACH = {
  pBasis: 0.4,
  pJeSkill: 0.05,
  streuungBasis: 0.2,
  streuungJeSkill: 0.015,
  streuungMin: 0.05,
} as const;

export const MARKT = {
  /**
   * Marktwert = Grundwert · (Sockel + Qualität) · …: Seit die Qualität die Standardtreue am Idealstandard misst
   * (typisches Wildtier ≈ 0,52 statt 0,70), hält der Sockel 0,68 (vorher 0,5) das Preisniveau typischer Tiere.
   */
  qualitaetSockel: 0.68,
  /** Grundwert je Art; Mischlinge (keine Art ≥ 75 %) erhalten `mischling`. */
  grundwert: { glutdrache: 320, wyvern: 300, funkendrache: 260, lindwurm: 300, himmelsdrache: 360, mischling: 220 } satisfies Readonly<Record<ArtId | 'mischling', number>>,
  phase: { schluepfling: 0.35, jungdrache: 0.55, halbstarker: 0.8, adult: 1, alt: 0.5 } as Readonly<Record<Lebensphase, number>>,
  /** Händleraufschlag beim Ankauf. */
  aufschlag: 1.3,
  wildfangRabatt: 0.8,
  jeZertifikat: 0.1,
  krankFaktor: 0.6,
  jeTitel: 0.2,
  maxTitelBonus: 1,
  /** So viele Wochen nach dem Kauf zahlt die Händlerin nicht mehr, als sie selbst verlangt hat (kein Gewinn durch Weiterverkauf). */
  rueckkaufWochen: 12,
  /** Sättigung steigt je Verkauf einer Art und erholt sich wöchentlich. */
  saettigungJeVerkauf: 0.1,
  saettigungMax: 0.6,
  saettigungErholung: 0.02,
  /** Ruf durch Verkäufe: mittelmäßige Tiere („Vermehrer“) kosten Ruf, gute bringen Ruf. */
  qualitaetSchlecht: 0.5,
  qualitaetGut: 0.62,
  /** Angebot: alle n Wochen neu, Größe je Jahreszeit. */
  auffrischenAlleWochen: 3,
  angebotGroesse: { fruehling: 4, sommer: 3, herbst: 4, winter: 3 } satisfies Readonly<Record<Jahreszeit, number>>,
  /** Ei-Abgabe an den Verband: Anteil am Grundwert der Art, + je Titel der Eltern (höchstens `eiTitelMax`). */
  eiFaktor: 0.15,
  eiJeTitel: 0.1,
  eiTitelMax: 0.5,
  /**
   * Ausgebildete Drachen: + Anteil bei voller Erfahrung im Mittel über die `erfahrungsDisziplinen` erfahrensten
   * Disziplinen. Seit dem Kampf (vierte Disziplin) zählen die drei besten, damit ein Drache ohne Kampferfahrung nicht
   * billiger wird.
   */
  erfahrungsBonus: 0.1,
  erfahrungsDisziplinen: 3,
} as const;

/** Gemeinsame Startwerte für Wildfänge (Händler und Expeditionen). */
export const WILDFANG = {
  kennzeichenPraefix: 'WF',
  bindung: 10,
  trainiertMarkt: 0.05,
  trainiertExpedition: 0,
  erfahrung: 0,
} as const;
