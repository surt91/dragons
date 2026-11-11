/**
 * Abstrakter Zuchtprogramm-Simulator.
 *
 * Genetik kommt aus dem Kern (Meiose/Vererbung, Potenzial, Inzuchtkoeffizient nach Wright).
 * Kalender, Ställe, Partnerhalter, Wiese und die Entscheidungen des Spielers sind hier bewusst
 * einfache, parametrierbare Regeln – unabhängig von `packages/kern/src/spiel`, damit sich
 * Varianten umstellen lassen. Zahlen, die aus dem Spielkern übernommen sind, tragen die Fundstelle.
 */
import {
  type Artanteile, type ArtId, type AttributId, type Individuum, type Potenzial, type Zufall,
  ARTEN, GEN_KATALOG, artanteileNachwuchs, berechneAnlagen, erzeugeGruender, erzeugeNachkomme,
  erzeugeVerwandtschaftsrechner, erzeugeZufall, genotyp, kreuzbarkeit, reineArt, setzeGenotyp, werteLociAus,
} from '../../../../packages/kern/src/index.ts';

// ---------------------------------------------------------------- Regeln (Varianten-Parameter)

export interface Regeln {
  readonly name: string;
  readonly wochenJeJahr: number;
  readonly jahre: number;
  /** Brutdauer bei 30 °C (spiel/daten/aufzucht.ts BRUT.brutdauer: unter 32 °C zwei Wochen). */
  readonly brutWochen: number;
  /** Zuchtreife (ADR 0007: ab einem Jahr = 24 Wochen). */
  readonly zuchtreifWochen: number;
  /** Legepause (spiel/daten/aufzucht.ts BRUT.legepause). */
  readonly legepause: number;
  /** Faktor auf die Eierzahl je Gelege (V2: 2). */
  readonly gelegeFaktor: number;
  /** Frühlingsbonus auf die Gelegechance (BRUT.fruehlingsBonus) in den ersten 6 Wochen des Jahres. */
  readonly fruehlingsBonus: number;
  readonly fruehlingWochen: number;
  /** Boxen im Stall ab Spieljahr (1-basiert). */
  readonly boxen: readonly (readonly [abJahr: number, anzahl: number])[];
  readonly gruenderAlterWochen: number;
  /** Start wie im Kern (spiel/neues-spiel.ts): das erste Ei der Gründer liegt im Nest und schlüpft sicher. */
  readonly startEi: boolean;
  /** Alter (Jahre, gleichverteilt), ab dem ein Drache seine Box räumt und in den Ruhestand geht. */
  readonly ruhestandJahre: readonly [number, number];
  readonly lebensendeJahre: readonly [number, number];
  /** Wie viele geschlüpfte Drachen der Spieler je Jahr höchstens abgibt, um Platz zu schaffen (Gründer nie). */
  readonly abgabenJeJahr: number;
  /** Deckdienste mit einem fremden Wildtyp-Hengst je Jahr. */
  readonly deckdiensteJeJahr: number;
  /** V0b: Albino ist schon an der Eierschale erkennbar. */
  readonly albinoAmEi: boolean;
  /** V1: Überzählige Eier schlüpfen bei Partnerhaltern und bleiben im Zuchtbuch. */
  readonly partner: null | { readonly plaetze: number; readonly zuchtrechtJeJahr: number };
  /** V2: Genotyp im Ei sichtbar … */
  readonly eiGenotypSichtbar: boolean;
  /** … und je Gelege wird nur das beste Ei ausgebrütet, der Rest verworfen. */
  readonly nurBestesEi: boolean;
  /** Empfindlichkeit: Genotyp der Ziel-Merkmale ist ab dem Schlupf bekannt (Gentest), Eier bleiben verdeckt. */
  readonly genotypBekannt: boolean;
  /**
   * V5: Schlupfbriefe – jedes Ei, das nicht zu Hause ausgebrütet wird, schlüpft bei einem fremden Halter.
   * Mendel-Phänotyp bekannt, Potenzial nicht (Schätzung: Elternmittel). Registriert, nicht verpaarbar.
   */
  readonly schlupfbriefe: boolean;
  /** V6: Rückdeckungen je Jahr – Männchen eigener Zucht bei Haltern decken Weibchen im eigenen Stall. */
  readonly rueckdeckungJeJahr: number;
  /** V7: Jungtierplätze außerhalb der Boxen (Kinderstube) bis zum Alter `kinderstubeWochen`. */
  readonly kinderstube: number;
  readonly kinderstubeWochen: number;
  /** V8 b: Leistungsbriefe – Potenzial eines Halter-Tiers wird ab diesem Alter (Wochen) bekannt, mit Rauschen ±`leistungsRauschen`. */
  readonly leistungsbriefeAbWochen: number | null;
  readonly leistungsRauschen: number;
  /** V8 c: höchstens so viele registrierte Tiere eigener Zucht bei Haltern; die schwächsten fallen aus dem Buch. */
  readonly halterDeckel: number;
  /** V3: Laufbahn-Ruhestand – ab `abJahren` auf die Zuchtwiese (begrenzte Plätze), dort Zucht bis `zuchtBisJahren`. */
  readonly laufbahn: null | { readonly abJahren: number; readonly wiesePlaetze: number; readonly zuchtBisJahren: number };
  /** Zielattribut für Leistung und Rasse-Einheitlichkeit. */
  readonly attribut: AttributId;
}

