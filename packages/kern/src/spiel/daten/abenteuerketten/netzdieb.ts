import type { AbenteuerDef } from '../abenteuerketten.ts';

export const netzdieb = {
  name: 'Der Netzdieb von Salzhafen',
  ziel: 'kueste',
  geruecht: 'netzdieb',
  stationen: [
    {
      id: 'netzdieb-steg',
      ziel: 'kueste',
      titel: 'Nachtwache am Steg',
      text: 'Der Mond glitzert auf dem Wasser am Steg von Salzhafen. Reusen, Netze und ein Bündel grüner Glasschwimmer hängen am Geländer. Plötzlich kräuselt sich die Oberfläche.',
      passtZu: { wesen: ['neugierig', 'vorsichtig'], beschaeftigung: ['schwimmen'] },
      wahl: [
        {
          text: 'Einen Glasschwimmer auslegen',
          ergebnis: {
            text: 'Du löst eine der grünen Glaskugeln vom Geländer und rollst sie an den Rand. Sofort schießt ein Schatten durchs Wasser und zieht das nächste Netz mit sich hinaus.',
            bindung: 1.5, schliesstAb: true,
          },
        },
        {
          text: 'Im Boot warten',
          ergebnis: {
            text: 'Unter dem Steg hört ihr leises Plätschern und ein vergnügtes Pfeifen. Ein Netz rutscht lautlos ins Wasser und treibt davon.',
            bindung: 1.5, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: 'Heimgehen, es wird kalt',
          ergebnis: {
            text: 'Die Nachtluft beißt. Ihr kehrt um – der Dieb wird auch in der nächsten Nacht wiederkommen.',
            bindung: 0.5, stimmung: 1,
          },
        },
        {
          text: '{name} ins Wasser lassen',
          oeffnetDurch: { art: 'beschaeftigung', beschaeftigung: 'schwimmen' },
          ergebnis: {
            text: '{name} gleitet lautlos ins kühle Meer und sieht gerade noch, wie der pfeifende Schatten samt Netz Richtung Klippen abtaucht.',
            bindung: 2, stimmung: 2, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'netzdieb-brandung',
      ziel: 'kueste',
      titel: 'Über die Brandung',
      text: 'Im Morgengrauen zieht eine nasse Schleifspur über den Sand in die schäumende Brandung. Draußen tanzen grüne Glaskugeln auf eine Klippe zu.',
      amSelbenTag: true,
      passtZu: { wesen: ['neugierig', 'ehrgeizig'] },
      ausklang: {
        id: 'netzdieb-brandung-ausklang',
        titel: 'Am Klippenfuß',
        bild: 'netzdieb-klippe',
        misslungen: 'Durchnässt steht ihr am Fuß der Klippe. Von irgendwo pfeift es vergnügt. Der kleine Dieb kennt hier jeden Winkel, aber die Schleifspur im Sand hat er vergessen.',
        wahl: [
          {
            text: 'Heimgehen und trocknen',
            ergebnis: { text: 'Ihr trottet tropfend heim. {name} schaut sich noch dreimal um.', bindung: 0.5 },
          },
          {
            text: 'Zurückpfeifen',
            ergebnis: { text: 'Du pfeifst zurück. Nach einer Pause antwortet es aus den Klippen, und {name} spitzt die Ohren.', bindung: 0.5, stimmung: 1 },
          },
        ],
      },
      wahl: [
        {
          text: 'Der Schleifspur folgen',
          ergebnis: {
            text: 'Ihr watet am Klippenfuß entlang und entdeckt hinter einer Felsnase den schmalen Eingang einer Gezeitengrotte.',
            bindung: 1.5, erschoepfung: 0.04, schliesstAb: true,
          },
        },
        {
          text: 'Über die Brandung nachsetzen',
          probe: { art: 'disziplin', kulisse: 'brandung', schwierigkeit: 38 },
          ergebnis: {
            text: '{name} streicht dicht über die Wellenkämme und sieht genau, in welche Grotte der kleine Dieb mit dem Netz abtaucht.',
            bindung: 2, erfahrung: { disziplin: 'rennen', wert: 1 }, schliesstAb: true,
          },
          misslungen: {
            text: 'Die Gischt nimmt euch die Sicht, und der Schatten verschwindet zwischen den Klippen. Beim nächsten Mal seid ihr schneller.',
            bindung: 0.5, erschoepfung: 0.04,
          },
        },
      ],
    },
    {
      id: 'netzdieb-klippe',
      ziel: 'kueste',
      titel: 'Vor der Gezeitengrotte',
      text: 'Die Flut steigt und verschließt den Eingang der Grotte. Von drinnen pfeift es vergnügt, und eine grüne Glaskugel treibt heraus. Hinein kommt man nur bei Ebbe und mit Licht.',
      amSelbenTag: true,
      passtZu: { wesen: ['vorsichtig', 'neugierig'] },
      wahl: [
        {
          text: 'Den Fischern Bescheid geben',
          ergebnis: {
            text: 'Die Fischerin hört mit offenem Mund zu. „Eine Grotte? Dann nimm eine Laterne mit. Bei Ebbe steht sie offen.“',
            bindung: 1.5, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: 'Die Stelle markieren',
          ergebnis: {
            text: '{name} schichtet drei flache Steine auf den Fels über dem Eingang. Bei Ebbe findet ihr die Grotte sicher wieder.',
            bindung: 2, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'netzdieb-grotte',
      ziel: 'kueste',
      titel: 'Die Gezeitengrotte',
      text: 'Bei Ebbe steht die Grotte offen. Im Laternenlicht hängen die gestohlenen Netze voller grüner Glasschwimmer an der Decke. Im Becken spielt ein junger Seedrache mit einer Kugel – es ging ihm nie um die Netze.',
      braucht: ['laterne'],
      passtZu: { wesen: ['neugierig', 'gelassen'] },
      wahl: [
        {
          text: 'Die Netze abnehmen',
          ergebnis: {
            text: 'Du knotest die Netze von den Glasschwimmern los und lässt ihm die Kugeln. Die Fischer zahlen Finderlohn und deuten hinüber zum alten Leuchtturm auf der Landzunge, wo nachts ein kaltes Licht brennt.',
            gold: 20, bindung: 1, geruecht: 'laterne', schliesstAb: true,
          },
        },
        {
          text: 'Einen Tausch anbieten',
          ergebnis: {
            text: 'Für deine Gürtelschnalle schiebt der Kleine drei Netze herüber. Die Fischer hängen ihm nun jede Woche eine Kugel an den Steg und erzählen vom kalten Licht im alten Leuchtturm.',
            bindung: 2.5, stimmung: 2, fundstueck: 'glaskugel', geruecht: 'laterne', schliesstAb: true,
          },
        },
        {
          text: '{name} spielen lassen',
          oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
          ergebnis: {
            text: '{name} spielt mit dem Kleinen im Becken; zum Abschied schenkt er {name|deinem Drachen} eine grüne Kugel. Am Morgen hängen alle Netze am Steg, und die Fischer raunen vom kalten Licht im Leuchtturm.',
            bindung: 3, stimmung: 2, fundstueck: 'glaskugel', beiname: 'gezeitenfreund', geruecht: 'laterne', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
