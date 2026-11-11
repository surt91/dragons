/**
 * Deckdienste (ADR 0012): Rückdeckung durch eingetragene Halter-Männchen und fremde Deckrüden aus dem Deckkatalog
 * des Verbands – beide ab dem ersten Jahr. Das Gelege liegt immer zu Hause.
 *
 * Der Deckkatalog bietet je Jahreszeit vier bis fünf Rüden aus den Arten des Slice, fest aus dem Weltsamen
 * (`stand.zufall.seed`, ohne den Zufallszustand zu verbrauchen). Sichtbar sind wie beim Händler nur Aussehen und
 * Zertifikate. Ein Rüde kommt erst in den Spielstand (Status `fremd`, Stammbaum), wenn er ein Gelege zeugt; für
 * Vorschau, Prognose und Inzuchtprüfung setzt `mitPartner` ihn vorübergehend ein.
 */
import type { Aussehen } from '../aussehen.ts';
import { trageEin } from '../abstammung.ts';
import type { Artanteile } from '../kreuzbarkeit.ts';
import type { ArtId } from '../daten/referenz-aussehen.ts';
import { artFrequenzen } from '../genetik/gruender.ts';
import { GEN_KATALOG } from '../genetik/katalog.ts';
import type { AllelId, LocusId } from '../genetik/typen.ts';
import { RIVALEN } from './daten/wettbewerb.ts';
import { IDEALSTANDARD } from './daten/standard.ts';
import { DECKKATALOG, RUECKDECKUNG } from './daten/zucht.ts';
import { erzeugeWildDrache } from './erzeugung.ts';
import {
  WOCHEN_JE_JAHR, absoluteWoche, alterInWochen, artBezeichnung, aussehenVon, festerZufall, hauptart, istZuchtreif, kalender,
  zufallsname,
} from './grundlagen.ts';
import { moeglicheZertifikate, qualitaet } from './markt.ts';
import { SLICE_ARTEN } from './standard.ts';
import type { Drache, Jahreszeit, Spielstand, Zertifikat } from './typen.ts';

const JAHRESZEITEN: readonly Jahreszeit[] = ['fruehling', 'sommer', 'herbst', 'winter'];
const KUERZEL: Readonly<Record<Jahreszeit, string>> = { fruehling: 'F', sommer: 'S', herbst: 'H', winter: 'W' };
const ID_MUSTER = /^K(\d+)([FSHW])(\d+)$/;

/** Schlüssel einer Jahreszeit, z. B. „J1-fruehling“ (Katalog und Grenzen je Jahreszeit). */
export function saisonVon(woche: number): string {
  const k = kalender(woche);
  return `J${k.jahr}-${k.jahreszeit}`;
}

/** Erste Woche einer Jahreszeit. */
function saisonBeginn(jahr: number, jahreszeit: Jahreszeit): number {
  return absoluteWoche(jahr, 1 + 6 * JAHRESZEITEN.indexOf(jahreszeit));
}

const CACHE = new Map<string, Drache>();

/** Häufigstes Allel einer Art an einem Locus. */
function wildtyp(art: ArtId, locus: LocusId): AllelId {
  const f = artFrequenzen(art, GEN_KATALOG.nachId[locus]!);
  return Object.entries(f).sort((a, b) => b[1] - a[1])[0]![0];
}

