/**
 * Besuch auf dem Gestüt (ADR 0054): wie oft jemand kommt, wer kommt, was er sehen möchte und was daraus folgt. Die
 * Regeln stehen in `besuch.ts`. Zahlen und Texte sind abgenommen (2026-12-29).
 */
import type { AussehensWunsch, Jahreszeit, Lebensphase } from '../typen.ts';
import type { SpielArt } from './arten.ts';
import type { WesenZug } from './ausfluege.ts';
import type { Farbfamilie, MusterWunsch } from './auftraege.ts';
import type { Verhaeltnisstufe, ZUECHTER } from './rivalen.ts';
import type { RivaleId } from './wettbewerb.ts';

/**
 * - `abWoche`: vorher kommt niemand (absolute Woche).
 * - `abstand`: so viele Wochen liegen mindestens zwischen zwei Ankündigungen, danach je Woche `chanceJeWoche`.
 * - `frist`: so viele Wochen nach der Ankündigung schaut der Gast noch vorbei (die Woche selbst zählt mit).
 */
export const BESUCH_REGELN = { abWoche: 12, abstand: 14, chanceJeWoche: 0.2, frist: 4 } as const;

/** Wer das Gestüt besucht: die Dorfkinder und jeder Rivale mit Züchter. */
export type BesuchsGast = 'dorfkinder' | { [K in RivaleId]: (typeof ZUECHTER)[K] extends null ? never : K }[RivaleId];

/** Was ein Gast sehen möchte. Farbe, Muster und Schillern sind Wünsche wie bei Lieferaufträgen (`trifftAussehen`). */
export type BesuchsWunsch =
  | Extract<AussehensWunsch, { readonly art: 'farbe' | 'muster' | 'schillern' }>
  | { readonly art: 'drachenart'; readonly wert: SpielArt }
  | { readonly art: 'wesen'; readonly wert: WesenZug }
  | { readonly art: 'jungtier' }
  | { readonly art: 'sieger' };

/** Die Wünsche in Worten, im Akkusativ: „Wir möchten … sehen.“ */
export const BESUCH_WUNSCH_TEXT = {
  farbe: {
    rot: 'einen roten oder kupfernen Drachen', gold: 'einen goldenen Drachen', gruen: 'einen grünen Drachen',
    blau: 'einen blauen oder violetten Drachen', hell: 'einen hellen Drachen', dunkel: 'einen dunklen Drachen',
  },
  muster: {
    glatt: 'einen Drachen ganz ohne Muster', flecken: 'einen gefleckten Drachen', streifen: 'einen gestreiften Drachen',
    netz: 'einen Drachen mit Netzmuster',
  },
  schillern: 'einen schillernden Drachen',
  drachenart: {
    glutdrache: 'einen Glutdrachen', wyvern: 'einen Wyvern', funkendrache: 'einen Funkendrachen', lindwurm: 'einen Lindwurm',
    himmelsdrache: 'einen Himmelsdrachen',
  },
  wesen: {
    mutig: 'einen besonders mutigen Drachen', vorsichtig: 'einen besonders vorsichtigen Drachen', gelassen: 'einen besonders sanften, ruhigen Drachen',
    ungestuem: 'einen besonders ungestümen Drachen', ehrgeizig: 'einen besonders ehrgeizigen Drachen', neugierig: 'einen besonders neugierigen Drachen',
  },
  jungtier: 'ein Jungtier',
  sieger: 'einen Drachen, der schon gesiegt hat',
} as const satisfies {
  readonly farbe: Readonly<Record<Farbfamilie, string>>;
  readonly muster: Readonly<Record<MusterWunsch, string>>;
  readonly schillern: string;
  readonly drachenart: Readonly<Record<SpielArt, string>>;
  readonly wesen: Readonly<Record<WesenZug, string>>;
  readonly jungtier: string;
  readonly sieger: string;
};

