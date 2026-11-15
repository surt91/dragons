/** Texte des Zielschießens aus den Werten der Aufgabe (rein): Wind und Führung des Drachen in Worten. */
import { ZIELSCHIESSEN, type Zielfuehrung, type Zielwind } from '@drachen/kern';

/** Wind in Worten: „still“, „leicht von links“ … „stürmisch von rechts“. */
export function windText(w: Zielwind): string {
  const s = w.staerke;
  const wie = s < 0.08 ? null : s < 0.25 ? 'leichter' : s < 0.45 ? 'mäßiger' : s < 0.65 ? 'kräftiger' : 'stürmischer';
  return wie ? `${wie} Wind von ${w.richtung > 0 ? 'links' : 'rechts'}` : 'windstill';
}

/** Lage eines Werts der Führung zwischen dem schlechtesten (0) und besten (1) Drachen. */
function anteil(spanne: { readonly bei0: number; readonly bei100: number }, wert: number): number {
  return Math.max(0, Math.min(1, (wert - spanne.bei0) / (spanne.bei100 - spanne.bei0)));
}

const stufe = (a: number, namen: readonly [string, string, string]): string => namen[a < 0.34 ? 0 : a < 0.67 ? 1 : 2];

/** Wie sich der Drache führen lässt, in drei kurzen Angaben (für die Anleitung vor dem Start). */
export function fuehrungText(f: Zielfuehrung): { name: string; wert: string }[] {
  const z = ZIELSCHIESSEN;
  return [
    { name: 'Fadenkreuz', wert: stufe(anteil(z.zittern, f.zittern), ['unruhig', 'leidlich ruhig', 'ruhig']) },
    { name: 'Ladung', wert: stufe(anteil(z.aufladezeit, f.aufladezeit), ['langsam', 'zügig', 'rasch']) },
    { name: 'Reichweite', wert: stufe(anteil(z.reichweite, f.reichweite), ['kurz', 'mittel', 'weit']) },
  ];
}
