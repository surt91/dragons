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
  // Titel „Gestüt …“ mittig zwischen Labor und Bruthaus (frei x 636–941 bis y 200; „Gestüt Aschenhorst“ ist 282 px
  // breit). Längere Namen brechen um (30 Zeichen: höchstens vier Zeilen, bis y ≈ 152).
  titelBreite: 290,
  titelMitte: 788,
  // Drachen auf der Wiese: ein Funkendrache (≈ 395 Welteinheiten) ist etwa ein Viertel so lang wie der Holzstall.
  weltmassstab: 0.15,
  licht: { art: 'tag', x: 0.1, y: 0 },
  anker: {
    // Gebäude je Stufe mit gezeichnetem Bodenkontakt (werkzeuge/raeume/bodenkontakt.py): `<gebäude>-<stufe>` ist der
    // Sommer, `-fruehling`, `-herbst`, `-winter` die übrigen Jahreszeiten (eigenes Bild, Lage am Bild gemessen).
    // 2026-11-14 gegenüber dem oberen Rand und dem Raumtitel versetzt: Labor, Kontor, Stall 40 px tiefer, Bruthaus
    // 45 px tiefer und 70 px nach rechts (frei vom Raumtitel).
    'stall-1': { x: 1047, y: 643, b: 317 },
    'stall-1-fruehling': { x: 1047, y: 643, b: 316 },
    'stall-1-herbst': { x: 1047, y: 644, b: 317 },
    'stall-1-winter': { x: 1080, y: 629, b: 307 },
    'stall-2': { x: 1075, y: 648, b: 340 },
    'stall-2-fruehling': { x: 1070, y: 644, b: 340 },
    'stall-2-herbst': { x: 1075, y: 648, b: 340 },
    'stall-2-winter': { x: 1090, y: 637, b: 323 },
    'stall-3': { x: 1027, y: 666, b: 364 },
    'stall-3-fruehling': { x: 1031, y: 667, b: 364 },
    'stall-3-herbst': { x: 1029, y: 667, b: 364 },
    'stall-3-winter': { x: 1037, y: 658, b: 344 },
    'labor-1': { x: 471, y: 401, b: 256 },
    'labor-1-fruehling': { x: 469, y: 401, b: 257 },
    'labor-1-herbst': { x: 471, y: 401, b: 256 },
    'labor-1-winter': { x: 521, y: 374, b: 234 },
    'labor-2': { x: 477, y: 398, b: 317 },
    'labor-2-fruehling': { x: 466, y: 394, b: 311 },
    'labor-2-herbst': { x: 467, y: 397, b: 312 },
    'labor-2-winter': { x: 528, y: 380, b: 299 },
    'labor-3': { x: 495, y: 399, b: 344 },
    'labor-3-fruehling': { x: 496, y: 399, b: 337 },
    'labor-3-herbst': { x: 491, y: 400, b: 346 },
    'labor-3-winter': { x: 522, y: 382, b: 331 },
    'bruthaus-1': { x: 1092, y: 361, b: 221 },
    'bruthaus-1-fruehling': { x: 1089, y: 364, b: 222 },
    'bruthaus-1-herbst': { x: 1105, y: 363, b: 223 },
    'bruthaus-1-winter': { x: 1139, y: 355, b: 206 },
    'bruthaus-2': { x: 1093, y: 373, b: 268 },
    'bruthaus-2-fruehling': { x: 1093, y: 373, b: 268 },
    'bruthaus-2-herbst': { x: 1095, y: 373, b: 268 },
    'bruthaus-2-winter': { x: 1152, y: 347, b: 252 },
    'bruthaus-3': { x: 1090, y: 374, b: 313 },
    'bruthaus-3-fruehling': { x: 1079, y: 373, b: 313 },
    'bruthaus-3-herbst': { x: 1095, y: 374, b: 325 },
    'bruthaus-3-winter': { x: 1074, y: 347, b: 303 },
    'kontor-1': { x: 560, y: 613, b: 265 },
    'kontor-1-fruehling': { x: 563, y: 615, b: 266 },
    'kontor-1-herbst': { x: 566, y: 621, b: 268 },
    'kontor-1-winter': { x: 615, y: 586, b: 242 },
    'kontor-2': { x: 565, y: 611, b: 291 },
    'kontor-2-fruehling': { x: 562, y: 612, b: 288 },
    'kontor-2-herbst': { x: 566, y: 619, b: 292 },
    'kontor-2-winter': { x: 614, y: 588, b: 277 },
    'kontor-3': { x: 561, y: 614, b: 320 },
    'kontor-3-fruehling': { x: 564, y: 615, b: 330 },
    'kontor-3-herbst': { x: 563, y: 619, b: 333 },
    'kontor-3-winter': { x: 626, y: 585, b: 311 },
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
