/** Die Aufschrift eines Gestüts für die Liste „Deine Gestüte“ (ADR 0050), aus seinem Stand. */
import { type Spielstand, szenarioInfo } from '@drachen/kern';
import type { Aufschrift } from './plaetze.ts';

/** Name des Szenarios, das dieses Gestüt geschafft hat (ADR 0056), sonst `null`. */
export function geschafftesSzenario(stand: Spielstand): string | null {
  const s = szenarioInfo(stand);
  return s?.ausgang?.art === 'geschafft' ? s.name : null;
}

export function aufschriftVon(stand: Spielstand, gespielt: number): Aufschrift {
  const stern = geschafftesSzenario(stand);
  return { gestuet: stand.gestuet.name, woche: stand.woche, gespielt, ...(stern === null ? {} : { stern }) };
}
