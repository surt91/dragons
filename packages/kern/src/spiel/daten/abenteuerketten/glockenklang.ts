import type { AbenteuerDef } from '../abenteuerketten.ts';

// Bannstück 1 – Materialbeschaffung (entschieden 2026-12-12): Echte Glockenspeise aus Odilas alter Gießhütte.
export const glockenklang = {
  name: 'Odilas alte Gießhütte',
  ziel: 'bergsee',
  geruecht: 'glockenklang',
  stationen: [
    {
      id: 'glocke-giesshuette',
      ziel: 'bergsee',
      titel: 'Der Weg zur Gießhütte',
      text: 'Odila streicht über den Rand der stummen Bronzeglocke. „Sie rief einst zum Morgenflug der Reiter“, sagt sie leise. „Eisen sprengt ihren Klang. In meiner alten Gießhütte am Bergsee-Bach liegt mein letzter Barren echter Glockenbronze.“',
      passtZu: { wesen: ['mutig', 'gelassen'] },
      wahl: [
        {
          text: 'Die verklemmte Tür aufhebeln',
          ergebnis: {
            text: 'Mit einer Holzstange und kräftigem Ziehen weicht das verrostete Eisen der Gießhüttentür. Kühle, nach altem Lehm riechende Luft strömt euch entgegen.',
            bindung: 1.5, erschoepfung: 0.02, schliesstAb: true,
          },
        },
        {
          text: 'Die Eisentür aufstemmen lassen',
          oeffnetDurch: { art: 'wert', attribut: 'staerke', ab: 45 },
          ergebnis: {
            text: '{name} stemmt die Schulter ruhig gegen den Rahmen, bis der verrostete Riegel nachgibt und die alte Gießhütte weit offen liegt.',
            bindung: 2.5, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: 'Durchs Fenster einsteigen',
          ergebnis: {
            text: 'Du zwängst dich durch das schmale Fenster und schiebst den Riegel von innen zurück. {name} streckt sofort die Schnauze herein. Es riecht nach altem Lehm.',
            bindung: 1.5, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'glocke-barren',
      ziel: 'bergsee',
      titel: 'Der letzte Barren',
      text: 'Auf dem verstaubten Arbeitstisch stehen alte Lehmformen und ein rissiger Tiegel. Unter einem morschen Dachbalken schimmert grünlich ein schwerer Barren echter Glockenbronze.',
      amSelbenTag: true,
      passtZu: { wesen: ['vorsichtig', 'neugierig'] },
      wahl: [
        {
          text: 'Den Balken stützen und bergen',
          ergebnis: {
            text: 'Du klemmst einen Keil unter den morschen Balken und hebst den schweren Barren vom Tisch. An deiner Werkbank lässt sich daraus ein neuer Klöppel schmieden.',
            bindung: 2, gegenstand: 'glockenbronze', schliesstAb: true,
          },
        },
        {
          text: 'Den Barren lautlos hervorziehen',
          oeffnetDurch: { art: 'wesen', zug: 'vorsichtig' },
          ergebnis: {
            text: '{name} hält den morschen Balken behutsam im Blick, während du den Barren ohne einen Ruck herausziehst. Odila nickt dankbar: Jetzt findet die Glocke ihren Klang zurück.',
            bindung: 2.5, stimmung: 1, gegenstand: 'glockenbronze', schliesstAb: true,
          },
        },
        {
          text: 'Erst den Tisch wegrücken',
          ergebnis: {
            text: 'Stück für Stück zieht ihr den Tisch unter dem morschen Balken hervor. Dann lässt sich der Barren gefahrlos heben. An der Werkbank wird daraus ein neuer Klöppel.',
            bindung: 2, erschoepfung: 0.02, gegenstand: 'glockenbronze', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
