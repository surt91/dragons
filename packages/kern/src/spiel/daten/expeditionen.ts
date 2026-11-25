/**
 * Expeditionen (design/systeme/abenteuer.md; dass der Drache selbst geht, ist eine Auslegung des Auftrags für Teil 3 und
 * weicht vom Entwurf ab, in dem ein Expeditionsleiter zieht – vom Auftraggeber noch zu entscheiden, ADR 0025): Ein Drache
 * zieht für einige Wochen los, begleitet von der Kundschafterin, die unterwegs schreibt. Kein Minispiel: Der Spieler
 * plant (wohin, mit welchem Drachen, wie lange; die Ausrüstung des Gestüts ist dabei) und liest zur Halbzeit einen
 * Brief von unterwegs. Der Drache ist so lange weg. Scheitern ist möglich, aber nie endgültig.
 *
 * Eine Expedition ist ein Eintrag in `EXPEDITIONEN`. Wann sie gelingt, rechnet `expedition.ts` aus den Werten in
 * `EXPEDITION` und dem Eintrag (`probe`). Inhalte, Namen, Texte, Kosten und Schwellen sind vorläufig und vom
 * Auftraggeber abzunehmen.
 */
import type { ExpeditionsGuete, Lebensphase, Leistungsattribut } from '../typen.ts';
import type { GegenstandId, GeruechtId } from './abenteuer.ts';
import type { AusflugVoraussetzung, AusflugszielId, WesenZug } from './ausfluege.ts';
import type { SpielArt } from './arten.ts';
import type { GlueckId } from './gluecksbringer.ts';
import type { FundstueckId } from './trophaeenzimmer.ts';
import { KUNDSCHAFTERIN_DEF } from './wirtschaft.ts';

/** Was eine gelungene Expedition bringt (außer Bindung und dem Eintrag im Lebensbuch, die jede bringt). */
export interface ExpeditionErfolgDef {
  /** Erzählung für den Brief der Rückkehr (`{name}` ist der Drache). */
  readonly text: string;
  readonly bindung: number;
  /** Gefundenes für das Gestüt (Herkunft „Fund“). */
  readonly gegenstaende?: readonly GegenstandId[];
  /** Ein Gerücht, das das Gestüt danach kennt. */
  readonly geruecht?: GeruechtId;
  /** Ein besonderes Fundstück für die Vitrine (gehört dem Gestüt, mit Vermerk des Finders). */
  readonly besonderesFundstueck?: FundstueckId;
  /** Ein Wildfang: Ein wildes Tier dieser Art und dieses Alters kommt mit ins Gestüt (braucht eine freie Box). */
  readonly wildfang?: { readonly art: SpielArt; readonly alterWochen: number };
}

/**
 * Zugabe bei glänzendem Ausgang: nie etwas, das eine Kette weiterbringt (kein Gerücht, kein Schlüssel), sondern ein
 * Andenken für den Hort, ein Glücksbringer und mehr Bindung. So muss niemand eine Expedition wiederholen.
 */
export interface ExpeditionZugabeDef {
  /** Satz, der im Brief der Rückkehr dazukommt. */
  readonly text: string;
  /** Andenken für den Hort des Drachen (Lebensbuch). */
  readonly fundstueck?: string;
  readonly gluecksbringer?: GlueckId;
}

