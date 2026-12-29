/**
 * Wissen und Sichtbarkeit (forschung-und-wissen.md, ADR 0001):
 * - Ohne Werkzeuge: Aussehen, Abstammung, Inzucht, Attribute in fünf Stufen.
 * - Geräte zeigen exakt, Wissenschaftler je nach Stufe Spannen oder exakt.
 * - Zuchtnotizbuch: erschließt Mendel-Genotypen aus sichtbaren Merkmalen und Testverpaarungen.
 * - Prognose (Erbfolge-Abakus): nur für Gene, die man bei beiden Eltern kennt.
 * - Drachenleben: Bindungsstufe, Stimmung, Erfahrung, Lebensbuch; Eigenheiten und Vorlieben nur, soweit aufgedeckt.
 */
import type { Aussehen } from '../aussehen.ts';
import { erwarteteInzucht, erzeugeVerwandtschaftsrechner } from '../abstammung.ts';
import { ELEMENTE } from '../daten/elemente.ts';
import { ERBKRANKHEITEN, type ErbkrankheitId } from '../daten/erbkrankheiten.ts';
import { werteLociAus, ausgepraegteIds } from '../genetik/ausdruck.ts';
import { elementAuspraegung } from '../genetik/element.ts';
import { dominanzRang, erbweise } from '../genetik/erbgang.ts';
import { genotyp } from '../genetik/genom.ts';
import { GEN_KATALOG, allelDef, locusDef } from '../genetik/katalog.ts';
import type { AllelId, ElementId, Genom, LocusId } from '../genetik/typen.ts';
import { type Kreuzbarkeit, type Artanteile, artanteileNachwuchs, kreuzbarkeit } from '../kreuzbarkeit.ts';
import { ARTEN } from '../daten/arten.ts';
import type { ArtId } from '../daten/referenz-aussehen.ts';
import { erzeugeReferenztier } from '../genetik/gruender.ts';
import { berechnePotenzial } from '../genetik/potenzial.ts';
import { type BeinameId, beinameDef } from './daten/abenteuer.ts';
import { AUFZUCHT, BRUT } from './daten/aufzucht.ts';
import { BINDUNGSSTUFEN, EIGENHEITEN } from './daten/drachenleben.ts';
import { FACHGEBIETE, type FachgebietDef, GERAET_LOCI, GERAETE, SPANNE_JE_STUFE } from './daten/wirtschaft.ts';
import { HALTER } from './daten/zucht.ts';
import { mitPartner } from './deckdienst.ts';
import { beinameVon, beinamenIdsVon, bindungsstufeDef, stimmungDef } from './drachenleben.ts';
import { type HortInfo, hortInfo } from './hort.ts';
import { personalAbwesend } from './gestuet.ts';
import {
  WOCHEN_JE_JAHR, alterInWochen, artBezeichnung, artMischung, auspraegung, aussehenVon, drache, festerWert, glanzAuspraegung,
  istEigen, istZuchtreif, jeDisziplin, lebensabschnitt, lebensphase, phaenotypVon, planVon, symmetrieAuspraegung, unterbringung, type Wohnort, wohnortVon,
} from './grundlagen.ts';
import {
  type Beschaeftigung, type Bindungsstufe, type Disziplin, type Drache, type EiBesonderheit, type EigenheitId, type FutterId, type GeraetId,
  LEISTUNGSATTRIBUTE,
  type Lebensabschnitt, type LebensbuchEintrag, type Lebensphase, type Leistungsattribut, type Spielstand,
  Spielfehler, type StartErgebnis, type Stimmung, type WissenschaftlerFach, type Zertifikat,
} from './typen.ts';
import { type Pokal, pokale } from './wettbewerb-anzeige.ts';
import { TECHNIK, TECHNIKEN } from './daten/zuwendung.ts';
import { reitGrund } from './bindungsmomente.ts';
import { vorhabenFuer } from './vorhaben.ts';
import { type Zuchtziel, standardArtVon, zuchtzieleVon } from './standard.ts';
import { titelName } from './titel.ts';

/** Mendel-Loci mit sichtbarem Merkmal, die das Zuchtnotizbuch auswertet. */
export const NOTIZBUCH_LOCI: readonly LocusId[] = ['ALB', 'HORN', 'PAT', 'DORS', 'TAIL'];

export interface BekannterGenotyp {
  readonly allele: readonly AllelId[];
  readonly quelle: 'geraet' | 'zertifikat' | 'erschlossen';
  /** 1 = sicher; bei Testverpaarungen ohne Gegenbeweis 1 − 0,5ⁿ. */
  readonly sicherheit: number;
  readonly grund: string;
  /**
   * Ausprägung in Worten (`phaenotypLabel`), z. B. „Stummelflügel“; durch Epistasie verdeckte Gene mit „verdeckt: …“
   * (die Flügelform eines Lindwurms). `null` bei additiven Loci.
   */
  readonly auspraegung: string | null;
  /** Wie sich das Gen zeigt (`AuspraegungArt`); `null` bei additiven Loci wie `auspraegung`. */
  readonly auspraegungArt: AuspraegungArt | null;
}

/**
 * Wie sich ein Gen im Tier zeigt: `'verdeckt'`, wenn ein anderes Gen es verbirgt (Epistasie, `verdecktIm`);
 * `'zwischenform'`, wenn ein mischerbiges Gen eine eigene Zwischenform hat (`mischerbigName`, z. B. Stummelflügel);
 * sonst `'offen'`. Die App wählt danach den Zusatz am Genotyp, nicht nach dem Text.
 */
export type AuspraegungArt = 'offen' | 'verdeckt' | 'zwischenform';

/** Ausprägung eines Gens im Tier: Text (`phaenotypLabel`) und Art (`AuspraegungArt`); beides `null` bei additiven Loci. */
export function auspraegungImTier(genom: Genom, locus: LocusId, allele: readonly AllelId[]): Pick<BekannterGenotyp, 'auspraegung' | 'auspraegungArt'> {
  const verdeckt = verdecktIm(genom, locus);
  const auspraegung = phaenotypLabel(locus, allele, verdeckt);
  if (auspraegung === null) return { auspraegung, auspraegungArt: null };
  const zwischenform = locusDef(locus).mischerbigName !== undefined && new Set(allele).size > 1;
  return { auspraegung, auspraegungArt: verdeckt ? 'verdeckt' : zwischenform ? 'zwischenform' : 'offen' };
}

