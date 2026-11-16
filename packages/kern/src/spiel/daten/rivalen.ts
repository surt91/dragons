/**
 * Rivalen mit Gesichtern (ADR 0027, drachenleben.md): Fünf der acht Rivalen-Gestüte haben einen Züchter mit Namen,
 * Charakter und Briefen und je ein Aushängeschild, einen wiederkehrenden Drachen mit festem Namen. Die drei übrigen
 * bleiben Feldfüller ohne Gesicht. Stärke, Feldgröße und Jahreswertung ändern sich dadurch nicht: Das Aushängeschild
 * ist der Starter, den das Gegnerfeld ohnehin zieht, nur mit Namen und Aussehen.
 *
 * Alle Namen, Charaktere und Texte sind vorläufig und vom Auftraggeber abzunehmen.
 */
import type { Disziplin, Liga } from '../typen.ts';
import type { RivaleId } from './wettbewerb.ts';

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
    name: 'Adelheid von Ammerland', anrede: 'Gräfin', zug: 'stolz', rolle: 'die stolze Erbin',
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
    name: 'Ricarda Kaltfurt', anrede: '', zug: 'ehrgeizig', rolle: 'die ehrgeizige Aufsteigerin',
    beschreibung: 'Sie hat den Zwinger vom Vater übernommen und will ihn ganz nach oben bringen. Als Einzige im Land '
      + 'züchtet sie Himmelsdrachen, ausdauernd und hart trainiert. Sie führt Buch über jede Niederlage, auch über deine.',
    stimme: 'knapp und spitz, zählt Siege und Niederlagen',
    gruss: 'Bis zum nächsten Fest', unterschrift: 'Ricarda Kaltfurt',
    disziplin: 'rennen', heimatliga: 'regional',
    namen: ['Pfeilwind', 'Sturmkante', 'Frostflug', 'Wolkenklinge', 'Eilwind', 'Kaltblitz'],
  },
  rabenstein: null,
  silberquell: {
    name: 'Ottilie Silberquell', anrede: 'Doktor', zug: 'gelehrt', rolle: 'die Gelehrte',
    beschreibung: 'Sie züchtet nach Tabellen und schreibt über jedes Gelege eine Abhandlung. Ein Sieg interessiert sie '
      + 'weniger als die Frage, warum er gelang.',
    stimme: 'neugierig und genau, fragt nach Linien und Gründen',
    gruss: 'Mit kollegialem Gruß', unterschrift: 'Dr. Ottilie Silberquell',
    disziplin: 'zielschiessen', heimatliga: 'regional',
    namen: ['Lichtzirkel', 'Silberblick', 'Funkenschrift', 'Feinstrich', 'Quellenlicht', 'Lotfeder'],
  },
  dornenhag: null,
  wolkenweid: {
    name: 'Jakob Wolkenweid', anrede: '', zug: 'gemuetlich', rolle: 'der fröhliche Bauer',
    beschreibung: 'Ein Bauer mit großem Herzen, der Wyvern züchtet, weil sie ihm Freude machen. Er gewinnt selten und '
      + 'feiert trotzdem jedes Fest bis zum letzten Tanz.',
    stimme: 'herzlich und gutmütig, lädt gern auf einen Becher Most ein',
    gruss: 'Herzlich, von Hof zu Hof', unterschrift: 'Jakob Wolkenweid',
    disziplin: 'schau', heimatliga: 'dorf',
    namen: ['Butterblume', 'Wolkenkind', 'Hummel', 'Löwenzahn', 'Sonnenfleck', 'Distelchen'],
  },
  glutgrund: {
    name: 'Bertram Glutgrund', anrede: 'Meister', zug: 'altmeister', rolle: 'der alte Meister',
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
  /** Nur Aussehen: Farbtiefe (`Drache.pigmentierung`) und ein Faktor auf die Sättigung (ergrauen im letzten Jahr). */
  readonly pigmentierung: number;
  readonly saettigung: number;
}

/**
 * Laufbahn eines Aushängeschilds. Sie verändert nur Liga, Erzählung und Aussehen, nie die Stärke: Die Stärke des
 * Starters folgt wie bei jedem Gegner aus Liga, Disziplin und Gestüt (`gegnerfeld`).
 */
