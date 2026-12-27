/**
 * Bruthaus als Panorama (2902 px, scrollt wie der Stall): Brutschuppen (2 Nester), Bruthaus (4), Brutgewölbe (6).
 * Neu aufgebaut im Papierstil (2026-11-13, werkzeuge/raeume: `layout.BRUTHAUS_PANORAMA`, Skizzen
 * `skizze-bruthaus-panorama-<stufe>`). Links der Brutbereich (Eierkiste, Wandbord, Feuerbecken, Thermometer, Nester,
 * Pult), rechts hinter einem niedrigen Zaun die eingerichtete Kinderstube (Strohlager, Kletterbalken, Spielzeug, warme
 * Laterne, Drachentor), je Stufe reicher.
 *
 * Drachenmaß wie Stall und Box (1 E ≈ 1 cm, Weltmaßstab 1,5): Ein Mensch wäre vorn (y 870) 260 px hoch. Hohe Kamera
 * (Nester von oben), Horizont y −100: an der Rückwand (Fuß y 540) ≈ 98 px/m, vorn ≈ 149 px/m. Gemessen: Pult ≈ 1,3 m,
 * Feuerbecken ≈ 1 m hoch, Eierkiste ≈ 0,8 m, Tor der Kinderstube ≈ 4,0 × 4,6 m (Stufe 3: Torflügel ≈ 3,9 × 4,0 m unter
 * einem Bogen von ≈ 4,9 m). Das größte erwachsene Jungtier, ein Glutdrache der Raumklasse `brut`, ist an der Rückwand
 * ≈ 3,7 m hoch.
 *
 * Anker: `nest-i` (Mitte der Nest-Unterkante; das Ei liegt in der Mulde), `lager-i` (ungebrütete Eier im Stroh der
 * Eierkiste), `feuer` (Flammen im Feuerbecken), `thermometer` (freie Wandstelle rechts vom Feuerbecken),
 * `schierlampe` (auf dem Wandbord), `kinderstube` (Schild an der Wand der Kinderstube), `kinderstube-1`,
 * `kinderstube-2` (Jungtiere; so viele Plätze wie im Kern: der zweite nur im Brutgewölbe; Tiefe nach der Perspektive).
 * Flächen: `paarungsbuch` (Pult), `eierkiste`, `feuerbecken`, `kinderstube` (der ganze Bereich rechts vom Zaun),
 * `ausgang`. Keine Masken: Der Zaun liegt links der Jungtiere, nichts steht vor ihnen.
 *
 * Requisiten (Nester, Eier, Flammen, Thermometer, Schierlampe) sind noch die alten Bilder; sie werden in
 * Arbeitspaket 5 für ihren Platz gezeichnet. Ihre Anker tragen schon die Größen dieses Raums.
 */
import { istPlatzhalter } from '../bilder.ts';
import type { Variante } from '../typen.ts';

const BRUTHAUS_BREITE = 2902;

const GEMEINSAM = {
  breite: BRUTHAUS_BREITE,
  // Drachenmaß wie Stall und Box; Schlüpflinge und Jungtiere folgen der Raumklasse `brut`
  weltmassstab: 1.5,
  drachen: 'brut',
  licht: { art: 'warm', x: 0.3, y: 0.55 },
  masken: [],
} as const satisfies Partial<Variante>;

/** Rechteck [x0, y0, x1, y1] eines gemalten Stücks (Bühnenpixel); die Unterkante ist seine Fußlinie. */
type Stueck = readonly [number, number, number, number];

/** Gemessene Lage der gemalten Einrichtung je Stufe (Bühnenpixel). */
interface Einrichtung {
  readonly bord: { x: number; y: number };
  readonly kiste: readonly [number, number, number, number];
  readonly becken: readonly [number, number, number, number];
  readonly pult: readonly [number, number, number, number];
  /** Freie Wandstelle bzw. Ständer für das Thermometer (x). */
  readonly thermometer: number;
  readonly kinderstube: readonly (readonly [number, number])[];
  /** Gemalte Einrichtung der Kinderstube (Spielzeug, Balken, Lager), am Bild gemessen. */
  readonly spielzeug: Readonly<Record<string, Stueck>>;
}

