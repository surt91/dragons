import type { AbenteuerDef } from '../abenteuerketten.ts';

export const steinernesEi = {
  name: 'Das steinerne Ei',
  ziel: 'wolkenkamm',
  geruecht: 'steinei',
  stationen: [
    {
      id: 'steinei-grat',
      ziel: 'wolkenkamm',
      titel: 'Der Reifgrat',
      text: 'Hoch über dem Nebelmeer ragt ein vergessener Wachposten der alten Drachenreiter aus dem Grat. Eisiger Wind pfeift über eine flache, von hartem Schnee überzogene Steinkuhle.',
      passtZu: { wesen: ['mutig', 'gelassen'] },
      wahl: [
        {
          text: 'Auf dem Grat landen',
          ergebnis: {
            text: '{name} setzt sicher und leichtfüßig auf dem schmalen Grat auf. In der Steinkuhle liegt eine dicke Eisschicht über etwas Rundem.',
            bindung: 1.5, schliesstAb: true,
          },
        },
        {
          text: 'Im Windschatten niedergehen',
          oeffnetDurch: { art: 'wesen', zug: 'vorsichtig' },
          ergebnis: {
            text: '{name} findet eine geschützte Kante hinter dem Felsen, sodass ihr ruhig bis an die vereiste Steinkuhle treten könnt.',
            bindung: 2, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: 'Erst über dem Grat kreisen',
          ergebnis: {
            text: 'Ihr zieht zwei weite Kreise, bis der Wind kurz nachlässt. Dann setzt {name} neben der Steinkuhle auf. Unter dem harten Schnee zeichnet sich etwas Rundes ab.',
            bindung: 1.5, erschoepfung: 0.02, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'steinei-firn',
      ziel: 'wolkenkamm',
      titel: 'Das vereiste Nest',
      text: 'Die jahrzehntealte Eisschicht über dem Horst ist hart wie Glas. Darunter schimmert die glatte Rundung eines steinernen Eis.',
      amSelbenTag: true,
      passtZu: { wesen: ['ehrgeizig', 'mutig'] },
      ausklang: {
        id: 'steinei-firn-ausklang',
        titel: 'Im Windschatten',
        bild: 'steinei-grat',
        misslungen: 'Hinter einem Felsen lässt der Wind endlich nach. Die Eisschicht liegt noch über dem Horst, hart wie Glas. Von Hand ließe sie sich am Rand vielleicht abtragen.',
        wahl: [
          {
            text: 'Vorsichtig hinabfliegen',
            ergebnis: { text: 'In weiten Bögen gleitet ihr ins Tal, wo es wieder nach Erde riecht.', bindung: 0.5 },
          },
          {
            text: 'Euch aneinander wärmen',
            ergebnis: { text: '{name} rückt ganz dicht heran, bis deine Finger wieder warm sind.', bindung: 0.5, stimmung: 1 },
          },
        ],
      },
      wahl: [
        {
          text: 'Das Eis gezielt schmelzen',
          probe: { art: 'disziplin', kulisse: 'firn', schwierigkeit: 42 },
          ergebnis: {
            text: '{name} taut die harte Eiskruste rund um den Horst sauber auf, bis das steinerne Ei frei im trockenen Steinkranz liegt.',
            bindung: 2.5, erfahrung: { disziplin: 'zielschiessen', wert: 1.5 }, schliesstAb: true,
          },
          misslungen: {
            text: 'Der schneidende Wind trägt die Wärme heute zu rasch fort. Ihr kehrt erst einmal ins Tal zurück.',
            bindung: 0.5, erschoepfung: 0.05,
          },
        },
        {
          text: 'Das Eis vorsichtig abtragen',
          ergebnis: {
            text: 'Mit Geduld und klammen Fingern löst ihr die Eisplatte am Rand, bis sich der gesamte Deckel vom Horst heben lässt.',
            bindung: 1.5, erschoepfung: 0.04, schliesstAb: true,
          },
        },
        {
          text: 'Das Eis mit Odem schmelzen',
          oeffnetDurch: { art: 'wert', attribut: 'odemKraft', ab: 45 },
          ergebnis: {
            text: 'Ein einziger, gleichmäßig heißer Odemstoß von {name|deinem Drachen} lässt den harten Schnee zu silbernen Bächen schmelzen.',
            bindung: 2.5, stimmung: 1, erfahrung: { disziplin: 'zielschiessen', wert: 1 }, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'steinei-fund',
      ziel: 'wolkenkamm',
      titel: 'Das steinerne Ei',
      text: 'Im aufgetauten Horst ruht ein schweres, spiegelglattes Steinei. Es ist kalt bis in den Kern und nie geschlüpft. Offenes Feuer würde den Stein sprengen.',
      amSelbenTag: true,
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Das Steinei behutsam bergen',
          ergebnis: {
            text: 'Du hebst das eisige Steinei in deine Tasche. Um es langsam bis in den Kern zu wärmen, brauchst du feine Meilerasche. Im Wald raucht noch ein alter Kohlenmeiler, dessen Köhler Rat weiß.',
            bindung: 3, stimmung: 1, besonderesFundstueck: 'bannstueckSteinei', geruecht: 'meilerasche', schliesstAb: true,
          },
        },
        {
          text: 'Das Ei kurz wärmen',
          ergebnis: {
            text: '{name} legt die Schnauze behutsam an den kalten Stein. Ihr nehmt das Steinei mit; bei einem alten Kohlenmeiler im Wald findet sich die feine Asche, die seine Kälte behutsam löst.',
            bindung: 3.5, stimmung: 2, besonderesFundstueck: 'bannstueckSteinei', geruecht: 'meilerasche', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
