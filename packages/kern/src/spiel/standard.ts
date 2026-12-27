/**
 * Rassestandard als Ideal (ADR 0011) und Standardtafel.
 *
 * Der Standard einer Art besteht aus Artmerkmalen (Körperbau, Hörner, Rumpflänge) und sieben Zuchtzielen,
 * deren Ideal-Allele im Wildbestand nur mäßig häufig sind (`IDEALSTANDARD` in daten/standard.ts). Das
 * Ideal-Aussehen ist das eines typischen Vertreters der Art, der an den Ideal-Loci reinerbig ist.
 *
 * Abfragen für die Standardtafel (Verbandshaus, Kontor):
 * - `rassestandard(art)` – Ideal als Liste der Merkmale mit Anzeigenamen und das `Aussehen` des Idealdrachen
 * - `standardvergleich(stand, drachenId, art?)` – ein eigener Drache im Vergleich, je Merkmal. Verglichen wird
 *   nur, was man dem Drachen ansieht (sein Aussehen), nie sein Genotyp.
 */
import type { Aussehen } from '../aussehen.ts';
import { ARTEN } from '../daten/arten.ts';
import type { ArtId } from '../daten/referenz-aussehen.ts';
import { erbweise } from '../genetik/erbgang.ts';
import { setzeGenotyp } from '../genetik/genom.ts';
import { artFrequenzen, erzeugeReferenztier } from '../genetik/gruender.ts';
import { GEN_KATALOG, allelDef } from '../genetik/katalog.ts';
import { type Phaenotyp, ausdruecken } from '../genetik/phaenotyp.ts';
import type { AllelDef, AllelId, LocusDef, LocusId } from '../genetik/typen.ts';
import { REFERENZ_AUSSEHEN } from '../daten/referenz-aussehen.ts';
import { SPIEL_ARTEN, type SpielArt, istSpielArt } from './daten/arten.ts';
import {
  DURCHSCHNITTSSTANDARD, IDEALSTANDARD, type IdealstandardDef, STANDARD_ERFUELLT, STANDARD_MERKMALE, STANDARD_NAH,
  STANDARD_REIHENFOLGE, type StandardMerkmal,
} from './daten/standard.ts';
import { aussehenVon, eigenerDrache, hauptart } from './grundlagen.ts';
import type { Spielstand } from './typen.ts';

/** Idealstandard einer Art oder `null`, wenn die Art nicht im Spiel ist (dann gilt der Durchschnitt der Art). */
export function idealstandardVon(art: ArtId): IdealstandardDef | null {
  return istSpielArt(art) ? IDEALSTANDARD[art] : null;
}

/** Hauptart eines Tiers, wenn sie im Spiel ist und einen Idealstandard hat (sonst `null`, z. B. bei Mischlingen). */
export function standardArtVon(anteile: Parameters<typeof hauptart>[0]): SpielArt | null {
  const art = hauptart(anteile);
  return istSpielArt(art) ? art : null;
}

/** Ein Zuchtziel des Standards: das Gen und das Allel, das der Idealdrache dort reinerbig trägt. */
export interface Zuchtziel {
  readonly merkmal: StandardMerkmal;
  /** Anzeigename des Merkmals, z. B. „Grundton“. */
  readonly name: string;
  readonly locus: LocusId;
  readonly ideal: AllelId;
  /** Name des Ideal-Allels, z. B. „Bernstein“. */
  readonly idealName: string;
}

/** Zuchtziele des Standards einer Art; leer ohne Standard (`standardArtVon` liefert `null`, z. B. bei Mischlingen). */
export function zuchtzieleVon(art: SpielArt | null): Zuchtziel[] {
  return Object.entries(art ? IDEALSTANDARD[art].ideal : {}).map(([locus, ideal]) => {
    const merkmal = (Object.keys(STANDARD_MERKMALE) as StandardMerkmal[]).find((m) => STANDARD_MERKMALE[m].locus === locus)!;
    return { merkmal, name: STANDARD_MERKMALE[merkmal].name, locus, ideal, idealName: allelDef(locus, ideal).name };
  });
}