const rechteck = ([x0, y0, x1, y1]: Stueck): Variante['belegt'][string] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** Belegte Bildbereiche: Eierkiste, Feuerbecken, Pult und die Einrichtung der Kinderstube. */
function belegt(e: Einrichtung): Variante['belegt'] {
  return {
    eierkiste: rechteck(e.kiste), feuerbecken: rechteck(e.becken), pult: rechteck(e.pult),
    ...Object.fromEntries(Object.entries(e.spielzeug).map(([id, r]) => [id, rechteck(r)])),
  };
}

function flaechen(e: Einrichtung): Variante['flaechen'] {
  const [k0, k1, k2, k3] = e.kiste, [b0, b1, b2, b3] = e.becken, [p0, p1, p2, p3] = e.pult;
  return {
    paarungsbuch: [[p0, p1], [p2, p1], [p2, p3], [p0, p3]],
    eierkiste: [[k0, k1], [k2, k1], [k2, k3], [k0, k3]],
    feuerbecken: [[b0, b1], [b2, b1], [b2, b3], [b0, b3]],
    kinderstube: e.kinderstube.map(([x, y]) => [x, y] as const),
    ausgang: [[0, 880], [BRUTHAUS_BREITE, 880], [BRUTHAUS_BREITE, 900], [0, 900]],
  };
}

function ausstattung(e: Einrichtung): Variante['anker'] {
  const [k0, k1, k2] = e.kiste;
  const lager = Array.from({ length: 4 }, (_, i) => [`lager-${i + 1}`, { x: Math.round(k0 + (k2 - k0) * (0.2 + 0.2 * i)), y: k1 + 45 }] as const);
  const [b0, b1, b2] = e.becken;
  return {
    ...Object.fromEntries(lager),
    feuer: { x: Math.round((b0 + b2) / 2), y: b1 + 32, b: 210, h: 240 },
    // rechts vom Feuerbecken an der Wand; ≈ 2 m hoch an der Rückwand (lesbar; in Arbeitspaket 5 neu zu zeichnen)
    thermometer: { x: e.thermometer, y: 505, b: 46, h: 200 },
    schierlampe: { x: e.bord.x, y: e.bord.y, h: 80 },
  };
}

// Kinderstube: rechts vom Zaun (vorn x ≈ 1700, an der Rückwand x ≈ 1860) bis zum rechten Rand, vom Boden bis unter die Balken
const KINDERSTUBE_FLAECHE = [[1860, 60], [BRUTHAUS_BREITE, 60], [BRUTHAUS_BREITE, 878], [1700, 878], [1700, 760], [1860, 470]] as const;

const STUFE_1: Einrichtung = {
  bord: { x: 330, y: 416 }, kiste: [122, 690, 538, 870], becken: [665, 505, 950, 632], pult: [1305, 650, 1515, 870],
  thermometer: 1080, kinderstube: KINDERSTUBE_FLAECHE,
  spielzeug: { ball: [1875, 680, 1960, 760], bock: [2205, 425, 2635, 605], heuballen: [2550, 585, 2870, 695] },
};

const BRUTHAUS_1: Variante = {
  ...GEMEINSAM,
  id: 'bruthaus-1',
  hintergrund: { standard: 'bruthaus/bruthaus-1' },
  platzhalter: istPlatzhalter('bruthaus/bruthaus-1') ? 'Brutschuppen: Platzhalter-Skizze' : undefined,
  flaechen: flaechen(STUFE_1),
  belegt: belegt(STUFE_1),
  anker: {
    ...ausstattung(STUFE_1),
    'nest-1': { x: 760, y: 800, b: 200, h: 95 },
    'nest-2': { x: 1110, y: 800, b: 200, h: 95 },
    kinderstube: { x: 2290, y: 300, b: 230, h: 120 },
    // rechts vom Ball (2026-12-11: die Schwanzspitze lag auf ihm, auch bei langen Schwänzen erwachsener Tiere)
    'kinderstube-1': { x: 2400, y: 790, tiefe: 0.92 },
  },
};

