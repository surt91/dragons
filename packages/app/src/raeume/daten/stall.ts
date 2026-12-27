/**
 * Stall von vorn (Entscheidung 2026-11-08, raumansichten.md): drei Ausbaustufen – Holzstall 3, Fachwerkstall 5,
 * Steinstall 8 Boxen – als Boxfronten mit hoher Türöffnung und Halbtür. Der Drache schaut mit Hals und Kopf über die
 * Halbtür (Boxtür-Pose der Darstellung); den ganzen Drachen zeigt die Boxansicht.
 *
 * Weltbild „Drachen sind größer als Menschen“: Die Architektur hat Drachenmaß (Türöffnung ≈ 4,3 m, Halbtür ≈ 1,6 m,
 * breiter Gang), Menschen an der Boxfront sind ≈ 245 px hoch (`MENSCH_IN_DRACHENRAEUMEN`). Etwa vier Boxen je
 * Bildschirmbreite; der Holzstall passt auf eine Bühne (1598 px), Fachwerk- (2498 px) und Steinstall (3802 px) sind
 * Panoramen. Gemalt in werkzeuge/raeume aus Blockout-Skizzen (layout.STALL_FRONT, skizze-stall-front-<stufe>) im Stil
 * der bisherigen Stufen; das dunkle Innere der Boxen (Bretter, Balken, Stroh; je Stufe eines für alle Boxen) ist
 * eingemalt (boxinneres.py). Die Türen sind am Bild gemessen (`anker.py tueren`, layout.STALL_FRONT_GEMESSEN).
 *
 * Anker je Box i:
 * - `tuer-i` – **Türkanten-Anker**: Mitte der Türöffnung auf der Oberkante der Halbtür (`b` = lichte Türbreite). Hier
 *   kreuzt der Hals des Drachen die Türkante.
 * - `fressen-i` – Schnauzenspitze des fressenden Drachen im Trog, knapp hinter dem vorderen Trogrand (unter der
 *   Türkante, damit nur der Rand die Spitze verdeckt).
 * - `trog-i` – Futtertrog, der außen an der Halbtür hängt (rechts), Fußpunkt des Bildes. Er liegt in zwei Ebenen um den
 *   Kopf des fressenden Drachen: der ganze Trog mit Futter vor dem Hals, der vordere Rand (`stall/tuertrog-rand`) vor
 *   dem Kopf (Standlinien in `stall.ts`, `trogEbenen`). Der Rand schließt mit der Türkante ab; in situ gezeichnet (werkzeuge/raeume/insitu.py, `stall-trog-*`).
 * - `schild-i` – gemaltes Namensschild am Sturz über der Tür (Fußpunkt, `b` = Breite).
 * - `rosette-i` – erste Rosette links oben auf der Halbtür (weitere rücken nach rechts).
 * Dazu `not-i` (Notunterbringung im Gang), `warnschild` (an der Stirnwand), `tafel` (gemalte Schiefertafel an der
 * Stirnwand) und `person-i` (Stallbursche, Coaches). Flächen: `tuer-i` (Türöffnung samt Halbtür), `ausgang`.
 *
 * Maßstab (Durchsicht 2026-11-13, prototypen/stilproben/massstab/README.md): Die Boxfront ist für Menschen gemalt, die
 * an der Wand stehen. Die Personen stehen deshalb am Wandfuß (Stall 1 y 742, Stall 2 und 3 ≈ 725), nicht vorn im Gang;
 * dort messen Halbtür ≈ 1,6 m und Tür ≈ 4,2 m gegen den Menschen (244 px = 1,75 m). Links stehen sie vor dem Pfosten
 * neben der Stirnwand (frei von Tafel und Warnschild), rechts an der Stirnwand bzw. im Holzstall vor dem Pfosten neben
 * dem Strohballen. Drachen der Notunterbringung bleiben vorn im Gang (y 884).
 * Tafel, Warnschild, Strohlager, Trog, Namensschild und Rosetten sind in situ im Holzstall gezeichnet (Arbeitspaket 5,
 * werkzeuge/raeume/insitu.py `stall-*`); Größen und Lagen hier nach den Ausschnitten. Namensschild und Tafel sind
 * größer als gezeichnet, damit ihre Schrift bei 1280 × 720 über der Lesegrenze bleibt (`LESEGRENZE`, geometrie.ts).
 * Keine Prioritätsmasken: Was vom Hals unter der Türkante liegt, schneidet die Bühne weg (`BoxtuerAngabe`).
 */
import { MENSCH_IN_DRACHENRAEUMEN } from '../drachenmassstab.ts';
import { rechteck } from '../geometrie.ts';
import type { Anker, Polygon, Variante } from '../typen.ts';

interface StallFront {
  readonly id: string;
  readonly breite: number;
  /** Türöffnungen [x0, x1] (gemessen). */
  readonly tueren: readonly (readonly [number, number])[];
  /** Unterkante des Sturzes bzw. Scheitel des Bogens, Oberkante der Halbtür (Türkante), Fuß der Boxfront. */
  readonly sturz: number;
  readonly kante: number;
  readonly schwelle: number;
  /** Notunterbringung im Gang (Mitte der Strohlager). */
  readonly not: readonly number[];
  /** Schiefertafel und Warnschild an der linken Stirnwand (x, Fußpunkt y). */
  readonly tafel: readonly [number, number];
  readonly warnschild: readonly [number, number];
  /**
   * Stallbursche und Coaches: x links und rechts, frei von den Türen (halbe Figurenbreite Abstand). Der Fußpunkt liegt
   * `PERSON_VORTRITT` vor dem Fuß der Boxfront im Gang: Am Wandfuß standen sie wie an die Wand geklebt und halb vor der
   * ersten Tür (Spieltest 2, Nr. 8).
   */
  readonly personen: readonly [number, number];
  readonly wandfuss: number;
}