/** Ein Rüde des Katalogs – deterministisch aus Weltsamen, Jahr, Jahreszeit und Nummer. */
function erzeugeDeckrued(seed: number, jahr: number, jahreszeit: Jahreszeit, nr: number): Drache {
  const id = `K${jahr}${KUERZEL[jahreszeit]}${nr}`;
  const schluessel = `${seed}:${id}`;
  const vorhanden = CACHE.get(schluessel);
  if (vorhanden) return vorhanden;
  const z = festerZufall(seed, `deckrued:${id}`);
  const art = z.auswahl(SLICE_ARTEN);
  // Einige Ideal-Allele des Standards, reinerbig oder mischerbig.
  const ideal = Object.entries(IDEALSTANDARD[art]?.ideal ?? {});
  const genotypen: Record<LocusId, AllelId[]> = {};
  const reinerbig: [LocusId, AllelId][] = [];
  const anzahl = Math.min(ideal.length, z.ganzzahl(DECKKATALOG.idealAlleleMin, DECKKATALOG.idealAlleleMax));
  const offen = [...ideal];
  for (let i = 0; i < anzahl; i++) {
    const [locus, allel] = offen.splice(z.ganzzahl(0, offen.length - 1), 1)[0]!;
    const rein = z.chance(DECKKATALOG.reinerbigChance);
    genotypen[locus] = rein ? [allel, allel] : [allel, wildtyp(art, locus)];
    if (rein) reinerbig.push([locus, allel]);
  }
  const zuchten = RIVALEN.filter((r) => r.schwerpunkt === art);
  const zucht = z.auswahl(zuchten.length > 0 ? zuchten : RIVALEN).name;
  const rufname = zufallsname(z);
  const beginn = saisonBeginn(jahr, jahreszeit);
  let d = erzeugeWildDrache(art, z, {
    id, name: `${rufname} (${zucht})`, rufname, kennzeichen: `VB-${jahr}${KUERZEL[jahreszeit]}${nr}`,
    woche: beginn, alter: z.ganzzahl(DECKKATALOG.alterMin, DECKKATALOG.alterMax), herkunft: 'markt',
    geschlecht: 'maennlich', genotypen, bindung: 30, trainiert: DECKKATALOG.trainiert, erfahrung: z.ganzzahl(10, 40),
  });
  // Zertifikate: bevorzugt „reinerbig“ für ein Ideal-Allel, sonst wahre Zertifikate wie beim Händler.
  const n = z.ganzzahl(DECKKATALOG.zertifikateMin, DECKKATALOG.zertifikateMax);
  const zertifikate: Zertifikat[] = reinerbig.slice(0, n).map(([locus, allel]) => ({ typ: 'reinerbig', locus, allel }));
  const weitere = moeglicheZertifikate(d).filter((x) => !zertifikate.some((y) => JSON.stringify(y) === JSON.stringify(x)));
  while (zertifikate.length < n && weitere.length > 0) zertifikate.push(weitere.splice(z.ganzzahl(0, weitere.length - 1), 1)[0]!);
  d = { ...d, zertifikate, status: 'fremd', deckkatalog: `J${jahr}-${jahreszeit}`, lebensbuch: [{ woche: beginn, art: 'ankunft', text: `Deckrüde des Verbands aus ${zucht}.` }] };
  CACHE.set(schluessel, d);
  return d;
}

/** Rüden des Katalogs für eine Jahreszeit (Rohdaten; anzeigen nur über `deckkatalog`). */
export function deckruedenDerSaison(seed: number, woche: number): Drache[] {
  const k = kalender(woche);
  const z = festerZufall(seed, `deckkatalog:J${k.jahr}-${k.jahreszeit}`);
  const anzahl = z.ganzzahl(DECKKATALOG.ruedenMin, DECKKATALOG.ruedenMax);
  return Array.from({ length: anzahl }, (_, i) => erzeugeDeckrued(seed, k.jahr, k.jahreszeit, i + 1));
}

/** Rüde zu einer Katalog-ID (auch aus früheren Jahreszeiten), sonst `null`. */
export function deckruedAusKatalog(seed: number, id: string): Drache | null {
  const m = ID_MUSTER.exec(id);
  if (!m) return null;
  const jahreszeit = JAHRESZEITEN.find((j) => KUERZEL[j] === m[2]);
  const jahr = Number(m[1]);
  const nr = Number(m[3]);
  if (!jahreszeit || jahr < 1 || nr < 1) return null;
  const saison = deckruedenDerSaison(seed, saisonBeginn(jahr, jahreszeit));
  return saison.find((d) => d.id === id) ?? null;
}

/** Rüde des aktuellen Katalogs? */
export function istDeckrued(stand: Spielstand, id: string): boolean {
  return deckruedenDerSaison(stand.zufall.seed, stand.woche).some((d) => d.id === id);
}

/** Deckgebühr nach Güte: 80–250 Gold (`DECKKATALOG`). */
export function deckgebuehr(d: Drache, woche: number): number {
  const k = DECKKATALOG;
  const t = Math.min(1, Math.max(0, (qualitaet(d, woche) - k.gueteMin) / (k.gueteMax - k.gueteMin)));
  return Math.round((k.gebuehrMin + t * (k.gebuehrMax - k.gebuehrMin)) / 10) * 10;
}

/**
 * Spielstand mit dem Vater als Tier im Stammbaum: Deckrüden des Katalogs werden (nur für diese Abfrage) als fremde
 * Tiere eingesetzt. Für alle anderen IDs bleibt der Stand unverändert.
 */
export function mitPartner(stand: Spielstand, vaterId: string): Spielstand {
  if (stand.drachen[vaterId]) return stand;
  const d = deckruedAusKatalog(stand.zufall.seed, vaterId);
  if (!d) return stand;
  return { ...stand, drachen: { ...stand.drachen, [d.id]: d }, stammbaum: trageEin(stand.stammbaum, d.id) };
}

export type PartnerArt = 'eigen' | 'rueckdeckung' | 'deckrued';

/** Wer als Vater in Frage kommt: eigenes Männchen, Halter-Tier (Rückdeckung) oder Deckrüde. */
export function partnerArt(stand: Spielstand, vaterId: string): PartnerArt | null {
  const v = stand.drachen[vaterId];
  if (v && (v.status === 'stall' || v.status === 'ruhestand')) return 'eigen';
  if (v && v.status === 'halter') return 'rueckdeckung';
  if (istDeckrued(stand, vaterId)) return 'deckrued';
  return null;
}