const STUFE_2: Einrichtung = {
  bord: { x: 315, y: 415 }, kiste: [122, 705, 505, 870], becken: [668, 505, 955, 628], pult: [1305, 655, 1505, 870],
  thermometer: 1160, kinderstube: KINDERSTUBE_FLAECHE,
  spielzeug: {
    ball: [1875, 680, 1960, 760], 'bauklötze': [2010, 762, 2115, 815], kletterbock: [2075, 425, 2635, 680],
    klotz: [2370, 548, 2442, 592], fell: [2550, 600, 2870, 690],
  },
};

const BRUTHAUS_2: Variante = {
  ...GEMEINSAM,
  id: 'bruthaus-2',
  hintergrund: { standard: 'bruthaus/bruthaus-2' },
  platzhalter: istPlatzhalter('bruthaus/bruthaus-2') ? 'Bruthaus: Platzhalter-Skizze' : undefined,
  flaechen: flaechen(STUFE_2),
  belegt: belegt(STUFE_2),
  anker: {
    ...ausstattung(STUFE_2),
    'nest-1': { x: 720, y: 790, b: 200, h: 95 },
    'nest-2': { x: 1060, y: 790, b: 200, h: 95 },
    'nest-3': { x: 890, y: 878, b: 200, h: 95 },
    // 40 px vom Pult abgerückt: Das Nest stand in seinem Fuß (Auftraggeber 2026-12-11)
    'nest-4': { x: 1190, y: 878, b: 200, h: 95 },
    kinderstube: { x: 2290, y: 300, b: 230, h: 120 },
    // rechts der Bauklötze (Auftraggeber 2026-12-10: der Drache stand auf ihnen)
    'kinderstube-1': { x: 2440, y: 790, tiefe: 0.92 },
  },
};

const STUFE_3: Einrichtung = {
  bord: { x: 324, y: 416 }, kiste: [120, 678, 512, 842], becken: [680, 508, 965, 632], pult: [1305, 665, 1500, 860],
  thermometer: 1148, kinderstube: KINDERSTUBE_FLAECHE,
  spielzeug: {
    'bauklötze': [2015, 755, 2135, 815], ball: [2290, 658, 2360, 725], kletterbalken: [2070, 350, 2670, 680],
    bank: [2330, 530, 2480, 612], lager: [2460, 520, 2900, 760],
  },
};

const BRUTHAUS_3: Variante = {
  ...GEMEINSAM,
  id: 'bruthaus-3',
  hintergrund: { standard: 'bruthaus/bruthaus-3' },
  platzhalter: istPlatzhalter('bruthaus/bruthaus-3') ? 'Brutgewölbe: Platzhalter-Skizze' : undefined,
  flaechen: flaechen(STUFE_3),
  belegt: belegt(STUFE_3),
  anker: {
    ...ausstattung(STUFE_3),
    // zwei versetzte Reihen zwischen Eierkiste und Pult (Auftraggeber 2026-12-11: Nest 6 stand im Pult); der Schwanz
    // eines Schlüpflings in Nest 1 bleibt rechts der Kiste (test/raum-belegt.test.ts)
    'nest-1': { x: 690, y: 790, b: 200, h: 95 },
    'nest-2': { x: 895, y: 790, b: 200, h: 95 },
    'nest-3': { x: 1110, y: 790, b: 200, h: 95 },
    'nest-4': { x: 785, y: 880, b: 200, h: 95 },
    'nest-5': { x: 1000, y: 880, b: 200, h: 95 },
    'nest-6': { x: 1190, y: 880, b: 200, h: 95 },
    kinderstube: { x: 2290, y: 300, b: 230, h: 120 },
    // hinter den Bauklötzen, vor dem Ball (Auftraggeber 2026-12-10: der Drache stand auf ihnen)
    'kinderstube-1': { x: 2100, y: 745, tiefe: 0.92 },
    'kinderstube-2': { x: 2460, y: 870, tiefe: 1 },
  },
};

export const BRUTHAUS_VARIANTEN: readonly Variante[] = [BRUTHAUS_1, BRUTHAUS_2, BRUTHAUS_3];
