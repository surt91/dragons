import type { AbenteuerDef } from '../abenteuerketten.ts';
import { IM_WINTER } from '../ausfluege.ts';

// L4 Abenteuer B (ADR 0032): Bannstück 2 im vereisten Leuchtturm.
export const kaltesLicht = {
  name: 'Das kalte Licht',
  ziel: 'kueste',
  geruecht: 'laterne',
  stationen: [
    {
      id: 'laterne-klippe',
      ziel: 'kueste',
      titel: 'Der Leuchtturm auf der Klippe',
      text: 'Über dem stillen Meer ragt der alte Steinleuchtturm auf der Landzunge. Obwohl die Luft mild ist, hängen blasse Eiszapfen an seiner Galerie. {name} drückt sich wachsam an deine Seite.',
      textJe: [{ wenn: [IM_WINTER], text: 'Über dem stillen Meer ragt der alte Steinleuchtturm auf der Landzunge. Von der Klippe ist der Schnee in der milden Seeluft längst getaut, doch an der Galerie hängen noch immer blasse Eiszapfen. {name} drückt sich wachsam an deine Seite.' }],
      passtZu: { wesen: ['vorsichtig', 'mutig'] },
      wahl: [
        {
          text: 'Die Holztür öffnen und hinaufsteigen',
          ergebnis: {
            text: 'Die Treppe knarrt unter euren Schritten. Je höher ihr steigt, desto kühler wird die Luft im Turm.',
            bindung: 1.5, schliesstAb: true,
          },
        },
        {
          text: 'Zuerst um den Turm spähen',
          oeffnetDurch: { art: 'wesen', zug: 'vorsichtig' },
          ergebnis: {
            text: '{name} prüft die Klippe und die Fensterbögen. Niemand ist im Turm, nur die seltsame Kälte aus der obersten Kammer.',
            bindung: 2, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: 'An der Tür erst lauschen',
          ergebnis: {
            text: 'Drinnen ist es still, nur der Wind summt in der Treppe. {name} drängt sich an deine Seite, und gemeinsam steigt ihr hinauf in die Kälte.',
            bindung: 1.5, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'laterne-turm',
      ziel: 'kueste',
      titel: 'Die vereiste Turmkammer',
      text: 'Durch hohe Bogenfenster fällt helles Tageslicht auf vereiste Steinstufen. Auf einem niedrigen Podest steht eine alte Messing-Sturmlaterne, ganz von feinem Eis überzogen.',
      amSelbenTag: true,
      passtZu: { wesen: ['neugierig', 'gelassen'] },
      wahl: [
        {
          text: 'Die Laterne hinauftragen',
          ergebnis: {
            text: 'Der Griff ist kalt wie Wintereisen. Du trägst die Laterne behutsam die schmale Wendeltreppe hinauf in die helle Kammer. {name} bleibt dir Stufe für Stufe dicht auf den Fersen.',
            bindung: 1.5, schliesstAb: true,
          },
        },
        {
          text: 'Die Laterne vorsichtig anhauchen',
          ergebnis: {
            text: 'Du hältst die Laterne ans offene Bogenfenster, und ein kleiner warmer Hauch von {name|deinem Drachen} lässt erste Tropfen vom Glas perlen. Oben in der Galerie lässt sich das Eis lösen.',
            bindung: 2, stimmung: 1, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'laterne-licht',
      ziel: 'kueste',
      titel: 'Wärme über dem Meer',
      text: 'Oben in der hohen Glasgalerie weht salzige Seeluft herein. Auf dem Messingständer steht die Laterne, kalt und stumm. Vielleicht nimmt ihr ein gezielter Funke den Frost.',
      amSelbenTag: true,
      passtZu: { wesen: ['ehrgeizig', 'mutig'] },
      ausklang: {
        id: 'laterne-licht-ausklang',
        titel: 'Am Fuß des Turms',
        bild: 'laterne-klippe',
        misslungen: 'Unten am Turm riecht es nach Salz und Tang. Oben in der Galerie steht die Laterne noch im Reif. Sie läuft euch nicht davon, und mitnehmen ließe sie sich auch ohne Funken.',
        wahl: [
          {
            text: 'Heimgehen',
            ergebnis: { text: 'Auf dem Klippenweg schnaubt {name} leise, als wollte {er} es gleich noch einmal versuchen.', bindung: 0.5 },
          },
          {
            text: 'Den Möwen zusehen',
            ergebnis: { text: 'Ihr setzt euch auf einen Felsen und seht den Möwen zu, bis der Ärger verflogen ist.', bindung: 0.5, stimmung: 1 },
          },
        ],
      },
      wahl: [
        {
          text: 'Die Laterne mitnehmen',
          ergebnis: {
            text: 'Du packst die Laterne sorgsam ein und steigst den Turm hinab zu {name|deinem Drachen}. Zu Hause wird sich zeigen, was ihr fehlt.',
            bindung: 2, schliesstAb: true,
          },
        },
        {
          text: 'Mit einem Funken wärmen',
          probe: { art: 'disziplin', kulisse: 'laterne', schwierigkeit: 36 },
          ergebnis: {
            text: 'Durch die offene Galerietür setzt {name} einen feinen Funken an die Laterne. Der Reif springt vom Glas, doch der Docht glimmt nur kurz und erlischt. Ihr nehmt sie mit.',
            bindung: 3, erfahrung: { disziplin: 'zielschiessen', wert: 1 }, schliesstAb: true,
          },
          misslungen: {
            text: 'Der Funke streift nur das kalte Glas und erlischt. Ihr kehrt heim und versucht es ein andermal erneut.',
            bindung: 0.5, erschoepfung: 0.03,
          },
        },
        {
          text: 'Den Frost mit Odem tauen',
          oeffnetDurch: { art: 'wert', attribut: 'odemKraft', ab: 35 },
          ergebnis: {
            text: 'Von der offenen Brüstung draußen lässt ein ruhiger, warmer Atemzug von {name|deinem Drachen} den Frost perlen. Der Docht bleibt dunkel, aber nun lässt sich die Laterne gut tragen.',
            bindung: 3, stimmung: 1, erfahrung: { disziplin: 'zielschiessen', wert: 1 }, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'laterne-heimweg',
      ziel: 'kueste',
      titel: 'Die Laterne im Arm',
      text: 'Am Fuß des Turms wartet {name}. Der erste Frost taut in der Seeluft von der Sturmlaterne, doch im Behälter ist das Öl erstarrt und der Docht verglast. Unten rauscht das Meer.',
      amSelbenTag: true,
      passtZu: { wesen: ['vorsichtig', 'gelassen'] },
      wahl: [
        {
          text: 'Die Laterne sicher einwickeln',
          ergebnis: {
            text: 'Du wickelst die Laterne in deine Jacke, und {name} trägt sie behutsam heim. Normales Lampenöl friert darin sofort wieder zu. Kapitänin Wiebke in Salzhafen kennt die alten See-Laternen und weiß Rat.',
            bindung: 2, besonderesFundstueck: 'bannstueckLaterne', geruecht: 'harzoel', schliesstAb: true,
          },
        },
        {
          text: 'Noch aufs Meer hinausschauen',
          ergebnis: {
            text: 'Ihr setzt euch auf die Klippe, die kühle Laterne zwischen euch. Draußen zieht ein Kutter Richtung Salzhafen. Kapitänin Wiebke dort kennt das Harzöl, mit dem alte Laternen selbst im Frost brennen.',
            bindung: 2, stimmung: 1, besonderesFundstueck: 'bannstueckLaterne', geruecht: 'harzoel', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
