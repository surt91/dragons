/**
 * Gründung des Gestüts (design/systeme/spielstart.md, ADR 0031): Gründungsurkunde, Gründerwerkstatt mit Punktesystem und
 * Gründungsmarkt. Alles hier ist rein und hängt nur an Art, Voreinstellung und Weltsamen; `neuesSpiel` baut daraus den
 * Stand.
 *
 * Werkstatt: Ein Gründer ist ein Entwurf – Art, Geschlecht, Muster und die Gene, an denen er vom Wildtyp der Art abweicht
 * (Wildtyp: an jedem Gen das häufigste Allel, `erzeugeReferenztier`; er kostet 0 Punkte). Was ein Allel kostet, folgt aus
 * dem Gen-Katalog und den Häufigkeiten der Art (`WERKSTATT_KOSTEN`). Ideal-Allele sind wählbar, wenn die Punkte reichen
 * (Auftraggeber, 2026-11-17); die Regel „ein Gründerpaar trägt nie alle Ideal-Allele“ (ADR 0011) gilt für erzeugte
 * Gründer, nicht für die Werkstatt.
 */
import { ARTEN, type Frequenzen } from '../daten/arten.ts';
import type { Aussehen } from '../aussehen.ts';
import { artFrequenzen, erzeugeReferenztier } from '../genetik/gruender.ts';
import { erbweise, type Erbweise } from '../genetik/erbgang.ts';
import { genotyp, setzeGenotyp } from '../genetik/genom.ts';
import { GEN_KATALOG } from '../genetik/katalog.ts';
import { ausdruecken } from '../genetik/phaenotyp.ts';
import type { AllelDef, AllelId, Gengruppe, Genom, Geschlecht, Individuum, LocusDef, LocusId, Wirkung } from '../genetik/typen.ts';
import type { Zufall } from '../zufall.ts';
import { SPIEL_ART, SPIEL_ARTEN, type SpielArt } from './daten/arten.ts';
import {
  GRUENDUNG_GRUENDE as GRUND, GRUENDUNG_JE_GRAD, GRUENDUNGSMARKT, MARKT_HERKUNFT, type MarktQuelle, URKUNDE, WERKSTATT_KOSTEN, WERKSTATT_ZUFALL,
} from './daten/gruendung.ts';
import { IDEALSTANDARD } from './daten/standard.ts';
import { GRUENDER_START } from './daten/zucht.ts';
import { erzeugeWildDrache, idealAllele } from './erzeugung.ts';
import { bereinigeRufname, festerZufall, pruefeRufname, zufallsname } from './grundlagen.ts';
import { moeglicheZertifikate } from './markt.ts';
import type { Gruendungsweg, Schwierigkeit, Spielstand, Wappen, Zertifikat } from './typen.ts';

// ---------------------------------------------------------------- Entwurf

/** Ein Gründer der Werkstatt (bzw. ein Tier des Gründungsmarkts) als Entwurf. */
export interface GruenderEntwurf {
  readonly art: SpielArt;
  readonly geschlecht: Geschlecht;
  /** Gene, an denen der Entwurf vom Wildtyp abweicht (Z-gebundene Gene eines Weibchens: ein Allel). */
  readonly genotypen: Readonly<Record<LocusId, readonly AllelId[]>>;
  /** Lage des Musters (wie `Drache.musterSeed`); die Vorschau zeigt so dasselbe Muster wie später der Stall. */
  readonly musterSeed: number;
  /** Optionaler Rufname aus der Gründerwerkstatt (F2); fehlt er, zieht `neuesSpiel` einen Zufallsnamen. */
  readonly name?: string;
}

/** Das Gründerpaar der Werkstatt: Weibchen und Männchen derselben Art. */
export type GruenderPaar = readonly [weibchen: GruenderEntwurf, maennchen: GruenderEntwurf];

const REFERENZ = new Map<string, Individuum>();

function referenz(art: SpielArt, geschlecht: Geschlecht): Individuum {
  const schluessel = `${art}:${geschlecht}`;
  let r = REFERENZ.get(schluessel);
  if (!r) REFERENZ.set(schluessel, (r = erzeugeReferenztier(art, { geschlecht, id: 'gruendung' })));
  return r;
}

