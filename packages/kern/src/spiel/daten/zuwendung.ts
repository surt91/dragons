/**
 * Zuwendung je Jahreszeit (ADR 0013, ADR 0022, ADR 0037): besondere Tage und Techniken.
 * Die Schwerpunkte selbst stehen in `daten/drachenleben.ts` (`SCHWERPUNKTE_JE_JAHRESZEIT`, `TAETIGKEITEN`).
 *
 * Seit ADR 0037 (Paket B): Die 12 Basiswert-Übungstechniken sowie Schauvorbereitung und Brutpflege als besondere Tage
 * entfallen. Im Spiel stehen die 5 Meistertechniken (über Coaches an Anlagen der Stufe 2) und die 3 dauerhaften
 * Kampftechniken (besondere Tage, wirken in jedem Kampf – Liga und K. o.).
 */
import type { Disziplin, Rennklasse } from '../typen.ts';
import { type Handhabung, KAMPF_TECHNIK } from './minispiele.ts';

/** Besondere Tage je Jahreszeit; nicht genutzte verfallen am Ende der Jahreszeit. */
export const BESONDERE_TAGE = {
  jeJahreszeit: 3,
} as const;

// ---------------------------------------------------------------- Techniken

/** Anwendungsfall einer Technik: Disziplin und (bei Renntechniken) Rennklasse. */
export interface TechnikAnwendung {
  readonly disziplin: Disziplin;
  /** Nur in dieser Rennklasse; lernen kann sie nur, wer dort startet. */
  readonly rennklasse?: Rennklasse;
}

/**
 * Wie eine Technik gelernt wird (ADR 0022):
 * - `uebung`: an besonderen Tagen („Technik üben“), `TECHNIK.tage` Tage, mit einem Mentor weniger.
 * - `lehrauftrag`: Meistertechnik; ein Coach der Disziplin lehrt sie nebenher (`LEHRAUFTRAG`), sobald die Anlage der
 *   Disziplin mindestens `anlagenstufe` hat.
 */
export type TechnikLernweg =
  | {
    readonly weg: 'uebung';
    /** Sätze für einen Übungstag (Platzhalter wie bei den Ausflügen, siehe `AUSFLUG_PLATZHALTER`); der Reihe nach je Fortschritt. */
    readonly uebung: readonly [string, string, string];
  }
  | {
    readonly weg: 'lehrauftrag';
    readonly anlagenstufe: number;
    /** Satz, wenn der Drache die Technik beherrscht (Platzhalter wie bei den Ausflügen, dazu `{coach}`). */
    readonly gelernt: string;
  };

/** Was eine gelernte Technik in ihrem Anwendungsfall bewirkt: ein sichtbarer Stellwert der Handhabung im Minispiel. */
export interface TechnikWirkungDef {
  readonly art: 'handhabung';
  readonly handhabung: Partial<Handhabung>;
  /** Was man im Minispiel merkt, kurz (z. B. „Ein Schnellstoß kostet weniger Kraft.“). */
  readonly text: string;
}

export interface TechnikDef {
  readonly id: string;
  readonly name: string;
  readonly anwendung: TechnikAnwendung;
  /** Wo sie wirkt, in Worten (z. B. „jedem Kampf“). */
  readonly anwendungText: string;
  readonly beschreibung: string;
  readonly lernweg: TechnikLernweg;
  readonly wirkung: TechnikWirkungDef;
}

/** Dauerhafte Kampftechnik: an besonderen Tagen gelernt, wirkt in jedem Kampf (Liga & K. o.) auf die Kraftkosten. */
function kampfGeuebt(
  def: Omit<TechnikDef, 'lernweg' | 'wirkung'>, uebung: readonly [string, string, string], handhabung: Partial<Handhabung>, text: string,
): TechnikDef {
  return { ...def, lernweg: { weg: 'uebung', uebung }, wirkung: { art: 'handhabung', handhabung, text } };
}

/**
 * Wirkung der Meistertechniken auf die Handhabung (ADR 0022). Vorläufig, abzunehmen im Spieltest: spürbar, aber kein
 * Muss (Langzeit-Probe in `design/balancing.md`).
 */
