import type { AbenteuerDef } from '../abenteuerketten.ts';

// Bannstück 3 – Rückkehr zu Odila & Saiten bei Schmiedin Gerda (entschieden 2026-12-12, Variante B).
export const odilaHarfe = {
  name: 'Neue Saiten für die Windharfe',
  ziel: 'bergsee',
  geruecht: 'odilaHarfe',
  stationen: [
    {
      id: 'odila-harfe',
      ziel: 'bergsee',
      nachStationen: ['odila-stube'],
      titel: 'Die stumme Harfe bei Odila',
      text: 'Odila streicht behutsam über das Treibholz der Windharfe. „Sie hing auf der Brüstung der Drachenwarte und sang dem alten Wächter nach langen Flügen in den Schlaf“, sagt sie. „Gewöhnlicher Draht reißt im Frost – nur Schmiedin Gerda in Eisenbach kann feine Messingsaiten nach meinen Maßen ziehen.“',
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Die Saitenmaße mitnehmen',
          ergebnis: {
            text: 'Odila schreibt dir Stärke, Länge und Zahl der Stimmwirbel sorgfältig auf ein Blatt. „Mit Gerdas Messingdraht und warmer Esse findet die Harfe ihren alten Klang wieder.“',
            bindung: 2, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: 'Die alten Saitenmaße prüfen',
          oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
          ergebnis: {
            text: '{name} späht neugierig über die Skizzen der Stimmwirbel. Odila schmunzelt, erklärt dir das genaue Spiel der Saiten und gibt dir die Maße für Schmiedin Gerda in Eisenbach mit.',
            bindung: 2.5, stimmung: 2, schliesstAb: true,
          },
        },
        {
          text: 'Nach dem Harfenlied fragen',
          ergebnis: {
            text: 'Odila summt eine alte, langsame Melodie, und {name} hört mit schiefem Kopf zu. Dann schreibt sie dir die Maße der Saiten für Schmiedin Gerda in Eisenbach auf.',
            bindung: 2.5, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'harfe-saiten',
      ziel: 'wald',
      braucht: ['seil'],
      titel: 'Messingdraht in Eisenbach',
      text: 'In Eisenbach am Waldrand mustert Schmiedin Gerda Odilas Saitenmaße und das schwere Drahtzieheisen. „Feines Glockenmessing habe ich da“, sagt sie. „Hilf mir erst, das klemmende Schleusenrad am Hammerbach zu lösen. Dann ziehe ich dir ein Bündel Saiten.“',
      passtZu: { wesen: ['mutig', 'ehrgeizig'] },
      wahl: [
        {
          text: 'Das Schleusenrad gemeinsam lösen',
          ergebnis: {
            text: 'Mit dem Seil und gemeinsamer Kraft bekommt ihr das nasse Holzrad frei, und der Hammerbach rauscht wieder. Wie versprochen zieht Gerda dir ein blankes Bündel Messing-Harfensaiten samt Stimmwirbeln für die Werkbank.',
            bindung: 2, erschoepfung: 0.03, gegenstand: 'harfensaiten', schliesstAb: true,
          },
        },
        {
          text: 'Das Rad mit Kraft freistemmen',
          oeffnetDurch: { art: 'wert', attribut: 'staerke', ab: 46 },
          ergebnis: {
            text: '{name} stemmt sich mit ruhiger Wucht gegen den Balken, bis das Schleusenrad mühelos anläuft. Schmiedin Gerda lacht laut und überreicht dir das frisch gezogene Bündel Messing-Harfensaiten.',
            bindung: 2.5, stimmung: 1, erfahrung: { disziplin: 'kampf', wert: 1 }, gegenstand: 'harfensaiten', schliesstAb: true,
          },
        },
        {
          text: 'Erst den Schlamm wegräumen',
          ergebnis: {
            text: 'Du bindest dich am Seil fest und räumst Schlamm und Äste aus dem Bach, bis das Rad von selbst anläuft. Gerda hält Wort und zieht dir ein Bündel Messing-Harfensaiten.',
            bindung: 2, erschoepfung: 0.02, gegenstand: 'harfensaiten', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
