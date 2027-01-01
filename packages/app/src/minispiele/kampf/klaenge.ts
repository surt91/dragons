/** Was im Bänderkampf zwischen zwei Ständen zu hören ist (rein, ohne DOM). Der K.-o.-Kampf hat eigene Klänge (`echtzeit/ablauf.ts`). */
import type { Kommando } from '@drachen/kern';
import type { Einsatz, Spielklang } from '../../lib/spielklaenge.ts';
import { type Ablauf, laufenderGang } from './ablauf.ts';

/** Die Abwehr klingt erst, wenn etwas auf sie trifft. */
const KOMMANDO_KLANG = { vorstoss: 'vorstoss', abwehr: null, ausweichen: 'ausweichen', odem: 'odem' } as const satisfies Record<Kommando, Spielklang | null>;

export function kampfKlaenge(vorher: Ablauf, neu: Ablauf): Einsatz[] {
  if (neu.phase === vorher.phase) return [];
  const gang = laufenderGang(neu);
  switch (neu.phase) {
    case 'ausfuehrung': {
      if (!gang) return [];
      const eigen = KOMMANDO_KLANG[gang.kommando], gegner = KOMMANDO_KLANG[gang.gegnerKommando];
      return [...(eigen ? [{ art: eigen }] : []), ...(gegner && gegner !== eigen ? [{ art: gegner, anteil: 0.7 }] : [])];
    }
    case 'treffer': {
      if (!gang) return [];
      switch (gang.ausgang) {
        case 'gewonnen':
        case 'verloren': return [{ art: 'treffer' }, { art: 'bandReisst', nach: 0.12 }];
        case 'standgehalten': return [{ art: 'abwehr' }];
        case 'abgewartet': return [];
        default: return gang.ausgang satisfies never;
      }
    }
    case 'ende': return [{ art: 'gong' }];
    case 'ansage':
    case 'wahl': return [];
    default: return neu.phase satisfies never;
  }
}
