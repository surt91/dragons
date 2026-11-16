/**
 * Kontor (Wohnhaus): Stube → Arbeitszimmer → Bibliothek. Bilder aus werkzeuge/raeume (Stufe 2 und 3 als Bearbeitung
 * der Stube, Möbel bleiben an ihrem Platz – Anker je Stufe um wenige Pixel verschoben).
 *
 * Anker: `post` (Poststapel auf dem Schreibtisch), `zuchtbuch` (Buch rechts auf dem Schreibtisch), `abenteuerbuch` (Buch
 * links auf dem Schreibtisch, unter der Wandkarte), `kalender` (Kalenderblatt über dem gemalten Wandkalender), `ausblick`
 * (Ausblick je Jahreszeit über der ganzen Fensterscheibe), `zettel-1` … `zettel-7` (Zettel an der gemalten Pinnwand,
 * dringendste zuerst: Fuß unten Mitte; ADR 0030), `bautisch`
 * (Zeichentisch im Bauwinkel rechts), `tuer` (Tür ins Trophäenzimmer an der rechten Seitenwand, gemalt als Bildteil
 * `kontor/tuer-trophaeenzimmer`: Fußpunkt und Höhe; in allen Stufen gleich).
 * Masken: Fenstersprossen und Vorhänge liegen über dem Ausblick.
 * Flächen: `schreibtisch`, `kalender`, `pinnwand`, `aktenschrank`, `truhe`, `regal`, `wandkarte`, `standardtafel` (die grüne Tafel
 * rechts vom Kalender), `ausgang`.
 * Weltmaßstab 0,78: Wandtäfelung 0,9 m = 225 px an der Rückwand.
 *
 * Panorama (Rückmeldung des Auftraggebers 2026-11-14): Der alte Raum (x 0 … 1600, Anker unverändert) ist nach rechts
 * um den Bauwinkel verlängert (Wand mit angepinnten Plänen und Lampe, davor der Zeichentisch in Menschenmaß; die Wand
 * knickt bei x ≈ 2075 zur Seitenwand ab, dort ist Platz für eine spätere Tür). Links bleibt die gezeichnete
 * Seitenreserve, rechts geht sie im Panorama auf (werkzeuge/raeume/umzeichnen.py `anbauen`). Beim Betreten steht der
 * Ausschnitt auf dem alten Raum (`blickStart`).
 */
import type { Zettelform } from '@drachen/kern';
import type { Anker, Polygon, Variante } from '../typen.ts';

/** Breite des Panoramas (alter Raum 1600 plus Bauwinkel). */
export const KONTOR_BREITE = 2500;

const rechteck = (x0: number, y0: number, x1: number, y1: number): Polygon => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/**
 * Arbeitswand (ADR 0030) an der Stelle des früheren Schranks: oben die Pinnwand, darunter der Aktenschrank, beide in
 * die Hintergründe gemalt (werkzeuge/raeume/umbau.py). Bühnenpixel im Kern ohne den Versatz der Stufe (`Lage.schrank`);
 * dieselben Werte in werkzeuge/raeume/layout.py (`KONTOR_ARBEITSWAND`, test/raeume.test.ts gleicht ab).
 */
export const ARBEITSWAND = {
  pinnwand: [1318, 112, 1554, 410],
  aktenschrank: [1336, 432, 1536, 722],
  /** Fußpunkte der Zettelplätze im Kork (unten Mitte), dringendster zuerst: drei Reihen. */
  zettel: [[1376, 190], [1440, 196], [1502, 186], [1366, 288], [1432, 294], [1498, 284], [1440, 386]],
} as const;

/**
 * Zettel an der Pinnwand je Form: Größe in Bühnenpixeln (b × h) und die Höhe der Nadel unter der Oberkante (Anteil der
 * Höhe des Bilds), an die die rote Nadel eines neuen Zettels kommt; die gemalte Reißzwecke sitzt dort waagrecht in der
 * Mitte (werkzeuge/raeume/schaustuecke.py, Herkunft `lieferung.zettel.nadel`, test/raeume.test.ts gleicht ab).
 */
