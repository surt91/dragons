import type { HornTyp, KopfTyp } from '../aussehen.ts';
import type { AllelDef, AttributId, LocusDef, Wirkung } from '../genetik/typen.ts';
import { ELEMENTE } from './elemente.ts';

/**
 * Gen-Katalog, erste Version (60 Loci auf 10 Autosomen + Z), nach design/systeme/genetik.md.
 *
 * Aufbau:
 * - Bauplan (7), Kopf (4), Element (2), Farbe (5), Muster (3)
 * - Leistung: 9 Hauptgene + 8 geteilte Modifikatoren („Körpersysteme“). Jedes Leistungsattribut
 *   hat genau ein Hauptgen und zwei Modifikatoren; ein Modifikator wirkt aber auf 2–4 verwandte
 *   Attribute. Das spart Loci (sonst wären es allein 27) und erzeugt Pleiotropie.
 * - Wesen (5), Zucht (4), Gesundheit (3 + Defekt-Allele an GLAND, SCHUP, MASS), Last-Loci (10)
 *
 * Kopplung (Positionsabstand in Drachen-Centimorgan):
 * - GLAND (Feuerdrüse) liegt 4 cM neben AGGR (Jähzorn) – Linkage Drag beim Einkreuzen.
 * - HORN liegt 3 cM neben HBRUCH (Brüchiges Horn), WSPAN 4 cM neben WKRUEM (Flügelkrümmung).
 * Pleiotropie: THORAX (breiter Brustkorb: Odem ↑, Wendigkeit ↓), SCHUP (Panzerschuppen:
 * Panzerung ↑, Ausdauer ↓), HIRN (großes Gehirn: Intelligenz ↑, Fruchtbarkeit ↓).
 * Epistasie: WING w/w blendet WSPAN, WSHAPE und WKRUEM aus; ALB a/a blendet HUE, SAT und MEL aus.
 */

export const ANZAHL_AUTOSOMEN = 10;

// ---------------------------------------------------------------- Hilfen für Allel-Listen

const HAUPTGEN_STANDARD = { h0: 0.1, h1: 0.25, h2: 0.35, h3: 0.2, h4: 0.08, h5: 0.02 };
const MODIFIKATOR_STANDARD = { 'm-': 0.2, m0: 0.5, 'm+': 0.25, 'm++': 0.05 };
const VIERSTUFIG_STANDARD = { s0: 0.2, s1: 0.4, s2: 0.3, s3: 0.1 };

function hauptgenAllele(): AllelDef[] {
  return [0, 1, 2, 3, 4, 5].map((k) => ({ id: `h${k}`, name: `Stufe ${k}`, wert: k }));
}

function modifikatorAllele(): AllelDef[] {
  return [
    { id: 'm-', name: 'schwach', wert: -1 },
    { id: 'm0', name: 'neutral', wert: 0 },
    { id: 'm+', name: 'stark', wert: 1 },
    { id: 'm++', name: 'sehr stark', wert: 2 },
  ];
}

function stufenAllele(namen: readonly [string, string, string, string]): AllelDef[] {
  return namen.map((name, k) => ({ id: `s${k}`, name, wert: k }));
}

function hauptgen(id: string, name: string, chromosom: number, position: number, attribut: AttributId): LocusDef {
  return {
    id, name: `${name} (Hauptgen)`, gruppe: 'leistung', art: 'additiv', chromosom, position,
    allele: hauptgenAllele(), standard: HAUPTGEN_STANDARD, wirkung: { [attribut]: 7 },
  };
}

function modifikator(
  id: string, name: string, chromosom: number, position: number,
  wirkung: Partial<Record<AttributId, number>>, beschreibung: string,
): LocusDef {
  return {
    id, name, gruppe: 'leistung', art: 'additiv', chromosom, position,
    allele: modifikatorAllele(), standard: MODIFIKATOR_STANDARD, wirkung, beschreibung,
  };
}

function lastLocus(nr: number, chromosom: number | 'Z', position: number, haeufigkeit: number, wirkung: Wirkung): LocusDef {
  return {
    id: `LAST${nr}`, name: `Last-Locus ${nr}`, gruppe: 'gesundheit', art: 'mendel', chromosom, position,
    allele: [
      { id: '+', name: 'ohne Last', dominanz: 1 },
      { id: 'l', name: 'Last', dominanz: 0 },
    ],
    standard: { '+': 1 - haeufigkeit, l: haeufigkeit },
    last: { allel: 'l', wirkung },
    verdeckt: true,
    beschreibung: 'Verdeckte rezessive Kleinwirkung; wird vor allem bei Inzucht reinerbig.',
  };
}

// ---------------------------------------------------------------- Formvorlagen

type Leibform = Record<
  | 'rumpfLaenge' | 'rumpfDicke' | 'rumpfNeigung' | 'rumpfWoelbung' | 'rumpfWelle' | 'rumpfFrequenz'
  | 'beinHoehe' | 'beinDicke' | 'halsLaenge' | 'halsDicke' | 'halsWinkel' | 'halsS'
  | 'schwanzLaenge' | 'schwanzDicke' | 'schwanzSenkung' | 'schwanzFrequenz' | 'schwanzPhase' | 'schwanzRollung'
  | 'rueckenGroesse' | 'spitzenGroesse' | 'schwebe',
  number
>;

