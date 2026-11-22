import type { Bauplan } from '../aussehen.ts';
import { ERBKRANKHEITEN, type ErbkrankheitId } from '../daten/erbkrankheiten.ts';
import { EXPRESSIONS_PARAMETER, type ExpressionsParameter } from '../daten/parameter.ts';
import { dominanzRang } from './erbgang.ts';
import { allele } from './genom.ts';
import { GEN_KATALOG, type Katalog } from './katalog.ts';
import type { Allel, AllelDef, Genom, LocusDef, LocusId } from './typen.ts';

/** Ausprägung eines einzelnen Locus. */
export interface LocusAusdruck {
  readonly locus: LocusDef;
  /** [mütterlich, väterlich] bzw. hemizygot nur das väterliche Allel. */
  readonly allele: readonly Allel[];
  /** Epistatisch verdeckt (z. B. Flügelform bei w/w): wird vererbt, aber nicht ausgeprägt. */
  readonly maskiert: boolean;
  /** Ausgeprägte Allele: bei `mendel` die mit dem höchsten Dominanzrang, sonst alle (mit Wiederholung). */
  readonly ausgepraegt: readonly AllelDef[];
  /** Parameter, gemittelt über die ausgeprägten Allele (Winkel auf dem Farbkreis). */
  readonly werte: Readonly<Record<string, number>>;
  /** Nur `additiv`: Summe der Allelwerte; hemizygot zählt das eine Allel doppelt (Dosiskompensation). */
  readonly summe: number;
  readonly reinerbig: boolean;
}

export type Ausdruck = Readonly<Record<LocusId, LocusAusdruck>>;

/** Wertet alle Loci eines Genoms aus (Dominanz, Intermediarität, Additivität, Epistasie). */
export function werteLociAus(genom: Genom, katalog: Katalog = GEN_KATALOG): Ausdruck {
  const roh: Record<LocusId, Omit<LocusAusdruck, 'maskiert'>> = {};
  for (const locus of katalog.loci) {
    const paar = allele(genom, locus.id, katalog);
    const defs = paar.map((a) => katalog.allele[locus.id]![a.id]!);
    let ausgepraegt: readonly AllelDef[] = defs;
    if (locus.art === 'mendel') {
      const hoechster = Math.max(...defs.map((d) => dominanzRang(locus, d)));
      ausgepraegt = defs.filter((d) => dominanzRang(locus, d) === hoechster);
    }
    const summe = locus.art === 'additiv'
      ? defs.reduce((s, d) => s + (d.wert ?? 0), 0) * (defs.length === 1 ? 2 : 1)
      : 0;
    roh[locus.id] = {
      locus,
      allele: paar,
      ausgepraegt,
      werte: mittelwerte(ausgepraegt, new Set(locus.winkel ?? [])),
      summe,
      reinerbig: paar.length === 1 || paar[0]!.id === paar[1]!.id,
    };
  }
  const ergebnis: Record<LocusId, LocusAusdruck> = {};
  for (const [id, a] of Object.entries(roh)) {
    const e = a.locus.epistasie;
    const maskiert = e !== undefined && roh[e.locus]!.allele.every((x) => x.id === e.allel);
    ergebnis[id] = { ...a, maskiert };
  }
  return ergebnis;
}

function mittelwerte(defs: readonly AllelDef[], winkel: ReadonlySet<string>): Record<string, number> {
  const ergebnis: Record<string, number> = {};
  const erste = defs[0]?.werte;
  if (!erste) return ergebnis;
  for (const schluessel of Object.keys(erste)) {
    const werte = defs.map((d) => d.werte?.[schluessel] ?? 0);
    ergebnis[schluessel] = winkel.has(schluessel) ? kreismittel(werte) : werte.reduce((s, x) => s + x, 0) / werte.length;
  }
  return ergebnis;
}