/** Genotyp des Wildtyps einer Art an einem Gen (Weibchen an Z-Genen: ein Allel). */
export function wildtypGenotyp(art: SpielArt, geschlecht: Geschlecht, locus: LocusId): readonly AllelId[] {
  return genotyp(referenz(art, geschlecht).genom, locus);
}

/**
 * Das Wildtyp-Allel einer Art an einem Gen: das des typischen Vertreters (`erzeugeReferenztier`; bei gekoppelten Genen
 * aus dem häufigsten Haplotyp). Die eine Definition für Kosten, Abzeichen und Marktpreis.
 */
export function wildAllel(art: SpielArt, locus: LocusId): AllelId {
  return wildtypGenotyp(art, 'maennlich', locus)[0]!;
}

/** Der Wildtyp einer Art als Entwurf (0 Punkte). */
export function wildtypEntwurf(art: SpielArt, geschlecht: Geschlecht, musterSeed: number, name?: string): GruenderEntwurf {
  return name === undefined ? { art, geschlecht, genotypen: {}, musterSeed } : { art, geschlecht, genotypen: {}, musterSeed, name };
}

/** Zwei verschiedene Namensvorschläge aus dem Namenskatalog für das Gründerpaar (F2). */
export function gruenderNamenVorschlag(seed: number): readonly [string, string] {
  const z = festerZufall(seed, 'gruender-namen');
  const erster = zufallsname(z);
  let zweiter = zufallsname(z);
  for (let i = 0; i < 16 && zweiter.toLocaleLowerCase('de') === erster.toLocaleLowerCase('de'); i++) zweiter = zufallsname(z);
  return [erster, zweiter];
}

/** Genotyp eines Entwurfs an einem Gen. */
export function entwurfGenotyp(e: GruenderEntwurf, locus: LocusId): readonly AllelId[] {
  return e.genotypen[locus] ?? wildtypGenotyp(e.art, e.geschlecht, locus);
}

/** Setzt ein Gen des Entwurfs; gleicht es dem Wildtyp, fällt die Abweichung weg. */
export function setzeEntwurfGen(e: GruenderEntwurf, locus: LocusId, allele: readonly AllelId[]): GruenderEntwurf {
  const wild = wildtypGenotyp(e.art, e.geschlecht, locus);
  const { [locus]: _alt, ...rest } = e.genotypen;
  const gleich = allele.length === wild.length && allele.every((a, i) => a === wild[i]);
  return { ...e, genotypen: gleich ? rest : { ...rest, [locus]: [...allele] } };
}

/** Das Genom eines Entwurfs; `herkunft` wird als Herkunft aller Allele eingetragen (die ID des Tieres). */
export function entwurfIndividuum(e: GruenderEntwurf, herkunft: string): Individuum {
  let genom: Genom = erzeugeReferenztier(e.art, { geschlecht: e.geschlecht, id: herkunft }).genom;
  for (const [locus, allele] of Object.entries(e.genotypen)) genom = setzeGenotyp(genom, locus, allele, herkunft);
  return { genom, geschlecht: e.geschlecht, umgekehrt: false, musterSeed: e.musterSeed };
}

/** Aussehen eines Entwurfs als ausgewachsenes Tier (Vorschau). */
export function entwurfAussehen(e: GruenderEntwurf): Aussehen {
  const i = entwurfIndividuum(e, 'vorschau');
  return ausdruecken(i.genom, { musterSeed: i.musterSeed }).aussehen;
}

/** Entwurf aus einem fertigen Genom (Gründungsmarkt): nur die Abweichungen vom Wildtyp. */
function entwurfAusGenom(art: SpielArt, geschlecht: Geschlecht, genom: Genom, musterSeed: number): GruenderEntwurf {
  let e = wildtypEntwurf(art, geschlecht, musterSeed);
  for (const locus of GEN_KATALOG.loci) e = setzeEntwurfGen(e, locus.id, genotyp(genom, locus.id));
  return e;
}

