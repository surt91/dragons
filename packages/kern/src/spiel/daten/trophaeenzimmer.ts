/**
 * Trophäenzimmer (design/systeme/trophaeenzimmer.md, ADR 0023): Größen, Kataloge und Texte. Was „vorläufig“ heißt, hat
 * der Auftraggeber noch nicht abgenommen; die Werte stehen nur hier.
 */
import type { BriefArt, Liga } from '../typen.ts';

// ---------------------------------------------------------------- Raster

/** Breite und Höhe eines Stücks in Feldern bzw. Plätzen. */
export interface Groesse {
  readonly breite: number;
  readonly hoehe: number;
}

/** Spalten und Zeilen eines Rasters (Pokalschrank: Plätze je Fach und Fächer, oberstes Fach = Zeile 0). */
export interface Rastermass {
  readonly spalten: number;
  readonly zeilen: number;
}

// ---------------------------------------------------------------- Trophäen

/**
 * Form einer Trophäe: Pokal und Rosette (Stapel), Championpokal, Ligapokal (Erster der Kampfliga, ADR 0033), die
 * Trophäen der vier Meisterschaften (Turnierpokal ADR 0034, Rennpokal ADR 0042, Ehrenrosette und Schützenpokal ADR 0043),
 * Ehrenteller, gerahmte Urkunde.
 */
export const TROPHAEEN_ARTEN = ['pokal', 'rosette', 'championpokal', 'ligapokal', 'turnierpokal', 'rennpokal', 'ehrenrosette', 'schuetzenpokal', 'ehrenteller', 'urkunde'] as const;
export type TrophaeenArt = (typeof TROPHAEEN_ARTEN)[number];

/** Wie ein Stück an einem Wandplatz ausstellbar ist (Entscheidung 2026-11-25). */
export type Wandtauglich = 'nein' | 'auch' | 'nur';

/**
 * Was die Form für das Trophäenzimmer bedeutet:
 * - `grossAb`: ab welcher Liga das Stück groß ist; Stücke ohne Liga (Farbschlag) sind klein. Ein großes Stück
 *   ist größer als die anderen und passt im Pokalschrank nur ins oberste, doppelt hohe Fach (Auftraggeber, 2026-11-17),
 *   sonst auf einen Ehrenplatz. Die Größe gehört zum Stück, nicht zum Platz. Alles aus der Königlichen Liga ist groß
 *   (entschieden 2026-11-15); der Turnierpokal schon ab der Regionalliga (hochgewachsener Turnierpokal);
 *   der Championtitel ab der Regionalliga, gemessen an der niedrigsten Liga seiner Siege (Auftraggeber, 2026-12-11; vorher
 *   immer groß).
 * - `flach`: steht nicht im Pokalschrank und nicht in der Truhe. Die einzige flache Trophäe ist die Urkunde eines
 *   anerkannten Farbschlags; im Trophäenzimmer ist sie die Erinnerung „Zuchterfolg“ (vorläufig, abzunehmen).
 * - `wand`: ob Stücke dieser Form zusätzlich (`'auch'`) oder ausschließlich (`'nur'`) an einen Wandplatz passen.
 */
export const TROPHAEEN_FORM = {
  pokal: { grossAb: 'koeniglich', flach: false, wand: 'nein' },
  rosette: { grossAb: 'koeniglich', flach: false, wand: 'auch' },
  // Groß erst, wenn alle Siege des Titels mindestens in der Regionalliga errungen wurden (Auftraggeber, 2026-12-11).
  championpokal: { grossAb: 'regional', flach: false, wand: 'nein' },
  // Groß nur in der Königlichen Liga, wie alles von dort (vorläufig, abzunehmen).
  ligapokal: { grossAb: 'koeniglich', flach: false, wand: 'nein' },
  turnierpokal: { grossAb: 'regional', flach: false, wand: 'nein' },
  rennpokal: { grossAb: 'regional', flach: false, wand: 'nein' },
  ehrenrosette: { grossAb: 'regional', flach: false, wand: 'auch' },
  schuetzenpokal: { grossAb: 'regional', flach: false, wand: 'nein' },
  ehrenteller: { grossAb: 'koeniglich', flach: false, wand: 'auch' },
  urkunde: { grossAb: 'koeniglich', flach: true, wand: 'nein' },
} as const satisfies Readonly<Record<TrophaeenArt, { readonly grossAb: Liga; readonly flach: boolean; readonly wand: Wandtauglich }>>;

