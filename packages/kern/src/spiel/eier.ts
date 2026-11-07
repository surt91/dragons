/**
 * Eier im Bruthaus: Aussehen der Schale („Eier lesen“, aufzucht.md) und was der Spieler über ein Ei weiß.
 * Ohne Gerät sieht man Eltern, Legewoche und die Schale; die Schierlampe zeigt ins Ei hinein:
 * Geschlecht (mit Umkehr-Prognose bei der Bruttemperatur), Vitalität bzw. Schlupfchance und Elementanlage.
 */
import type { EiAussehen, Hsl } from '../aussehen.ts';
import { ELEMENTE } from '../daten/elemente.ts';
import { ausgepraegteIds, kreismittel, locusAusdruck, werteLociAus } from '../genetik/ausdruck.ts';
import { elementAuspraegung } from '../genetik/element.ts';
import { genetischesGeschlecht } from '../genetik/genom.ts';
import type { ElementId } from '../genetik/typen.ts';
import { umkehrWahrscheinlichkeit } from '../genetik/vererbung.ts';
import { BRUT } from './daten/aufzucht.ts';
import { EI_FORM, EI_MUSTER, EI_SCHALE, EI_ZEICHNUNG } from './daten/eier.ts';
import { artBezeichnung, freieNester, idNummer, kapazitaet } from './grundlagen.ts';
import { type Ei, type Spielstand, Spielfehler } from './typen.ts';
import { schlupfchance } from './zucht.ts';

const r3 = (x: number) => Math.round(x * 1000) / 1000;
const begrenze = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** Schalenfarbe aus dem Element; Doppel-Elemente ohne Hybrid mischen beide Farben. */
function schalenfarbe(elemente: readonly ElementId[], element: ElementId | null): Hsl {
  if (element) return EI_SCHALE[element];
  const farben = elemente.map((e) => EI_SCHALE[e]);
  return {
    h: Math.round(kreismittel(farben.map((f) => f.h))),
    s: r3(farben.reduce((s, f) => s + f.s, 0) / farben.length),
    l: r3(farben.reduce((s, f) => s + f.l, 0) / farben.length),
  };
}

/**
 * Aussehen eines Eis – eine feste Funktion weniger Gene, damit man Eier „lesen“ lernen kann:
 * Element → Grundfarbe, Melanin → Helligkeit und Kontrast der Zeichnung, Mustertyp → Musterung
 * (Flecken → gesprenkelt, Streifen → gestreift, Netz → marmoriert), Art → Größe und Form,
 * Schillern → Glanz. Albino (a/a) verdeckt das Melanin wie beim Drachen: fast weiße, glatte Schale.
 */
export function eiAussehen(ei: Pick<Ei, 'genom' | 'artanteile' | 'musterSeed'>): EiAussehen {
  const ausdruck = werteLociAus(ei.genom);
  const element = elementAuspraegung(locusAusdruck(ausdruck, 'ELEM').allele.map((a) => a.id));
  const mel = locusAusdruck(ausdruck, 'MEL');
  const z = EI_ZEICHNUNG;

  let form = 0;
  let groesse = 0;
  let summe = 0;
  for (const [art, anteil] of Object.entries(ei.artanteile)) {
    const f = EI_FORM[art];
    if (!f || !anteil) continue;
    form += anteil * f.form;
    groesse += anteil * f.groesse;
    summe += anteil;
  }
  if (summe === 0) {
    form = 0.72;
    groesse = 55;
    summe = 1;
  }
  const schillern = locusAusdruck(ausdruck, 'IRI').werte.schillern ?? 0;
  const glanz = r3(begrenze(z.glanzBasis + z.glanzFaktor * schillern, 0, 1));
  const basis = { groesse: Math.round((groesse / summe) * 10) / 10, form: r3(form / summe), glanz, seed: ei.musterSeed };

  if (mel.maskiert) {
    return { schale: z.albinoSchale, zeichnung: z.albinoZeichnung, muster: 'glatt', kontrast: z.albinoKontrast, ...basis };
  }
  const schale = schalenfarbe(element.elemente, element.element);
  const helligkeit = mel.werte.helligkeit ?? 0;
  const zeichnung: Hsl = {
    h: Math.round((schale.h + z.tonVersatz + 360) % 360),
    s: r3(schale.s * z.saettigungFaktor),
    l: r3(begrenze(z.helligkeitBasis + z.helligkeitFaktor * helligkeit, z.helligkeitMin, z.helligkeitMax)),
  };
  const pat = ausgepraegteIds(locusAusdruck(ausdruck, 'PAT'))[0];
  return {
    schale,
    zeichnung,
    muster: (pat && EI_MUSTER[pat]) || 'glatt',
    kontrast: r3(begrenze(z.kontrastBasis - z.kontrastFaktor * helligkeit, z.kontrastMin, z.kontrastMax)),
    ...basis,
  };
}

// ---------------------------------------------------------------- Ei-Info

