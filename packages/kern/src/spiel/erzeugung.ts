/** Erzeugung von Drachen: Gründer und Händlertiere (Wildtiere) sowie frisch geschlüpfte Tiere. */
import type { ArtId } from '../daten/referenz-aussehen.ts';
import { erzeugeGruender } from '../genetik/gruender.ts';
import { setzeGenotyp } from '../genetik/genom.ts';
import { ausdruecken } from '../genetik/phaenotyp.ts';
import type { AllelId, Geschlecht, Individuum, LocusId } from '../genetik/typen.ts';
import { reineArt } from '../kreuzbarkeit.ts';
import type { Zufall } from '../zufall.ts';
import { AUFZUCHT } from './daten/aufzucht.ts';
import { gleicheEntwicklung, reifeZiel } from './grundlagen.ts';
import { type Drache, LEISTUNGSATTRIBUTE, type Leistungsattribut, type Zertifikat } from './typen.ts';

export interface WildtierOptionen {
  readonly id: string;
  readonly name: string;
  readonly woche: number;
  /** Alter in Wochen seit dem Schlupf. */
  readonly alter: number;
  readonly herkunft: Drache['herkunft'];
  readonly geschlecht?: Geschlecht;
  /** Feste Genotypen, z. B. das Lehrgen. */
  readonly genotypen?: Readonly<Record<LocusId, readonly AllelId[]>>;
  readonly bindung: number;
  /** Zusätzlicher Trainingsstand über der Reife (0–0,3). */
  readonly trainiert: number;
  readonly zertifikate?: readonly Zertifikat[];
}

/** Ein gesundes Wildtier einer Art (ohne ausgeprägte Erbkrankheit), mit zum Alter passender Entwicklung. */
export function erzeugeWildDrache(art: ArtId, zufall: Zufall, o: WildtierOptionen): Drache {
  let individuum: Individuum = erzeugeGruender(art, zufall, { id: o.id, geschlecht: o.geschlecht });
  for (let versuch = 0; versuch < 20 && ausdruecken(individuum.genom).erkrankungen.length > 0; versuch++) {
    individuum = erzeugeGruender(art, zufall, { id: o.id, geschlecht: o.geschlecht });
  }
  let genom = individuum.genom;
  for (const [locus, allele] of Object.entries(o.genotypen ?? {})) genom = setzeGenotyp(genom, locus, allele, o.id);

  const basis = reifeZiel(o.alter);
  const entwicklung = {} as Record<Leistungsattribut, number>;
  for (const a of LEISTUNGSATTRIBUTE) entwicklung[a] = Math.min(1, basis + o.trainiert * zufall.zahl());
  return {
    id: o.id,
    name: o.name,
    genom,
    geschlecht: individuum.geschlecht,
    umgekehrt: false,
    musterSeed: individuum.musterSeed,
    artanteile: reineArt(art),
    geschluepft: o.woche - o.alter,
    mutter: null,
    vater: null,
    status: 'stall',
    herkunft: o.herkunft,
    zertifikate: o.zertifikate ?? [],
    entwicklung,
    glanz: 0.6,
    pigmentierung: 0.2,
    endgroesse: 1,
    bindung: o.bindung,
    erschoepfung: 0,
    uebergewicht: 0,
    praesentation: 0,
    planId: null,
    fruchtbarkeitsFaktor: 1,
    letzteVerpaarung: null,
    letztesGelege: null,
    titel: [],
  };
}

/** Frisch geschlüpfter Drache aus einem Ei. */
export function schluepfling(
  ei: { id: string; genom: Drache['genom']; musterSeed: number; mutter: string; vater: string; artanteile: Drache['artanteile']; fruchtbarkeitsFaktor: number },
  name: string,
  geschlecht: Geschlecht,
  umgekehrt: boolean,
  woche: number,
): Drache {
  return {
    id: ei.id,
    name,
    genom: ei.genom,
    geschlecht,
    umgekehrt,
    musterSeed: ei.musterSeed,
    artanteile: ei.artanteile,
    geschluepft: woche,
    mutter: ei.mutter,
    vater: ei.vater,
    status: 'stall',
    herkunft: 'zucht',
    zertifikate: [],
    entwicklung: gleicheEntwicklung(AUFZUCHT.entwicklungBeimSchlupf),
    glanz: 0.4,
    pigmentierung: 0,
    endgroesse: 1,
    bindung: 50,
    erschoepfung: 0,
    uebergewicht: 0,
    praesentation: 0,
    planId: null,
    fruchtbarkeitsFaktor: ei.fruchtbarkeitsFaktor,
    letzteVerpaarung: null,
    letztesGelege: null,
    titel: [],
  };
}