/** Ein bekannter Genotyp mit seiner Ausprägung im Tier (`verdeckt`, wenn ein anderes Gen ihn verbirgt). */
function mitAuspraegung(genom: Genom, locus: LocusId, g: Omit<BekannterGenotyp, 'auspraegung' | 'auspraegungArt'>): BekannterGenotyp {
  return { ...g, ...auspraegungImTier(genom, locus, g.allele) };
}

// ---------------------------------------------------------------- Werkzeuge im Gestüt

export function hatGeraet(stand: Spielstand, g: GeraetId): boolean {
  return stand.geraete.includes(g);
}

/** Höchste Stufe eines anwesenden angestellten Wissenschaftlers mit diesem Fach (0 = keiner). */
export function wissenschaftlerStufe(stand: Spielstand, fach: WissenschaftlerFach): number {
  return Math.max(0, ...stand.personal.filter((p) => p.rolle === 'wissenschaftler' && p.fach === fach && !personalAbwesend(stand, p)).map((p) => p.stufe));
}

/**
 * Geräte, deren Bereich für ein Tier bekannt ist: bei eigenen Tieren alle vorhandenen, dazu bei jedem Tier, was die
 * Geräte schon im Ei oder vor einer Vermittlung gezeigt haben (`Drache.befund`, ADR 0012).
 */
export function bekannteGeraete(stand: Spielstand, d: Pick<Drache, 'status' | 'befund'>): GeraetId[] {
  return [...new Set<GeraetId>([...(istEigen(d) ? stand.geraete : []), ...(d.befund ?? [])])];
}

/** Gen- und Anlagen-Geräte, die gerade vorhanden sind (für `befund` bei einer Vermittlung). */
export function genGeraete(stand: Spielstand): GeraetId[] {
  return stand.geraete.filter((g) => GERAETE[g]?.amEi && g !== 'schierlampe');
}

/** Höchste Stufe eines angestellten Wissenschaftlers, dessen Fach dieses Gerät abdeckt. */
function fachFuerGeraet(
  stand: Spielstand,
  geraet: GeraetId,
  fachgebiete: Readonly<Record<string, Pick<FachgebietDef, 'name' | 'deckt'>>> = FACHGEBIETE,
): { readonly stufe: number; readonly fachName: string } | null {
  let beste: { stufe: number; fachName: string } | null = null;
  for (const p of stand.personal) {
    if (p.rolle !== 'wissenschaftler' || !p.fach || personalAbwesend(stand, p)) continue;
    const def = fachgebiete[p.fach];
    if (!def?.deckt.includes(geraet)) continue;
    if (!beste || p.stufe > beste.stufe) beste = { stufe: p.stufe, fachName: def.name };
  }
  return beste;
}

/** Genauigkeit für einen Gerätebereich: exakt (Gerät, Befund oder Experte), Spanne (Wissenschaftler) oder nichts. */
export function genauigkeit(
  stand: Spielstand,
  geraet: GeraetId,
  d?: Pick<Drache, 'status' | 'befund'>,
  fachgebiete: Readonly<Record<string, Pick<FachgebietDef, 'name' | 'deckt'>>> = FACHGEBIETE,
): { art: 'exakt' } | { art: 'spanne'; stufe: number } | null {
  const eigen = d ? istEigen(d) : true;
  if ((eigen && hatGeraet(stand, geraet)) || d?.befund?.includes(geraet)) return { art: 'exakt' };
  if (!eigen) return null;
  const stufe = fachFuerGeraet(stand, geraet, fachgebiete)?.stufe ?? 0;
  if (stufe >= 3) return { art: 'exakt' };
  return stufe > 0 ? { art: 'spanne', stufe } : null;
}

// ---------------------------------------------------------------- Bekannte Genotypen und Zuchtnotizbuch

/** Genotypen aus Geräten (eigene Tiere und `befund`), Fachleuten (eigene Tiere) und Zertifikaten. */
export function direktBekannt(
  stand: Spielstand,
  d: Drache,
  fachgebiete: Readonly<Record<string, Pick<FachgebietDef, 'name' | 'deckt'>>> = FACHGEBIETE,
): Record<LocusId, BekannterGenotyp> {
  const ergebnis: Record<LocusId, BekannterGenotyp> = {};
  if (istEigen(d)) {
    for (const [g, loci] of Object.entries(GERAET_LOCI) as [GeraetId, readonly LocusId[]][]) {
      const fach = fachFuerGeraet(stand, g, fachgebiete);
      if (!fach || fach.stufe <= 0) continue;
      const sicherheit = fach.stufe >= 3 ? 1 : (SPANNE_JE_STUFE[fach.stufe]?.genotyp ?? 0);
      if (sicherheit <= 0) continue;
      const grund = fach.stufe >= 3 ? fach.fachName : `${fach.fachName} (Stufe ${fach.stufe})`;
      for (const locus of loci) {
        if ((ergebnis[locus]?.sicherheit ?? 0) < sicherheit) {
          ergebnis[locus] = mitAuspraegung(d.genom, locus, { allele: genotyp(d.genom, locus), quelle: 'geraet', sicherheit, grund });
        }
      }
    }
  }
  for (const z of d.zertifikate) {
    if (z.typ === 'reinerbig') ergebnis[z.locus] = mitAuspraegung(d.genom, z.locus, { allele: [z.allel, z.allel], quelle: 'zertifikat', sicherheit: 1, grund: 'Zertifikat des Züchters' });
  }
  const jetzt = istEigen(d) ? stand.geraete : [];
  for (const g of bekannteGeraete(stand, d)) {
    const grund = jetzt.includes(g) ? GERAETE[g].name : `${GERAETE[g].name}, früherer Befund`;
    for (const locus of GERAET_LOCI[g] ?? []) ergebnis[locus] = mitAuspraegung(d.genom, locus, { allele: genotyp(d.genom, locus), quelle: 'geraet', sicherheit: 1, grund });
  }
  return ergebnis;
}

type Zuchtnotizbuch = Readonly<Record<string, Readonly<Record<LocusId, BekannterGenotyp>>>>;

/** Je Genom die sichtbaren Allele der Notizbuch-Gene; ein Genom wird nie verändert, nur ersetzt (wie `phaenotypVon`). */
const SICHTBARE_ALLELE = new WeakMap<Genom, Readonly<Record<LocusId, readonly string[]>>>();