/** Sättigung, unter der ein Drache als farblos gilt (Albino): Er trifft keinen Grundton des Standards. */
const FARBLOS_SAETTIGUNG = 0.15;

/** Erbgang des Ideal-Allels gegenüber dem häufigsten Allel der Art. */
export type Erbgang = 'dominant' | 'intermediaer' | 'rezessiv';

export const ERBGANG_NAMEN: Readonly<Record<Erbgang, string>> = {
  dominant: 'dominant – zeigt sich schon bei Mischerbigen',
  intermediaer: 'intermediär – Mischerbige liegen dazwischen',
  rezessiv: 'rezessiv – zeigt sich nur reinerbig',
};

/** Ein Merkmal des Standards für die Standardtafel. */
export interface StandardEintrag {
  readonly merkmal: StandardMerkmal;
  /** Anzeigename, z. B. „Grundton“. */
  readonly name: string;
  readonly gewicht: number;
  /** Zuchtziel (seltenes Ideal-Allel) oder Artmerkmal (erfüllt fast jedes Wildtier der Art). */
  readonly zuchtziel: boolean;
  /** Idealwert in Worten, z. B. „Bernstein“, „glatt“, „Quaste“. */
  readonly ideal: string;
  /** Nur Zuchtziele: Erbgang des Ideal-Allels gegenüber dem Wildtyp der Art. */
  readonly erbgang: Erbgang | null;
}

export interface Rassestandard {
  readonly art: ArtId;
  readonly name: string;
  /** Aussehen des Idealdrachen (ausgewachsen) – zum Zeichnen der Standardtafel. */
  readonly ideal: Aussehen;
  /** `true`, wenn die Art einen Idealstandard hat (sonst gilt der Durchschnitt der Art). */
  readonly idealstandard: boolean;
  /** Merkmale in Tafel-Reihenfolge. */
  readonly merkmale: readonly StandardEintrag[];
}

interface Standarddaten {
  readonly phaenotyp: Phaenotyp;
  readonly gewichte: Readonly<Partial<Record<StandardMerkmal, number>>>;
  readonly toleranzen: Readonly<Partial<Record<StandardMerkmal, number>>>;
  readonly zuchtziele: ReadonlySet<StandardMerkmal>;
  readonly rassestandard: Rassestandard;
}

const CACHE = new Map<ArtId, Standarddaten>();

/** Merkmale, die zu einem Locus gehören. */
function merkmaleDesLocus(locus: string): StandardMerkmal[] {
  return (Object.keys(STANDARD_MERKMALE) as StandardMerkmal[]).filter((m) => STANDARD_MERKMALE[m].locus === locus);
}

function standarddaten(art: ArtId): Standarddaten {
  const vorhanden = CACHE.get(art);
  if (vorhanden) return vorhanden;
  const def = idealstandardVon(art);
  const referenz = erzeugeReferenztier(art, { id: `ideal:${art}` });
  let genom = referenz.genom;
  for (const [locus, allel] of Object.entries(def?.ideal ?? {})) genom = setzeGenotyp(genom, locus, [allel, allel], `ideal:${art}`);
  const phaenotyp = ausdruecken(genom, { musterSeed: REFERENZ_AUSSEHEN[art].muster.seed });
  const gewichte = def?.gewichte ?? DURCHSCHNITTSSTANDARD;
  const zuchtziele = new Set(Object.keys(def?.ideal ?? {}).flatMap(merkmaleDesLocus).filter((m) => (gewichte[m] ?? 0) > 0));
  const ideal = phaenotyp.aussehen;
  const merkmale = STANDARD_REIHENFOLGE.filter((m) => (gewichte[m] ?? 0) > 0).map((m): StandardEintrag => {
    const locus = STANDARD_MERKMALE[m].locus;
    const allel = locus ? def?.ideal[locus] : undefined;
    return {
      merkmal: m, name: STANDARD_MERKMALE[m].name, gewicht: gewichte[m]!, zuchtziel: zuchtziele.has(m),
      ideal: wertText(m, ideal, ideal, art, 1),
      erbgang: allel && locus ? standardErbgang(art, GEN_KATALOG.nachId[locus]!, allel) : null,
    };
  });
  const daten: Standarddaten = {
    phaenotyp, gewichte, toleranzen: def?.toleranzen ?? {}, zuchtziele,
    rassestandard: { art, name: `Standard ${ARTEN[art].name}`, ideal, idealstandard: def !== null, merkmale },
  };
  CACHE.set(art, daten);
  return daten;
}