export interface ExpeditionDef {
  readonly name: string;
  /** Seite im Abenteuerbuch und Ort auf der Karte im Kontor: das Ausflugsziel, hinter dem die Expedition beginnt. */
  readonly region: AusflugszielId;
  /** Kurzbeschreibung für die Planung (Zustand, ein Satz). */
  readonly beschreibung: string;
  /**
   * Was das Gestüt wissen muss, bevor es von der Expedition erfährt (Gerücht, abgeschlossene Szene): ohne das ist sie
   * unsichtbar (Kette, wie bei den Schatzsuchen).
   */
  readonly bekannt: readonly AusflugVoraussetzung[];
  /** Ausrüstung des Gestüts, ohne die niemand aufbricht (Schlüssel; das Abenteuerbuch nennt sie). */
  readonly braucht: readonly GegenstandId[];
  /** Nur reitend: ein erwachsener, flugfähiger Drache ab der Bindung „Verbunden“ (wie die Ziele im Flug). */
  readonly reiten: boolean;
  /** Wählbare Dauer in Wochen, kürzeste zuerst. Mehr Zeit macht es leichter. */
  readonly wochen: readonly [number, ...number[]];
  /** Lohn der Kundschafterin und Vorräte, in Gold beim Aufbruch. */
  readonly kosten: number;
  /** Wie schwer es ist: welche Werte zählen (Mittel der Ausprägungen), welche Wesenszüge helfen, die Schwierigkeit. */
  readonly probe: { readonly werte: readonly Leistungsattribut[]; readonly wesen: readonly WesenZug[]; readonly schwierigkeit: number };
  /** Brief von unterwegs (zur Halbzeit; `{name}` ist der Drache). */
  readonly unterwegs: string;
  readonly erfolg: ExpeditionErfolgDef;
  /** Zugabe bei glänzendem Ausgang. */
  readonly glanz: ExpeditionZugabeDef;
  /** Brief bei Misserfolg: Der Drache kehrt erschöpft um; man kann es später wieder versuchen. */
  readonly misserfolg: string;
}

/**
 * Wie eine Expedition gelingt (vorläufig, abzunehmen). Punkte = Mittel der Ausprägungen der zählenden Werte, dazu:
 * - je passendem Wesenszug `jeWesen`;
 * - Erfahrung des Drachen: je früherer Expedition `jeExpedition` (höchstens `expeditionenHoechstens` zählen), je
 *   `ausfluegeJePunkt` Ausflüge im Lebensbuch `jeAusflugsstufe` (höchstens `ausflugsstufenHoechstens`);
 * - die Kundschafterin: angestelltes Personal (`KUNDSCHAFTERIN_ID`, Stufe 1–3 durch Expeditionen und Fortbildung), je Stufe `jeKundschafterstufe`;
 * - Glücksbringer (`GLUECKSBRINGER`, begrenzt durch `GLUECK_GRENZEN`);
 * - je Woche über der kürzesten Dauer `jeWocheMehr` und je früherem Versuch dieser Expedition `jeVersuch`.
 * Die Chance ist `0,5 + (Punkte − Schwierigkeit) / spanne`, begrenzt auf `chance`. Einschätzung: „leicht“ ab
 * `leichtAb`, „machbar“ ab `machbarAb`, sonst „schwer“.
 *
 * Güte (aus derselben Zufallszahl z, gelungen heißt z < Chance c): glänzend, wenn z < c · (`glaenzendAnteil` +
 * Glücksbringer), knapp, wenn z ≥ c · (1 − `knappAnteil`), sonst gelungen. Knapp kostet `knappErschoepfung` mehr und
 * bringt die halbe Bindung; glänzend bringt `glaenzendBindung` mehr und die Zugabe der Expedition.
 */
