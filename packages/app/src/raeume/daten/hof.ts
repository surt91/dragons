/**
 * Gestütsübersicht: ein Hintergrund je Jahreszeit (deckungsgleich, ein Ankersatz; Frühling als Bearbeitung des
 * Sommerbilds aus werkzeuge/raeume). Gebäude aller Stufen samt Winterfassung als Ebenenpaar (Objekt + Schatten).
 *
 * Anker: `<gebaeude>-<stufe>` (Fußpunkt und Breite des Gebäudes je Ausbaustufe; Bauplätze aus dem Spike, per
 * Farbsegmentierung gefunden), `frei-1`/`frei-2` (freie Bauplätze: Mitte der Unterkante und Größe der abgesteckten
 * Fläche auf dem gemalten Erdfleck), `wiese-i`
 * (Ruheständler), `sonnenwiese` (Schild), `liebling` (Drache mit Seelenband), `post` (Briefsymbol über dem Kontor).
 * Flächen: `tor` (Weg zur Stadt), `sonnenwiese`.
 */
import { gibtBild } from '../bilder.ts';
import type { Variante } from '../typen.ts';

export const HOF: Variante = {
  id: 'hof',
  hintergrund: {
    standard: 'hof/hof-sommer', herbst: 'hof/hof-herbst', winter: 'hof/hof-winter',
    // Blüte, sobald gemalt (deckungsgleich mit dem Sommerbild)
    ...(gibtBild('hof/hof-fruehling') ? { fruehling: 'hof/hof-fruehling' } : {}),
  },
  breite: 1600,
  // Drachen auf der Wiese: ein Funkendrache (≈ 395 Welteinheiten) ist etwa ein Viertel so lang wie der Holzstall.
  weltmassstab: 0.15,
  licht: { art: 'tag', x: 0.1, y: 0 },
  anker: {
    'stall-1': { x: 1029, y: 613, b: 250 },
    'stall-2': { x: 1029, y: 613, b: 290 },
    'stall-3': { x: 1029, y: 613, b: 345 },
    'labor-1': { x: 472, y: 345, b: 215 },
    'labor-2': { x: 472, y: 345, b: 265 },
    'labor-3': { x: 472, y: 345, b: 300 },
    // Stufe 1 ist der kleine Brutschuppen (Rückbau des Kuppelbaus, der jetzt Stufe 2 ist)
    'bruthaus-1': { x: 1032, y: 305, b: 190 },
    'bruthaus-2': { x: 1032, y: 305, b: 225 },
    'bruthaus-3': { x: 1032, y: 305, b: 275 },
    'kontor-1': { x: 569, y: 560, b: 225 },
    'kontor-2': { x: 569, y: 560, b: 250 },
    'kontor-3': { x: 569, y: 560, b: 285 },
    'frei-1': { x: 760, y: 200, b: 200, h: 84 },
    'frei-2': { x: 1210, y: 410, b: 170, h: 96 },
    'wiese-1': { x: 1160, y: 748 },
    'wiese-2': { x: 1310, y: 728 },
    'wiese-3': { x: 1235, y: 800 },
    'wiese-4': { x: 1390, y: 785 },
    sonnenwiese: { x: 1290, y: 668 },
    liebling: { x: 935, y: 700 },
    post: { x: 512, y: 300, b: 54, h: 46 },
  },
  masken: [],
  flaechen: {
    tor: [[690, 900], [728, 770], [880, 770], [905, 900]],
    sonnenwiese: [[1070, 700], [1380, 670], [1470, 770], [1200, 840], [1030, 790]],
  },
};