export const STATUS_QUO: Regeln = {
  name: 'V0',
  wochenJeJahr: 24,
  jahre: 20,
  brutWochen: 2,
  zuchtreifWochen: 24,
  legepause: 12,
  gelegeFaktor: 1,
  fruehlingsBonus: 1.15,
  fruehlingWochen: 6,
  boxen: [[1, 3], [2, 5], [5, 8]],
  gruenderAlterWochen: 36,
  startEi: true,
  ruhestandJahre: [10, 14],
  lebensendeJahre: [14, 22],
  abgabenJeJahr: 1,
  deckdiensteJeJahr: 1,
  albinoAmEi: false,
  partner: null,
  eiGenotypSichtbar: false,
  nurBestesEi: false,
  genotypBekannt: false,
  schlupfbriefe: false,
  rueckdeckungJeJahr: 0,
  kinderstube: 0,
  kinderstubeWochen: 12,
  leistungsbriefeAbWochen: null,
  leistungsRauschen: 5,
  halterDeckel: Infinity,
  laufbahn: null,
  attribut: 'geschwindigkeit',
};

// Brut-Zahlen aus packages/kern/src/spiel/daten/aufzucht.ts (BRUT), hier kopiert, damit Varianten sie ändern können.
const GELEGE_BASIS: Readonly<Record<string, { min: number; max: number }>> = {
  funkendrache: { min: 2, max: 2 }, wyvern: { min: 2, max: 2 }, glutdrache: { min: 1, max: 2 },
  lindwurm: { min: 1, max: 1 }, himmelsdrache: { min: 1, max: 1 },
};
const GELEGE_MIN = 1;
const GELEGE_MAX = 3;
const CLUTCH_SCHWELLE = 1;
const BRUTPFLEGE_BASIS = 0.9;
const BRUTPFLEGE_ANTEIL = 0.1;
const VITALITAET_MAX = 0.99;

// ---------------------------------------------------------------- Wissen des Spielers über Mendel-Merkmale

/** Beobachtete Mendel-Merkmale: Locus und rezessives Ziel-Allel (reinerbig = sichtbar). */
export const MERKMALE = {
  ALB: { locus: 'ALB', ziel: 'a' },
  LIMB: { locus: 'LIMB', ziel: 'zwei' },
} as const;
export type MerkmalId = keyof typeof MERKMALE;
const MERKMAL_IDS = Object.keys(MERKMALE) as MerkmalId[];

/** Wahrscheinlichkeiten für 0, 1, 2 Kopien des Ziel-Allels. */
export type Vektor = readonly [number, number, number];
export type Wissen = Readonly<Record<MerkmalId, Vektor>>;

export function zielKopien(ind: Individuum, m: MerkmalId): number {
  return genotyp(ind.genom, MERKMALE[m].locus).filter((a) => a === MERKMALE[m].ziel).length;
}
const exakt = (n: number): Vektor => (n === 0 ? [1, 0, 0] : n === 1 ? [0, 1, 0] : [0, 0, 1]);
/** Wahrscheinlichkeit, dass ein Tier das Ziel-Allel weitergibt. */
export const weitergabe = (v: Vektor) => v[1] / 2 + v[2];
export function kindVektor(m: Vektor, v: Vektor): Vektor {
  const a = weitergabe(m);
  const b = weitergabe(v);
  return [(1 - a) * (1 - b), a * (1 - b) + (1 - a) * b, a * b];
}
/** Bedingt auf den sichtbaren Phänotyp (rezessiv sichtbar oder nicht). */
function bedinge(v: Vektor, rezessivSichtbar: boolean): Vektor {
  if (rezessivSichtbar) return [0, 0, 1];
  const s = v[0] + v[1];
  return s > 0 ? [v[0] / s, v[1] / s, 0] : [0, 1, 0];
}
/** Ein Nachkomme zeigt das rezessive Merkmal: Der Elternteil trägt mindestens eine Kopie. */
function mindestensTraeger(v: Vektor): Vektor {
  const s = v[1] + v[2];
  return s > 0 ? [0, v[1] / s, v[2] / s] : [0, 1, 0];
}
function wildVektor(art: ArtId, m: MerkmalId): Vektor {
  const locus = GEN_KATALOG.loci.find((l) => l.id === MERKMALE[m].locus)!;
  const q = ARTEN[art].frequenzen[locus.id]?.[MERKMALE[m].ziel] ?? locus.standard?.[MERKMALE[m].ziel] ?? 0;
  return [(1 - q) ** 2, 2 * q * (1 - q), q * q];
}
const mittelVektor = (v: Vektor) => v[1] + 2 * v[2];

// ---------------------------------------------------------------- Tiere und Eier

export type Ort = 'stall' | 'zuchtwiese' | 'kinderstube' | 'ruhestand' | 'partner' | 'halter' | 'abgegeben' | 'ausgetragen' | 'gast' | 'tot';
const LEBEND_REGISTRIERT: ReadonlySet<Ort> = new Set(['stall', 'zuchtwiese', 'kinderstube', 'ruhestand', 'partner', 'halter', 'abgegeben']);
/** Registrierte Tiere eigener Zucht, die bei anderen Haltern leben. */
const FREMD: ReadonlySet<Ort> = new Set(['partner', 'halter', 'abgegeben']);
type EiZiel = 'stall' | 'partner' | 'kinderstube' | 'halter';

export interface Tier {
  readonly id: string;
  readonly ind: Individuum;
  readonly artanteile: Artanteile;
  readonly geburt: number;
  ort: Ort;
  /** Aus eigener Zucht (registriert). */
  readonly eigen: boolean;
  readonly gruender: boolean;
  readonly generation: number;
  readonly mutter: string | null;
  readonly vater: string | null;
  readonly pot: Potenzial;
  /** Was der Spieler über das Potenzial des Zielattributs weiß: exakt, oder (bei Haltern) das Elternmittel. */
  leistung: number;
  /** Der Spieler kennt das Potenzial (zu Hause vermessen, im Ei gesehen oder per Leistungsbrief, dann verrauscht). */
  potBekannt: boolean;
  readonly clutch: number;
  /** Fruchtbarkeitsfaktor aus der Kreuzung der Eltern (Kreuzbarkeit.nachwuchsFruchtbarkeit). */
  readonly fruchtFaktor: number;
  readonly inzucht: number;
  readonly ruhestandAb: number;
  readonly tod: number;
  letztesGelege: number | null;
  versuchtWoche: number;
  wissen: Wissen;
}