// ---------------------------------------------------------------- Kosten

/**
 * Wie ein Allel kostet:
 * - `merkmal`: Aussehen und Körperbau, nach Seltenheit (und Zuschlag für Ideal-Allele),
 * - `stufe`: Anlagen mit Stufen (Leistung, Wesen, Zucht), quadratisch über dem Wildtyp, darunter Rückgabe,
 * - `erbkrankheit`, `last`: Nachteile, sie geben Punkte zurück.
 */
export type Kostenart = 'merkmal' | 'stufe' | 'erbkrankheit' | 'last';

function kostenart(locus: LocusDef, allel: AllelDef): Kostenart {
  if (locus.last && allel.id === locus.last.allel) return 'last';
  if (allel.defekt) return 'erbkrankheit';
  if (locus.art === 'additiv' && allel.wert !== undefined) return 'stufe';
  return 'merkmal';
}

/** Allelhäufigkeiten der Art in der Wildbahn; bei gekoppelten Genen aus den Haplotypen der Art. */
export function wildFrequenzen(art: SpielArt, locus: LocusDef): Frequenzen {
  const block = ARTEN[art].haplotypen?.find((b) => b.loci.includes(locus.id));
  if (!block) return artFrequenzen(art, locus);
  const f: Record<AllelId, number> = {};
  for (const h of block.haplotypen) {
    const a = h.allele[locus.id];
    if (a) f[a] = (f[a] ?? 0) + h.anteil;
  }
  return f;
}

const KOSTEN = new Map<string, number>();

/**
 * Punkte für eine Kopie eines Allels bei einer Art (negativ: Rückgabe). Das häufigste Allel der Art kostet nichts.
 * Allele, die die Art nicht trägt, kosten `Infinity` (sie sind nicht wählbar, `istWaehlbar`).
 */
export function allelKosten(art: SpielArt, locusId: LocusId, allelId: AllelId): number {
  const schluessel = `${art}:${locusId}:${allelId}`;
  const gemerkt = KOSTEN.get(schluessel);
  if (gemerkt !== undefined) return gemerkt;
  const locus = GEN_KATALOG.nachId[locusId]!;
  const allel = GEN_KATALOG.allele[locusId]![allelId]!;
  const f = wildFrequenzen(art, locus);
  const anteil = f[allelId] ?? 0;
  const wild = wildAllel(art, locusId);
  const k = WERKSTATT_KOSTEN;
  let kosten: number;
  if (anteil <= 0) kosten = Infinity;
  else {
    const art_ = kostenart(locus, allel);
    switch (art_) {
      case 'last': kosten = -k.last; break;
      case 'erbkrankheit': kosten = -k.erbkrankheit; break;
      case 'stufe': {
        const d = (allel.wert ?? 0) - (GEN_KATALOG.allele[locusId]![wild]!.wert ?? 0);
        kosten = d > 0 ? k.leistungJeStufe * d * d : -k.rueckgabeJeStufe * -d;
        break;
      }
      case 'merkmal': {
        const ideal = IDEALSTANDARD[art].ideal[locusId] === allelId;
        kosten = Math.max(0, Math.round(k.seltenheit * Math.log2((f[wild] ?? anteil) / anteil))) + (ideal ? k.ideal : 0);
        break;
      }
      default: kosten = art_ satisfies never;
    }
  }
  KOSTEN.set(schluessel, kosten);
  return kosten;
}

/** Ist ein Allel in der Werkstatt wählbar? Die Art muss es tragen; Ur-Allele nur, wo die Voreinstellung Seltenes erlaubt. */
export function istWaehlbar(art: SpielArt, locusId: LocusId, allelId: AllelId, grad: Schwierigkeit): boolean {
  const allel = GEN_KATALOG.allele[locusId]?.[allelId];
  if (!allel || !Number.isFinite(allelKosten(art, locusId, allelId))) return false;
  return allel.entstehung === undefined || GRUENDUNG_JE_GRAD[grad].seltenes;
}