export const MEISTERTECHNIK = {
  /** Flugrennen: Der Windschatten zieht so viel schneller als der Schrittmacher; der Drache rückt dicht an ihn heran. */
  sog: 1.08,
  /** Bodenrennen: Ein Schnellstoß kostet nur diesen Anteil der Energie. */
  sprintKosten: 0.8,
  /** Zielschießen: Die volle Ladung hält so viel länger, die Hand wird dabei langsamer unruhig. */
  haltezeit: 1.6,
  /** Schau („Großer Auftritt“, ADR 0037): Die Korridor-Obergrenze steigt spürbar (+6 Prozentpunkte). */
  korridorO: 0.06,
  /** Anlagenstufe, ab der ein Coach die Meistertechnik lehrt. */
  anlagenstufe: 2,
} as const;

/**
 * Lehrauftrag (ADR 0022): Ein Coach lehrt einem Drachen nebenher eine Meistertechnik, ohne besondere Tage. Er lehrt
 * einen Drachen zur Zeit. Vorläufig, abzunehmen.
 */
export const LEHRAUFTRAG = {
  /** Wochen bis zur gelernten Technik: eine Jahreszeit. */
  wochen: 6,
} as const;

/**
 * Die 3 dauerhaften Kampftechniken (besondere Tage, wirken in jedem Kampf) und die 5 Meistertechniken (Lehrauftrag
 * eines Coaches an Anlagen der Stufe 2, ADR 0022, ADR 0037). Bereits gespeicherte ältere Übungstechnik-IDs werden
 * beim Laden still ignoriert.
 */
