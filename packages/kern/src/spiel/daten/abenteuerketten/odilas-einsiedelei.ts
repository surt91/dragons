import type { AbenteuerDef } from '../abenteuerketten.ts';
import { IM_WINTER } from '../ausfluege.ts';
import { KENNT_DIE_GLOCKE } from './gemeinsam.ts';

// L4 Abenteuer C (ADR 0032, 0065; Auftraggeber 2026-12-28): Man lernt Odila zufällig kennen und sieht in ihrer Stube das
// Gießerzeichen. Von Fahlem und Bannstücken erzählt sie erst, wenn man nach der Glocke fragen kann (`glocke-sichtung`):
// noch am selben Tag, sonst bei einem späteren Besuch. Zuletzt erkennt sie in der Chronik das Gewölbe unter dem Gestüt
// und warnt vor der Gruft.
export const odilasEinsiedelei = {
  name: 'Odilas Einsiedelei',
  ziel: 'bergsee',
  geruecht: 'odila',
  stationen: [
    {
      id: 'odila-pfad',
      ziel: 'bergsee',
      titel: 'Der Pfad zur Einsiedelei',
      text: 'Am sonnigen Ufer des Bergsees windet sich der schmale Pfad hinauf zur Steinhütte. Auf einem niedrigen Steinmännchen sitzt eine schwarze Dohle und blickt {name|deinem Drachen} wachsam entgegen. Hinter ihr steht die Tür der Hütte einen Spalt offen, und es riecht nach Holzrauch.',
      textJe: [{ wenn: [IM_WINTER], text: 'Am verschneiten Ufer des Bergsees windet sich der schmale Pfad hinauf zur Steinhütte. Auf einem niedrigen Steinmännchen sitzt eine schwarze Dohle und blickt {name|deinem Drachen} wachsam entgegen. Hinter ihr steht die Tür der Hütte einen Spalt offen, und es riecht nach Holzrauch.' }],
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Der Dohle zum Haus folgen',
          ergebnis: {
            text: 'Die Dohle hüpft von Stein zu Stein voran. An der Schwelle wartet Odila, eine ältere Frau im braunen Umhang. „Meine Dohle holt nur herein, wen sie mag“, sagt sie. „Komm, am Feuer ist es warm.“',
            bindung: 1.5, schliesstAb: true,
          },
        },
        {
          text: 'Der Dohle etwas zuraunen',
          oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
          ergebnis: {
            text: '{name} brummt leise, und die Dohle flattert zutraulich voran. Odila empfängt euch lächelnd an der Schwelle. „So zahm ist sie sonst nur bei mir“, sagt sie und bittet dich ans Feuer.',
            bindung: 2, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: 'An der Schwelle warten',
          ergebnis: {
            text: 'Ihr wartet, bis die Dohle euch gemustert hat. Dann geht die Tür auf. „Wer warten kann, dem erzähle ich gern“, sagt Odila leise und winkt dich herein.',
            bindung: 1.5, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'odila-zeichen',
      ziel: 'bergsee',
      titel: 'Odilas Steinstube',
      text: 'In Odilas schlichter Stube liegen Pergamentrollen und Skizzen von Glocken. „Früher habe ich Glocken gegossen“, sagt sie und schenkt dir Tee ein. „Heute schreibe ich auf, was man sich von den Drachenreitern noch erzählt.“ Unter jeder Skizze steht ihr Gießerzeichen: eine Dohle über einer Welle.',
      textJe: [
        {
          wenn: [KENNT_DIE_GLOCKE],
          text: 'In Odilas schlichter Stube liegen Pergamentrollen und Skizzen von Glocken. „Früher habe ich Glocken gegossen“, sagt sie und schenkt dir Tee ein. Unter jeder Skizze steht ihr Gießerzeichen: eine Dohle über einer Welle. Du hast es schon einmal gesehen, unter dem Reif am Rand der stummen Glocke.',
        },
      ],
      bild: 'odila-stube', // dieselbe Stube
      amSelbenTag: true,
      passtZu: { wesen: ['neugierig', 'gelassen'] },
      wahl: [
        {
          text: 'Nach dem Zeichen fragen',
          ergebnis: {
            text: '„Das ist mein Gießerzeichen“, sagt Odila. „Jede meiner Glocken trägt es. Die Welle ist der See. Und eine Dohle hatte ich schon immer.“ Der Vogel auf ihrer Schulter plustert sich auf.',
            bindung: 1.5, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: '{name} dösen lassen',
          oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
          ergebnis: {
            text: '{name} legt den Kopf auf die Türschwelle, blinzelt ins Feuer und döst ein. „So ruhigen Besuch hatte ich lange nicht“, sagt Odila und legt leise ein Scheit nach.',
            bindung: 2, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: 'Die Skizzen in Ruhe ansehen',
          ergebnis: {
            text: 'Große Glocken und kleine, jede mit Maßen in feiner Schrift. „Die meisten sind längst verstummt“, sagt Odila leise. „Aber ich weiß noch von jeder, wie sie klang.“',
            bindung: 1.5, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'odila-stube',
      ziel: 'bergsee',
      titel: 'Die Geschichte der Glocke',
      text: 'An Odilas Feuer erzählst du von der stummen Glocke und dem bleichen Drachen auf der Mauer. Odila nickt langsam. „Im Dorf heißt er der Fahle. Er diente einst den Drachenreitern, und sieben Bannstücke aus jener Zeit halten ihn fest. Das erste ist die Glocke, ich habe sie selbst gegossen. Geht zur Mittagsstunde hin, wenn der Fahle döst. Löst den Reif der Glocke mit warmem Atem.“',
      nachStationen: ['glocke-sichtung'],
      amSelbenTag: true,
      passtZu: { wesen: ['neugierig', 'gelassen'] },
      wahl: [
        {
          text: 'Nach dem Fahlen fragen',
          ergebnis: {
            text: '„Er ist kein Feind“, sagt Odila, „nur ein alter Wächter, der nicht Abschied nehmen kann. Jedes Stück, das du aus dem Frost löst, bringt ihn der Ruhe näher.“',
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
    {
      id: 'odila-chronik',
      ziel: 'bergsee',
      titel: 'Die alte Nebenwarte',
      text: 'Zum Abschied fragt Odila, woher ihr kommt. Beim Namen deines Gestüts stutzt sie und blättert lange in ihrer Chronik. „Hier, sieh“, sagt sie leise. „Dein Herrenhaus steht auf einer alten Nebenwarte der Drachenreiter. Darunter liegt ein vergessenes Gewölbe. Den Grundriss findest du vielleicht noch im Archiv der Burg.“',
      bild: 'odila-stube', // dieselbe Stube
      erzaehlt: 'gewoelbe',
      amSelbenTag: true,
      passtZu: { wesen: ['neugierig', 'vorsichtig'] },
      wahl: [
        {
          text: 'Nach dem Gewölbe fragen',
          ergebnis: {
            text: '„Die Reiter verwahrten dort, was ihnen teuer war“, sagt Odila. „Der Fahle hütet seinen Hort in der Gruft unter dem Burghof. Steigt nicht zu ihm hinab, ehe seine Bannstücke gelöst sind.“',
            bindung: 1, geruecht: 'gruft', schliesstAb: true,
          },
        },
        {
          text: 'Mit in die Chronik schauen',
          oeffnetDurch: { art: 'wesen', zug: 'neugierig' },
          ergebnis: {
            text: 'Vom Fenster her pustet {name} eine Seite um. Auf der nächsten ist eine Treppe unter den Burghof gezeichnet. „Die Gruft des Fahlen“, sagt Odila ernst. „Geht erst hinab, wenn seine Bannstücke gelöst sind.“',
            bindung: 1.5, stimmung: 1, geruecht: 'gruft', schliesstAb: true,
          },
        },
        {
          text: 'Odila für alles danken',
          ergebnis: {
            text: 'Odila bringt dich zur Tür. „Eines noch“, sagt sie. „Unter dem Burghof liegt die Gruft des Fahlen. Dort ist der Frost am stärksten. Geht erst hinab, wenn seine Bannstücke gelöst sind.“',
            bindung: 1, stimmung: 1, geruecht: 'gruft', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