/**
 * Platzbedarf im Pokalschrank: ein Platz, große Stücke zwei Plätze breit (nur im obersten Fach, das doppelt so hoch ist
 * wie die anderen; die Höhe hat das Fach, nicht das Raster). Zwei Plätze, weil ein großer Pokal doppelt so hoch und
 * dabei knapp zwei Plätze breit gezeichnet wird (vorläufig, abzunehmen).
 */
export const TROPHAEEN_GROESSE = {
  klein: { breite: 1, hoehe: 1 },
  gross: { breite: 2, hoehe: 1 },
} as const satisfies Readonly<Record<'klein' | 'gross', Groesse>>;

// ---------------------------------------------------------------- Besondere Fundstücke

/** Seltenheitsstufen besonderer Fundstücke (entschieden 2026-11-15). */
export const SELTENHEITEN = ['ungewoehnlich', 'selten', 'kostbar', 'sagenhaft'] as const;
export type Seltenheit = (typeof SELTENHEITEN)[number];

/**
 * Name und Platzbedarf in der Vitrine je Stufe. Der Entwurf nennt „etwa 1×1, 1×2, 2×2, 2×3“; gelesen als Höhe × Breite
 * (Zeilen × Spalten), damit lange Stücke wie ein Horn liegen statt stehen (vorläufig, abzunehmen).
 */
export const SELTENHEIT = {
  ungewoehnlich: { name: 'ungewöhnlich', groesse: { breite: 1, hoehe: 1 } },
  selten: { name: 'selten', groesse: { breite: 2, hoehe: 1 } },
  kostbar: { name: 'kostbar', groesse: { breite: 2, hoehe: 2 } },
  sagenhaft: { name: 'sagenhaft', groesse: { breite: 3, hoehe: 2 } },
} as const satisfies Readonly<Record<Seltenheit, { readonly name: string; readonly groesse: Groesse }>>;

/** Woher ein besonderes Fundstück kommt (design/systeme/abenteuer.md, „Herkunft der Gegenstände“). */
export type FundstueckHerkunft = 'abenteuer' | 'schatzsuche' | 'expedition' | 'werkbank' | 'brief';

interface BannstueckDef {
  /** Nummer 1–7 der Bannstücke des Fahlen (ADR 0032). */
  readonly nr: number;
  /** Bild-Basis unter `trophaeenzimmer/` (ohne `-gebunden`/`-geloest`). */
  readonly bildBasis: string;
  /** Werkbank-Rezept, das dieses Bannstück löst (fehlt bei `immerGeloest`). */
  readonly loesungRezept?: string;
  /** Direkt als gelöst erhalten (Bannstück 7, fällt mit der Ruhe Grauschwinges). */
  readonly immerGeloest?: true;
  readonly geloestName?: string;
  readonly geloestBeschreibung?: string;
}

export interface FundstueckDef {
  readonly name: string;
  readonly seltenheit: Seltenheit;
  readonly beschreibung: string;
  readonly herkunft: FundstueckHerkunft;
  /** Ob das Fundstück auch (`'auch'`) oder ausschließlich (`'nur'`) an einen Wandplatz passt (fehlt = `'nein'`). */
  readonly wand?: Wandtauglich;
  /** Bannstück des Fahlen (ADR 0032): gebunden gefunden, über die Werkbank lösbar. */
  readonly bannstueck?: BannstueckDef;
}

/**
 * Katalog der besonderen Fundstücke: Sie gehören dem Gestüt und stehen in der Vitrine (Fundstücke für den Hort gehören
 * dem Drachen und stehen in `AUSFLUG_SZENEN`). Die Schätze der vier Schatzsuchen (`SCHATZSUCHEN`, je eine Stufe der
 * Seltenheit) sind vorläufig, Namen und Texte vom Auftraggeber abzunehmen. Das Horn bringt das Abenteuer am Wolkenkamm
 * (`ABENTEUER.wilddrachenhorn`), die Eisblume die Expedition zum Himmelsgletscher (`EXPEDITIONEN`, vorläufig).
 */
