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
      nachStationen: ['odila-stube'],
      braucht: ['seil'],
      titel: 'Die weißen Kreideklippen',
      text: 'Über dem blaugrünen Meer ragen die hellen Kreideklippen der Küste auf. Auf halber Höhe schimmert eine reine Ader schneeweißer Kreide, ganz ohne Kies und Sand.',
      passtZu: { wesen: ['mutig', 'vorsichtig'] },
      wahl: [
        {
          text: 'Am Seil zur Ader absteigen',
          ergebnis: {
            text: 'Gut gesichert am Seil brichst du reine, pudrige Schlämmkreide in deinen Beutel. Damit lässt sich das Messingschild an der Werkbank blank reiben – danach solltest du den freigelegten Namen Odila zeigen.',
            bindung: 2, erschoepfung: 0.03, gegenstand: 'polierkreide', schliesstAb: true,
          },
        },
        {
          text: 'Die reine Ader sauber lösen',
          oeffnetDurch: { art: 'wert', attribut: 'praezision', ab: 48 },
          ergebnis: {
            text: 'Mit sicherem Blick zeigt {name} dir die feinste Stelle der Wand, und du füllst am Seil rasch einen ganzen Beutel reiner weißer Schlämmkreide. Nun kannst du das Namensband an der Werkbank polieren und Odila zeigen.',
            bindung: 2.5, stimmung: 1, gegenstand: 'polierkreide', schliesstAb: true,
          },
        },
        {
          text: 'Von unten Kreide auflesen',
          ergebnis: {
            text: 'Du sicherst dich am Seil gegen die Brandung und sammelst reine Brocken vom Fuß der Klippe. Zerrieben poliert die Kreide das Messingschild an der Werkbank blank. Den Namen zeigst du dann am besten Odila.',
            bindung: 1.5, erschoepfung: 0.04, gegenstand: 'polierkreide', schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'odila-name',
      ziel: 'bergsee',
      nachBannstuecken: ['bannstueckNamensband'],
      titel: 'Der Name in der Chronik',
      text: 'In Odilas Stube legst du das an der Werkbank blank polierte Messingschild auf den Tisch. Klar und warm leuchten die Buchstaben hervor: „Grauschwinge“. Odila hält kurz den Atem an und greift nach den alten Reiterregistern.',
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Nach dem letzten Horst fragen',
          ergebnis: {
            text: '„Nun kennt ihn wieder jemand beim Namen“, flüstert Odila und schlägt das alte Reiterregister auf. „Hier steht sein letzter Horst: Hoch auf dem Wachgrat am Wolkenkamm bewahrte Grauschwinge ein steinernes Ei.“',
            bindung: 2.5, stimmung: 1, geruecht: 'steinei', schliesstAb: true,
          },
        },
        {
          text: '{name} zu Odila treten lassen',
          oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
          ergebnis: {
            text: '{name} legt den Kopf behutsam auf Odilas Knie. Mit feuchten Augen findet sie Grauschwinges Eintrag im Reiterregister: ein kaltes Steinei in seinem letzten Horst hoch am Wachgrat des Wolkenkamms.',
            bindung: 3, stimmung: 2, geruecht: 'steinei', schliesstAb: true,
          },
        },
        {
          text: 'Den Namen laut vorlesen',
          ergebnis: {
            text: '„Grauschwinge“, sagst du in die stille Stube. Odila nickt und blättert, bis ihr Finger auf einer Zeile ruht: Sein letzter Horst lag am Wachgrat des Wolkenkamms, darin ein steinernes Ei.',
            bindung: 2.5, stimmung: 1, geruecht: 'steinei', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
