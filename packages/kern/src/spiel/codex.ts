/**
 * Codex: Sammelbuch des Labors (design/systeme/forschung-und-wissen.md, Kern-1.0).
 *
 * Rein abgeleitet aus dem bestehenden Spielstand (Kern-Regel 6 – keine eigene Liste im Spielstand):
 * - Arten und Hybride aller Tiere, die je zum Gestüt gehörten (Stall, Sonnenwiese, Kinderstube, vermittelt,
 *   verkauft, verstorben)
 * - Anerkannte Farbschläge des Gestüts
 * - Entdeckte Gene und Allele (über Geräte, Fachleute, Zertifikate, Zuchtnotizbuch und Drachen-Besonderheiten)
 * - Seltene Mutationen, Atavismen und Hybrid-Elemente
 */
import { ARTEN } from '../daten/arten.ts';
import type { ArtId } from '../daten/referenz-aussehen.ts';
import { GEN_KATALOG } from '../genetik/katalog.ts';
import type { AllelId, Gengruppe, LocusId } from '../genetik/typen.ts';
import { SPIEL_ARTEN, type SpielArt } from './daten/arten.ts';
import { GERAET_LOCI } from './daten/wirtschaft.ts';
import { artBezeichnung, artMischung, hauptart } from './grundlagen.ts';
import type { Drache, Spielstand } from './typen.ts';
import { direktBekannt, zuchtnotizbuch } from './wissen.ts';

export interface CodexArt {
  readonly id: SpielArt;
  readonly name: string;
  readonly entdeckt: boolean;
  readonly anzahl: number;
  readonly farbschlaege: number;
}

export interface CodexHybrid {
  readonly schluessel: string;
  readonly name: string;
  readonly mischung: string;
  readonly anzahl: number;
}

export interface CodexFarbschlag {
  readonly id: string;
  readonly art: ArtId;
  readonly artName: string;
  readonly name: string;
  readonly auspraegung: string;
}

export interface CodexAllel {
  readonly id: AllelId;
  readonly name: string;
  readonly entdeckt: boolean;
  readonly entstehung?: 'mutation' | 'atavismus' | 'hybrid';
  readonly defekt: boolean;
  readonly beschreibung?: string;
}

export interface CodexLocus {
  readonly id: LocusId;
  readonly name: string;
  readonly entdeckt: boolean;
  readonly allele: readonly CodexAllel[];
}

export interface CodexGenGruppe {
  readonly gruppe: Gengruppe;
  readonly name: string;
  readonly entdeckt: number;
  readonly gesamt: number;
  readonly loci: readonly CodexLocus[];
}

export interface CodexBesonderheit {
  readonly locus: LocusId;
  readonly locusName: string;
  readonly allel: AllelId;
  readonly name: string;
  readonly entstehung: 'mutation' | 'atavismus' | 'hybrid';
  readonly beschreibung?: string;
  readonly entdeckt: boolean;
}

export interface CodexZaehler {
  readonly artenEntdeckt: number;
  readonly artenGesamt: number;
  readonly hybrideEntdeckt: number;
  readonly farbschlaegeEntdeckt: number;
  readonly alleleEntdeckt: number;
  readonly alleleGesamt: number;
  readonly besonderheitenEntdeckt: number;
  readonly besonderheitenGesamt: number;
}

export interface CodexInfo {
  readonly arten: readonly CodexArt[];
  readonly hybride: readonly CodexHybrid[];
  readonly farbschlaege: readonly CodexFarbschlag[];
  readonly gengruppen: readonly CodexGenGruppe[];
  readonly besonderheiten: readonly CodexBesonderheit[];
  readonly zaehler: CodexZaehler;
}

const GRUPPEN_REIHENFOLGE: readonly { readonly gruppe: Gengruppe; readonly name: string }[] = [
  { gruppe: 'farbe', name: 'Farbe & Schimmer' },
  { gruppe: 'muster', name: 'Muster' },
  { gruppe: 'bauplan', name: 'Körperbau' },
  { gruppe: 'kopf', name: 'Kopf & Schmuck' },
  { gruppe: 'element', name: 'Element & Drüse' },
  { gruppe: 'wesen', name: 'Wesen' },
  { gruppe: 'gesundheit', name: 'Gesundheit' },
];

/** Alle Loci, die im Codex aufgeführt werden (alle Geräte-Loci + Defekt-/Mutations-Loci aus Gesundheit/Leistung). */
const CODEX_LOCI: readonly LocusId[] = [
  ...new Set<LocusId>([
    ...Object.values(GERAET_LOCI).flatMap((l) => l ?? []),
    ...GEN_KATALOG.loci
      .filter((l) => l.gruppe === 'gesundheit' && l.allele.some((a) => a.defekt))
      .map((l) => l.id),
  ]),
];

/** Gehört oder gehörte dieses Tier zum eigenen Gestüt (also nicht fremde Händler-, Deck- oder Rivalentiere)? */
function istGestuetstier(d: Drache): boolean {
  return d.status !== 'fremd';
}

