import type { AbenteuerDef } from '../abenteuerketten.ts';

// Bannstück 2 – Materialbeschaffung (entschieden 2026-12-12): Bernstein-Harzöl über Kapitänin Wiebke.
export const harzoel = {
  name: 'Das Bernstein-Harzöl',
  ziel: 'kueste',
  geruecht: 'harzoel',
  stationen: [
    {
      id: 'laterne-wiebke',
      ziel: 'kueste',
      titel: 'Bei Kapitänin Wiebke am Kai',
      text: 'Am Hafensteg von Salzhafen dreht Kapitänin Wiebke Strand die kühle Laterne in den Händen. „Das Zeichen der alten Küstenwache“, murmelt sie. „Gewöhnliches Öl gefriert darin. Nur goldenes Harzöl mit echtem Küstenbernstein brennt selbst im Sturm.“',
      passtZu: { wesen: ['neugierig', 'mutig'] },
      wahl: [
        {
          text: 'Bei Ebbe zur Bernsteinbank',
          ergebnis: {
            text: 'Wiebke zeigt dir auf der Seekarte die schmale Basaltbank draußen vor der Bucht. „Hanne Hollerbusch siedet euch das Öl im Handumdrehen – wenn ihr den Bernstein vor der Flut heraufholt.“',
            bindung: 1.5, schliesstAb: true,
          },
        },
        {
          text: 'Die Strömung der Bank lesen',
          oeffnetDurch: { art: 'eigenheit', eigenheit: 'wasserratte' },
          ergebnis: {
            text: '{name} mustert die Gischt draußen an den Klippen wie ein alter Seebär. Wiebke grinst anerkennend und gibt dir ihren großen Sammelbeutel für die Bernsteinbank mit.',
            bindung: 2.5, stimmung: 1, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'laterne-bernstein',
      ziel: 'kueste',
      titel: 'Die Bernsteinbank bei Ebbe',
      text: 'Zwischen dunklen Basaltrippen und nassem Tang schimmern goldene Bernsteinstücke im Morgenlicht. Schon rollen die ersten größeren Wellen der wiederkehrenden Flut heran.',
      amSelbenTag: true,
      passtZu: { wesen: ['ehrgeizig', 'mutig'] },
      wahl: [
        {
          text: 'Am oberen Saum sicher sammeln',
          ergebnis: {
            text: 'Mit nassen Stiefeln lest ihr genug goldene Bernsteinstücke auf, ehe die Flut steigt. Zurück in Salzhafen füllt Wiebke das gesottene Bernstein-Harzöl in ein festes Fläschchen für deine Werkbank.',
            bindung: 2, erschoepfung: 0.03, gegenstand: 'bernsteinoel', schliesstAb: true,
          },
        },
        {
          text: 'Rasch vor der Flut einsammeln',
          oeffnetDurch: { art: 'wert', attribut: 'geschwindigkeit', ab: 52 },
          ergebnis: {
            text: '{name} streicht pfeilschnell über die nassen Felsen und trägt die schönsten Bernsteinstücke zusammen, noch bevor die Brandung heranschwappt. Bald glänzt das goldene Bernstein-Harzöl in deiner Tasche.',
            bindung: 3, stimmung: 1, erfahrung: { disziplin: 'rennen', wert: 1 }, gegenstand: 'bernsteinoel', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
