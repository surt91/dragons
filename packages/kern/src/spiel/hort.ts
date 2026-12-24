/**
 * Hort eines Drachen (Entscheidung 2026-11-17: sichtbare Andenken in der Box in drei Größen).
 * Rein abgeleitet aus Fundstück-Einträgen im Lebensbuch und persönlichen Glücksbringern. Seine Größe zählt auf dem Weg
 * zum Ehrengast (`ehrengast.ts`).
 */
import { GLUECKSBRINGER } from './daten/gluecksbringer.ts';
import { HORTSTUECKE } from './daten/hortstuecke.ts';
import { BESONDERE_FUNDSTUECKE } from './daten/trophaeenzimmer.ts';
import type { Drache, HortQuelle } from './typen.ts';

export type HortGroesse = 0 | 1 | 2 | 3;

export interface HortEintrag {
  readonly quelle: HortQuelle;
  readonly name: string;
  readonly woche?: number;
}

export interface HortInfo {
  readonly anzahl: number;
  readonly groesse: HortGroesse;
  readonly stuecke: readonly string[];
  readonly eintraege: readonly HortEintrag[];
}

/** Anzeigename eines Hort-Stücks. */
export function hortName(q: HortQuelle): string {
  switch (q.art) {
    case 'andenken': return HORTSTUECKE[q.id].text;
    case 'fundstueck': return BESONDERE_FUNDSTUECKE[q.id].name;
    case 'gluecksbringer': return GLUECKSBRINGER[q.id].name;
    default: return q satisfies never;
  }
}

export function hortInfo(d: Pick<Drache, 'lebensbuch' | 'gluecksbringer'>): HortInfo {
  const stuecke: string[] = [];
  const eintraege: HortEintrag[] = [];
  for (const e of d.lebensbuch) {
    if (e.hort) {
      const name = hortName(e.hort);
      if (!stuecke.includes(name)) {
        stuecke.push(name);
        eintraege.push({ quelle: e.hort, name, woche: e.woche });
      }
    }
  }
  for (const g of d.gluecksbringer ?? []) {
    const name = GLUECKSBRINGER[g].name;
    if (!stuecke.includes(name)) {
      stuecke.push(name);
      eintraege.push({ quelle: { art: 'gluecksbringer', id: g }, name });
    }
  }
  const n = stuecke.length;
  const groesse: HortGroesse = n === 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : 3;
  return { anzahl: n, groesse, stuecke, eintraege };
}