/** Baut die vollständige Codex-Übersicht rein aus dem aktuellen Spielstand. */
export function codex(stand: Spielstand): CodexInfo {
  const gestuetstiere = Object.values(stand.drachen).filter(istGestuetstier);
  const notizbuch = zuchtnotizbuch(stand);

  // 1. Arten & Hybride zählen
  const artZaehler = new Map<SpielArt, number>();
  const hybridMap = new Map<string, { name: string; mischung: string; anzahl: number }>();
  for (const d of gestuetstiere) {
    const mischung = artMischung(d.artanteile);
    if (mischung) {
      const eintrag = hybridMap.get(mischung);
      if (eintrag) eintrag.anzahl += 1;
      else hybridMap.set(mischung, { name: artBezeichnung(d.artanteile), mischung, anzahl: 1 });
    } else {
      const art = hauptart(d.artanteile);
      if (art && (SPIEL_ARTEN as readonly string[]).includes(art)) {
        const sArt = art as SpielArt;
        artZaehler.set(sArt, (artZaehler.get(sArt) ?? 0) + 1);
      }
    }
  }

  const farbschlagJeArt = new Map<ArtId, number>();
  for (const f of stand.zucht.farbschlaege) {
    farbschlagJeArt.set(f.art, (farbschlagJeArt.get(f.art) ?? 0) + 1);
  }

  const arten: CodexArt[] = SPIEL_ARTEN.map((id) => {
    const anzahl = artZaehler.get(id) ?? 0;
    return {
      id,
      name: ARTEN[id].name,
      entdeckt: anzahl > 0,
      anzahl,
      farbschlaege: farbschlagJeArt.get(id) ?? 0,
    };
  });

  const hybride: CodexHybrid[] = [...hybridMap.entries()]
    .map(([schluessel, v]) => ({ schluessel, ...v }))
    .sort((a, b) => a.name.localeCompare(b.name, 'de') || a.mischung.localeCompare(b.mischung, 'de'));

  const farbschlaege: CodexFarbschlag[] = stand.zucht.farbschlaege.map((f) => ({
    id: f.id,
    art: f.art,
    artName: ARTEN[f.art].name,
    name: f.name,
    auspraegung: f.auspraegung,
  }));

  // 2. Bekannte Allele sammeln (direkt bekannt, Zuchtnotizbuch, Besonderheiten)
  const bekannteAllele = new Map<LocusId, Set<AllelId>>();
  const merke = (locus: LocusId, allel: AllelId): void => {
    let menge = bekannteAllele.get(locus);
    if (!menge) {
      menge = new Set<AllelId>();
      bekannteAllele.set(locus, menge);
    }
    menge.add(allel);
  };

  for (const d of gestuetstiere) {
    const direkt = direktBekannt(stand, d);
    const nb = notizbuch[d.id] ?? {};
    for (const [locus, befund] of Object.entries(direkt)) {
      for (const a of befund.allele) merke(locus, a);
    }
    for (const [locus, befund] of Object.entries(nb)) {
      for (const a of befund.allele) merke(locus, a);
    }
    if (d.besonderheit) merke(d.besonderheit.locus, d.besonderheit.allel);
  }
  for (const ei of Object.values(stand.eier)) {
    if (ei.besonderheit) merke(ei.besonderheit.locus, ei.besonderheit.allel);
  }

  // 3. Gengruppen aufbauen
  let alleleEntdeckt = 0;
  let alleleGesamt = 0;
  const gengruppen: CodexGenGruppe[] = [];

  for (const { gruppe, name } of GRUPPEN_REIHENFOLGE) {
    const lociDefs = CODEX_LOCI
      .map((id) => GEN_KATALOG.nachId[id])
      .filter((l): l is NonNullable<typeof l> => l !== undefined && l.gruppe === gruppe);
    if (lociDefs.length === 0) continue;

    let grpEntdeckt = 0;
    let grpGesamt = 0;
    const loci: CodexLocus[] = lociDefs.map((l) => {
      const bekannt = bekannteAllele.get(l.id);
      const allele: CodexAllel[] = l.allele.map((a) => {
        const entdeckt = Boolean(bekannt?.has(a.id));
        grpGesamt += 1;
        alleleGesamt += 1;
        if (entdeckt) {
          grpEntdeckt += 1;
          alleleEntdeckt += 1;
        }
        return {
          id: a.id,
          name: a.name,
          entdeckt,
          entstehung: a.entstehung,
          defekt: Boolean(a.defekt),
          beschreibung: a.beschreibung,
        };
      });
      return {
        id: l.id,
        name: l.name,
        entdeckt: allele.some((a) => a.entdeckt),
        allele,
      };
    });

    gengruppen.push({ gruppe, name, entdeckt: grpEntdeckt, gesamt: grpGesamt, loci });
  }

  // 4. Mutationen, Atavismen & Hybrid-Elemente
  const besonderheiten: CodexBesonderheit[] = [];
  for (const l of GEN_KATALOG.loci) {
    const bekannt = bekannteAllele.get(l.id);
    for (const a of l.allele) {
      if (!a.entstehung) continue;
      besonderheiten.push({
        locus: l.id,
        locusName: l.name,
        allel: a.id,
        name: a.name,
        entstehung: a.entstehung,
        beschreibung: a.beschreibung,
        entdeckt: Boolean(bekannt?.has(a.id)),
      });
    }
  }

  const zaehler: CodexZaehler = {
    artenEntdeckt: arten.filter((a) => a.entdeckt).length,
    artenGesamt: arten.length,
    hybrideEntdeckt: hybride.length,
    farbschlaegeEntdeckt: farbschlaege.length,
    alleleEntdeckt,
    alleleGesamt,
    besonderheitenEntdeckt: besonderheiten.filter((b) => b.entdeckt).length,
    besonderheitenGesamt: besonderheiten.length,
  };

  return { arten, hybride, farbschlaege, gengruppen, besonderheiten, zaehler };
}
