import type { AbenteuerDef } from '../abenteuerketten.ts';

// Bannstück 5 – Materialbeschaffung & Spur zum Steinei (entschieden 2026-12-12): Kreideklippen & Odilas Chronik.
export const kreideklippe = {
  name: 'Die weiße Kreideader',
  ziel: 'kueste',
  geruecht: 'kreideklippe',
  stationen: [
    {
      id: 'namensband-kreide',
      ziel: 'kueste',
      titel: 'Die weißen Kreideklippen',
      text: 'Über dem blaugrünen Meer ragen die hellen Kreideklippen der Küste auf. Auf halber Höhe schimmert eine reine Ader schneeweißer Kreide, ganz ohne Kies und Sand.',
      passtZu: { wesen: ['mutig', 'vorsichtig'] },
      wahl: [
        {
          text: 'Behutsam an der Wand lösen',
          ergebnis: {
            text: 'Über einen schmalen Pfad brichst du reine, pudrige Schlämmkreide in deinen Beutel. Damit lässt sich das Messingschild an der Werkbank blank reiben – und Odila sollte den Namen bald sehen.',
            bindung: 2, erschoepfung: 0.03, gegenstand: 'polierkreide', schliesstAb: true,
          },
        },
        {
          text: 'Die reine Ader sauber lösen',
          oeffnetDurch: { art: 'wert', attribut: 'praezision', ab: 48 },
          ergebnis: {
            text: 'Mit sicherem Blick zeigt {name} dir die feinste Stelle der Wand, und du füllst rasch einen ganzen Beutel reiner weißer Schlämmkreide. Nun kannst du den Namen auf dem Messingschild freilegen und Odila zeigen.',
            bindung: 2.5, stimmung: 1, gegenstand: 'polierkreide', schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'odila-name',
      ziel: 'bergsee',
      titel: 'Der Name in der Chronik',
      text: 'In Odilas Stube reibst du eine Ecke des Messingschilds mit etwas weißer Kreide ab. Unter dem Grünspan schimmern klare Buchstaben hervor: „Grauschwinge“. Odila hält kurz den Atem an.',
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Nach dem letzten Bannstück fragen',
          ergebnis: {
            text: '„Nun kennt ihn wieder jemand beim Namen“, flüstert Odila und schlägt die letzte Chronikseite auf. „Hoch auf dem Wachgrat am Wolkenkamm bewahrte Grauschwinge ein steinernes Ei im Horst.“',
            bindung: 2.5, stimmung: 1, geruecht: 'steinei', schliesstAb: true,
          },
        },
        {
          text: '{name} zu Odila treten lassen',
          oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
          ergebnis: {
            text: '{name} legt den Kopf behutsam auf Odilas Knie. Mit feuchten Augen erzählt sie vom traurigsten Stück der Chronik: einem kalten Steinei in einem vergessenen Horst hoch am Wachgrat des Wolkenkamms.',
            bindung: 3, stimmung: 2, geruecht: 'steinei', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
