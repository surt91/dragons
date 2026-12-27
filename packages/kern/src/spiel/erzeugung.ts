/** Erzeugung von Drachen: Gründer und Händlertiere (Wildtiere) sowie frisch geschlüpfte Tiere. */
import type { ArtId } from '../daten/referenz-aussehen.ts';
import { artFrequenzen, erzeugeGruender } from '../genetik/gruender.ts';
import { GEN_KATALOG } from '../genetik/katalog.ts';
import { genotyp, setzeGenotyp } from '../genetik/genom.ts';
import { ausdruecken } from '../genetik/phaenotyp.ts';
import type { AllelId, Geschlecht, Individuum, LocusId } from '../genetik/typen.ts';
import { reineArt } from '../kreuzbarkeit.ts';
import type { Zufall } from '../zufall.ts';
import { AUFZUCHT, LEBENSPHASEN } from './daten/aufzucht.ts';
import { IDEALSTANDARD } from './daten/standard.ts';
import type { SpielArt } from './daten/arten.ts';
import { BINDUNG, EIGENHEITEN_ZUWEISUNG } from './daten/drachenleben.ts';
import { waehleEigenheiten, waehleVorlieben } from './drachenleben.ts';
import { gleicheEntwicklung, jeDisziplin, reifeZiel } from './grundlagen.ts';
import {
  type Drache, type Ei, LEISTUNGSATTRIBUTE, type LebensbuchEintrag, type Leistungsattribut, type Zertifikat,
} from './typen.ts';

/** Ab dieser Woche ist ein Drache Halbstarker – dann stehen seine Eigenheiten fest. */
export const EIGENHEITEN_AB_WOCHE = LEBENSPHASEN.find((p) => p.phase === 'halbstarker')!.abWoche;

export interface WildtierOptionen {
  readonly id: string;
  /** Voller Name. */
  readonly name: string;
  /** Rufname (Standard: der volle Name bis „ vom “). */
  readonly rufname?: string;
  readonly kennzeichen?: string;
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
  /** Erfahrung in jeder Disziplin (0–100). */
  readonly erfahrung?: number;
  readonly lebensbuch?: readonly LebensbuchEintrag[];
}

/** Häufigstes Allel einer Art an einem Locus. */
function wildtyp(art: ArtId, locus: LocusId): AllelId {
  const f = artFrequenzen(art, GEN_KATALOG.nachId[locus]!);
  return Object.entries(f).sort((a, b) => b[1] - a[1])[0]![0];
}

/**
 * Einige Ideal-Allele des Standards einer Art (Deckrüden, Aushängeschilder der Rivalen): `anzahl` zufällig gewählte
 * Loci des Ideals (höchstens alle), jeweils mit `reinerbigChance` reinerbig, sonst mischerbig mit dem häufigsten Allel
 * der Art. Für `WildtierOptionen.genotypen`.
 */
export function idealAllele(
  art: SpielArt, z: Zufall, anzahl: number, reinerbigChance: number,
): { readonly genotypen: Record<LocusId, AllelId[]>; readonly reinerbig: readonly (readonly [LocusId, AllelId])[] } {
  const ideal = Object.entries(IDEALSTANDARD[art].ideal);
  const genotypen: Record<LocusId, AllelId[]> = {};
  const reinerbig: [LocusId, AllelId][] = [];
  const n = Math.min(ideal.length, anzahl);
  const offen = [...ideal];
  for (let i = 0; i < n; i++) {
    const [locus, allel] = offen.splice(z.ganzzahl(0, offen.length - 1), 1)[0]!;
    const rein = z.chance(reinerbigChance);
    genotypen[locus] = rein ? [allel, allel] : [allel, wildtyp(art, locus)];
    if (rein) reinerbig.push([locus, allel]);
  }
  return { genotypen, reinerbig };
}

/**
 * Seltene Allele einer Art (Wildfang-Reisen, ADR 0051): `anzahl` zufällige Loci aus `loci`, an denen die Art ein Allel
 * bis zur Häufigkeit `seltenBis` kennt, mischerbig mit dem häufigsten Allel. Für `WildtierOptionen.genotypen`.
 */
export function selteneAllele(
  art: SpielArt, z: Zufall, anzahl: number, regel: { readonly loci: readonly LocusId[]; readonly seltenBis: number },
): Record<LocusId, AllelId[]> {
  const offen = regel.loci.flatMap((locus): { locus: LocusId; allele: AllelId[] }[] => {
    const allele = Object.entries(artFrequenzen(art, GEN_KATALOG.nachId[locus]!)).filter(([, p]) => p > 0 && p <= regel.seltenBis).map(([a]) => a);
    return allele.length > 0 ? [{ locus, allele }] : [];
  });
  const genotypen: Record<LocusId, AllelId[]> = {};
  for (let i = 0; i < anzahl && offen.length > 0; i++) {
    const { locus, allele } = offen.splice(z.ganzzahl(0, offen.length - 1), 1)[0]!;
    genotypen[locus] = [z.auswahl(allele), wildtyp(art, locus)];
  }
  return genotypen;
}

