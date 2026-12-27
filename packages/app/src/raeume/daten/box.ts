/**
 * Boxansicht: ein Drache groß (Raumklasse `box` in drachenmassstab.ts: Funkendrache ≈ 720 px), mit Porträt, Steckbrief,
 * Lebensbuch und den Gegenständen für die Zuwendung.
 *
 * Je Ort eine Variante: `box-stall` (Box im Stall), `box-nest` (Schlüpfling im Nest, Nische im Bruthaus) und `box-wiese`
 * (Ruheständler im Unterstand auf der Sonnenwiese). Nest und Wiese sind Bearbeitungen der Stall-Box (werkzeuge/raeume);
 * fehlt ein Bild, gilt ein vergrößerter Ausschnitt als Platzhalter.
 *
 * Anker: `drache` (waagrecht mittig, Bodenlinie), `schild` (Namensschild), `trog`, `portraet` (Rahmen, Unterkante),
 * `pergament` (Steckbrief), `lebensbuch`, `buerste` (pflegen), `ball` (spielen), `sattel` (trainieren).
 * Flächen: `ausgang`.
 */
import { gibtBild } from '../bilder.ts';
import type { HintergrundBild, Variante } from '../typen.ts';

const GEGENSTAENDE = {
  schild: { x: 518, y: 70 },
  portraet: { x: 1370, y: 450, h: 270 },
  pergament: { x: 1026, y: 380, b: 118, h: 150 },
  sattel: { x: 1026, y: 590, b: 170, h: 130 },
  buerste: { x: 1250, y: 872, b: 150, h: 66 },
  ball: { x: 1405, y: 874, b: 92, h: 92 },
  lebensbuch: { x: 1530, y: 876, b: 110, h: 76 },
  hort: { x: 1120, y: 860, b: 140, h: 86 },
} as const;

const AUSGANG = { ausgang: [[0, 884], [1600, 884], [1600, 900], [0, 900]] } as const;

/** Gemaltes Bild unter `schluessel`, sonst der Platzhalter (vergrößerter Ausschnitt). */
const oder = (schluessel: string, ersatz: HintergrundBild): HintergrundBild => (gibtBild(schluessel) ? schluessel : ersatz);
const ph = (schluessel: string, text: string): string | undefined => (gibtBild(schluessel) ? undefined : text);

/**
 * Box im Stall (werkzeuge/raeume: aus einer Blockout-Skizze einer breiten Box, damit ein langer Drache hineinpasst).
 * Porträtrahmen auf der Rückwand links vom Fenster, Steckbrief an der rechten Seitenwand, Bürste auf dem Brett links,
 * Sattel in der hinteren rechten Ecke, Trog vorn links: Die Drachen schauen nach rechts; stand der Trog vorn rechts,
 * lag der Kopf eines liegenden oder schlafenden großen Drachen dahinter (Spieltest 2026-11-13). Links liegt höchstens
 * die Schwanzspitze hinter dem Trog.
 */
const GEGENSTAENDE_STALL = {
  // Scheiben des Fensters an der Rückwand (werkzeuge/raeume/nachbessern.py `FENSTER`)
  ausblick: { x: 809, y: 344, b: 142, h: 140 },
  schild: { x: 800, y: 118 },
  // in situ gezeichnet (werkzeuge/raeume/insitu.py, box-*), in der Größe ihres Platzes: An der Rückwand (0,58-fach,
  // Mensch dort ≈ 133 px) misst das Bild ≈ 1,5 m, der Sattel auf dem Bock ≈ 1,2 m, vorn der Ball ≈ 0,6 m
  portraet: { x: 472, y: 439, h: 116 },
  pergament: { x: 1453, y: 494, b: 52, h: 95 },
  sattel: { x: 1256, y: 620, b: 116, h: 119 },
  buerste: { x: 119, y: 409, b: 76, h: 50 },
  ball: { x: 472, y: 865, b: 82, h: 79 },
  lebensbuch: { x: 1407, y: 867, b: 64, h: 53 },
  // Hort in der hinteren linken Ecke (in situ, insitu.py `box-hort-1..3`, D2): wächst deutlich je Stufe
  'hort-1': { x: 259, y: 630, b: 130, h: 88 },
  'hort-2': { x: 360, y: 658, b: 257, h: 156 },
  'hort-3': { x: 204, y: 676, b: 411, h: 243 },
} as const;