export const EXPEDITION = {
  jeWesen: 8,
  jeExpedition: 4,
  expeditionenHoechstens: 3,
  ausfluegeJePunkt: 6,
  jeAusflugsstufe: 2,
  ausflugsstufenHoechstens: 2,
  jeKundschafterstufe: 3,
  kundschafterHoechsteStufe: KUNDSCHAFTERIN_DEF.maxStufe,
  glaenzendAnteil: 0.35,
  knappAnteil: 0.2,
  knappErschoepfung: 0.1,
  glaenzendBindung: 2,
  jeWocheMehr: 8,
  jeVersuch: 10,
  spanne: 40,
  chance: [0.15, 0.95] as readonly [number, number],
  leichtAb: 0.75,
  machbarAb: 0.45,
  /** Wer so erschöpft ist, bricht nicht auf (Erschöpfung 0–1). */
  erschoepftAb: 0.5,
  /** Erschöpfung nach der Rückkehr: gelungen bzw. umgekehrt. */
  erschoepfungErfolg: 0.15,
  erschoepfungMisserfolg: 0.35,
  /** Bindung bei Misserfolg (gemeinsam Erlebtes zählt auch). */
  bindungMisserfolg: 1,
  /** Ab diesen Lebensphasen kann ein Drache mit. */
  abPhasen: ['adult', 'alt'] as readonly Lebensphase[],
  /** Absender der Briefe, falls keine eingestellte Kundschafterin vorliegt (Fallback). */
  absender: KUNDSCHAFTERIN_DEF.name,
  gruss: 'Herzlich, von unterwegs',
} as const;