export const ZETTEL = {
  zettel: { b: 40, h: 52, nadel: 0.07 },
  ausschnitt: { b: 56, h: 38, nadel: 0.12 },
  brief: { b: 46, h: 60, nadel: 0.03 },
} as const satisfies Readonly<Record<Zettelform, { readonly b: number; readonly h: number; readonly nadel: number }>>;

/** Höhe der roten Nadel eines neuen Zettels (Bühnenpixel; Bild `kontor/nadel-neu`, quadratisch). */
export const NADEL_NEU_HOEHE = 10;

function zettelPlaetze(dx: number): Record<string, Anker> {
  const a: Record<string, Anker> = {};
  ARBEITSWAND.zettel.forEach(([x, y], i) => (a[`zettel-${i + 1}`] = { x: x + dx, y }));
  return a;
}

interface Lage {
  readonly tisch: readonly [number, number];
  readonly kalender: readonly [number, number, number, number];
  readonly fenster: readonly [number, number, number, number];
  readonly karte: readonly [number, number, number, number];
  readonly truhe: readonly [number, number, number, number];
  readonly regal: readonly [number, number, number, number];
  /** Waagrechter Versatz des gemalten Schranks (und damit der Arbeitswand) in dieser Stufe. */
  readonly schrank: number;
  /** Fuß des Handbuchs auf dem obersten Regalbrett. */
  readonly handbuch: readonly [number, number];
  /**
   * Fuß des Abenteuerbuchs vorn links auf der Tischplatte. Stufe 1 wie in situ gemalt (Herkunft,
   * test/trophaeenzimmer.test.ts); in Stufe 2 und 3 an der gemessenen Vorderkante der Platte (−2 bzw. +2 px gegen
   * Stufe 1). Am Bezugspunkt `tisch` (+8 bzw. +11 px) ragte das Buch dort 5 px über die Kante (2026-11-17).
   */
  readonly abenteuerbuch: readonly [number, number];
  /** Sprossen und Vorhänge vor der Scheibe (Prioritätsmasken über dem Ausblick). */
  readonly vor_der_scheibe: readonly Polygon[];
}

function kontor(stufe: number, l: Lage): Variante {
  const [kx0, ky0, kx1, ky1] = l.kalender;
  const [fx0, fy0, fx1, fy1] = l.fenster;
  return {
    id: `kontor-${stufe}`,
    hintergrund: { standard: `kontor/kontor-${stufe}` },
    breite: KONTOR_BREITE,
    seitenreserve: { links: 344, rechts: 0 },
    blickStart: 800,
    weltmassstab: 0.78,
    licht: { art: 'warm', x: 0.43, y: 0.2 },
    masken: l.vor_der_scheibe,
    anker: {
      // Briefe liegen flach auf der Tischplatte (in situ gezeichnet, kontor-post-*)
      post: { x: l.tisch[0] - 115, y: l.tisch[1] + 18, b: 246 },
      // das Zuchtbuch liegt rechts flach auf dem Schreibtisch (in situ gezeichnet, kontor-zuchtbuch)
      zuchtbuch: { x: l.tisch[0] + 377, y: l.tisch[1] + 21, h: 72 },
      // das Abenteuerbuch liegt links auf dem Schreibtisch, unter der Wandkarte (in situ gezeichnet, kontor-abenteuerbuch;
      // Höhe aus der Herkunft)
      abenteuerbuch: { x: l.abenteuerbuch[0], y: l.abenteuerbuch[1], h: 44 },
      kalender: { x: Math.round((kx0 + kx1) / 2), y: ky1, b: kx1 - kx0, h: ky1 - ky0 },
      // Abreißkalender (in situ gezeichnet) über dem gemalten Monatskalender, den er ganz abdeckt
      abreisskalender: { x: Math.round((kx0 + kx1) / 2) - 2, y: ky1 + 9, b: kx1 - kx0 - 13 },
      // Handbuch auf dem obersten Brett des Regals
      handbuch: { x: l.handbuch[0], y: l.handbuch[1], h: 76 },
      ausblick: { x: Math.round((fx0 + fx1) / 2), y: fy1, b: fx1 - fx0, h: fy1 - fy0 },
      ...zettelPlaetze(l.schrank),
      // Zeichentisch im Bauwinkel (in situ gezeichnet, kontor-bautisch; beide Zustände auf einer Leinwand, Höhe des
      // Bilds 546 px bei 1,5-facher Vergrößerung)
      bautisch: { x: 1841, y: 792, h: 364 },
      // Tür ins Trophäenzimmer an der Seitenwand rechts, in situ gemalt (insitu.py `kontor-tuer-trophaeenzimmer`):
      // Fußpunkt (die rechte untere Ecke, der Boden fällt nach rechts) und Höhe aus der Herkunft (test/trophaeenzimmer.test.ts)
      tuer: { x: 2390, y: 835, h: 675 },
    },
    flaechen: {
      regal: rechteck(...l.regal),
      kalender: rechteck(...l.kalender),
      wandkarte: rechteck(...l.karte),
      standardtafel: rechteck(1040, 132, 1282, 358),
      pinnwand: rechteck(ARBEITSWAND.pinnwand[0] + l.schrank, ARBEITSWAND.pinnwand[1], ARBEITSWAND.pinnwand[2] + l.schrank, ARBEITSWAND.pinnwand[3]),
      aktenschrank: rechteck(ARBEITSWAND.aktenschrank[0] + l.schrank, ARBEITSWAND.aktenschrank[1], ARBEITSWAND.aktenschrank[2] + l.schrank, ARBEITSWAND.aktenschrank[3]),
      schreibtisch: [[380, 465], [1220, 465], [1222, 540], [1205, 812], [395, 812], [380, 540]],
      truhe: rechteck(...l.truhe),
      ausgang: rechteck(0, 872, KONTOR_BREITE, 900),
    },
  };
}

