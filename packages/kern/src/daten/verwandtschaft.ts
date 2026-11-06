import type { ElementId } from '../genetik/typen.ts';
import type { ArtId } from './referenz-aussehen.ts';

/** Alle Grundarten des Verwandtschaftsbaums, auch solche ohne Gen-Cluster (noch nicht modelliert). */
export type GrundartId = ArtId | 'frostdrache' | 'gezeitendrache';

export const GRUNDARTEN: Readonly<Record<GrundartId, { readonly name: string; readonly element: ElementId }>> = {
  glutdrache: { name: 'Glutdrache', element: 'feuer' },
  frostdrache: { name: 'Frostdrache', element: 'eis' },
  wyvern: { name: 'Wyvern', element: 'gift' },
  funkendrache: { name: 'Funkendrache', element: 'licht' },
  lindwurm: { name: 'Lindwurm', element: 'erde' },
  himmelsdrache: { name: 'Himmelsdrache', element: 'wind' },
  gezeitendrache: { name: 'Gezeitendrache', element: 'wasser' },
};

/** Verwandtschaftsbaum (arten-und-hybride.md): Knoten → Elternknoten. */
export const VERWANDTSCHAFTSBAUM: Readonly<Record<string, string | null>> = {
  'ur-drache': null,
  'schwingen-drachen': 'ur-drache',
  vierschwinger: 'schwingen-drachen',
  glutdrache: 'vierschwinger',
  frostdrache: 'vierschwinger',
  funkendrache: 'vierschwinger',
  wyvern: 'schwingen-drachen',
  'wurm-drachen': 'ur-drache',
  lindwurm: 'wurm-drachen',
  langdrachen: 'wurm-drachen',
  himmelsdrache: 'langdrachen',
  gezeitendrache: 'langdrachen',
};

export interface Kreuzungsstufe {
  /** Kantenzahl im Verwandtschaftsbaum. */
  readonly distanz: number;
  readonly name: 'gleich' | 'nah' | 'mittel' | 'fern' | 'ritual';
  /** Faktor auf die Chance, dass eine Verpaarung ein Gelege ergibt. */
  readonly fruchtbarkeit: number;
  /** Faktor auf die Schlupfrate der Eier. */
  readonly schlupfrate: number;
  /** Fruchtbarkeit des Nachwuchses (1 = voll fruchtbar, 0,1 = meist steril wie ein Maultier). */
  readonly nachwuchsFruchtbarkeit: number;
  readonly ritualNoetig: boolean;
}

/** Kreuzbarkeit nach Distanz (arten-und-hybride.md). Zwischenwerte werden linear interpoliert. */
export const KREUZUNGSSTUFEN: readonly Kreuzungsstufe[] = [
  { distanz: 0, name: 'gleich', fruchtbarkeit: 1, schlupfrate: 1, nachwuchsFruchtbarkeit: 1, ritualNoetig: false },
  { distanz: 2, name: 'nah', fruchtbarkeit: 0.9, schlupfrate: 0.9, nachwuchsFruchtbarkeit: 1, ritualNoetig: false },
  { distanz: 3, name: 'mittel', fruchtbarkeit: 0.8, schlupfrate: 0.65, nachwuchsFruchtbarkeit: 0.9, ritualNoetig: false },
  { distanz: 4, name: 'fern', fruchtbarkeit: 0.6, schlupfrate: 0.5, nachwuchsFruchtbarkeit: 0.1, ritualNoetig: false },
  // Ab Distanz 5 nur mit Ritual/Alchemie; die Werte gelten mit Ritual.
  { distanz: 5, name: 'ritual', fruchtbarkeit: 0.3, schlupfrate: 0.3, nachwuchsFruchtbarkeit: 0.05, ritualNoetig: true },
  { distanz: 6, name: 'ritual', fruchtbarkeit: 0.2, schlupfrate: 0.25, nachwuchsFruchtbarkeit: 0.02, ritualNoetig: true },
];

/** Zusatzwirkung eines Element-Gegensatzes: nur mit Ritual, instabil. */
export const ELEMENT_GEGENSATZ_WIRKUNG = {
  schlupfrate: 0.5,
  nachwuchsFruchtbarkeit: 0.3,
} as const;
