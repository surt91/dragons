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
      mindestPhase: 'halbstarker',
      titel: 'Imker Bodes Bienenstand',
      text: 'Am sonnigen Waldrand vor Lindenau stehen Imker Bodes geflochtene Strohkörbe. Er prüft den steifen Reiterhandschuh. „Mein Bienenwachs-Sattelfett macht selbst hundertjähriges Leder wieder weich – doch mein stärkstes Volk ist geschwärmt und hängt hoch in einer Linde über dem Bach.“',
      passtZu: { wesen: ['gelassen', 'vorsichtig'] },
      wahl: [
        {
          text: 'Dem Imker beim Einfangen helfen',
          ergebnis: {
            text: 'Bode reicht dir den leichten Fangkasten und den Raucher. „Wenn dein Drache ruhig bleibt, bekommen wir den Schwarm heil in den Korb.“',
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
      ],
    },
    {
      id: 'handschuh-schwarm',
      ziel: 'wald',
      titel: 'Der Schwarm in der Linde',
      text: 'Hoch über dem Waldbach hängt eine goldene, summende Traube von Bienen an einem starken Lindenast. Ein falscher Ruck würde den ganzen Schwarm aufscheuchen.',
      amSelbenTag: true,
      mindestPhase: 'halbstarker',
      passtZu: { wesen: ['vorsichtig', 'gelassen'] },
      wahl: [
        {
          text: 'Den Korb behutsam hinaufheben',
          ergebnis: {
            text: 'Ruhig hebt {name} dich bis zum Ast, bis der Schwarm sanft in den Korb gleitet. Bode schenkt dir sein Bienenwachs-Sattelfett und erzählt von sieben stummen Eichen im Wald, unter denen ein Namensband ruht.',
            bindung: 2.5, stimmung: 1, gegenstand: 'sattelfett', geruecht: 'namensband', schliesstAb: true,
          },
        },
        {
          text: 'Den Ast genau ansteuern',
          oeffnetDurch: { art: 'wert', attribut: 'wendigkeit', ab: 48 },
          ergebnis: {
            text: 'Ohne ein Blatt zu streifen hält {name} den Korb unter dem Ast, bis alle Bienen sitzen. Bode dankt mit Sattelfett und weist dich zu sieben stillen Eichen im Wald, wo ein Messing-Namensband liegt.',
            bindung: 3, stimmung: 2, erfahrung: { disziplin: 'rennen', wert: 1 }, gegenstand: 'sattelfett', geruecht: 'namensband', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