/** Rückdeckungen mit Gelege im laufenden Spieljahr (für das ganze Gestüt). */
export function rueckdeckungenImJahr(stand: Spielstand): number {
  const jahr = kalender(stand.woche).jahr;
  return stand.zucht.deckakte.filter((a) => a.art === 'rueckdeckung' && kalender(a.woche).jahr === jahr).length;
}

/** Hat ein Deckrüde in dieser Jahreszeit schon ein Gelege gezeugt? */
export function deckruedGenutzt(stand: Spielstand, id: string): boolean {
  const saison = saisonVon(stand.woche);
  return stand.zucht.deckakte.some((a) => a.art === 'deckrued' && a.vater === id && saisonVon(a.woche) === saison);
}

/** Gebühr für eine Verpaarung mit diesem Vater (0 bei eigenen Tieren). */
export function partnerGebuehr(stand: Spielstand, vaterId: string): number {
  const art = partnerArt(stand, vaterId);
  if (art === 'rueckdeckung') return RUECKDECKUNG.gebuehr;
  if (art === 'deckrued') return deckgebuehr(deckruedAusKatalog(stand.zufall.seed, vaterId)!, stand.woche);
  return 0;
}

/** Prüft, ob ein Partner von außerhalb des Stalls decken darf (Rückdeckung bzw. Deckrüde); sonst der Grund. */
export function pruefePartner(stand: Spielstand, vaterId: string): string | null {
  const art = partnerArt(stand, vaterId);
  if (art === null) {
    const v = stand.drachen[vaterId];
    return v ? `${v.name} kann nicht decken.` : 'Diesen Deckrüden bietet der Verband in dieser Jahreszeit nicht an.';
  }
  if (art === 'eigen') return null;
  const gebuehr = partnerGebuehr(stand, vaterId);
  if (art === 'rueckdeckung') {
    const v = stand.drachen[vaterId]!;
    if (!stand.zucht.zuchtbuch.includes(v.id)) return `${v.rufname} ist nicht im Zuchtbuch eingetragen – nur eingetragene Halter-Tiere decken.`;
    if (v.geschlecht !== 'maennlich') return `${v.rufname} ist kein Männchen; Halter-Weibchen legen nicht für das Gestüt.`;
    if (!istZuchtreif(v, stand.woche)) return `${v.rufname} ist noch nicht zuchtreif (ab einem Jahr).`;
    if (rueckdeckungenImJahr(stand) >= RUECKDECKUNG.jeJahr) return `In diesem Jahr gab es schon ${RUECKDECKUNG.jeJahr} Rückdeckungen.`;
  } else if (deckruedGenutzt(stand, vaterId)) {
    return 'Dieser Deckrüde hat in dieser Jahreszeit schon gedeckt.';
  }
  if (stand.gestuet.geld < gebuehr) return `Für die Deckgebühr fehlen ${Math.ceil(gebuehr - stand.gestuet.geld)} Gold.`;
  return null;
}

/** Was man im Deckkatalog über einen Rüden sieht: Aussehen und Zertifikate, dazu Art, Alter, Herkunft und Gebühr. */
export interface DeckruedInfo {
  readonly id: string;
  readonly name: string;
  readonly rufname: string;
  /** Grobe Art (wie beim Händler), z. B. „Glutdrache“. */
  readonly art: string;
  /** Art als Kennung (Hauptart, ab 75 %), `null` bei Mischlingen. */
  readonly artId: ArtId | null;
  /** Artanteile (sichtbar wie beim Händler: Art bzw. Mischlingsgrad). */
  readonly artanteile: Artanteile;
  readonly alterWochen: number;
  readonly aussehen: Aussehen;
  readonly zertifikate: readonly Zertifikat[];
  readonly gebuehr: number;
  /** Hat in dieser Jahreszeit schon ein Gelege gezeugt. */
  readonly genutzt: boolean;
  /** Bis zu welcher Woche (ausschließlich) der Katalog gilt. */
  readonly bisWoche: number;
}

/** Deckkatalog der aktuellen Jahreszeit (ab dem ersten Jahr). */
export function deckkatalog(stand: Spielstand): DeckruedInfo[] {
  const k = kalender(stand.woche);
  const bis = saisonBeginn(k.jahr, k.jahreszeit) + WOCHEN_JE_JAHR / 4;
  return deckruedenDerSaison(stand.zufall.seed, stand.woche).map((d) => ({
    id: d.id, name: d.name, rufname: d.rufname, art: artBezeichnung(d.artanteile), artId: hauptart(d.artanteile), artanteile: d.artanteile,
    alterWochen: alterInWochen(d, stand.woche),
    aussehen: aussehenVon(d, stand.woche), zertifikate: d.zertifikate, gebuehr: deckgebuehr(d, stand.woche),
    genutzt: deckruedGenutzt(stand, d.id), bisWoche: bis,
  }));
}
