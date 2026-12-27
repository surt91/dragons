/**
 * Rivalen mit Gesichtern (ADR 0027, drachenleben.md): Fünf der acht Rivalen-Gestüte haben einen Züchter mit Namen,
 * Charakter und Briefen und je ein Aushängeschild, einen wiederkehrenden Drachen mit festem Namen. Die drei übrigen
 * bleiben Feldfüller ohne Gesicht. Stärke, Feldgröße und Jahreswertung ändern sich dadurch nicht: Das Aushängeschild
 * ist der Starter, den das Gegnerfeld ohnehin zieht, nur mit Namen und Aussehen.
 *
 * Alle Namen, Charaktere und Texte sind vorläufig und vom Auftraggeber abzunehmen.
 */
import type { Disziplin, Liga } from '../id-typen.ts';
import type { StimmeId } from './stimmen.ts';
import { RIVALEN_IDS, type RivaleId } from './wettbewerb.ts';

/**
 * Charakterzug eines Züchters: bestimmt seine Briefe (`RIVALEN_BRIEFE`). Je Züchter ein eigener Zug, damit sich die
 * Töne klar unterscheiden.
 */
export type Charakterzug = 'stolz' | 'altmeister' | 'ehrgeizig' | 'gelehrt' | 'gemuetlich';

export interface ZuechterDef {
  /** Voller Name ohne Anrede, z. B. „Adelheid von Ammerland“. */
  readonly name: string;
  /** Anrede vor dem Namen, z. B. „Gräfin“; leer, wenn er keine führt. */
  readonly anrede: string;
  readonly zug: Charakterzug;
  /** Wer seine Briefe und seine Worte spricht (ADR 0059). */
  readonly sprecher: StimmeId;
  /** Kurz, z. B. „die stolze Erbin“ (Rivalen-Karte, Übersicht). */
  readonly rolle: string;
  /** Zwei bis drei Sätze Persönlichkeit (Rivalen-Karte). */
  readonly beschreibung: string;
  /** Ton seiner Briefe in Worten (für Autoren; die Briefe selbst stehen in `RIVALEN_BRIEFE`). */
  readonly stimme: string;
  /** Grußformel und Unterschrift unter seinen Briefen. */
  readonly gruss: string;
  readonly unterschrift: string;
  /**
   * Disziplin, in der sein Aushängeschild antritt. Nur eine, damit derselbe Drache an einem Festtag nicht in zwei
   * Disziplinen zugleich steht.
   */
  readonly disziplin: Disziplin;
  /** Liga, in der das Aushängeschild auf der Höhe seiner Laufbahn antritt (`LAUFBAHN`). */
  readonly heimatliga: Liga;
  /**
   * Namen, die das Gestüt seinen Aushängeschildern gibt, der Reihe nach. Wo die Reihe beginnt, folgt aus dem
   * Weltsamen; nach dem letzten Namen beginnt sie mit „der Zweite“ von vorn. Achtung: Die Aushängeschilder sind
   * abgeleitet – ändert sich die Reihe, heißen sie auch in laufenden Spielen anders, während alte Briefe den alten
   * Namen als Text tragen.
   */
  readonly namen: readonly string[];
}

/**
 * Züchter je Rivalen-Gestüt, `null` für die drei Feldfüller. Vollständig über alle Rivalen-Gestüte.
 *
 * Disziplinen (Nachtrag 2026-11-17): Schau (Ammerland, Wolkenweid), Rennen (Kaltfurt), Zielschießen (Silberquell), Kampf
 * (Glutgrund).
 *
 * Wahl der Gesichter (vorläufig): die beiden stärksten Gestüte (Ammerland, Glutgrund), die beiden mit +1 % (Kaltfurt,
 * Silberquell) und das schwächste (Wolkenweid) – so gibt es einen Rivalen, den man früh schlagen kann, und zwei, an
 * denen man sich bis in die Königliche Liga misst; alle Lieblingsarten sind vertreten (Kaltfurt züchtet seit ADR 0029
 * Himmelsdrachen). Feldfüller bleiben die drei Gestüte aus der Mitte ohne eigenes Profil (Nebelmoor, Rabenstein,
 * Dornenhag).
 */
export const ZUECHTER = {
  ammerland: {
    name: 'Adelheid von Ammerland', anrede: 'Gräfin', zug: 'stolz', sprecher: 'adelheid', rolle: 'die stolze Erbin',
    beschreibung: 'Haus Ammerland ist das älteste Gestüt im Land, und die Gräfin lässt es jeden spüren. Sie züchtet '
      + 'Funkendrachen nach einem Stammbuch, das vier Generationen zurückreicht. Sie verliert mit vollendeter Haltung, '
      + 'aber nicht gern.',
    stimme: 'vornehm und kühl-höflich, ein Lob nur mit Vorbehalt',
    gruss: 'Mit Grüßen aus Haus Ammerland', unterschrift: 'Adelheid von Ammerland',
    disziplin: 'schau', heimatliga: 'koeniglich',
    namen: ['Adelstern', 'Morgenglanz', 'Silberkrone', 'Lichtfeder', 'Hofglanz', 'Funkenadel'],
  },
  nebelmoor: null,
  kaltfurt: {
    name: 'Ricarda Kaltfurt', anrede: '', zug: 'ehrgeizig', sprecher: 'ricarda', rolle: 'die ehrgeizige Aufsteigerin',
    beschreibung: 'Sie hat den Zwinger vom Vater übernommen und will ihn ganz nach oben bringen. Als Einzige im Land '
      + 'züchtet sie Himmelsdrachen, ausdauernd und hart trainiert. Sie führt Buch über jede Niederlage, auch über deine.',
    stimme: 'knapp und spitz, zählt Siege und Niederlagen',
    gruss: 'Bis zum nächsten Fest', unterschrift: 'Ricarda Kaltfurt',
    disziplin: 'rennen', heimatliga: 'regional',
    namen: ['Pfeilwind', 'Sturmkante', 'Frostflug', 'Wolkenklinge', 'Eilwind', 'Kaltblitz'],
  },
  rabenstein: null,
  silberquell: {
    name: 'Ottilie Silberquell', anrede: 'Doktor', zug: 'gelehrt', sprecher: 'ottilie', rolle: 'die Gelehrte',
    beschreibung: 'Sie züchtet nach Tabellen und schreibt über jedes Gelege eine Abhandlung. Ein Sieg interessiert sie '
      + 'weniger als die Frage, warum er gelang.',
    stimme: 'neugierig und genau, fragt nach Linien und Gründen',
    gruss: 'Mit kollegialem Gruß', unterschrift: 'Dr. Ottilie Silberquell',
    disziplin: 'zielschiessen', heimatliga: 'regional',
    namen: ['Lichtzirkel', 'Silberblick', 'Funkenschrift', 'Feinstrich', 'Quellenlicht', 'Lotfeder'],
  },
  dornenhag: null,
  wolkenweid: {
    name: 'Jakob Wolkenweid', anrede: '', zug: 'gemuetlich', sprecher: 'jakob', rolle: 'der fröhliche Bauer',
    beschreibung: 'Ein Bauer mit großem Herzen, der Wyvern züchtet, weil sie ihm Freude machen. Er gewinnt selten und '
      + 'feiert trotzdem jedes Fest bis zum letzten Tanz.',
    stimme: 'herzlich und gutmütig, lädt gern auf einen Becher Most ein',
    gruss: 'Herzlich, von Hof zu Hof', unterschrift: 'Jakob Wolkenweid',
    disziplin: 'schau', heimatliga: 'dorf',
    namen: ['Butterblume', 'Wolkenkind', 'Hummel', 'Löwenzahn', 'Sonnenfleck', 'Distelchen'],
  },
  glutgrund: {
    name: 'Bertram Glutgrund', anrede: 'Meister', zug: 'altmeister', sprecher: 'bertram', rolle: 'der alte Meister',
    beschreibung: 'Seit fünfzig Jahren steht er am Brutfeuer, die Hände voller Brandnarben. Er redet wenig, sieht alles '
      + 'und lobt nur, was es verdient. Seine Glutdrachen gehen in den Ring, wie er selbst redet: ohne Umschweife.',
    stimme: 'wortkarg und ehrlich, gibt Ratschläge statt Komplimente',
    gruss: 'Gruß vom Brutfeuer', unterschrift: 'Bertram Glutgrund',
    // Entscheidung des Auftraggebers vom 2026-11-17: Glutgrund bevorzugt den Kampf (vorher Zielschießen; ADR 0027, Nachtrag).
    disziplin: 'kampf', heimatliga: 'koeniglich',
    namen: ['Aschenkönig', 'Eisenherz', 'Essenglut', 'Brandmal', 'Schlackenfaust', 'Glutbart'],
  },
} as const satisfies Readonly<Record<RivaleId, ZuechterDef | null>>;