/** Gemalte Größen in Bühnenpixeln (Drachenmaß: Mensch ≈ 245 px). */
export const STALL_MASSE = {
  /** Breite des Namensschilds (Messing auf Eiche) und des Trogs an der Tür, Höhe einer Rosette. */
  schild: 196,
  trog: 146,
  rosette: 70,
  /** Abstand der Rosetten auf der Tür. */
  rosettenAbstand: 35,
  tafel: 220,
  warnschild: 124,
  person: MENSCH_IN_DRACHENRAEUMEN,
} as const;

/** So weit (Bühnenpixel) stehen Stallbursche und Coaches vor dem Wandfuß im Gang. */
const PERSON_VORTRITT = 50;

function stall(m: StallFront): Variante {
  const anker: Record<string, Anker> = {};
  const flaechen: Record<string, Polygon> = {};
  m.tueren.forEach(([x0, x1], i) => {
    const n = i + 1;
    const mitte = Math.round((x0 + x1) / 2);
    const trogX = x1 - 75;
    anker[`tuer-${n}`] = { x: mitte, y: m.kante, b: x1 - x0 };
    // Trog in situ gemessen (Stall 1, Box 1): Fuß 42 px unter der Türkante, Oberkante des vorderen Rands 1,5 px
    // über ihr; die Schnauzenspitze liegt 7 px unter der Türkante, also 8 px hinter dem Rand
    anker[`trog-${n}`] = { x: trogX, y: m.kante + 42, b: STALL_MASSE.trog };
    anker[`fressen-${n}`] = { x: trogX, y: m.kante + 7 };
    anker[`schild-${n}`] = { x: mitte, y: m.sturz - 1, b: STALL_MASSE.schild };
    anker[`rosette-${n}`] = { x: x0 + 30, y: m.kante + 108, h: STALL_MASSE.rosette };
    flaechen[`tuer-${n}`] = rechteck(x0, m.sturz, x1, m.schwelle);
  });
  m.not.forEach((x, i) => (anker[`not-${i + 1}`] = { x, y: 884, b: 320, h: 69 }));
  anker['tafel'] = { x: m.tafel[0], y: m.tafel[1], h: STALL_MASSE.tafel };
  anker['warnschild'] = { x: m.warnschild[0], y: m.warnschild[1], h: STALL_MASSE.warnschild };
  anker['person-1'] = { x: m.personen[0], y: m.wandfuss + PERSON_VORTRITT, h: STALL_MASSE.person };
  anker['person-2'] = { x: m.personen[1], y: m.wandfuss + PERSON_VORTRITT, h: STALL_MASSE.person };
  flaechen['ausgang'] = [[0, 872], [m.breite, 872], [m.breite, 900], [0, 900]];
  return {
    id: m.id,
    hintergrund: { standard: `stall/${m.id}` },
    breite: m.breite,
    // Beim ersten Betreten steht die erste Box im Bild (Auftraggeber 2026-12-27); der Holzstall ist kein Panorama
    blickStart: 800,
    // Menschen und Architektur: Mensch 1,8 m = 180 E (Weltbild 1 E ≈ 1 cm) ≈ 244 px; Drachen: Raumklasse `nah`
    weltmassstab: 1.36,
    drachen: 'nah',
    licht: { art: 'warm', x: 0.1, y: 0 },
    anker,
    masken: [],
    belegt: {},
    flaechen,
  };
}

/** Holzstall, 3 Boxen: rohe Bretter, Pfosten und Sturz aus Balken, Putz an den Stirnwänden, Heu rechts. */
export const STALL_1: Variante = stall({
  id: 'stall-1', breite: 1598,
  tueren: [[327, 610], [699, 982], [1082, 1352]],
  sturz: 145, kante: 515, schwelle: 735,
  not: [760, 1200, 430],
  tafel: [116, 446], warnschild: [118, 611],
  personen: [272, 1415], wandfuss: 742,
});

/** Fachwerkstall, 5 Boxen: Eichenpfosten mit Laternen, weiße Gefache über dem Sturz, Halbtüren mit Messing. */
const STALL_2: Variante = stall({
  id: 'stall-2', breite: 2498,
  tueren: [[350, 651], [747, 1047], [1146, 1446], [1540, 1843], [1937, 2237]],
  sturz: 150, kante: 508, schwelle: 715,
  not: [1290, 1900, 690],
  tafel: [135, 426], warnschild: [135, 595],
  personen: [295, 2420], wandfuss: 726,
});

/** Steinstall, 8 Boxen unter Rundbögen mit Schlussstein, Pfeiler mit Bannern und Laternen, Steinplatten im Gang. */
const STALL_3: Variante = stall({
  id: 'stall-3', breite: 3802,
  tueren: [[395, 667], [800, 1069], [1203, 1471], [1603, 1881], [2009, 2285], [2413, 2685], [2815, 3086], [3220, 3492]],
  sturz: 140, kante: 519, schwelle: 712,
  not: [1440, 2240, 3040],
  tafel: [104, 446], warnschild: [130, 608],
  personen: [340, 3715], wandfuss: 724,
});

export const STALL_VARIANTEN: readonly Variante[] = [STALL_1, STALL_2, STALL_3];
