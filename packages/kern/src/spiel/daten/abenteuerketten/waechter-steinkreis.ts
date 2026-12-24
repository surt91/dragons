import type { AbenteuerDef } from '../abenteuerketten.ts';

// L4 Abenteuer D (ADR 0032, vorläufig, abzunehmen): Kampfprobe gegen den wilden Wyvern und Bannstück 3.
export const waechterSteinkreis = {
  name: 'Der Wächter am Steinkreis',
  ziel: 'nebelinseln',
  geruecht: 'windharfe',
  stationen: [
    {
      id: 'steinkreis-nebel',
      ziel: 'nebelinseln',
      titel: 'Nebel um die Menhire',
      text: 'Aus dem blassen Morgennebel der Insel ragen die hohen, bemoosten Steine des Kreises. Dazwischen klirren leise Saiten – und auf einem Felsen regt sich ein mächtiger Flügel.',
      passtZu: { wesen: ['vorsichtig', 'mutig'] },
      wahl: [
        {
          text: 'Leise in den Kreis treten',
          ergebnis: {
            text: 'Ihr schreitet zwischen den beiden größten Menhiren hindurch. Auf dem Moosfelsen rechts hebt ein wilder, grauer Wyvern den Kopf.',
            bindung: 1.5, schliesstAb: true,
          },
        },
        {
          text: 'Am Rand erst spähen',
          oeffnetDurch: { art: 'wesen', zug: 'vorsichtig' },
          ergebnis: {
            text: '{name} mustert jeden Schatten zwischen den Steinen und entdeckt den wilden Wyvern auf dem rechten Felsen, ehe er euch bemerkt.',
            bindung: 2, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: 'Dem Klang der Saiten folgen',
          ergebnis: {
            text: 'Das Klirren führt euch von Stein zu Stein bis in die Mitte. Dort hebt auf dem Moosfelsen rechts ein wilder, grauer Wyvern den Kopf.',
            bindung: 1.5, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'steinkreis-waechter',
      ziel: 'nebelinseln',
      titel: 'Der wilde Wyvern',
      text: 'Auf dem bemoosten Felsblock breitet ein wilder Wyvern warnend die Schwingen aus. Er bewacht den Steinkreis wie sein eigenes Revier, und {name} spannt die Muskeln.',
      amSelbenTag: true,
      passtZu: { wesen: ['mutig', 'ehrgeizig'] },
      ausklang: {
        id: 'steinkreis-waechter-ausklang',
        titel: 'Vor dem Steinkreis',
        bild: 'steinkreis-nebel',
        misslungen: 'Zwischen den äußeren Steinen kommt ihr zur Ruhe. Der Wyvern ist euch nicht gefolgt. Er wollte euch vertreiben, nicht verletzen. Vielleicht genügt beim nächsten Mal ruhiges Verharren.',
        wahl: [
          {
            text: '{name} in Ruhe versorgen',
            ergebnis: { text: 'Du siehst nach jeder Schramme, dann macht ihr euch langsam auf den Heimweg.', bindung: 0.5 },
          },
          {
            text: 'Den Saiten lauschen',
            ergebnis: { text: 'Aus dem Nebel klirren die Saiten herüber. Ihr hört zu, bis {name} ruhig atmet.', bindung: 0.5, stimmung: 1 },
          },
        ],
      },
      wahl: [
        {
          text: 'Den wilden Wyvern herausfordern',
          probe: { art: 'disziplin', kulisse: 'steinkreis', schwierigkeit: 42 },
          ergebnis: {
            text: '{name} besteht im ehrlichen Kräftemessen. Der wilde Wyvern senkt anerkennend den Kopf, stößt sich vom Felsen ab und verschwindet im Nebel.',
            bindung: 3, erfahrung: { disziplin: 'kampf', wert: 1.5 }, schliesstAb: true,
          },
          misslungen: {
            text: 'Der wilde Wyvern drängt {name} mit scharfen Finten zurück. Ihr weicht aus dem Kreis zurück und kehrt ein andermal wieder.',
            bindung: 0.5, erschoepfung: 0.05,
          },
        },
        {
          text: 'Vor dem Wächter ruhig verharren',
          ergebnis: {
            text: '{name} weicht keinen Schritt, greift aber auch nicht an. Nach langem, stillem Blickwechsel schwingt sich der wilde Wyvern in den Nebel davon.',
            bindung: 2, erschoepfung: 0.03, schliesstAb: true,
          },
        },
        {
          text: 'Ihm entschlossen entgegengehen',
          oeffnetDurch: { art: 'wesen', zug: 'mutig' },
          ergebnis: {
            text: '{name} tritt furchtlos vor, richtet sich zu voller Größe auf und grollt tief aus der Kehle. Der wilde Wyvern zögert kurz, neigt den Kopf und fliegt über das Meer davon.',
            bindung: 2.5, stimmung: 1, erfahrung: { disziplin: 'kampf', wert: 1 }, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'steinkreis-harfe',
      ziel: 'nebelinseln',
      titel: 'Die Windharfe im Kreis',
      text: 'Der Nebel lichtet sich über den stillen Steinen. Genau zwischen zwei hohen Menhiren steht eine alte Windharfe aus Treibholz und Messing. Die meisten ihrer Saiten sind gerissen und vom Frost zerfressen.',
      amSelbenTag: true,
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Die Windharfe behutsam bergen',
          ergebnis: {
            text: 'Du hebst die stumme Windharfe vorsichtig aus dem Kreis. Ohne neue Saiten bleibt sie kalt – du solltest sie Odila am Bergsee zeigen, sie kennt die alten Stücke der Drachenreiter und weiß, was zur Reparatur fehlt.',
            bindung: 2.5, stimmung: 1, besonderesFundstueck: 'bannstueckWindharfe', geruecht: 'odilaHarfe', schliesstAb: true,
          },
        },
        {
          text: 'Dem Wind im Rahmen lauschen',
          ergebnis: {
            text: 'Ein stiller Windstoß streicht durch die gerissenen Saiten und lässt nur ein mattes Klirren zurück. Du nimmst die Windharfe mit, um sie Odila am Bergsee zu zeigen.',
            bindung: 3, stimmung: 2, besonderesFundstueck: 'bannstueckWindharfe', geruecht: 'odilaHarfe', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
