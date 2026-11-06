import { ANZAHL_AUTOSOMEN, LOCI } from '../daten/loci.ts';
import type { AllelDef, AllelId, LocusDef, LocusId } from './typen.ts';

/** Nachschlage-Index über die Locus-Definitionen. Rein abgeleitet aus den Daten. */
export interface Katalog {
  readonly loci: readonly LocusDef[];
  readonly anzahlAutosomen: number;
  readonly nachId: Readonly<Record<LocusId, LocusDef>>;
  /** Je Autosom (Index 0 = Chromosom 1) die Loci, nach Position sortiert. */
  readonly autosomenLoci: readonly (readonly LocusDef[])[];
  /** Loci des Z-Chromosoms, nach Position sortiert. */
  readonly zLoci: readonly LocusDef[];
  readonly allele: Readonly<Record<LocusId, Readonly<Record<AllelId, AllelDef>>>>;
}

/** Baut den Index und prüft die Daten. Wirft bei Fehlern mit einer Liste aller Probleme. */
export function erzeugeKatalog(loci: readonly LocusDef[], anzahlAutosomen: number): Katalog {
  const fehler = pruefeLocusDaten(loci, anzahlAutosomen);
  if (fehler.length > 0) throw new Error(`Gen-Katalog fehlerhaft:\n- ${fehler.join('\n- ')}`);

  const nachId: Record<LocusId, LocusDef> = {};
  const allele: Record<LocusId, Record<AllelId, AllelDef>> = {};
  const autosomenLoci: LocusDef[][] = Array.from({ length: anzahlAutosomen }, () => []);
  const zLoci: LocusDef[] = [];
  for (const locus of loci) {
    nachId[locus.id] = locus;
    allele[locus.id] = Object.fromEntries(locus.allele.map((a) => [a.id, a]));
    if (locus.chromosom === 'Z') zLoci.push(locus);
    else autosomenLoci[locus.chromosom - 1]!.push(locus);
  }
  const nachPosition = (a: LocusDef, b: LocusDef) => a.position - b.position;
  for (const liste of autosomenLoci) liste.sort(nachPosition);
  zLoci.sort(nachPosition);
  return { loci, anzahlAutosomen, nachId, autosomenLoci, zLoci, allele };
}

function pruefeLocusDaten(loci: readonly LocusDef[], anzahlAutosomen: number): string[] {
  const fehler: string[] = [];
  const ids = new Set<string>();
  for (const l of loci) {
    if (ids.has(l.id)) fehler.push(`${l.id}: doppelte Locus-ID`);
    ids.add(l.id);
  }
  for (const l of loci) {
    const wo = `Locus ${l.id}`;
    if (l.chromosom !== 'Z' && !(Number.isInteger(l.chromosom) && l.chromosom >= 1 && l.chromosom <= anzahlAutosomen)) {
      fehler.push(`${wo}: ungültiges Chromosom ${String(l.chromosom)}`);
    }
    if (!(l.position >= 0 && l.position <= 100)) fehler.push(`${wo}: Position ${l.position} außerhalb 0–100`);
    if (l.allele.length === 0) fehler.push(`${wo}: keine Allele`);
    const allelIds = new Set<string>();
    for (const a of l.allele) {
      if (allelIds.has(a.id)) fehler.push(`${wo}: doppeltes Allel ${a.id}`);
      allelIds.add(a.id);
    }
    if (l.standard) pruefeFrequenzen(l.standard, allelIds, `${wo} (Standard)`, fehler);
    if (l.art === 'additiv') {
      if (!l.wirkung) fehler.push(`${wo}: additiver Locus ohne Wirkung`);
      for (const a of l.allele) if (typeof a.wert !== 'number') fehler.push(`${wo}: Allel ${a.id} ohne Wert`);
    }
    if (l.art === 'parameter' || l.art === 'mendel') {
      const schluessel = l.allele.map((a) => Object.keys(a.werte ?? {}).sort().join(','));
      if (new Set(schluessel).size > 1) fehler.push(`${wo}: Allele haben unterschiedliche Parameter`);
    }
    if (l.epistasie) {
      const ziel = loci.find((x) => x.id === l.epistasie!.locus);
      if (!ziel) fehler.push(`${wo}: Epistasie verweist auf unbekannten Locus ${l.epistasie.locus}`);
      else if (!ziel.allele.some((a) => a.id === l.epistasie!.allel)) fehler.push(`${wo}: Epistasie-Allel ${l.epistasie.allel} unbekannt`);
    }
    if (l.last && !allelIds.has(l.last.allel)) fehler.push(`${wo}: Last-Allel ${l.last.allel} unbekannt`);
    if (l.skaliertMit) {
      const ziel = loci.find((x) => x.id === l.skaliertMit!.locus);
      if (!ziel || !ziel.allele.every((a) => typeof a.werte?.[l.skaliertMit!.wert] === 'number')) {
        fehler.push(`${wo}: Skalierung verweist auf fehlenden Parameter ${l.skaliertMit.locus}.${l.skaliertMit.wert}`);
      }
    }
  }
  return fehler;
}

/** Prüft eine Frequenztabelle: bekannte Allele, Werte ≥ 0, Summe 1. */
export function pruefeFrequenzen(f: Readonly<Record<string, number>>, allele: ReadonlySet<string>, wo: string, fehler: string[]): void {
  let summe = 0;
  for (const [id, p] of Object.entries(f)) {
    if (!allele.has(id)) fehler.push(`${wo}: unbekanntes Allel ${id}`);
    if (!(p >= 0)) fehler.push(`${wo}: negative Frequenz für ${id}`);
    summe += p;
  }
  if (Math.abs(summe - 1) > 1e-6) fehler.push(`${wo}: Frequenzen ergeben ${summe.toFixed(4)} statt 1`);
}

/** Der Standard-Katalog des Spiels. */
export const GEN_KATALOG: Katalog = erzeugeKatalog(LOCI, ANZAHL_AUTOSOMEN);

export function locusDef(id: LocusId, katalog: Katalog = GEN_KATALOG): LocusDef {
  const l = katalog.nachId[id];
  if (!l) throw new Error(`Unbekannter Locus ${id}`);
  return l;
}

export function allelDef(locusId: LocusId, allelId: AllelId, katalog: Katalog = GEN_KATALOG): AllelDef {
  const a = katalog.allele[locusId]?.[allelId];
  if (!a) throw new Error(`Unbekanntes Allel ${allelId} am Locus ${locusId}`);
  return a;
}
