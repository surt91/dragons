import { GEN_KATALOG, type Katalog, locusDef } from './katalog.ts';
import type { Allel, AllelId, GenetischesGeschlecht, Genom, HerkunftId, LocusDef, LocusId, Strang, StrangPaar } from './typen.ts';

/** Genetisches Geschlecht: Fehlt das mütterliche Z (W), ist das Tier ZW. */
export function genetischesGeschlecht(genom: Genom): GenetischesGeschlecht {
  return genom.gonosomen[0] === 'W' ? 'ZW' : 'ZZ';
}

/**
 * Die Allele eines Locus: [mütterlich, väterlich]. Bei Z-Loci eines ZW-Tieres (hemizygot)
 * gibt es nur das väterliche Allel.
 */
export function allele(genom: Genom, locusId: LocusId, katalog: Katalog = GEN_KATALOG): readonly Allel[] {
  const locus = locusDef(locusId, katalog);
  const [mutter, vater] = strangPaar(genom, locus);
  const m = mutter === 'W' ? undefined : mutter[locusId];
  const v = vater[locusId];
  if (!v || (mutter !== 'W' && !m)) throw new Error(`Genom ohne Allel am Locus ${locusId}`);
  return m ? [m, v] : [v];
}

/** Genotyp als Allel-IDs, z. B. `['W', 'w']` oder hemizygot `['opal']`. */
export function genotyp(genom: Genom, locusId: LocusId, katalog: Katalog = GEN_KATALOG): AllelId[] {
  return allele(genom, locusId, katalog).map((a) => a.id);
}

function strangPaar(genom: Genom, locus: LocusDef): readonly [Strang | 'W', Strang] {
  if (locus.chromosom === 'Z') return genom.gonosomen;
  const paar = genom.autosomen[locus.chromosom - 1];
  if (!paar) throw new Error(`Genom ohne Chromosom ${locus.chromosom}`);
  return paar;
}

/**
 * Setzt den Genotyp eines Locus (z. B. für Szenarien, das Lehrgen oder Tests).
 * Liefert ein neues Genom; das alte bleibt unverändert.
 * Für Z-Loci eines ZW-Tieres genau ein Allel angeben.
 */
export function setzeGenotyp(
  genom: Genom,
  locusId: LocusId,
  neu: readonly AllelId[],
  herkunft: HerkunftId = 'gesetzt',
  katalog: Katalog = GEN_KATALOG,
): Genom {
  const locus = locusDef(locusId, katalog);
  for (const id of neu) if (!katalog.allele[locusId]?.[id]) throw new Error(`Unbekanntes Allel ${id} am Locus ${locusId}`);
  const hemizygot = locus.chromosom === 'Z' && genom.gonosomen[0] === 'W';
  if (neu.length !== (hemizygot ? 1 : 2)) {
    throw new Error(`Locus ${locusId}: ${hemizygot ? 'ein Allel (hemizygot)' : 'zwei Allele'} erwartet`);
  }
  const mit = (s: Strang, id: AllelId): Strang => ({ ...s, [locusId]: { id, herkunft } });
  if (locus.chromosom === 'Z') {
    const [m, v] = genom.gonosomen;
    return {
      ...genom,
      gonosomen: m === 'W' ? ['W', mit(v, neu[0]!)] : [mit(m, neu[0]!), mit(v, neu[1]!)],
    };
  }
  const index = locus.chromosom - 1;
  const autosomen = genom.autosomen.map((paar, i): StrangPaar => (i === index ? [mit(paar[0], neu[0]!), mit(paar[1], neu[1]!)] : paar));
  return { ...genom, autosomen };
}

/** Baut ein Genom Locus für Locus. `waehle` liefert das Allel für den mütterlichen bzw. väterlichen Strang. */
export function erzeugeGenom(
  geschlecht: GenetischesGeschlecht,
  waehle: (locus: LocusDef, strang: 'mutter' | 'vater') => Allel,
  katalog: Katalog = GEN_KATALOG,
): Genom {
  const strang = (loci: readonly LocusDef[], seite: 'mutter' | 'vater'): Strang =>
    Object.fromEntries(loci.map((l) => [l.id, waehle(l, seite)]));
  const autosomen = katalog.autosomenLoci.map((loci): StrangPaar => [strang(loci, 'mutter'), strang(loci, 'vater')]);
  const zMutter = geschlecht === 'ZZ' ? strang(katalog.zLoci, 'mutter') : 'W';
  return { autosomen, gonosomen: [zMutter, strang(katalog.zLoci, 'vater')] };
}

/** Prüft ein (z. B. geladenes) Genom gegen den Katalog. Liefert eine Liste von Problemen. */
export function pruefeGenom(genom: Genom, katalog: Katalog = GEN_KATALOG): string[] {
  const fehler: string[] = [];
  if (genom.autosomen.length !== katalog.anzahlAutosomen) {
    fehler.push(`${genom.autosomen.length} statt ${katalog.anzahlAutosomen} Autosomen`);
  }
  const pruefeStrang = (s: Strang, loci: readonly LocusDef[], wo: string) => {
    for (const l of loci) {
      const a = s[l.id];
      if (!a) fehler.push(`${wo}: Locus ${l.id} fehlt`);
      else if (!katalog.allele[l.id]?.[a.id]) fehler.push(`${wo}: unbekanntes Allel ${a.id} am Locus ${l.id}`);
    }
  };
  katalog.autosomenLoci.forEach((loci, i) => {
    const paar = genom.autosomen[i];
    if (!paar) return;
    pruefeStrang(paar[0], loci, `Chromosom ${i + 1} (mütterlich)`);
    pruefeStrang(paar[1], loci, `Chromosom ${i + 1} (väterlich)`);
  });
  const [zm, zv] = genom.gonosomen;
  if (zm !== 'W') pruefeStrang(zm, katalog.zLoci, 'Z (mütterlich)');
  pruefeStrang(zv, katalog.zLoci, 'Z (väterlich)');
  return fehler;
}

/** Stabiler 32-Bit-Fingerabdruck der Allele (FNV-1a), z. B. als Standard-Musterseed. */
export function genomFingerabdruck(genom: Genom, katalog: Katalog = GEN_KATALOG): number {
  let h = 0x811c9dc5;
  const verarbeite = (text: string) => {
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
  };
  for (const locus of katalog.loci) for (const a of allele(genom, locus.id, katalog)) verarbeite(`${locus.id}=${a.id};`);
  return h >>> 0;
}