/**
 * Erbgang des Ideal-Allels gegenüber dem häufigsten Allel der Art, abgeleitet aus `erbweise`:
 * Mendel-Loci nach Dominanz gegen den Wildtyp (`dominant`/`rezessiv`/`intermediaer`), Parameter-Loci `intermediaer`.
 * Element-Loci (`kodominant`) und additive Loci haben keinen solchen Standardtafel-Erbgang (`null`) – Element-Gene
 * heißen einheitlich „kodominant“ (`erbweise`), nicht „intermediär“.
 */
export function standardErbgang(art: ArtId, locus: LocusDef, allel: string): Erbgang | null {
  const f = artFrequenzen(art, locus);
  const wildtyp = Object.entries(f).sort((a, b) => b[1] - a[1])[0]?.[0];
  const e = wildtyp !== undefined ? erbweise(locus, [allel, wildtyp]) : erbweise(locus);
  switch (e.art) {
    case 'dominanz': return e.raenge[0]!.includes(allel) ? 'dominant' : 'rezessiv';
    case 'intermediaer': return 'intermediaer';
    case 'kodominant':
    case 'additiv': return null;
    default: return e satisfies never;
  }
}

/** Rassestandard einer Art: Idealdrache und Merkmale für die Standardtafel. */
export function rassestandard(art: ArtId): Rassestandard {
  return standarddaten(art).rassestandard;
}

/** Phänotyp des Idealdrachen einer Art (Anlagen des typischen Vertreters, Ideal-Allele reinerbig). */
export function idealPhaenotyp(art: ArtId): Phaenotyp {
  return standarddaten(art).phaenotyp;
}

// ---------------------------------------------------------------- Vergleich

const RUECKEN_NAMEN: Readonly<Record<Aussehen['rueckenTyp'], string>> = { stacheln: 'Stacheln', platten: 'Platten', maehne: 'Mähne', keine: 'glatt' };
const BAUPLAN_NAMEN: Readonly<Record<Aussehen['bauplan'], string>> = {
  vierbeiner: 'Vierbeiner', wyvern: 'Wyvern (zweibeinig)', wurm: 'Lindwurm', himmel: 'Himmelsdrache',
};
const HORN_NAMEN: Readonly<Record<Aussehen['hornTyp'], string>> = { gebogen: 'gebogen', gerade: 'gerade', geweih: 'Geweih', stummel: 'Stummel' };

/** Wert eines Merkmals im Aussehen (stetige Merkmale) bzw. sein Kennwort (diskrete). */
function merkmalWert(m: StandardMerkmal, a: Aussehen): number | string {
  switch (m) {
    case 'bauplan': return a.bauplan;
    case 'hornTyp': return a.hornTyp;
    case 'rueckenTyp': return a.rueckenTyp;
    case 'schwanzSpitze': return a.schwanzSpitze;
    case 'musterTyp': return a.muster.typ;
    case 'rumpfLaenge': return a.rumpfLaenge;
    case 'farbton': return a.farbe.h;
    case 'fluegel': return a.fluegel;
    case 'schnauze': return a.schnauze;
    case 'kontrast': return a.muster.kontrast;
    case 'kamm': return a.kamm;
    case 'musterGroesse': return a.muster.groesse;
    case 'schillern': return a.schillern;
  }
}

function farblos(a: Aussehen): boolean {
  return a.farbe.s < FARBLOS_SAETTIGUNG;
}