/** Welche Lebensphasen als Jungtier gelten. */
export const BESUCH_JUNGTIER = {
  schluepfling: true, jungdrache: true, halbstarker: true, adult: false, alt: false,
} as const satisfies Readonly<Record<Lebensphase, boolean>>;

/** Wie oft ein Züchter im Vergleich kommt, je nach Verhältnis (Gewicht der Auslosung). */
export const BESUCH_GEWICHT = { bekannt: 1, geschaetzt: 2, befreundet: 3 } as const satisfies Readonly<Record<Verhaeltnisstufe, number>>;

export interface BesuchsBrief {
  readonly betreff: string;
  /** `{wunsch}`: der Wunsch im Akkusativ. */
  readonly text: string;
  /** Wer kommt und warum: steht im Besuchsfenster, solange noch kein Drache gezeigt ist. */
  readonly anlass: string;
  /** Der Moment, wenn der Drache sich zeigt, passend zum Brief (`fuelleText`: {name}, {er}, {ihn}, {ihm}). */
  readonly moment: string;
}

export interface BesuchsGastDef {
  /** Zuneigung des gezeigten Drachen (Grundwert wie bei `TAG_ARTEN`). */
  readonly bindung: number;
  /** Punkte im Verhältnis; bei Gästen ohne Gestüt 0. */
  readonly verhaeltnis: number;
  /** Jahreszeiten, in denen der Gast nicht kommt, weil Brief oder Moment dann nicht passen (fehlt = immer). */
  readonly nichtIm?: readonly Jahreszeit[];
  readonly wuensche: readonly BesuchsWunsch[];
  readonly briefe: readonly BesuchsBrief[];
  /** Eintrag im Lebensbuch des Drachen (`fuelleText`). */
  readonly lebensbuch: string;
}

/** Name, Rolle und Briefschluss der Dorfkinder; bei den Züchtern stehen sie in `ZUECHTER`. */
export const DORFKINDER = {
  name: 'Lene, Till und die Dorfkinder', rolle: 'Kinder aus dem Dorf', gruss: 'Viele Grüße aus dem Dorf', unterschrift: 'Lene, Till und die anderen',
} as const;

/** So viel zählen die Dorfkinder in der Auslosung (Gewicht wie `BESUCH_GEWICHT`). */
export const DORFKINDER_GEWICHT = 3;