/** Was der Spieler über ein mögliches Tier weiß oder erwartet (bekanntes Tier, Ei oder geplante Verpaarung). */
export interface Kandidat {
  readonly wissen: Wissen;
  /** Bekanntes oder erwartetes Potenzial des Zielattributs. */
  readonly leistung: number;
  readonly inzucht: number;
  readonly weiblich: boolean | null;
  readonly generation: number;
}

interface Ei {
  readonly id: string;
  readonly kind: Individuum;
  readonly pot: Potenzial;
  readonly clutch: number;
  readonly mutter: Tier;
  readonly vater: Tier;
  readonly artanteile: Artanteile;
  readonly fruchtFaktor: number;
  readonly vitalitaet: number;
  readonly sicher: boolean;
  readonly kandidat: Kandidat;
  readonly wert: number;
  readonly schlupf: number;
  ziel: EiZiel | null;
  beobachtet: boolean;
}

// ---------------------------------------------------------------- Ziele / Strategien

export interface Ziel {
  readonly id: string;
  /** Teilziele, deren erste Erreichung (Woche) gemessen wird. */
  readonly teilziele: readonly string[];
  /** Zielbewertung eines Kandidaten (gleiche Einheit für Tiere, Eier und Verpaarungen). */
  wert(k: Kandidat, sim: Sim): number;
  /** Frisches Blut per Deckdienst (Art) oder `null`. */
  readonly frischesBlut: ArtId | null;
  /** Verpaarungen mit Verwandtschaftskoeffizient ≥ Grenze unterlässt der Spieler. */
  readonly inzuchtGrenze: number;
  /** Abzug je Einheit Verwandtschaftskoeffizient bei der Partnerwahl. */
  readonly inzuchtStrafe: number;
  /** Überzählige Eier lohnen sich als reine Information (Z1: Albino an der Schale/im Ei). */
  readonly infoAusEiern: boolean;
  /** Wird jede Woche nach Schlupf und Alterung aufgerufen; trägt Teilziele über `sim.erreiche` ein. */
  pruefe(sim: Sim): void;
  /** Lauf darf vorzeitig enden. */
  fertig(sim: Sim): boolean;
}

// ---------------------------------------------------------------- Kennzahlen

export interface Jahreswerte {
  versuche: number;
  gelege: number;
  eier: number;
  beobachtet: number;
  albinoStatusBekannt: number;
  geschluepftStall: number;
  geschluepftPartner: number;
  geschluepftHalter: number;
  kinderstubeVermittelt: number;
  rueckdeckungen: number;
  gelegeMutterHeim: number;
  fremdEnde: number;
  abgaben: number;
  austragungen: number;
  deckdienste: number;
  zuchtrechtGenutzt: number;
  heimSumme: number;
  heimMax: number;
  ruhestandSumme: number;
  partnerEnde: number;
  zuchtbuchEnde: number;
  inzuchtSumme: number;
  inzuchtAnzahl: number;
}
const leereJahreswerte = (): Jahreswerte => ({
  versuche: 0, gelege: 0, eier: 0, beobachtet: 0, albinoStatusBekannt: 0, geschluepftStall: 0, geschluepftPartner: 0, geschluepftHalter: 0, kinderstubeVermittelt: 0, rueckdeckungen: 0, gelegeMutterHeim: 0, fremdEnde: 0,
  abgaben: 0, austragungen: 0, deckdienste: 0, zuchtrechtGenutzt: 0, heimSumme: 0, heimMax: 0, ruhestandSumme: 0,
  partnerEnde: 0, zuchtbuchEnde: 0, inzuchtSumme: 0, inzuchtAnzahl: 0,
});

export interface Laufergebnis {
  readonly seed: number;
  /** Teilziel → erste Woche (0-basiert) oder null. */
  readonly erreicht: Readonly<Record<string, number | null>>;
  readonly jahre: readonly Jahreswerte[];
  readonly extra: Readonly<Record<string, number>>;
}

// ---------------------------------------------------------------- Art-Mittelwerte (Vorwissen des Spielers über Wildtiere)

const artMittelCache = new Map<string, number>();
export function artMittel(art: ArtId, attribut: AttributId): number {
  const schluessel = `${art}:${attribut}`;
  const bekannt = artMittelCache.get(schluessel);
  if (bekannt !== undefined) return bekannt;
  const z = erzeugeZufall(4242);
  let summe = 0;
  const n = 400;
  for (let i = 0; i < n; i++) summe += berechneAnlagen(werteLociAus(erzeugeGruender(art, z, { id: 'probe' }).genom)).potenzial[attribut];
  artMittelCache.set(schluessel, summe / n);
  return summe / n;
}

const clutchWert = (id: string) => GEN_KATALOG.allele.CLUTCH![id]!.wert ?? 0;
function clutchSumme(ind: Individuum): number {
  return genotyp(ind.genom, 'CLUTCH').reduce((s, a) => s + clutchWert(a), 0);
}
const typischeClutch = new Map<string, number>();
function typischeClutchSumme(art: string): number {
  const bekannt = typischeClutch.get(art);
  if (bekannt !== undefined) return bekannt;
  const locus = GEN_KATALOG.loci.find((l) => l.id === 'CLUTCH')!;
  const f = ARTEN[art as ArtId]?.frequenzen.CLUTCH ?? locus.standard ?? {};
  let mittel = 0;
  for (const [a, p] of Object.entries(f)) mittel += p * clutchWert(a);
  typischeClutch.set(art, 2 * mittel);
  return 2 * mittel;
}

