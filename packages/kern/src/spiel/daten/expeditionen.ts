/**
 * Expeditionen (design/systeme/abenteuer.md; dass der Drache selbst geht, ist eine Auslegung des Auftrags für Teil 3 und
 * weicht vom Entwurf ab, in dem ein Expeditionsleiter zieht – vom Auftraggeber noch zu entscheiden, ADR 0025): Ein Drache
 * zieht für einige Wochen los, begleitet von der Kundschafterin, die unterwegs schreibt. Kein Minispiel: Der Spieler
 * plant (wohin, mit welchem Drachen, wie lange; die Ausrüstung des Gestüts ist dabei) und liest zur Halbzeit einen
 * Brief von unterwegs. Der Drache ist so lange weg. Scheitern ist möglich, aber nie endgültig.
 *
 * Eine Expedition ist ein Eintrag in `EXPEDITIONEN`. Wann sie gelingt, rechnet `expedition.ts` aus den Werten in
 * `EXPEDITION` und dem Eintrag (`probe`). Inhalte, Namen, Texte, Kosten und Schwellen hat der
 * Auftraggeber am 2026-12-26 abgenommen.
 */
import type { HortstueckId } from './hortstuecke.ts';
import type { ExpeditionsGuete, Lebensphase, Leistungsattribut } from '../typen.ts';
import type { GegenstandId, GeruechtId } from './abenteuer.ts';
import type { AusflugVoraussetzung, AusflugszielId, WesenZug } from './ausfluege.ts';
import type { SpielArt } from './arten.ts';
import type { GlueckId } from './gluecksbringer.ts';
import type { FundstueckId } from './trophaeenzimmer.ts';
import { KUNDSCHAFTERIN_NAME } from './wirtschaft.ts';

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
  /** Andenken für den Hort des Drachen (`HORTSTUECKE`, Lebensbuch). */
  readonly fundstueck?: HortstueckId;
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
 * Wie eine Expedition gelingt (verschlankt nach ADR 0037). Punkte = Mittel der Ausprägungen der zählenden Werte, dazu:
 * - je passendem Wesenszug `jeWesen`;
 * - je Woche über der kürzesten Dauer `jeWocheMehr` und für frühere Versuche `jeVersuch`, gedeckelt bei `maxVersuchsBonus`.
 * Die Chance ist `0,5 + (Punkte − Schwierigkeit) / spanne`, begrenzt auf `chance`. Einschätzung: „leicht“ ab
 * `leichtAb`, „machbar“ ab `machbarAb`, sonst „schwer“.
 *
 * Güte (aus derselben Zufallszahl z, gelungen heißt z < Chance c): glänzend, wenn z < c · `glaenzendAnteil`,
 * knapp, wenn z ≥ c · (1 − `knappAnteil`), sonst gelungen. Knapp kostet `knappErschoepfung` mehr und
 * bringt die halbe Bindung; glänzend bringt `glaenzendBindung` mehr und die Zugabe der Expedition.
 */
export const EXPEDITION = {
  jeWesen: 8,
  glaenzendAnteil: 0.35,
  knappAnteil: 0.2,
  knappErschoepfung: 0.1,
  glaenzendBindung: 2,
  jeWocheMehr: 8,
  jeVersuch: 4,
  maxVersuchsBonus: 4,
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
  /** Feste Expeditions-Begleiterin (Honorar in den Expeditionskosten enthalten, ADR 0037). */
  absender: KUNDSCHAFTERIN_NAME,
  gruss: 'Herzlich, von unterwegs',
} as const;

