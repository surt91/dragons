/** Was im Rennen zwischen zwei Bildern zu hören ist (rein, ohne DOM). Nur der eigene Drache klingt, sonst wird das Feld zum Lärm. */
import type { Rennklasse, rennlauf } from '@drachen/kern';
import type { Einsatz } from '../../lib/spielklaenge.ts';
import type { FlugAnimation } from './flug.ts';

type Lauf = Pick<rennlauf.RennZustand, 't' | 'tore' | 'gestreift' | 'sprintet' | 'fertig'>;

/** So lange (s) muss ein Sprint vorbei sein, bis der nächste wieder rauscht: Mit knapper Kraft setzt er im Wechsel aus und ein. */
const SPRINTRUHE = 0.8;

/** `sprintBis`: bis zu welcher Laufzeit er zuletzt gesprintet ist. */
export function rennKlaenge(vorher: Lauf, neu: Lauf, sprintBis: number): Einsatz[] {
  const liste: Einsatz[] = [];
  if (vorher.t === 0 && neu.t > 0) liste.push({ art: 'start' });
  for (const tor of neu.tore.slice(vorher.tore.length)) liste.push({ art: tor === 'durch' ? 'torDurch' : 'torVerpasst' });
  if (neu.gestreift.length > vorher.gestreift.length) liste.push({ art: 'gestreift' });
  if (neu.sprintet && neu.t - sprintBis > SPRINTRUHE) liste.push({ art: 'sprint' });
  if (neu.fertig && !vorher.fertig) liste.push({ art: 'jubel' });
  return liste;
}

/** Phasen im Zyklus, in denen es klingt: der Abschlag der Flügel, am Boden zwei Tritte je Gangzyklus. */
const EINSATZPHASEN = { flug: [0.02], boden: [0.02, 0.52] } as const satisfies Record<Rennklasse, readonly number[]>;

/** Flügelschlag bzw. Tritt, wenn die Bewegung eine Einsatzphase überschreitet. Ohne Flügel (`fluegel`) bleibt der Flug still. */
export function bewegungsKlaenge(vorher: FlugAnimation, neu: FlugAnimation, rennklasse: Rennklasse, fluegel: boolean): Einsatz[] {
  if (rennklasse === 'flug' && !fluegel) return [];
  const weg = (neu.phase - vorher.phase + 1) % 1;
  return EINSATZPHASEN[rennklasse]
    .filter((p) => weg > 0 && weg < 0.5 && (p - vorher.phase + 1) % 1 > 0 && (p - vorher.phase + 1) % 1 <= weg)
    .map(() => ({ art: rennklasse === 'flug' ? 'fluegelschlag' : 'tritt' }));
}