/** Eier je Gelege, nachgebaut aus spiel/zucht.ts gelegeSpanne (Art-Basis, CLUTCH ±1, 1–3). */
export function gelegeSpanne(t: Pick<Tier, 'artanteile' | 'clutch'>): { min: number; max: number } {
  let min = 0;
  let max = 0;
  let typisch = 0;
  let summe = 0;
  for (const [art, anteil] of Object.entries(t.artanteile) as [string, number][]) {
    if (!anteil) continue;
    const basis = GELEGE_BASIS[art] ?? { min: 1, max: 2 };
    min += anteil * basis.min;
    max += anteil * basis.max;
    typisch += anteil * typischeClutchSumme(art);
    summe += anteil;
  }
  const abw = t.clutch - typisch / summe;
  const versatz = abw >= CLUTCH_SCHWELLE ? 1 : abw <= -CLUTCH_SCHWELLE ? -1 : 0;
  const lo = Math.min(GELEGE_MAX, Math.max(GELEGE_MIN, Math.round(min / summe) + versatz));
  const hi = Math.min(GELEGE_MAX, Math.max(lo, Math.round(max / summe) + versatz));
  return { min: lo, max: hi };
}

const kreuzCache = new Map<string, ReturnType<typeof kreuzbarkeit>>();
function kreuz(a: Artanteile, b: Artanteile) {
  const s = `${JSON.stringify(a)}|${JSON.stringify(b)}`;
  let k = kreuzCache.get(s);
  if (!k) {
    k = kreuzbarkeit(a, b);
    kreuzCache.set(s, k);
  }
  return k;
}

// ---------------------------------------------------------------- Simulation

interface Option {
  readonly mutter: Tier;
  /** `null` = noch nicht gezogener Deckdienst-Hengst. */
  readonly vater: Tier | null;
  readonly wert: number;
  readonly partner: boolean;
  readonly rueck: boolean;
}

export class Sim {
  readonly r: Regeln;
  readonly ziel: Ziel;
  readonly z: Zufall;
  readonly seed: number;
  w = 0;
  readonly tiere = new Map<string, Tier>();
  private readonly stammbaum: Record<string, { mutter: string | null; vater: string | null }> = {};
  private readonly rechner;
  private eier: Ei[] = [];
  private nr = 0;
  private abgabenRest = 0;
  private deckdienstRest = 0;
  private zuchtrechtRest = 0;
  private rueckdeckungRest = 0;
  private hengst: Tier | null = null;
  readonly erreicht: Record<string, number | null> = {};
  readonly jahre: Jahreswerte[] = [];
  readonly extra: Record<string, number> = {};
  gruenderLeistung = 0;
  /** Frei verwendbarer Zustand der Ziel-Strategie. */
  readonly notiz: Record<string, number> = {};

  constructor(r: Regeln, ziel: Ziel, seed: number) {
    this.r = r;
    this.ziel = ziel;
    this.seed = seed;
    this.z = erzeugeZufall(seed);
    this.rechner = erzeugeVerwandtschaftsrechner(this.stammbaum);
    for (const t of ziel.teilziele) this.erreicht[t] = null;
  }

  // ---- Hilfen für Strategien

  get jahr(): number {
    return Math.floor(this.w / this.r.wochenJeJahr) + 1;
  }
  alter(t: Tier): number {
    return this.w - t.geburt;
  }
  verwandtschaft(a: Tier, b: Tier): number {
    return this.rechner.verwandtschaft(a.id, b.id);
  }
  erreiche(teilziel: string): void {
    if (this.erreicht[teilziel] === null) this.erreicht[teilziel] = this.w;
  }
  istErreicht(teilziel: string): boolean {
    return this.erreicht[teilziel] !== null && this.erreicht[teilziel] !== undefined;
  }
  /** Lebende, registrierte Tiere aus eigener Zucht (zu Hause, Wiese, Partner, abgegeben). */
  registrierte(): Tier[] {
    return [...this.tiere.values()].filter((t) => t.eigen && LEBEND_REGISTRIERT.has(t.ort));
  }
  /** Tiere, mit denen der Spieler verpaaren kann (Stall, Zuchtwiese, mit Zuchtrecht auch Partnertiere), zuchtfähig. */
 /** Ort erlaubt Zucht: Stall, Zuchtwiese, Partner (V1) oder Halter-Männchen mit Rückdeckung (V6). */
  zuchtOrt(t: Tier): boolean {
    return t.ort === 'stall' || t.ort === 'zuchtwiese' || (t.ort === 'partner' && this.r.partner !== null)
      || (t.ort === 'halter' && this.r.rueckdeckungJeJahr > 0 && t.ind.geschlecht === 'maennlich');
  }
  verfuegbar(t: Tier): boolean {
    return this.zuchtOrt(t) && this.alter(t) >= this.r.zuchtreifWochen && this.w < t.ruhestandAb;
  }
  kandidat(t: Tier): Kandidat {
    return { wissen: t.wissen, leistung: t.leistung, inzucht: t.inzucht, weiblich: t.ind.geschlecht === 'weiblich', generation: t.generation };
  }
  tierWert(t: Tier): number {
    return this.ziel.wert(this.kandidat(t), this);
  }

  // ---- Tiere anlegen

  private neueId(): string {
    return `T${++this.nr}`;
  }