export const BESONDERE_FUNDSTUECKE = {
  wilddrachenhorn: {
    name: 'Horn eines uralten Wilddrachen',
    seltenheit: 'kostbar',
    beschreibung: 'Lang, gewunden und schwer wie ein Ast. Wer es fand, erzählt die Geschichte gern.',
    herkunft: 'abenteuer',
    wand: 'auch',
  },
  holzdrache: {
    name: 'Geschnitzter Holzdrache',
    seltenheit: 'ungewoehnlich',
    beschreibung: 'Eine Handspanne lang, aus Eichenholz, vom Rauch dunkel geworden. Die Köhlerin hat ihn geschnitzt.',
    herkunft: 'schatzsuche',
  },
  kompass: {
    name: 'Messingkompass des Kapitäns',
    seltenheit: 'selten',
    beschreibung: 'Grün angelaufen, im Deckel ein eingraviertes Schiff. Die Nadel zeigt noch immer nach Norden.',
    herkunft: 'schatzsuche',
  },
  reiterhelm: {
    name: 'Helm des letzten Drachenreiters',
    seltenheit: 'kostbar',
    beschreibung: 'Ein Helm mit Flügelkamm, verbeult und stolz. Auf der Stirn ein Drachenkopf wie auf den alten Münzen.',
    herkunft: 'schatzsuche',
  },
  nebelkrone: {
    name: 'Krone der Nebelkönigin',
    seltenheit: 'sagenhaft',
    beschreibung: 'Silber, leicht wie Glas, mit Steinen so blass wie Nebel am Morgen. Niemand weiß, wer die Königin war.',
    herkunft: 'schatzsuche',
  },
  // Teil 3 (vorläufig, abzunehmen): das Stück der Expedition zum Himmelsgletscher (`EXPEDITIONEN`).
  gletscherkristall: {
    name: 'Eisblume vom Himmelsgletscher',
    seltenheit: 'selten',
    beschreibung: 'Ein Kristall wie eine Blüte aus Eis. Er schmilzt nicht, auch nicht neben dem Ofen.',
    herkunft: 'expedition',
  },
  // Werkbank (ADR 0037 Paket E): der gefasste Granatring als Vitrinenschmuck.
  granatring: {
    name: 'Granatring',
    seltenheit: 'ungewoehnlich',
    beschreibung: 'Ein handgeschmiedeter Silberreif mit geschliffenem rotem Granat, an der eigenen Werkbank gefasst.',
    herkunft: 'werkbank',
  },
  // Lieferaufträge (ADR 0035, vorläufig, abzunehmen): kleine Andenken dankbarer Kunden für die Vitrine bzw. Wand.
  porzellandrache: {
    name: 'Porzellandrache der Gräfin',
    seltenheit: 'ungewoehnlich',
    beschreibung: 'Eine fein bemalte Figur aus weißem Porzellan mit vergoldeten Flügelspitzen.',
    herkunft: 'brief',
  },
  silberglocke: {
    name: 'Silberne Stallglocke',
    seltenheit: 'ungewoehnlich',
    beschreibung: 'Eine kleine Handglocke mit hellem Klang, geschenkt aus Dank für einen prächtigen Drachen.',
    herkunft: 'brief',
  },
  dankesschild: {
    name: 'Geschnitzter Dankesschild',
    seltenheit: 'selten',
    beschreibung: 'Ein kleines Eichenwappen mit geschnitztem Drachenkopf, als Zeichen der Freundschaft geschenkt.',
    herkunft: 'brief',
    wand: 'auch',
  },
  // L5 (Katalog-Abenteuer, Paket 1):
  posttasche: {
    name: 'Posttasche der ersten Drachenpost',
    seltenheit: 'ungewoehnlich',
    beschreibung: 'Eine derbe Ledertasche mit Messingschnallen und geprägtem Posthorn. Postmeister Fritz hat sie deinem Drachen geschenkt.',
    herkunft: 'abenteuer',
  },
  sternenstein: {
    name: 'Sternenstein',
    seltenheit: 'selten',
    beschreibung: 'Schwarz, kaum größer als eine Faust und schwerer, als er aussieht. Eiserne Nägel bleiben von selbst an ihm hängen.',
    herkunft: 'abenteuer',
  },
  // L4 Bannstücke des Fahlen (ADR 0032, vorläufig, abzunehmen): gebunden gefunden, über die Werkbank lösbar.
  bannstueckGlocke: {
    name: 'Stumme Glocke',
    seltenheit: 'kostbar',
    beschreibung: 'Eine alte Bronzeglocke ohne Klöppel aus der Burgkapelle. Selbst im Sommer bildet sich feiner Reif an ihrem Rand.',
    herkunft: 'abenteuer',
    bannstueck: {
      nr: 1,
      bildBasis: 'bannstueck-glocke',
      loesungRezept: 'glockenKloeppel',
      geloestName: 'Glocke der Burgkapelle',
      geloestBeschreibung: 'Mit dem neu geschmiedeten Klöppel hat sie wieder geläutet. Ihr Klang ist warm und klar. Der Frost ist verschwunden.',
    },
  },
  bannstueckLaterne: {
    name: 'Laterne mit kaltem Licht',
    seltenheit: 'kostbar',
    beschreibung: 'Eine alte Messing-Sturmlaterne vom Leuchtturm. Sie leuchtet blass und eisig, ohne einen Tropfen Öl.',
    herkunft: 'abenteuer',
    bannstueck: {
      nr: 2,
      bildBasis: 'bannstueck-laterne',
      loesungRezept: 'laterneEntzuenden',
      geloestName: 'Laterne mit warmem Licht',
      geloestBeschreibung: 'Durch den Odem deines Drachen ist das Eis geschmolzen. Nun brennt darin ruhig eine warme, goldene Flamme.',
    },
  },
  bannstueckWindharfe: {
    name: 'Windharfe vom Steinkreis',
    seltenheit: 'sagenhaft',
    beschreibung: 'Ein verwitterter Rahmen aus Treibholz und Messing mit gerissenen Saiten, die selbst bei Windstille leise klirren.',
    herkunft: 'abenteuer',
    bannstueck: {
      nr: 3,
      bildBasis: 'bannstueck-windharfe',
      loesungRezept: 'windharfeStimmen',
      geloestName: 'Gestimmte Windharfe',
      geloestBeschreibung: 'Sie hat neue, gestimmte Messingsaiten. Jetzt singt sie nur noch im echten Wind, klar, warm und friedlich.',
    },
  },
  // Skelettdrachen-Quest (ADR 0032, Entscheidung 2026-11-29): Bannstücke 4–7 für 1.0.
  bannstueckHandschuh: {
    name: 'Erstarrter Reiterhandschuh',
    seltenheit: 'kostbar',
    beschreibung: 'Ein schwerer Lederhandschuh des letzten Drachenreiters aus der Eisspalte am Bergsee, steif wie Stein vom Frost.',
    herkunft: 'abenteuer',
    bannstueck: {
      nr: 4,
      bildBasis: 'bannstueck-handschuh',
      loesungRezept: 'handschuhWaermen',
      geloestName: 'Geschmeidiger Reiterhandschuh',
      geloestBeschreibung: 'Im warmen Odem gewachst und geölt ist das alte Leder wieder weich und duftet nach Bienenwachs.',
    },
  },
  bannstueckNamensband: {
    name: 'Angelaufenes Namensband',
    seltenheit: 'kostbar',
    beschreibung: 'Ein verwittertes Lederband mit angelaufenem Messingschild aus dem stillen Wald. Der eingravierte Name liegt unter Reif und Grünspan.',
    herkunft: 'abenteuer',
    bannstueck: {
      nr: 5,
      bildBasis: 'bannstueck-namensband',
      loesungRezept: 'namensbandPolieren',
      geloestName: 'Namensband „Grauschwinge“',
      geloestBeschreibung: 'Blank poliert leuchtet der alte Name auf dem Messingschild: „Grauschwinge“. Ein Zeichen treuer Freundschaft.',
    },
  },
  bannstueckSteinei: {
    name: 'Eiskaltes Steinei',
    seltenheit: 'sagenhaft',
    beschreibung: 'Ein glatt geschliffenes Steinei vom Reifgrat des Wolkenkamms. Selbst in der Sonne bleibt es klirrend kalt.',
    herkunft: 'abenteuer',
    bannstueck: {
      nr: 6,
      bildBasis: 'bannstueck-steinei',
      loesungRezept: 'steineiWaermen',
      geloestName: 'Warmes Erinnerungs-Ei',
      geloestBeschreibung: 'In der Esse gewärmt bleibt der Stein nun angenehm warm wie ein geborgenes Nest.',
    },
  },
  bannstueckHolzkugel: {
    name: 'Holzkugel des Wächters',
    seltenheit: 'sagenhaft',
    beschreibung: 'Das allererste Hortstück des alten Wächters: eine Spielkugel aus altem Eichenholz, von Klauen glatt gerieben. Er hat sie freiwillig zurückgelassen, als er Ruhe fand.',
    herkunft: 'abenteuer',
    bannstueck: {
      nr: 7,
      bildBasis: 'bannstueck-holzkugel',
      immerGeloest: true,
    },
  },
} as const satisfies Readonly<Record<string, FundstueckDef>>;
export type FundstueckId = keyof typeof BESONDERE_FUNDSTUECKE;