/** Leibformen der Grundarten (Werte bei Größe 1,0, aus REFERENZ_AUSSEHEN). `schwebe` = 1: fliegt ohne Flügel. */
const LEIBFORMEN: Record<string, { name: string; masse: number; form: Leibform }> = {
  glut: {
    name: 'Glut-Leib', masse: 20,
    form: {
      rumpfLaenge: 150, rumpfDicke: 40, rumpfNeigung: 3, rumpfWoelbung: 9, rumpfWelle: 0, rumpfFrequenz: 1,
      beinHoehe: 84, beinDicke: 1.0, halsLaenge: 122, halsDicke: 20, halsWinkel: 50, halsS: 30,
      schwanzLaenge: 235, schwanzDicke: 23, schwanzSenkung: 28, schwanzFrequenz: 1.3, schwanzPhase: 0.05, schwanzRollung: 0.15,
      rueckenGroesse: 13, spitzenGroesse: 34, schwebe: 0,
    },
  },
  wyvern: {
    name: 'Wyvern-Leib', masse: -14,
    form: {
      rumpfLaenge: 112, rumpfDicke: 28, rumpfNeigung: 16, rumpfWoelbung: 6, rumpfWelle: 0, rumpfFrequenz: 1,
      beinHoehe: 70, beinDicke: 0.85, halsLaenge: 92, halsDicke: 12, halsWinkel: 52, halsS: 30,
      schwanzLaenge: 270, schwanzDicke: 15, schwanzSenkung: 24, schwanzFrequenz: 1.4, schwanzPhase: 0, schwanzRollung: 0.9,
      rueckenGroesse: 7, spitzenGroesse: 30, schwebe: 0,
    },
  },
  funken: {
    name: 'Funken-Leib', masse: -18,
    form: {
      rumpfLaenge: 96, rumpfDicke: 24, rumpfNeigung: 2, rumpfWoelbung: 10, rumpfWelle: 0, rumpfFrequenz: 1,
      beinHoehe: 58, beinDicke: 0.8, halsLaenge: 80, halsDicke: 12, halsWinkel: 55, halsS: 32,
      schwanzLaenge: 190, schwanzDicke: 13, schwanzSenkung: 30, schwanzFrequenz: 1.5, schwanzPhase: 0.1, schwanzRollung: 0.4,
      rueckenGroesse: 6, spitzenGroesse: 22, schwebe: 0,
    },
  },
  lind: {
    // spitzenGroesse ist latent: Lindwürmer tragen meist keine Schwanzspitze (TAIL „keine“).
    // Überarbeitet 2026-11-11: langer Leib in zwei Bögen (Wahl des Auftraggebers), kräftige Vorderbeine, große
    // Rückenplatten, Schwanz weniger eingerollt.
    name: 'Lindwurm-Leib', masse: 20,
    form: {
      rumpfLaenge: 125, rumpfDicke: 30, rumpfNeigung: 4, rumpfWoelbung: 0, rumpfWelle: 0, rumpfFrequenz: 1,
      beinHoehe: 40, beinDicke: 1.4, halsLaenge: 66, halsDicke: 25, halsWinkel: 46, halsS: 22,
      schwanzLaenge: 430, schwanzDicke: 27, schwanzSenkung: 58, schwanzFrequenz: 2.4, schwanzPhase: 0.7, schwanzRollung: 0.5,
      rueckenGroesse: 17, spitzenGroesse: 28, schwebe: 0,
    },
  },
  himmel: {
    // Überarbeitet 2026-11-11: grazil und geschwungen – deutlich schlanker, Leib in drei Bögen, der Schwanz setzt die
    // Bögen fort und läuft offen aus statt in einem engen Haken.
    name: 'Himmels-Leib', masse: -6,
    form: {
      rumpfLaenge: 315, rumpfDicke: 17, rumpfNeigung: -6, rumpfWoelbung: 0, rumpfWelle: 40, rumpfFrequenz: 3,
      beinHoehe: 150, beinDicke: 0.62, halsLaenge: 82, halsDicke: 12, halsWinkel: 62, halsS: 50,
      schwanzLaenge: 245, schwanzDicke: 16, schwanzSenkung: 30, schwanzFrequenz: 2.6, schwanzPhase: 0.5, schwanzRollung: 0.25,
      rueckenGroesse: 12, spitzenGroesse: 42, schwebe: 1,
    },
  },
};

/** Leibform-Allele: je Art die Grundform sowie eine gedrungene und eine gestreckte Variante. */
function leibformAllele(): AllelDef[] {
  const allele: AllelDef[] = [];
  for (const [id, { name, masse, form }] of Object.entries(LEIBFORMEN)) {
    const variante = (faktorLaenge: number, faktorDicke: number): Leibform => ({
      ...form,
      rumpfLaenge: form.rumpfLaenge * faktorLaenge,
      halsLaenge: form.halsLaenge * faktorLaenge,
      schwanzLaenge: form.schwanzLaenge * faktorLaenge,
      rumpfDicke: form.rumpfDicke * faktorDicke,
      halsDicke: form.halsDicke * faktorDicke,
      schwanzDicke: form.schwanzDicke * faktorDicke,
    });
    // Reihenfolge gedrungen – normal – gestreckt: Mutationen verschieben zum Nachbarn derselben Familie.
    allele.push(
      { id: `${id}-gedrungen`, name: `${name}, gedrungen`, familie: id, werte: variante(0.92, 1.08), wirkung: { masse: masse + 3 } },
      { id, name, familie: id, werte: form, wirkung: { masse } },
      { id: `${id}-gestreckt`, name: `${name}, gestreckt`, familie: id, werte: variante(1.08, 0.93), wirkung: { masse: masse - 3 } },
    );
  }
  return allele;
}

