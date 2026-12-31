import type { AbenteuerDef } from '../abenteuerketten.ts';

// L5 Paket 1 (Abenteuer-Katalog: zu Fuß erreichbar):
export const burgbrunnen = {
  name: 'Das Gespenst im Burgbrunnen',
  ziel: 'ruinen',
  geruecht: 'burgbrunnen',
  stationen: [
    {
      id: 'brunnen-stimmen',
      ziel: 'ruinen',
      titel: 'Stimmen aus dem Brunnen',
      text: 'Der Brunnen im Burghof ist tiefer, als das Abendlicht reicht. Aus dem Schacht steigt ein langes, heiseres Jammern. {name} stellt die Nackenschuppen auf.',
      passtZu: { wesen: ['mutig', 'vorsichtig'] },
      nichtIm: ['herbst', 'winter'], // die Uhuküken sitzen nur im Frühling und Sommer im Nest
      wahl: [
        {
          text: 'Hinunterrufen',
          ergebnis: {
            text: 'Dein Ruf hallt zurück, dann kreischt es dreistimmig. Zwei gelbe Augen steigen auf: Ein Uhu landet auf dem Rand und mustert {name|deinen Drachen}.',
            bindung: 1.5, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: 'Lieber gehen',
          ergebnis: {
            text: 'Ihr geht, bevor es ganz dunkel ist. {name} dreht sich dreimal um, während das Jammern euch bis zum Tor folgt.',
            bindung: 0.5, stimmung: 1,
          },
        },
        {
          text: 'Die Laterne hinablassen',
          voraussetzungen: [{ art: 'gegenstand', gegenstand: 'laterne' }, { art: 'gegenstand', gegenstand: 'seil' }],
          ergebnis: {
            text: 'Im Lichtkegel zeigt sich ein Nestloch in der Mauer mit zwei empörten Uhuküken. Tiefer auf einem Sims sitzt ein drittes und schreit.',
            bindung: 2, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: '{name} hineinsehen lassen',
          oeffnetDurch: { art: 'wesen', zug: 'mutig' },
          ergebnis: {
            text: '{name} schiebt den Kopf bis zu den Schultern in den Schacht. Nach lautem Gezeter fährt {er} zurück. Auf der Nase klebt eine Feder.',
            bindung: 2, stimmung: 2, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'brunnen-schreihals',
      ziel: 'ruinen',
      titel: 'Der Schreihals',
      text: 'Tiefer im Schacht sitzt ein kleines Uhuküken auf einem Sims und sträubt seine Daunen. Oben auf dem Brunnenrand wacht ein alter Uhu.',
      amSelbenTag: true,
      passtZu: { wesen: ['mutig', 'gelassen'] },
      wahl: [
        {
          text: 'Den Brunneneimer hinablassen',
          ergebnis: {
            text: 'Ihr kurbelt den Eimer hinab und lockt das Junge hinein. Oben flattert es ins Nestloch zurück. Die Ziegenhirtin glaubt kein Wort, schenkt aber Ziegenkäse.',
            bindung: 2, stimmung: 2, futter: 8, fundstueck: 'uhufeder', schliesstAb: true,
          },
        },
        {
          text: 'Selbst hinabsteigen',
          voraussetzungen: [{ art: 'gegenstand', gegenstand: 'seil' }],
          ergebnis: {
            text: 'Am Seil steigst du kurz auf den Sims und setzt das Küken behutsam ins Nestloch zurück. Der Uhu schnappt leise mit dem Schnabel.',
            bindung: 2.5, stimmung: 1, fundstueck: 'uhufeder', schliesstAb: true,
          },
        },
        {
          text: '{name} hinabklettern lassen',
          oeffnetDurch: { art: 'wert', attribut: 'wendigkeit', ab: 55 },
          ergebnis: {
            text: '{name} klettert geschmeidig an den Steinen hinab, hebt das Küken sacht am Nacken ins Nest zurück und springt federnd wieder heraus.',
            bindung: 3, stimmung: 2, fundstueck: 'uhufeder', beiname: 'geisterschreck', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