function sichtbareAllele(genom: Genom): Readonly<Record<LocusId, readonly string[]>> {
  let da = SICHTBARE_ALLELE.get(genom);
  if (!da) {
    const ausdruck = werteLociAus(genom);
    da = Object.fromEntries(NOTIZBUCH_LOCI.map((l) => [l, ausgepraegteIds(ausdruck[l]!).sort()]));
    SICHTBARE_ALLELE.set(genom, da);
  }
  return da;
}

const NOTIZBUECHER = new WeakMap<Spielstand, Zuchtnotizbuch>();

/**
 * Zuchtnotizbuch (je Stand einmal gerechnet): erschließt Mendel-Genotypen (vereinfacht, aber schlüssig):
 * 1. Rezessives Merkmal sichtbar → reinerbig; zwei kodominante Allele sichtbar → genau diese.
 * 2. Ein Nachkomme zeigt das rezessive Merkmal → beide Eltern tragen das rezessive Allel.
 * 3. Testverpaarung mit einem bekannt reinerbig-rezessiven Partner: Die Merkmale der Kinder
 *    zeigen die weitergegebenen Allele. Ohne Gegenbeweis ab 3 Kindern „wahrscheinlich reinerbig“.
 */
export function zuchtnotizbuch(stand: Spielstand): Zuchtnotizbuch {
  let da = NOTIZBUECHER.get(stand);
  if (!da) NOTIZBUECHER.set(stand, (da = erschliesse(stand)));
  return da;
}

function erschliesse(stand: Spielstand): Zuchtnotizbuch {
  const tiere = Object.values(stand.drachen);
  const sichtbar = new Map(tiere.map((t) => [t.id, sichtbareAllele(t.genom)]));
  const kinder = new Map<string, Drache[]>();
  for (const t of tiere) {
    for (const e of [t.mutter, t.vater]) if (e) kinder.set(e, [...(kinder.get(e) ?? []), t]);
  }
  const direkt = new Map(tiere.map((t) => [t.id, direktBekannt(stand, t)]));
  const ergebnis: Record<string, Record<LocusId, BekannterGenotyp>> = {};
  const setze = (id: string, locus: LocusId, g: Omit<BekannterGenotyp, 'auspraegung' | 'auspraegungArt'>) => {
    (ergebnis[id] ??= {})[locus] = mitAuspraegung(stand.drachen[id]!.genom, locus, g);
  };

  for (const locus of NOTIZBUCH_LOCI) {
    const def = locusDef(locus);
    const e = erbweise(def);
    if (e.art !== 'dominanz') continue;
    const rezessiv = e.raenge.at(-1)!;
    if (rezessiv.length !== 1) continue;
    const r = rezessiv[0]!;
    const zeigt = (id: string) => sichtbar.get(id)?.[locus] ?? [];
    const sicherReinerbigRezessiv = (id: string | null) => {
      if (!id) return false;
      const g = direkt.get(id)?.[locus] ?? ergebnis[id]?.[locus];
      return g !== undefined && g.sicherheit === 1 && g.allele.length === 2 && g.allele.every((a) => a === r);
    };

    for (const t of tiere) {
      const ex = zeigt(t.id);
      if (ex.length === 2) setze(t.id, locus, { allele: ex, quelle: 'erschlossen', sicherheit: 1, grund: 'beide Allele sind sichtbar' });
      else if (ex[0] === r) setze(t.id, locus, { allele: [r, r], quelle: 'erschlossen', sicherheit: 1, grund: 'das rezessive Merkmal ist sichtbar' });
    }
    for (let runde = 0; runde < 3; runde++) {
      for (const t of tiere) {
        if (ergebnis[t.id]?.[locus]?.sicherheit === 1) continue;
        const x = zeigt(t.id)[0];
        if (x === undefined) continue;
        const nachkommen = kinder.get(t.id) ?? [];
        if (nachkommen.some((k) => zeigt(k.id).length === 1 && zeigt(k.id)[0] === r)) {
          setze(t.id, locus, { allele: [x, r], quelle: 'erschlossen', sicherheit: 1, grund: 'ein Nachkomme zeigt das rezessive Merkmal' });
          continue;
        }
        const test = nachkommen.filter((k) => sicherReinerbigRezessiv(k.mutter === t.id ? k.vater : k.mutter));
        const weitergegeben = new Set(test.flatMap((k) => zeigt(k.id)));
        const anderes = [...weitergegeben].find((a) => a !== x);
        if (anderes !== undefined) {
          setze(t.id, locus, { allele: [x, anderes], quelle: 'erschlossen', sicherheit: 1, grund: 'Testverpaarung' });
        } else if (test.length >= 3) {
          setze(t.id, locus, {
            allele: [x, x], quelle: 'erschlossen', sicherheit: 1 - 0.5 ** test.length,
            grund: `Testverpaarung mit ${test.length} Nachkommen ohne rezessives Merkmal`,
          });
        }
      }
    }
  }
  return ergebnis;
}

/** Alles, was der Spieler über den Genotyp eines Tieres weiß (Gerät > Zertifikat > Notizbuch; sicherer gewinnt). */
export function bekannteGenotypen(
  stand: Spielstand,
  drachenId: string,
  notizbuch: Readonly<Record<string, Readonly<Record<LocusId, BekannterGenotyp>>>> = zuchtnotizbuch(stand),
): Record<LocusId, BekannterGenotyp> {
  const ergebnis: Record<LocusId, BekannterGenotyp> = { ...(notizbuch[drachenId] ?? {}) };
  for (const [locus, g] of Object.entries(direktBekannt(stand, drache(stand, drachenId)))) {
    if (!ergebnis[locus] || g.sicherheit >= ergebnis[locus]!.sicherheit) ergebnis[locus] = g;
  }
  return ergebnis;
}

// ---------------------------------------------------------------- Sichtbare Info

export type WertAnzeige =
  | { readonly art: 'stufe'; readonly stufe: 1 | 2 | 3 | 4 | 5; readonly text: string }
  | { readonly art: 'spanne'; readonly von: number; readonly bis: number }
  | { readonly art: 'exakt'; readonly wert: number };

export type TraegerAnzeige =
  | { readonly art: 'unbekannt' }
  | { readonly art: 'exakt'; readonly status: 'frei' | 'traeger' | 'krank' }
  | { readonly art: 'spanne'; readonly von: number; readonly bis: number }
  | { readonly art: 'zertifikat'; readonly status: 'frei' };

const STUFEN_TEXT = ['sehr schwach', 'schwach', 'mittel', 'stark', 'sehr stark'] as const;

