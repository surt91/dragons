/**
 * Boxansicht: ein Drache groß, mit Porträt, Steckbrief, Lebensbuch und den Gegenständen für die Zuwendung.
 *
 * Noch ohne eigenes Bild: Die Hintergründe sind vergrößerte, abgedunkelte Ausschnitte aus Stall, Bruthaus bzw.
 * Übersicht (Platzhalter). Je Ort eine Variante: `box-stall` (Box im Stall), `box-nest` (Schlüpfling im Bruthaus),
 * `box-wiese` (Ruheständler auf der Sonnenwiese).
 *
 * Anker: `drache` (waagrecht mittig, Bodenlinie), `schild` (Namensschild), `trog`, `portraet` (Rahmen, Unterkante),
 * `pergament` (Steckbrief), `lebensbuch`, `buerste` (pflegen), `ball` (spielen), `sattel` (trainieren).
 * Flächen: `ausgang`.
 */
import { gibtBild } from '../bilder.ts';
import type { HintergrundBild, Variante } from '../typen.ts';

const GEGENSTAENDE = {
  schild: { x: 518, y: 70 },
  portraet: { x: 1370, y: 450, b: 230, h: 270 },
  pergament: { x: 1026, y: 380, b: 118, h: 150 },
  sattel: { x: 1026, y: 590, b: 170, h: 130 },
  buerste: { x: 1250, y: 872, b: 150, h: 66 },
  ball: { x: 1405, y: 874, b: 92, h: 92 },
  lebensbuch: { x: 1530, y: 876, b: 110, h: 76 },
} as const;

const AUSGANG = { ausgang: [[0, 884], [1600, 884], [1600, 900], [0, 900]] } as const;

/** Gemaltes Bild unter `schluessel`, sonst der Platzhalter (vergrößerter Ausschnitt). */
const oder = (schluessel: string, ersatz: HintergrundBild): HintergrundBild => (gibtBild(schluessel) ? schluessel : ersatz);
const ph = (schluessel: string, text: string): string | undefined => (gibtBild(schluessel) ? undefined : text);

export const BOX_STALL: Variante = {
  id: 'box-stall',
  hintergrund: { standard: oder('box/box-stall', [{ bild: 'stall/stall-1', ausschnitt: [60, 260, 860, 710], filter: 'blur(1.4px) brightness(.8) saturate(.92)' }]) },
  breite: 1600,
  weltmassstab: 1.3,
  licht: { art: 'warm', x: 0.2, y: 0 },
  platzhalter: ph('box/box-stall', 'Boxansicht: vergrößerter Stall als Platzhalter'),
  anker: { ...GEGENSTAENDE, drache: { x: 518, y: 822 }, trog: { x: 930, y: 890, b: 270 } },
  masken: [],
  flaechen: AUSGANG,
};

export const BOX_NEST: Variante = {
  id: 'box-nest',
  hintergrund: { standard: oder('box/box-nest', [{ bild: 'bruthaus/bruthaus-1', ausschnitt: [380, 450, 1180, 900], filter: 'blur(1px) brightness(.85)' }]) },
  breite: 1600,
  weltmassstab: 1.3,
  licht: { art: 'warm', x: 0.5, y: 0.3 },
  platzhalter: ph('box/box-nest', 'Nest im Bruthaus: Platzhalter'),
  anker: { ...GEGENSTAENDE, drache: { x: 560, y: 800 }, nest: { x: 560, y: 840, b: 760, h: 200 } },
  masken: [],
  flaechen: AUSGANG,
};

export const BOX_WIESE: Variante = {
  id: 'box-wiese',
  hintergrund: gibtBild('box/box-wiese')
    ? { standard: 'box/box-wiese' }
    : {
      standard: [{ bild: 'hof/hof-sommer', ausschnitt: [1040, 610, 1440, 835], filter: 'blur(2.2px) brightness(.9)' }],
      herbst: [{ bild: 'hof/hof-herbst', ausschnitt: [1040, 610, 1440, 835], filter: 'blur(2.2px) brightness(.9)' }],
      winter: [{ bild: 'hof/hof-winter', ausschnitt: [1040, 610, 1440, 835], filter: 'blur(2.2px) brightness(.9)' }],
    },
  breite: 1600,
  weltmassstab: 1.3,
  licht: { art: 'tag', x: 0.2, y: 0 },
  platzhalter: ph('box/box-wiese', 'Sonnenwiese: vergrößerte Übersicht als Platzhalter'),
  anker: { ...GEGENSTAENDE, drache: { x: 600, y: 800 } },
  masken: [],
  flaechen: AUSGANG,
};

export const BOX_VARIANTEN: readonly Variante[] = [BOX_STALL, BOX_NEST, BOX_WIESE];
