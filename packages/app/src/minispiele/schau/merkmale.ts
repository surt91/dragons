/** Name, Piktogramm und Geste je Merkmal der Ringvorführung; die Regeln stehen im Kern (`ringvorfuehrung`). */
import type { ringvorfuehrung } from '@drachen/kern';

export const MERKMAL_INFO: Readonly<Record<ringvorfuehrung.SchauMerkmal, { name: string; symbol: string; geste: string }>> = {
  hoerner: { name: 'Hörner', symbol: 'horn', geste: 'Kopf heben' },
  fluegel: { name: 'Flügel', symbol: 'fluegel', geste: 'Flügel spreizen' },
  muster: { name: 'Muster', symbol: 'muster', geste: 'Flanke zeigen' },
  farbe: { name: 'Farbe', symbol: 'farbe', geste: 'ins Licht drehen' },
  schwanz: { name: 'Schwanz', symbol: 'schwanz', geste: 'Schwanz fächern' },
  haltung: { name: 'Haltung', symbol: 'haltung', geste: 'stolz stillstehen' },
};