/** Kosten eines Entwurfs: Summe der Aufschläge und der Rückgaben (als positive Zahl, noch ohne Deckel). */
export function entwurfKosten(e: GruenderEntwurf): { readonly kosten: number; readonly rueckgabe: number } {
  let kosten = 0;
  let rueckgabe = 0;
  for (const locus of Object.keys(e.genotypen)) {
    for (const a of e.genotypen[locus]!) {
      const k = allelKosten(e.art, locus, a);
      if (k >= 0) kosten += k;
      else rueckgabe -= k;
    }
  }
  return { kosten, rueckgabe };
}

export interface Punktestand {
  /** Aufschläge aller Tiere. */
  readonly kosten: number;
  /** Rückgabe für Nachteile, gedeckelt (`rueckgabeHoechstens`). */
  readonly rueckgabe: number;
  /** Rückgabe vor dem Deckel. */
  readonly rueckgabeRoh: number;
  /** Was die Tiere zusammen kosten: Aufschläge minus Rückgabe. */
  readonly summe: number;
}

/** Punktestand mehrerer Tiere (Werkstatt-Paar): Die Rückgabe ist für alle zusammen gedeckelt. */
export function punktestand(tiere: readonly GruenderEntwurf[]): Punktestand {
  let kosten = 0;
  let rueckgabeRoh = 0;
  for (const t of tiere) {
    const k = entwurfKosten(t);
    kosten += k.kosten;
    rueckgabeRoh += k.rueckgabe;
  }
  const rueckgabe = Math.min(WERKSTATT_KOSTEN.rueckgabeHoechstens, rueckgabeRoh);
  return { kosten, rueckgabe, rueckgabeRoh, summe: kosten - rueckgabe };
}

/** Gründungspunkte einer Voreinstellung; `null` = ohne Grenze (Sandbox). */
export function gruendungsPunkte(grad: Schwierigkeit): number | null {
  return GRUENDUNG_JE_GRAD[grad].punkte;
}

/** Arten, die bei der Gründung wählbar sind: die verbreiteten, mit „Seltenes“ alle spielbaren. */
export function gruendungsArten(grad: Schwierigkeit): readonly SpielArt[] {
  return SPIEL_ARTEN.filter((a) => GRUENDUNG_JE_GRAD[grad].seltenes || SPIEL_ART[a].verbreitung.art === 'verbreitet');
}

// ---------------------------------------------------------------- Gene der Werkstatt

export interface WerkstattAllel {
  readonly id: AllelId;
  readonly name: string;
  /** Punkte je Kopie (negativ: Rückgabe). */
  readonly kosten: number;
  readonly kostenart: Kostenart;
  /** Ideal-Allel des Standards der Art. */
  readonly ideal: boolean;
  /** Das häufigste Allel der Art (Wildtyp). */
  readonly wild: boolean;
  /** Wirkung auf Werte, wenn das Allel sich zeigt (Mendel- und Parameter-Gene; additive wirken je Stufe, `erbweise`). */
  readonly wirkung: Wirkung | null;
  /** Was das Allel sonst ausmacht, aus dem Gen-Katalog (etwa „reinerbig vier Flügel“). */
  readonly beschreibung: string | null;
}

export interface WerkstattGen {
  readonly locus: LocusId;
  readonly name: string;
  readonly gruppe: Gengruppe;
  /**
   * Last-Gen: Wirkung, wenn das Last-Allel reinerbig vorliegt, sonst `null`. In der Werkstatt sind Last-Gene wie alle
   * anderen sichtbar und wählbar; ein Gerät braucht es erst im Spiel, um sie an fremden Tieren zu lesen.
   */
  readonly last: Wirkung | null;
  /** Z-gebunden: Weibchen tragen es einmal. */
  readonly zGebunden: boolean;
  /** Wie das Gen vererbt wird, über die wählbaren Allele. */
  readonly erbweise: Erbweise;
  /** Epistasie: Das Gen zeigt sich nicht, solange `gen` reinerbig `allel` trägt (Namen). */
  readonly verdecktDurch: { readonly gen: string; readonly allel: string } | null;
  readonly allele: readonly WerkstattAllel[];
}