export const BESUCH_GAESTE = {
  dorfkinder: {
    bindung: 3, verhaeltnis: 0,
    wuensche: [
      { art: 'jungtier' }, { art: 'wesen', wert: 'gelassen' }, { art: 'schillern' }, { art: 'muster', wert: 'flecken' }, { art: 'muster', wert: 'streifen' },
      { art: 'farbe', wert: 'rot' }, { art: 'farbe', wert: 'gold' }, { art: 'farbe', wert: 'gruen' }, { art: 'farbe', wert: 'blau' },
    ],
    briefe: [
      {
        betreff: 'Dürfen wir euch besuchen?',
        text: 'Wir haben in der Schule Drachen gemalt, und nun streiten wir, wie sie wirklich aussehen. Dürfen wir vorbeikommen?\n\n'
          + 'Am liebsten möchten wir {wunsch} sehen. Wir sind auch ganz leise und fassen nichts an, außer wir dürfen.',
        anlass: 'Lene, Till und die anderen haben in der Schule Drachen gemalt. Nun wollen sie wissen, wer richtig gemalt hat.',
        moment: 'Die Kinder stehen erst mucksmäuschenstill am Zaun. Dann senkt {name} den Kopf, und Lene legt {ihm} vorsichtig die Hand auf die Schuppen. '
          + '„Ganz warm!“, flüstert sie. Am Ende will keines nach Hause.',
      },
      {
        betreff: 'Eine große Bitte aus dem Dorf',
        text: 'Till hat noch nie einen Drachen aus der Nähe gesehen. Er glaubt uns kein Wort.\n\n'
          + 'Können wir ihm bei dir {wunsch} zeigen? Wir bringen Äpfel mit, und abends sind wir wieder zu Hause.',
        anlass: 'Till ist der Jüngste und hat noch nie einen Drachen aus der Nähe gesehen. Lene und die anderen haben ihn mitgebracht.',
        moment: 'Till versteckt sich hinter den anderen, bis {name} ihm den Apfel aus der Hand nimmt. Da lacht er so laut, dass die Tauben auffliegen. '
          + 'Den ganzen Heimweg hört man ihn von {name|deinem Drachen} erzählen.',
      },
    ],
    lebensbuch: 'Besuch aus dem Dorf: Die Kinder wollten gar nicht mehr nach Hause.',
  },
  ammerland: {
    bindung: 2, verhaeltnis: 1,
    wuensche: [{ art: 'schillern' }, { art: 'drachenart', wert: 'funkendrache' }, { art: 'farbe', wert: 'gold' }, { art: 'farbe', wert: 'hell' }, { art: 'muster', wert: 'glatt' }],
    briefe: [{
      betreff: 'Ich komme auf der Durchreise vorbei',
      text: 'Meine Kutsche führt mich demnächst an deinem Gestüt vorüber. Ich gedenke, kurz haltzumachen.\n\n'
        + 'Man erzählt sich, bei dir gebe es {wunsch|besondere Drachen} zu sehen. Davon überzeuge ich mich lieber selbst. Um Umstände bitte ich nicht.',
      anlass: 'Die Gräfin ist auf der Durchreise. Ihre Kutsche wartet vor dem Tor.',
      moment: 'Die Gräfin umrundet {name|deinen Drachen} einmal, die Hände hinter dem Rücken. {name} hält ihrem Blick stand. „Nun“, sagt sie schließlich, '
        + '„das hätte ich hier nicht erwartet.“ Beim Abschied streift sie den Handschuh ab und streicht {ihm} über den Hals.',
    }],
    lebensbuch: 'Die Gräfin von Ammerland kam eigens vorbei und zog für {ihn} den Handschuh aus.',
  },
  kaltfurt: {
    bindung: 2, verhaeltnis: 1,
    wuensche: [{ art: 'sieger' }, { art: 'wesen', wert: 'ehrgeizig' }, { art: 'drachenart', wert: 'himmelsdrache' }, { art: 'farbe', wert: 'blau' }],
    briefe: [{
      betreff: 'Ich will es selbst sehen',
      text: 'In meinem Buch steht einiges über dein Gestüt. Zahlen sagen aber nicht alles.\n\n'
        + 'Ich bin bald in der Gegend und möchte {wunsch} aus der Nähe sehen. Eine Viertelstunde genügt mir.',
      anlass: 'Ricarda hat ihr Notizbuch dabei. Sie will sehen, ob ihre Zahlen stimmen.',
      moment: 'Ricarda klappt ihr Buch auf, sieht {name|deinen Drachen} an und schreibt nichts. {name} stupst mit der Nase gegen den Einband. „Schon gut“, murmelt sie '
        + 'und steckt den Stift weg. Aus der Viertelstunde wird ein ganzer Nachmittag.',
    }],
    lebensbuch: 'Ricarda Kaltfurt kam zu Besuch und vergaß neben {ihm} ihr Notizbuch.',
  },
  silberquell: {
    bindung: 2, verhaeltnis: 1,
    wuensche: [{ art: 'wesen', wert: 'neugierig' }, { art: 'muster', wert: 'netz' }, { art: 'muster', wert: 'streifen' }, { art: 'jungtier' }, { art: 'schillern' }],
    briefe: [{
      betreff: 'Eine Frage, die ich nur vor Ort klären kann',
      text: 'Ich sitze an einer Abhandlung und komme am Schreibtisch nicht weiter. Mir fehlt die Anschauung.\n\n'
        + 'Dürfte ich bei dir {wunsch} betrachten? Ich bringe Lupe und Zeichenblock mit und bin sehr dankbar.',
      anlass: 'Doktor Silberquell kommt mit ihrer Abhandlung nicht weiter. Lupe und Zeichenblock hat sie schon ausgepackt.',
      moment: 'Doktor Silberquell zeichnet, misst und murmelt. {name} schaut ihr dabei über die Schulter und schnaubt auf das Blatt. '
        + '„Eine berechtigte Anmerkung“, sagt sie ernst. Die Zeichnung mit dem Fleck will sie rahmen lassen.',
    }],
    lebensbuch: 'Doktor Silberquell hat {ihn} gezeichnet, mit Lupe und viel Geduld.',
  },
  wolkenweid: {
    bindung: 2, verhaeltnis: 1, nichtIm: ['winter'], // er setzt sich ins Gras
    wuensche: [{ art: 'drachenart', wert: 'wyvern' }, { art: 'jungtier' }, { art: 'wesen', wert: 'gelassen' }, { art: 'muster', wert: 'flecken' }, { art: 'farbe', wert: 'gruen' }],
    briefe: [{
      betreff: 'Auf einen Becher Most',
      text: 'Die Arbeit ist getan, und das Wetter ist schön. Da habe ich Lust, bei dir vorbeizuschauen.\n\n'
        + 'Zeigst du mir {wunsch}? So etwas macht mir den ganzen Tag hell. Den Most bringe ich mit, du brauchst nur zwei Becher.',
      anlass: 'Jakob hat seine Arbeit getan. Unter dem Arm trägt er einen Krug Most.',
      moment: 'Jakob setzt sich einfach ins Gras und wartet. Bald legt sich {name} neben ihn, als wäre {er} seit Jahren sein Nachbar. '
        + '„Ein feines Tier“, sagt er leise. Dann schweigt ihr zu dritt und schaut den Wolken nach.',
    }],
    lebensbuch: 'Lag mit Jakob Wolkenweid im Gras und schaute den Wolken nach.',
  },
  glutgrund: {
    bindung: 2, verhaeltnis: 1,
    wuensche: [{ art: 'drachenart', wert: 'glutdrache' }, { art: 'wesen', wert: 'mutig' }, { art: 'sieger' }, { art: 'farbe', wert: 'rot' }, { art: 'farbe', wert: 'dunkel' }],
    briefe: [{
      betreff: 'Besuch',
      text: 'Ich komme nicht mehr oft vom Brutfeuer weg. Diesen Weg mache ich noch einmal.\n\n'
        + 'Ich möchte {wunsch} sehen. Koch nichts und räum nicht auf. Ich schaue nur.',
      anlass: 'Meister Glutgrund ist den weiten Weg vom Brutfeuer gekommen. Viel sagt er dazu nicht.',
      moment: 'Meister Glutgrund sagt lange nichts. Er hält {name|deinem Drachen} die vernarbte Hand hin, und {name} legt den Kopf hinein. „Gut gehalten“, brummt er. '
        + 'Von ihm ist das eine lange Rede.',
    }],
    lebensbuch: 'Meister Glutgrund sah {ihn} lange an und sagte: „Gut gehalten.“',
  },
} as const satisfies Readonly<Record<BesuchsGast, BesuchsGastDef>>;

/** Alle Gäste in fester Reihenfolge. */
export const BESUCH_GAESTE_IDS = Object.keys(BESUCH_GAESTE) as readonly BesuchsGast[];

/** Warum ein Drache nicht gezeigt werden kann, und die kurzen Zustände. */
export const BESUCH_GRUENDE = {
  keinBesuch: 'Gerade ist kein Besuch da.',
  schonGezeigt: 'Der Besuch hat schon einen Drachen gesehen.',
  fremd: 'Der Drache gehört nicht zum Gestüt.',
  passtNicht: 'Der Gast möchte {wunsch} sehen.',
} as const;