/** Die Werkbank-Rezepte, die Bannstücke des Fahlen lösen (Nr. 1–6; das siebte fällt mit Grauschwinges Ruhe). */
export const BANNSTUECK_REZEPTE: readonly string[] = (Object.values(BESONDERE_FUNDSTUECKE) as FundstueckDef[])
  .flatMap((def) => (def.bannstueck?.loesungRezept ? [def.bannstueck.loesungRezept] : []));

/** Wie viele Bannstücke sich an der Werkbank lösen lassen (abgeleitet aus dem Katalog). */
export const LOESBARE_BANNSTUECKE: number = BANNSTUECK_REZEPTE.length;

// ---------------------------------------------------------------- Möbel

/** Möbel, auf oder in denen ein Stück ausgestellt wird; `ehrenplatz` ist ein Podest, `wandplatz` ein Platz an der Wand. */
export const AUSSTELLORTE = ['pokalschrank', 'vitrine', 'ehrenplatz', 'wandplatz'] as const;
export type Ausstellort = (typeof AUSSTELLORTE)[number];

/** Ausstellorte mit Raster, in die Stücke frei gestellt werden (eine Wahrheit für Kern und App). */
export const RASTER_ORTE = ['pokalschrank', 'vitrine'] as const satisfies readonly Ausstellort[];
export type Rasterort = (typeof RASTER_ORTE)[number];

