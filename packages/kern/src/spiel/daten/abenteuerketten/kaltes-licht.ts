import type { AbenteuerDef } from '../abenteuerketten.ts';

// L4 Abenteuer B (ADR 0032, vorläufig, abzunehmen): Bannstück 2 im vereisten Leuchtturm.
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
      ],
    },
    {
      id: 'laterne-turm',
      ziel: 'kueste',
      titel: 'Die vereiste Turmkammer',
      text: 'Durch hohe Bogenfenster fällt helles Tageslicht auf bereifte Steinstufen. Auf einem niedrigen Podest steht eine alte Messing-Sturmlaterne, ganz von feinem Eis überzogen.',
      amSelbenTag: true,
      passtZu: { wesen: ['neugierig', 'gelassen'] },
      wahl: [
        {
          text: 'Die Laterne hinauftragen',
          ergebnis: {
            text: 'Der Griff ist kalt wie Wintereisen. Du trägst die Laterne behutsam die schmale Wendeltreppe hinauf in die helle Laternenkammer, während {name} dir Stufe für Stufe dicht auf den Fersen bleibt.',
            bindung: 1.5, schliesstAb: true,
          },
        },
        {
          text: 'Die Laterne vorsichtig anhauchen',
          ergebnis: {
            text: 'Du hältst die Laterne ans offene Bogenfenster, und ein kleiner warmer Hauch von {name} lässt erste Tropfen vom Glas perlen. Oben in der Galerie lässt sich das Eis lösen.',
            bindung: 2, stimmung: 1, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'laterne-licht',
      ziel: 'kueste',
      titel: 'Wärme über dem Meer',
      text: 'Oben in der hohen Glasgalerie weht salzige Seeluft herein. Auf dem Messingständer steht die Laterne – mit einem gezielten Funken oder an der Werkbank lässt sich ihr Licht wandeln.',
      amSelbenTag: true,
      passtZu: { wesen: ['ehrgeizig', 'mutig'] },
      wahl: [
        {
          text: 'Die Laterne mitnehmen',
          ergebnis: {
            text: 'Du packst die Laterne sorgsam ein und steigst den Turm hinab zu {name}. An der Werkbank kann {er} sie in Ruhe mit warmem Odem entzünden.',
            bindung: 2, schliesstAb: true,
          },
        },
        {
          text: 'Mit einem Funken wärmen',
          probe: { art: 'disziplin', kulisse: 'laterne', schwierigkeit: 36 },
          ergebnis: {
            text: 'Durch die offene Galerietür setzt {name} einen feinen Funken an den Docht. Ein erster warmer Schimmer flackert auf – an der Werkbank vollendet ihr das Werk.',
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
            text: 'Von der offenen Brüstung draußen lässt ein ruhiger, warmer Atemzug von {name} den Frost perlen. An der Werkbank gebt ihr der Laterne endgültig ihr warmes Licht zurück.',
            bindung: 3, stimmung: 1, erfahrung: { disziplin: 'zielschiessen', wert: 1 }, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'laterne-heimweg',
      ziel: 'kueste',
      titel: 'Die Laterne im Arm',
      text: 'Am Fuß des Turms wartet {name}. Der erste Frost taut in der milden Seeluft von der Sturmlaterne, doch im Behälter ist das Öl erstarrt und der Docht verglast. Unten rauscht das Meer.',
      amSelbenTag: true,
      passtZu: { wesen: ['vorsichtig', 'gelassen'] },
      wahl: [
        {
          text: 'Die Laterne sicher einschlagen',
          ergebnis: {
            text: 'Du wickelst die Laterne in deine Jacke, und {name} trägt sie behutsam heim. Normales Lampenöl friert darin sofort wieder zu – Kapitänin Wiebke in Salzhafen kennt die alten See-Laternen und weiß Rat.',
            bindung: 2, besonderesFundstueck: 'bannstueckLaterne', geruecht: 'harzoel', schliesstAb: true,
          },
        },
        {
          text: 'Noch aufs Meer hinausschauen',
          ergebnis: {
            text: 'Ihr setzt euch auf die Klippe, die kühle Laterne zwischen euch. Draußen zieht ein Kutter Richtung Salzhafen – Kapitänin Wiebke dort kennt das Harzöl, mit dem alte Küstenlaternen selbst im Frost brennen.',
            bindung: 2, stimmung: 1, besonderesFundstueck: 'bannstueckLaterne', geruecht: 'harzoel', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