/** Rang der Gen-Gruppen in der Werkstatt (design/systeme/spielstart.md: Farbe, Muster, Form, Leistung, Wesen, Zucht). */
const WERKSTATT_RANG = {
  farbe: 0, muster: 1, bauplan: 2, kopf: 3, element: 4, leistung: 5, wesen: 6, zucht: 7, gesundheit: 8,
} as const satisfies Record<Gengruppe, number>;

/** Gruppen der Werkstatt in ihrer Reihenfolge (aus dem Rang, also vollständig). */
export const WERKSTATT_GRUPPEN: readonly Gengruppe[] = (Object.keys(WERKSTATT_RANG) as Gengruppe[]).sort((a, b) => WERKSTATT_RANG[a] - WERKSTATT_RANG[b]);

/** Die Gene, an denen die Werkstatt bei einer Art und Voreinstellung etwas zu wählen hat (mindestens zwei Allele). */
export function werkstattGene(art: SpielArt, grad: Schwierigkeit): readonly WerkstattGen[] {
  const gene: WerkstattGen[] = [];
  for (const locus of GEN_KATALOG.loci) {
    const allele = locus.allele.filter((a) => istWaehlbar(art, locus.id, a.id, grad));
    if (allele.length < 2) continue;
    const wild = wildAllel(art, locus.id);
    const epi = locus.epistasie;
    gene.push({
      locus: locus.id, name: locus.name, gruppe: locus.gruppe, last: locus.last?.wirkung ?? null, zGebunden: locus.chromosom === 'Z',
      erbweise: erbweise(locus, allele.map((a) => a.id)),
      verdecktDurch: epi ? { gen: GEN_KATALOG.nachId[epi.locus]!.name, allel: GEN_KATALOG.allele[epi.locus]![epi.allel]!.name } : null,
      allele: allele.map((a) => {
        const kosten = allelKosten(art, locus.id, a.id);
        return {
          id: a.id, name: a.name, kosten, kostenart: kostenart(locus, a), ideal: IDEALSTANDARD[art].ideal[locus.id] === a.id, wild: a.id === wild,
          wirkung: a.wirkung ?? null, beschreibung: a.beschreibung ?? null,
        };
      }),
    });
  }
  return gene.sort((a, b) => WERKSTATT_RANG[a.gruppe] - WERKSTATT_RANG[b.gruppe]);
}

/** Prüft ein Gründerpaar der Werkstatt gegen die Voreinstellung. */
export function pruefeGruenderpaar(paar: GruenderPaar, grad: Schwierigkeit): string | null {
  const [w, m] = paar;
  if (w.geschlecht !== 'weiblich' || m.geschlecht !== 'maennlich' || w.art !== m.art) return GRUND.geschlecht;
  if (!gruendungsArten(grad).includes(w.art)) return GRUND.artGesperrt;
  const namen: string[] = [];
  for (const e of paar) {
    if (e.name !== undefined) {
      const fehler = pruefeRufname(e.name);
      if (fehler) return fehler;
      const sauber = bereinigeRufname(e.name);
      if (namen.includes(sauber.toLocaleLowerCase('de'))) return `Es gibt schon einen Drachen namens ${sauber}.`;
      namen.push(sauber.toLocaleLowerCase('de'));
    }
    for (const [locus, allele] of Object.entries(e.genotypen)) {
      const locusDef = GEN_KATALOG.nachId[locus];
      const anzahl = locusDef?.chromosom === 'Z' && e.geschlecht === 'weiblich' ? 1 : 2;
      if (!locusDef || allele.length !== anzahl || !allele.every((a) => istWaehlbar(e.art, locus, a, grad))) return GRUND.allelGesperrt;
    }
  }
  const punkte = gruendungsPunkte(grad);
  if (punkte !== null && punktestand(paar).summe > punkte) return GRUND.zuTeuer;
  return null;
}

function zufallsGenotyp(gen: WerkstattGen, anzahl: number, z: Zufall): AllelId[] {
  return Array.from({ length: anzahl }, () => z.auswahl(gen.allele).id);
}