  private anlegen(
    id: string, ind: Individuum, artanteile: Artanteile, mutter: Tier | null, vater: Tier | null, ort: Ort,
    eigen: boolean, geburt: number, fruchtFaktor: number, wissen: Wissen, pot?: Potenzial, clutch?: number, potBekannt = true,
  ): Tier {
    this.stammbaum[id] = { mutter: mutter?.id ?? null, vater: vater?.id ?? null };
    const jahr = this.r.wochenJeJahr;
    const ruhe = geburt + Math.round(jahr * (this.r.ruhestandJahre[0] + this.z.zahl() * (this.r.ruhestandJahre[1] - this.r.ruhestandJahre[0])));
    const tod = Math.max(ruhe + jahr, geburt + Math.round(jahr * (this.r.lebensendeJahre[0] + this.z.zahl() * (this.r.lebensendeJahre[1] - this.r.lebensendeJahre[0]))));
    const potenzial = pot ?? berechneAnlagen(werteLociAus(ind.genom)).potenzial;
    const leistung = potBekannt || !mutter || !vater ? potenzial[this.r.attribut] : (mutter.leistung + vater.leistung) / 2;
    const t: Tier = {
      id, ind, artanteile, geburt, ort, eigen, gruender: false, leistung, potBekannt,
      generation: mutter && vater ? Math.max(mutter.generation, vater.generation) + 1 : 0,
      mutter: mutter?.id ?? null, vater: vater?.id ?? null,
      pot: potenzial,
      clutch: clutch ?? clutchSumme(ind),
      fruchtFaktor,
      inzucht: this.rechner.inzucht(id),
      ruhestandAb: ruhe, tod, letztesGelege: null, versuchtWoche: -1, wissen,
    };
    this.tiere.set(id, t);
    return t;
  }

  private wildtier(art: ArtId, weiblich: boolean, ort: Ort, geburt: number): Tier {
    const id = this.neueId();
    const ind = erzeugeGruender(art, this.z, { id, geschlecht: weiblich ? 'weiblich' : 'maennlich' });
    const wissen = Object.fromEntries(MERKMAL_IDS.map((m) => [m, bedinge(wildVektor(art, m), zielKopien(ind, m) === 2)])) as Wissen;
    return this.anlegen(id, ind, reineArt(art), null, null, ort, false, geburt, 1, wissen);
  }

  private gruender(weiblich: boolean): Tier {
    const id = this.neueId();
    let ind = erzeugeGruender('funkendrache', this.z, { id, geschlecht: weiblich ? 'weiblich' : 'maennlich' });
    ind = { ...ind, genom: setzeGenotyp(ind.genom, 'ALB', ['A', 'a'], id) };
    // Der Spieler weiß, dass beide Gründer Albino-Träger sind (Lehrgen, ADR 0007).
    const wissen = Object.fromEntries(MERKMAL_IDS.map((m) => [m, exakt(zielKopien(ind, m))])) as Wissen;
    const t = this.anlegen(id, ind, reineArt('funkendrache'), null, null, 'stall', false, -this.r.gruenderAlterWochen, 1, wissen);
    (t as { gruender: boolean }).gruender = true;
    return t;
  }

  // ---- Kapazität

  boxen(): number {
    let n = 0;
    for (const [ab, anzahl] of this.r.boxen) if (this.jahr >= ab) n = anzahl;
    return n;
  }
  private freieBoxen(): number {
    let belegt = 0;
    for (const t of this.tiere.values()) if (t.ort === 'stall') belegt++;
    for (const e of this.eier) if (e.ziel === 'stall') belegt++;
    return this.boxen() - belegt;
  }
  private partnerBelegt(): number {
    let n = 0;
    for (const t of this.tiere.values()) if (t.ort === 'partner') n++;
    for (const e of this.eier) if (e.ziel === 'partner') n++;
    return n;
  }
  /** Schwächstes Tier im Stall, das der Spieler abgeben würde (nie Gründer, nie das letzte seines Geschlechts). */
  private abgabeKandidat(): { tier: Tier; wert: number } | null {
    const stall = [...this.tiere.values()].filter((t) => t.ort === 'stall');
    let best: { tier: Tier; wert: number } | null = null;
    for (const t of stall) {
      if (t.gruender) continue;
      const wert = this.tierWert(t);
      const ersatz = stall.some((x) => x !== t && x.ind.geschlecht === t.ind.geschlecht && this.tierWert(x) >= wert);
      if (!ersatz) continue;
      if (!best || wert < best.wert) best = { tier: t, wert };
    }
    return best;
  }
  private partnerAustragKandidat(): { tier: Tier; wert: number } | null {
    let best: { tier: Tier; wert: number } | null = null;
    for (const t of this.tiere.values()) {
      if (t.ort !== 'partner') continue;
      const wert = this.tierWert(t);
      if (!best || wert < best.wert) best = { tier: t, wert };
    }
    return best;
  }
  private partnerPlatzMoeglich(wert: number): boolean {
    if (!this.r.partner) return false;
    if (this.partnerBelegt() < this.r.partner.plaetze) return true;
    const k = this.partnerAustragKandidat();
    return k !== null && k.wert < wert;
  }

  /** Lohnt eine Verpaarung überhaupt? Nur wenn mindestens ein Ei sinnvoll unterkommt (oder Information bringt). */
  private lohntSich(wert: number): boolean {
    // Schlupfbriefe: Kein Ei braucht mehr eine Box, jedes bringt Information und zählt fürs Zuchtbuch.
    if (this.r.schlupfbriefe) return true;
    if (this.freieBoxen() > 0) return true;
    if (this.abgabenRest > 0) {
      const k = this.abgabeKandidat();
      if (k && k.wert < wert) return true;
    }
    if (this.partnerPlatzMoeglich(wert)) return true;
    return this.ziel.infoAusEiern && (this.r.albinoAmEi || this.r.eiGenotypSichtbar);
  }

  // ---- Verpaarung