/** Abschnitt der Laufbahn eines Aushängeschilds: erstes Jahr, Jahre auf der Höhe, letztes Jahr. */
export type Laufbahnphase = 'jung' | 'hoehe' | 'abschied';

export interface LaufbahnDef {
  /** z. B. „im ersten Jahr“. */
  readonly name: string;
  /** Ligen unter der Heimatliga (höchstens bis zur Dorfliga): Ein junges Aushängeschild beginnt eine Liga tiefer. */
  readonly ligenTiefer: number;
  /** Nur Aussehen: Faktor auf die Sättigung (ergrauen im letzten Jahr). */
  readonly saettigung: number;
}

/**
 * Laufbahn eines Aushängeschilds. Sie verändert nur Liga, Erzählung und Aussehen, nie die Stärke: Die Stärke des
 * Starters folgt wie bei jedem Gegner aus Liga, Disziplin und Gestüt (`gegnerfeld`).
 */
export const LAUFBAHN = {
  jung: { name: 'im ersten Jahr', ligenTiefer: 1, saettigung: 1 },
  hoehe: { name: 'auf der Höhe', ligenTiefer: 0, saettigung: 1 },
  abschied: { name: 'im letzten Jahr', ligenTiefer: 0, saettigung: 0.82 },
} as const satisfies Readonly<Record<Laufbahnphase, LaufbahnDef>>;

/** Die Rivalen-Gestüte mit Züchter, in der Reihenfolge von `RIVALEN`. */
export const RIVALEN_MIT_GESICHT: readonly RivaleId[] = RIVALEN_IDS.filter((id) => ZUECHTER[id] !== null);

/**
 * Verhältnis zu einem Rivalen mit Züchter (ADR 0049): Punkte, die nur durch Taten wachsen, höchstens
 * `VERHAELTNIS_HOECHSTENS`. Die Stufe zeigt das Dossier; Schwellen vorläufig, abzunehmen.
 */
export const VERHAELTNIS_STUFEN = ['bekannt', 'geschaetzt', 'befreundet'] as const;
export type Verhaeltnisstufe = (typeof VERHAELTNIS_STUFEN)[number];

export const VERHAELTNIS_STUFE = {
  bekannt: { name: 'bekannt', ab: 0 },
  geschaetzt: { name: 'geschätzt', ab: 3 },
  befreundet: { name: 'befreundet', ab: 8 },
} as const satisfies Readonly<Record<Verhaeltnisstufe, { readonly name: string; readonly ab: number }>>;

export const VERHAELTNIS_HOECHSTENS = 12;

/**
 * Aushängeschilder: `jahre` aktive Spieljahre je Drache (erstes Jahr jung, letztes Jahr Abschied, dazwischen auf der
 * Höhe); wann die Laufbahn des ersten beginnt, folgt je Gestüt aus dem Weltsamen. Beim ersten Start sind sie
 * `alterBeimDebut` Wochen alt. Die Linie wird mit der Zeit dem Ideal ähnlicher: Der Partner jedes Nachfolgers trägt
 * `idealAllele + Generation · idealAlleleJeGeneration` Ideal-Allele des Standards (höchstens alle). Nur Aussehen.
 */
export const AUSHAENGESCHILD = {
  jahre: 4,
  alterBeimDebut: 30,
  idealAllele: 3,
  idealAlleleJeGeneration: 1,
  reinerbigChance: 0.65,
  /** Wie oft ein Nachfolger neu gezogen wird, wenn er eine Erbkrankheit zeigte. */
  versuche: 10,
  /** Bindung, Trainingsstand über der Reife und Erfahrung des erzeugten Drachen (nur Erzählung; die Stärke im Feld folgt aus der Liga). */
  bindung: 60,
  trainiert: 0.3,
  erfahrung: 40,
} as const;

/**
 * Wozu ein Züchter schreibt. `ligasieg` und `liganiederlage` (ADR 0033): nach dem direkten Ligakampf gegen sein Gestüt –
 * ein eigener Sieg gegen seinen Kämpfer bzw. eine Niederlage gegen sein Aushängeschild. `festdank` (ADR 0049): Dank eines
 * Gasts nach dem eigenen Hoffest. `tausch` (ADR 0053): Begleitbrief zum getauschten Ei.
 */
