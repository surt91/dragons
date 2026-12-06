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
      text: 'Hoch über dem Nebelmeer ragt ein vergessener Wachposten der alten Drachenreiter aus dem Grat. Eisiger Wind pfeift über eine flache, von Firn überzogene Steinkuhle.',
      passtZu: { wesen: ['mutig', 'gelassen'] },
      wahl: [
        {
          text: 'Auf dem Grat landen',
          ergebnis: {
            text: '{name} setzt mit sicheren Schwingenschlägen auf dem schmalen Grat auf. In der Steinkuhle liegt eine dicke Firndecke über etwas Rundem.',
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
      ],
    },
    {
      id: 'steinei-firn',
      ziel: 'wolkenkamm',
      titel: 'Das vereiste Nest',
      text: 'Der jahrzehntealte Firn über dem Horst ist hart wie Glas. Darunter schimmert die glatte Rundung eines steinernen Eis.',
      amSelbenTag: true,
      passtZu: { wesen: ['ehrgeizig', 'mutig'] },
      wahl: [
        {
          text: 'Den Firn gezielt schmelzen',
          probe: { art: 'disziplin', kulisse: 'firn', schwierigkeit: 42 },
          ergebnis: {
            text: '{name} taut die harte Eiskruste rund um den Horst sauber auf, bis das steinerne Ei frei in der Asche liegt.',
            bindung: 2.5, erfahrung: { disziplin: 'zielschiessen', wert: 1.5 }, schliesstAb: true,
          },
          misslungen: {
            text: 'Der schneidende Wind trägt die Wärme heute zu rasch fort. Ihr kehrt erst einmal ins Tal zurück.',
            bindung: 0.5, erschoepfung: 0.05,
          },
        },
        {
          text: 'Den Firn vorsichtig abtragen',
          ergebnis: {
            text: 'Mit Geduld und klammen Fingern löst ihr die Eisplatte am Rand, bis sich der gesamte Deckel vom Horst heben lässt.',
            bindung: 1.5, erschoepfung: 0.04, schliesstAb: true,
          },
        },
        {
          text: 'Das Eis mit Odem schmelzen',
          oeffnetDurch: { art: 'wert', attribut: 'odemKraft', ab: 45 },
          ergebnis: {
            text: 'Ein einziger, gleichmäßig heißer Odemstoß von {name} lässt den Firn zu silbernen Bächen schmelzen.',
            bindung: 2.5, stimmung: 1, erfahrung: { disziplin: 'zielschiessen', wert: 1 }, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'steinei-fund',
      ziel: 'wolkenkamm',
      titel: 'Das steinerne Ei',
      text: 'Im aufgetauten Horst ruht ein schweres, spiegelglattes Steinei in alter, grauer Herdasche – ein stummes Abbild eines Geleges, das nie geschlüpft ist.',
      amSelbenTag: true,
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Steinei und Herdasche bergen',
          ergebnis: {
            text: 'Du hebst das Steinei in deine Tasche und füllst die Herdasche ab. Im Rand des Horstes ist das Tor der Burgruine geritzt – dort unten liegt die Gruft des Fahlen.',
            bindung: 3, stimmung: 1, besonderesFundstueck: 'bannstueckSteinei', gegenstand: 'glutasche', geruecht: 'gruft', schliesstAb: true,
          },
        },
        {
          text: 'Das Ei kurz wärmen',
          ergebnis: {
            text: '{name} legt die Schnauze behutsam an den kalten Stein. Ihr nehmt Steinei und Herdasche mit; im Horststein weist eine Ritzung zur Gruft des Fahlen unter den Ruinen.',
            bindung: 3.5, stimmung: 2, besonderesFundstueck: 'bannstueckSteinei', gegenstand: 'glutasche', geruecht: 'gruft', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