  private paarKandidat(m: Tier, v: Tier | null, kin: number): Kandidat {
    const art = this.ziel.frischesBlut ?? 'funkendrache';
    // Noch nicht gezogener Deckdienst-Hengst: Allelfrequenzen der Art (Hardy-Weinberg).
    const wv = (x: MerkmalId) => (v ? v.wissen[x] : wildVektor(art, x));
    const wissen = Object.fromEntries(MERKMAL_IDS.map((x) => [x, kindVektor(m.wissen[x], wv(x))])) as Wissen;
    const lv = v ? v.leistung : artMittel(art, this.r.attribut);
    return { wissen, leistung: (m.leistung + lv) / 2, inzucht: kin, weiblich: null, generation: Math.max(m.generation, v?.generation ?? 0) + 1 };
  }

  private paarWert(m: Tier, v: Tier | null): number | null {
    const kin = v ? this.verwandtschaft(m, v) : 0;
    if (kin >= this.ziel.inzuchtGrenze) return null;
    return this.ziel.wert(this.paarKandidat(m, v, kin), this) - this.ziel.inzuchtStrafe * kin;
  }

  private gelegeChance(m: Tier, v: Tier): number {
    const k = kreuz(m.artanteile, v.artanteile);
    const fruehling = (this.w % this.r.wochenJeJahr) < this.r.fruehlingWochen ? this.r.fruehlingsBonus : 1;
    // spiel/zucht.ts gelegeChance
    const p = k.fruchtbarkeit * (0.55 + (0.45 * m.pot.fruchtbarkeit) / 100) * (0.8 + (0.2 * v.pot.fruchtbarkeit) / 100)
      * m.fruchtFaktor * v.fruchtFaktor * fruehling;
    return Math.min(0.98, Math.max(0, p));
  }

  private zuechte(): void {
    const weibchen = [...this.tiere.values()].filter((t) => t.ind.geschlecht === 'weiblich' && this.verfuegbar(t)
      && t.versuchtWoche !== this.w && (t.letztesGelege === null || this.w - t.letztesGelege >= this.r.legepause));
    if (weibchen.length === 0) return;
    const maennchen = [...this.tiere.values()].filter((t) => t.ind.geschlecht === 'maennlich' && this.verfuegbar(t));
    const optionen: Option[] = [];
    for (const f of weibchen) {
      let best: Option | null = null;
      const pruefe = (v: Tier | null) => {
        const partner = f.ort === 'partner' || v?.ort === 'partner';
        if (partner && this.zuchtrechtRest <= 0) return;
        const rueck = v?.ort === 'halter';
        if (rueck && this.rueckdeckungRest <= 0) return;
        const wert = this.paarWert(f, v);
        if (wert === null) return;
        if (!best || wert > best.wert) best = { mutter: f, vater: v, wert, partner, rueck };
      };
      for (const v of maennchen) pruefe(v);
      if (this.hengst) pruefe(this.hengst);
      else if (this.ziel.frischesBlut && this.deckdienstRest > 0) pruefe(null);
      if (best) optionen.push(best);
    }
    optionen.sort((a, b) => b.wert - a.wert);
    for (const o of optionen) {
      if (o.partner && this.zuchtrechtRest <= 0) continue;
      if (o.rueck && this.rueckdeckungRest <= 0) continue;
      // Ein Tier, das in dieser Woche für ein früheres Gelege abgegeben wurde, steht nicht mehr bereit.
      if (!this.verfuegbar(o.mutter) || (o.vater && o.vater.ort !== 'gast' && !this.verfuegbar(o.vater))) continue;
      let vater = o.vater;
      if (vater === null) {
        if (this.hengst || this.deckdienstRest <= 0) continue;
        if (!this.lohntSich(o.wert)) continue;
        this.deckdienstRest--;
        this.jahrwerte().deckdienste++;
        this.hengst = this.wildtier(this.ziel.frischesBlut!, false, 'gast', this.w - 36);
        vater = this.hengst;
      } else if (vater.ort === 'gast' && vater !== this.hengst) {
        continue;
      }
      if (!this.lohntSich(o.wert)) continue;
      this.versuch(o.mutter, vater, o.partner, o.rueck);
    }
  }

  private versuch(m: Tier, v: Tier, partner: boolean, rueck: boolean): void {
    const jw = this.jahrwerte();
    jw.versuche++;
    if (rueck) {
      this.rueckdeckungRest--;
      jw.rueckdeckungen++;
    }
    m.versuchtWoche = this.w;
    if (partner) {
      this.zuchtrechtRest--;
      jw.zuchtrechtGenutzt++;
    }
    if (!this.z.chance(this.gelegeChance(m, v))) return;
    const { min, max } = gelegeSpanne(m);
    const anzahl = this.z.ganzzahl(min, max) * this.r.gelegeFaktor;
    this.lege(m, v, anzahl, false);
    if (v === this.hengst) {
      v.ort = 'tot';
      this.hengst = null;
    }
  }

  private eiKandidat(m: Tier, v: Tier, kind: Individuum, pot: Potenzial, kin: number): Kandidat {
    if (this.r.eiGenotypSichtbar) {
      const wissen = Object.fromEntries(MERKMAL_IDS.map((x) => [x, exakt(zielKopien(kind, x))])) as Wissen;
      return { wissen, leistung: pot[this.r.attribut], inzucht: kin, weiblich: kind.geschlecht === 'weiblich', generation: Math.max(m.generation, v.generation) + 1 };
    }
    const basis = this.paarKandidat(m, v, kin);
    if (!this.r.albinoAmEi) return basis;
    return { ...basis, wissen: { ...basis.wissen, ALB: bedinge(basis.wissen.ALB, zielKopien(kind, 'ALB') === 2) } };
  }