/** Mittelwert von Winkeln in Grad (kürzerer Bogen; Rot × Blau → Violett). */
export function kreismittel(winkel: readonly number[]): number {
  let x = 0;
  let y = 0;
  for (const w of winkel) {
    x += Math.cos((w * Math.PI) / 180);
    y += Math.sin((w * Math.PI) / 180);
  }
  if (Math.hypot(x, y) < 1e-9) return winkel[0] ?? 0;
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/** Zugriff mit klarer Fehlermeldung. */
export function locusAusdruck(ausdruck: Ausdruck, id: LocusId): LocusAusdruck {
  const a = ausdruck[id];
  if (!a) throw new Error(`Locus ${id} nicht im Ausdruck`);
  return a;
}

/** IDs der ausgeprägten Allele (ohne Wiederholung). */
export function ausgepraegteIds(a: LocusAusdruck): string[] {
  return [...new Set(a.ausgepraegt.map((d) => d.id))];
}

/**
 * Bauplan aus Gliedmaßen und Leibform: zweibeinig → Wyvern, Hinterbeine zurückgebildet → Wurm,
 * vierbeinig mit reinerbiger Schwebe-Leibform → Himmelsdrache, sonst Vierbeiner.
 */
export function bestimmeBauplan(ausdruck: Ausdruck): Bauplan {
  const glieder = ausgepraegteIds(locusAusdruck(ausdruck, 'LIMB'));
  if (glieder.includes('vier')) return (locusAusdruck(ausdruck, 'BODY').werte.schwebe ?? 0) >= 0.75 ? 'himmel' : 'vierbeiner';
  if (glieder.includes('zwei')) return 'wyvern';
  return 'wurm';
}

/** Flügelanlage: 1 = Flügel (W/W), 0,4 = Stummelflügel (W/w), 0 = flügellos (w/w). */
export function fluegelAnlage(ausdruck: Ausdruck): number {
  const dosis = locusAusdruck(ausdruck, 'WING').werte.fluegel ?? 0;
  return dosis >= 1 ? 1 : dosis > 0 ? 0.4 : 0;
}

/** Körpergröße relativ zum Typ der Leibform (Masse-Hauptgen, Kümmerwuchs). */
export function groessenFaktor(ausdruck: Ausdruck, erkrankungen: readonly Erkrankung[], p: ExpressionsParameter = EXPRESSIONS_PARAMETER): number {
  const masse = locusAusdruck(ausdruck, 'MASS').summe;
  let faktor = 1 + p.groesseJeMassePunkt * (masse - p.neutraleMasseSumme);
  for (const e of erkrankungen) {
    const def = ERBKRANKHEITEN.find((k) => k.id === e.id);
    if (def?.groessenFaktor) faktor *= 1 - (1 - def.groessenFaktor) * e.schwere;
  }
  return faktor;
}

export interface Erkrankung {
  readonly id: ErbkrankheitId;
  /** 0–1; bei intermediärem Erbgang mischerbig 0,5. */
  readonly schwere: number;
}

export interface Gesundheitsbefund {
  readonly erkrankungen: readonly Erkrankung[];
  /** Verdeckte Anlageträger (rezessiv mischerbig oder epistatisch verdeckt) – sichtbar mit dem Blutprobenkasten. */
  readonly traeger: readonly ErbkrankheitId[];
}

/** Erbkrankheiten und Trägerstatus. */
export function bestimmeErkrankungen(ausdruck: Ausdruck): Gesundheitsbefund {
  const erkrankungen: Erkrankung[] = [];
  const traeger: ErbkrankheitId[] = [];
  for (const k of ERBKRANKHEITEN) {
    const a = locusAusdruck(ausdruck, k.locus);
    const anzahl = a.allele.filter((x) => x.id === k.allel).length;
    if (anzahl === 0) continue;
    const alle = anzahl === a.allele.length;
    let schwere = k.erbgang === 'intermediaer' ? anzahl / a.allele.length : alle ? 1 : 0;
    if (schwere > 0 && a.maskiert) schwere = 0;
    if (schwere > 0 && k.modulation === 'spannweite') {
      const spannweite = locusAusdruck(ausdruck, 'WSPAN').werte.spannweite ?? 1;
      schwere *= Math.min(1.2, Math.max(0.4, 0.4 + (spannweite - 0.85) * 1.2));
    }
    if (schwere > 0) erkrankungen.push({ id: k.id, schwere });
    else traeger.push(k.id);
  }
  return { erkrankungen, traeger };
}

/** Anteil der mischerbigen Loci (Autosomen, ohne Last-Loci) – Grundlage der Heterosis. */
export function mischerbigkeit(ausdruck: Ausdruck): number {
  let gesamt = 0;
  let mischerbig = 0;
  for (const a of Object.values(ausdruck)) {
    if (a.locus.chromosom === 'Z' || a.locus.last) continue;
    gesamt++;
    if (!a.reinerbig) mischerbig++;
  }
  return gesamt > 0 ? mischerbig / gesamt : 0;
}
