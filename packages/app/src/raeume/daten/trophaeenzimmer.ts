/**
 * Trophäenzimmer (ADR 0023) hinter der Tür im Kontor: ein feierlicher Raum als Panorama (2600 px, scrollt), je
 * Ausbaustufe des Kontors ein Hintergrund. Von links: Tür zurück ins Kontor, Pokalschrank, Wandstück (Urkunde des ersten
 * Meistertitels), Vitrine, Erinnerungswand mit dem Schubladenschrank darunter (Ehrenplatz auf seiner Platte), vorn
 * rechts die Truhe.
 *
 * Pokalschrank, Vitrine und Rahmen wachsen mit der Stufe (Maße aus dem Kern, `TROPHAEENZIMMER_STUFEN`): Der Schrank
 * bekommt Fächer nach oben und Plätze zur Seite, die Vitrine Reihen und Felder, die Wand mehr Rahmen. Die Unterkante
 * bleibt stehen, die Mitte auch.
 *
 * Maßstab: Menschenmaß wie im Kontor, etwas näher (Weltmaßstab 1,0); die gemalten Trophäen stehen größer als im Kontor
 * (`TROPHAEEN_ZOOM_ZIMMER`). Keine Drachen im Raum (nur Bildnisse in den Rahmen).
 *
 * Hintergründe gemalt nach der Skizze aus `werkzeuge/raeume/layout.py` (`TROPHAEENZIMMER`, dieselben Maße wie hier;
 * test/trophaeenzimmer.test.ts gleicht sie ab), Stufe 2 und 3 als Ausbau des Bilds der Stufe 1
 * (`werkzeuge/raeume/trophaeenzimmer.py`): Die Möbel sind leer gemalt, die Stücke setzt die App hinein.
 *
 * Anker: `pokalschrank` und `vitrine` (linke Unterkante des Rasters, `b` = Breite; die Zellgröße steht in `ZELLE`),
 * `rahmen-1…n` (Unterkante eines Rahmens, `h` = Rahmenhöhe), `ehrenplatz` (Fuß des Stücks auf dem Schubladenschrank),
 * `wandstueck-<id>` (Unterkante eines Wandstücks). Flächen: `pokalschrank`, `vitrine`, `schubladenschrank`, `truhe`,
 * `tuer` (zurück ins Kontor). Keine Masken.
 */
import { type Rastermass, TROPHAEENZIMMER_STUFEN, type WandstueckId } from '@drachen/kern';
import { istPlatzhalter } from '../bilder.ts';
import type { Anker, Polygon, Variante } from '../typen.ts';
import type { Raster } from '../../lib/trophaeenzimmer.ts';

export const TROPHAEENZIMMER_BREITE = 2600;

/** Größe einer Zelle in Bühnenpixeln: ein Platz im Pokalschrank (Fachhöhe), ein Feld der Vitrine. */
export const ZELLE = {
  pokalschrank: { b: 100, h: 150 },
  vitrine: { b: 80, h: 80 },
} as const satisfies Readonly<Record<Raster, { readonly b: number; readonly h: number }>>;

/** Waagrechte Mitte und Unterkante (unterstes Fach bzw. unterste Reihe) der Raster. */
export const RASTER_LAGE = {
  pokalschrank: { mitte: 560, unten: 740 },
  vitrine: { mitte: 1240, unten: 700 },
} as const satisfies Readonly<Record<Raster, { readonly mitte: number; readonly unten: number }>>;

/** Erinnerungswand: Mitte, Rahmengröße, Abstand; zwei Reihen (oben die größere Hälfte), Unterkante der unteren Reihe. */
export const WAND = { mitte: 2000, rahmenB: 120, rahmenH: 148, abstandX: 150, unten: 430, reiheH: 170 } as const;

/** Schubladenschrank unter der Wand (Platte bei `oben`), mit dem Ehrenplatz in der Mitte der Platte. */
export const SCHUBLADENSCHRANK = { x0: 1680, x1: 2320, oben: 600, unten: 800 } as const;