export type RivalenAnlass = 'glueckwunsch' | 'stichelei' | 'ligasieg' | 'liganiederlage' | 'abschied' | 'vorstellung' | 'festdank' | 'tausch';

/** Je Anlass: Zählt der Brief zur Grenze `RIVALEN_POST.jeRivaleUndJahr`? Abschied und Vorstellung kommen ohnehin einmal je Aushängeschild. */
export const RIVALEN_ANLASS = {
  glueckwunsch: { zaehltZurGrenze: true },
  stichelei: { zaehltZurGrenze: true },
  ligasieg: { zaehltZurGrenze: true },
  liganiederlage: { zaehltZurGrenze: true },
  abschied: { zaehltZurGrenze: false },
  vorstellung: { zaehltZurGrenze: false },
  festdank: { zaehltZurGrenze: false },
  tausch: { zaehltZurGrenze: false },
} as const satisfies Readonly<Record<RivalenAnlass, { readonly zaehltZurGrenze: boolean }>>;

/**
 * Briefe der Rivalen (Häufigkeit, vorläufig): Nach einem Festtag, an dem der Spieler in einem Feld mit einem Drachen
 * des Rivalen gewann (Glückwunsch) bzw. das Aushängeschild des Rivalen vor dem Spieler gewann (Stichelei), schreibt der
 * Züchter mit `chance`. Gedämpft, damit viele Siege nicht viele gleiche Briefe bringen (Spieltest 2, Nr. 19): höchstens
 * `jeFesttag` solcher Briefe nach einem Festtag (von allen Rivalen zusammen), höchstens `jeRivaleUndJahr` je Rivale im
 * Spieljahr, und ein Rivale schreibt frühestens `abstandWochen` nach seinem letzten solchen Brief wieder. Abschied und
 * Vorstellung kommen einmal je Aushängeschild, aber nur von Rivalen, denen das Gestüt schon begegnet ist. Der
 * Poststapel hebt höchstens `aufbewahren` Briefe der Rivalen auf (ältere gelesene fallen zuerst heraus); sie zählen nicht
 * zu `POST_MAX` und verdrängen keine andere Post.
 */
export const RIVALEN_POST = { chance: 0.3, jeFesttag: 1, jeRivaleUndJahr: 2, abstandWochen: 9, aufbewahren: 12 } as const;

export interface BriefVorlage {
  readonly betreff: string;
  readonly text: string;
}

/**
 * Wodurch das Gestüt einem Rivalen mit Züchter zum ersten Mal persönlich begegnet (`BEGEGNUNG_LABEL`,
 * `RIVALEN_VORSTELLUNG`): im direkten Kampf im Ring, gemeinsam unter den ersten drei auf dem Podest oder über einen
 * Deckrüden aus seinem Gestüt.
 */
export const BEGEGNUNGS_ANLAESSE = ['zweikampf', 'podest', 'deckdienst'] as const;
export type BegegnungsAnlass = (typeof BEGEGNUNGS_ANLAESSE)[number];

export const BEGEGNUNG_LABEL = {
  zweikampf: 'Im Ring begegnet',
  podest: 'Gemeinsam auf dem Podest',
  deckdienst: 'Über den Deckdienst',
} as const satisfies Readonly<Record<BegegnungsAnlass, string>>;

export interface VorstellungsVorlage {
  readonly titel: string;
  readonly text: string;
}

/**
 * Persönliche Vorstellungs-Szene bei der ersten Begegnung (je Charakterzug und Anlass, vorläufig, abzunehmen).
 * Platzhalter: `{gestuet}` (eigenes Gestüt), `{unser}` (eigener Drache bzw. Stute beim Deckdienst),
 * `{drache}` (gegnerischer Drache bzw. Deckrüde), `{imWettbewerb}` (nur bei `zweikampf` und `podest`).
 */