/** Die Expeditionen (vorläufig, abzunehmen). */
export const EXPEDITIONEN = {
  nordklippen: {
    name: 'Die Nordklippen', region: 'kueste',
    beschreibung: 'Steile Klippen nördlich der Bucht, wo die Seevögel nisten und man am Seil klettert.',
    bekannt: [{ art: 'abgeschlossen', szene: 'wrack-ebbe' }],
    braucht: ['seil', 'proviant'], reiten: false, wochen: [2, 3], kosten: 40,
    probe: { werte: ['ausdauer', 'wendigkeit'], wesen: ['mutig', 'neugierig'], schwierigkeit: 38 },
    unterwegs: 'Wir sind an den Nordklippen. {name} klettert sicherer als ich und hält mir das Seil. Die Seevögel kreischen uns an, aber wir finden schon einen Weg nach oben.',
    erfolg: {
      text: 'Oben in einem verlassenen Nest lag ein zerbrochener Schlüssel und daneben ein roter Stein. {name} hat beides entdeckt. Ein Fischer erzählte uns von Kristallhöhlen hinter dem Bergsee.',
      bindung: 3, gegenstaende: ['bruchschluessel', 'rohgranat'], geruecht: 'kristallhoehlen',
    },
    glanz: { text: 'Auf dem Rückweg fanden wir in einer Fischerhütte ein Sturmglas, und der Fischer schenkte es uns.', gluecksbringer: 'sturmglas' },
    misserfolg: 'Der Sturm hat uns von den Klippen getrieben. {name} ist müde, aber heil. Wir versuchen es ein andermal.',
  },
  kristallhoehlen: {
    name: 'Die Kristallhöhlen', region: 'bergsee',
    beschreibung: 'Höhlen hinter dem Bergsee, in denen Kristalle wachsen und ohne Licht niemand weit kommt.',
    bekannt: [{ art: 'geruecht', geruecht: 'kristallhoehlen' }],
    braucht: ['laterne', 'proviant'], reiten: false, wochen: [2, 3], kosten: 50,
    probe: { werte: ['ausdauer', 'konstitution'], wesen: ['mutig', 'gelassen'], schwierigkeit: 40 },
    unterwegs: 'Hinter dem Bergsee führt ein Gang tief in den Fels. Die Laterne macht die Wände funkeln. {name} geht voran und brummt leise, wenn es eng wird.',
    erfolg: {
      text: 'Im letzten Gewölbe lag ein Bergkristall, rund und klar wie eine Linse. {name} hat ihn aus dem Wasser gefischt. Ein Hirte am See erzählte von wilden Wyvern auf den Nebelinseln.',
      bindung: 3, gegenstaende: ['glaslinse'], geruecht: 'wildweiden',
    },
    glanz: { text: 'Ein Splitter vom Höhlenkristall glomm noch lange in der Tasche. {name} will ihn nicht mehr hergeben.', gluecksbringer: 'kristallsplitter' },
    misserfolg: 'Ein Gang ist eingestürzt, wir mussten umkehren. {name} ist erschöpft, aber heil. Wir versuchen es ein andermal.',
  },
  himmelsgletscher: {
    name: 'Der Himmelsgletscher', region: 'wolkenkamm',
    beschreibung: 'Ein Gletscher hinter dem Wolkenkamm, nur im Flug und mit einem guten Glas zu finden.',
    bekannt: [{ art: 'geruecht', geruecht: 'gletscher' }],
    braucht: ['fernrohr', 'proviant', 'seil'], reiten: true, wochen: [3, 4], kosten: 60,
    probe: { werte: ['ausdauer', 'geschwindigkeit', 'konstitution'], wesen: ['mutig', 'ehrgeizig'], schwierigkeit: 44 },
    unterwegs: 'Mit dem Fernrohr sehen wir den Weg über den Gletscher. {name} fliegt ruhig durch die kalte Luft, ich sitze warm zwischen den Flügeln.',
    erfolg: {
      text: 'Ganz oben, wo das Eis blau wird, wuchs eine Blüte aus Eis. {name} hat sie vorsichtig gelöst. Sie schmilzt nicht.',
      bindung: 4, besonderesFundstueck: 'gletscherkristall',
    },
    glanz: { text: 'Am Rand des Gletschers lag eine Schuppe aus blauem Eis. {name} hat sie für den Hort mitgenommen.', fundstueck: 'eine Schuppe aus blauem Eis vom Himmelsgletscher' },
    misserfolg: 'Nebel lag über dem Gletscher, wir fanden den Weg nicht. {name} ist erschöpft, aber heil. Wir versuchen es ein andermal.',
  },
  // Muster eines Wildfangs (Wunsch des Auftraggebers vom 2026-11-17: „Wildfänge zu fangen kann auch einen Drachen
  // benötigen“): einmalig; ein junger wilder Wyvern kommt mit, scheu wie die Wildfänge des Händlers.
  wildweiden: {
    name: 'Die wilden Weiden', region: 'nebelinseln',
    beschreibung: 'Grasige Inseln hinter dem Nebel, auf denen wilde Wyvern ihre Jungen großziehen.',
    bekannt: [{ art: 'geruecht', geruecht: 'wildweiden' }],
    braucht: ['seil', 'proviant'], reiten: true, wochen: [3, 4], kosten: 120,
    probe: { werte: ['geschwindigkeit', 'staerke', 'ausdauer'], wesen: ['mutig', 'gelassen'], schwierigkeit: 42 },
    unterwegs: 'Auf den Weiden grasen wilde Wyvern. {name} legt sich ruhig ins Gras, und ein Junges kommt neugierig näher. Ich glaube, es folgt uns bald.',
    erfolg: {
      text: 'Das junge Wyvern ist uns bis zum Boot gefolgt und kam mit. Es ist noch scheu, aber an {name} hält es sich.',
      bindung: 3, wildfang: { art: 'wyvern', alterWochen: 18 },
    },
    glanz: { text: 'Am Abend tanzten die Wyvern im Wind. {name} hat eine Feder ihres Kamms gefunden.', fundstueck: 'eine Kammfeder eines wilden Wyvern' },
    misserfolg: 'Die wilden Wyvern sind vor uns aufs Meer geflohen. {name} ist erschöpft, aber heil. Wir versuchen es ein andermal.',
  },
} as const satisfies Readonly<Record<string, ExpeditionDef>>;
export type ExpeditionId = keyof typeof EXPEDITIONEN;
export const EXPEDITION_IDS = Object.keys(EXPEDITIONEN) as readonly ExpeditionId[];