/** Kopfformen (Werte bei Größe 1,0). `kraeftig` und `zaehne` sind 0/1 und werden über 0,5 diskretisiert. */
const KOPFFORMEN: AllelDef[] = [
  { id: 'glut', familie: 'glut', name: 'Glut-Kopf', werte: { kopfLaenge: 72, kopfHoehe: 37, kopfWinkel: -18, kraeftig: 1, wangenStacheln: 3, zaehne: 1, barthaare: 0 } },
  { id: 'wyvern', familie: 'wyvern', name: 'Wyvern-Kopf', werte: { kopfLaenge: 56, kopfHoehe: 24, kopfWinkel: -8, kraeftig: 0, wangenStacheln: 2, zaehne: 0, barthaare: 0 } },
  { id: 'funken', familie: 'funken', name: 'Funken-Kopf', werte: { kopfLaenge: 50, kopfHoehe: 26, kopfWinkel: -10, kraeftig: 0, wangenStacheln: 0, zaehne: 0, barthaare: 0 } },
  { id: 'lind', familie: 'lind', name: 'Lindwurm-Kopf', werte: { kopfLaenge: 100, kopfHoehe: 59, kopfWinkel: -6, kraeftig: 1, wangenStacheln: 0, zaehne: 0, barthaare: 0 } },
  { id: 'himmel', familie: 'himmel', name: 'Himmels-Kopf', werte: { kopfLaenge: 66, kopfHoehe: 30, kopfWinkel: -6, kraeftig: 0, wangenStacheln: 0, zaehne: 0, barthaare: 2.2 } },
];

/** Gemalte Kopfvorlage je Kopfform-Allel (für die Darstellung). */
export const KOPF_TYP_JE_ALLEL: Readonly<Record<string, KopfTyp>> = {
  glut: 'kraeftig', wyvern: 'schlank', funken: 'funke', lind: 'wurm', himmel: 'himmel',
};

/** Hornform je Allel (für die Darstellung). */
export const HORN_TYP_JE_ALLEL: Readonly<Record<string, HornTyp>> = {
  gebogen: 'gebogen', gerade: 'gerade', nadel: 'gerade', geweih: 'geweih', stummel: 'stummel',
};

// ---------------------------------------------------------------- Farbschläge

interface FarbeHsl { h: number; s: number; l: number }
interface Farbschlag { farbe: FarbeHsl; bauch: FarbeHsl; haut: FarbeHsl; horn: FarbeHsl; auge: FarbeHsl; muster: FarbeHsl; maehne: FarbeHsl }

export const FARBTEILE = ['farbe', 'bauch', 'haut', 'horn', 'auge', 'muster', 'maehne'] as const;

const FARBSCHLAEGE: Record<string, Farbschlag> = {
  glutrot: {
    farbe: { h: 8, s: 0.76, l: 0.47 }, bauch: { h: 40, s: 0.85, l: 0.6 }, haut: { h: 20, s: 0.8, l: 0.56 },
    horn: { h: 32, s: 0.22, l: 0.3 }, auge: { h: 46, s: 0.95, l: 0.55 }, muster: { h: 0, s: 0.75, l: 0.28 },
    maehne: { h: 14, s: 0.5, l: 0.7 },
  },
  tuerkis: {
    farbe: { h: 172, s: 0.5, l: 0.38 }, bauch: { h: 140, s: 0.45, l: 0.78 }, haut: { h: 150, s: 0.4, l: 0.7 },
    horn: { h: 60, s: 0.15, l: 0.75 }, auge: { h: 55, s: 0.95, l: 0.55 }, muster: { h: 185, s: 0.6, l: 0.2 },
    maehne: { h: 172, s: 0.35, l: 0.7 },
  },
  gold: {
    farbe: { h: 46, s: 0.75, l: 0.6 }, bauch: { h: 38, s: 0.5, l: 0.86 }, haut: { h: 300, s: 0.45, l: 0.78 },
    horn: { h: 45, s: 0.3, l: 0.85 }, auge: { h: 185, s: 0.9, l: 0.55 }, muster: { h: 30, s: 0.7, l: 0.45 },
    maehne: { h: 46, s: 0.5, l: 0.85 },
  },
  erdbraun: {
    farbe: { h: 32, s: 0.42, l: 0.4 }, bauch: { h: 42, s: 0.45, l: 0.66 }, haut: { h: 30, s: 0.3, l: 0.5 },
    horn: { h: 36, s: 0.2, l: 0.62 }, auge: { h: 40, s: 0.95, l: 0.55 }, muster: { h: 25, s: 0.45, l: 0.22 },
    maehne: { h: 32, s: 0.3, l: 0.65 },
  },
  himmelblau: {
    farbe: { h: 208, s: 0.4, l: 0.78 }, bauch: { h: 44, s: 0.55, l: 0.88 }, haut: { h: 200, s: 0.3, l: 0.85 },
    horn: { h: 40, s: 0.3, l: 0.82 }, auge: { h: 200, s: 0.95, l: 0.55 }, muster: { h: 220, s: 0.45, l: 0.6 },
    maehne: { h: 200, s: 0.25, l: 0.95 },
  },
};

