/**
 * Gestütsübersicht: ein Hintergrund je Jahreszeit (deckungsgleich, ein Ankersatz; Frühling als Bearbeitung des
 * Sommerbilds aus werkzeuge/raeume). Gebäude aller Stufen samt Winterfassung als Ebenenpaar (Objekt + Schatten).
 *
 * Anker: `<gebaeude>-<stufe>` (Fußpunkt und Breite des Gebäudes je Ausbaustufe; Bauplätze aus dem Spike, per
 * Farbsegmentierung gefunden), `wiese-i`
 * (Ruheständler), `sonnenwiese` (Schild), `liebling` (Drache mit Seelenband), `briefkasten` (am Weg vor dem Kontor).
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
  // Bild 344 px je Seite breiter (seitlich erweitert): breite Formate zeigen mehr vom Gestüt
  seitenreserve: 344,
  // Drachen auf der Wiese: ein Funkendrache (≈ 395 Welteinheiten) ist etwa ein Viertel so lang wie der Holzstall.
  weltmassstab: 0.15,
  licht: { art: 'tag', x: 0.1, y: 0 },
  anker: {
    // Ställe in situ auf der Übersicht gezeichnet (insitu.py hof-stall-<stufe>), Tor für Drachen; Lage am Bild
    'stall-1': { x: 1047, y: 582, b: 287 },
    'stall-2': { x: 1082, y: 584, b: 307 },
    'stall-3': { x: 1025, y: 606, b: 313 },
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
    'wiese-1': { x: 1160, y: 748 },
    'wiese-2': { x: 1310, y: 728 },
    'wiese-3': { x: 1235, y: 800 },
    'wiese-4': { x: 1390, y: 785 },
    sonnenwiese: { x: 1290, y: 668 },
    liebling: { x: 935, y: 700 },
    // Briefkasten am Weg vor dem Kontor (Fußpunkt des Pfostens, Breite des Bilds; in situ gezeichnet,
    // werkzeuge/raeume/insitu.py hof-briefkasten)
    briefkasten: { x: 731, y: 614, h: 63 },
  },
  masken: [],
  flaechen: {
    tor: [[690, 900], [728, 770], [880, 770], [905, 900]],
    sonnenwiese: [[1070, 700], [1380, 670], [1470, 770], [1200, 840], [1030, 790]],
  },
};