/** Sperrgründe und kurze Zustände (design/oberflaeche/texte-und-hilfen.md). */
export const EXPEDITION_TEXTE = {
  unbekannt: 'Diese Expedition kennt ihr noch nicht.',
  gelungen: 'Diese Expedition ist schon gelungen.',
  schonUnterwegs: 'Dorthin ist schon jemand unterwegs.',
  keineKundschafterin: `Stelle zuerst ${KUNDSCHAFTERIN_DEF.name} in der Gesindebörse ein.`,
  kundschafterinFortbildung: '{name} ist gerade auf Fortbildung.',
  falscheDauer: 'Diese Dauer passt nicht zur Expedition.',
  nichtEigen: 'Der Drache gehört nicht zum Gestüt.',
  keinDrache: 'Kein Drache im Stall.',
  keineBox: 'Für einen Wildfang braucht es eine freie Box.',
  ruhestand: '{name} genießt den Ruhestand.',
  zuJung: '{name} ist noch zu jung für eine Expedition.',
  erschoepft: '{name} ist zu erschöpft für eine Expedition.',
  genannt: '{name} ist für einen Wettbewerb angemeldet.',
  lehrauftrag: '{name} lernt gerade bei einem Coach.',
  ausflug: '{name} ist gerade auf einem Ausflug.',
  fehlt: 'Dafür fehlt euch: {fehlt}.',
  zuWenigGeld: 'Dafür reicht das Geld nicht.',
  unterwegs: '{name} ist auf Expedition.',
  zurueck: 'Zurück in Woche {woche}.',
  aufbruch: '{name} bricht zur Expedition „{expedition}“ auf.',
  brief: 'Ein Brief von unterwegs: {name} an der Expedition „{expedition}“.',
  gelungenZeile: '{name} ist zurück: Die Expedition „{expedition}“ ist gelungen.',
  misslungenZeile: '{name} ist zurück und musste umkehren, ein neuer Versuch geht später.',
  nurImFlug: 'Nur im Flug: {grund}',
  geholfen: 'Geholfen hat: {liste}',
  gefehlt: 'Es fehlte an: {liste}',
  ausgang: 'Ausgang: {guete}',
  neuImStall: 'Neu im Stall: {name}, ein Wildfang',
  gluecksbringer: 'Glücksbringer für {wem}: {name}',
  hort: 'Für den Hort: {fundstueck}',
  neuerVersuch: 'Ein neuer Versuch geht später.',
} as const;

/** Woraus die Aussicht einer Expedition besteht (Aufschlüsselung in der Planung, Brief der Rückkehr). */
export type EinflussArt = 'werte' | 'wesen' | 'erfahrung' | 'kundschafterin' | 'gluecksbringer' | 'dauer' | 'versuche';

export const EINFLUSS_NAMEN = {
  werte: 'Werte', wesen: 'Wesen', erfahrung: 'Erfahrung', kundschafterin: 'Kundschafterin', gluecksbringer: 'Glücksbringer',
  dauer: 'mehr Zeit', versuche: 'frühere Versuche',
} as const satisfies Readonly<Record<EinflussArt, string>>;

/**
 * Wie die Planung einen Posten zeigt: als Wort (die Werte des Drachen, damit verborgene Ausprägungen verborgen bleiben)
 * oder als Punkte. Ein neuer Einfluss muss das hier entscheiden.
 */
export const EINFLUSS_ANZEIGE = {
  werte: 'wort', wesen: 'punkte', erfahrung: 'punkte', kundschafterin: 'punkte', gluecksbringer: 'punkte', dauer: 'punkte', versuche: 'punkte',
} as const satisfies Readonly<Record<EinflussArt, 'wort' | 'punkte'>>;

/** Güte einer gelungenen Expedition in Worten. */
export const GUETE_NAMEN = {
  knapp: 'knapp gelungen', gelungen: 'gelungen', glaenzend: 'glänzend gelungen',
} as const satisfies Readonly<Record<ExpeditionsGuete, string>>;

/** Wie gut die zählenden Werte zur Schwierigkeit passen (Wort statt Zahl; die Werte selbst bleiben verborgen). */
export const WERTE_STUFEN = [
  { ab: 10, wort: 'stark' }, { ab: -8, wort: 'passend' }, { ab: -Infinity, wort: 'schwach' },
] as const;