/** Farbschlag-Allele: Grundschläge der Arten plus Varianten mit verschobenem Grundton. */
/** Je Familie nach Tonverschiebung geordnet, damit Mutationen nur zum Nachbarton springen. */
const FARBSCHLAG_VARIANTEN: readonly (readonly [id: string, name: string, basis: string, dh: number])[] = [
  ['karmin', 'Karmin', 'glutrot', -12], ['glutrot', 'Glutrot', 'glutrot', 0], ['orange', 'Orange', 'glutrot', 14],
  ['jade', 'Jade', 'tuerkis', -22], ['tuerkis', 'Türkis', 'tuerkis', 0], ['petrol', 'Petrol', 'tuerkis', 16],
  ['bernstein', 'Bernstein', 'gold', -14], ['gold', 'Gold', 'gold', 0], ['zitrin', 'Zitrin', 'gold', 10],
  ['rost', 'Rost', 'erdbraun', -14], ['erdbraun', 'Erdbraun', 'erdbraun', 0], ['lehm', 'Lehm', 'erdbraun', 8],
  ['eisblau', 'Eisblau', 'himmelblau', -18], ['himmelblau', 'Himmelblau', 'himmelblau', 0], ['flieder', 'Flieder', 'himmelblau', 40],
];

function farbschlagAllele(): AllelDef[] {
  return FARBSCHLAG_VARIANTEN.map(([id, name, basisId, dh]) => {
    const basis = FARBSCHLAEGE[basisId]!;
    const werte: Record<string, number> = {};
    for (const teil of FARBTEILE) {
      const c = basis[teil];
      const verschoben = teil === 'farbe' || teil === 'haut' || teil === 'muster' || teil === 'maehne';
      werte[`${teil}.h`] = (((c.h + (verschoben ? dh : 0)) % 360) + 360) % 360;
      werte[`${teil}.s`] = c.s;
      werte[`${teil}.l`] = c.l;
    }
    return { id, name, familie: basisId, werte };
  });
}

// ---------------------------------------------------------------- Der Katalog

