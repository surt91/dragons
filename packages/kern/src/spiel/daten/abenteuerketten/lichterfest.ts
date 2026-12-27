import type { AbenteuerDef } from '../abenteuerketten.ts';

export const lichterfest = {
  name: 'Das Lichterfest am Bergsee',
  ziel: 'bergsee',
  geruecht: 'lichterfest',
  stationen: [
    {
      id: 'lichterfest-eis',
      ziel: 'bergsee',
      titel: 'Die Eisschneider',
      text: 'Der Bergsee ist dick zugefroren. Dorfbewohner sägen klare Eisblöcke für die Laternen der längsten Nacht und laden sie auf einen schweren Holzschlitten.',
      jahreszeit: 'winter',
      passtZu: { wesen: ['gelassen', 'mutig'] },
      wahl: [
        {
          text: 'Mit anpacken und sägen',
          ergebnis: {
            text: 'Mit roten Wangen und warmem Atem sägt ihr Block um Block aus dem See. Der alte Hirte Korbinian nickt zufrieden.',
            bindung: 2, stimmung: 2, schliesstAb: true,
          },
        },
        {
          text: '{name} den Schlitten ziehen',
          ergebnis: {
            text: 'Mühelos zieht {name} die volle Fuhre über das knirschende Eis. Die Kinder laufen jubelnd nebenher.',
            bindung: 2.5, stimmung: 2, schliesstAb: true,
          },
        },
        {
          text: '{name} Blöcke aushöhlen',
          oeffnetDurch: { art: 'wert', attribut: 'praezision', ab: 55 },
          ergebnis: {
            text: 'Mit feinem, genauem Hauch formt {name} glasglatte Kerzenmulden in jeden Block, schöner als jede Handsäge.',
            bindung: 3, stimmung: 2, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'lichterfest-spirale',
      ziel: 'bergsee',
      titel: 'Hundert Lichter',
      text: 'In der blauen Winterdämmerung windet sich eine weite Spirale aus Eislaternen über den See. Kinder tragen kleine Fackeln, und der alte Hirte Korbinian hält zwei Laternen bereit.',
      amSelbenTag: true,
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Korbinian die Lichter anzünden',
          ergebnis: {
            text: 'Still entzündet ihr seine beiden Laternen. Er erzählt von einem alten Drachen seiner Jugend, und {name} legt den Kopf schief.',
            bindung: 2.5, stimmung: 2, schliesstAb: true,
          },
        },
        {
          text: 'Den Kindern helfen',
          ergebnis: {
            text: 'Reihe um Reihe flammen die Kerzen auf, bis die ganze Spirale im Eis wie ein Fluss aus Gold schimmert.',
            bindung: 2, stimmung: 2, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'lichterfest-nacht',
      ziel: 'bergsee',
      titel: 'Die längste Nacht',
      text: 'Alle Lichter brennen; der See sieht aus, als wäre der Sternenhimmel heruntergefallen. Eine letzte Eislaterne hältst du noch in den Händen. {name} wartet still.',
      amSelbenTag: true,
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Für die vor uns',
          ergebnis: {
            text: 'Du stellst das Licht an den Rand, wo der See zu den Bergen schaut. Ihr bleibt, bis die Kerze still heruntergebrannt ist.',
            bindung: 3.5, stimmung: 2, fundstueck: 'kerzenstumpf', schliesstAb: true,
          },
        },
        {
          text: 'Für die noch kommen',
          ergebnis: {
            text: 'Du stellst das Licht zwischen die der Kinder. {name} stupst die Laterne mit der Schnauze zurecht, bis sie gerade steht.',
            bindung: 3.5, stimmung: 2, fundstueck: 'kerzenstumpf', schliesstAb: true,
          },
        },
        {
          text: 'Für {name}',
          ergebnis: {
            text: 'Du stellst das Licht zwischen die Vorderpranken von {name|deinem Drachen}. {Er} rührt sich nicht; die Kinder gehen im Bogen um euch herum und flüstern.',
            bindung: 4, stimmung: 2, fundstueck: 'kerzenstumpf', schliesstAb: true,
          },
        },
        {
          text: '{name} selbst wählen lassen',
          oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
          ergebnis: {
            text: '{name} sucht lange und haucht ganz am Ende der Spirale eine einsame Laterne an. Für wen sie brennt, behält {er} für sich. Korbinian zieht den Hut.',
            bindung: 4, stimmung: 2, fundstueck: 'kerzenstumpf', beiname: 'lichtbringer', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