/**
 * „Überrasch mich“: ein zufälliges, gültiges Paar innerhalb der Punkte. Vom Wildtyp aus wird wiederholt ein Gen
 * eines der beiden Tiere zufällig neu gewürfelt; die Änderung bleibt, solange die Punkte reichen und die Nachteile nicht
 * über die gedeckelte Rückgabe hinausgehen. In der Sandbox gilt
 * als Rahmen das Budget von `WERKSTATT_ZUFALL.sandboxWie`.
 */
export function zufallsPaar(art: SpielArt, grad: Schwierigkeit, z: Zufall): GruenderPaar {
  const budget = gruendungsPunkte(grad) ?? gruendungsPunkte(WERKSTATT_ZUFALL.sandboxWie) ?? 0;
  const gene = werkstattGene(art, grad);
  let paar: [GruenderEntwurf, GruenderEntwurf] = [
    wildtypEntwurf(art, 'weiblich', z.ganzzahl(0, 2 ** 31 - 1)), wildtypEntwurf(art, 'maennlich', z.ganzzahl(0, 2 ** 31 - 1)),
  ];
  for (let i = 0; i < WERKSTATT_ZUFALL.versuche; i++) {
    const seite = z.ganzzahl(0, 1);
    const gen = z.auswahl(gene);
    const e = paar[seite]!;
    const anzahl = gen.zGebunden && e.geschlecht === 'weiblich' ? 1 : 2;
    const neu: [GruenderEntwurf, GruenderEntwurf] = [...paar];
    neu[seite] = setzeEntwurfGen(e, gen.locus, zufallsGenotyp(gen, anzahl, z));
    const p = punktestand(neu);
    // Nachteile nur, solange sie noch Punkte zurückgeben: Darüber hinaus machten sie das Paar schwächer, ohne etwas zu kaufen
    if (p.summe <= budget && p.rueckgabeRoh <= WERKSTATT_KOSTEN.rueckgabeHoechstens) paar = neu;
  }
  return paar;
}

// ---------------------------------------------------------------- Gründungsmarkt

export interface GruendungsAngebot {
  readonly id: string;
  /** Rufname des Tieres. */
  readonly name: string;
  readonly entwurf: GruenderEntwurf;
  readonly alterWochen: number;
  readonly quelle: MarktQuelle;
  /** Kurze Herkunftsgeschichte. */
  readonly herkunft: string;
  readonly zertifikate: readonly Zertifikat[];
  /**
   * Preis in Gründungspunkten (`marktPreis`): was seine Anlagen wert sind, nicht was sie in der Werkstatt kosteten.
   */
  readonly preis: number;
}

/**
 * Der Gründungsmarkt zu einem Weltsamen: `GRUENDUNGSMARKT.angebote` junge Erwachsene aus den Arten der Voreinstellung,
 * abwechselnd Weibchen und Männchen; die letzten beiden sind ein Wildfang-Paar derselben Art, das nichts kostet. Zuchttiere tragen einige Ideal-Allele und ein bis zwei Zertifikate, Wildfänge keine.
 * Kein Angebot kostet mehr als die Gründungspunkte der Voreinstellung (Auftraggeber 2026-12-05): Ein zu teures wird als
 * Wildfang neu gezogen.
 *
 * `wuerfe` zählt je Platz, wie oft er neu gewürfelt wurde (`neuGewuerfelt`); jeder Platz hat seinen eigenen Zufallsstrom
 * aus Samen, Platz und Wurf, sodass das Neuwürfeln eines Platzes die anderen nicht verändert. Die Art des freien Paars
 * hängt nur am Samen. Gleicher Samen, gleiche Voreinstellung und gleiche Würfe ergeben denselben Markt.
 */
