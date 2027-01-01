import type { AbenteuerDef } from '../abenteuerketten.ts';
import { IM_WINTER } from '../ausfluege.ts';

/** Brief des Postmeisters nach der Drachenpost (beide Wahlen der Schlussstation). */
const BRIEF_DRACHENPOST = {
  absender: 'Postmeister Fritz, Wegscheid', stimme: 'fritz', betreff: 'Die erste Drachenpost',
  text: 'Alle drei Briefe sind angekommen, und die Antwort aus Salzhafen auch. Sie hat Ja gesagt, zum Tanz jedenfalls. Jahrelang habe ich gesagt, ein Drache trägt die Post besser als jedes Maultier. Die Tasche gehört deinem Drachen.\n\nEilige Grüße aus Wegscheid\nPostmeister Fritz',
} as const;

export const drachenpost = {
  name: 'Die Drachenpost',
  ziel: 'wald',
  geruecht: 'drachenpost',
  stationen: [
    {
      id: 'post-forsthaus',
      ziel: 'wald',
      titel: 'Der Hund vom Forsthaus',
      text: 'Das Forsthaus liegt hinter einem Lattenzaun. Am Tor hängt ein Schild mit gemaltem Hund; darunter steht der echte und bellt. {name} trägt die Posttasche.',
      passtZu: { wesen: ['gelassen', 'mutig'] },
      wahl: [
        {
          text: 'Den Brief selbst hineintragen',
          ergebnis: {
            text: 'Du kommst bis zur Tür, der Hund bis zu deinem Hosenbein. Der Förster nimmt den Brief und schneidet euch zum Trost dicken Schinken ab.',
            bindung: 1.5, stimmung: 1, futter: 8, schliesstAb: true,
          },
        },
        {
          text: '{name} vorangehen lassen',
          ergebnis: {
            text: '{name} schiebt das Tor mit der Schnauze auf. Der Hund verstummt und bellt unter der Bank weiter. Der Förster krault {name|deinem Drachen} den Hals.',
            bindung: 2, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: '{name} ans Tor legen',
          oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
          ergebnis: {
            text: '{name} legt sich vor das Tor und gähnt. Der Hund bellt, bis ihm die Luft ausgeht, und legt sich daneben. Der Förster lacht Tränen.',
            bindung: 2.5, stimmung: 2, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'post-sennhuette',
      ziel: 'bergsee',
      titel: 'Der Steig zur Sennhütte',
      text: 'Hoch über dem Bergsee klebt die Sennhütte am grünen Hang. Der schmale Pfad windet sich in engen Kurven bergauf, während Kühe gemütlich den Weg kreuzen.',
      textJe: [
        {
          wenn: [IM_WINTER],
          text: 'Hoch über dem Bergsee liegt die Sennhütte tief im Schnee. Nur der Rauch aus dem Schornstein verrät, dass jemand da ist. Der Steig ist ausgetreten, aber glatt.',
        },
      ],
      nebenDerVorigen: true,
      passtZu: { wesen: ['ehrgeizig', 'gelassen'] },
      wahl: [
        {
          text: 'Zu Fuß hinaufsteigen',
          ergebnis: {
            text: 'Oben seid ihr außer Atem, doch die Sennerin strahlt über den Brief. Sie packt euch mehr Bergkäse ein, als ihr tragen könnt.',
            bindung: 1.5, futter: 10, erschoepfung: 0.04, schliesstAb: true,
          },
        },
        {
          text: 'Am See rasten',
          ergebnis: {
            text: 'Heute ist der Hang zu steil. Ihr rastet am kühlen Wasser und hebt euch den Brief der Sennerin für das nächste Mal auf.',
            bindung: 0.5, stimmung: 1,
          },
        },
        {
          text: '{name} allein hinaufschicken',
          oeffnetDurch: { art: 'wert', attribut: 'ausdauer', ab: 55 },
          ergebnis: {
            text: '{name} steigt leichtfüßig hinauf, gibt den Brief ab und kommt mit einem Laib Bergkäse in der Tasche wieder herunter.',
            bindung: 2.5, stimmung: 1, futter: 10, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'post-hafen',
      ziel: 'kueste',
      titel: 'Die Kapitänin legt ab',
      text: 'Im Hafen von Salzhafen löst Kapitänin Wiebke Strand eben die Leinen ihres Kutters. Ihr Brief ist von Postmeister Fritz selbst und liegt noch in der Tasche.',
      nebenDerVorigen: true,
      passtZu: { wesen: ['ehrgeizig', 'mutig'], beschaeftigung: ['fliegen'] },
      ausklang: {
        id: 'post-hafen-ausklang',
        titel: 'Zurück am Hafen',
        bild: 'post-hafen',
        misslungen: 'Das Segel wird kleiner und verschwindet hinter der Landzunge. Der Brief steckt noch in der Tasche. Der Hafenmeister tröstet euch: Wiebke legt bald wieder an.',
        wahl: [
          {
            text: 'Den Brief gut verwahren',
            ergebnis: { text: 'Du schiebst den Brief tief in die Posttasche, und ihr macht euch auf den Heimweg.', bindung: 0.5 },
          },
          {
            text: 'Am Steg etwas essen',
            ergebnis: { text: 'Ein Fischer teilt sein Brot mit euch. {name} bekommt den größeren Teil.', bindung: 0.5, stimmung: 1 },
          },
        ],
      },
      wahl: [
        {
          text: 'Vom Steg aus rufen',
          ergebnis: {
            text: 'Die Kapitänin wendet noch einmal an den Steg, liest den Brief und kritzelt gleich eine Antwort für Fritz auf die Rückseite.',
            bindung: 2, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: 'Dem Kutter nachfliegen',
          probe: { art: 'disziplin', kulisse: 'hafenausfahrt', schwierigkeit: 40 },
          ergebnis: {
            text: '{name} schießt über die Brandung und landet punktgenau auf dem Vorschiff! Wiebke lacht, liest den Brief und steckt {name|deinem Drachen} eine Antwort für Fritz zu.',
            bindung: 2.5, stimmung: 2, erfahrung: { disziplin: 'rennen', wert: 1 }, schliesstAb: true,
          },
          misslungen: {
            text: 'Eine steife Böe drückt {name|deinen Drachen} zurück ans Ufer. Der Kutter läuft aus, doch beim nächsten Mal passt ihr ihn ab.',
            bindung: 0.5, erschoepfung: 0.04,
          },
        },
        {
          text: 'Im Sturmflug einholen',
          oeffnetDurch: { art: 'wert', attribut: 'geschwindigkeit', ab: 55 },
          brauchtFlug: true,
          ergebnis: {
            text: 'Mühelos überholt {name} die Möwen und senkt sich sanft vor das Ruder der Kapitänin. Lachend nimmt sie den Brief und gibt eine Antwort für Fritz mit.',
            bindung: 3, stimmung: 2, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'post-poststube',
      ziel: 'wald',
      titel: 'Die leere Posttasche',
      text: 'Am Abend ist die Posttasche leer bis auf Wiebkes Antwort. In Wegscheid wartet Postmeister Fritz und will alles hören: vom Hund, vom Steig und von der Kapitänin.',
      amSelbenTag: true,
      passtZu: { wesen: ['gelassen', 'ehrgeizig'] },
      wahl: [
        {
          text: 'Fritz alles erzählen',
          ergebnis: {
            text: 'Fritz liest Wiebkes Antwort zweimal und wird rot bis unter die Mütze. Dankbar hängt er {name|deinem Drachen} die alte lederne Posttasche um.',
            bindung: 2, stimmung: 2, besonderesFundstueck: 'posttasche', brief: BRIEF_DRACHENPOST,
            schliesstAb: true,
          },
        },
        {
          text: 'Mit der Antwort vorausfliegen',
          oeffnetDurch: { art: 'wert', attribut: 'geschwindigkeit', ab: 55 },
          brauchtFlug: true,
          ergebnis: {
            text: '{name} landet mit Wiebkes Antwort vor der Poststube, bevor Fritz die Tür aufhat. „Ein Eilbote!“, ruft er begeistert und hängt {name|deinem Drachen} die alte Posttasche um.',
            bindung: 2.5, stimmung: 2, besonderesFundstueck: 'posttasche', beiname: 'eilbote', brief: BRIEF_DRACHENPOST,
            schliesstAb: true,
          },
        },
        {
          text: 'Fritz in Ruhe lesen lassen',
          ergebnis: {
            text: 'Fritz geht mit Wiebkes Antwort ans Fenster und kommt lange nicht zurück. Dann räuspert er sich und hängt {name|deinem Drachen} feierlich die alte lederne Posttasche um.',
            bindung: 2.5, stimmung: 1, besonderesFundstueck: 'posttasche', brief: BRIEF_DRACHENPOST, schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