/** Arten ausstellbarer Stücke (Gegenständliches). */
export type StueckArt = 'trophaee' | 'fundstueck';

/**
 * Was wohin darf (entschieden 2026-11-15, erweitert 2026-11-25): Pokalschrank nur Trophäen, Vitrine nur besondere
 * Fundstücke, Ehrenplatz (Podest) beide; Wandplätze nehmen alle wandtauglichen Stücke (`wand !== 'nein'`).
 */
export const AUSSTELLORT = {
  pokalschrank: { name: 'Pokalschrank', nimmt: { trophaee: true, fundstueck: false } },
  vitrine: { name: 'Vitrine', nimmt: { trophaee: false, fundstueck: true } },
  ehrenplatz: { name: 'Ehrenplatz', nimmt: { trophaee: true, fundstueck: true } },
  wandplatz: { name: 'Wandplatz', nimmt: { trophaee: true, fundstueck: true } },
} as const satisfies Readonly<Record<Ausstellort, {
  readonly name: string; readonly nimmt: Readonly<Record<StueckArt, boolean>>;
}>>;

/**
 * Größe von Pokalschrank und Vitrine, Zahl der Rahmen an der Erinnerungswand, Ehrenplätze und Wandplätze je
 * Ausbaustufe des Kontors (Index = Stufe − 1; so viele Einträge wie `GEBAEUDE.kontor.stufen`, ein Test prüft das).
 */
export const TROPHAEENZIMMER_STUFEN: readonly (Readonly<Record<Rasterort, Rastermass>> & {
  readonly rahmen: number;
  readonly ehrenplaetze: number;
  readonly wandplaetze: number;
})[] = [
  { pokalschrank: { spalten: 4, zeilen: 2 }, vitrine: { spalten: 4, zeilen: 2 }, rahmen: 4, ehrenplaetze: 1, wandplaetze: 2 },
  { pokalschrank: { spalten: 4, zeilen: 3 }, vitrine: { spalten: 5, zeilen: 3 }, rahmen: 6, ehrenplaetze: 2, wandplaetze: 3 },
  { pokalschrank: { spalten: 5, zeilen: 4 }, vitrine: { spalten: 6, zeilen: 4 }, rahmen: 8, ehrenplaetze: 4, wandplaetze: 5 },
];