export const TECHNIKEN: Readonly<Record<string, TechnikDef>> = {
  rammstoss: kampfGeuebt({
    id: 'rammstoss', name: 'Rammstoß', anwendung: { disziplin: 'kampf' }, anwendungText: 'jedem Kampf',
    beschreibung: 'Tief ansetzen und mit der Schulter schieben statt mit dem ganzen Leib.',
  }, [
    '{name} stemmt sich gegen den Strohballen. Er wackelt, aber {name} pustet schon nach dem dritten Stoß.',
    '{name} setzt tiefer an und schiebt den Ballen bis an den Zaun, ohne außer Atem zu kommen.',
    '{name} rammt den Ballen mit der Schulter quer über den Platz und schnaubt nur einmal. Der Rammstoß sitzt.',
  ], { vorstossKosten: KAMPF_TECHNIK.vorstossKosten }, 'Ein Vorstoß kostet 0,5 Kraftpunkte weniger.'),
  kurzerAtem: kampfGeuebt({
    id: 'kurzerAtem', name: 'Kurzer Atem', anwendung: { disziplin: 'kampf' }, anwendungText: 'jedem Kampf',
    beschreibung: 'Den Odem in einem kurzen, harten Stoß speien statt in einem langen Strahl.',
  }, [
    '{name} speit einen langen Strahl auf die Steinplatte und ist danach ganz heiser.',
    '{name} bricht den Strahl schon kürzer ab. Die Platte glüht trotzdem.',
    '{name} speit einen kurzen, heißen Stoß, und die Platte springt. Der Kurze Atem sitzt.',
  ], { odemKosten: KAMPF_TECHNIK.odemKosten }, 'Ein Odem kostet 0,5 Kraftpunkte weniger.'),
  schweiffinte: kampfGeuebt({
    id: 'schweiffinte', name: 'Schweiffinte', anwendung: { disziplin: 'kampf' }, anwendungText: 'jedem Kampf',
    beschreibung: 'Mit dem Schweif nach links zeigen und nach rechts wegtauchen.',
  }, [
    '{name} soll dem Besen ausweichen und stolpert über den eigenen Schweif.',
    '{name} tänzelt schon zur Seite, bevor der Besen kommt. Nur der Schweif wird noch erwischt.',
    '{name} zeigt mit dem Schweif links, taucht rechts weg und schnappt sich das Band am Besen. Die Schweiffinte sitzt.',
  ], { ausweichenKosten: KAMPF_TECHNIK.ausweichenKosten }, 'Ausweichen kostet 0,5 Kraftpunkte weniger.'),
  // ---- Meistertechniken (ADR 0022): ein Coach lehrt sie an der Anlage der Stufe 2; sie wirken auf die Handhabung.
  grosserAuftritt: {
    id: 'grosserAuftritt', name: 'Großer Auftritt', anwendung: { disziplin: 'schau' }, anwendungText: 'jeder Schau',
    beschreibung: 'Den Ring ganz für sich einnehmen, damit jede gelungene Geste beim Richter ankommt.',
    lernweg: {
      weg: 'lehrauftrag', anlagenstufe: MEISTERTECHNIK.anlagenstufe,
      gelernt: '{name} schreitet in den Ring, als gehöre er {ihm}. {coach} nickt zufrieden: Der Große Auftritt sitzt.',
    },
    wirkung: { art: 'handhabung', handhabung: { korridorO: MEISTERTECHNIK.korridorO }, text: 'Eine gute Vorführung bringt mehr Richterpunkte.' },
  },
  sogflug: {
    id: 'sogflug', name: 'Sogflug', anwendung: { disziplin: 'rennen', rennklasse: 'flug' }, anwendungText: 'Zeitrennen im Flug',
    beschreibung: 'Sich vom Sog des Schrittmachers bis dicht an seinen Schwanz ziehen lassen (wirkt nicht in Proben oder im Feldrennen).',
    lernweg: {
      weg: 'lehrauftrag', anlagenstufe: MEISTERTECHNIK.anlagenstufe,
      gelernt: '{name} hängt sich hinter den Schrittmacher und lässt sich ziehen. {coach} lacht: Der Sogflug sitzt.',
    },
    wirkung: { art: 'handhabung', handhabung: { sog: MEISTERTECHNIK.sog }, text: 'Im Windschatten rückt er dicht an den Schrittmacher heran; in Proben fliegt keiner mit.' },
  },
  langerAtem: {
    id: 'langerAtem', name: 'Langer Atem', anwendung: { disziplin: 'rennen', rennklasse: 'boden' }, anwendungText: 'jedem Bodenrennen',
    beschreibung: 'Die Kraft so einteilen, dass sie für einen Schnellstoß mehr reicht.',
    lernweg: {
      weg: 'lehrauftrag', anlagenstufe: MEISTERTECHNIK.anlagenstufe,
      gelernt: '{name} stößt am Hang dreimal vor und atmet kaum schneller. {coach} ist zufrieden: Der Lange Atem sitzt.',
    },
    wirkung: { art: 'handhabung', handhabung: { sprintKosten: MEISTERTECHNIK.sprintKosten }, text: 'Ein Schnellstoß kostet weniger Kraft.' },
  },
  langeGlut: {
    id: 'langeGlut', name: 'Lange Glut', anwendung: { disziplin: 'zielschiessen' }, anwendungText: 'jedem Zielschießen',
    beschreibung: 'Die volle Ladung im Schlund halten, ohne dass die Hand unruhig wird.',
    lernweg: {
      weg: 'lehrauftrag', anlagenstufe: MEISTERTECHNIK.anlagenstufe,
      gelernt: '{name} hält die Glut, bis {coach} das Zeichen gibt, und trifft die Mitte. Die Lange Glut sitzt.',
    },
    wirkung: { art: 'handhabung', handhabung: { haltezeit: MEISTERTECHNIK.haltezeit }, text: 'Die volle Ladung hält länger, die Hand bleibt dabei ruhiger.' },
  },
  ruhigesAuge: {
    id: 'ruhigesAuge', name: 'Ruhiges Auge', anwendung: { disziplin: 'kampf' }, anwendungText: 'jedem Kampf',
    beschreibung: 'Den Gegner ansehen, nicht seinen Körper, und erkennen, was er wirklich vorhat.',
    lernweg: {
      weg: 'lehrauftrag', anlagenstufe: MEISTERTECHNIK.anlagenstufe,
      gelernt: '{name} sieht {coach} in die Augen und weicht dem Hieb aus, bevor er kommt. Das Ruhige Auge sitzt.',
    },
    wirkung: { art: 'handhabung', handhabung: { ruhigesAuge: KAMPF_TECHNIK.ruhigesAuge }, text: 'Einmal je Kampf zeigt es, was der Gegner wirklich vorhat.' },
  },
};

export const TECHNIK = {
  /** Übungstage bis zur gelernten Technik (ein Tag bringt ein Drittel des Wegs). */
  tage: 3,
  /** Übungstage, wenn ein älterer Ruheständler des Gestüts die Technik beherrscht und als Mentor hilft (ADR 0022). */
  tageMitMentor: 2,
  /** Höchstens so viele Techniken (gelernt oder begonnen) je Drache. */
  maxAktiv: 4,
  /** Erfahrung in der Disziplin je Übungstag (vor der Dämpfung zur Obergrenze). */
  erfahrung: 0.5,
  /** Erschöpfung je Übungstag. */
  erschoepfung: 0.03,
} as const;

/** Texte der besonderen Tage (Platzhalter wie bei den Ausflügen). */
export const TAG_TEXTE = {
  technik: { titel: '{name} übt: {technik}' },
} as const;
