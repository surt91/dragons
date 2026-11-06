import type { Bauplan } from '../aussehen.ts';
import type { AttributId, Wirkung } from '../genetik/typen.ts';

export type AttributGruppe = 'koerper' | 'wesen' | 'zucht' | 'aussehen';

export interface AttributDef {
  readonly id: AttributId;
  readonly name: string;
  readonly gruppe: AttributGruppe;
  /** Grundwert vor allen Genwirkungen. */
  readonly basis: number;
}

/**
 * Attribute mit genetischer Anlage. Zuordnung der Gene laut attribute.md; die konkreten
 * Wirkungen stehen bei den Loci (daten/loci.ts) und bei den Erbkrankheiten.
 */
export const ATTRIBUTE: readonly AttributDef[] = [
  { id: 'staerke', name: 'Stärke', gruppe: 'koerper', basis: 10 },
  { id: 'masse', name: 'Masse', gruppe: 'koerper', basis: 10 },
  { id: 'panzerung', name: 'Panzerung', gruppe: 'koerper', basis: 10 },
  { id: 'ausdauer', name: 'Ausdauer', gruppe: 'koerper', basis: 10 },
  { id: 'geschwindigkeit', name: 'Geschwindigkeit', gruppe: 'koerper', basis: 10 },
  { id: 'wendigkeit', name: 'Wendigkeit', gruppe: 'koerper', basis: 10 },
  { id: 'odemKraft', name: 'Odem-Kraft', gruppe: 'koerper', basis: 10 },
  { id: 'odemReichweite', name: 'Odem-Reichweite', gruppe: 'koerper', basis: 10 },
  { id: 'praezision', name: 'Präzision', gruppe: 'koerper', basis: 10 },
  { id: 'konstitution', name: 'Konstitution', gruppe: 'koerper', basis: 10 },
  { id: 'mut', name: 'Mut', gruppe: 'wesen', basis: 14 },
  { id: 'aggression', name: 'Aggression', gruppe: 'wesen', basis: 14 },
  { id: 'gelassenheit', name: 'Gelassenheit', gruppe: 'wesen', basis: 14 },
  { id: 'ehrgeiz', name: 'Ehrgeiz', gruppe: 'wesen', basis: 14 },
  { id: 'intelligenz', name: 'Intelligenz', gruppe: 'wesen', basis: 10 },
  { id: 'fruchtbarkeit', name: 'Fruchtbarkeit', gruppe: 'zucht', basis: 30 },
  { id: 'gelegegroesse', name: 'Gelegegröße', gruppe: 'zucht', basis: 4 },
  { id: 'lebensdauer', name: 'Lebensdauer', gruppe: 'zucht', basis: 20 },
  { id: 'brutpflege', name: 'Brutpflege-Instinkt', gruppe: 'zucht', basis: 20 },
  { id: 'symmetrie', name: 'Symmetrie', gruppe: 'aussehen', basis: 100 },
  { id: 'glanz', name: 'Glanz (Obergrenze)', gruppe: 'aussehen', basis: 100 },
  { id: 'seltenheit', name: 'Seltenheit', gruppe: 'aussehen', basis: 0 },
];

/** Einfluss des Bauplans auf die Leistungsattribute (attribute.md: „Geschwindigkeit: SPD, Bauplan“). */
export const BAUPLAN_EINFLUSS: Readonly<Record<Bauplan, Wirkung>> = {
  vierbeiner: {},
  wyvern: { geschwindigkeit: 6, wendigkeit: 6, panzerung: -4 },
  wurm: { staerke: 4, panzerung: 4, wendigkeit: -6 },
  himmel: { ausdauer: 6, geschwindigkeit: 4, staerke: -4 },
};
