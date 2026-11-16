import type { Aussehen, Bauplan, Hsl, MusterTyp, RueckenTyp, SchwanzSpitze } from '../aussehen.ts';
import { FARBTEILE, HORN_TYP_JE_ALLEL, KOPF_TYP_JE_ALLEL } from '../daten/loci.ts';
import {
  type Ausdruck, type Gesundheitsbefund, ausgepraegteIds, bestimmeBauplan, bestimmeErkrankungen,
  fluegelAnlage, groessenFaktor, locusAusdruck, werteLociAus,
} from './ausdruck.ts';
import { genomFingerabdruck } from './genom.ts';
import { GEN_KATALOG, type Katalog } from './katalog.ts';
import type { Genom } from './typen.ts';

export interface AussehensOptionen {
  /** Startwert für das Turing-Muster; Standard: Fingerabdruck des Genoms. */
  readonly musterSeed?: number;
  readonly katalog?: Katalog;
}

/** Aussehen direkt aus dem Genotyp (ohne Aufzucht-Einflüsse wie Futter-Pigmente). */
export function berechneAussehen(genom: Genom, optionen: AussehensOptionen = {}): Aussehen {
  const katalog = optionen.katalog ?? GEN_KATALOG;
  const ausdruck = werteLociAus(genom, katalog);
  return aussehenAusAusdruck(ausdruck, {
    bauplan: bestimmeBauplan(ausdruck),
    gesundheit: bestimmeErkrankungen(ausdruck),
    musterSeed: optionen.musterSeed ?? genomFingerabdruck(genom, katalog),
  });
}

type Farbteil = (typeof FARBTEILE)[number];

/** Farbschlag bei Albinos (a/a): kein Pigment, rote Augen. */
const ALBINO: Record<Farbteil, Hsl> = {
  farbe: { h: 40, s: 0.06, l: 0.9 },
  bauch: { h: 40, s: 0.08, l: 0.94 },
  haut: { h: 350, s: 0.35, l: 0.86 },
  horn: { h: 40, s: 0.1, l: 0.9 },
  auge: { h: 350, s: 0.75, l: 0.55 },
  muster: { h: 40, s: 0.05, l: 0.82 },
  maehne: { h: 0, s: 0, l: 0.97 },
};

