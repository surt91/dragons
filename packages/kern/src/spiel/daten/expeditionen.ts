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
import type { ExpeditionsGuete, Jahreszeit, Lebensphase, Leistungsattribut, ReiseAntwort } from '../typen.ts';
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

/** Die erzählenden Texte einer Expedition, die je Jahreszeit anders lauten können. */
export interface ExpeditionFassung {
  readonly beschreibung: string;
  readonly unterwegs: string;
  /** Statt `erfolg.text`. */
  readonly erfolg: string;
  readonly misserfolg: string;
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
  /**
   * Was Merle zur Halbzeit fragt und was auf den beiden Knöpfen steht (ADR 0071, Wirkung: `REISE_ANTWORTEN`). Gilt zu
   * jeder Jahreszeit.
   */
  readonly frage: { readonly text: string; readonly antworten: Readonly<Record<ReiseAntwort, string>> };
  readonly erfolg: ExpeditionErfolgDef;
  /** Zugabe bei glänzendem Ausgang. */
  readonly glanz: ExpeditionZugabeDef;
  /** Brief bei Misserfolg: Der Drache kehrt erschöpft um; man kann es später wieder versuchen. */
  readonly misserfolg: string;
  /**
   * Eigene Fassungen, wo ein Text zu einer Jahreszeit nicht passt (`expeditionsTexte`). Der Spieler startet die Reise
   * selbst und zu jeder Zeit; eine Sperre wie bei den Ausflügen gibt es deshalb nicht (Auftraggeber, 2026-12-31).
   */
  readonly jeJahreszeit?: Readonly<Partial<Record<Jahreszeit, Partial<ExpeditionFassung>>>>;
  /**
   * Wildfang-Reise (ADR 0051): geht immer wieder, auch nachdem sie gelungen ist. Dafür gelten die Regeln in
   * `WILDFANGREISE` (bekannt nach, Pause, Training, keine Hilfe durch frühere Versuche). Fehlt = einmalig.
   */
  readonly wiederholbar?: true;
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

/** Was eine Antwort auf Merles Frage zur Halbzeit bewirkt (ADR 0071). Ohne Antwort bleibt alles wie geplant. */
export interface ReiseAntwortDef {
  /** So viele Wochen kommt der Drache später zurück. */
  readonly wochen: number;
  /** Punkte auf die Aussicht (wie in `EXPEDITION`). */
  readonly punkte: number;
  /** Ersetzt `EXPEDITION.glaenzendAnteil`. */
  readonly glaenzendAnteil: number;
  /** Folge in Worten, unter dem Knopf. */
  readonly folge: string;
  /** Wie der Posten im Brief der Rückkehr heißt („Vorsicht (…)“). */
  readonly posten: string;
  /** Satz im Brief der Rückkehr. */
  readonly rueckkehr: { readonly gelungen: string; readonly misslungen: string };
}

/**
 * Die Antworten, in der Reihenfolge der Knöpfe. Die Woche mehr zählt halb so viel wie eine von Anfang an geplante
 * (`jeWocheMehr`), sonst wäre es immer klüger, kurz zu planen und später zu verlängern.
 */
export const REISE_ANTWORTEN = {
  zeit: {
    wochen: 1, punkte: 4, glaenzendAnteil: EXPEDITION.glaenzendAnteil, folge: 'Eine Woche länger, gelingt eher.', posten: 'Zeit gelassen',
    rueckkehr: { gelungen: 'Die Woche mehr hat sich gelohnt.', misslungen: 'Die Woche mehr hat diesmal nicht gereicht.' },
  },
  wagnis: {
    wochen: 0, punkte: -4, glaenzendAnteil: 0.6, folge: 'Gelingt seltener, glänzt öfter.', posten: 'gewagt',
    rueckkehr: { gelungen: 'Das Wagnis hat sich gelohnt.', misslungen: 'Diesmal war der kühnere Weg der falsche.' },
  },
} as const satisfies Readonly<Record<ReiseAntwort, ReiseAntwortDef>>;
export const REISE_ANTWORT_IDS = Object.keys(REISE_ANTWORTEN) as readonly ReiseAntwort[];

/** Die Expeditionen. */
export const EXPEDITIONEN = {
  nordklippen: {
    name: 'Die Nordklippen', region: 'kueste',
    beschreibung: 'Steile Klippen nördlich der Bucht, wo die Seevögel nisten und man am Seil klettert.',
    bekannt: [{ art: 'abgeschlossen', szene: 'wrack-ebbe' }],
    braucht: ['seil', 'proviant'], reiten: false, wochen: [2, 3], kosten: 40,
    probe: { werte: ['ausdauer', 'wendigkeit'], wesen: ['mutig', 'neugierig'], schwierigkeit: 36 },
    unterwegs: 'Wir sind an den Nordklippen. {name} klettert sicherer als ich und hält mir das Seil. Die Seevögel kreischen uns an, aber wir finden schon einen Weg nach oben.',
    frage: {
      text: 'Es gibt einen langen Weg außen herum und einen kurzen durch die Wand. Welchen nehmen wir?',
      antworten: { zeit: 'Geht außen herum', wagnis: 'Nehmt die Wand' },
    },
    erfolg: {
      text: 'Oben in einem verlassenen Nest lag ein zerbrochener Schlüssel und daneben ein roter Stein. {name} hat beides entdeckt. Ein Fischer erzählte uns von Kristallhöhlen hinter dem Bergsee.',
      bindung: 3, gegenstaende: ['bruchschluessel', 'rohgranat'], geruecht: 'kristallhoehlen',
    },
    glanz: { text: 'Auf dem Rückweg fanden wir in einer Fischerhütte ein Sturmglas, und der Fischer schenkte es uns.', gluecksbringer: 'sturmglas' },
    misserfolg: 'Der Seesturm ließ uns nicht an die Klippen. Die Seile waren glatt wie Eis. {name} ist erschöpft, aber heil. Beim nächsten Mal warten wir ruhigeres Wetter ab.',
  },
  kristallhoehlen: {
    name: 'Die Kristallhöhlen', region: 'bergsee',
    beschreibung: 'Höhlen hinter dem Bergsee, in denen Kristalle wachsen und ohne Licht niemand weit kommt.',
    bekannt: [{ art: 'geruecht', geruecht: 'kristallhoehlen' }],
    braucht: ['laterne', 'proviant'], reiten: false, wochen: [2, 3], kosten: 50,
    probe: { werte: ['ausdauer', 'konstitution'], wesen: ['mutig', 'gelassen'], schwierigkeit: 38 },
    unterwegs: 'Hinter dem Bergsee führt ein Gang tief in den Fels. Die Laterne macht die Wände funkeln. {name} geht voran und brummt leise, wenn es eng wird.',
    frage: {
      text: 'Hier teilt sich der Gang. Links ist es breit, rechts zieht es kalt aus der Tiefe. Was meinst du?',
      antworten: { zeit: 'Bleibt im breiten Gang', wagnis: 'Folgt dem Luftzug' },
    },
    erfolg: {
      text: 'Im letzten Gewölbe lag ein Bergkristall, rund und klar wie eine Linse. {name} hat ihn aus dem Wasser gefischt. Ein Hirte am See erzählte von wilden Wyvern auf den Nebelinseln.',
      bindung: 3, gegenstaende: ['glaslinse'], geruecht: 'wildweiden',
    },
    glanz: { text: 'Ein Splitter vom Höhlenkristall glomm noch lange in der Tasche. {name} will ihn nicht mehr hergeben.', gluecksbringer: 'kristallsplitter' },
    misserfolg: 'Ein Gang lag unter losem Geröll. Da drehe ich lieber um, als ein Tier zu riskieren. {name} braucht Ruhe, doch ich habe den Nebenstollen schon markiert.',
  },
  himmelsgletscher: {
    name: 'Der Himmelsgletscher', region: 'wolkenkamm',
    beschreibung: 'Ein Gletscher hinter dem Wolkenkamm, nur im Flug und mit einem guten Glas zu finden.',
    bekannt: [{ art: 'geruecht', geruecht: 'gletscher' }],
    braucht: ['fernrohr', 'proviant', 'seil'], reiten: true, wochen: [3, 4], kosten: 60,
    probe: { werte: ['ausdauer', 'geschwindigkeit', 'konstitution'], wesen: ['mutig', 'ehrgeizig'], schwierigkeit: 42 },
    unterwegs: 'Mit dem Fernrohr sehen wir den Weg über den Gletscher. {name} fliegt ruhig durch die kalte Luft, und ich sitze warm zwischen den Flügeln.',
    frage: {
      text: 'Wir können auf ruhigen Wind warten oder gleich über den Grat fliegen. Wie eilig hast du es?',
      antworten: { zeit: 'Wartet auf ruhigen Wind', wagnis: 'Fliegt über den Grat' },
    },
    erfolg: {
      text: 'Ganz oben, wo das Eis blau wird, wuchs eine Blüte aus Eis. {name} hat sie vorsichtig gelöst. Sie schmilzt nicht.',
      bindung: 4, besonderesFundstueck: 'gletscherkristall',
    },
    glanz: { text: 'Am Rand des Gletschers lag eine Schuppe aus blauem Eis. {name} hat sie für den Hort mitgenommen.', fundstueck: 'eisschuppe' },
    misserfolg: 'Dichter Nebel lag über dem blauen Eis. Ohne Sicht fliegt niemand über Spalten. {name} trägt mich sicher heim. Bei klarer Luft holen wir das nach.',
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
    frage: {
      text: 'Das Junge traut sich noch nicht ganz heran. Warten wir, oder gehen wir ihm entgegen?',
      antworten: { zeit: 'Lasst es kommen', wagnis: 'Geht ihm entgegen' },
    },
    erfolg: {
      text: 'Der junge Wyvern ist uns bis zur Klippe gefolgt und flog an der Seite von {name|deinem Drachen} mit uns heim. Noch ist er scheu, aber an {name} hält er sich.',
      bindung: 3, wildfang: { art: 'wyvern', alterWochen: 18 },
    },
    glanz: { text: 'Am Abend tanzten die Wyvern im Wind. {name} hat eine Feder ihres Kamms gefunden.', fundstueck: 'wyvernfeder' },
    misserfolg: 'Die Herde hat uns früh gewittert und wich aufs offene Meer aus. {name} ist müde vom weiten Flug, doch die Inseln laufen uns nicht davon.',
    jeJahreszeit: {
      winter: {
        beschreibung: 'Verschneite Inseln hinter dem Nebel, auf denen wilde Wyvern mit ihren Jungen überwintern.',
        unterwegs: 'Auf den verschneiten Weiden scharren wilde Wyvern nach Futter. {name} legt sich ruhig in den Schnee, und ein Junges kommt neugierig näher. Ich glaube, es folgt uns bald.',
      },
    },
  },
  // Wildfang-Reisen (ADR 0051): je Art eine Region, wiederholbar nach `WILDFANGREISE`. Die Kosten liegen über dem
  // höchsten Goldlohn eines Lieferauftrags (Test), damit ein Wildfang auch dort keinen Gewinn bringt.
  funkenlichtung: {
    name: 'Die Funkenlichtung', region: 'wald', wiederholbar: true,
    beschreibung: 'Eine Lichtung tief im Wald, wo wilde Funkendrachen zwischen Blüten schlafen.',
    bekannt: [], braucht: ['seil', 'proviant'], reiten: false, wochen: [4, 5], kosten: 800,
    probe: { werte: ['wendigkeit', 'ausdauer'], wesen: ['neugierig', 'vorsichtig'], schwierigkeit: 50 },
    unterwegs: 'Abends glimmt es hier zwischen den Zweigen, und niemand bleibt lange sitzen. {name} liegt ganz still im Farn. Ein Funkendrache hat uns heute zum ersten Mal aus der Nähe angesehen.',
    frage: {
      text: 'Ein Tier hält sich abseits, das schönste von allen. Bleiben wir bei der Gruppe, oder versuchen wir es dort?',
      antworten: { zeit: 'Bleibt bei der Gruppe', wagnis: 'Versucht es abseits' },
    },
    erfolg: {
      text: 'Er kam in der Dämmerung und fraß neben {name|deinem Drachen} aus derselben Schale. Am Morgen lief er uns nach, immer drei Bäume hinter uns. Noch traut er keiner Hand.',
      bindung: 3, wildfang: { art: 'funkendrache', alterWochen: 18 },
    },
    glanz: { text: 'So eine Zeichnung habe ich an der Lichtung noch nie gesehen. Schau ihn dir in Ruhe an.' },
    misserfolg: 'Ein Gewitter hat die Lichtung leer gefegt, und danach blieb jeder Zweig dunkel. {name} hat lange mit mir gewartet. Wir geben dem Wald jetzt Ruhe.',
    jeJahreszeit: {
      herbst: { beschreibung: 'Eine Lichtung tief im Wald, wo wilde Funkendrachen im bunten Laub schlafen.' },
      winter: {
        beschreibung: 'Eine verschneite Lichtung tief im Wald, wo wilde Funkendrachen dicht aneinander schlafen.',
        unterwegs: 'Abends glimmt es hier zwischen den kahlen Zweigen, und niemand bleibt lange sitzen. {name} liegt ganz still im Schnee, ich weniger still daneben. Ein Funkendrache hat uns heute zum ersten Mal aus der Nähe angesehen.',
        misserfolg: 'Ein Schneesturm hat die Lichtung leer gefegt, und danach blieb jeder Zweig dunkel. {name} hat lange mit mir gewartet. Wir geben dem Wald jetzt Ruhe.',
      },
    },
  },
  glutkluefte: {
    name: 'Die Glutklüfte', region: 'ruinen', wiederholbar: true,
    beschreibung: 'Warme Felsspalten hinter den Ruinen, in denen wilde Glutdrachen hausen.',
    bekannt: [], braucht: ['seil', 'proviant'], reiten: false, wochen: [4, 5], kosten: 800,
    probe: { werte: ['staerke', 'ausdauer'], wesen: ['mutig', 'gelassen'], schwierigkeit: 52 },
    unterwegs: 'Der Fels ist hier so warm, dass mein Tee nicht kalt wird. {name} hat sich einem alten Glutdrachen gezeigt und ist keinen Schritt gewichen. Seitdem dürfen wir bleiben.',
    frage: {
      text: 'Weiter unten schlafen noch andere. Warten wir hier oben, oder steigen wir hinab?',
      antworten: { zeit: 'Wartet oben', wagnis: 'Steigt hinab' },
    },
    erfolg: {
      text: 'Ein junger Glutdrache hat sich mit {name|deinem Drachen} im Schieben gemessen, einen ganzen Nachmittag lang. Danach trottete er hinter uns her. Er knurrt noch, wenn ich näher komme.',
      bindung: 3, wildfang: { art: 'glutdrache', alterWochen: 18 },
    },
    glanz: { text: 'Die Alten der Klüfte sehen anders aus als er. In ihm steckt etwas Seltenes.' },
    misserfolg: 'Die Klüfte rauchten stärker als sonst, und die Herde zog tiefer in den Berg. Dorthin folge ich niemandem. {name} ist rußig und müde, aber heil.',
    jeJahreszeit: {
      winter: {
        beschreibung: 'Warme Felsspalten hinter den Ruinen, in denen wilde Glutdrachen hausen und kein Schnee liegen bleibt.',
        unterwegs: 'Ringsum liegt Schnee, doch der Fels ist so warm, dass mein Tee nicht kalt wird. {name} hat sich einem alten Glutdrachen gezeigt und ist keinen Schritt gewichen. Seitdem dürfen wir bleiben.',
      },
    },
  },
  ferneWeiden: {
    name: 'Die fernen Weiden', region: 'nebelinseln', wiederholbar: true,
    beschreibung: 'Die äußersten Inseln im Nebel, wo die großen Herden der Wyvern ziehen.',
    bekannt: [], braucht: ['seil', 'proviant'], reiten: true, wochen: [4, 5], kosten: 800,
    probe: { werte: ['geschwindigkeit', 'ausdauer'], wesen: ['mutig', 'gelassen'], schwierigkeit: 52 },
    unterwegs: 'Wir sind weiter draußen als beim ersten Mal. Die Herde fliegt jeden Morgen eine Runde um die Insel, und {name} fliegt inzwischen mit. Ich zähle vom Ufer aus.',
    frage: {
      text: 'Auf der Nachbarinsel kreist eine zweite Herde. Bleiben wir hier, oder setzen wir über?',
      antworten: { zeit: 'Bleibt bei dieser Herde', wagnis: 'Setzt über' },
    },
    erfolg: {
      text: 'Heute drehte die Herde ab, und ein Junges blieb neben {name|deinem Drachen}. Es flog mit uns über das offene Wasser, ohne einmal zu landen. An Land hält es noch Abstand.',
      bindung: 3, wildfang: { art: 'wyvern', alterWochen: 18 },
    },
    glanz: { text: 'Auf den nahen Inseln gibt es keinen wie ihn. Er muss von weit draußen stammen.' },
    misserfolg: 'Die Herde war schneller als wir, drei Tage lang. {name} hat alles gegeben und schläft jetzt im Heu. Lass die Tiere erst wieder ruhig werden.',
    jeJahreszeit: {
      winter: {
        beschreibung: 'Die äußersten Inseln im Nebel, wo die großen Herden der Wyvern überwintern.',
        unterwegs: 'Wir sind weiter draußen als beim ersten Mal, und der Wind ist kalt. Die Herde fliegt sich jeden Morgen warm, eine Runde um die Insel, und {name} fliegt inzwischen mit. Ich zähle vom Ufer aus, in zwei Decken.',
      },
    },
  },
  steinmoor: {
    name: 'Das Steinmoor', region: 'bergsee', wiederholbar: true,
    beschreibung: 'Ein Moor hinter dem Bergsee, unter dessen Steinen wilde Lindwürmer graben.',
    bekannt: [], braucht: ['laterne', 'seil', 'proviant'], reiten: false, wochen: [4, 5], kosten: 1000,
    probe: { werte: ['staerke', 'ausdauer'], wesen: ['gelassen', 'vorsichtig'], schwierigkeit: 50 },
    unterwegs: 'Nachts bebt der Boden, dann ziehen sie unter uns vorbei. {name} legt das Ohr auf die Steine und weiß vor mir, wo der nächste auftaucht. Meine Stiefel werden nie wieder trocken.',
    frage: {
      text: 'Die großen Gänge liegen mitten im Moor, am Rand graben nur die kleinen. Wie weit sollen wir hinein?',
      antworten: { zeit: 'Bleibt am Rand', wagnis: 'Geht mitten hinein' },
    },
    erfolg: {
      text: 'Ein junger Lindwurm steckte unter einer Steinplatte fest. {name} hat sie angehoben, und er kroch heraus und blieb. Den ganzen Heimweg grub er sich nachts neben uns ein.',
      bindung: 3, wildfang: { art: 'lindwurm', alterWochen: 18 },
    },
    glanz: { text: 'Sein Rücken ist anders als bei allen, die ich im Moor gesehen habe.' },
    misserfolg: 'Nach dem Regen stand das Moor zu hoch, und die Gänge waren leer. {name} hat mich zweimal aus dem Schlamm gezogen. Wir kommen wieder, wenn es trockener ist.',
    jeJahreszeit: {
      winter: {
        beschreibung: 'Ein gefrorenes Moor hinter dem Bergsee, unter dessen Steinen wilde Lindwürmer graben.',
        unterwegs: 'Oben ist das Moor gefroren, darunter wird gegraben. Nachts knackt das Eis, dann ziehen sie unter uns vorbei. {name} legt das Ohr auf die Steine und weiß vor mir, wo der nächste auftaucht.',
        erfolg: 'Ein junger Lindwurm steckte unter einer Steinplatte fest. {name} hat sie angehoben, und er kroch heraus und blieb. Den ganzen Heimweg grub er sich nachts neben uns in den Schnee.',
        misserfolg: 'Der Frost saß tief, und die Gänge waren leer. {name} hat mich zweimal vom glatten Eis gezogen. Wir kommen wieder, wenn der Boden weicher ist.',
      },
    },
  },
  wolkenterrassen: {
    name: 'Die Wolkenterrassen', region: 'wolkenkamm', wiederholbar: true,
    beschreibung: 'Schwebende Nebelstufen über dem Wolkenkamm, wo wilde Himmelsdrachen rasten.',
    bekannt: [], braucht: ['fernrohr', 'seil', 'proviant'], reiten: true, wochen: [4, 5], kosten: 1200,
    probe: { werte: ['geschwindigkeit', 'wendigkeit', 'ausdauer'], wesen: ['ehrgeizig', 'gelassen'], schwierigkeit: 54 },
    unterwegs: 'Durch das Fernrohr sah ich sie zuerst nur als Streifen im Morgenlicht. {name} hält sich in ihrem Wind, ohne sie zu drängen. Hier oben reden wir beide leise.',
    frage: {
      text: 'Über uns liegt noch eine Terrasse. Ich weiß nicht, wer dort wohnt. Wollen wir nachsehen?',
      antworten: { zeit: 'Bleibt auf dieser Terrasse', wagnis: 'Seht oben nach' },
    },
    erfolg: {
      text: 'Ein junger Himmelsdrache hat sich in den Windschatten von {name|deinem Drachen} gelegt und ist dort geblieben, bis hinunter ins Tal. Der Boden ist ihm noch nicht geheuer.',
      bindung: 3, wildfang: { art: 'himmelsdrache', alterWochen: 18 },
    },
    glanz: { text: 'Die anderen wichen ihm aus, so ungewöhnlich sieht er aus.' },
    misserfolg: 'Der Wind drehte, und über Nacht waren die Terrassen leer. {name} fand keine Spur mehr am Himmel. So hohe Gäste kommen, wann sie wollen.',
    jeJahreszeit: {
      winter: {
        unterwegs: 'Durch das Fernrohr sah ich sie zuerst nur als Streifen im Morgenlicht, blau auf blau über dem Schnee. {name} hält sich in ihrem Wind, ohne sie zu drängen. Hier oben reden wir beide leise.',
      },
    },
  },
} as const satisfies Readonly<Record<string, ExpeditionDef>>;

/** Die Texte einer Expedition in einer Jahreszeit; ohne eigene Fassung gilt der Grundtext. */
export function expeditionsTexte(def: ExpeditionDef, jahreszeit: Jahreszeit): ExpeditionFassung {
  return { beschreibung: def.beschreibung, unterwegs: def.unterwegs, erfolg: def.erfolg.text, misserfolg: def.misserfolg, ...def.jeJahreszeit?.[jahreszeit] };
}

export type ExpeditionId = keyof typeof EXPEDITIONEN;
export const EXPEDITION_IDS = Object.keys(EXPEDITIONEN) as readonly ExpeditionId[];

/** Regeln aller Wildfang-Reisen (`ExpeditionDef.wiederholbar`, ADR 0051; Zahlen vorläufig, abzunehmen). */
export const WILDFANGREISE = {
  /** Bekannt, sobald diese Expedition gelungen ist. */
  bekanntNach: 'wildweiden',
  /** So viele Wochen nach der Rückkehr ruht die Region, gelungen oder nicht. */
  pauseWochen: 8,
  /** Trainingsstand (0–1), den der Begleiter in jedem zählenden Wert braucht; Reifen allein bringt `AUFZUCHT.reifeOhneTraining`. */
  mindestTraining: 0.8,
  /** Höchsterlös des Wildfangs als Anteil der Reisekosten. */
  hoechsterloesAnteil: 0.5,
  /** Seltene Allele des Wildfangs je Ausgang. */
  selteneAllele: { knapp: 1, gelungen: 2, glaenzend: 3 } satisfies Readonly<Record<ExpeditionsGuete, number>>,
  /** Selten ist ein Allel bis zu dieser Häufigkeit in der Wildpopulation der Art. */
  seltenBis: 0.12,
  /** Loci der seltenen Allele: sichtbare Merkmale ohne Erbkrankheiten. */
  selteneLoci: ['WSHAPE', 'DORS', 'TAIL', 'HORN', 'CREST', 'PAT', 'SAT', 'MEL', 'IRI'],
} as const satisfies { readonly bekanntNach: ExpeditionId; readonly [feld: string]: unknown };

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
  pause: 'Die Region ruht noch, wieder ab Woche {woche}.',
  wiederAb: 'Neue Reise ab Woche {woche}',
  zuWenigRuf: 'Dafür braucht ihr Ruf {ruf}.',
  untrainiert: '{name} braucht mehr Training: {werte}.',
  frage: 'Merle fragt, wie es mit {name} weitergehen soll.',
  frageVorbei: 'Merle wartet nicht mehr auf eine Antwort.',
  schonBeantwortet: 'Diese Frage ist schon beantwortet.',
} as const;