export function gruendungsmarkt(seed: number, grad: Schwierigkeit, wuerfe: readonly number[] = []): readonly GruendungsAngebot[] {
  const arten = gruendungsArten(grad);
  const punkte = gruendungsPunkte(grad);
  const n = GRUENDUNGSMARKT.angebote;
  // Die letzten beiden Angebote sind ein Wildfang-Paar derselben Art, das nichts kostet: Jede Voreinstellung hat eine Wahl.
  const paarArt = festerZufall(seed >>> 0, 'gruendungsmarkt-paar').auswahl(arten);
  const angebote: GruendungsAngebot[] = [];
  for (let i = 0; i < n; i++) {
    const z = festerZufall(seed >>> 0, `gruendungsmarkt-${i}-${wuerfe[i] ?? 0}`);
    const freiesPaar = i >= n - 2;
    const grenze = freiesPaar ? 0 : punkte;
    const art = freiesPaar ? paarArt : z.auswahl(arten);
    const geschlecht: Geschlecht = i % 2 === 0 ? 'weiblich' : 'maennlich';
    const zucht = !freiesPaar && z.chance(GRUENDUNGSMARKT.zuchtAnteil);
    let a = marktAngebot(`G${i + 1}`, art, geschlecht, zucht, z);
    for (let versuch = 0; grenze !== null && a.preis > grenze && versuch < GRUENDUNGSMARKT.versuche; versuch++) {
      a = marktAngebot(`G${i + 1}`, art, geschlecht, false, z);
    }
    angebote.push(a);
  }
  return angebote;
}

/**
 * Knopf „Neu würfeln“ des Gründungsmarkts: Alle Plätze, die nicht gewählt sind, bekommen einen neuen Wurf; die gewählten
 * bleiben, wie sie sind. Liefert die neuen `wuerfe` für `gruendungsmarkt`.
 */
export function neuGewuerfelt(wuerfe: readonly number[], gewaehlt: readonly string[]): readonly number[] {
  return Array.from({ length: GRUENDUNGSMARKT.angebote }, (_, i) => (wuerfe[i] ?? 0) + (gewaehlt.includes(`G${i + 1}`) ? 0 : 1));
}

function marktAngebot(id: string, art: SpielArt, geschlecht: Geschlecht, zucht: boolean, z: Zufall): GruendungsAngebot {
  const genotypen = zucht ? idealAllele(art, z, z.ganzzahl(...GRUENDUNGSMARKT.idealAllele), GRUENDUNGSMARKT.reinerbigChance).genotypen : undefined;
  const name = zufallsname(z);
  const alterWochen = z.ganzzahl(...GRUENDER_START.alterWochen);
  const d = erzeugeWildDrache(art, z, {
    id, name, woche: 0, alter: alterWochen, herkunft: 'start', geschlecht, bindung: 0, trainiert: 0, ...(genotypen ? { genotypen } : {}),
  });
  let zertifikate: Zertifikat[] = [];
  if (zucht) {
    const moeglich = moeglicheZertifikate(d);
    const k = Math.min(moeglich.length, z.ganzzahl(1, 2));
    for (let j = 0; j < k; j++) zertifikate = [...zertifikate, z.auswahl(moeglich.filter((x) => !zertifikate.includes(x)))];
  }
  const entwurf = entwurfAusGenom(art, geschlecht, d.genom, d.musterSeed);
  return {
    id, name, entwurf, alterWochen, quelle: zucht ? 'zucht' : 'wildfang', herkunft: z.auswahl(MARKT_HERKUNFT[zucht ? 'zucht' : 'wildfang']),
    zertifikate, preis: marktPreis(entwurf),
  };
}

/**
 * Preis eines Tiers auf dem Gründungsmarkt. Ein Wildtier trägt viele seltene, aber wertneutrale Allele, und seine
 * Leistungsanlagen streuen nach oben wie nach unten; der Werkstattpreis (quadratisch, Rückgabe gedeckelt) würde es weit
 * über seinen Wert setzen. Gezählt wird deshalb nur, was es wert ist: Ideal-Allele wie in der Werkstatt, Leistungsstufen
 * linear in beide Richtungen, Nachteile als Rückgabe. Bezahlt wird nur, was über dem Wert eines gewöhnlichen Wildtiers
 * liegt (`GRUENDUNGSMARKT.freibetrag`), und davon der Anteil `preisFaktor`: Man sieht nur das Aussehen und die
 * Zertifikate. So ist ein gewöhnlicher Wildfang in jeder Voreinstellung zu haben.
 */
