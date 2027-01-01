import type { AbenteuerDef } from '../abenteuerketten.ts';

// L5 Pakete 2 & 3 (Abenteuer-Katalog: im Flug, Werkbank & Winter-Feste):
export const gefallenerStern = {
  name: 'Der gefallene Stern',
  ziel: 'wolkenkamm',
  geruecht: 'gefallenerStern',
  stationen: [
    {
      id: 'stern-nacht',
      ziel: 'wolkenkamm',
      titel: 'Die Nacht der Sternschnuppen',
      text: 'Hoch über dem Wolkenmeer ziehen feine Lichtspuren über den klaren Himmel. Plötzlich reißt ein helles Leuchten die Nacht auf und stürzt hinter den nächsten Grat.',
      braucht: ['proviant'],
      passtZu: { eigenheiten: ['sternengucker'], wesen: ['neugierig'] },
      wahl: [
        {
          text: 'Die Richtung merken',
          ergebnis: {
            text: 'Du peilst die Berglücke am Horizont an und zeichnest eine Skizze ins Buch. Morgen findet ihr das Schneefeld wieder.',
            bindung: 1.5, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: 'Sich etwas wünschen',
          ergebnis: {
            text: 'Ihr schaut still dem verglühenden Schweif nach. {name} schnaubt leise in die klare Nachtluft und merkt sich den Grat.',
            bindung: 2, stimmung: 2, schliesstAb: true,
          },
        },
        {
          text: '{name} die Stelle zeigen',
          oeffnetDurch: { art: 'eigenheit', eigenheit: 'sternengucker' },
          ergebnis: {
            text: '{name} folgt der Bahn ohne wegzusehen und deutet genau auf den Grat, hinter dem der Stern heruntergekommen ist.',
            bindung: 2.5, stimmung: 2, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'stern-schneise',
      ziel: 'wolkenkamm',
      titel: 'Die Schneise im Schnee',
      text: 'Quer über das sonnige Schneefeld zieht sich eine schwarze Furche, lang wie die Dorfstraße. An ihrem Ende dampft ein Loch; es riecht nach Schmiede.',
      passtZu: { wesen: ['mutig', 'ehrgeizig'] },
      wahl: [
        {
          text: 'Am Rand landen',
          ergebnis: {
            text: 'Ihr landet auf hartem Schnee und stapft die glasige Furche entlang bis zum Krater. {name} rutscht zweimal aus und tut, als sei es Absicht.',
            bindung: 1.5, erschoepfung: 0.04, schliesstAb: true,
          },
        },
        {
          text: 'Über dem Feld kreisen',
          ergebnis: {
            text: 'Ihr zieht weite Kreise über dem dampfenden Loch und kehrt für heute um. Der Stein läuft nicht weg.',
            bindung: 0.5, stimmung: 1,
          },
        },
        {
          text: 'Im Tiefflug folgen',
          oeffnetDurch: { art: 'wesen', zug: 'mutig' },
          ergebnis: {
            text: '{name} stößt pfeilschnell hinab, jagt dicht über die schwarze Furche hinweg und zieht direkt am Kraterrand punktgenau hoch!',
            bindung: 2.5, stimmung: 2, beiname: 'sternjaeger', schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'stern-krater',
      ziel: 'wolkenkamm',
      titel: 'Der Krater',
      text: 'Im klaren Eis des Kraters liegt ein faustgroßer schwarzer Stein. Als du dein Messer näherst, springt die Klinge mit einem Klacken an das Metall.',
      amSelbenTag: true,
      passtZu: { wesen: ['mutig', 'neugierig'] },
      ausklang: {
        id: 'stern-krater-ausklang',
        titel: 'Am Rand des Kraters',
        bild: 'stern-krater',
        misslungen: 'Der Dampf verzieht sich, und der schwarze Stein liegt noch immer fest im Eis. Er hat einen weiten Weg hinter sich und wartet auch noch länger. Mit Geduld ließe er sich freihacken.',
        wahl: [
          {
            text: 'Ins Tal zurückkehren',
            ergebnis: { text: 'Ihr steigt ab, bevor die Kälte in die Glieder kriecht.', bindung: 0.5 },
          },
          {
            text: 'Den Himmel betrachten',
            ergebnis: { text: 'Ihr seht zu, wie der erste Stern erscheint. Dieser bleibt oben.', bindung: 0.5, stimmung: 1 },
          },
        ],
      },
      wahl: [
        {
          text: 'Das Eis aufhacken',
          ergebnis: {
            text: 'Bis zur Dämmerung hackt ihr den schweren Sternenstein und einen magnetischen Splitter aus dem Eis.',
            bindung: 1.5, erschoepfung: 0.06, schliesstAb: true,
          },
        },
        {
          text: 'Den Schnee schmelzen',
          probe: { art: 'disziplin', kulisse: 'firn', schwierigkeit: 40 },
          ergebnis: {
            text: 'Gezielt schmilzt {name} das Eis rund um den Krater, bis der Sternenstein samt Splitter dampfend freiliegt.',
            bindung: 2.5, erfahrung: { disziplin: 'zielschiessen', wert: 1 }, schliesstAb: true,
          },
          misslungen: {
            text: 'Das Eis ist dicker als gedacht, und der Dampf hüllt euch ein. Beim nächsten Mal klappt es besser.',
            bindung: 0.5, erschoepfung: 0.04,
          },
        },
        {
          text: 'Das Eis weghauchen',
          oeffnetDurch: { art: 'wert', attribut: 'odemKraft', ab: 40 },
          ergebnis: {
            text: 'Ein einziger warmer Atemstoß von {name|deinem Drachen} lässt das klare Eis wie Tau zerfließen. Sternenstein und Splitter liegen frei.',
            bindung: 3, stimmung: 2, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'stern-abend',
      ziel: 'wolkenkamm',
      titel: 'Der Stein im Abendlicht',
      text: 'Der Sternenstein liegt frei auf dem Eis, schwer wie ein Amboss und noch warm. Daneben glitzert der kleine Splitter, der jede Klinge anzieht. Die Sonne sinkt hinter den Kamm.',
      amSelbenTag: true,
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Beides gut verschnüren',
          ergebnis: {
            text: 'Du schnürst Stein und Splitter fest in den Rucksack. {name} trägt die schwere Last ohne Murren den Kamm hinab. Ein Fall für die Werkbank!',
            bindung: 2, erschoepfung: 0.03, besonderesFundstueck: 'sternenstein', gegenstand: 'sternsplitter', schliesstAb: true,
          },
        },
        {
          text: 'Auf den ersten Stern warten',
          ergebnis: {
            text: 'Ihr wartet am Kraterrand, bis der erste Stern aufgeht. {name} schaut lange hinauf. Dann tragt ihr Stein und Splitter heim.',
            bindung: 2.5, stimmung: 2, besonderesFundstueck: 'sternenstein', gegenstand: 'sternsplitter', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