const REFERENZ_POTENZIAL = new Map<ArtId, ReturnType<typeof berechnePotenzial>>();
function referenzPotenzial(art: ArtId): ReturnType<typeof berechnePotenzial> {
  let p = REFERENZ_POTENZIAL.get(art);
  if (!p) REFERENZ_POTENZIAL.set(art, (p = berechnePotenzial(erzeugeReferenztier(art).genom)));
  return p;
}

/**
 * Artmaß der Leistungsattribute: Potenzial des typischen Vertreters (`erzeugeReferenztier`) je Art, nach Artanteilen gewichtet und gerundet.
 * Anteile von Arten ohne Gen-Cluster zählen nicht; ohne jede bekannte Art `null`.
 */
export function artmass(anteile: Artanteile): Record<Leistungsattribut, number> | null {
  const teile = (Object.entries(anteile) as [string, number | undefined][])
    .filter((e): e is [ArtId, number] => e[0] in ARTEN && (e[1] ?? 0) > 0);
  const summe = teile.reduce((x, [, a]) => x + a, 0);
  if (summe <= 0) return null;
  return Object.fromEntries(LEISTUNGSATTRIBUTE.map((k) => [
    k, Math.round(teile.reduce((x, [art, a]) => x + referenzPotenzial(art)[k] * a, 0) / summe),
  ])) as Record<Leistungsattribut, number>;
}

export function fuenfStufen(wert: number): WertAnzeige {
  const stufe = Math.min(5, Math.max(1, Math.floor(wert / 20) + 1)) as 1 | 2 | 3 | 4 | 5;
  return { art: 'stufe', stufe, text: STUFEN_TEXT[stufe - 1]! };
}

/** Spanne eines Wissenschaftlers: feste Lage je Tier und Attribut, damit sie sich nicht bei jedem Blick ändert. */
function spanne(stand: Spielstand, schluessel: string, wert: number, breite: number): WertAnzeige {
  const versatz = Math.floor(festerWert(stand.zufall.seed, schluessel) * (breite + 1));
  const von = Math.max(0, Math.min(100 - breite, wert - versatz));
  return { art: 'spanne', von, bis: von + breite };
}

export interface Verweis {
  readonly id: string;
  readonly name: string;
}

export interface BindungsAnzeige {
  /** Gerundeter Wert 0–100. */
  readonly wert: number;
  readonly stufe: Bindungsstufe;
  readonly name: string;
  /** Untergrenze der nächsten Stufe oder `null` bei Seelenband. */
  readonly naechsteStufeAb: number | null;
}

export interface EigenheitAnzeige {
  readonly id: EigenheitId;
  readonly name: string;
  readonly beschreibung: string;
  /** `null` bei rein charmanten Eigenheiten. */
  readonly wirkung: string | null;
}

export interface SichtbareInfo {
  readonly id: string;
  readonly name: string;
  readonly rufname: string;
  /** Aktiver Beiname aus einem Abenteuer in seiner Geschlechtsform (ADR 0032), sonst `null`. */
  readonly beiname: string | null;
  /** Kennung des aktiven Beinamens, sonst `null`. */
  readonly beinameId: BeinameId | null;
  /** Alle verdienten Beinamen dieses Drachen in seiner Geschlechtsform. */
  readonly beinamen: readonly { readonly id: BeinameId; readonly name: string }[];
  /** Unbenannte Schlüpflinge brauchen noch einen Namen (`benenneDrache`). */
  readonly benannt: boolean;
  readonly kennzeichen: string;
  readonly status: Drache['status'];
  /** Wo der Drache wohnt; `halter` für Nachzucht bei Haltern, sonst (verkauft, verabschiedet, fremd) `null`. */
  readonly ort: Wohnort | 'halter' | null;
  /** Nachzucht bei einem Halter: wer, wo, seit wann; eingetragen im Zuchtbuch? */
  readonly halter: { readonly id: string; readonly name: string; readonly ort: string; readonly seit: number; readonly eingetragen: boolean } | null;
  /** Seltenes Ereignis aus dem Ei (sichtbar am Drachen). */
  readonly besonderheit: EiBesonderheit | null;
  readonly geschlecht: Drache['geschlecht'];
  readonly lebensphase: Lebensphase;
  readonly lebensabschnitt: Lebensabschnitt;
  readonly alterWochen: number;
  readonly alterJahre: number;
  readonly zuchtreif: boolean;
  /** Weibchen in der Legepause: erste Woche, in der sie wieder legen kann; sonst `null`. */
  readonly legepauseBis: number | null;
  /** Art, Hybrid oder „Mischling“ (`artBezeichnung`). */
  readonly art: string;
  /** Mischung eines Mischlings oder Hybrids („Wyvern × Lindwurm“), `null` bei einer Art (`artMischung`). */
  readonly mischung: string | null;
  readonly artanteile: Artanteile;
  readonly eltern: { readonly mutter: Verweis | null; readonly vater: Verweis | null };
  /** [Mutter der Mutter, Vater der Mutter, Mutter des Vaters, Vater des Vaters] */
  readonly grosseltern: readonly (Verweis | null)[];
  readonly inzucht: number;
  readonly aussehen: Aussehen;
  readonly attribute: Readonly<Record<Leistungsattribut | 'glanz' | 'symmetrie' | 'praesentation', WertAnzeige>>;
  /** Genetisches Potenzial der Leistungsattribute (0–100) – nur mit Knochenleuchte (bzw. früherem Befund). */
  readonly potenzial: Readonly<Record<Leistungsattribut, number>> | null;
  /**
   * Artmaß (`artmass`): was ein typischer, voll ausgebildeter Vertreter der Art erreicht, bei Mischlingen nach
   * Artanteilen gemittelt, für die Leistungsattribute. Allgemeines Wissen, darum immer sichtbar.
   */
  readonly artmass: Readonly<Record<Leistungsattribut, number>> | null;
  readonly wesen: Readonly<Record<'mut' | 'aggression' | 'gelassenheit' | 'ehrgeiz' | 'intelligenz', WertAnzeige>>;
  readonly zucht: Readonly<Record<'fruchtbarkeit' | 'gelegegroesse' | 'lebensdauer' | 'brutpflege', WertAnzeige>>;
  readonly bindung: BindungsAnzeige;
  readonly stimmung: { readonly stufe: Stimmung; readonly name: string };
  /** Erfahrung je Disziplin (0–100, gerundet). */
  readonly erfahrung: Readonly<Record<Disziplin, number>>;
  /** Nur aufgedeckte Eigenheiten; `unbekannt` zählt die übrigen. Vor dem Halbstarken stehen sie noch nicht fest. */
  readonly eigenheiten: { readonly bekannt: readonly EigenheitAnzeige[]; readonly unbekannt: number; readonly festgelegt: boolean };
  /** Aufgedeckte Vorlieben; `null` = noch unbekannt. */
  readonly vorlieben: {
    readonly lieblingsfutter: FutterId | null;
    readonly abneigung: FutterId | null;
    readonly beschaeftigung: Beschaeftigung | null;
    readonly unbekannt: number;
  };
  readonly lebensbuch: readonly LebensbuchEintrag[];
  /** Hort: gesammelte Andenken für die Box in drei sichtbaren Größen, ohne Spielregeln. */
  readonly hort: HortInfo;
  readonly zustand: {
    readonly erschoepft: boolean;
    readonly erschoepfungStufe: 'frisch' | 'muede' | 'erschoepft';
    readonly uebergewicht: boolean;
    readonly endgroesseGemindert: boolean;
    /** Glänzt durch ein Vorhaben gerade mehr, als Futter und Pflege schaffen. */
    readonly hochglanz: boolean;
  };
  /** Ausgeprägte Erbkrankheiten sind sichtbar (Symptome). */
  readonly erkrankungen: readonly ErbkrankheitId[];
  readonly traeger: Readonly<Record<ErbkrankheitId, TraegerAnzeige>>;
  /** Bekannte Genotypen; nicht aufgeführte Loci sind unbekannt („?“). */
  readonly genotyp: Readonly<Record<LocusId, BekannterGenotyp>>;
  readonly zertifikate: readonly Zertifikat[];
  readonly titel: readonly string[];
  readonly ergebnisse: readonly StartErgebnis[];
  /** Pokale und Rosetten (Plätze 1–3) für die Boxtür. */
  readonly pokale: readonly Pokal[];
  readonly plan: { readonly id: string; readonly name: string; readonly standard: boolean } | null;
  /** Techniken (ADR 0013): gelernte und begonnene, mit Fortschritt (Tage von `TECHNIK.tage`) und Anwendungsfall. */
  readonly techniken: readonly { readonly id: string; readonly name: string; readonly anwendungText: string; readonly fortschritt: number; readonly gelernt: boolean }[];
  /** Name des laufenden Vorhabens der Jahreszeit, wenn es diesem Drachen gilt, sonst `null`. */
  readonly vorhaben: string | null;
  /** Ab „Verbunden“, erwachsen und flugfähig: Der Züchter kann ihn reiten (weitere Ausflugsziele). */
  readonly reitbar: boolean;
  /** Ab „Seelenband“: begleitet den Züchter auf dem Hof (Gestütsübersicht). */
  readonly begleiter: boolean;
  readonly quellen: { readonly attribute: 'auge' | 'messung' | 'schaetzung'; readonly traeger: 'keine' | 'messung' | 'schaetzung' };
}

