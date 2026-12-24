/**
 * Spur eines Merkmals: über welche Ahnen ein Allel zu einem Tier kam. Grundlage ist die Herkunft, die jedes Allel im
 * Genom trägt; gezeigt wird nur, was der Spieler sicher weiß. Ein Schritt zu einem Elternteil setzt voraus, dass auch
 * dessen Genotyp an diesem Locus sicher bekannt ist. Sonst endet die Spur, ohne zu verraten, von welcher Seite das Allel
 * kam. Eine Mutation gilt erst als erkannt, wenn beide Eltern sicher bekannt sind.
 */
import { locusDef } from '../genetik/katalog.ts';
import { type Allel, type AllelId, type Genom, type LocusId, leseHerkunft } from '../genetik/typen.ts';
import { drache } from './grundlagen.ts';
import type { Drache, Spielstand } from './typen.ts';
import { type BekannterGenotyp, type Verweis, bekannteGenotypen, zuchtnotizbuch } from './wissen.ts';

/** Wie eine Spur endet: beim ersten Tier ohne bekannte Eltern, bei einer Mutation oder dort, wo das Wissen aufhört. */
export type SpurEnde = 'ursprung' | 'mutation' | 'unbekannt';

export interface AllelSpur {
  readonly allel: AllelId;
  /** Vom gewählten Tier zurück zu den Ahnen; das erste ist das Tier selbst. */
  readonly stationen: readonly Verweis[];
  readonly ende: SpurEnde;
}

const SEITEN = [0, 1] as const;
type StrangSeite = (typeof SEITEN)[number];

/** Allel auf dem mütterlichen (0) oder väterlichen (1) Strang; `null` am W-Chromosom. */
function allelAuf(genom: Genom, locus: LocusId, seite: StrangSeite): Allel | null {
  const { chromosom } = locusDef(locus);
  const strang = chromosom === 'Z' ? genom.gonosomen[seite] : genom.autosomen[chromosom - 1]?.[seite];
  return strang === undefined || strang === 'W' ? null : strang[locus] ?? null;
}

/** Je Allel des Tiers eine Spur (mütterlicher Strang zuerst); `null`, wenn sein Genotyp nicht sicher bekannt ist. */
export function merkmalsspur(
  stand: Spielstand,
  drachenId: string,
  locus: LocusId,
  notizbuch: Readonly<Record<string, Readonly<Record<LocusId, BekannterGenotyp>>>> = zuchtnotizbuch(stand),
): AllelSpur[] | null {
  const sicher = (id: string | null): boolean => id !== null && stand.drachen[id] !== undefined && bekannteGenotypen(stand, id, notizbuch)[locus]?.sicherheit === 1;
  if (!sicher(drachenId)) return null;

  const verfolge = (start: Drache, startSeite: StrangSeite): AllelSpur | null => {
    const erstes = allelAuf(start.genom, locus, startSeite);
    if (!erstes) return null;
    const stationen: Verweis[] = [];
    const spur = (ende: SpurEnde): AllelSpur => ({ allel: erstes.id, stationen, ende });
    let tier = start, seite = startSeite;
    for (;;) {
      stationen.push({ id: tier.id, name: tier.name });
      if (tier.mutter === null && tier.vater === null) return spur('ursprung');
      const herkunft = leseHerkunft(erstes.herkunft);
      if (herkunft.typ === 'mutation' && herkunft.tier === tier.id) return spur(sicher(tier.mutter) && sicher(tier.vater) ? 'mutation' : 'unbekannt');
      const elternId = seite === 0 ? tier.mutter : tier.vater;
      if (elternId === null || !sicher(elternId)) return spur('unbekannt');
      const elter = drache(stand, elternId);
      const naechste = SEITEN.find((x) => {
        const a = allelAuf(elter.genom, locus, x);
        return a !== null && a.id === erstes.id && a.herkunft === erstes.herkunft;
      });
      if (naechste === undefined) return spur('unbekannt');
      tier = elter;
      seite = naechste;
    }
  };
  const start = drache(stand, drachenId);
  return SEITEN.map((x) => verfolge(start, x)).filter((x) => x !== null);
}
