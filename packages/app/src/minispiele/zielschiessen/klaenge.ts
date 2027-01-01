/** Was beim Zielschießen zwischen zwei Bildern zu hören ist (rein, ohne DOM). Der Schuss des Gegners im Duell klingt leiser. */
import type { SchiessGegner } from '@drachen/kern';
import type { Einsatz } from '../../lib/spielklaenge.ts';
import type { Uebergang, ZielAblauf } from './ablauf.ts';

const GEGNER = 0.6;

export function zielKlaenge(vorher: ZielAblauf<SchiessGegner>, neu: ZielAblauf<SchiessGegner>, uebergaenge: readonly Uebergang[]): Einsatz[] {
  const liste: Einsatz[] = [];
  for (const { vorher: a, nachher: b } of uebergaenge) {
    if (b.verpufft > a.verpufft) liste.push({ art: 'verpufft' });
    if (b.phase === 'flug' && a.phase !== 'flug') liste.push({ art: 'schuss' });
    if (b.phase === 'treffer' && a.phase === 'flug') liste.push({ art: b.schuesse.at(-1)?.art === 'treffer' ? 'zielTreffer' : 'daneben' });
  }
  const zug = neu.duell?.zug;
  if (zug && zug !== vorher.duell?.zug) liste.push({ art: 'schuss', anteil: GEGNER });
  if (vorher.duell?.zug && neu.duell && neu.duell.gefallen > vorher.duell.gefallen) {
    liste.push({ art: vorher.duell.zug.schuss.art === 'treffer' ? 'zielTreffer' : 'daneben', anteil: GEGNER });
  }
  if (neu.phase === 'cut' && vorher.phase !== 'cut') liste.push({ art: 'gong' });
  // Wer nach der Zwischenwertung ausscheidet, hat den Gong schon gehört
  if (neu.phase === 'fertig' && vorher.phase !== 'fertig' && vorher.phase !== 'cut') liste.push({ art: 'jubel', nach: 0.3 });
  return liste;
}
