import type { AbenteuerDef } from '../abenteuerketten.ts';

export const nameImMoos = {
  name: 'Der Name im Moos',
  ziel: 'wald',
  geruecht: 'namensband',
  stationen: [
    {
      id: 'namensband-lichtung',
      ziel: 'wald',
      titel: 'Der stumme Baumring',
      text: 'Fernab der Holzfällerwege stehen sieben alte Eichen im Kreis. Kein Vogel singt zwischen den Kronen, und auf dem Moos in der Mitte liegt matter Raureif.',
      passtZu: { wesen: ['gelassen', 'vorsichtig'] },
      wahl: [
        {
          text: 'Zur ältesten Eiche gehen',
          ergebnis: {
            text: 'Unter dem moosigen Wurzelwerk der ältesten Eiche zeichnet sich eine dicht von Dornenranken verschlossene Höhlung ab.',
            bindung: 1.5, schliesstAb: true,
          },
        },
        {
          text: 'Im Kreis still innehalten',
          oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
          ergebnis: {
            text: '{name} senkt respektvoll den Kopf. In der Stille hörst du ein leises metallisches Klirren tief unter den Dornenwurzeln der größten Eiche.',
            bindung: 2, stimmung: 1, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'namensband-wurzel',
      ziel: 'wald',
      titel: 'Unter der alten Eiche',
      text: 'Ein dichtes Geflecht aus bereiften Dornenranken sperrt den Zugang zur Stammhöhlung. Dahinter schimmert mattes, grün angelaufenes Messing.',
      amSelbenTag: true,
      passtZu: { wesen: ['mutig', 'ehrgeizig'] },
      wahl: [
        {
          text: 'Die Dornenranken wegbrennen',
          probe: { art: 'disziplin', kulisse: 'ranken', schwierigkeit: 40 },
          ergebnis: {
            text: 'Mit sauber gesetzten Odemstößen löst {name} die gefrorenen Ranken, ohne die alte Eiche zu versengen. Der Weg zur Höhlung ist frei.',
            bindung: 2.5, erfahrung: { disziplin: 'zielschiessen', wert: 1 }, schliesstAb: true,
          },
          misslungen: {
            text: 'Die feuchten Ranken wollen heute nicht weichen. Ihr lasst die Eiche ruhen und kehrt ein andermal wieder.',
            bindung: 0.5, erschoepfung: 0.04,
          },
        },
        {
          text: 'Die Ranken geduldig lösen',
          ergebnis: {
            text: 'Mit ruhiger Hand schneidest du Ranke um Ranke frei, während {name} Wache hält. Nach einiger Mühe liegt die Höhlung offen.',
            bindung: 1.5, erschoepfung: 0.03, schliesstAb: true,
          },
        },
        {
          text: 'Das Wurzelgeflecht beiseite stemmen',
          oeffnetDurch: { art: 'wert', attribut: 'staerke', ab: 48 },
          ergebnis: {
            text: '{name} stemmt die Schulter gegen das verknorzte Geflecht, bis die Ranken nachgeben und die Höhlung offen vor euch liegt.',
            bindung: 2.5, stimmung: 1, erfahrung: { disziplin: 'kampf', wert: 1 }, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'namensband-fund',
      ziel: 'wald',
      titel: 'Das Messingschild',
      text: 'Im hohlen Stamm liegt ein altes Lederband mit einem schweren Messingschild und einem Säckchen Polierkreide. Selbst unter dem Grünspan erkennt man geprägte Buchstaben.',
      amSelbenTag: true,
      passtZu: { wesen: ['neugierig', 'gelassen'] },
      wahl: [
        {
          text: 'Namensband und Kreide bergen',
          ergebnis: {
            text: 'Du birgst Namensband und Polierkreide. Auf der Rückseite des Messings sind der Wachgrat am Wolkenkamm, ein Horst und ein Ei eingeritzt.',
            bindung: 2.5, stimmung: 1, besonderesFundstueck: 'bannstueckNamensband', gegenstand: 'polierkreide', geruecht: 'steinei', schliesstAb: true,
          },
        },
        {
          text: 'Moos als Dank lassen',
          ergebnis: {
            text: '{name} streift die Rinde sanft mit der Schnauze. Ihr nehmt Namensband und Kreide mit; auf der Rückseite zeigen Ritzungen einen Horst mit Ei am Wachgrat des Wolkenkamms.',
            bindung: 3, stimmung: 2, besonderesFundstueck: 'bannstueckNamensband', gegenstand: 'polierkreide', geruecht: 'steinei', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