// ---------------------------------------------------------------- Erinnerungswand

/** Die sechs Arten von Erinnerungen (entschieden 2026-11-15). Eine Gedenktafel ist das Bildnis eines verstorbenen Drachen. */
export const ERINNERUNGSARTEN = ['bildnis', 'moment', 'schleife', 'zuchterfolg', 'brief', 'jahresbild'] as const;
export type ErinnerungsArt = (typeof ERINNERUNGSARTEN)[number];

/** Namen der Arten; `malbar`: Die Malerin kann ein Gemälde davon machen, das das gezeichnete Bild ersetzt. */
export const ERINNERUNGSART = {
  bildnis: { name: 'Bildnis', malbar: true },
  moment: { name: 'Moment', malbar: true },
  schleife: { name: 'Erste Schleife', malbar: false },
  zuchterfolg: { name: 'Zuchterfolg', malbar: false },
  brief: { name: 'Brief', malbar: false },
  jahresbild: { name: 'Jahresbild', malbar: false },
} as const satisfies Readonly<Record<ErinnerungsArt, { readonly name: string; readonly malbar: boolean }>>;

/**
 * Welche Briefe sich aufbewahren und an der Erinnerungswand aufhängen lassen (ADR 0037): Halterbriefe, Urkunden,
 * Jahresehrungen, Abschiedsbriefe, Rivalenbriefe und persönliche Abenteuerbriefe.
 */
export const ERINNERUNGSWUERDIGER_BRIEF = {
  halterbrief: true,
  schlupfbrief: false, urkunde: true, ehrung: true, verband: false, einladung: false, abschied: true, zeitraum: false,
  mitteilung: false, bindungsmoment: false, unterwegs: false, rueckkehr: false,
  rivale: true,
  auftrag: false,
  deckanfrage: false,
  abenteuerbrief: true,
  ehreneinladung: true,
  besuch: false,
  atelier: false,
  vorhaben: true,
} as const satisfies Readonly<Record<BriefArt, boolean>>;

/**
 * - `briefeHoechstens`: so viele Briefe bewahrt der Schubladenschrank auf (aufgehängte mitgezählt); sie fallen nicht
 *   aus dem Poststapel. Höchstens die Hälfte von `POST_MAX` (Test). Vorläufig, abzunehmen.
 * - `erfolgeHoechstens`: so viele größte Siege nennt die große Ansicht einer Erinnerung mit Drachenbezug.
 */
export const ERINNERUNGSWAND = { briefeHoechstens: 24, erfolgeHoechstens: 3 } as const;

// ---------------------------------------------------------------- Wandstücke

/**
 * Woran ein Wandstück hängt; jede Bedingung wird aus vorhandenen Daten abgeleitet.
 * - `ersterKampfsieg`: der erste gewonnene Kampf eines eigenen Drachen (Ligakampf, Turnierkampf oder Kampf aus der Zeit
 *   der Rangliste).
 * - `standardtreue`: der erste im Gestüt geschlüpfte Drache, der als Erwachsener mindestens `ab` Prozent Standardtreue
 *   hat (`standardtreue`, wie in der Schau); verdient, sobald er erwachsen ist.
 */
export type WandstueckBedingung =
  | { readonly art: 'ersterMeistertitel' }
  | { readonly art: 'gruendung' }
  | { readonly art: 'ersterKampfsieg' }
  | { readonly art: 'standardtreue'; readonly ab: number };

/**
 * Wandstücke: Einzelstücke mit festem Platz im Raumbild (vorläufig, abzunehmen). Die Schwelle der Standardtreue liegt
 * deutlich über guten Gründern (55–65 %) und unter einer ganz durchgezüchteten Linie (design/systeme/wettbewerbe.md).
 */