export const LAUFBAHN = {
  jung: { name: 'im ersten Jahr', ligenTiefer: 1, pigmentierung: 0.2, saettigung: 1 },
  hoehe: { name: 'auf der Höhe', ligenTiefer: 0, pigmentierung: 1, saettigung: 1 },
  abschied: { name: 'im letzten Jahr', ligenTiefer: 0, pigmentierung: 0.4, saettigung: 0.82 },
} as const satisfies Readonly<Record<Laufbahnphase, LaufbahnDef>>;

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
 * Wozu ein Züchter schreibt. `ligasieg` und `liganiederlage` (ADR 0032): nach dem direkten Ligakampf gegen sein Gestüt –
 * ein eigener Sieg gegen seinen Kämpfer bzw. eine Niederlage gegen sein Aushängeschild.
 */
export type RivalenAnlass = 'glueckwunsch' | 'stichelei' | 'ligasieg' | 'liganiederlage' | 'abschied' | 'vorstellung';

/** Je Anlass: Zählt der Brief zur Grenze `RIVALEN_POST.jeRivaleUndJahr`? Abschied und Vorstellung kommen ohnehin einmal je Aushängeschild. */
export const RIVALEN_ANLASS = {
  glueckwunsch: { zaehltZurGrenze: true },
  stichelei: { zaehltZurGrenze: true },
  ligasieg: { zaehltZurGrenze: true },
  liganiederlage: { zaehltZurGrenze: true },
  abschied: { zaehltZurGrenze: false },
  vorstellung: { zaehltZurGrenze: false },
} as const satisfies Readonly<Record<RivalenAnlass, { readonly zaehltZurGrenze: boolean }>>;

/**
 * Briefe der Rivalen (Häufigkeit, vorläufig): Nach einem Festtag, an dem der Spieler in einem Feld mit einem Drachen
 * des Rivalen gewann (Glückwunsch) bzw. das Aushängeschild des Rivalen vor dem Spieler gewann (Stichelei), schreibt der
 * Züchter mit `chance`, höchstens `jeRivaleUndJahr` solcher Briefe im Spieljahr. Abschied und Vorstellung kommen einmal je Aushängeschild,
 * aber nur von Rivalen, denen das Gestüt schon begegnet ist. Der Poststapel hebt höchstens `aufbewahren` Briefe der
 * Rivalen auf (ältere gelesene fallen zuerst heraus); sie zählen nicht zu `POST_MAX` und verdrängen keine andere Post.
 */
export const RIVALEN_POST = { chance: 0.3, jeRivaleUndJahr: 2, aufbewahren: 12 } as const;

export interface BriefVorlage {
  readonly betreff: string;
  readonly text: string;
}

/**
 * Briefe je Charakterzug und Anlass (Ton: Alltag, siehe texte-und-hilfen.md). Platzhalter: `{name}`, `{er}`, `{ihn}`,
 * `{ihm}` für den Drachen des Rivalen (bei der Vorstellung der Nachfolger), `{vorgaenger}`, `{unser}` (Rufname des
 * eigenen Drachen), `{gegner}` (sein Kämpfer im Ligakampf), `{gestuet}` (eigenes Gestüt), `{dieVeranstaltung}` („die Dorfschau“, „das Dorfrennen“), `{imWettbewerb}` („in der Dorfschau“), `{beimFest}` („beim Frühlingsfest“), `{liga}`
 * (Liga des Nachfolgers im ersten Jahr). Grußformel und Unterschrift setzt der Kern darunter.
 */