export interface SchierlampenBefund {
  /** Genetisches Geschlecht: ZW → Weibchen, ZZ → Männchen (kann bei Hitze umgekehrt werden). */
  readonly genetischesGeschlecht: 'weiblich' | 'maennlich';
  /** Temperatur der Prognose: im Nest die Bruttemperatur, sonst die aktuelle Einstellung. */
  readonly temperatur: number;
  /** Wahrscheinlichkeit, dass ein genetisches Männchen bei dieser Temperatur zum Weibchen wird. */
  readonly umkehrWahrscheinlichkeit: number;
  /** Wahrscheinlichkeit, dass ein Weibchen schlüpft. */
  readonly weibchenWahrscheinlichkeit: number;
  /** Vitalität (Schlupfchance ohne Temperatur und Brutpflege). */
  readonly vitalitaet: number;
  /** Schlupfchance bei dieser Temperatur, inklusive Brutpflege. */
  readonly schlupfchance: number;
  readonly element: { readonly element: ElementId | null; readonly elemente: readonly ElementId[]; readonly name: string };
}

export interface EiInfo {
  readonly id: string;
  readonly mutter: { readonly id: string; readonly name: string };
  readonly vater: { readonly id: string; readonly name: string };
  /** Grobe Art bzw. Mischlingsgrad (aus den Eltern). */
  readonly art: string;
  readonly gelegt: number;
  readonly zustand: Ei['zustand'];
  /** Gelagerte Eier: Woche, mit deren Beginn das Ei verdorben ist. */
  readonly verfaelltWoche: number | null;
  readonly brutBeginn: number | null;
  readonly schlupfWoche: number | null;
  readonly bruttemperatur: number | null;
  readonly brutpflege: number;
  readonly aussehen: EiAussehen;
  /** Nur mit Schierlampe. */
  readonly schierlampe: SchierlampenBefund | null;
}

function elementName(e: { element: ElementId | null; elemente: readonly ElementId[] }): string {
  const name = (id: ElementId) => ELEMENTE.find((x) => x.id === id)?.name ?? id;
  return e.element ? name(e.element) : `Doppel ${e.elemente.map(name).join('/')}`;
}

/** Was der Spieler über ein Ei weiß. */
export function eiInfo(stand: Spielstand, eiId: string): EiInfo {
  const e = stand.eier[eiId];
  if (!e) throw new Spielfehler('unbekanntesEi', `Ei ${eiId} gibt es nicht (mehr).`);
  let befund: SchierlampenBefund | null = null;
  if (stand.geraete.includes('schierlampe')) {
    const temperatur = e.bruttemperatur ?? stand.bruthaus.temperatur;
    const genetisch = genetischesGeschlecht(e.genom) === 'ZW' ? 'weiblich' : 'maennlich';
    const umkehr = umkehrWahrscheinlichkeit(temperatur);
    const el = elementAuspraegung(locusAusdruck(werteLociAus(e.genom), 'ELEM').allele.map((a) => a.id));
    befund = {
      genetischesGeschlecht: genetisch,
      temperatur,
      umkehrWahrscheinlichkeit: umkehr,
      weibchenWahrscheinlichkeit: genetisch === 'weiblich' ? 1 : umkehr,
      vitalitaet: e.vitalitaet,
      schlupfchance: e.schlupfSicher ? 1 : schlupfchance(e, temperatur),
      element: { element: el.element, elemente: el.elemente, name: elementName(el) },
    };
  }
  const verweis = (id: string) => ({ id, name: stand.drachen[id]?.name ?? id });
  return {
    id: e.id,
    mutter: verweis(e.mutter),
    vater: verweis(e.vater),
    art: artBezeichnung(e.artanteile),
    gelegt: e.gelegt,
    zustand: e.zustand,
    verfaelltWoche: e.zustand === 'gelagert' ? e.gelegt + BRUT.lagerWochen : null,
    brutBeginn: e.brutBeginn,
    schlupfWoche: e.schlupfWoche,
    bruttemperatur: e.bruttemperatur,
    brutpflege: e.brutpflege,
    aussehen: eiAussehen(e),
    schierlampe: befund,
  };
}

export interface BruthausInfo {
  readonly temperatur: number;
  readonly nester: number;
  readonly freieNester: number;
  /** Eier im Nest (nach Schlupfwoche), dann gelagerte Eier (nach Legewoche). */
  readonly eier: readonly EiInfo[];
}

/** Übersicht über das Bruthaus. */
export function bruthausInfo(stand: Spielstand): BruthausInfo {
  const eier = Object.values(stand.eier)
    .sort((a, b) => (a.zustand === b.zustand ? 0 : a.zustand === 'nest' ? -1 : 1)
      || (a.schlupfWoche ?? a.gelegt) - (b.schlupfWoche ?? b.gelegt) || idNummer(a.id) - idNummer(b.id))
    .map((e) => eiInfo(stand, e.id));
  return { temperatur: stand.bruthaus.temperatur, nester: kapazitaet(stand, 'bruthaus'), freieNester: freieNester(stand), eier };
}