const sprossen = (x0: number, x1: number, y0: number, y1: number, senkrecht: number, waagrecht: readonly number[]): Polygon[] => [
  rechteck(senkrecht - 4, y0, senkrecht + 4, y1),
  ...waagrecht.map((y) => rechteck(x0, y - 4, x1, y + 4)),
];

export const KONTOR_1: Variante = kontor(1, {
  tisch: [600, 506], kalender: [828, 125, 1000, 330], fenster: [617, 117, 763, 383], karte: [230, 90, 540, 380],
  truhe: [15, 570, 275, 810], regal: [0, 90, 135, 600], schrank: 0, handbuch: [70, 239], abenteuerbuch: [451, 536],
  vor_der_scheibe: sprossen(617, 763, 117, 383, 690, [205, 301]),
});
export const KONTOR_2: Variante = kontor(2, {
  tisch: [613, 514], kalender: [848, 128, 1015, 328], fenster: [617, 117, 763, 386], karte: [245, 93, 543, 380],
  truhe: [30, 565, 285, 805], regal: [0, 95, 110, 600], schrank: -3, handbuch: [80, 239], abenteuerbuch: [464, 534],
  vor_der_scheibe: [
    ...sprossen(617, 763, 107, 386, 694, [206, 296]),
    [[595, 100], [660, 100], [655, 180], [637, 250], [622, 320], [630, 392], [595, 392]],
    [[718, 100], [775, 100], [775, 392], [760, 392], [762, 330], [750, 260], [735, 180]],
  ],
});
export const KONTOR_3: Variante = kontor(3, {
  tisch: [602, 517], kalender: [840, 124, 1010, 324], fenster: [617, 117, 763, 388], karte: [256, 94, 530, 380],
  truhe: [0, 570, 270, 800], regal: [0, 10, 250, 580], schrank: 2, handbuch: [55, 228], abenteuerbuch: [453, 538],
  vor_der_scheibe: [
    ...sprossen(617, 763, 100, 388, 684, [205, 298]),
    [[590, 95], [662, 95], [645, 180], [622, 250], [606, 330], [615, 394], [590, 394]],
    [[708, 95], [775, 95], [775, 394], [760, 394], [757, 330], [748, 265], [728, 180]],
  ],
});

export const KONTOR_VARIANTEN: readonly Variante[] = [KONTOR_1, KONTOR_2, KONTOR_3];
