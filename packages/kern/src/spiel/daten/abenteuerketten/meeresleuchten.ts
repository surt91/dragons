import type { AbenteuerDef } from '../abenteuerketten.ts';

export const meeresleuchten = {
  name: 'Meeresleuchten',
  ziel: 'nebelinseln',
  geruecht: 'meeresleuchten',
  stationen: [
    {
      id: 'leuchten-feuer',
      ziel: 'nebelinseln',
      titel: 'Blaues Feuer',
      text: 'Vor den dunklen Schatten der Nebelinseln bricht sich jede Welle in sanftem, leuchtendem Blau. Der Strand glimmt bei jedem Schritt.',
      passtZu: { wesen: ['ungestuem', 'neugierig'], beschaeftigung: ['schwimmen'] },
      nichtIm: ['winter', 'fruehling'], // Meeresleuchten und Schildkrötenschlupf gehören in die warme Zeit
      wahl: [
        {
          text: 'Tief übers Wasser gleiten',
          ergebnis: {
            text: 'Der Luftzug von {name|deinem Drachen} streift die Wellenkämme und zieht leuchtende Bänder aus blauem Licht, bevor ihr am stillen Strand aufsetzt.',
            bindung: 2, stimmung: 2, schliesstAb: true,
          },
        },
        {
          text: 'In der Bucht landen',
          ergebnis: {
            text: 'Sanft setzt {name} im feuchten Sand auf. Jede Pranke hinterlässt einen blauen Umriss im Dunkeln.',
            bindung: 2, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: '{name} hineinspringen lassen',
          oeffnetDurch: { art: 'wesen', zug: 'ungestuem' },
          ergebnis: {
            text: 'Mit einem gewaltigen Satz wirft sich {name} in die Brandung. Eine Fontäne aus blauem Licht regnet über euch beide herab!',
            bindung: 2, stimmung: 3, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'leuchten-schildkroeten',
      ziel: 'nebelinseln',
      titel: 'Die Bucht der Schildkröten',
      text: 'Der Sand bewegt sich: Hunderte winzige Schildkröten schlüpfen und krabbeln auf eure blau glimmenden Spuren statt zum Meer. Oben kreisen Möwen.',
      amSelbenTag: true,
      passtZu: { wesen: ['vorsichtig', 'gelassen'] },
      wahl: [
        {
          text: 'Still sitzen und warten',
          ergebnis: {
            text: 'Ihr rührt euch nicht, bis eure Spuren verlöschen. Eine nach der anderen dreht um und erreicht sicher das blaue Wasser.',
            bindung: 2.5, stimmung: 2, fundstueck: 'leuchtmuschel', schliesstAb: true,
          },
        },
        {
          text: 'Eine Rinne ziehen',
          ergebnis: {
            text: 'Du ziehst eine Rinne im Sand, {name} eine breitere mit dem Schwanz. Die Kleinen purzeln fröhlich dem Meer entgegen.',
            bindung: 2.5, stimmung: 2, fundstueck: 'leuchtmuschel', schliesstAb: true,
          },
        },
        {
          text: '{name} wachen lassen',
          oeffnetDurch: { art: 'wesen', zug: 'vorsichtig' },
          ergebnis: {
            text: '{name} setzt jede Pranke behutsam zwischen die Kleinen und wölbt den Körper schützend über sie. Keine Möwe wagt sich herab.',
            bindung: 3.5, stimmung: 2, fundstueck: 'leuchtmuschel', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