/** Woraus die Aussicht einer Expedition besteht (Aufschlüsselung in der Planung, Brief der Rückkehr; gestrafft nach ADR 0037). */
export type EinflussArt = 'werte' | 'wesen' | 'dauer' | 'versuche' | 'antwort';

export const EINFLUSS_NAMEN = {
  werte: 'Werte', wesen: 'Wesen', dauer: 'mehr Zeit', versuche: 'frühere Versuche', antwort: 'Vorsicht',
} as const satisfies Readonly<Record<EinflussArt, string>>;

/**
 * Wie die Planung einen Posten zeigt: als Wort (die Werte des Drachen, damit verborgene Ausprägungen verborgen bleiben)
 * oder als Punkte. Ein neuer Einfluss muss das hier entscheiden.
 */
export const EINFLUSS_ANZEIGE = {
  werte: 'wort', wesen: 'punkte', dauer: 'punkte', versuche: 'punkte', antwort: 'punkte',
} as const satisfies Readonly<Record<EinflussArt, 'wort' | 'punkte'>>;

/** Güte einer gelungenen Expedition in Worten. */
export const GUETE_NAMEN = {
  knapp: 'knapp gelungen', gelungen: 'gelungen', glaenzend: 'glänzend gelungen',
} as const satisfies Readonly<Record<ExpeditionsGuete, string>>;

/** Wie gut die zählenden Werte zur Schwierigkeit passen (Wort statt Zahl; die Werte selbst bleiben verborgen). */
export const WERTE_STUFEN = [
  { ab: 10, wort: 'stark' }, { ab: -8, wort: 'passend' }, { ab: -Infinity, wort: 'schwach' },
] as const;
