import type { AbenteuerDef } from '../abenteuerketten.ts';

export const schlittenbahn = {
  name: 'Die längste Schlittenbahn der Welt',
  ziel: 'wald',
  geruecht: 'schlittenbahn',
  stationen: [
    {
      id: 'schlitten-hang',
      ziel: 'wald',
      titel: 'Am Waldhang',
      text: 'Am verschneiten Hang stehen zwölf Kinder, sechs Schlitten und Lehrerin Mathilde mit einer dampfenden Teekanne. Die Bahn endet in einer weichen Schneewehe.',
      jahreszeit: 'winter',
      mindestPhase: 'halbstarker',
      passtZu: { wesen: ['ehrgeizig', 'ungestuem'] },
      wahl: [
        {
          text: 'Die Schlitten hinaufziehen',
          ergebnis: {
            text: 'Sechs Schlitten hintereinander, auf jedem zwei Kinder: {name} zieht sie den Hang hinauf, als wären sie leer. Alle wollen noch einmal!',
            bindung: 2, stimmung: 2, schliesstAb: true,
          },
        },
        {
          text: 'Selbst mitfahren',
          ergebnis: {
            text: '{name} passt nicht auf den großen Hörnerschlitten und setzt sich trotzdem. Die Fahrt endet krachend und lachend in der Schneewehe.',
            bindung: 2, stimmung: 3, schliesstAb: true,
          },
        },
        {
          text: 'Um die Wette rutschen',
          oeffnetDurch: { art: 'wesen', zug: 'ehrgeizig' },
          ergebnis: {
            text: '{name} wirft sich auf den Bauch und saust dem schnellsten Jungen von Birkenried um eine Schnauzenlänge davon. Drei Rückrennen gibt es gleich dazu!',
            bindung: 2.5, stimmung: 3, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'schlitten-drache',
      ziel: 'wald',
      titel: 'Der Schneedrache',
      text: 'Nach dem Rodeln bauen die Kinder einen lebensgroßen Drachen aus Schnee, mit drei Hörnern zu viel und Tannenzapfen als Augen. Mathilde schenkt Tee aus.',
      amSelbenTag: true,
      passtZu: { wesen: ['gelassen', 'ehrgeizig'], eigenheiten: ['angeber', 'eitel'] },
      wahl: [
        {
          text: '{name} Modell stehen lassen',
          ergebnis: {
            text: 'Stolz hält {name} den Kopf hoch, während die Kinder auf umgedrehten Schlitten den langen Kamm und den Schwanz formen. Zum Abschied bekommst du eine bunte Kinderzeichnung.',
            bindung: 2, stimmung: 2, aufdecken: 0.4, fundstueck: 'kinderzeichnung', schliesstAb: true,
          },
        },
        {
          text: 'Mitbauen',
          ergebnis: {
            text: 'Mit nassen Handschuhen formt ihr zusammen Schwanz und Rücken. Am Ende trinken alle heißen Tee um den stolzen Schneedrachen.',
            bindung: 2, stimmung: 3, fundstueck: 'kinderzeichnung', schliesstAb: true,
          },
        },
        {
          text: 'Den Schneedrachen anhauchen',
          oeffnetDurch: { art: 'wert', attribut: 'praezision', ab: 55 },
          ergebnis: {
            text: '{name} haucht den Schnee sanft an, bis er in der Winterluft wie klares Glas glänzt. Der Schneedrache wird bis zum Frühling stehen!',
            bindung: 2.5, stimmung: 3, fundstueck: 'kinderzeichnung', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