/** Was der Spieler über einen Drachen sieht – gefiltert nach Geräten, Wissenschaftlern und Notizbuch. */
export function sichtbareInfo(
  stand: Spielstand,
  drachenId: string,
  /** Optional vorab berechnet (`zuchtnotizbuch(stand)`), wenn viele Tiere angezeigt werden. */
  notizbuch: Readonly<Record<string, Readonly<Record<LocusId, BekannterGenotyp>>>> = zuchtnotizbuch(stand),
): SichtbareInfo {
  const d = drache(stand, drachenId);
  const ph = phaenotypVon(d);
  const phase = lebensphase(d, stand.woche, ph);
  const eigen = istEigen(d);
  const verweis = (id: string | null): Verweis | null => (id ? { id, name: stand.drachen[id]?.name ?? id } : null);
  const eltern = (id: string | null) => (id ? stand.drachen[id] : undefined);
  const m = eltern(d.mutter);
  const v = eltern(d.vater);

  // Attribute: Messstand bzw. Talentspäher; sonst fünf Stufen.
  const messung = eigen ? genauigkeit(stand, 'messstand') : null;
  const a = auspraegung(d, stand.woche, ph);
  const roh: Record<Leistungsattribut | 'glanz' | 'symmetrie' | 'praesentation', number> = {
    ...a, glanz: glanzAuspraegung(d, ph), symmetrie: symmetrieAuspraegung(d, ph), praesentation: Math.round(100 * d.praesentation),
  };
  const attribute = Object.fromEntries(Object.entries(roh).map(([k, wert]) => {
    if (!messung) return [k, fuenfStufen(wert)];
    if (messung.art === 'exakt') return [k, { art: 'exakt', wert }];
    return [k, spanne(stand, `${d.id}:${k}:${messung.stufe}`, wert, SPANNE_JE_STUFE[messung.stufe]!.attribut)];
  })) as Record<Leistungsattribut | 'glanz' | 'symmetrie' | 'praesentation', WertAnzeige>;

  // Erbkrankheiten: Trägerstatus über Blutprobenkasten bzw. Tierärztin, sonst nur Zertifikate.
  const blut = genauigkeit(stand, 'blutprobenkasten', d);
  const traeger = {} as Record<ErbkrankheitId, TraegerAnzeige>;
  for (const k of ERBKRANKHEITEN) {
    const krank = ph.erkrankungen.some((e) => e.id === k.id);
    const istTraeger = krank || ph.traeger.includes(k.id);
    if (blut?.art === 'exakt') traeger[k.id] = { art: 'exakt', status: krank ? 'krank' : istTraeger ? 'traeger' : 'frei' };
    else if (blut?.art === 'spanne') {
      const breite = SPANNE_JE_STUFE[blut.stufe]!.traeger;
      const f = festerWert(stand.zufall.seed, `${d.id}:${k.id}:${blut.stufe}`);
      const von = istTraeger ? 1 - breite - f * breite * 0.5 : f * breite * 0.5;
      traeger[k.id] = { art: 'spanne', von: Math.round(von * 100) / 100, bis: Math.round((von + breite) * 100) / 100 };
    } else if (d.zertifikate.some((z) => z.typ === 'frei' && z.krankheit === k.id)) traeger[k.id] = { art: 'zertifikat', status: 'frei' };
    else traeger[k.id] = { art: 'unbekannt' };
  }

  const p = ph.potenzial;
  const plan = eigen ? planVon(stand, d, phase) : null;
  const stufe = bindungsstufeDef(d.bindung);
  const naechste = BINDUNGSSTUFEN.find((x) => x.ab > stufe.ab);
  const u = eigen ? unterbringung(stand) : null;
  const ort: SichtbareInfo['ort'] = d.status === 'halter' ? 'halter' : u ? wohnortVon(d, phase, u) : null;
  const halterDef = d.beiHalter ? HALTER.find((h) => h.id === d.beiHalter!.id) : undefined;
  const potenzialBekannt = genauigkeit(stand, 'knochenleuchte', d) !== null;
  const legepauseBis = d.geschlecht === 'weiblich' && d.letztesGelege !== null && stand.woche - d.letztesGelege < BRUT.legepause
    ? d.letztesGelege + BRUT.legepause : null;
  const vorlieben = d.vorlieben;
  return {
    id: d.id,
    name: d.name,
    rufname: d.rufname,
    beiname: beinameVon(d),
    beinameId: d.beiname ?? null,
    beinamen: beinamenIdsVon(d).map((id) => ({ id, name: beinameDef(id)[d.geschlecht] })),
    benannt: d.benannt,
    kennzeichen: d.kennzeichen,
    status: d.status,
    ort,
    halter: d.status === 'halter' && d.beiHalter ? {
      id: d.beiHalter.id, name: halterDef?.name ?? d.beiHalter.id, ort: halterDef?.ort ?? '', seit: d.beiHalter.seit,
      eingetragen: stand.zucht.zuchtbuch.includes(d.id),
    } : null,
    besonderheit: d.besonderheit ?? null,
    geschlecht: d.geschlecht,
    lebensphase: phase,
    lebensabschnitt: lebensabschnitt(d, stand.woche, ph),
    alterWochen: alterInWochen(d, stand.woche),
    alterJahre: Math.floor(alterInWochen(d, stand.woche) / WOCHEN_JE_JAHR),
    zuchtreif: istZuchtreif(d, stand.woche),
    legepauseBis,
    art: artBezeichnung(d.artanteile),
    mischung: artMischung(d.artanteile),
    artanteile: d.artanteile,
    eltern: { mutter: verweis(d.mutter), vater: verweis(d.vater) },
    grosseltern: [verweis(m?.mutter ?? null), verweis(m?.vater ?? null), verweis(v?.mutter ?? null), verweis(v?.vater ?? null)],
    inzucht: erzeugeVerwandtschaftsrechner(stand.stammbaum).inzucht(d.id),
    aussehen: aussehenVon(d, stand.woche, ph),
    attribute,
    potenzial: potenzialBekannt ? Object.fromEntries(LEISTUNGSATTRIBUTE.map((x) => [x, p[x]])) as Record<Leistungsattribut, number> : null,
    artmass: artmass(d.artanteile),
    wesen: {
      mut: fuenfStufen(p.mut), aggression: fuenfStufen(p.aggression), gelassenheit: fuenfStufen(p.gelassenheit),
      ehrgeiz: fuenfStufen(p.ehrgeiz), intelligenz: fuenfStufen(p.intelligenz),
    },
    zucht: {
      fruchtbarkeit: fuenfStufen(p.fruchtbarkeit), gelegegroesse: fuenfStufen(p.gelegegroesse),
      lebensdauer: fuenfStufen(p.lebensdauer), brutpflege: fuenfStufen(p.brutpflege),
    },
    bindung: { wert: Math.round(d.bindung), stufe: stufe.stufe, name: stufe.name, naechsteStufeAb: naechste?.ab ?? null },
    stimmung: { stufe: d.stimmung, name: stimmungDef(d.stimmung).name },
    erfahrung: jeDisziplin((x) => Math.round(d.erfahrung[x])),
    eigenheiten: {
      bekannt: d.eigenheiten.filter((e) => e.aufgedeckt).map((e) => {
        const def = EIGENHEITEN[e.id];
        return { id: e.id, name: def.name, beschreibung: def.beschreibung, wirkung: def.wirkung };
      }),
      unbekannt: d.eigenheiten.filter((e) => !e.aufgedeckt).length,
      festgelegt: d.eigenheiten.length > 0,
    },
    vorlieben: {
      lieblingsfutter: vorlieben.aufgedeckt.lieblingsfutter ? vorlieben.lieblingsfutter : null,
      abneigung: vorlieben.aufgedeckt.abneigung ? vorlieben.abneigung : null,
      beschaeftigung: vorlieben.aufgedeckt.beschaeftigung ? vorlieben.beschaeftigung : null,
      unbekannt: Object.values(vorlieben.aufgedeckt).filter((x) => !x).length,
    },
    lebensbuch: d.lebensbuch,
    hort: hortInfo(d),
    zustand: {
      erschoepft: d.erschoepfung >= AUFZUCHT.erschoepfungSichtbar,
      erschoepfungStufe: d.erschoepfung >= AUFZUCHT.erschoepfungHoch ? 'erschoepft' : d.erschoepfung >= AUFZUCHT.erschoepfungSichtbar ? 'muede' : 'frisch',
      uebergewicht: d.uebergewicht >= 0.3,
      endgroesseGemindert: d.endgroesse < 0.97,
      hochglanz: d.glanz > 1,
    },
    erkrankungen: ph.erkrankungen.map((e) => e.id),
    traeger,
    genotyp: bekannteGenotypen(stand, d.id, notizbuch),
    zertifikate: d.zertifikate,
    titel: d.titel.map(titelName),
    ergebnisse: stand.wettbewerb.ergebnisse.filter((e) => e.drachenId === d.id),
    pokale: pokale(stand, d.id),
    plan: plan ? { id: plan.id, name: plan.name, standard: d.planId === null } : null,
    techniken: Object.entries(d.techniken ?? {}).filter(([id, t]) => t > 0 && TECHNIKEN[id]).map(([id, t]) => ({
      id, name: TECHNIKEN[id]!.name, anwendungText: TECHNIKEN[id]!.anwendungText, fortschritt: Math.min(TECHNIK.tage, t), gelernt: t >= TECHNIK.tage,
    })),
    vorhaben: eigen ? vorhabenFuer(stand, d.id) : null,
    reitbar: eigen && reitGrund(d, stand.woche) === null,
    begleiter: eigen && stufe.stufe === 'seelenband',
    quellen: {
      attribute: !messung ? 'auge' : messung.art === 'exakt' ? 'messung' : 'schaetzung',
      traeger: !blut ? 'keine' : blut.art === 'exakt' ? 'messung' : 'schaetzung',
    },
  };
}

