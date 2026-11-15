/**
 * Trainingsplatz (ADR 0022) als Panorama im Freien (2800 px, scrollt): eine Wiese mit Zaun und vier Stellplätzen
 * nebeneinander. Auf drei stehen die Anlagen (Präsentationsring, Flugparcours, Schießstand) als eingesetzte Bildteile je
 * Stufe; der vierte bleibt frei für den Kampfring. Ungebaute Anlagen zeigen nur die Wiese.
 *
 * Maßstab: Menschenmaß im Freien, etwas näher als die Stadt (Weltmaßstab 0,36: ein Mensch ≈ 200 px). Keine Drachen.
 * Hintergrund und Bildteile sind Platzhalter-Skizzen (`werkzeuge/platzhalter.py`, Lage dort in `TP_*`), bis sie gemalt
 * sind; ein gemaltes Bild unter demselben Schlüssel ersetzt sie ohne Codeänderung.
 *
 * Anker: `stellplatz-1…4` (Mitte der Vorderkante einer Anlage, Breite `b`), `coach-<i>-1`, `coach-<i>-2` (Fußpunkte der
 * Coaches vor Stellplatz i). Fläche: `ausgang` (Weg vorn). Keine Masken.
 */
import type { AnlageId } from '@drachen/kern';
import { istPlatzhalter } from '../bilder.ts';
import type { Anker, Variante } from '../typen.ts';

export const TRAININGSPLATZ_BREITE = 2800;

/** Zahl der Stellplätze im Bild: drei Anlagen und einer für den Kampfring. */
export const STELLPLAETZE = 4;

/**
 * Stellplatz jeder Anlage (1 … `STELLPLAETZE`). Vollständig über die Anlagen: Kommt der Kampfring dazu, verlangt der
 * Compiler hier seinen Platz (frei ist Nummer 4).
 */
export const STELLPLATZ_DER_ANLAGE = {
  praesentationsring: 1,
  flugparcours: 2,
  schiessstand: 3,
} as const satisfies Readonly<Record<AnlageId, number>>;

/** Mitten der Stellplätze (x) und ihre Vorderkante (y); passend zur Skizze. */
const MITTEN = [470, 1110, 1750, 2390] as const;
const FUSS = 760;
const ANLAGE_BREITE = 560;
/** Höhe eines Menschen vor den Anlagen. */
export const PERSON_HOEHE = 200;

function stellplatzAnker(): Record<string, Anker> {
  const a: Record<string, Anker> = {};
  MITTEN.forEach((x, i) => {
    a[`stellplatz-${i + 1}`] = { x, y: FUSS, b: ANLAGE_BREITE };
    a[`coach-${i + 1}-1`] = { x: x + 200, y: 850, h: PERSON_HOEHE };
    a[`coach-${i + 1}-2`] = { x: x - 200, y: 850, h: PERSON_HOEHE };
  });
  return a;
}

export const TRAININGSPLATZ: Variante = {
  id: 'trainingsplatz',
  hintergrund: { standard: 'trainingsplatz/trainingsplatz' },
  breite: TRAININGSPLATZ_BREITE,
  blickStart: MITTEN[1],
  weltmassstab: 0.36,
  licht: { art: 'tag', x: 0.2, y: 0 },
  platzhalter: istPlatzhalter('trainingsplatz/trainingsplatz') ? 'Trainingsplatz: Platzhalter-Skizze' : undefined,
  anker: stellplatzAnker(),
  masken: [],
  flaechen: {
    ausgang: [[0, 870], [TRAININGSPLATZ_BREITE, 870], [TRAININGSPLATZ_BREITE, 900], [0, 900]],
  },
};
