/**
 * Trainingsplatz (ADR 0022) als Panorama im Freien (2800 px, scrollt): eine Wiese mit Zaun und vier Stellplätzen
 * nebeneinander. Darauf stehen die Anlagen (Präsentationsring, Flugparcours, Schießstand, Kampfring) als eingesetzte
 * Bildteile je Stufe. Ungebaute Anlagen zeigen nur die Wiese.
 *
 * Maßstab: Menschenmaß im Freien, etwas näher als die Stadt (Weltmaßstab 0,36: ein Mensch ≈ 200 px). Keine Drachen.
 * Der Hintergrund ist gemalt (werkzeuge/raeume: Skizze nach `layout.TRAININGSPLATZ`, dieselben Stellplätze wie hier,
 * abgeglichen in test/trainingsplatz.test.ts).
 *
 * Anker: `stellplatz-1…4` (Mitte der Vorderkante eines Stellplatzes, Breite `b`; Schild), `anlage-<anlage>-<stufe>`
 * (Lage des gemalten Bildteils, `ANLAGEN_LAGE`), `coach-<i>-1`, `coach-<i>-2` (Fußpunkte der Coaches vor Stellplatz i).
 * `trainingstafel` (Fußpunkt der Tafel am Weg). Fläche: `ausgang` (Weg vorn). Keine Masken.
 */
import type { AnlageId } from '@drachen/kern';
import { gibtBild } from '../bilder.ts';
import type { Anker, Variante } from '../typen.ts';

const TRAININGSPLATZ_BREITE = 2800;

/** Zahl der Stellplätze im Bild: einer je Anlage. */
export const STELLPLAETZE = 4;

/** Stellplatz jeder Anlage (1 … `STELLPLAETZE`). Vollständig über die Anlagen: Eine neue verlangt hier ihren Platz. */
export const STELLPLATZ_DER_ANLAGE = {
  praesentationsring: 1,
  flugparcours: 2,
  schiessstand: 3,
  kampfring: 4,
} as const satisfies Readonly<Record<AnlageId, number>>;

/** Mitten der Stellplätze (x) und ihre Vorderkante (y); gleich in werkzeuge/raeume/layout.py (`TRAININGSPLATZ`). */
const MITTEN = [470, 1110, 1750, 2390] as const;
const FUSS = 760;
const ANLAGE_BREITE = 560;
/** Höhe eines Menschen vor den Anlagen. */
export const PERSON_HOEHE = 200;

/** Ausbaustufen der Anlagen mit eigenem Bild. */
export type AnlageBild = `${AnlageId}-${1 | 2}`;

/**
 * Lage der gemalten Anlagen je Stufe (Anker `anlage-<anlage>-<stufe>`): Fußpunkt, wie das Manifest ihn im Bild misst,
 * und Breite auf der Bühne – so steht jeder Bildteil genau dort, wo er auf das Panorama gemalt wurde
 * (werkzeuge/raeume/insitu.py, Aufträge `tp-…`; abgeglichen mit `bbox_buehne` der Herkunft in
 * test/trainingsplatz.test.ts). Vollständig über Anlagen und Stufen.
 */
export const ANLAGEN_LAGE = {
  'praesentationsring-1': { x: 478, y: 742, b: 555 },
  'praesentationsring-2': { x: 476, y: 742, b: 647 },
  'flugparcours-1': { x: 1089, y: 735, b: 571 },
  'flugparcours-2': { x: 1057, y: 740, b: 592 },
  'schiessstand-1': { x: 1615, y: 745, b: 453 },
  'schiessstand-2': { x: 1666, y: 747, b: 492 },
  'kampfring-1': { x: 2396, y: 728, b: 543 },
  'kampfring-2': { x: 2396, y: 736, b: 731 },
} as const satisfies Readonly<Record<AnlageBild, Anker>>;

/**
 * Trainingstafel vorn am Weg zwischen Flugparcours und Schießstand (Spieltest 10, B2): Fußpunkt und Breite wie in situ
 * gemalt (werkzeuge/raeume/insitu.py, Auftrag `tp-trainingstafel`; abgeglichen in test/trainingsplatz.test.ts).
 */
export const TRAININGSTAFEL_LAGE = { x: 1430, y: 859, b: 115 } as const satisfies Anker;
/** Schieferfläche der Tafel (Bildanteile links, oben, rechts, unten) für die Kreideschrift. */
export const TRAININGSTAFEL_FLAECHE = [0.17, 0.1, 0.84, 0.62] as const;

function stellplatzAnker(): Record<string, Anker> {
  const a: Record<string, Anker> = {};
  MITTEN.forEach((x, i) => {
    a[`stellplatz-${i + 1}`] = { x, y: FUSS, b: ANLAGE_BREITE };
    a[`coach-${i + 1}-1`] = { x: x + 200, y: 850, h: PERSON_HOEHE };
    a[`coach-${i + 1}-2`] = { x: x - 200, y: 850, h: PERSON_HOEHE };
  });
  for (const [k, lage] of Object.entries(ANLAGEN_LAGE)) a[`anlage-${k}`] = lage;
  a.trainingstafel = TRAININGSTAFEL_LAGE;
  return a;
}

export const TRAININGSPLATZ: Variante = {
  id: 'trainingsplatz',
  hintergrund: {
    standard: 'trainingsplatz/trainingsplatz',
    ...(gibtBild('trainingsplatz/trainingsplatz-fruehling') ? { fruehling: 'trainingsplatz/trainingsplatz-fruehling' } : {}),
    ...(gibtBild('trainingsplatz/trainingsplatz-herbst') ? { herbst: 'trainingsplatz/trainingsplatz-herbst' } : {}),
    ...(gibtBild('trainingsplatz/trainingsplatz-winter') ? { winter: 'trainingsplatz/trainingsplatz-winter' } : {}),
  },
  breite: TRAININGSPLATZ_BREITE,
  blickStart: MITTEN[1],
  weltmassstab: 0.36,
  licht: { art: 'tag', x: 0.2, y: 0 },
  anker: stellplatzAnker(),
  masken: [],
  // der Baum links (am Bild gemessen, test/raum-belegt.test.ts)
  belegt: { baum: [[0, 0], [370, 0], [370, 600], [0, 600]] },
  flaechen: {
    ausgang: [[0, 870], [TRAININGSPLATZ_BREITE, 870], [TRAININGSPLATZ_BREITE, 900], [0, 900]],
  },
};