// ---------------------------------------------------------------- Prognose

export interface LocusPrognose {
  readonly locus: LocusId;
  readonly name: string;
  /**
   * Nur additive Loci (Mengengene), sonst `null`: Welche Anlagen jeder Elternteil weitergeben kann, in Worten.
   * Statt einer Ausprägung, denn dort zählt erst die Summe vieler Gene.
   */
  readonly anlagen: ElternAnlagen | null;
  /**
   * Ausprägungen (nur Mendel-, Element- und Parameter-Loci, sonst leer); verdeckte Anlagen mit „verdeckt: …“, wenn das verdeckende
   * Gen bei beiden Eltern bekannt ist (Flügelform bei flügellosen Kindern).
   */
  readonly phaenotypen: readonly { readonly auspraegung: string; readonly anteil: number }[];
  /** Mindestens ein Elterngenotyp ist nur „wahrscheinlich“ erschlossen. */
  readonly unsicher: boolean;
}

export interface ElternAnlagen {
  /** Namen der verschiedenen Allele der Mutter (eines, wenn sie reinerbig ist). */
  readonly mutter: readonly string[];
  readonly vater: readonly string[];
  /** Z-gebundenes Gen einer ZW-Mutter: Töchter bekommen von ihr nichts. */
  readonly mutterNurSoehne: boolean;
}