/**
 * Ein gesundes Wildtier einer Art (ohne ausgeprägte Erbkrankheit), mit zum Alter passender Entwicklung.
 * Vorlieben stehen fest, Eigenheiten ab dem Halbstarken; alles ist zu Beginn verborgen.
 */
export function erzeugeWildDrache(art: ArtId, zufall: Zufall, o: WildtierOptionen): Drache {
  let individuum: Individuum = erzeugeGruender(art, zufall, { id: o.id, geschlecht: o.geschlecht });
  for (let versuch = 0; versuch < 20 && ausdruecken(individuum.genom).erkrankungen.length > 0; versuch++) {
    individuum = erzeugeGruender(art, zufall, { id: o.id, geschlecht: o.geschlecht });
  }
  let genom = individuum.genom;
  for (const [locus, allele] of Object.entries(o.genotypen ?? {})) {
    // Z-gebundene Loci (Schillern) tragen Weibchen nur einmal: Dann gilt das erste Allel der Vorgabe.
    genom = setzeGenotyp(genom, locus, allele.slice(0, genotyp(genom, locus).length), o.id);
  }
  return drachAusIndividuum(art, { ...individuum, genom }, zufall, o);
}

/**
 * Ein Drache aus einem fertigen Genom (Gründerwerkstatt, Gründungsmarkt): wie ein Wildtier, aber das Genom und das
 * Muster stehen schon fest (`o.genotypen` wird nicht gelesen).
 */
export function drachAusIndividuum(art: ArtId, individuum: Individuum, zufall: Zufall, o: WildtierOptionen): Drache {
  const genom = individuum.genom;
  const ph = ausdruecken(genom, { musterSeed: individuum.musterSeed });

  const basis = reifeZiel(o.alter);
  const entwicklung = {} as Record<Leistungsattribut, number>;
  for (const a of LEISTUNGSATTRIBUTE) entwicklung[a] = Math.min(1, basis + o.trainiert * zufall.zahl());
  const praegung = { ...EIGENHEITEN_ZUWEISUNG.neutral, futter: {} };
  const persoenlichkeit = zufall.abzweigen();
  const vorlieben = waehleVorlieben(ph, persoenlichkeit);
  const eigenheiten = o.alter >= EIGENHEITEN_AB_WOCHE ? waehleEigenheiten({ praegung }, ph, persoenlichkeit) : [];
  const erfahrung = Math.min(100, Math.max(0, o.erfahrung ?? 0));
  return {
    id: o.id,
    name: o.name,
    rufname: o.rufname ?? o.name.split(' vom ')[0]!,
    benannt: true,
    kennzeichen: o.kennzeichen ?? o.id,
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
    endgroesse: 1,
    bindung: o.bindung,
    stimmung: 'ruhig',
    erschoepfung: 0,
    uebergewicht: 0,
    praesentation: 0,
    erfahrung: jeDisziplin(() => erfahrung),
    eigenheiten,
    vorlieben,
    praegung,
    lebensbuch: o.lebensbuch ?? [],
    planId: null,
    training: 'keins',
    fruchtbarkeitsFaktor: 1,
    letzteVerpaarung: null,
    letztesGelege: null,
    titel: [],
  };
}

/**
 * Frisch geschlüpfter Drache aus einem Ei: zunächst unbenannt (Platzhaltername mit Kennzeichen).
 * Die Vorlieben erbt er teilweise von den Eltern.
 */
export function schluepfling(
  ei: Pick<Ei, 'id' | 'genom' | 'musterSeed' | 'mutter' | 'vater' | 'artanteile' | 'fruchtbarkeitsFaktor' | 'ausRitual' | 'besonderheit'>,
  eltern: { readonly mutter?: Drache; readonly vater?: Drache },
  kennzeichen: string,
  geschlecht: Geschlecht,
  umgekehrt: boolean,
  woche: number,
  zufall: Zufall,
): Drache {
  const ph = ausdruecken(ei.genom, { musterSeed: ei.musterSeed });
  return {
    id: ei.id,
    name: `Schlüpfling ${kennzeichen}`,
    rufname: 'Schlüpfling',
    benannt: false,
    kennzeichen,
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
    endgroesse: 1,
    bindung: BINDUNG.schlupf,
    stimmung: 'ruhig',
    erschoepfung: 0,
    uebergewicht: 0,
    praesentation: 0,
    erfahrung: jeDisziplin(() => 0),
    eigenheiten: [],
    vorlieben: waehleVorlieben(ph, zufall, eltern),
    praegung: { zuwendung: 0, abwechslung: 0, futter: {} },
    lebensbuch: [{ woche, art: 'schlupf', text: `Als ${geschlecht === 'weiblich' ? 'Weibchen' : 'Männchen'} im Bruthaus geschlüpft.`, bezug: ei.id }],
    planId: null,
    training: 'keins',
    fruchtbarkeitsFaktor: ei.fruchtbarkeitsFaktor,
    ...(ei.ausRitual ? { ausRitual: true } : {}),
    letzteVerpaarung: null,
    letztesGelege: null,
    titel: [],
    ...(ei.besonderheit ? { besonderheit: ei.besonderheit } : {}),
  };
}