/** Toleranz eines Merkmals im Standard einer Art (abweichend je Art oder aus `STANDARD_MERKMALE`). */
function toleranzVon(d: Standarddaten, m: StandardMerkmal): number {
  return d.toleranzen[m] ?? STANDARD_MERKMALE[m].toleranz ?? 1;
}

/** Treffer 0–1 eines Merkmals gegenüber dem Ideal. */
function treffer(m: StandardMerkmal, a: Aussehen, ideal: Aussehen, toleranz: number): number {
  const def = STANDARD_MERKMALE[m];
  const x = merkmalWert(m, a);
  const i = merkmalWert(m, ideal);
  if (def.messung === 'diskret') return x === i ? 1 : 0;
  const xn = x as number;
  const iz = i as number;
  if (m === 'farbton' && farblos(a)) return 0;
  const abstand = def.messung === 'kreis' ? Math.abs(((xn - iz + 540) % 360) - 180)
    : def.messung === 'relativ' ? Math.abs(xn / iz - 1) : Math.abs(xn - iz);
  return Math.max(0, Math.min(1, 1 - abstand / toleranz));
}

/** Allele eines Locus, die bei der Art vorkommen (für die Benennung stetiger Werte). */
function artAllele(art: ArtId, locus: LocusDef): AllelDef[] {
  const f = artFrequenzen(art, locus);
  const ideal = idealstandardVon(art)?.ideal[locus.id];
  return locus.allele.filter((x) => (f[x.id] ?? 0) > 0 || x.id === ideal);
}

/**
 * Wert eines Merkmals in Worten – nur aus dem Aussehen: diskrete Merkmale mit ihrem Namen, stetige mit dem
 * nächsten Allelnamen der Art („Bernstein“) oder „zwischen Bernstein und Gold“.
 */
function wertText(m: StandardMerkmal, a: Aussehen, ideal: Aussehen, art: ArtId, toleranz: number): string {
  const def = STANDARD_MERKMALE[m];
  switch (m) {
    case 'bauplan': return BAUPLAN_NAMEN[a.bauplan];
    case 'hornTyp': return HORN_NAMEN[a.hornTyp];
    case 'rueckenTyp': return RUECKEN_NAMEN[a.rueckenTyp];
    case 'rumpfLaenge': {
      // Dieselben Stufen wie im Vergleich: erfüllt = artgemäß, nah = etwas kürzer bzw. länger.
      const t = treffer(m, a, ideal, toleranz);
      if (t >= STANDARD_ERFUELLT) return 'artgemäß';
      return `${t >= STANDARD_NAH ? 'etwas ' : ''}${a.rumpfLaenge < ideal.rumpfLaenge ? 'kürzer' : 'länger'} als artgemäß`;
    }
    default: break;
  }
  const locus = def.locus ? GEN_KATALOG.nachId[def.locus] : undefined;
  if (!locus) return String(merkmalWert(m, a));
  if (def.messung === 'diskret') return locus.allele.find((x) => x.id === merkmalWert(m, a))?.name ?? String(merkmalWert(m, a));
  if (m === 'farbton' && farblos(a)) return 'weiß (ohne Farbe)';
  const x = merkmalWert(m, a) as number;
  const abstand = (y: number) => (def.messung === 'kreis' ? Math.abs(((x - y + 540) % 360) - 180) : Math.abs(x - y));
  const kandidaten = artAllele(art, locus)
    .map((al) => ({ name: al.name, d: abstand(al.werte?.[def.wert ?? ''] ?? 0) }))
    .sort((p, q) => p.d - q.d);
  const [erster, zweiter] = kandidaten;
  if (!erster) return String(x);
  if (!zweiter || erster.d <= 0.25 * (erster.d + zweiter.d)) return erster.name;
  return `zwischen ${erster.name} und ${zweiter.name}`;
}

/**
 * Standardtreue 0–100: gewichtete Übereinstimmung des Aussehens mit dem Idealstandard der Art. Mit `'offen'`
 * (Mischlinge in der Schau, ADR 0037) zählt der best passende Standard der spielbaren Arten.
 */
