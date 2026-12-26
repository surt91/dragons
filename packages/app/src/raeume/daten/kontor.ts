/**
 * Kontor (Wohnhaus): Stube → Arbeitszimmer → Bibliothek. Bilder aus werkzeuge/raeume (Stufe 2 und 3 als Bearbeitung
 * der Stube, Möbel bleiben an ihrem Platz – Anker je Stufe um wenige Pixel verschoben).
 *
 * Anker: `post` (Poststapel auf dem Schreibtisch), `zuchtbuch` (Buch rechts auf dem Schreibtisch), `kalender` (Kalenderblatt über dem gemalten Wandkalender), `ausblick`
 * (Ausblick je Jahreszeit über der ganzen Fensterscheibe), `zettel-1` … `zettel-7` (Zettel an der gemalten Pinnwand,
 * dringendste zuerst: Fuß unten Mitte; ADR 0030), `bautisch-plan` (aufgerollter Plan vorn auf dem Zeichentisch).
 * Masken: Fenstersprossen und Vorhänge liegen über dem Ausblick.
 * Flächen: `schreibtisch`, `kalender`, `pinnwand`, `aktenschrank`, `truhe`, `regal`, `wandkarte`, `standardtafel` (die grüne Tafel
 * rechts vom Kalender), `bautisch` (Zeichentisch im Bauwinkel rechts), `tuer` (Tür ins Trophäenzimmer an der rechten
 * Seitenwand), `ausgang`. Tisch und Tür sind ins Raumbild gemalt (werkzeuge/raeume/einmalen.py); ihre Flächen sind die
 * Lage aus der Herkunft der Raumbilder (`eingemalt`, test/trophaeenzimmer.test.ts), in allen Stufen gleich.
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
    belegt: {},
    anker: {
      // Briefe liegen flach auf der Tischplatte (in situ gezeichnet, kontor-post-*)
      post: { x: l.tisch[0] - 115, y: l.tisch[1] + 18, b: 246 },
      // das Zuchtbuch liegt rechts flach auf dem Schreibtisch (in situ gezeichnet, kontor-zuchtbuch)
      zuchtbuch: { x: l.tisch[0] + 377, y: l.tisch[1] + 21, h: 72 },
      kalender: { x: Math.round((kx0 + kx1) / 2), y: ky1, b: kx1 - kx0, h: ky1 - ky0 },
      // Abreißkalender mittig im Wandfeld zwischen Fensterrahmen und Standardtafel (G1). Der Holzrand rechts vom Blatt
      // ist um 12 px gekürzt (Blatt mittig auf der Unterlage, Auftraggeber 2026-12-10); die Breite folgt, damit die Höhe bleibt.
      abreisskalender: { x: Math.round((kx0 + kx1) / 2), y: ky1 + 9, b: kx1 - kx0 - 21 },
      // Handbuch auf dem obersten Brett des Regals
      handbuch: { x: l.handbuch[0], y: l.handbuch[1], h: 76 },
      ausblick: { x: Math.round((fx0 + fx1) / 2), y: fy1, b: fx1 - fx0, h: fy1 - fy0 },
      ...zettelPlaetze(l.schrank),
      // aufgerollter Plan vorn auf dem Brett des eingemalten Zeichentischs (Lage aus der Herkunft von
      // `kontor/bautisch-rolle`, test/raeume.test.ts)
      'bautisch-plan': { x: 1820, y: 589, h: 54 },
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
      bautisch: rechteck(1614, 456, 2006, 744),
      tuer: rechteck(2202, 42, 2424, 860),
      ausgang: rechteck(0, 872, KONTOR_BREITE, 900),
    },
  };
}

/** Sprossen vor der Scheibe; `halb` ist ihre halbe Breite, wie sie gemalt ist. */
const sprossen = (x0: number, x1: number, y0: number, y1: number, senkrecht: number, waagrecht: readonly number[], halb = 4): Polygon[] => [
  rechteck(senkrecht - halb, y0, senkrecht + halb, y1),
  ...waagrecht.map((y) => rechteck(x0, y - halb, x1, y + halb)),
];

const KONTOR_1: Variante = kontor(1, {
  tisch: [600, 506], kalender: [840, 125, 1010, 330], fenster: [617, 117, 763, 383], karte: [230, 90, 540, 380],
  truhe: [15, 570, 275, 810], regal: [0, 90, 135, 600], schrank: 0, handbuch: [70, 239],
  vor_der_scheibe: sprossen(617, 763, 117, 383, 690, [205, 301]),
});
// Stufe 2 und 3: Die Vorhänge folgen der gemalten Kante bis zum Raffband und darunter; die Scheibe beginnt unter dem
// Rahmen. Laufen sie zu weit außen, stehen Reste der gemalten Vorhänge neben den Sprossen vor dem Ausblick.
const KONTOR_2: Variante = kontor(2, {
  tisch: [613, 514], kalender: [856, 125, 1026, 330], fenster: [620, 124, 770, 384], karte: [245, 93, 543, 380],
  truhe: [30, 565, 285, 805], regal: [0, 95, 110, 600], schrank: -3, handbuch: [80, 239],
  vor_der_scheibe: [
    ...sprossen(620, 770, 124, 384, 691.7, [207.7, 297.7], 4.3),
    [[595, 100], [676, 100], [674, 136], [665, 192], [652, 254], [641, 301], [625, 343], [630, 363], [635, 397], [595, 397]],
    [[720, 100], [785, 100], [785, 397], [757, 397], [763, 366], [767, 343], [753.5, 301], [742.5, 254], [731.5, 192], [722, 136]],
  ],
});
const KONTOR_3: Variante = kontor(3, {
  tisch: [602, 517], kalender: [849, 125, 1019, 330], fenster: [610, 123, 764, 387], karte: [256, 94, 530, 380],
  truhe: [0, 570, 270, 800], regal: [0, 10, 250, 580], schrank: 2, handbuch: [55, 228],
  vor_der_scheibe: [
    ...sprossen(610, 764, 123, 387, 683, [207.5, 297.7], 4.7),
    [[585, 95], [665, 95], [663.5, 136], [655.5, 192], [644.5, 254], [632, 301], [614.5, 344], [619, 366], [623, 398], [585, 398]],
    [[710.5, 95], [780, 95], [780, 398], [752, 398], [757.5, 366], [760, 344], [743, 301], [731.5, 254], [721.5, 192], [713, 136]],
  ],
});

export const KONTOR_VARIANTEN: readonly Variante[] = [KONTOR_1, KONTOR_2, KONTOR_3];