/** Anteile der Kinder nach Kopien des Ideal-Allels; zusammen 1. */
export interface KopienAnteile {
  readonly doppelt: number;
  readonly einfach: number;
  readonly ohne: number;
}

/**
 * Aussicht eines Paares auf ein Ideal-Allel. Bei Z-gebundenen Genen einer ZW-Mutter getrennt nach Geschlecht: Töchter
 * haben nur ein Z, dort wirkt ein einzelnes Ideal-Gen voll. Söhne und Töchter summieren sich je für sich zu 1.
 */
export type ZuchtzielAussicht =
  | ({ readonly art: 'alle' } & KopienAnteile)
  | {
    readonly art: 'nachGeschlecht';
    readonly soehne: KopienAnteile;
    readonly toechter: { readonly voll: number; readonly ohne: number };
  };

export interface ZuchtzielPrognose extends Zuchtziel {
  /** `null` = das Gen ist bei mindestens einem Elternteil unbekannt. */
  readonly aussicht: ZuchtzielAussicht | null;
  /** Mindestens ein Elterngenotyp ist nur „wahrscheinlich“ erschlossen. */
  readonly unsicher: boolean;
}

export interface Prognose {
  /** Artanteile der Kinder; danach richtet sich ihr Standard. */
  readonly artanteile: Artanteile;
  /** Zuchtziele des Standards der Kinder; leer, wenn sie keinen haben (Mischlinge). */
  readonly zuchtziele: readonly ZuchtzielPrognose[];
  readonly inzucht: number;
  readonly kreuzbarkeit: Kreuzbarkeit;
  readonly loci: readonly LocusPrognose[];
  /** Loci, die bei mindestens einem Elternteil unbekannt sind („?“). */
  readonly unbekannteLoci: readonly LocusId[];
}

/** Loci, für die der Erbfolge-Abakus rechnet (sobald sie bei beiden Eltern bekannt sind). */
export const PROGNOSE_LOCI: readonly LocusId[] = [
  ...new Set<LocusId>([...Object.values(GERAET_LOCI).flatMap((l) => l ?? []), ...NOTIZBUCH_LOCI]),
];

/**
 * Prognose für eine Verpaarung (Erbfolge-Abakus) – rechnet nur mit bekannten Genen. Der Vater kann auch ein
 * eingetragenes Halter-Männchen (Rückdeckung) oder ein Deckrüde aus dem Deckkatalog sein.
 */
export function prognose(stand0: Spielstand, mutterId: string, vaterId: string): Prognose {
  if (!hatGeraet(stand0, 'erbfolgeAbakus')) throw new Spielfehler('keinAbakus', 'Dafür fehlt dir der Erbfolge-Abakus.');
  const stand = mitPartner(stand0, vaterId);
  const m = drache(stand, mutterId);
  const v = drache(stand, vaterId);
  const notizbuch = zuchtnotizbuch(stand);
  const bm = bekannteGenotypen(stand, mutterId, notizbuch);
  const bv = bekannteGenotypen(stand, vaterId, notizbuch);
  const loci: LocusPrognose[] = [];
  const unbekannteLoci: LocusId[] = [];
  const zmutterW = m.genom.gonosomen[0] === 'W';
  for (const locus of PROGNOSE_LOCI) {
    const gm = bm[locus];
    const gv = bv[locus];
    if (!gm || !gv) {
      unbekannteLoci.push(locus);
      continue;
    }
    loci.push(locusPrognose(locus, gm, gv, zmutterW, verdecktAnteil(locus, bm, bv, zmutterW)));
  }
  for (const l of GEN_KATALOG.loci) if (!PROGNOSE_LOCI.includes(l.id) && !l.verdeckt) unbekannteLoci.push(l.id);
  const artanteile = artanteileNachwuchs(m.artanteile, v.artanteile);
  return {
    artanteile,
    zuchtziele: zuchtzieleVon(standardArtVon(artanteile)).map((z) => {
      const gm = bm[z.locus];
      const gv = bv[z.locus];
      return gm && gv
        ? { ...z, aussicht: zuchtzielAussicht(z, gm, gv, zmutterW), unsicher: istUnsicher(gm, gv) }
        : { ...z, aussicht: null, unsicher: false };
    }),
    inzucht: erwarteteInzucht(stand.stammbaum, mutterId, vaterId),
    kreuzbarkeit: kreuzbarkeit(m.artanteile, v.artanteile),
    loci,
    unbekannteLoci,
  };
}

/** Genotypen der Nachkommen an einem Locus mit ihrem Anteil (bei Z-Loci einer ZW-Mutter Töchter hemizygot). */
function nachkommenGenotypen(locus: LocusId, gm: BekannterGenotyp, gv: BekannterGenotyp, mutterZW: boolean): { allele: AllelId[]; hemizygot: boolean; anteil: number }[] {
  const zLocus = locusDef(locus).chromosom === 'Z';
  // Keimzellen der Mutter: bei Z-Loci einer ZW-Mutter Z oder W.
  const eizellen: [AllelId | 'W', number][] = zLocus && mutterZW
    ? [[gm.allele[0]!, 0.5], ['W', 0.5]]
    : [[gm.allele[0]!, 0.5], [gm.allele[1] ?? gm.allele[0]!, 0.5]];
  const samen: [AllelId, number][] = [[gv.allele[0]!, 0.5], [gv.allele[1] ?? gv.allele[0]!, 0.5]];
  return eizellen.flatMap(([e, pe]) => samen.map(([s, ps]) => (
    e === 'W' ? { allele: [s], hemizygot: true, anteil: pe * ps } : { allele: [e, s].sort(), hemizygot: false, anteil: pe * ps })));
}

