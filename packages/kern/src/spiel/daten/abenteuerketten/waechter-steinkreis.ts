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
      ],
    },
    {
      id: 'steinkreis-waechter',
      ziel: 'nebelinseln',
      titel: 'Der wilde Wyvern',
      text: 'Auf dem bemoosten Felsblock breitet ein wilder Wyvern warnend die Schwingen aus. Er bewacht den Steinkreis wie sein eigenes Revier, und {name} spannt die Muskeln.',
      amSelbenTag: true,
      passtZu: { wesen: ['mutig', 'ehrgeizig'] },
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
            text: '{name} tritt furchtlos vor und breitet die Schwingen weit aus. Der wilde Wyvern zögert kurz, neigt den Kopf und fliegt über das Meer davon.',
            bindung: 2.5, stimmung: 1, erfahrung: { disziplin: 'kampf', wert: 1 }, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'steinkreis-harfe',
      ziel: 'nebelinseln',
      titel: 'Die Windharfe im Kreis',
      text: 'Der Nebel lichtet sich über den stillen Steinen. Genau zwischen zwei hohen Menhiren steht eine alte Windharfe aus Treibholz und Messing, deren Saiten fein bereift sind.',
      amSelbenTag: true,
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Die Windharfe behutsam bergen',
          ergebnis: {
            text: 'Du hebst die Windharfe vorsichtig aus dem Kreis. Im Kästchen am Fuß liegen noch unversehrte Messing-Harfensaiten – und ein eingeritzter Verweis auf einen Reiterhandschuh in einer Eisspalte am Bergsee.',
            bindung: 2.5, stimmung: 1, besonderesFundstueck: 'bannstueckWindharfe', gegenstand: 'harfensaiten', geruecht: 'handschuh', schliesstAb: true,
          },
        },
        {
          text: 'Den letzten Ton abwarten',
          ergebnis: {
            text: 'Ein stiller Windstoß lässt die Saiten noch einmal klar aufklingen. Dann nimmst du die Windharfe samt dem Bündel Messingsaiten mit – am Rahmen nennt eine Kerbe den Bergsee und den Handschuh des letzten Reiters.',
            bindung: 3, stimmung: 2, besonderesFundstueck: 'bannstueckWindharfe', gegenstand: 'harfensaiten', geruecht: 'handschuh', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