export const BOX_STALL: Variante = {
  id: 'box-stall',
  hintergrund: { standard: oder('box/box-stall', [{ bild: 'stall/stall-1', ausschnitt: [60, 260, 860, 710], filter: 'blur(1.4px) brightness(.8) saturate(.92)' }]) },
  breite: 1600,
  weltmassstab: 1.3,
  drachen: 'box',
  licht: { art: 'warm', x: 0.5, y: 0.2 },
  platzhalter: ph('box/box-stall', 'Boxansicht: vergrößerter Stall als Platzhalter'),
  anker: gibtBild('box/box-stall')
    ? { ...GEGENSTAENDE_STALL, drache: { x: 760, y: 772, b: 1420 }, trog: { x: 129, y: 863, b: 235 } }
    : { ...GEGENSTAENDE, drache: { x: 518, y: 822 }, trog: { x: 930, y: 890, b: 270 } },
  masken: gibtBild('box/box-stall') ? [[[28, 0], [66, 0], [66, 900], [28, 900]], [[1532, 0], [1572, 0], [1572, 900], [1532, 900]]] : [],
  belegt: {},
  flaechen: AUSGANG,
};

/** Nische im Bruthaus (Bearbeitung der Stall-Box: gleiche Lage von Brett, Fenster und Boden); der Schlüpfling liegt im Nest. */
export const BOX_NEST: Variante = {
  id: 'box-nest',
  hintergrund: { standard: oder('box/box-nest', [{ bild: 'bruthaus/bruthaus-1', ausschnitt: [380, 450, 1180, 900], filter: 'blur(1px) brightness(.85)' }]) },
  breite: 1600,
  weltmassstab: 1.3,
  drachen: 'box',
  licht: { art: 'warm', x: 0.5, y: 0.3 },
  platzhalter: ph('box/box-nest', 'Nest im Bruthaus: Platzhalter'),
  anker: gibtBild('box/box-nest')
    ? { ...GEGENSTAENDE_STALL, drache: { x: 700, y: 805, b: 900 }, nest: { x: 688, y: 865, b: 350, h: 161 } }
    : { ...GEGENSTAENDE, drache: { x: 560, y: 800 }, nest: { x: 560, y: 840, b: 760, h: 200 } },
  masken: gibtBild('box/box-nest') ? [[[28, 0], [66, 0], [66, 900], [28, 900]], [[1532, 0], [1572, 0], [1572, 900], [1532, 900]]] : [],
  belegt: {},
  flaechen: AUSGANG,
};

/** Unterstand auf der Sonnenwiese (Bearbeitung der Stall-Box): Porträt und Steckbrief an der Rückwand, Bürste auf dem Brett. */
const GEGENSTAENDE_WIESE = {
  schild: { x: 815, y: 118 },
  portraet: { x: 520, y: 450, h: 116 },
  pergament: { x: 1062, y: 492, b: 52, h: 95 },
  sattel: { x: 1322, y: 662, b: 116, h: 119 },
  buerste: { x: 284, y: 382, b: 76, h: 50 },
  ball: { x: 470, y: 872, b: 82, h: 79 },
  lebensbuch: { x: 1330, y: 862, b: 64, h: 53 },
  // Hort in der hinteren linken Ecke des Unterstands (in situ, insitu.py `box-wiese-hort-1..3`, D2)
  'hort-1': { x: 418, y: 593, b: 128, h: 84 },
  'hort-2': { x: 390, y: 625, b: 250, h: 153 },
  'hort-3': { x: 368, y: 652, b: 394, h: 230 },
} as const;

export const BOX_WIESE: Variante = {
  id: 'box-wiese',
  hintergrund: gibtBild('box/box-wiese')
    ? {
      standard: 'box/box-wiese',
      ...(gibtBild('box/box-wiese-herbst') ? { herbst: 'box/box-wiese-herbst' } : {}),
      ...(gibtBild('box/box-wiese-winter') ? { winter: 'box/box-wiese-winter' } : {}),
    }
    : {
      standard: [{ bild: 'hof/hof-sommer', ausschnitt: [1384, 610, 1784, 835], filter: 'blur(2.2px) brightness(.9)' }],
      herbst: [{ bild: 'hof/hof-herbst', ausschnitt: [1384, 610, 1784, 835], filter: 'blur(2.2px) brightness(.9)' }],
      winter: [{ bild: 'hof/hof-winter', ausschnitt: [1384, 610, 1784, 835], filter: 'blur(2.2px) brightness(.9)' }],
    },
  breite: 1600,
  weltmassstab: 1.3,
  drachen: 'box',
  licht: { art: 'tag', x: 0.2, y: 0 },
  platzhalter: ph('box/box-wiese', 'Sonnenwiese: vergrößerte Übersicht als Platzhalter'),
  ...(gibtBild('box/box-wiese') ? { seitenreserve: 344 } : {}),
  anker: gibtBild('box/box-wiese')
    ? { ...GEGENSTAENDE_WIESE, drache: { x: 815, y: 760, b: 1130 } }
    : { ...GEGENSTAENDE, drache: { x: 600, y: 800 } },
  masken: gibtBild('box/box-wiese') ? [[[172, 75], [232, 75], [232, 730], [172, 730]], [[1398, 80], [1455, 80], [1455, 730], [1398, 730]]] : [],
  belegt: {},
  flaechen: AUSGANG,
};

export const BOX_VARIANTEN: readonly Variante[] = [BOX_STALL, BOX_NEST, BOX_WIESE];
