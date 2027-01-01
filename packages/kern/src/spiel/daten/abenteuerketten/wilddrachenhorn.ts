import type { AbenteuerDef } from '../abenteuerketten.ts';

export const wilddrachenhorn = {
  name: 'Das Horn des uralten Wilddrachen',
  ziel: 'wolkenkamm',
  geruecht: 'wilddrache',
  stationen: [
    {
      id: 'horn-wolkenwand',
      ziel: 'wolkenkamm',
      titel: 'Die Wolkenwand',
      text: 'Hinter dem Grat türmt sich eine steile Wand aus weißen Wolken. Eisiger Wind pfeift über den Kamm, und {name} legt die Ohren an.',
      passtZu: { wesen: ['mutig'], beschaeftigung: ['fliegen'] },
      wahl: [
        {
          text: 'Die Wolkenwand umfliegen',
          ergebnis: {
            text: 'Ihr schraubt euch seitlich an den Wolkenbänken vorbei. Hinter dem letzten Felszacken öffnet sich der Weg zur Berglücke.',
            bindung: 1, erfahrung: { disziplin: 'rennen', wert: 0.5 }, erschoepfung: 0.04, schliesstAb: true,
          },
        },
        {
          text: 'Warten, bis sie aufreißt',
          ergebnis: {
            text: 'Ihr duckt euch hinter einen Felsen, bis der Wind die Wolken teilt. Kalt ist es, doch der Pass liegt frei vor euch.',
            bindung: 1.5, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: 'Mitten hindurchfliegen',
          oeffnetDurch: { art: 'wesen', zug: 'mutig' },
          ergebnis: {
            text: '{name} stößt furchtlos in das weiße Toben hinein und bricht auf der anderen Seite ins helle Licht durch. Ein alter Name für solche Flieger fällt dir ein.',
            bindung: 2, stimmung: 1, erfahrung: { disziplin: 'rennen', wert: 1 }, beiname: 'sturmgaenger', schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'horn-windscharte',
      ziel: 'wolkenkamm',
      titel: 'Die Windscharte',
      text: 'Zwischen zwei steilen Felswänden faucht der Sturm durch eine enge Berglücke. Dahinter schimmert ein stiller, sonniger Kessel.',
      amSelbenTag: true,
      passtZu: { wesen: ['ehrgeizig', 'mutig'], beschaeftigung: ['fliegen'] },
      ausklang: {
        id: 'horn-scharte-heimweg',
        titel: 'Über den Wolken',
        gelungen: 'Am Rand des Kessels haltet ihr an. Unten auf einer Steinplatte liegt etwas Großes, Graues und rührt sich nicht. Die Sonne sinkt schon, und {name} schaut auf dem Rückweg über die Berglücke immer wieder zurück.',
        misslungen: 'Im Windschatten eines Felsens kommt ihr zu Atem. {name} leckt eine Schramme an der Flanke und blickt zur Berglücke, wo der Sturm noch immer faucht. Dahinter muss der stille Kessel liegen.',
        wahl: [
          {
            text: 'Heimfliegen',
            ergebnis: { text: 'In weiten Bögen gleitet ihr hinab ins Tal. Unter euch ziehen die Wolken, und {name} brummt leise vor sich hin.', bindung: 0.5 },
          },
          {
            text: 'Noch eine Weile sitzen',
            ergebnis: { text: 'Ihr sitzt still nebeneinander über den Wolken, bis die Sonne tief steht. Dann geht es heim.', bindung: 0.5, stimmung: 1 },
          },
        ],
      },
      wahl: [
        {
          text: 'Durch die Windscharte fliegen',
          probe: { art: 'disziplin', kulisse: 'windscharte', schwierigkeit: 36 },
          ergebnis: {
            text: '{name} wirft sich in den Luftstrom und schießt sicher zwischen den Wänden hindurch bis zum stillen Kessel.',
            bindung: 2, erfahrung: { disziplin: 'rennen', wert: 1 }, erschoepfung: 0.04, schliesstAb: true,
          },
          misslungen: {
            text: 'Eine Fallböe drückt {name|deinen Drachen} gegen den Fels. {Er} dreht rechtzeitig ab, und ihr kehrt erschöpft auf den Kamm zurück. Ein andermal.',
            bindung: 0.5, erschoepfung: 0.04,
          },
        },
        {
          text: 'Vor der Berglücke abdrehen',
          ergebnis: {
            text: 'Heute ist der Sturm zu scharf. {name} schlägt einen weiten Bogen heimwärts und merkt sich die Felsen genau.',
            bindung: 1, stimmung: 1,
          },
        },
        {
          text: 'Durch den Windspalt gleiten',
          oeffnetDurch: { art: 'wert', attribut: 'wendigkeit', ab: 55 },
          ergebnis: {
            text: '{name} schmiegt sich eng an den Fels und tänzelt mühelos durch den schmalsten Spalt über dem Wind. Auf der anderen Seite liegt der Kessel still.',
            bindung: 2.5, stimmung: 1, erfahrung: { disziplin: 'rennen', wert: 1 }, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'horn-kessel',
      ziel: 'wolkenkamm',
      titel: 'Der Kessel des Alten',
      text: 'Im windstillen Kessel ruht auf einer Steinplatte ein uralter Wilddrache mit grauen Schuppen und gewundenen Hörnern. Er öffnet ein goldenes Auge und mustert {name|deinen Drachen}.',
      passtZu: { wesen: ['gelassen', 'vorsichtig'] },
      wahl: [
        {
          text: 'Still am Rand landen',
          ergebnis: {
            text: 'Du bleibst mit {name|deinem Drachen} am Rand des Kessels stehen. Der Alte senkt langsam den Kopf und prüft euch schweigend.',
            bindung: 1.5, schliesstAb: true,
          },
        },
        {
          text: 'Sich offen zeigen',
          ergebnis: {
            text: '{name} richtet den Hals auf und reckt sich dem Alten stolz entgegen. Ein tiefes Brummen antwortet aus der Brust des Alten.',
            bindung: 1, erfahrung: { disziplin: 'schau', wert: 1 }, schliesstAb: true,
          },
        },
        {
          text: 'Sich neben ihn legen',
          oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
          ergebnis: {
            text: '{name} legt sich ruhig auf den warmen Fels nicht weit von dem Alten. Lange atmen beide im selben Takt über den Wolken.',
            bindung: 2.5, stimmung: 2, beiname: 'wolkenruh', schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'horn-pruefung',
      ziel: 'wolkenkamm',
      titel: 'Die Prüfung des Alten',
      text: 'Der Alte erhebt sich auf den Gipfelgrat, wo der Wind fegt. Vor ihm liegt ein kleiner Kreis aus glatten Kieseln im Fels.',
      amSelbenTag: true,
      passtZu: { wesen: ['neugierig', 'ehrgeizig'] },
      wahl: [
        {
          text: 'Sich im Wettflug messen',
          ergebnis: {
            text: 'Mit gewaltigen Schlägen kreist der Alte um den Gipfel. {name} fliegt eine enge Runde neben ihm her, bis beide wieder aufsetzen.',
            bindung: 2, erfahrung: { disziplin: 'rennen', wert: 1.5 }, erschoepfung: 0.05, schliesstAb: true,
          },
        },
        {
          text: 'Dem Höhenwind standhalten',
          ergebnis: {
            text: '{name} stemmt die Krallen in den Fels und hält dem schneidenden Höhenwind stand, ohne einen Schritt zu weichen.',
            bindung: 2, erschoepfung: 0.05, schliesstAb: true,
          },
        },
        {
          text: 'Den Böen unbeirrt trotzen',
          oeffnetDurch: { art: 'wert', attribut: 'konstitution', ab: 42 },
          ergebnis: {
            text: 'Kalte Fallböen fegen über den Grat, doch {name} steht ungerührt wie ein Felsblock. Der Alte neigt anerkennend die Hörner.',
            bindung: 2.5, stimmung: 1, beiname: 'unbeirrt', schliesstAb: true,
          },
        },
        {
          text: 'Sein Steinspiel verstehen',
          oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
          ergebnis: {
            text: '{name} schiebt mit der Schnauze einen grauen Kiesel genau in die Lücke des Rings. Der Alte stößt ein leises, helles Schnauben aus.',
            bindung: 2.5, stimmung: 2, beiname: 'raetselfreund', schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'horn-geschenk',
      ziel: 'wolkenkamm',
      titel: 'Das Geschenk des Alten',
      text: 'Im späten Licht ruht der Alte wieder im Kessel. Ein altes Horn hat sich von seiner Stirn gelöst und liegt schwer auf dem flachen Fels vor euch.',
      amSelbenTag: true,
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Dem Alten danken',
          ergebnis: {
            text: 'Du verneigst dich tief, und {name} legt sanft die Schnauze neben das Horn, bevor ihr es aufhebt. Der Alte schließt die Augen.',
            bindung: 3, stimmung: 2, besonderesFundstueck: 'wilddrachenhorn', schliesstAb: true,
          },
        },
        {
          text: 'Den Proviant mit ihm teilen',
          voraussetzungen: [{ art: 'gegenstand', gegenstand: 'proviant' }],
          ergebnis: {
            text: 'Du legst Brot und Trockenfleisch auf den Stein. Der Alte schiebt dir einen vereisten Bronzesplitter hin, wie von einer Glocke, und blickt zu den fernen Burgruinen.',
            bindung: 5, stimmung: 2, besonderesFundstueck: 'wilddrachenhorn', geruecht: 'glocke', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
