/** Eigene Zuchtziele (ADR 0048): Merkmale der Auswahl und die Geräte, die sie am Ei zeigen. */
import type { AussehensWunsch, GeraetId } from '../typen.ts';

export const WUNSCHZIEL_ARTEN = ['farbe', 'muster', 'horn', 'ruecken', 'schwanz', 'schillern'] as const satisfies readonly AussehensWunsch['art'][];

export const WUNSCHZIEL_ART_NAME = {
  farbe: 'Farbe', muster: 'Muster', horn: 'Hörner', ruecken: 'Rücken', schwanz: 'Schwanz', schillern: 'Schillern',
} as const satisfies Readonly<Record<AussehensWunsch['art'], string>>;

/** Alle diese Geräte braucht es, damit das Merkmal am Ei feststeht (ihre Gene bestimmen es allein; geprüft im Test). */
export const WUNSCHZIEL_GERAETE = {
  farbe: ['pigmentprisma'],
  muster: ['musterlinse'],
  horn: ['skelettspiegel'],
  ruecken: ['skelettspiegel'],
  schwanz: ['skelettspiegel'],
  schillern: ['pigmentprisma'],
} as const satisfies Readonly<Record<AussehensWunsch['art'], readonly GeraetId[]>>;
