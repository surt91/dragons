import type { AbenteuerDef } from '../abenteuerketten.ts';
import { GRAUSCHWINGE_RUHT } from './gemeinsam.ts';

// L4 Abenteuer C (ADR 0032, vorläufig, abzunehmen): Odila vom Bergsee erklärt die Bannstücke.
export const odilasEinsiedelei = {
  name: 'Odilas Einsiedelei',
  ziel: 'bergsee',
  geruecht: 'odila',
  stationen: [
    {
      id: 'odila-pfad',
      ziel: 'bergsee',
      titel: 'Der Pfad zur Einsiedelei',
      text: 'Am sonnigen Ufer des Bergsees windet sich der schmale Pfad hinauf zur Steinhütte. Auf einem niedrigen Steinmännchen sitzt eine schwarze Dohle und blickt {name} wachsam entgegen. An der Schwelle stutzt Odila über den Namen deines Gestüts: Dein Herrenhaus steht auf einer alten Nebenwarte der Drachenreiter – mit einem vergessenen Gewölbe darunter.',
      erzaehlt: 'gewoelbe',
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Der Dohle zum Haus folgen',
          ergebnis: {
            text: 'Die Dohle hüpft voran, bis Odila die Tür öffnet. Schon an der Schwelle warnt sie vor der Gruft unter den Ruinen: Niemand suche den Fahlen, ehe seine Bannstücke gelöst sind.',
            bindung: 1.5, geruecht: 'gruft', schliesstAb: true,
          },
        },
        {
          text: 'Der Dohle etwas zuraunen',
          oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
          ergebnis: {
            text: '{name} brummt leise, und die Dohle flattert zutraulich voran. Odila empfängt euch lächelnd an der Schwelle und flüstert schon von der Gruft des Fahlen unter den Ruinen.',
            bindung: 2, stimmung: 1, geruecht: 'gruft', schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'odila-stube',
      ziel: 'bergsee',
      titel: 'Odilas Steinstube',
      text: 'In der schlichten Stube liegen alte Pergamentrollen, Glockenguss-Skizzen und ein geschliffener Bergkristall. Odila erzählt leise von Grauschwinge, dem fahlen Wächter, und seinen sieben Bannstücken. Das erste ist die stumme Glocke der Burgkapelle. „Der Reif hält sie, solange er wacht“, sagt sie. „Geht zur Mittagsstunde, wenn er döst, und löst ihn mit warmem Atem.“',
      textJe: [
        {
          wenn: [GRAUSCHWINGE_RUHT],
          text: 'In der schlichten Stube liegen alte Pergamentrollen, Glockenguss-Skizzen und ein geschliffener Bergkristall. Odila nickt dankbar: „Ihr habt Grauschwinge schon zur Ruhe gebracht. Doch der Reif auf der stummen Glocke der Burgkapelle weicht erst vor warmem Atem – geht zur Mittagsstunde dorthin.“',
        },
      ],
      // Wer Odila vor der Kapelle besucht (über `bergsee-einsiedelei`), hört hier zuerst von der Glocke (K10).
      erzaehlt: 'glocke',
      amSelbenTag: true,
      passtZu: { wesen: ['neugierig', 'gelassen'] },
      wahl: [
        {
          text: 'Nach dem Fahlen fragen',
          ergebnis: {
            text: '„Er ist kein Feind“, sagt Odila, „nur ein Wächter im alten Gewölbe der Drachenwarte. Jedes gelöste Bannstück bringt ihn zur Ruhe – auf den Nebelinseln liegt noch eine Windharfe.“',
            bindung: 2, stimmung: 1, fundstueck: 'chronikAbschrift', geruecht: 'windharfe', schliesstAb: true,
          },
        },
        {
          text: 'Die Glockenguss-Skizzen studieren',
          oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
          ergebnis: {
            text: 'Durch das offene Fenster streckt {name} neugierig die Schnauze zu den Zeichnungen auf dem Tisch. Odila schmunzelt, nickt anerkennend und gibt dir eine Skizze mit – und den Hinweis auf eine Windharfe im Steinkreis der Nebelinseln.',
            bindung: 2.5, stimmung: 2, fundstueck: 'bannstueckZeichnung', geruecht: 'windharfe', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