export const RIVALEN_VORSTELLUNG = {
  stolz: {
    zweikampf: {
      titel: 'Am Kampfring',
      text: 'Nach dem letzten Gong tritt Gräfin Adelheid an die Brüstung und mustert {unser|deinen Drachen} mit kühlem Blick.\n\n'
        + '„Ich bin Adelheid von Ammerland. Wer {imWettbewerb} gegen {drache|unseren Drachen} im Ring besteht, dessen Namen behält man sich in Haus Ammerland – {gestuet|dein Gestüt}, nicht wahr?“',
    },
    podest: {
      titel: 'Auf dem Siegertreppchen',
      text: 'Am Rand des Podests neigt Gräfin Adelheid knapp den Kopf, während {drache|ihr Drache} und {unser|deiner} {imWettbewerb} nebeneinander geehrt werden.\n\n'
        + '„Haus Ammerland teilt das Podest nicht mit jedem. Dein {unser} von {gestuet|deinem Gestüt} zeigt Haltung – wir werden uns noch oft sehen.“',
    },
    deckdienst: {
      titel: 'Ein Wort zum Stammbuch',
      text: 'Mit der Bestätigung des Verbands trifft eine knappe Botschaft aus Haus Ammerland auf {gestuet} ein.\n\n'
        + '„{drache|unser Drache} stammt aus unserer ältesten Linie. Ich bin gespannt, was deine {unser|Drachendame} daraus macht – auf einen würdigen Jahrgang.“',
    },
  },
  altmeister: {
    zweikampf: {
      titel: 'Am Rand des Rings',
      text: 'Bertram Glutgrund lehnt gelassen am Pfosten, als {unser|dein Drache} und {drache|seiner} {imWettbewerb} den Ring verlassen.\n\n'
        + '„Guter Gang von {gestuet|euch beiden}. Ich heiße Bertram Glutgrund. Wer mit meinem {drache|Drachen} die Bänder kreuzt, gehört für mich von heute an dazu.“',
    },
    podest: {
      titel: 'Nach der Ehrung',
      text: 'Als ihr {imWettbewerb} vom Podest steigt, nickt Bertram Glutgrund {unser|deinem Drachen} anerkennend zu und streicht seinem {drache|eigenen} über den Kamm.\n\n'
        + '„Man sieht selten zwei so ruhige Drachen oben stehen. Ich bin Bertram aus Glutgrund. Gut gemacht.“',
    },
    deckdienst: {
      titel: 'Gruß vom Brutfeuer',
      text: 'Ein kurzer Zettel in derber Handschrift begleitet den Verbandsvermerk für {drache|den Deckrüden}.\n\n'
        + '„Bertram Glutgrund hier. Deine {unser|Drachendame} und unser {drache|Drache} passen gut zusammen. Halte den Brutofen auf {gestuet|deinem Hof} warm.“',
    },
  },
  ehrgeizig: {
    zweikampf: {
      titel: 'Nach dem Schlussgong',
      text: 'Ricarda Kaltfurt klappt ihr kleines Notizbuch zu und tritt rasch neben deinen Stallplatz {imWettbewerb}.\n\n'
        + '„Ricarda Kaltfurt. {unser|dein Drache} gegen {drache|meinen} steht jetzt in meinem Buch. Ab heute merke ich mir jedes Ergebnis von {gestuet|deinem Gestüt}.“',
    },
    podest: {
      titel: 'Ein Blick nach vorn',
      text: 'Noch während {drache|ihr Drache} und {unser|deiner} {imWettbewerb} ihre Schleifen tragen, zieht Ricarda Kaltfurt ihre Handschuhe fest.\n\n'
        + '„Starker Auftritt von {gestuet|euch beiden}. Ich bin Ricarda vom Zwinger Kaltfurt. Genießt den Platz, denn beim nächsten Fest stehen wir davor.“',
    },
    deckdienst: {
      titel: 'Ein Blutband zwischen den Ställen',
      text: 'Aus Zwinger Kaltfurt erreicht {gestuet|dein Gestüt} eine knappe Nachricht zur Verpaarung mit {drache|ihrem Drachen}.\n\n'
        + '„Ricarda Kaltfurt hier. Mit {drache|unserem Drachen} bekommst du bestes Blut für {unser|deine Linie}. Vergiss nicht, mir zu zeigen, was daraus wird.“',
    },
  },
  gelehrt: {
    zweikampf: {
      titel: 'Mit Feder und Maßband',
      text: 'Dr. Ottilie Silberquell steckt ihren Stift weg und tritt {imWettbewerb} höflich auf dich zu.\n\n'
        + '„Dr. Ottilie Silberquell, sehr erfreut. Der Kampf zwischen {unser|deinem Drachen} und {drache|meinem} wirft interessante Fragen über deine Zucht auf {gestuet} auf.“',
    },
    podest: {
      titel: 'Neben dem Podest',
      text: 'Nach der Siegerehrung {imWettbewerb} notiert Dr. Ottilie Silberquell noch schnell die Abstände zwischen {unser|deinem Drachen} und {drache|ihrem}.\n\n'
        + '„Gestatte, Ottilie Silberquell. Zwei solche Ergebnisse auf einem Podest sind kein Zufall – über {gestuet|dein Gestüt} werde ich künftig genau Buch führen.“',
    },
    deckdienst: {
      titel: 'Zur Linienführung',
      text: 'Zusammen mit dem Deckschein von {drache|ihrem Drachen} schickt Dr. Ottilie Silberquell eine sauber beschriftete Karte.\n\n'
        + '„Die Paarung zwischen {unser|deiner Drachendame} und unserem {drache|Drachen} verspricht aufschlussreiche Merkmale. Ich bin Ottilie Silberquell – berichte mir gern vom Gelege!“',
    },
  },
  gemuetlich: {
    zweikampf: {
      titel: 'Handschlag am Ring',
      text: 'Jakob Wolkenweid lacht breit und klopft dir {imWettbewerb} herzlich auf die Schulter.\n\n'
        + '„Das hat gekracht zwischen {unser|deinem Drachen} und unserem {drache|Drachen}! Ich bin Jakob Wolkenweid. Nach so einem Kampf sind wir keine Fremden mehr.“',
    },
    podest: {
      titel: 'Oben auf dem Treppchen',
      text: 'Jakob Wolkenweid strahlt übers ganze Gesicht, als {drache|sein Drache} und {unser|deiner} {imWettbewerb} auf dem Podest stehen.\n\n'
        + '„Schau einer an, Hof Wolkenweid und {gestuet|dein Gestüt} Seite an Seite! Ich bin der Jakob. Beim nächsten Fest trinken wir einen Most darauf.“',
    },
    deckdienst: {
      titel: 'Gute Nachbarschaft',
      text: 'Aus Hof Wolkenweid kommt mit der Deckbestätigung für {drache|seinen Drachen} ein warmer Gruß nach {gestuet|Hause}.\n\n'
        + '„Schön, dass deine {unser|Drachendame} sich unseren {drache|Drachen} ausgesucht hat! Ich bin Jakob Wolkenweid. Auf prächtige Eier im Nest!“',
    },
  },
} as const satisfies Readonly<Record<Charakterzug, Readonly<Record<BegegnungsAnlass, VorstellungsVorlage>>>>;

/** Mindestens eine Fassung je Anlass; ein Rivale schreibt sie der Reihe nach (`rivalenPost`), so wiederholt sich keiner gleich. */
export type BriefFassungen = readonly [BriefVorlage, ...BriefVorlage[]];

/**
 * Briefe je Charakterzug und Anlass, je Anlass eine oder mehrere Fassungen (Ton: Alltag, siehe texte-und-hilfen.md).
 * Platzhalter: `{name}`, `{er}`, `{ihn}`, `{ihm}` für den Drachen des Rivalen (bei der Vorstellung der Nachfolger),
 * `{vorgaenger}`, `{unser}` (Rufname des eigenen Drachen), `{gegner}` (sein Kämpfer im Ligakampf), `{gestuet}` (eigenes
 * Gestüt), `{partner}` (beim Tausch das andere Elternteil des Eis), `{dieVeranstaltung}` („die Dorfschau“, „das Dorfrennen“), `{imWettbewerb}` („in der Dorfschau“), `{beimFest}`
 * („beim Frühlingsfest“), `{liga}` (Liga des Nachfolgers im ersten Jahr). Grußformel und Unterschrift setzt der Kern
 * darunter. Glückwünsche passen zu jeder Disziplin; vom Kämpfen sprechen nur die Briefe zum Ligakampf.
 */