  private lege(m: Tier, v: Tier, anzahl: number, sicher: boolean): void {
    const jw = this.jahrwerte();
    jw.gelege++;
    jw.eier += anzahl;
    if (m.ort === 'stall' || m.ort === 'zuchtwiese') jw.gelegeMutterHeim++;
    m.letztesGelege = this.w;
    const k = kreuz(m.artanteile, v.artanteile);
    const kin = this.verwandtschaft(m, v);
    const artanteile = artanteileNachwuchs(m.artanteile, v.artanteile);
    const brutpflege = BRUTPFLEGE_BASIS + (BRUTPFLEGE_ANTEIL * m.pot.brutpflege) / 100;
    const gelege: Ei[] = [];
    for (let i = 0; i < anzahl; i++) {
      const id = this.neueId();
      const kind = erzeugeNachkomme(m.ind, v.ind, this.z, { kindId: id, bruttemperatur: 30 });
      const anlagen = berechneAnlagen(werteLociAus(kind.genom));
      const kandidat = this.eiKandidat(m, v, kind, anlagen.potenzial, kin);
      gelege.push({
        id, kind, pot: anlagen.potenzial, clutch: clutchSumme(kind), mutter: m, vater: v, artanteile,
        fruchtFaktor: k.nachwuchsFruchtbarkeit,
        vitalitaet: Math.min(VITALITAET_MAX, k.schlupfrate * anlagen.schlupfchance * brutpflege),
        sicher, kandidat, wert: this.ziel.wert(kandidat, this), schlupf: this.w + this.r.brutWochen, ziel: null, beobachtet: false,
      });
    }
    // Information aus den Eiern selbst (V0b: Albino an der Schale, V2: ganzer Genotyp).
    for (const e of gelege) {
      if (this.r.eiGenotypSichtbar) {
        e.beobachtet = true;
        jw.beobachtet++;
        this.beobachte(e.kind, m, v, false);
      } else if (this.r.albinoAmEi) {
        jw.albinoStatusBekannt++;
        if (zielKopien(e.kind, 'ALB') === 2) this.beobachte(e.kind, m, v, false);
      }
    }
    // Verteilen: bestes Ei zuerst.
    const reihenfolge = [...gelege].sort((a, b) => b.wert - a.wert);
    const kandidaten = sicher ? reihenfolge : this.r.nurBestesEi ? reihenfolge.slice(0, 1) : reihenfolge;
    const setze = (e: Ei, ziel: EiZiel) => {
      e.ziel = ziel;
      this.eier.push(e);
    };
    for (const e of kandidaten) {
      if (e.ziel) continue;
      if (sicher || this.freieBoxen() > 0) {
        setze(e, 'stall');
        continue;
      }
      if (this.kinderstubeBelegt() < this.r.kinderstube) {
        setze(e, 'kinderstube');
        continue;
      }
      if (this.abgabenRest > 0) {
        const k2 = this.abgabeKandidat();
        if (k2 && k2.wert < e.wert) {
          k2.tier.ort = this.r.schlupfbriefe ? 'halter' : 'abgegeben';
          this.abgabenRest--;
          jw.abgaben++;
          setze(e, 'stall');
          continue;
        }
      }
      if (this.r.partner) {
        if (this.partnerBelegt() < this.r.partner.plaetze) {
          setze(e, 'partner');
          continue;
        }
        const k3 = this.partnerAustragKandidat();
        if (k3 && k3.wert < e.wert) {
          k3.tier.ort = 'ausgetragen';
          jw.austragungen++;
          setze(e, 'partner');
        }
      }
    }
    // Schlupfbriefe: alle übrigen Eier schlüpfen bei fremden Haltern.
    if (this.r.schlupfbriefe) for (const e of gelege) if (!e.ziel) setze(e, 'halter');
  }

  /** Ein Nachkomme ist sichtbar geworden: Albino-Beobachtung und Rückschluss auf die Eltern. */
  private beobachte(kind: Individuum, m: Tier, v: Tier, zuHause: boolean): void {
    for (const x of MERKMAL_IDS) {
      if (zielKopien(kind, x) !== 2) continue;
      m.wissen = { ...m.wissen, [x]: mindestensTraeger(m.wissen[x]) };
      v.wissen = { ...v.wissen, [x]: mindestensTraeger(v.wissen[x]) };
    }
    if (zielKopien(kind, 'ALB') === 2) {
      this.erreiche('Z1b');
      if (zuHause) this.erreiche('Z1a');
    }
  }

  private schluepfen(): void {
    const faellig = this.eier.filter((e) => e.schlupf <= this.w);
    if (faellig.length === 0) return;
    this.eier = this.eier.filter((e) => e.schlupf > this.w);
    const jw = this.jahrwerte();
    for (const e of faellig) {
      if (!e.sicher && !this.z.chance(e.vitalitaet)) continue;
      const m = e.mutter;
      const v = e.vater;
      const wissen = this.r.eiGenotypSichtbar || this.r.genotypBekannt
        ? Object.fromEntries(MERKMAL_IDS.map((x) => [x, exakt(zielKopien(e.kind, x))])) as Wissen
        : Object.fromEntries(MERKMAL_IDS.map((x) => [x, bedinge(kindVektor(m.wissen[x], v.wissen[x]), zielKopien(e.kind, x) === 2)])) as Wissen;
      const t = this.anlegen(e.id, e.kind, e.artanteile, m, v, e.ziel!, true, this.w, e.fruchtFaktor, wissen, e.pot, e.clutch, e.ziel !== 'halter' || this.r.eiGenotypSichtbar);
      if (!e.beobachtet) jw.beobachtet++;
      if (e.ziel === 'stall' || e.ziel === 'kinderstube') jw.geschluepftStall++;
      else if (e.ziel === 'halter') jw.geschluepftHalter++;
      else jw.geschluepftPartner++;
      jw.inzuchtSumme += t.inzucht;
      jw.inzuchtAnzahl++;
      this.beobachte(e.kind, m, v, e.ziel === 'stall' || e.ziel === 'kinderstube');
    }
  }