export function standardtreue(aussehen: Aussehen, massstab: ArtId | 'offen'): number {
  if (massstab === 'offen') return Math.max(...SPIEL_ARTEN.map((art) => standardtreue(aussehen, art)));
  const d = standarddaten(massstab);
  let summe = 0;
  let gewichte = 0;
  for (const [m, g] of Object.entries(d.gewichte) as [StandardMerkmal, number][]) {
    if (!(g > 0)) continue;
    summe += g * treffer(m, aussehen, d.rassestandard.ideal, toleranzVon(d, m));
    gewichte += g;
  }
  return Math.round((100 * summe) / gewichte);
}

/** Ein Merkmal im Vergleich mit dem Ideal (Standardtafel). */
export interface MerkmalVergleich extends StandardEintrag {
  /** Was man dem Drachen ansieht, in Worten. */
  readonly wert: string;
  /** Übereinstimmung 0–1. */
  readonly treffer: number;
  readonly stufe: 'erfuellt' | 'nah' | 'abweichend';
}

export interface Standardvergleich {
  readonly drachenId: string;
  readonly art: ArtId;
  /** Standardtreue 0–100 (wie in der Schau). */
  readonly standardtreue: number;
  readonly merkmale: readonly MerkmalVergleich[];
  /** Erfüllte Zuchtziele und ihre Zahl (für „5 von 7“). */
  readonly erfuellt: number;
  readonly zuchtziele: number;
  /**
   * Der Drache hat keine Art mit eigenem Standard (Mischling): `art` ist der Standard, dem er am nächsten kommt – wie
   * in der Schau für Mischlinge. Die App nennt ihn dann.
   */
  readonly naechsterStandard: boolean;
}

/**
 * Vergleicht einen eigenen Drachen mit dem Ideal seiner Art (bzw. `art`; für einen Mischling sonst der best
 * passende Standard). Nur das Sichtbare zählt: Mischerbige Träger eines rezessiven
 * Ideal-Allels erscheinen als „abweichend“ – wer sie finden will, braucht das Labor.
 */
export function standardvergleich(stand: Spielstand, drachenId: string, art?: ArtId): Standardvergleich {
  const d = eigenerDrache(stand, drachenId);
  const aussehen = aussehenVon(d, stand.woche);
  const eigene = art ?? hauptart(d.artanteile);
  const zielArt = eigene ?? [...SPIEL_ARTEN].sort((x, y) => standardtreue(aussehen, y) - standardtreue(aussehen, x))[0]!;
  return { drachenId, ...vergleicheAussehen(aussehen, zielArt), naechsterStandard: eigene === null };
}

/**
 * Vergleich eines Aussehens mit dem Standard einer Art – Grundlage von `standardvergleich`, auch für Tiere, die
 * nicht (mehr) im Gestüt stehen (Händlerangebot, Zuchtbuch). Nur das Aussehen zählt.
 */
export function vergleicheAussehen(aussehen: Aussehen, art: ArtId): Omit<Standardvergleich, 'drachenId' | 'naechsterStandard'> {
  const sd = standarddaten(art);
  const ideal = sd.rassestandard.ideal;
  const merkmale = sd.rassestandard.merkmale.map((e): MerkmalVergleich => {
    const t = Math.round(treffer(e.merkmal, aussehen, ideal, toleranzVon(sd, e.merkmal)) * 100) / 100;
    return { ...e, wert: wertText(e.merkmal, aussehen, ideal, art, toleranzVon(sd, e.merkmal)), treffer: t, stufe: t >= STANDARD_ERFUELLT ? 'erfuellt' : t >= STANDARD_NAH ? 'nah' : 'abweichend' };
  });
  const ziele = merkmale.filter((m) => m.zuchtziel);
  return {
    art, standardtreue: standardtreue(aussehen, art), merkmale,
    erfuellt: ziele.filter((m) => m.stufe === 'erfuellt').length, zuchtziele: ziele.length,
  };
}
