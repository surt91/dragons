import type { AbenteuerDef } from '../abenteuerketten.ts';

// Bannstück 6 – Materialbeschaffung (entschieden 2026-12-12): Feine Buchenasche vom Kohlenmeiler im Wald.
export const meilerasche = {
  name: 'Die Asche des alten Meilers',
  ziel: 'wald',
  geruecht: 'meilerasche',
  stationen: [
    {
      id: 'steinei-meiler',
      ziel: 'wald',
      nachStationen: ['odila-stube'],
      titel: 'Der rauchende Meiler',
      text: 'Auf einer stillen Lichtung tief im Bergwald raucht ein großer, lehmbedeckter Kohlenmeiler. Ein alter Köhler schaufelt eilig Erde gegen die Windseite. „Wenn der Wind durchbricht, brennt mir alles ab“, ruft er. „Hilf mir, dann bekommst du die feinste Buchenasche aus dem Herz!“',
      passtZu: { wesen: ['mutig', 'gelassen'] },
      wahl: [
        {
          text: 'Die Windseite mit Lehm dichten',
          ergebnis: {
            text: 'Schaufel um Schaufel deckt ihr die Risse im Mantel ab, bis der Rauch wieder ruhig und hell aus der Kuppe steigt. Der Köhler wischt sich die Stirn.',
            bindung: 2, erschoepfung: 0.03, schliesstAb: true,
          },
        },
        {
          text: 'Den Meiler vorm Wind schirmen',
          oeffnetDurch: { art: 'wert', attribut: 'konstitution', ab: 45 },
          ergebnis: {
            text: '{name} stellt sich ruhig gegen den Wind und schirmt den Meiler vor den Böen ab, während der Köhler den Mantel sauber verschließt. „So eine Hilfe hatte ich noch nie“, staunt der alte Mann.',
            bindung: 2.5, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: 'Nassen Lehm vom Bach holen',
          ergebnis: {
            text: 'Ihr schleppt Eimer um Eimer herbei, und der Köhler streicht die Risse zu. Endlich steigt der Rauch wieder ruhig auf. „Das war knapp“, brummt er zufrieden.',
            bindung: 2, erschoepfung: 0.04, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'steinei-asche',
      ziel: 'wald',
      titel: 'Im warmen Aschebett',
      text: 'Im ruhigen Abendlicht schaufelt der Köhler feine, silbergraue Buchenasche aus einer erkalteten Grube neben dem Meiler. Sie ist noch mild warm und weich wie Mehl.',
      amSelbenTag: true,
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Die Meilerasche abfüllen',
          ergebnis: {
            text: 'Du füllst einen ganzen Leinenbeutel mit der feinen Buchenasche. An der Werkbank bettet sie das steinerne Ei weich und sicher, bis jede Kälte gewichen ist.',
            bindung: 2, gegenstand: 'glutasche', schliesstAb: true,
          },
        },
        {
          text: 'Noch kurz am Meiler rasten',
          ergebnis: {
            text: 'Ihr sitzt noch einen Augenblick in der milden Wärme neben dem Köhler, den Beutel voller Meilerasche zwischen euch. {name} döst zufrieden.',
            bindung: 2.5, stimmung: 1, gegenstand: 'glutasche', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