/** Die Expeditionen. */
export const EXPEDITIONEN = {
  nordklippen: {
    name: 'Die Nordklippen', region: 'kueste',
    beschreibung: 'Steile Klippen nördlich der Bucht, wo die Seevögel nisten und man am Seil klettert.',
    bekannt: [{ art: 'abgeschlossen', szene: 'wrack-ebbe' }],
    braucht: ['seil', 'proviant'], reiten: false, wochen: [2, 3], kosten: 40,
    probe: { werte: ['ausdauer', 'wendigkeit'], wesen: ['mutig', 'neugierig'], schwierigkeit: 36 },
    unterwegs: 'Wir sind an den Nordklippen. {name} klettert sicherer als ich und hält mir das Seil. Die Seevögel kreischen uns an, aber wir finden schon einen Weg nach oben.',
    erfolg: {
      text: 'Oben in einem verlassenen Nest lag ein zerbrochener Schlüssel und daneben ein roter Stein. {name} hat beides entdeckt. Ein Fischer erzählte uns von Kristallhöhlen hinter dem Bergsee.',
      bindung: 3, gegenstaende: ['bruchschluessel', 'rohgranat'], geruecht: 'kristallhoehlen',
    },
    glanz: { text: 'Auf dem Rückweg fanden wir in einer Fischerhütte ein Sturmglas, und der Fischer schenkte es uns.', gluecksbringer: 'sturmglas' },
    misserfolg: 'Der Seesturm hat uns die Klippen verwehrt, die Seile waren glatt wie Eis. {name} ist erschöpft, aber heil – beim nächsten Mal warten wir ruhigeres Wetter ab.',
  },
  kristallhoehlen: {
    name: 'Die Kristallhöhlen', region: 'bergsee',
    beschreibung: 'Höhlen hinter dem Bergsee, in denen Kristalle wachsen und ohne Licht niemand weit kommt.',
    bekannt: [{ art: 'geruecht', geruecht: 'kristallhoehlen' }],
    braucht: ['laterne', 'proviant'], reiten: false, wochen: [2, 3], kosten: 50,
    probe: { werte: ['ausdauer', 'konstitution'], wesen: ['mutig', 'gelassen'], schwierigkeit: 38 },
    unterwegs: 'Hinter dem Bergsee führt ein Gang tief in den Fels. Die Laterne macht die Wände funkeln. {name} geht voran und brummt leise, wenn es eng wird.',
    erfolg: {
      text: 'Im letzten Gewölbe lag ein Bergkristall, rund und klar wie eine Linse. {name} hat ihn aus dem Wasser gefischt. Ein Hirte am See erzählte von wilden Wyvern auf den Nebelinseln.',
      bindung: 3, gegenstaende: ['glaslinse'], geruecht: 'wildweiden',
    },
    glanz: { text: 'Ein Splitter vom Höhlenkristall glomm noch lange in der Tasche. {name} will ihn nicht mehr hergeben.', gluecksbringer: 'kristallsplitter' },
    misserfolg: 'Ein Gang lag unter losem Geröll, da drehe ich lieber um, als ein Tier zu riskieren. {name} braucht Ruhe, doch ich habe den Nebenstollen schon markiert.',
  },
  himmelsgletscher: {
    name: 'Der Himmelsgletscher', region: 'wolkenkamm',
    beschreibung: 'Ein Gletscher hinter dem Wolkenkamm, nur im Flug und mit einem guten Glas zu finden.',
    bekannt: [{ art: 'geruecht', geruecht: 'gletscher' }],
    braucht: ['fernrohr', 'proviant', 'seil'], reiten: true, wochen: [3, 4], kosten: 60,
    probe: { werte: ['ausdauer', 'geschwindigkeit', 'konstitution'], wesen: ['mutig', 'ehrgeizig'], schwierigkeit: 42 },
    unterwegs: 'Mit dem Fernrohr sehen wir den Weg über den Gletscher. {name} fliegt ruhig durch die kalte Luft, ich sitze warm zwischen den Flügeln.',
    erfolg: {
      text: 'Ganz oben, wo das Eis blau wird, wuchs eine Blüte aus Eis. {name} hat sie vorsichtig gelöst. Sie schmilzt nicht.',
      bindung: 4, besonderesFundstueck: 'gletscherkristall',
    },
    glanz: { text: 'Am Rand des Gletschers lag eine Schuppe aus blauem Eis. {name} hat sie für den Hort mitgenommen.', fundstueck: 'eisschuppe' },
    misserfolg: 'Dichter Nebel lag über dem blauen Eis, ohne Sicht fliegt niemand über Spalten. {name} trägt mich sicher heim – mit klarer Luft holen wir das nach.',
  },
  // Muster eines Wildfangs (Wunsch des Auftraggebers vom 2026-11-17: „Wildfänge zu fangen kann auch einen Drachen
  // benötigen“): einmalig; ein junger wilder Wyvern kommt mit, scheu wie die Wildfänge des Händlers.
  wildweiden: {
    name: 'Die wilden Weiden', region: 'nebelinseln',
    beschreibung: 'Grasige Inseln hinter dem Nebel, auf denen wilde Wyvern ihre Jungen großziehen.',
    bekannt: [{ art: 'geruecht', geruecht: 'wildweiden' }],
    braucht: ['seil', 'proviant'], reiten: true, wochen: [3, 4], kosten: 120,
    probe: { werte: ['geschwindigkeit', 'staerke', 'ausdauer'], wesen: ['mutig', 'gelassen'], schwierigkeit: 40 },
    unterwegs: 'Auf den Weiden grasen wilde Wyvern. {name} legt sich ruhig ins Gras, und ein Junges kommt neugierig näher. Ich glaube, es folgt uns bald.',
    erfolg: {
      text: 'Der junge Wyvern ist uns bis zur Klippe gefolgt und flog an der Seite von {name} mit uns heim. Noch ist er scheu, aber an {name} hält er sich.',
      bindung: 3, wildfang: { art: 'wyvern', alterWochen: 18 },
    },
    glanz: { text: 'Am Abend tanzten die Wyvern im Wind. {name} hat eine Feder ihres Kamms gefunden.', fundstueck: 'wyvernfeder' },
    misserfolg: 'Die Herde hat uns früh gewittert und wich aufs offene Meer aus. {name} ist müde vom weiten Flug, doch die Inseln laufen uns nicht davon.',
  },
} as const satisfies Readonly<Record<string, ExpeditionDef>>;
export type ExpeditionId = keyof typeof EXPEDITIONEN;
export const EXPEDITION_IDS = Object.keys(EXPEDITIONEN) as readonly ExpeditionId[];

