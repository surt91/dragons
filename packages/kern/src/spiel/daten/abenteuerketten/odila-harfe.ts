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
      titel: 'Die stumme Harfe bei Odila',
      text: 'Odila streicht behutsam über das Treibholz der Windharfe. „Sie hing auf der Brüstung der Drachenwarte und sang Grauschwinge nach langen Flügen in den Schlaf“, sagt sie. „Gewöhnlicher Draht reißt im Frost – nur Schmiedin Gerda in Eisenbach kann feine Messingsaiten nach meinen Maßen ziehen.“',
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Nach dem nächsten Bannstück fragen',
          ergebnis: {
            text: 'Odila zeigt in ihrer Chronik auf den Reiterhandschuh des letzten Drachenreiters: „Durch dieses Leder spürte Grauschwinge seinen Gefährten. Es liegt am Nordufer des Bergsees.“ Dazu gibt sie dir die Saitenmaße für Gerda.',
            bindung: 2, stimmung: 1, geruecht: 'handschuh', schliesstAb: true,
          },
        },
        {
          text: 'Die alten Saitenmaße prüfen',
          oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
          ergebnis: {
            text: '{name} späht neugierig über die Skizzen der Stimmwirbel. Neben den Maßen für Schmiedin Gerda entdeckt ihr in der Chronik das nächste Bannstück: den erstarrten Reiterhandschuh in einer Eisspalte am Nordufer des Bergsees.',
            bindung: 2.5, stimmung: 2, geruecht: 'handschuh', schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'harfe-saiten',
      ziel: 'wald',
      titel: 'Messingdraht in Eisenbach',
      text: 'In Eisenbach am Waldrand mustert Schmiedin Gerda Odilas Saitenmaße und das schwere Drahtzieheisen. „Feines Glockenmessing habe ich da“, sagt sie. „Hilf mir erst, das klemmende Schleusenrad am Hammerbach zu lösen – dann ziehe ich dir ein reines Bündel Saiten.“',
      passtZu: { wesen: ['mutig', 'ehrgeizig'] },
      wahl: [
        {
          text: 'Das Schleusenrad gemeinsam lösen',
          ergebnis: {
            text: 'Mit Seil und vereinter Kraft ruckt das nasse Holzrad frei, und der Hammerbach rauscht wieder. Wie versprochen zieht Gerda dir ein blankes Bündel Messing-Harfensaiten samt Stimmwirbeln für die Werkbank.',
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
      ],
    },
  ],
} as const satisfies AbenteuerDef;