export const RIVALEN_BRIEFE = {
  stolz: {
    tausch: [
      {
        betreff: 'Ein Ei aus unserem Haus',
        text: 'In diesem Ei steckt Haus Ammerland: Es stammt von {name|unserer Besten} und {partner|unserem Besten}. Behandle es entsprechend.\n\n'
          + 'Dein Ei liegt schon im Nest, neben den unseren. Das gestatte ich nicht jedem.',
      },
      {
        betreff: 'Unser Tausch',
        text: 'Das Ei von {name|unserer Besten} und {partner|unserem Besten} ist bei dir. So etwas verlässt unser Haus selten.\n\n'
          + 'Deines wird hier aufwachsen, wie es sich gehört. Enttäusche unser Stammbuch nicht.',
      },
    ],
    festdank: [
      {
        betreff: 'Dank aus Haus Ammerland',
        text: 'Ich habe schon schlechter organisierte Feste bei Hofe erlebt. Dein Hoffest war würdig, und die Tafel ließ nichts zu wünschen übrig.\n\n'
          + 'Haus Ammerland dankt für die Einladung. Wir vergessen so etwas nicht.',
      },
      {
        betreff: 'Ein gelungenes Fest',
        text: 'Auf {gestuet} weiß man, wie man Gäste empfängt. Das ist seltener, als du denkst.\n\n'
          + 'Ich habe mich nicht einen Augenblick gelangweilt. Mehr sage ich dazu nicht.',
      },
    ],
    glueckwunsch: [
      {
        betreff: 'Glückwunsch aus Haus Ammerland',
        text: 'Dein {unser} hat {beimFest} {dieVeranstaltung} gewonnen. Ich gestehe, dass ich das nicht erwartet hatte.\n\n'
          + 'Haus Ammerland erkennt gute Zucht an, auch wenn sie aus einem fremden Stall kommt. Beim nächsten Fest steht {name|unser Drache} wieder im Ring.',
      },
      {
        betreff: 'Ein Wort der Anerkennung',
        text: 'Man sprach {beimFest} viel über deinen {unser|Drachen}. Der Sieg {imWettbewerb} war sauber errungen, das gestehe ich zu.\n\n'
          + 'In Haus Ammerland schreibt man solche Briefe selten. Bewahre ihn gut auf.',
      },
      {
        betreff: 'Bemerkenswert',
        text: 'Dein {unser} hat {dieVeranstaltung} gewonnen, und ich war zugegen. Haltung und Auftreten waren beinahe so, '
          + 'wie wir es von unseren Tieren gewohnt sind.\n\nNimm das als Lob. Ein größeres habe ich nicht zu vergeben.',
      },
    ],
    stichelei: [
      {
        betreff: 'Ein Wort nach dem Fest',
        text: '{name|unser Drache} hat {beimFest} {dieVeranstaltung} gewonnen, wie es sich für ein Tier aus Haus Ammerland gehört. '
          + 'Dein {unser} hat sich wacker geschlagen.\n\nVier Generationen Stammbuch holt man nicht in ein paar Jahren auf. '
          + 'Ich bin gespannt, ob du es dennoch versuchst.',
      },
      {
        betreff: 'Die Ordnung der Dinge',
        text: '{name|unser Drache} hat {beimFest} {dieVeranstaltung} gewonnen. Dein {unser} war nah dran, das sei zugestanden.\n\n'
          + 'Aber Nähe ist kein Sieg. Haus Ammerland zählt nur, was oben steht.',
      },
    ],
    ligasieg: [
      {
        betreff: 'Zum Kampf {beimFest}',
        text: 'Dein {unser} hat {imWettbewerb} gegen unseren {gegner|Drachen} gewonnen. Haus Ammerland nimmt eine Niederlage mit Haltung hin.\n\n'
          + 'Die Tabelle ist lang, das Jahr auch. Wir sprechen uns am Ende der Saison.',
      },
      {
        betreff: 'Haltung im Ring',
        text: 'Unser {gegner|Drache} hat {beimFest} gegen deinen {unser|Drachen} verloren. Ich habe mit unserem Ausbilder ein ernstes Wort gesprochen.\n\n'
          + 'Dir gratuliere ich, wenn auch ungern.',
      },
    ],
    liganiederlage: [
      {
        betreff: 'Ein Wort zum Ligakampf',
        text: '{name|unser Drache} hat deinen {unser|Drachen} {beimFest} geschlagen, wie es sich für ein Tier aus Haus Ammerland gehört.\n\n'
          + 'Ein Punkt in der Tabelle ist schnell verloren und schwer zurückgeholt.',
      },
      {
        betreff: 'Wie zu erwarten',
        text: '{name|unser Drache} hat deinen {unser|Drachen} {beimFest} besiegt. Es lag kein Zufall darin, nur gute Zucht.\n\n'
          + 'Die Tabelle wird es am Jahresende bestätigen.',
      },
    ],
    abschied: [{
      betreff: '{name} verlässt den Ring',
      text: 'Nach diesem Jahr tritt {name|unser Drache} nicht mehr an. {Er} hat Haus Ammerland würdig vertreten und geht nun in die Zucht.\n\n'
        + 'Du bist {ihm} oft begegnet. Ich dachte, du solltest es von mir erfahren.',
    }],
    vorstellung: [{
      betreff: 'Haus Ammerland stellt vor',
      text: 'In diesem Jahr tritt {name|unser Drache} für Haus Ammerland an, ein Nachkomme von {vorgaenger|unserem alten Kämpfer}. {Er} beginnt in der {liga}, '
        + 'wie es bei uns Brauch ist.\n\nIch erwarte, dass du {ihn} bald kennenlernst.',
    }],
  },
  altmeister: {
    tausch: [
      {
        betreff: 'Ei gegen Ei',
        text: '{name|unsere Beste} und {partner|unser Bester} sind die Eltern. Mehr musst du nicht wissen.\n\n'
          + 'Halte es warm und dreh es nicht zu oft. Deines liegt bei mir am Feuer, da liegt es gut.',
      },
      {
        betreff: 'Vom Brutfeuer',
        text: 'Das Ei von {name|unserer Besten} und {partner|unserem Besten} ist gut angekommen, hoffe ich. Gute Linie, ruhiges Blut.\n\n'
          + 'Dein Ei gefällt mir. Ich sage dir, wenn etwas daraus wird.',
      },
    ],
    festdank: [
      {
        betreff: 'Dank vom Brutfeuer',
        text: 'Es war ein schöner Tag auf {gestuet}. Gutes Essen, ruhige Drachen und Leute, die einander zuhören.\n\n'
          + 'So sollte es öfter sein. Danke, dass du an mich gedacht hast.',
      },
      {
        betreff: 'Gut heimgekommen',
        text: 'Wir sind gut heimgekommen. Unterwegs habe ich an die alten Hoffeste gedacht, die es früher überall gab.\n\n'
          + 'Schön, dass du eines ausrichtest. Mein Feuer brennt auch für dich.',
      },
    ],
    glueckwunsch: [
      {
        betreff: 'Gut gemacht',
        text: 'Dein {unser} hat {dieVeranstaltung} {beimFest} gewonnen. Das war verdient, ich habe genau hingesehen.\n\n'
          + 'Gönn deinem Drachen jetzt Ruhe. Wer viel gibt, braucht sie.',
      },
      {
        betreff: 'Ein Glückwunsch vom Brutfeuer',
        text: 'Glückwunsch zum Sieg {imWettbewerb}. In meinen Jahren habe ich viele Drachen gewinnen sehen. Dein {unser} wusste genau, was zu tun war.\n\n'
          + 'Halte dein Tier so, wie es jetzt ist. Das ist schwerer, als es klingt.',
      },
      {
        betreff: 'Gesehen',
        text: 'Ich stand {beimFest} am Rand, als dein {unser} gewonnen hat. Ruhig, ohne Hast, so gehört es sich.\n\n'
          + 'Wenn du einmal Rat brauchst: Das Brutfeuer in Glutgrund brennt jeden Abend.',
      },
    ],
    stichelei: [
      {
        betreff: 'Nach dem Fest',
        text: '{name|unser Drache} hat {dieVeranstaltung} gewonnen. Dein {unser} hat sich gut gehalten. Aber im Ring reicht gut gehalten nicht.\n\n'
          + 'Komm wieder. Ich sehe mir gern an, was du dazulernst.',
      },
      {
        betreff: 'Ein Rat nach dem Fest',
        text: '{name|unser Drache} war {beimFest} vorn, dein {unser} dahinter. Kein Grund zur Sorge, aber ein Grund zum Üben.\n\n'
          + 'Ein Drache lernt aus jeder Niederlage. Sein Züchter auch.',
      },
    ],
    ligasieg: [
      {
        betreff: 'Guter Kampf',
        text: 'Dein {unser} hat {beimFest} unseren {gegner|Drachen} geschlagen. Sauber gekämpft, das war verdient.\n\n'
          + 'In der Liga zählt jeder Spieltag. Bleib dran.',
      },
      {
        betreff: 'Verdient',
        text: 'Unser {gegner|Drache} hat {beimFest} gegen deinen {unser|Drachen} verloren. Ich habe nichts daran auszusetzen, es war ein ehrlicher Kampf.\n\n'
          + 'Wir sehen uns im nächsten Jahr wieder.',
      },
    ],
    liganiederlage: [
      {
        betreff: 'Nach dem Ligakampf',
        text: '{name|unser Drache} hat deinen {unser|Drachen} {beimFest} geschlagen. Dein Drache hat sich gut gehalten, aber in der Tabelle zählt der Sieg.\n\n'
          + 'Abgerechnet wird am Jahresende.',
      },
      {
        betreff: 'Kopf hoch',
        text: '{name|unser Drache} hat deinen {unser|Drachen} {beimFest} geschlagen. Dein Drache hat nicht aufgegeben, das habe ich gesehen.\n\n'
          + 'Der Rest kommt mit der Zeit.',
      },
    ],
    abschied: [{
      betreff: '{name} hört auf',
      text: '{name|unser Drache} tritt nach diesem Jahr ab. {Er} war der beste Kämpfer, den ich in zehn Jahren gezogen habe.\n\n'
        + '{Er} bleibt bei mir am Brutfeuer.',
    }],
    vorstellung: [{
      betreff: 'Ein Neuer aus Glutgrund',
      text: 'Im neuen Jahr steigt {name|ein junger Drache} für uns in den Ring. Ein Nachkomme von {vorgaenger|unserem alten Kämpfer}, noch roh, aber mit gutem Feuer.\n\n'
        + 'Du wirst {ihn} in der {liga} sehen.',
    }],
  },
  ehrgeizig: {
    tausch: [
      {
        betreff: 'Der Tausch ist eingetragen',
        text: 'Eltern: {name|unsere Beste} und {partner|unser Bester}. Ich habe alles notiert, damit später niemand streitet.\n\n'
          + 'Dein Ei bekommt bei uns einen festen Platz im Plan. Mal sehen, wessen Tier zuerst gewinnt.',
      },
      {
        betreff: 'Ei gegen Ei, sauber abgerechnet',
        text: 'Du hast jetzt ein Ei von {name|unserer Besten} und {partner|unserem Besten}. Mach etwas daraus, sonst ärgere ich mich.\n\n'
          + 'Was aus deinem schlüpft, trainiere ich selbst. Wir sehen uns im Ring.',
      },
    ],
    festdank: [
      {
        betreff: 'Notiert',
        text: 'Ich habe mir bei deinem Hoffest vieles notiert. Die Bahn war sauber, die Zeiten stimmten, das Essen auch.\n\n'
          + 'Danke für die Einladung. Nächstes Mal komme ich früher und schaue mir deine Ställe an.',
      },
      {
        betreff: 'Kaltfurt bedankt sich',
        text: 'Auf {gestuet} zu starten ist etwas anderes, als dir auf dem Festplatz zu begegnen. Ich weiß jetzt, wogegen ich arbeite.\n\n'
          + 'Das war großzügig von dir. Danke.',
      },
    ],
    glueckwunsch: [
      {
        betreff: 'Diesmal du',
        text: 'Glückwunsch zum Sieg {imWettbewerb}. Ich habe mir die Ergebnisse genau angesehen: Dein {unser} war '
          + 'besser, diesmal.\n\nIch habe es mir notiert. Beim nächsten Fest sieht die Liste anders aus.',
      },
      {
        betreff: 'Ich gratuliere',
        text: 'Dein {unser} hat {beimFest} {dieVeranstaltung} gewonnen. Ich gratuliere, auch wenn es mir schwerfällt.\n\n'
          + 'Ich weiß jetzt, woran wir arbeiten müssen. Beim nächsten Mal bist du nicht vorn.',
      },
      {
        betreff: 'Eine Zeile aus Kaltfurt',
        text: 'Dein {unser} hat {imWettbewerb} gewonnen. Ich habe jede Zahl verglichen und nichts gefunden, was ich übersehen hätte.\n\n'
          + 'Also üben wir mehr. Eine andere Antwort kenne ich nicht.',
      },
    ],
    stichelei: [
      {
        betreff: 'Wie angekündigt',
        text: '{name|unser Drache} hat {dieVeranstaltung} gewonnen, und dein {unser} stand hinter {ihm}. In meinem Buch steht jetzt '
          + 'Kaltfurt vor {gestuet|deinem Gestüt}.\n\nDabei bleibt es. Zwinger Kaltfurt will nach oben, und du stehst im Weg.',
      },
      {
        betreff: 'Die Liste stimmt wieder',
        text: '{name|unser Drache} hat {beimFest} gewonnen, dein {unser} kam dahinter. So gehört die Liste geordnet.\n\n'
          + 'Gewöhn dich daran. Kaltfurt bleibt jetzt vorn.',
      },
    ],
    ligasieg: [
      {
        betreff: 'Notiert',
        text: 'Dein {unser} hat {beimFest} gegen unseren {gegner|Drachen} gewonnen. Ich habe es eingetragen.\n\n'
          + 'Zwei Punkte für dich. Am Ende der Saison rechne ich nach.',
      },
      {
        betreff: 'Gelernt',
        text: 'Dein {unser} hat unseren {gegner|Drachen} {beimFest} geschlagen. Ich bin den Kampf dreimal in Gedanken durchgegangen.\n\n'
          + 'Beim nächsten Mal wählt {gegner|unser Drache} anders.',
      },
    ],
    liganiederlage: [
      {
        betreff: 'Zwei Punkte für uns',
        text: '{name|unser Drache} hat deinen {unser|Drachen} {beimFest} geschlagen. Ich habe es eingetragen.\n\nDie Tabelle lügt nicht.',
      },
      {
        betreff: 'Wie geplant',
        text: '{name|unser Drache} hat deinen {unser|Drachen} {beimFest} besiegt. Genau so hatte ich es mir aufgeschrieben.\n\n'
          + 'Die nächste Seite in meinem Buch gehört auch uns.',
      },
    ],
    abschied: [{
      betreff: '{name} geht',
      text: '{name|unser Drache} läuft dieses Jahr zum letzten Mal. {Er} hat uns weit gebracht, weiter als mein Vater je kam.\n\n'
        + 'Der Nächste wird schneller. Das verspreche ich dir.',
    }],
    vorstellung: [{
      betreff: 'Merk dir diesen Namen',
      text: '{name|unser Drache}, ein Nachkomme von {vorgaenger|unserem alten Kämpfer}, startet ab jetzt für Zwinger Kaltfurt, zuerst in der {liga}.\n\n'
        + 'Merk dir den Namen. Du wirst ihn noch oft vor deinem lesen.',
    }],
  },
  gelehrt: {
    tausch: [
      {
        betreff: 'Ein Ei für deine Aufzeichnungen',
        text: 'Das Ei stammt von {name|unserer Besten} und {partner|unserem Besten}. Ich hätte zu gern gesehen, was daraus schlüpft, aber nun ist es an dir.\n\n'
          + 'Deines liegt vor mir auf dem Tisch, und ich habe schon zwei Seiten über die Schale geschrieben.',
      },
      {
        betreff: 'Zwei Linien, zwei Eier',
        text: '{name|unsere Beste} und {partner|unser Bester} sind die Eltern deines neuen Eis. Bewahre den Zettel auf, sonst fehlt er dir später im Stammbaum.\n\n'
          + 'Über dein Ei freue ich mich sehr. Fremde Linien sind mir die liebsten.',
      },
    ],
    festdank: [
      {
        betreff: 'Dank und drei Seiten Notizen',
        text: 'Ich habe auf deinem Hoffest mehr gelernt als in einem Winter am Schreibtisch. Selten sieht man so viele Linien an einem Ort.\n\n'
          + 'Herzlichen Dank für die Einladung. Meine Tabellen stehen dir jederzeit offen.',
      },
      {
        betreff: 'Eine erfreuliche Beobachtung',
        text: 'Drachen sind gelassener, wenn ihre Züchter gut gegessen haben. Dein Hoffest hat das eindeutig belegt.\n\n'
          + 'Ich danke dir herzlich und hoffe auf eine Wiederholung. Ein einzelner Befund genügt ja nie.',
      },
    ],
    glueckwunsch: [
      {
        betreff: 'Eine Frage zu {unser}',
        text: 'Ich gratuliere zum Sieg {imWettbewerb}. Mich würde brennend interessieren, wie du {unser|deinen Drachen} aufgezogen '
          + 'hast. Liegt es an der Linie oder an der Ausbildung?\n\nZeigst du mir einmal den Stammbaum, zeige ich dir im Gegenzug meine Tabellen.',
      },
      {
        betreff: 'Ein bemerkenswerter Befund',
        text: 'Der Sieg {imWettbewerb} passt in keine meiner Tabellen. Das freut mich, denn Ausnahmen lehren am meisten.\n\n'
          + 'Ich gratuliere dir und {unser|deinem Drachen} herzlich und trage den Befund in meine Aufzeichnungen ein.',
      },
      {
        betreff: 'Glückwunsch und eine Bitte',
        text: 'Ich gratuliere zum Sieg {beimFest}. Darf ich bei Gelegenheit die Schuppen von {unser|deinem Drachen} unter meiner Linse ansehen?\n\n'
          + 'Ich verspreche, behutsam zu sein. Die Wissenschaft wäre dir dankbar.',
      },
    ],
    stichelei: [
      {
        betreff: 'Eine Beobachtung',
        text: '{name|unser Drache} hat {dieVeranstaltung} gewonnen, ganz wie meine Rechnung es vorhersagte. Dein {unser} lag dahinter.\n\n'
          + 'Ich habe eine Vermutung, woran es lag. Sie betrifft die Linie, nicht deine Führung. Mehr verrate ich noch nicht.',
      },
      {
        betreff: 'Wie berechnet',
        text: '{name|unser Drache} lag {beimFest} vor deinem {unser|Drachen}, genau so, wie ich es berechnet hatte.\n\n'
          + 'Nimm es nicht persönlich. Zahlen sind nicht gehässig.',
      },
    ],
    ligasieg: [
      {
        betreff: 'Eine Beobachtung zum Kampf',
        text: 'Dein {unser} hat {beimFest} unseren {gegner|Drachen} geschlagen. Die Bänder sprachen eine klare Sprache.\n\n'
          + 'Ich werde die Gänge in meinen Aufzeichnungen nachlesen.',
      },
      {
        betreff: 'Eine Korrektur',
        text: 'Dein {unser} hat unseren {gegner|Drachen} {beimFest} geschlagen. Meine Vorhersage lag falsch, und ich korrigiere sie gern.\n\n'
          + 'Ich gratuliere. Es war lehrreich.',
      },
    ],
    liganiederlage: [
      {
        betreff: 'Zum Ligakampf',
        text: '{name|unser Drache} hat deinen {unser|Drachen} {beimFest} geschlagen. Die Bänder sprachen eine klare Sprache.\n\n'
          + 'Ich empfehle, die Ansagen genauer zu lesen.',
      },
      {
        betreff: 'Ergebnis des Kampfs',
        text: '{name|unser Drache} hat deinen {unser|Drachen} {beimFest} besiegt, wie es meine Rechnung erwarten ließ.\n\n'
          + 'Falls es dich tröstet: Der Abstand war kleiner als vermutet.',
      },
    ],
    abschied: [{
      betreff: 'Abschluss einer Versuchsreihe',
      text: '{name|unser Drache} tritt nach diesem Jahr ab. Ich habe jeden Start festgehalten, die Aufzeichnungen füllen zwei Bände.\n\n'
        + '{Er} bleibt in der Zucht. Die Fortsetzung folgt im nächsten Jahr.',
    }],
    vorstellung: [{
      betreff: 'Die nächste Generation',
      text: 'Darf ich vorstellen: {name|unser Drache}, ein Nachkomme von {vorgaenger|unserem alten Kämpfer}. Nach meinen Berechnungen steht {er} dem Ideal '
        + 'näher als alle vor {ihm}.\n\nDie ersten Starts in der {liga} werden zeigen, ob die Rechnung aufgeht.',
    }],
  },
  gemuetlich: {
    tausch: [
      {
        betreff: 'Ein Ei von Hof zu Hof',
        text: 'Meine Kinder haben das Ei von {name|unserer Besten} und {partner|unserem Besten} selbst in Stroh gepackt. Hoffentlich ist es heil bei dir angekommen.\n\n'
          + 'Deines liegt bei uns am warmen Ofen. Wenn es schlüpft, gibt es Kuchen.',
      },
      {
        betreff: 'Getauscht ist getauscht',
        text: 'Jetzt habt ihr auf {gestuet|eurem Gestüt} auch etwas von {name|unserer Besten} und {partner|unserem Besten}. Das freut mich mehr als jeder Pokal.\n\n'
          + 'Auf dein Ei passt meine Frau persönlich auf. Besser kann es nicht liegen.',
      },
    ],
    festdank: [
      {
        betreff: 'Was für ein Fest bei dir',
        text: 'Meine Frau redet noch immer von deinem Kuchen, und unsere Kinder wollen am liebsten gleich zurück nach {gestuet|Hause zu dir}.\n\n'
          + 'Danke für den schönen Tag. Bei uns steht immer ein Becher Most für dich bereit.',
      },
      {
        betreff: 'Dank von Hof Wolkenweid',
        text: 'Ich bin als Letzter gegangen, das hast du sicher gemerkt. Es war einfach zu gemütlich.\n\n'
          + 'Hab Dank für alles. Nachbarn wie dich wünscht man sich.',
      },
    ],
    glueckwunsch: [
      {
        betreff: 'Herzlichen Glückwunsch',
        text: 'Was für ein Tag {beimFest}. Dein {unser} hat {dieVeranstaltung} gewonnen. Ich habe so laut geklatscht, '
          + 'dass meine Frau mich lachend angestoßen hat.\n\nKomm beim nächsten Fest auf einen Becher Most vorbei. Ich lade dich ein.',
      },
      {
        betreff: 'Was für ein Fest',
        text: 'Dein {unser} hat {imWettbewerb} gewonnen. Meine Kinder haben auf dem ganzen Heimweg davon erzählt.\n\n'
          + 'Jetzt wollen sie alle Drachen züchten. Das hast du nun davon.',
      },
      {
        betreff: 'Grüße von Hof Wolkenweid',
        text: 'Ich habe gehört, dass dein {unser} {beimFest} gewonnen hat. Leider war ich gerade beim Heu.\n\n'
          + 'Meine Frau backt dir einen Kuchen. Hol ihn ab, wenn du vorbeikommst.',
      },
    ],
    stichelei: [
      {
        betreff: 'Ausnahmsweise wir',
        text: 'Kaum zu glauben: {name|unser Drache} hat {dieVeranstaltung} gewonnen. Ich kann es selbst kaum fassen. Dein {unser} wird es '
          + 'verschmerzen, hoffe ich.\n\nDen Becher Most bezahlst diesmal du. So ist es Sitte auf dem Land.',
      },
      {
        betreff: 'Ein seltener Tag',
        text: 'Unser {name|Drache} hat {beimFest} vor deinem {unser|Drachen} gewonnen. Das kommt nicht oft vor, also feiern wir es ausgiebig.\n\n'
          + 'Dein Drache war trotzdem schön anzusehen.',
      },
    ],
    ligasieg: [
      {
        betreff: 'Da staunt der ganze Hof',
        text: 'Dein {unser} hat {beimFest} unseren {gegner|Drachen} sauber aus dem Ring gedrängt. Danach war erst einmal eine Portion frischer Beeren fällig.\n\n'
          + 'Gönn deinem Drachen etwas Gutes, es ist wohlverdient.',
      },
      {
        betreff: 'Beim nächsten Mal',
        text: 'Dein {unser} hat unseren {gegner|Drachen} {beimFest} geschlagen. {gegner|unser Drache} hat es gelassen genommen und gleich eine Extraportion Fisch verlangt.\n\n'
          + 'Glückwunsch vom ganzen Hof.',
      },
    ],
    liganiederlage: [
      {
        betreff: 'Unser {name} war heute dran',
        text: '{name|unser Drache} hat deinen {unser|Drachen} {beimFest} erwischt. Das kommt vor, beim nächsten Mal ist es umgekehrt.\n\n'
          + 'Schöne Grüße vom Hof.',
      },
      {
        betreff: 'Nichts für ungut',
        text: 'Unser {name|Drache} hat deinen {unser|Drachen} {beimFest} geschlagen. Ich hoffe, dein Drache ist nicht gekränkt.\n\n'
          + 'Bring deinen Drachen beim nächsten Fest vorbei. Bei uns gibt es Waldbeeren für alle.',
      },
    ],
    abschied: [{
      betreff: '{name} geht auf die Weide',
      text: 'Nach diesem Jahr tritt {name|unser Drache} nicht mehr an. {Er} hat selten gewonnen, aber jedes Fest genossen.\n\n'
        + 'Ab jetzt gehört {ihm} die beste Wiese am Hof.',
    }],
    vorstellung: [{
      betreff: 'Neu auf Hof Wolkenweid',
      text: 'Unser {name|Drache} ist so weit, ein Nachkomme von {vorgaenger|unserem alten Kämpfer}. {Er} frisst für zwei und ist für jeden Unsinn zu haben.\n\n'
        + 'In der {liga} siehst du {ihn} bald. Hab Geduld mit {ihm}.',
    }],
  },
} as const satisfies Readonly<Record<Charakterzug, Readonly<Record<RivalenAnlass, BriefFassungen>>>>;