export function aussehenAusAusdruck(
  ausdruck: Ausdruck,
  kontext: { readonly bauplan: Bauplan; readonly gesundheit: Gesundheitsbefund; readonly musterSeed: number },
): Aussehen {
  const werte = (id: string) => locusAusdruck(ausdruck, id).werte;
  const erstesAllel = (id: string) => ausgepraegteIds(locusAusdruck(ausdruck, id))[0]!;
  const schwere = (id: string) => kontext.gesundheit.erkrankungen.find((e) => e.id === id)?.schwere ?? 0;

  const g = groessenFaktor(ausdruck, kontext.gesundheit.erkrankungen);
  const leib = werte('BODY');
  const kopf = werte('HEAD');
  const laenge = (x: number | undefined) => runde((x ?? 0) * g, 1);

  // Flügel: w/w blendet Spannweite und Flügelform aus (Epistasie).
  const anlage = fluegelAnlage(ausdruck);
  const spann = locusAusdruck(ausdruck, 'WSPAN');
  const form = locusAusdruck(ausdruck, 'WSHAPE');
  const fluegel = anlage === 0 || spann.maskiert ? 0 : anlage * (spann.werte.spannweite ?? 1);
  const fluegelFinger: 3 | 4 = form.maskiert ? 3 : (form.werte.finger ?? 3) >= 3.5 ? 4 : 3;
  const fluegelPaare: 1 | 2 = !form.maskiert && fluegel > 0 && (form.werte.paare ?? 1) > 1.5 ? 2 : 1;
  const fluegelHebung = form.maskiert ? 0 : (form.werte.hebung ?? 0) - 8 * schwere('fluegelkruemmung');

  // Horn: Form vom dominanten Allel, brüchiges Horn verkürzt.
  const horn = werte('HORN');
  const bruch = werte('HBRUCH').bruch ?? 0;

  const rueckenTyp = erstesAllel('DORS') as RueckenTyp;
  const schwanzSpitze = erstesAllel('TAIL') as SchwanzSpitze;
  const farben = farbschlag(ausdruck);
  const albino = locusAusdruck(ausdruck, 'HUE').maskiert;
  const kristall = locusAusdruck(ausdruck, 'SCHUP').allele.some((a) => a.id === 'kristall');

  const aussehen: Aussehen = {
    bauplan: kontext.bauplan,
    rumpfLaenge: laenge(leib.rumpfLaenge),
    rumpfDicke: laenge(leib.rumpfDicke),
    rumpfNeigung: runde(leib.rumpfNeigung ?? 0, 1),
    rumpfWoelbung: runde(leib.rumpfWoelbung ?? 0, 1),
    rumpfWelle: runde(leib.rumpfWelle ?? 0, 1),
    rumpfFrequenz: runde(leib.rumpfFrequenz ?? 1, 2),
    beinHoehe: laenge(leib.beinHoehe),
    beinDicke: runde(leib.beinDicke ?? 1, 2),
    halsLaenge: laenge(leib.halsLaenge),
    halsDicke: laenge(leib.halsDicke),
    halsWinkel: runde(leib.halsWinkel ?? 50, 1),
    halsS: runde(leib.halsS ?? 30, 1),
    kopfLaenge: laenge(kopf.kopfLaenge),
    kopfHoehe: laenge(kopf.kopfHoehe),
    schnauze: runde(werte('SNOUT').schnauze ?? 1, 3),
    kopfWinkel: runde(kopf.kopfWinkel ?? 0, 1),
    // gemalte Kopfvorlage nach dem ersten ausgeprägten Kopfform-Allel; Ersatz über das Merkmal „kräftig“
    kopfTyp: KOPF_TYP_JE_ALLEL[erstesAllel('HEAD')] ?? ((kopf.kraeftig ?? 0) >= 0.5 ? 'kraeftig' : 'schlank'),
    schwanzLaenge: laenge(leib.schwanzLaenge),
    schwanzDicke: laenge(leib.schwanzDicke),
    schwanzSenkung: runde(leib.schwanzSenkung ?? 30, 1),
    schwanzFrequenz: runde(leib.schwanzFrequenz ?? 1.3, 2),
    schwanzPhase: runde(leib.schwanzPhase ?? 0, 3),
    // Rollung der Schwanzspitze aus der Leibform (Mischlinge liegen dazwischen)
    schwanzRollung: runde(klemme(leib.schwanzRollung ?? 0), 3),
    hornTyp: HORN_TYP_JE_ALLEL[erstesAllel('HORN')] ?? 'gerade',
    hornLaenge: laenge((horn.hornLaenge ?? 0) * (1 - 0.25 * bruch)),
    hornBreite: laenge(horn.hornBreite),
    hornKruemmung: runde(horn.hornKruemmung ?? 0, 3),
    kamm: Math.round(werte('CREST').kamm ?? 0),
    wangenStacheln: Math.round(kopf.wangenStacheln ?? 0),
    zaehne: (kopf.zaehne ?? 0) >= 0.5,
    barthaare: runde(kopf.barthaare ?? 0, 2),
    rueckenTyp,
    rueckenGroesse: laenge(leib.rueckenGroesse),
    schwanzSpitze,
    spitzenGroesse: schwanzSpitze === 'keine' ? 0 : laenge(leib.spitzenGroesse),
    fluegel: runde(fluegel, 3),
    fluegelHebung: runde(fluegelHebung, 1),
    fluegelFinger,
    fluegelPaare,
    farbe: farben.farbe,
    bauch: farben.bauch,
    haut: farben.haut,
    horn: farben.horn,
    auge: farben.auge,
    muster: {
      typ: erstesAllel('PAT') as MusterTyp,
      kontrast: runde((werte('PCONT').kontrast ?? 0.4) * (albino ? 0.3 : 1), 3),
      groesse: runde(werte('PSCALE').groesse ?? 1, 3),
      farbe: farben.muster,
      seed: kontext.musterSeed,
    },
    schillern: runde(Math.min(0.5, (werte('IRI').schillern ?? 0) + (kristall ? 0.1 : 0)), 3),
  };
  return rueckenTyp === 'maehne' ? { ...aussehen, maehne: farben.maehne } : aussehen;
}

/** Farbschlag (HUE) mit Sättigung (SAT) und Melanin (MEL); Albino verdeckt alles. */
function farbschlag(ausdruck: Ausdruck): Record<Farbteil, Hsl> {
  const hue = locusAusdruck(ausdruck, 'HUE');
  if (hue.maskiert) return ALBINO;
  const saettigung = (locusAusdruck(ausdruck, 'SAT').werte.saettigung ?? 0) + (locusAusdruck(ausdruck, 'MEL').werte.saettigung ?? 0);
  const helligkeit = locusAusdruck(ausdruck, 'MEL').werte.helligkeit ?? 0;
  // Wie stark Sättigung und Melanin auf die einzelnen Farbteile wirken.
  const anteil: Record<Farbteil, { s: number; l: number }> = {
    farbe: { s: 1, l: 1 }, bauch: { s: 0.5, l: 0.3 }, haut: { s: 1, l: 0.5 }, horn: { s: 0, l: 0.3 },
    auge: { s: 0, l: 0 }, muster: { s: 1, l: 0.7 }, maehne: { s: 0.5, l: 0.3 },
  };
  const ergebnis = {} as Record<Farbteil, Hsl>;
  for (const teil of FARBTEILE) {
    ergebnis[teil] = {
      h: runde(hue.werte[`${teil}.h`] ?? 0, 1),
      s: runde(klemme((hue.werte[`${teil}.s`] ?? 0.5) + saettigung * anteil[teil].s), 3),
      l: runde(klemme((hue.werte[`${teil}.l`] ?? 0.5) + helligkeit * anteil[teil].l), 3),
    };
  }
  return ergebnis;
}

function klemme(x: number): number {
  return Math.min(1, Math.max(0, x));
}

function runde(x: number, stellen: number): number {
  const f = 10 ** stellen;
  return Math.round(x * f) / f;
}