/**
 * Feste Plätze der Wandstücke (Fuß, Höhe des gemalten Bilds): die Urkunde zwischen Pokalschrank und Vitrine. Das Bild
 * deckt die helle Stelle mit Haken im Raumbild (layout.py `wandstuecke`: Mitte 905, Unterkante 400, 112 × 140) ganz ab.
 */
export const WANDSTUECK_PLATZ = {
  meisterurkunde: { x: 905, y: 406, h: 170 },
} as const satisfies Readonly<Record<WandstueckId, Anker>>;

/** Höhe eines Stücks auf dem Ehrenplatz. */
export const EHRENPLATZ_HOEHE = 130;

const rechteck = (x0: number, y0: number, x1: number, y1: number): Polygon => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** Linke obere Ecke und Größe eines Rasters bei diesem Maß (die Unterkante und die Mitte bleiben stehen). */
export function rasterRechteck(moebel: Raster, mass: Rastermass): { x: number; y: number; b: number; h: number } {
  const z = ZELLE[moebel];
  const l = RASTER_LAGE[moebel];
  const b = mass.spalten * z.b, h = mass.zeilen * z.h;
  return { x: l.mitte - b / 2, y: l.unten - h, b, h };
}

/** Unterkanten-Mitten der Rahmen: zwei Reihen, oben die größere Hälfte, jede Reihe mittig unter `WAND.mitte`. */
export function rahmenLagen(zahl: number): Anker[] {
  const oben = Math.ceil(zahl / 2);
  const reihe = (n: number, y: number) => Array.from({ length: n }, (_, i) => ({ x: WAND.mitte + (i - (n - 1) / 2) * WAND.abstandX, y, h: WAND.rahmenH }));
  return [...reihe(oben, WAND.unten - WAND.reiheH), ...reihe(zahl - oben, WAND.unten)];
}

function variante(stufe: number): Variante {
  const m = TROPHAEENZIMMER_STUFEN[stufe - 1]!;
  const schrank = rasterRechteck('pokalschrank', m.pokalschrank);
  const vitrine = rasterRechteck('vitrine', m.vitrine);
  const rand = 20;
  const anker: Record<string, Anker> = {
    pokalschrank: { x: schrank.x, y: schrank.y + schrank.h, b: schrank.b },
    vitrine: { x: vitrine.x, y: vitrine.y + vitrine.h, b: vitrine.b },
    ehrenplatz: { x: WAND.mitte, y: SCHUBLADENSCHRANK.oben, h: EHRENPLATZ_HOEHE },
  };
  rahmenLagen(m.rahmen).forEach((a, i) => (anker[`rahmen-${i + 1}`] = a));
  for (const [id, a] of Object.entries(WANDSTUECK_PLATZ)) anker[`wandstueck-${id}`] = a;
  const hintergrund = `trophaeenzimmer/trophaeenzimmer-${stufe}`;
  return {
    id: `trophaeenzimmer-${stufe}`,
    hintergrund: { standard: hintergrund },
    breite: TROPHAEENZIMMER_BREITE,
    blickStart: 1100,
    weltmassstab: 1,
    licht: { art: 'warm', x: 0.5, y: 0 },
    platzhalter: istPlatzhalter(hintergrund) ? `Trophäenzimmer (Stufe ${stufe}): Platzhalter-Skizze` : undefined,
    anker,
    masken: [],
    flaechen: {
      pokalschrank: rechteck(schrank.x - rand, schrank.y - rand, schrank.x + schrank.b + rand, 800),
      vitrine: rechteck(vitrine.x - rand, vitrine.y - rand, vitrine.x + vitrine.b + rand, 800),
      schubladenschrank: rechteck(SCHUBLADENSCHRANK.x0, SCHUBLADENSCHRANK.oben, SCHUBLADENSCHRANK.x1, SCHUBLADENSCHRANK.unten),
      truhe: rechteck(2330, 700, 2550, 860),
      tuer: rechteck(60, 230, 240, 800),
    },
  };
}

/** Je Ausbaustufe des Kontors eine Variante (so viele wie `TROPHAEENZIMMER_STUFEN`). */
export const TROPHAEENZIMMER_VARIANTEN: readonly Variante[] = TROPHAEENZIMMER_STUFEN.map((_, i) => variante(i + 1));