/** Sperrgründe und kurze Zustände (design/oberflaeche/texte-und-hilfen.md). */
export const EXPEDITION_TEXTE = {
  unbekannt: 'Diese Expedition kennt ihr noch nicht.',
  gelungen: 'Diese Expedition ist schon gelungen.',
  keineBekannt: 'Ihr kennt noch keine Expedition.',
  alleGelungen: 'Alle bekannten Expeditionen sind gelungen.',
  schonUnterwegs: 'Dorthin ist schon jemand unterwegs.',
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
  brief: 'Ein Brief von unterwegs: {name} auf der Expedition „{expedition}“.',
  gelungenZeile: '{name} ist zurück: Die Expedition „{expedition}“ ist gelungen.',
  misslungenZeile: '{name} ist zurück und musste umkehren, ein neuer Versuch geht später.',
  nurImFlug: 'Nur im Flug: {grund}',
  geholfen: 'Geholfen hat: {liste}',
  gefehlt: 'Es fehlte an: {liste}',
  ausgang: 'Ausgang: {guete}',
  neuImStall: 'Neu im Stall: {name}, ein Wildfang',
  gluecksbringer: 'Andenken für {wem}: {name}',
  hort: 'Für den Hort: {fundstueck}',
  neuerVersuch: 'Ein neuer Versuch geht später.',
} as const;

/** Woraus die Aussicht einer Expedition besteht (Aufschlüsselung in der Planung, Brief der Rückkehr; gestrafft nach ADR 0037). */
export type EinflussArt = 'werte' | 'wesen' | 'dauer' | 'versuche';

export const EINFLUSS_NAMEN = {
  werte: 'Werte', wesen: 'Wesen', dauer: 'mehr Zeit', versuche: 'frühere Versuche',
} as const satisfies Readonly<Record<EinflussArt, string>>;

/**
 * Wie die Planung einen Posten zeigt: als Wort (die Werte des Drachen, damit verborgene Ausprägungen verborgen bleiben)
 * oder als Punkte. Ein neuer Einfluss muss das hier entscheiden.
 */
export const EINFLUSS_ANZEIGE = {
  werte: 'wort', wesen: 'punkte', dauer: 'punkte', versuche: 'punkte',
} as const satisfies Readonly<Record<EinflussArt, 'wort' | 'punkte'>>;

/** Güte einer gelungenen Expedition in Worten. */
export const GUETE_NAMEN = {
  knapp: 'knapp gelungen', gelungen: 'gelungen', glaenzend: 'glänzend gelungen',
} as const satisfies Readonly<Record<ExpeditionsGuete, string>>;

/** Wie gut die zählenden Werte zur Schwierigkeit passen (Wort statt Zahl; die Werte selbst bleiben verborgen). */
export const WERTE_STUFEN = [
  { ab: 10, wort: 'stark' }, { ab: -8, wort: 'passend' }, { ab: -Infinity, wort: 'schwach' },
] as const;