  /** V8 b: Wettbewerbsergebnisse per Brief – Potenzial mit Rauschen. */
  private leistungsbriefe(): void {
    const ab = this.r.leistungsbriefeAbWochen!;
    for (const t of this.tiere.values()) {
      if (t.ort !== 'halter' || t.potBekannt || this.alter(t) < ab) continue;
      const r = this.r.leistungsRauschen;
      t.leistung = t.pot[this.r.attribut] + (this.z.zahl() * 2 - 1) * r;
      t.potBekannt = true;
    }
  }

  /** V8 c: Zuchtbuch-Deckel – nur die wertvollsten Halter-Tiere bleiben im Buch. */
  private deckeln(): void {
    const halter = [...this.tiere.values()].filter((t) => t.eigen && t.ort === 'halter');
    if (halter.length <= this.r.halterDeckel) return;
    halter.sort((a, b) => this.tierWert(a) - this.tierWert(b));
    for (const t of halter.slice(0, halter.length - this.r.halterDeckel)) {
      t.ort = 'ausgetragen';
      this.jahrwerte().austragungen++;
    }
  }

  private kinderstubeBelegt(): number {
    let n = 0;
    for (const t of this.tiere.values()) if (t.ort === 'kinderstube') n++;
    for (const e of this.eier) if (e.ziel === 'kinderstube') n++;
    return n;
  }

  /** V7: Erwachsen geworden – behalten (freie Box oder Abgaberegel) oder an einen Halter vermitteln. */
  private kinderstubeEntscheiden(): void {
    for (const t of this.tiere.values()) {
      if (t.ort !== 'kinderstube' || this.alter(t) < this.r.kinderstubeWochen) continue;
      if (this.freieBoxen() > 0) {
        t.ort = 'stall';
        continue;
      }
      const wert = this.tierWert(t);
      if (this.abgabenRest > 0) {
        const k = this.abgabeKandidat();
        if (k && k.wert < wert) {
          k.tier.ort = 'halter';
          this.abgabenRest--;
          this.jahrwerte().abgaben++;
          t.ort = 'stall';
          continue;
        }
      }
      t.ort = 'halter';
      this.jahrwerte().kinderstubeVermittelt++;
    }
  }

  private altern(): void {
    const lb = this.r.laufbahn;
    let wiese = 0;
    if (lb) for (const t of this.tiere.values()) if (t.ort === 'zuchtwiese') wiese++;
    const jahr = this.r.wochenJeJahr;
    for (const t of this.tiere.values()) {
      if (t.ort === 'tot' || t.ort === 'ausgetragen') continue;
      if (this.w >= t.tod) {
        if (t.ort === 'zuchtwiese') wiese--;
        t.ort = 'tot';
        continue;
      }
      if (t.ort === 'zuchtwiese' && lb && this.alter(t) >= lb.zuchtBisJahren * jahr) {
        t.ort = 'ruhestand';
        wiese--;
        continue;
      }
      if (t.ort === 'stall') {
        if (this.w >= t.ruhestandAb) {
          t.ort = 'ruhestand';
        } else if (lb && this.alter(t) >= lb.abJahren * jahr && wiese < lb.wiesePlaetze) {
          t.ort = 'zuchtwiese';
          wiese++;
        }
      }
    }
  }

  private jahrwerte(): Jahreswerte {
    return this.jahre[this.jahr - 1]!;
  }

  private messen(): void {
    const jw = this.jahrwerte();
    let heim = 0;
    let ruhe = 0;
    for (const t of this.tiere.values()) {
      if (t.ort === 'stall' || t.ort === 'zuchtwiese' || t.ort === 'kinderstube') heim++;
      else if (t.ort === 'ruhestand') ruhe++;
    }
    jw.heimSumme += heim;
    jw.heimMax = Math.max(jw.heimMax, heim);
    jw.ruhestandSumme += ruhe;
    if ((this.w + 1) % this.r.wochenJeJahr === 0) {
      jw.partnerEnde = [...this.tiere.values()].filter((t) => t.ort === 'partner').length;
      jw.zuchtbuchEnde = this.registrierte().length;
      jw.fremdEnde = [...this.tiere.values()].filter((t) => t.eigen && FREMD.has(t.ort)).length;
    }
  }

  // ---- Ablauf

  lauf(): Laufergebnis {
    const mutter = this.gruender(true);
    const vater = this.gruender(false);
    this.gruenderLeistung = (mutter.pot[this.r.attribut] + vater.pot[this.r.attribut]) / 2;
    this.jahre.push(leereJahreswerte());
    if (this.r.startEi) this.lege(mutter, vater, 1, true);
    const ende = this.r.jahre * this.r.wochenJeJahr;
    for (this.w = 0; this.w < ende; this.w++) {
      if (this.w % this.r.wochenJeJahr === 0) {
        if (this.w > 0) this.jahre.push(leereJahreswerte());
        this.abgabenRest = this.r.abgabenJeJahr;
        this.deckdienstRest = this.r.deckdiensteJeJahr;
        this.zuchtrechtRest = this.r.partner?.zuchtrechtJeJahr ?? 0;
        this.rueckdeckungRest = this.r.rueckdeckungJeJahr;
        if (this.hengst) {
          this.hengst.ort = 'tot';
          this.hengst = null;
        }
      }
      this.schluepfen();
      this.altern();
      if (this.r.kinderstube > 0) this.kinderstubeEntscheiden();
      if (this.r.leistungsbriefeAbWochen !== null) this.leistungsbriefe();
      if (Number.isFinite(this.r.halterDeckel)) this.deckeln();
      this.ziel.pruefe(this);
      if (this.ziel.fertig(this)) break;
      this.zuechte();
      this.messen();
    }
    return { seed: this.seed, erreicht: { ...this.erreicht }, jahre: this.jahre, extra: this.extra };
  }
}

export { mittelVektor };
