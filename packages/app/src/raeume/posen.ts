/**
 * Pose eines Drachen im Raum (raumansichten.md, drachenleben.md „Stimmung … im Raum sichtbar“) – rein und
 * deterministisch je Drache und Woche, damit nichts flackert, wenn die Szene neu aufgebaut wird.
 *
 * - erschöpft → schläft
 * - missmutig → liegt
 * - alt (Lebensphase) → liegt meistens, döst manchmal
 * - Schlüpfling → schläft oft (im Nest)
 * - sonst steht er; gelegentlich frisst er am Trog (nur wenn etwas im Trog ist), legt sich hin oder döst
 */
import type { Lebensphase, Pose, Stimmung } from '@drachen/kern';
import { stabilerWert } from './geometrie.ts';

export interface PosenEingabe {
  readonly id: string;
  readonly erschoepfung: number;
  readonly stimmung: Stimmung;
  readonly lebensphase: Lebensphase;
}

export interface PosenUmfeld {
  readonly woche: number;
  /** Im Trog liegt Futter (sonst frisst er nicht). */
  readonly futterImTrog?: boolean;
  /** Ort: Auf der Sonnenwiese liegen sie lieber in der Sonne. */
  readonly ort?: 'box' | 'nest' | 'wiese' | 'not';
}

/** Ab dieser Erschöpfung zeigt der Steckbrief „erschöpft“ – dann schläft der Drache. */
export const ERSCHOEPFT_AB = 0.6;

export function waehlePose(d: PosenEingabe, u: PosenUmfeld): Pose {
  const w = stabilerWert(`${d.id}|${u.woche}`);
  if (d.erschoepfung >= ERSCHOEPFT_AB) return 'schlafend';
  if (u.ort === 'not') return w < 0.3 ? 'schlafend' : 'liegend';
  if (u.ort === 'wiese') return w < 0.45 ? 'schlafend' : 'liegend';
  if (d.lebensphase === 'schluepfling') return w < 0.55 ? 'schlafend' : w < 0.8 ? 'liegend' : 'stehend';
  if (d.stimmung === 'missmutig') return w < 0.75 ? 'liegend' : 'schlafend';
  if (d.lebensphase === 'alt') return w < 0.6 ? 'liegend' : w < 0.85 ? 'schlafend' : 'stehend';
  if (u.futterImTrog && w < (d.stimmung === 'uebermuetig' ? 0.15 : 0.25)) return 'fressend';
  if (d.stimmung === 'uebermuetig') return 'stehend';
  if (w > 0.88) return 'schlafend';
  if (w > 0.72 && d.stimmung === 'ruhig') return 'liegend';
  return 'stehend';
}

/** Kurzer Text zur Pose für die Statuszeile („döst“, „frisst“ …). */
export function posenText(p: Pose): string {
  switch (p) {
    case 'schlafend': return 'schläft';
    case 'liegend': return 'liegt im Stroh';
    case 'fressend': return 'frisst';
    case 'fliegend': return 'fliegt';
    case 'laufend': return 'läuft umher';
    default: return 'steht';
  }
}