export const WANDSTUECKE = {
  meisterurkunde: {
    name: 'Urkunde des ersten Meistertitels',
    beschreibung: 'Gerahmt über dem Pokalschrank: der erste Meistertitel des Gestüts.',
    bedingung: { art: 'ersterMeistertitel' },
  },
  // Die Gründungsurkunde (ADR 0031) hängt von Anfang an.
  gruendungsurkunde: {
    name: 'Gründungsurkunde',
    beschreibung: 'Gerahmt neben der Tür: die Urkunde, mit der das Gestüt gegründet wurde.',
    bedingung: { art: 'gruendung' },
  },
  schildUndSchwert: {
    name: 'Schild und Schwert',
    beschreibung: 'Über der Tür: Schild und Schwert für den ersten Sieg im Kampf.',
    bedingung: { art: 'ersterKampfsieg' },
  },
  standardtreue: {
    name: 'Urkunde für hohe Standardtreue',
    beschreibung: 'Gerahmt in der Ehrenhalle: die Urkunde für den ersten eigenen Drachen mit sehr hoher Standardtreue.',
    bedingung: { art: 'standardtreue', ab: 90 },
  },
} as const satisfies Readonly<Record<string, { readonly name: string; readonly beschreibung: string; readonly bedingung: WandstueckBedingung }>>;
export type WandstueckId = keyof typeof WANDSTUECKE;

// ---------------------------------------------------------------- Texte

/** Was der Erzähler bei der Preisverleihung sagt; an Festtagen wechselnd (`preisansage`). */
export const PREISANSAGE = {
  festtag: [
    'Der Applaus hallt über den ganzen Festplatz. Dein Gestüt wird nach vorn gerufen.',
    'Die Menge wird still, dann fällt der Name deines Gestüts. Der Preis gehört dir.',
    'Ein Tusch, ein Händedruck, und schon hältst du den Preis in den Händen.',
  ],
  champion: ['Drei Meisterschaften, und immer war es derselbe Drache. Dafür gibt es den höchsten Titel, den ein Drache tragen kann: Champion.'],
  ehrung: ['Das Zuchtjahr ist zu Ende, und die besten Gestüte werden geehrt. Deines ist dabei.'],
} as const satisfies Readonly<Record<string, readonly [string, ...string[]]>>;

/** Sperrgründe (kurz, ohne Regel-Erklärung, design/oberflaeche/texte-und-hilfen.md). */
export const TROPHAEENZIMMER_GRUENDE = {
  unbekannt: 'Dieses Stück gibt es nicht.',
  flach: 'Urkunden hängen an der Wand, nicht im Schrank.',
  falscherOrt: 'Trophäen stehen im Pokalschrank, Fundstücke in der Vitrine.',
  ausserhalb: 'Dort ist kein Platz für ein so großes Stück.',
  belegt: 'Dort steht schon etwas.',
  nurOben: 'Große Trophäen passen nur ins oberste Fach oder auf einen Ehrenplatz.',
  ehrenplatzBelegt: 'Auf diesem Ehrenplatz steht schon etwas.',
  ehrenplatzFehlt: 'Diesen Ehrenplatz gibt es nicht.',
  wandplatzBelegt: 'An diesem Wandplatz hängt schon etwas.',
  wandplatzFehlt: 'Diesen Wandplatz gibt es nicht.',
  nichtFuerWand: 'Dieses Stück gehört nicht an die Wand.',
  nurWand: 'Dieses Stück hängt nur an einem Wandplatz.',
  nichtAusgestellt: 'Das Stück liegt schon im Lager.',
  rahmenFehlt: 'Diesen Rahmen gibt es nicht.',
  rahmenBelegt: 'In diesem Rahmen hängt schon etwas.',
  rahmenLeer: 'In diesem Rahmen hängt nichts.',
  erinnerungFehlt: 'Diese Erinnerung gibt es nicht.',
  schubladeVoll: 'Im Schubladenschrank ist kein Platz für noch einen Brief.',
  briefHaengt: 'Der Brief hängt an der Wand.',
  briefNichtAufbewahrt: 'Dieser Brief liegt nicht im Schubladenschrank.',
  keinAbschied: 'Eine Gedenktafel gibt es nur für verstorbene Drachen des Gestüts.',
  tafelDa: 'Für diesen Drachen gibt es schon eine Gedenktafel.',
  nichtMalbar: 'Davon malt die Malerin kein Bild.',
} as const;