const istUnsicher = (gm: BekannterGenotyp, gv: BekannterGenotyp): boolean => gm.sicherheit < 1 || gv.sicherheit < 1;

function zuchtzielAussicht(z: Zuchtziel, gm: BekannterGenotyp, gv: BekannterGenotyp, mutterZW: boolean): ZuchtzielAussicht {
  const kinder = nachkommenGenotypen(z.locus, gm, gv, mutterZW);
  /** Anteil mit `n` Ideal-Allelen unter den Kindern mit einem (hemizygot) bzw. zwei Allelen. */
  const anteil = (hemizygot: boolean, n: number): number => {
    const gruppe = kinder.filter((k) => k.hemizygot === hemizygot);
    const summe = (liste: typeof kinder) => liste.reduce((x, k) => x + k.anteil, 0);
    return summe(gruppe.filter((k) => k.allele.filter((a) => a === z.ideal).length === n)) / summe(gruppe);
  };
  const kopien: KopienAnteile = { doppelt: anteil(false, 2), einfach: anteil(false, 1), ohne: anteil(false, 0) };
  return kinder.some((k) => k.hemizygot)
    ? { art: 'nachGeschlecht', soehne: kopien, toechter: { voll: anteil(true, 1), ohne: anteil(true, 0) } }
    : { art: 'alle', ...kopien };
}

/**
 * Anteil der Nachkommen, bei denen ein Gen durch Epistasie verdeckt ist (Flügelform bei flügellosen Kindern), wenn das
 * verdeckende Gen bei beiden Eltern bekannt ist; sonst `null`. Die Kopplung beider Gene bleibt unberücksichtigt.
 */
function verdecktAnteil(
  locus: LocusId, bm: Readonly<Record<LocusId, BekannterGenotyp>>, bv: Readonly<Record<LocusId, BekannterGenotyp>>, mutterZW: boolean,
): number | null {
  const e = locusDef(locus).epistasie;
  if (!e || !bm[e.locus] || !bv[e.locus]) return null;
  return nachkommenGenotypen(e.locus, bm[e.locus]!, bv[e.locus]!, mutterZW)
    .filter((k) => k.allele.every((a) => a === e.allel)).reduce((summe, k) => summe + k.anteil, 0);
}

function locusPrognose(locus: LocusId, gm: BekannterGenotyp, gv: BekannterGenotyp, mutterZW: boolean, verdeckt: number | null): LocusPrognose {
  const def = locusDef(locus);
  const phaenotypen = new Map<string, number>();
  const zaehle = (text: string | null, anteil: number) => {
    if (text && anteil > 0) phaenotypen.set(text, (phaenotypen.get(text) ?? 0) + anteil);
  };
  for (const k of nachkommenGenotypen(locus, gm, gv, mutterZW)) {
    zaehle(phaenotypLabel(locus, k.allele), k.anteil * (1 - (verdeckt ?? 0)));
    zaehle(phaenotypLabel(locus, k.allele, true), k.anteil * (verdeckt ?? 0));
  }
  /** Verschiedene Anlagen, die schwächste zuerst. */
  const namen = (g: BekannterGenotyp) => [...new Set(g.allele)].map((a) => allelDef(locus, a)).sort((a, b) => (a.wert ?? 0) - (b.wert ?? 0)).map((a) => a.name);
  return {
    locus,
    name: def.name,
    anlagen: def.art === 'additiv'
      ? { mutter: namen(gm), vater: namen(gv), mutterNurSoehne: def.chromosom === 'Z' && mutterZW } : null,
    phaenotypen: [...phaenotypen.entries()].map(([auspraegung, anteil]) => ({ auspraegung, anteil })).sort((a, b) => b.anteil - a.anteil),
    unsicher: istUnsicher(gm, gv),
  };
}

/**
 * Ausprägung eines Genotyps in Worten: Mendel-Loci nach Dominanz, Element-Loci mit Hybrid, Parameter-Loci
 * („Bernstein“ bzw. „zwischen Bernstein und Zitrin“); additive Loci `null`.
 */
export function phaenotypLabel(locus: LocusId, allele: readonly AllelId[], verdeckt = false): string | null {
  const text = auspraegungText(locus, allele);
  return verdeckt && text ? `verdeckt: ${text}` : text;
}

/**
 * Ist ein Locus in diesem Genom durch Epistasie verdeckt? Beim Lindwurm (Flügelanlage `w/w`) sind es Spannweite und
 * Flügelform: Das Tier zeigt sie nicht, gibt sie aber weiter. Der Skelettspiegel liest sie trotzdem.
 */
export function verdecktIm(genom: Genom, locus: LocusId): boolean {
  const e = locusDef(locus).epistasie;
  return e !== undefined && genotyp(genom, e.locus).every((a) => a === e.allel);
}

/** Element in Worten: „Feuer“, „Magma“ oder bei zwei Elementen ohne Hybrid „Doppel Feuer/Wind“. */
export function elementName(e: { readonly element: ElementId | null; readonly elemente: readonly ElementId[] }): string {
  const name = (id: ElementId) => ELEMENTE.find((x) => x.id === id)?.name ?? id;
  return e.element ? name(e.element) : `Doppel ${e.elemente.map(name).join('/')}`;
}

function auspraegungText(locus: LocusId, allele: readonly AllelId[]): string | null {
  const def = locusDef(locus);
  if (def.art === 'element') {
    return elementName(elementAuspraegung(allele));
  }
  if (def.art === 'parameter') {
    const namen = [...new Set(allele.map((id) => def.allele.find((a) => a.id === id)?.name ?? id))];
    return namen.length === 1 ? namen[0]! : `zwischen ${namen.sort().join(' und ')}`;
  }
  if (def.art !== 'mendel') return null;
  if (def.mischerbigName && new Set(allele).size > 1) return def.mischerbigName;
  const defs = allele.map((id) => def.allele.find((a) => a.id === id)!);
  const hoechste = Math.max(...defs.map((a) => dominanzRang(def, a)));
  return [...new Set(defs.filter((a) => dominanzRang(def, a) === hoechste).map((a) => a.name))].sort().join(' + ');
}