export const RIVALEN_BRIEFE = {
  stolz: {
    glueckwunsch: {
      betreff: 'Glückwunsch aus Haus Ammerland',
      text: 'Dein {unser} hat {beimFest} {dieVeranstaltung} gewonnen. Ich gestehe, dass ich das nicht erwartet hatte.\n\n'
        + 'Haus Ammerland erkennt gute Zucht an, auch wenn sie aus einem fremden Stall kommt. Beim nächsten Fest steht {name} wieder im Ring.',
    },
    stichelei: {
      betreff: 'Ein Wort nach dem Fest',
      text: '{name} hat {beimFest} {dieVeranstaltung} gewonnen, wie es sich für ein Tier aus Haus Ammerland gehört. '
        + 'Dein {unser} hat sich wacker geschlagen.\n\nVier Generationen Stammbuch holt man nicht in ein paar Jahren auf. '
        + 'Ich bin gespannt, ob du es dennoch versuchst.',
    },
    ligasieg: {
      betreff: 'Zum Kampf {beimFest}',
      text: 'Dein {unser} hat {imWettbewerb} gegen unseren {gegner} gewonnen. Haus Ammerland nimmt eine Niederlage mit Haltung hin.\n\n'
        + 'Die Tabelle ist lang, das Jahr auch. Wir sprechen uns am Ende der Saison.',
    },
    liganiederlage: {
      betreff: 'Ein Wort zum Ligakampf',
      text: '{name} hat deinen {unser} {beimFest} geschlagen, wie es sich für ein Tier aus Haus Ammerland gehört.\n\n'
        + 'Ein Punkt in der Tabelle ist schnell verloren und schwer zurückgeholt.',
    },
    abschied: {
      betreff: '{name} verlässt den Ring',
      text: 'Nach diesem Jahr tritt {name} nicht mehr an. {Er} hat Haus Ammerland würdig vertreten und geht nun in die Zucht.\n\n'
        + 'Du bist {ihm} oft begegnet. Ich dachte, du solltest es von mir erfahren.',
    },
    vorstellung: {
      betreff: 'Haus Ammerland stellt vor',
      text: 'In diesem Jahr tritt {name} für Haus Ammerland an, ein Nachkomme von {vorgaenger}. {Er} beginnt in der {liga}, '
        + 'wie es bei uns Brauch ist.\n\nIch erwarte, dass du {ihn} bald kennenlernst.',
    },
  },
  altmeister: {
    glueckwunsch: {
      betreff: 'Gut gemacht',
      text: 'Dein {unser} hat {dieVeranstaltung} {beimFest} gewonnen. Sauber gekämpft, das war verdient.\n\n'
        + 'Gönn deinem Drachen jetzt Ruhe. Gute Kämpfer brauchen sie.',
    },
    stichelei: {
      betreff: 'Nach dem Fest',
      text: '{name} hat {dieVeranstaltung} gewonnen. Dein {unser} hat sich gut gehalten. Aber im Ring reicht gut gehalten nicht.\n\n'
        + 'Komm wieder. Ich sehe mir gern an, was du dazulernst.',
    },
    ligasieg: {
      betreff: 'Guter Kampf',
      text: 'Dein {unser} hat {beimFest} unseren {gegner} geschlagen. Sauber gekämpft, das war verdient.\n\n'
        + 'In der Liga zählt jeder Spieltag. Bleib dran.',
    },
    liganiederlage: {
      betreff: 'Nach dem Ligakampf',
      text: '{name} hat deinen {unser} {beimFest} geschlagen. Dein Drache hat sich gut gehalten, aber in der Tabelle zählt der Sieg.\n\n'
        + 'Abgerechnet wird am Jahresende.',
    },
    abschied: {
      betreff: '{name} hört auf',
      text: '{name} tritt nach diesem Jahr ab. {Er} war der beste Kämpfer, den ich in zehn Jahren gezogen habe.\n\n'
        + '{Er} bleibt bei mir am Brutfeuer.',
    },
    vorstellung: {
      betreff: 'Ein Neuer aus Glutgrund',
      text: 'Im neuen Jahr steigt {name} für uns in den Ring. Ein Nachkomme von {vorgaenger}, noch roh, aber mit gutem Feuer.\n\n'
        + 'Du wirst {ihn} in der {liga} sehen.',
    },
  },
  ehrgeizig: {
    glueckwunsch: {
      betreff: 'Diesmal du',
      text: 'Glückwunsch zum Sieg {imWettbewerb}. Ich habe mir die Ergebnisse genau angesehen: Dein {unser} war '
        + 'besser, diesmal.\n\nIch habe es mir notiert. Beim nächsten Fest sieht die Liste anders aus.',
    },
    stichelei: {
      betreff: 'Wie angekündigt',
      text: '{name} hat {dieVeranstaltung} gewonnen, und dein {unser} stand hinter {ihm}. In meinem Buch steht jetzt '
        + 'Kaltfurt vor {gestuet}.\n\nDabei bleibt es. Zwinger Kaltfurt will nach oben, und du stehst im Weg.',
    },
    ligasieg: {
      betreff: 'Notiert',
      text: 'Dein {unser} hat {beimFest} gegen unseren {gegner} gewonnen. Ich habe es eingetragen.\n\n'
        + 'Zwei Punkte für dich. Am Ende der Saison rechne ich nach.',
    },
    liganiederlage: {
      betreff: 'Zwei Punkte für uns',
      text: '{name} hat deinen {unser} {beimFest} geschlagen. Ich habe es eingetragen.\n\nDie Tabelle lügt nicht.',
    },
    abschied: {
      betreff: '{name} geht',
      text: '{name} läuft dieses Jahr zum letzten Mal. {Er} hat uns weit gebracht, weiter als mein Vater je kam.\n\n'
        + 'Der Nächste wird schneller. Das verspreche ich dir.',
    },
    vorstellung: {
      betreff: 'Merk dir diesen Namen',
      text: '{name}, ein Nachkomme von {vorgaenger}, startet ab jetzt für Zwinger Kaltfurt, zuerst in der {liga}.\n\n'
        + 'Merk dir den Namen. Du wirst ihn noch oft vor deinem lesen.',
    },
  },
  gelehrt: {
    glueckwunsch: {
      betreff: 'Eine Frage zu {unser}',
      text: 'Ich gratuliere zum Sieg {imWettbewerb}. Mich würde brennend interessieren, wie du {unser} aufgezogen '
        + 'hast. Liegt es an der Linie oder an der Ausbildung?\n\nZeigst du mir einmal den Stammbaum, revanchiere ich mich mit meinen Tabellen.',
    },
    stichelei: {
      betreff: 'Eine Beobachtung',
      text: '{name} hat {dieVeranstaltung} gewonnen, ganz wie meine Rechnung es vorhersagte. Dein {unser} lag dahinter.\n\n'
        + 'Ich habe eine Vermutung, woran es lag. Sie betrifft die Linie, nicht deine Führung. Mehr verrate ich noch nicht.',
    },
    ligasieg: {
      betreff: 'Eine Beobachtung zum Kampf',
      text: 'Dein {unser} hat {beimFest} unseren {gegner} geschlagen. Die Bänder sprachen eine klare Sprache.\n\n'
        + 'Ich werde die Gänge in meinen Aufzeichnungen nachlesen.',
    },
    liganiederlage: {
      betreff: 'Zum Ligakampf',
      text: '{name} hat deinen {unser} {beimFest} geschlagen. Die Bänder sprachen eine klare Sprache.\n\n'
        + 'Ich empfehle, die Ansagen genauer zu lesen.',
    },
    abschied: {
      betreff: 'Abschluss einer Versuchsreihe',
      text: '{name} tritt nach diesem Jahr ab. Ich habe jeden Start festgehalten, die Aufzeichnungen füllen zwei Bände.\n\n'
        + '{Er} bleibt in der Zucht. Die Fortsetzung folgt im nächsten Jahr.',
    },
    vorstellung: {
      betreff: 'Die nächste Generation',
      text: 'Darf ich vorstellen: {name}, ein Nachkomme von {vorgaenger}. Nach meinen Berechnungen steht {er} dem Ideal '
        + 'näher als alle vor {ihm}.\n\nDie ersten Starts in der {liga} werden zeigen, ob die Rechnung aufgeht.',
    },
  },
  gemuetlich: {
    glueckwunsch: {
      betreff: 'Herzlichen Glückwunsch',
      text: 'Was für ein Tag {beimFest}. Dein {unser} hat {dieVeranstaltung} gewonnen, und ich habe so laut geklatscht, '
        + 'dass meine Frau mich ermahnt hat.\n\nKomm beim nächsten Fest auf einen Becher Most vorbei. Ich lade dich ein.',
    },
    stichelei: {
      betreff: 'Ausnahmsweise wir',
      text: 'Stell dir vor: {name} hat {dieVeranstaltung} gewonnen. Ich kann es selbst kaum glauben. Dein {unser} wird es '
        + 'verschmerzen, hoffe ich.\n\nDen Becher Most bezahlst diesmal du. So ist es Sitte auf dem Land.',
    },
    ligasieg: {
      betreff: 'Da staunt der ganze Hof',
      text: 'Dein {unser} hat {beimFest} unseren {gegner} umgeschubst. Der hat danach erst mal eine Rübe gebraucht.\n\n'
        + 'Gönn deinem Drachen was Gutes, er hat es sich verdient.',
    },
    liganiederlage: {
      betreff: 'Unser {name} war heute dran',
      text: '{name} hat deinen {unser} {beimFest} erwischt. Kommt vor, beim nächsten Mal ist es umgekehrt.\n\n'
        + 'Schöne Grüße vom Hof.',
    },
    abschied: {
      betreff: '{name} geht auf die Weide',
      text: 'Nach diesem Jahr tritt {name} nicht mehr an. {Er} hat selten gewonnen, aber jedes Fest genossen.\n\n'
        + 'Ab jetzt gehört {ihm} die beste Wiese am Hof.',
    },
    vorstellung: {
      betreff: 'Neu auf Hof Wolkenweid',
      text: 'Unser {name} ist so weit, ein Nachkomme von {vorgaenger}. {Er} frisst für zwei und ist für jeden Unsinn zu haben.\n\n'
        + 'In der {liga} siehst du {ihn} bald. Sei nachsichtig mit {ihm}.',
    },
  },
} as const satisfies Readonly<Record<Charakterzug, Readonly<Record<RivalenAnlass, BriefVorlage>>>>;
