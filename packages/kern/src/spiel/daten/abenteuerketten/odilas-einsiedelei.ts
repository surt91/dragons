import type { AbenteuerDef } from '../abenteuerketten.ts';

// L4 Abenteuer C (ADR 0032): Odila vom Bergsee erklärt die Bannstücke.
export const odilasEinsiedelei = {
  name: 'Odilas Einsiedelei',
  ziel: 'bergsee',
  geruecht: 'odila',
  stationen: [
    {
      id: 'odila-pfad',
      ziel: 'bergsee',
      titel: 'Der Pfad zur Einsiedelei',
      text: 'Am sonnigen Ufer des Bergsees windet sich der schmale Pfad hinauf zur Steinhütte. Auf einem niedrigen Steinmännchen sitzt eine schwarze Dohle und blickt {name|deinem Drachen} wachsam entgegen. An der Schwelle stutzt Odila über den Namen deines Gestüts: Dein Herrenhaus steht auf einer alten Nebenwarte der Drachenreiter – mit einem vergessenen Gewölbe darunter.',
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
        {
          text: 'An der Schwelle warten',
          ergebnis: {
            text: 'Ihr wartet, bis die Dohle euch gemustert hat. Odila lacht und winkt euch heran. Eines sagt sie gleich: Niemand gehe in die Gruft unter den Ruinen, ehe die Bannstücke des Fahlen gelöst sind.',
            bindung: 1.5, geruecht: 'gruft', schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'odila-stube',
      ziel: 'bergsee',
      titel: 'Odilas Steinstube',
      text: 'In der schlichten Stube liegen alte Pergamentrollen, Glockenguss-Skizzen und ein geschliffener Bergkristall. Odila erzählt leise vom Fahlen, dem alten Wächter, und seinen sieben erstarrten Erinnerungsstücken. Das erste ist die stumme Glocke der Burgkapelle, die sie einst selbst gegossen hat. „Der Reif hält sie, solange er wacht“, sagt sie. „Geht zur Mittagsstunde, wenn er döst, und löst ihn mit warmem Atem.“',
      // Wer Odila vor der Kapelle besucht (über `bergsee-einsiedelei`), hört hier zuerst von der Glocke (K10).
      erzaehlt: 'glocke',
      amSelbenTag: true,
      passtZu: { wesen: ['neugierig', 'gelassen'] },
      wahl: [
        {
          text: 'Nach dem Fahlen fragen',
          ergebnis: {
            text: '„Er ist kein Feind“, sagt Odila, „nur ein alter Wächter der Drachenwarte. Sieben erstarrte Stücke halten ihn im Frost – jedes Stück, das du aus dem Frost löst, bringt ihn der Ruhe näher.“',
            bindung: 2, stimmung: 1, fundstueck: 'chronikAbschrift', schliesstAb: true,
          },
        },
        {
          text: 'Die Glockenguss-Skizzen studieren',
          oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
          ergebnis: {
            text: 'Durch das Fenster streckt {name} die Schnauze zu den Zeichnungen. Odila schmunzelt, gibt dir eine Skizze mit und erklärt, wie sich der Frost an deiner Werkbank lösen lässt.',
            bindung: 2.5, stimmung: 2, fundstueck: 'bannstueckZeichnung', schliesstAb: true,
          },
        },
        {
          text: 'Nach der Werkbank fragen',
          ergebnis: {
            text: 'Odila zeichnet dir auf, wie Frost aus altem Metall und Leder weicht. „Mit dem rechten Stoff und Geduld“, sagt sie, „bringst du die erstarrten Stücke zurück.“',
            bindung: 2, stimmung: 1, fundstueck: 'bannstueckZeichnung', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