export const LOCI: readonly LocusDef[] = [
  // ===== Chromosom 1: Gliedmaßen und Flügel =====
  {
    id: 'LIMB', name: 'Gliedmaßen', gruppe: 'bauplan', art: 'mendel', chromosom: 1, position: 8,
    allele: [
      { id: 'vier', name: 'vierbeinig', dominanz: 2 },
      { id: 'zwei', name: 'zweibeinig, Flügel als Arme', dominanz: 1 },
      { id: 'vorn', name: 'Hinterbeine zurückgebildet (Wurm)', dominanz: 0 },
    ],
    standard: { vier: 1 },
    beschreibung: 'Bestimmt mit der Leibform den Bauplan: vier > zwei > vorn.',
  },
  {
    id: 'WING', name: 'Flügelanlage', gruppe: 'bauplan', art: 'mendel', chromosom: 1, position: 22,
    allele: [
      { id: 'W', name: 'Flügel', werte: { fluegel: 1 } },
      { id: 'w', name: 'flügellos', werte: { fluegel: 0 } },
    ],
    standard: { W: 1 },
    mischerbigName: 'Stummelflügel',
    beschreibung: 'Intermediär: W/W Flügel, W/w Stummelflügel, w/w flügellos (verdeckt die Flügelform-Gene).',
  },
  {
    id: 'WSPAN', name: 'Spannweite', gruppe: 'bauplan', art: 'parameter', chromosom: 1, position: 48,
    allele: [
      { id: 'kurz', name: 'kurz', werte: { spannweite: 0.85 } },
      { id: 'mittel', name: 'mittel', werte: { spannweite: 1.0 } },
      { id: 'weit', name: 'weit', werte: { spannweite: 1.15 } },
      { id: 'gross', name: 'groß', werte: { spannweite: 1.3 } },
      { id: 'riesig', name: 'riesig', werte: { spannweite: 1.45 } },
    ],
    standard: { kurz: 0.2, mittel: 0.5, weit: 0.2, gross: 0.08, riesig: 0.02 },
    epistasie: { locus: 'WING', allel: 'w' },
  },
  {
    id: 'WKRUEM', name: 'Flügelkrümmung', gruppe: 'gesundheit', art: 'mendel', chromosom: 1, position: 52,
    allele: [
      { id: 'K', name: 'gesund', dominanz: 1 },
      { id: 'k', name: 'Flügelkrümmung', dominanz: 0, defekt: true },
    ],
    standard: { K: 0.95, k: 0.05 },
    epistasie: { locus: 'WING', allel: 'w' },
    beschreibung: 'Rezessive Erbkrankheit; Schwere hängt von der Spannweite ab (polygen moduliert).',
  },
  {
    id: 'WSHAPE', name: 'Flügelform', gruppe: 'bauplan', art: 'mendel', chromosom: 1, position: 70,
    allele: [
      { id: 'segel', name: 'Segelflügel', dominanz: 3, werte: { finger: 4, hebung: 0, paare: 1 }, wirkung: { ausdauer: 4 } },
      { id: 'faecher', name: 'Fächerflügel', dominanz: 2, werte: { finger: 4, hebung: 8, paare: 1 }, wirkung: { wendigkeit: 3, ausdauer: 2 } },
      { id: 'sichel', name: 'Sichelflügel', dominanz: 1, werte: { finger: 3, hebung: 6, paare: 1 }, wirkung: { wendigkeit: 6 } },
      {
        id: 'urschwinge', name: 'Urschwinge (Vierflügeligkeit)', dominanz: 0, entstehung: 'atavismus',
        werte: { finger: 4, hebung: 4, paare: 2 }, wirkung: { wendigkeit: 4, ausdauer: 4 },
        beschreibung: 'Rezessives Ur-Allel: reinerbig vier Flügel.',
      },
    ],
    standard: { segel: 0.6, sichel: 0.39, urschwinge: 0.01 },
    epistasie: { locus: 'WING', allel: 'w' },
    skaliertMit: { locus: 'WING', wert: 'fluegel' },
  },
  lastLocus(1, 1, 90, 0.18, { schlupfchance: -0.1, symmetrie: -6 }),

  // ===== Chromosom 2: Leib =====
  {
    id: 'BODY', name: 'Leibform', gruppe: 'bauplan', art: 'parameter', chromosom: 2, position: 12,
    allele: leibformAllele(),
    beschreibung: 'Proportionen von Rumpf, Hals, Beinen und Schwanz; gedrungen ↔ langgestreckt. Wirkt auf die Masse.',
  },
  {
    id: 'DORS', name: 'Rückenkamm', gruppe: 'bauplan', art: 'mendel', chromosom: 2, position: 34,
    allele: [
      { id: 'stacheln', name: 'Stacheln', dominanz: 3 },
      { id: 'platten', name: 'Platten', dominanz: 2 },
      { id: 'maehne', name: 'Mähne', dominanz: 1 },
      { id: 'keine', name: 'glatt', dominanz: 0 },
    ],
    standard: { stacheln: 0.6, platten: 0.2, maehne: 0.1, keine: 0.1 },
  },
  {
    id: 'TAIL', name: 'Schwanzspitze', gruppe: 'bauplan', art: 'mendel', chromosom: 2, position: 50,
    allele: [
      { id: 'stachel', name: 'Giftstachel', dominanz: 4 },
      { id: 'spaten', name: 'Spaten', dominanz: 3 },
      { id: 'quaste', name: 'Quaste', dominanz: 2 },
      { id: 'keule', name: 'Keule', dominanz: 1 },
      { id: 'keine', name: 'spitz auslaufend', dominanz: 0 },
    ],
    standard: { spaten: 0.6, stachel: 0.1, quaste: 0.1, keule: 0.1, keine: 0.1 },
  },
  {
    ...hauptgen('MASS', 'Masse', 2, 72, 'masse'),
    allele: [
      ...hauptgenAllele(),
      { id: 'kuemmer', name: 'Kümmerwuchs', wert: 2, defekt: true, beschreibung: 'Mischerbig unauffällig, reinerbig Kümmerwuchs.' },
    ],
    standard: { h0: 0.08, h1: 0.2, h2: 0.4, h3: 0.2, h4: 0.08, h5: 0.02, kuemmer: 0.02 },
    beschreibung: 'Bestimmt auch die Körpergröße (h2/h2 = 1,0).',
  },
  lastLocus(2, 2, 93, 0.2, { konstitution: -8 }),

  // ===== Chromosom 3: Element und Temperament =====
  {
    id: 'ELEM', name: 'Element', gruppe: 'element', art: 'element', chromosom: 3, position: 18,
    allele: ELEMENTE.map((e) => (e.aus ? { id: e.id, name: e.name, entstehung: 'hybrid' as const } : { id: e.id, name: e.name })),
    beschreibung: 'Kodominant; zwei passende Grundelemente ergeben ein Hybrid-Element.',
  },
  {
    id: 'GLAND', name: 'Elementdrüse', gruppe: 'element', art: 'mendel', chromosom: 3, position: 47,
    allele: [
      { id: 'G+', name: 'Feuerdrüse (verstärkt)', dominanz: 2, werte: { druese: 1.25 } },
      { id: 'G', name: 'normal', dominanz: 2, werte: { druese: 1 } },
      { id: 'g', name: 'Glutlosigkeit', dominanz: 0, werte: { druese: 0 }, defekt: true },
    ],
    standard: { G: 0.95, 'G+': 0.02, g: 0.03 },
    beschreibung: 'Liegt 4 cM neben AGGR: Die verstärkte Drüse wird oft mit Jähzorn vererbt.',
  },
  {
    id: 'AGGR', name: 'Aggression', gruppe: 'wesen', art: 'additiv', chromosom: 3, position: 51,
    allele: stufenAllele(['sanft', 'reizbar', 'hitzig', 'jähzornig']),
    standard: VIERSTUFIG_STANDARD, wirkung: { aggression: 12 },
  },
  hauptgen('BRK', 'Odem-Kraft', 3, 70, 'odemKraft'),
  lastLocus(3, 3, 92, 0.15, { fruchtbarkeit: -10 }),

  // ===== Chromosom 4: Kopf =====
  {
    id: 'HEAD', name: 'Kopfform', gruppe: 'kopf', art: 'parameter', chromosom: 4, position: 10,
    allele: KOPFFORMEN,
  },
  {
    id: 'HORN', name: 'Hornform', gruppe: 'kopf', art: 'mendel', chromosom: 4, position: 28,
    allele: [
      { id: 'gebogen', name: 'gebogen', dominanz: 4, werte: { hornLaenge: 56, hornBreite: 11, hornKruemmung: 0.85 } },
      { id: 'gerade', name: 'gerade', dominanz: 3, werte: { hornLaenge: 26, hornBreite: 6, hornKruemmung: 0.35 } },
      { id: 'nadel', name: 'gerade, fein', dominanz: 3, werte: { hornLaenge: 22, hornBreite: 5, hornKruemmung: 0.25 } },
      { id: 'geweih', name: 'Geweih', dominanz: 2, werte: { hornLaenge: 46, hornBreite: 6, hornKruemmung: 0.35 } },
      { id: 'stummel', name: 'Stummel', dominanz: 1, werte: { hornLaenge: 18, hornBreite: 13, hornKruemmung: 0.2 } },
    ],
    standard: { gebogen: 0.3, gerade: 0.3, nadel: 0.1, geweih: 0.1, stummel: 0.2 },
    beschreibung: 'Dominanzreihe gebogen > gerade/fein > Geweih > Stummel – gut als Lehrgen geeignet.',
  },
  {
    id: 'HBRUCH', name: 'Brüchiges Horn', gruppe: 'gesundheit', art: 'mendel', chromosom: 4, position: 31,
    allele: [
      { id: 'H', name: 'festes Horn', werte: { bruch: 0 } },
      { id: 'b', name: 'brüchiges Horn', werte: { bruch: 1 }, defekt: true },
    ],
    standard: { H: 0.95, b: 0.05 },
    beschreibung: 'Intermediäre Erbkrankheit, 3 cM neben HORN.',
  },
  {
    id: 'SNOUT', name: 'Schnauzenlänge', gruppe: 'kopf', art: 'parameter', chromosom: 4, position: 52,
    allele: [
      { id: 'stumpf', name: 'stumpf', werte: { schnauze: 0.78 } },
      { id: 'normal', name: 'normal', werte: { schnauze: 1.0 } },
      { id: 'fein', name: 'fein', werte: { schnauze: 1.08 } },
      { id: 'lang', name: 'lang', werte: { schnauze: 1.15 } },
      { id: 'spitz', name: 'spitz', werte: { schnauze: 1.3 } },
    ],
    standard: { stumpf: 0.15, normal: 0.5, fein: 0.15, lang: 0.15, spitz: 0.05 },
  },
  {
    id: 'CREST', name: 'Kamm', gruppe: 'kopf', art: 'parameter', chromosom: 4, position: 68,
    allele: [
      { id: 'kein', name: 'kein Kamm', werte: { kamm: 0 } },
      { id: 'klein', name: 'kleiner Kamm', werte: { kamm: 3 } },
      { id: 'hoch', name: 'hoher Kamm', werte: { kamm: 4 } },
      { id: 'praechtig', name: 'Prachtkamm', werte: { kamm: 6 } },
    ],
    standard: { kein: 0.7, klein: 0.15, hoch: 0.12, praechtig: 0.03 },
  },
  lastLocus(4, 4, 90, 0.18, { symmetrie: -10 }),

  // ===== Chromosom 5: Farbe =====
  {
    id: 'HUE', name: 'Grundton (Farbschlag)', gruppe: 'farbe', art: 'parameter', chromosom: 5, position: 10,
    allele: farbschlagAllele(),
    winkel: FARBTEILE.map((t) => `${t}.h`),
    epistasie: { locus: 'ALB', allel: 'a' },
    beschreibung: 'Intermediär auf dem Farbkreis: Rot × Blau → Violett.',
  },
  {
    id: 'SAT', name: 'Sättigung', gruppe: 'farbe', art: 'parameter', chromosom: 5, position: 28,
    allele: [
      { id: 'blass', name: 'blass', werte: { saettigung: -0.12 } },
      { id: 'matt', name: 'matt', werte: { saettigung: -0.06 } },
      { id: 'normal', name: 'normal', werte: { saettigung: 0 } },
      { id: 'satt', name: 'satt', werte: { saettigung: 0.08 } },
    ],
    standard: { blass: 0.03, matt: 0.15, normal: 0.7, satt: 0.12 },
    epistasie: { locus: 'ALB', allel: 'a' },
  },
  {
    id: 'MEL', name: 'Melanin', gruppe: 'farbe', art: 'mendel', chromosom: 5, position: 44,
    allele: [
      { id: 'hell', name: 'hell', dominanz: 0, werte: { helligkeit: 0.06, saettigung: 0 } },
      { id: 'normal', name: 'normal', dominanz: 0, werte: { helligkeit: 0, saettigung: 0 } },
      { id: 'dunkel', name: 'dunkel', dominanz: 0, werte: { helligkeit: -0.06, saettigung: 0 } },
      { id: 'melano', name: 'Melanismus', dominanz: 1, werte: { helligkeit: -0.2, saettigung: -0.15 } },
    ],
    standard: { hell: 0.12, normal: 0.7, dunkel: 0.15, melano: 0.03 },
    epistasie: { locus: 'ALB', allel: 'a' },
    beschreibung: 'hell/normal/dunkel intermediär, Melanismus dominant.',
  },
  {
    id: 'ALB', name: 'Albino', gruppe: 'farbe', art: 'mendel', chromosom: 5, position: 66,
    allele: [
      { id: 'A', name: 'pigmentiert', dominanz: 1 },
      { id: 'a', name: 'Albino', dominanz: 0 },
    ],
    standard: { A: 0.97, a: 0.03 },
    beschreibung: 'Rezessiv; a/a verdeckt alle übrigen Farbgene. Lehrgen-Kandidat.',
  },
  lastLocus(5, 5, 88, 0.15, { schlupfchance: -0.12 }),

  // ===== Chromosom 6: Muster und Präzision =====
  {
    id: 'PAT', name: 'Mustertyp', gruppe: 'muster', art: 'mendel', chromosom: 6, position: 14,
    allele: [
      { id: 'flecken', name: 'Flecken', dominanz: 2 },
      { id: 'streifen', name: 'Streifen', dominanz: 1 },
      { id: 'netz', name: 'Netz', dominanz: 0 },
    ],
    standard: { flecken: 0.4, streifen: 0.35, netz: 0.25 },
  },
  {
    id: 'PSCALE', name: 'Mustergröße', gruppe: 'muster', art: 'parameter', chromosom: 6, position: 30,
    allele: [
      { id: 'fein', name: 'fein', werte: { groesse: 0.7 } },
      { id: 'klein', name: 'klein', werte: { groesse: 0.8 } },
      { id: 'mittel', name: 'mittel', werte: { groesse: 1.0 } },
      { id: 'grob', name: 'grob', werte: { groesse: 1.25 } },
      { id: 'weit', name: 'weit', werte: { groesse: 1.3 } },
      { id: 'riesig', name: 'riesig', werte: { groesse: 1.6 } },
    ],
    standard: { fein: 0.15, klein: 0.2, mittel: 0.35, grob: 0.15, weit: 0.12, riesig: 0.03 },
  },
  {
    id: 'PCONT', name: 'Musterkontrast', gruppe: 'muster', art: 'parameter', chromosom: 6, position: 41,
    allele: [
      { id: 'zart', name: 'zart', werte: { kontrast: 0.22 } },
      { id: 'schwach', name: 'schwach', werte: { kontrast: 0.25 } },
      { id: 'mittel', name: 'mittel', werte: { kontrast: 0.45 } },
      { id: 'deutlich', name: 'deutlich', werte: { kontrast: 0.5 } },
      { id: 'stark', name: 'stark', werte: { kontrast: 0.55 } },
      { id: 'grell', name: 'grell', werte: { kontrast: 0.75 } },
    ],
    standard: { zart: 0.12, schwach: 0.15, mittel: 0.3, deutlich: 0.2, stark: 0.18, grell: 0.05 },
  },
  hauptgen('PRE', 'Präzision', 6, 66, 'praezision'),
  lastLocus(6, 6, 90, 0.2, { konstitution: -6, symmetrie: -4 }),

  // ===== Chromosom 7: Kraft und Panzer =====
  hauptgen('STR', 'Stärke', 7, 18, 'staerke'),
  modifikator('MUSK', 'Muskelfasern', 7, 33, { staerke: 3, geschwindigkeit: 3 }, 'Modifikator für Stärke und Geschwindigkeit.'),
  modifikator('KNOCH', 'Knochenbau', 7, 52, { masse: 3, panzerung: 3, konstitution: 2 }, 'Modifikator für Masse, Panzerung und Konstitution.'),
  hauptgen('ARM', 'Panzerung', 7, 68, 'panzerung'),
  {
    id: 'SCHUP', name: 'Panzerschuppen', gruppe: 'leistung', art: 'additiv', chromosom: 7, position: 77,
    allele: [
      { id: 'duenn', name: 'dünn', wert: -1 },
      { id: 'normal', name: 'normal', wert: 0 },
      { id: 'dick', name: 'dick', wert: 1 },
      { id: 'kristall', name: 'Kristallschuppen', wert: 2, entstehung: 'mutation', beschreibung: 'Seltene Mutation, sichtbar schimmernd.' },
      { id: 'faeule', name: 'Schuppenfäule-Anfälligkeit', wert: 0, defekt: true },
    ],
    standard: { duenn: 0.15, normal: 0.62, dick: 0.18, faeule: 0.05 },
    wirkung: { panzerung: 5, ausdauer: -3 },
    beschreibung: 'Pleiotrop: dicke Panzerschuppen geben Panzerung, kosten aber Ausdauer.',
  },

  // ===== Chromosom 8: Atmung und Ausdauer =====
  hauptgen('END', 'Ausdauer', 8, 10, 'ausdauer'),
  modifikator('LUNG', 'Lungenvolumen', 8, 28, { ausdauer: 3, odemKraft: 3, odemReichweite: 3 }, 'Modifikator für Ausdauer und Odem.'),
  {
    id: 'THORAX', name: 'Brustkorb', gruppe: 'leistung', art: 'additiv', chromosom: 8, position: 44,
    allele: [
      { id: 'flach', name: 'flach', wert: -1 },
      { id: 'normal', name: 'normal', wert: 0 },
      { id: 'breit', name: 'breit', wert: 1 },
    ],
    standard: { flach: 0.15, normal: 0.7, breit: 0.15 },
    wirkung: { odemKraft: 5, odemReichweite: 3, wendigkeit: -4 },
    beschreibung: 'Pleiotrop: breiter Brustkorb gibt Odem, kostet Wendigkeit.',
  },
  hauptgen('BRW', 'Odem-Reichweite', 8, 60, 'odemReichweite'),
  hauptgen('SPD', 'Geschwindigkeit', 8, 79, 'geschwindigkeit'),
  lastLocus(7, 8, 95, 0.15, { fruchtbarkeit: -8, schlupfchance: -0.05 }),

  // ===== Chromosom 9: Nerven und Geist =====
  hauptgen('AGI', 'Wendigkeit', 9, 14, 'wendigkeit'),
  modifikator('NERV', 'Nervenbahnen', 9, 30, { wendigkeit: 3, geschwindigkeit: 3, praezision: 3, intelligenz: 2 }, 'Modifikator für Reflexe und Lernen.'),
  { ...hauptgen('INT', 'Intelligenz', 9, 48, 'intelligenz'), gruppe: 'wesen' },
  {
    id: 'HIRN', name: 'Gehirngröße', gruppe: 'wesen', art: 'additiv', chromosom: 9, position: 54,
    allele: [
      { id: 'klein', name: 'klein', wert: -1 },
      { id: 'normal', name: 'normal', wert: 0 },
      { id: 'gross', name: 'groß', wert: 1 },
    ],
    standard: { klein: 0.2, normal: 0.6, gross: 0.2 },
    wirkung: { intelligenz: 5, praezision: 2, fruchtbarkeit: -5 },
    beschreibung: 'Pleiotrop: großes Gehirn gibt Intelligenz, kostet Fruchtbarkeit.',
  },
  {
    id: 'CALM', name: 'Gelassenheit', gruppe: 'wesen', art: 'additiv', chromosom: 9, position: 74,
    allele: stufenAllele(['nervös', 'unruhig', 'gelassen', 'stoisch']),
    standard: VIERSTUFIG_STANDARD, wirkung: { gelassenheit: 12 },
  },
  lastLocus(8, 9, 92, 0.18, { symmetrie: -8, konstitution: -4 }),

  // ===== Chromosom 10: Zucht und Konstitution =====
  {
    id: 'FERT', name: 'Fruchtbarkeit', gruppe: 'zucht', art: 'additiv', chromosom: 10, position: 8,
    allele: stufenAllele(['gering', 'mäßig', 'gut', 'hoch']), standard: VIERSTUFIG_STANDARD, wirkung: { fruchtbarkeit: 10 },
  },
  {
    id: 'CLUTCH', name: 'Gelegegröße', gruppe: 'zucht', art: 'additiv', chromosom: 10, position: 24,
    allele: stufenAllele(['klein', 'mittel', 'groß', 'sehr groß']), standard: VIERSTUFIG_STANDARD, wirkung: { gelegegroesse: 16 },
  },
  {
    id: 'LIFE', name: 'Lebensdauer', gruppe: 'zucht', art: 'additiv', chromosom: 10, position: 42,
    allele: stufenAllele(['kurz', 'mittel', 'lang', 'sehr lang']), standard: VIERSTUFIG_STANDARD, wirkung: { lebensdauer: 12 },
  },
  { ...hauptgen('CONST', 'Konstitution', 10, 58, 'konstitution'), gruppe: 'gesundheit' },
  modifikator('STOFF', 'Stoffwechsel', 10, 70, { staerke: 3, masse: 2, konstitution: 3 }, 'Modifikator für Stärke, Masse und Konstitution.'),
  {
    id: 'BRAVE', name: 'Mut', gruppe: 'wesen', art: 'additiv', chromosom: 10, position: 84,
    allele: stufenAllele(['scheu', 'vorsichtig', 'mutig', 'tollkühn']), standard: VIERSTUFIG_STANDARD, wirkung: { mut: 12 },
  },
  lastLocus(9, 10, 96, 0.15, { schlupfchance: -0.08, fruchtbarkeit: -6 }),

  // ===== Z-Chromosom: geschlechtsgebunden =====
  {
    id: 'IRI', name: 'Schillern', gruppe: 'farbe', art: 'parameter', chromosom: 'Z', position: 15,
    allele: [
      { id: 'matt', name: 'kein Schillern', werte: { schillern: 0 } },
      { id: 'perl', name: 'Perlschimmer', werte: { schillern: 0.22 } },
      { id: 'opal', name: 'Opalschimmer', werte: { schillern: 0.32 } },
    ],
    standard: { matt: 0.97, perl: 0.02, opal: 0.01 },
    beschreibung: 'Z-gebunden: Weibchen (ZW) prägen ihr einziges Allel voll aus, Männchen den Mittelwert.',
  },
  {
    id: 'CARE', name: 'Brutpflege', gruppe: 'zucht', art: 'additiv', chromosom: 'Z', position: 40,
    allele: stufenAllele(['gleichgültig', 'mäßig', 'fürsorglich', 'hingebungsvoll']),
    standard: VIERSTUFIG_STANDARD, wirkung: { brutpflege: 12 },
  },
  {
    id: 'AMBI', name: 'Ehrgeiz', gruppe: 'wesen', art: 'additiv', chromosom: 'Z', position: 66,
    allele: stufenAllele(['träge', 'bequem', 'strebsam', 'verbissen']),
    standard: VIERSTUFIG_STANDARD, wirkung: { ehrgeiz: 12 },
  },
  lastLocus(10, 'Z', 88, 0.12, { konstitution: -6 }),
];
