import type { AbenteuerDef } from '../abenteuerketten.ts';

// Bannstück 4 – Materialbeschaffung & Spur zum Namensband (entschieden 2026-12-12): Imker Bode in Lindenau.
export const bienenwachs = {
  name: 'Imker Bodes Bienenschwarm',
  ziel: 'wald',
  geruecht: 'bienenwachs',
  stationen: [
    {
      id: 'handschuh-bode',
      ziel: 'wald',
      nachStationen: ['odila-stube'],
      nichtIm: ['winter'], // Bienen fliegen nicht, der Schwarm hängt im Grünen
      mindestPhase: 'halbstarker',
      titel: 'Imker Bodes Bienenstand',
      text: 'Am sonnigen Waldrand vor Lindenau stehen Imker Bodes geflochtene Strohkörbe. Er prüft den steifen Reiterhandschuh. „Mein Bienenwachs-Sattelfett macht selbst hundertjähriges Leder wieder weich. Aber mein stärkstes Volk ist geschwärmt. Es hängt hoch in einer Linde über dem Bach.“',
      passtZu: { wesen: ['gelassen', 'vorsichtig'] },
      wahl: [
        {
          text: 'Dem Imker beim Einfangen helfen',
          ergebnis: {
            text: 'Bode reicht dir den leichten Fangkasten und den Rauchbläser. „Wenn dein Drache ruhig bleibt, bekommen wir den Schwarm heil in den Korb.“',
            bindung: 1.5, schliesstAb: true,
          },
        },
        {
          text: 'Die Bienen ruhig betrachten',
          oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
          ergebnis: {
            text: '{name} legt sich entspannt ins Gras, während zwei Bienen neugierig über die Schnauze summen. Imker Bode strahlt: „Mit so einem ruhigen Tier ist der Schwarm schon so gut wie geborgen.“',
            bindung: 2.5, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: 'Zuerst den Korb vorbereiten',
          ergebnis: {
            text: 'Bode reibt den leeren Strohkorb mit Melisse aus und lässt dich die Tücher falten. „So ziehen sie lieber ein“, sagt er und führt euch zum Bach.',
            bindung: 1.5, stimmung: 1, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'handschuh-schwarm',
      ziel: 'wald',
      nichtIm: ['winter'],
      titel: 'Der Schwarm in der Linde',
      text: 'Hoch über dem Waldbach hängt eine goldene, summende Traube von Bienen an einem starken Lindenast. Ein falscher Ruck würde den ganzen Schwarm aufscheuchen.',
      amSelbenTag: true,
      mindestPhase: 'halbstarker',
      passtZu: { wesen: ['vorsichtig', 'gelassen'] },
      wahl: [
        {
          text: 'Den Korb behutsam hinaufheben',
          ergebnis: {
            text: '{name} hält am Stamm still, bis du den Ast erreichst und der Schwarm in den Korb gleitet. Bode schenkt dir Bienenwachs-Sattelfett und erzählt von sieben stummen Eichen, unter denen ein Namensband ruht.',
            bindung: 2.5, stimmung: 1, gegenstand: 'sattelfett', geruecht: 'namensband', schliesstAb: true,
          },
        },
        {
          text: 'Den Ast genau ansteuern',
          oeffnetDurch: { art: 'wert', attribut: 'wendigkeit', ab: 48 },
          ergebnis: {
            text: 'Ohne ein Blatt zu streifen hält {name} den Korb unter dem Ast, bis alle Bienen sitzen. Bode dankt mit Sattelfett und erzählt dir von sieben stillen Eichen im Wald, wo ein Messing-Namensband liegt.',
            bindung: 3, stimmung: 2, erfahrung: { disziplin: 'rennen', wert: 1 }, gegenstand: 'sattelfett', geruecht: 'namensband', schliesstAb: true,
          },
        },
        {
          text: 'Mit dem Rauchbläser beruhigen',
          ergebnis: {
            text: 'Du lässt den Rauch langsam aufsteigen, bis das Summen leiser wird und der Schwarm in den Korb sinkt. Bode schenkt dir Sattelfett und erzählt von sieben stummen Eichen, unter denen ein Namensband ruht.',
            bindung: 2.5, gegenstand: 'sattelfett', geruecht: 'namensband', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
