/**
 * Blättern von einem Drachen zum nächsten (Box, Steckbrief): wohin die beiden Pfeile führen und wie sie heißen (rein,
 * ohne Svelte). Die Reihenfolge kommt aus dem Kern (`nachbardrachen`) und ist dieselbe wie im Menü unter „Drachen“.
 */
import { type Spielstand, nachbardrachen } from '@drachen/kern';
import { kurzname } from '../raeume/hilfen.ts';

export type Blaetterrichtung = 'voriger' | 'naechster';

export interface Blaetterziel {
  readonly richtung: Blaetterrichtung;
  readonly drachenId: string;
  /** Hinweistext und zugänglicher Name, etwa „Nächster Drache: Funkel“. */
  readonly text: string;
}

/** Beide Ziele, erst zurück, dann vor; leer bei nur einem Drachen und bei Drachen, die nicht zum Gestüt gehören. */
export function blaetterziele(stand: Spielstand, drachenId: string): readonly Blaetterziel[] {
  const n = nachbardrachen(stand, drachenId);
  if (!n) return [];
  return [
    { richtung: 'voriger', drachenId: n.voriger.id, text: `Voriger Drache: ${kurzname(n.voriger)}` },
    { richtung: 'naechster', drachenId: n.naechster.id, text: `Nächster Drache: ${kurzname(n.naechster)}` },
  ];
}