export function marktPreis(e: GruenderEntwurf): number {
  const k = WERKSTATT_KOSTEN;
  let wert = 0;
  for (const [locus, allele] of Object.entries(e.genotypen)) {
    const locusDef = GEN_KATALOG.nachId[locus]!;
    for (const a of allele) {
      const def = GEN_KATALOG.allele[locus]![a]!;
      const art_ = kostenart(locusDef, def);
      switch (art_) {
        case 'merkmal': wert += IDEALSTANDARD[e.art].ideal[locus] === a ? allelKosten(e.art, locus, a) : 0; break;
        case 'stufe': {
          const wild = wildAllel(e.art, locus);
          wert += k.leistungJeStufe * ((def.wert ?? 0) - (GEN_KATALOG.allele[locus]![wild]!.wert ?? 0));
          break;
        }
        case 'erbkrankheit': case 'last': wert += allelKosten(e.art, locus, a); break;
        default: art_ satisfies never;
      }
    }
  }
  return Math.max(0, Math.round((wert - GRUENDUNGSMARKT.freibetrag) * GRUENDUNGSMARKT.preisFaktor));
}

/** Prüft eine Wahl auf dem Gründungsmarkt: zwei oder drei Tiere, Weibchen und Männchen, im Rahmen der Punkte. */
export function pruefeMarktwahl(angebote: readonly GruendungsAngebot[], ids: readonly string[], grad: Schwierigkeit): string | null {
  const [min, max] = GRUENDUNGSMARKT.auswahl;
  if (ids.length < min || ids.length > max || new Set(ids).size !== ids.length) return GRUND.auswahlZahl;
  const gewaehlt = ids.map((id) => angebote.find((a) => a.id === id));
  if (gewaehlt.some((a) => a === undefined)) return GRUND.angebotFehlt;
  const tiere = gewaehlt as GruendungsAngebot[];
  if (!tiere.some((a) => a.entwurf.geschlecht === 'weiblich') || !tiere.some((a) => a.entwurf.geschlecht === 'maennlich')) return GRUND.geschlecht;
  const punkte = gruendungsPunkte(grad);
  if (punkte !== null && marktSumme(tiere) > punkte) return GRUND.zuTeuer;
  return null;
}

/** Was eine Wahl auf dem Gründungsmarkt kostet. */
export function marktSumme(tiere: readonly GruendungsAngebot[]): number {
  return tiere.reduce((s, a) => s + a.preis, 0);
}

// ---------------------------------------------------------------- Urkunde

/** Was der Spieler auf der Gründungsurkunde einträgt. */
export interface GruendungsUrkunde {
  /** Name des Gestüts, zugleich Zwingername („… vom Aschenhorst“). */
  readonly name: string;
  /** Name des Züchters; leer = keiner. */
  readonly zuechter: string;
  /** Kürzel der Kennzeichen (zwei Großbuchstaben, „AS-12“). */
  readonly kuerzel: string;
  readonly wappen: Wappen;
}

/** Die Urkunde eines Spiels mit Voreinstellung und Startweg. */
export function urkundeVon(stand: Spielstand): GruendungsUrkunde & { readonly grad: Schwierigkeit; readonly weg: Gruendungsweg } {
  const g = stand.gestuet;
  return {
    name: g.name, zuechter: g.zuechter ?? '', kuerzel: g.kuerzel, wappen: g.wappen,
    grad: stand.schwierigkeit, weg: stand.gruendung.weg,
  };
}

export function pruefeUrkunde(u: GruendungsUrkunde): string | null {
  const name = u.name.trim();
  if (name.length === 0) return GRUND.nameFehlt;
  if (name.length > URKUNDE.nameHoechstens) return GRUND.nameLang;
  if (u.zuechter.trim().length > URKUNDE.zuechterHoechstens) return GRUND.zuechterLang;
  if (!/^[A-Z]{2}$/.test(u.kuerzel)) return GRUND.kuerzel;
  if (u.wappen.feld === u.wappen.figur) return GRUND.wappenGleich;
  return null;
}
