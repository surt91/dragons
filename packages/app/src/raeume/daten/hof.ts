/**
 * Gestütsübersicht: ein Hintergrund je Jahreszeit (deckungsgleich, ein Ankersatz; Frühling als Bearbeitung des
 * Sommerbilds aus werkzeuge/raeume). Gebäude aller Stufen samt Winterfassung als Ebenenpaar (Objekt + Schatten).
 *
 * Anker: `<gebaeude>-<stufe>` (Fußpunkt und Breite des Gebäudes je Ausbaustufe; Bauplätze aus dem Spike, per
 * Farbsegmentierung gefunden), `wiese-i`
 * (Ruheständler), `liebling` (Drache mit Seelenband), `trainingsplatz` (ab der ersten Anlage, links vom Kontor).
 * Sonnenwiese ohne Schild und kein Briefkasten (Spieltest 2, Nr. 9).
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
    'stall-1': { x: 1048, y: 637, b: 308 },
    'stall-1-fruehling': { x: 1048, y: 638, b: 319 },
    'stall-1-herbst': { x: 1047, y: 638, b: 312 },
    'stall-1-winter': { x: 1060, y: 624, b: 308 },
    'stall-2': { x: 1079, y: 637, b: 330 },
    'stall-2-fruehling': { x: 1075, y: 639, b: 333 },
    'stall-2-herbst': { x: 1072, y: 638, b: 328 },
    'stall-2-winter': { x: 1081, y: 635, b: 326 },
    'stall-3': { x: 1031, y: 657, b: 349 },
    'stall-3-fruehling': { x: 1022, y: 660, b: 352 },
    'stall-3-herbst': { x: 1028, y: 652, b: 350 },
    'stall-3-winter': { x: 1030, y: 653, b: 347 },
    'labor-1': { x: 470, y: 400, b: 255 },
    'labor-1-fruehling': { x: 472, y: 401, b: 247 },
    'labor-1-herbst': { x: 467, y: 386, b: 239 },
    'labor-1-winter': { x: 502, y: 369, b: 226 },
    'labor-2': { x: 474, y: 393, b: 304 },
    'labor-2-fruehling': { x: 475, y: 394, b: 305 },
    'labor-2-herbst': { x: 441, y: 387, b: 291 },
    'labor-2-winter': { x: 503, y: 370, b: 293 },
    'labor-3': { x: 493, y: 389, b: 332 },
    'labor-3-fruehling': { x: 487, y: 389, b: 333 },
    'labor-3-herbst': { x: 483, y: 379, b: 333 },
    'labor-3-winter': { x: 500, y: 366, b: 318 },
    'bruthaus-1': { x: 1098, y: 367, b: 220 },
    'bruthaus-1-fruehling': { x: 1094, y: 366, b: 220 },
    'bruthaus-1-herbst': { x: 1106, y: 358, b: 217 },
    'bruthaus-1-winter': { x: 1108, y: 365, b: 217 },
    'bruthaus-2': { x: 1087, y: 364, b: 257 },
    'bruthaus-2-fruehling': { x: 1094, y: 365, b: 273 },
    'bruthaus-2-herbst': { x: 1089, y: 365, b: 257 },
    'bruthaus-2-winter': { x: 1114, y: 353, b: 249 },
    'bruthaus-3': { x: 1098, y: 362, b: 303 },
    'bruthaus-3-fruehling': { x: 1090, y: 365, b: 307 },
    'bruthaus-3-herbst': { x: 1085, y: 356, b: 307 },
    'bruthaus-3-winter': { x: 1111, y: 347, b: 290 },
    'kontor-1': { x: 565, y: 611, b: 249 },
    'kontor-1-fruehling': { x: 581, y: 608, b: 250 },
    'kontor-1-herbst': { x: 585, y: 607, b: 241 },
    'kontor-1-winter': { x: 575, y: 594, b: 235 },
    'kontor-2': { x: 585, y: 606, b: 279 },
    'kontor-2-fruehling': { x: 570, y: 611, b: 292 },
    'kontor-2-herbst': { x: 587, y: 606, b: 276 },
    'kontor-2-winter': { x: 577, y: 594, b: 277 },
    'kontor-3': { x: 564, y: 612, b: 317 },
    'kontor-3-fruehling': { x: 568, y: 613, b: 332 },
    'kontor-3-herbst': { x: 592, y: 601, b: 313 },
    'kontor-3-winter': { x: 579, y: 591, b: 310 },
    // Ruheständler auf der freien Wiese oben zwischen Labor und Bruthaus, unter dem Raumtitel (Auftraggeber 2026-12-10:
    // unten rechts standen sie mitten im Wald). Gerade Plätze stehen nach links, ungerade gespiegelt nach rechts.
    'wiese-1': { x: 740, y: 300 },
    'wiese-2': { x: 660, y: 330 },
    'wiese-3': { x: 770, y: 345 },
    'wiese-4': { x: 850, y: 335 },
    liebling: { x: 935, y: 700 },
    // Trainingsplatz (ADR 0022) auf der freien Wiese links vom Kontor, unter dem Labor. In situ gemalt bei
    // (294, 561, b 168) (werkzeuge/raeume/insitu.py hof-trainingsplatz); dort lag der Zaun hinter dem Grasfleck von
    // Kontor 2 und 3, der ihn mit harter Kante abschnitt (Rückmeldung 2026-11-17). Deshalb 29 px links, 66 px höher und
    // auf 166 px verkleinert, Winter um denselben Versatz; das Bild trägt kein Gras, es passt überall auf die Wiese.
    // Abstand zu allen Gebäuden in allen Stufen und Jahreszeiten: test/hof-ueberdeckung.test.ts.
    trainingsplatz: { x: 265, y: 495, b: 166 },
    'trainingsplatz-winter': { x: 269, y: 498, b: 170 },
    // Unterstand der Großen Sonnenwiese (Stufe 2): rechts auf der Sonnenwiese, vor dem Bruthaus.
    'sonnenwiese-unterstand': { x: 895, y: 290, b: 140 },
  },
  masken: [],
  // Bäume, Büsche und Steine am Rand der Wiese (am Sommerbild gemessen; die Jahreszeiten sind deckungsgleich)
  belegt: {
    'wald-links': [[0, 0], [260, 0], [230, 200], [200, 350], [160, 500], [250, 560], [330, 640], [230, 900], [0, 900]],
    'wald-rechts': [[1600, 430], [1530, 415], [1450, 445], [1400, 490], [1365, 525], [1300, 565], [1270, 610], [1250, 680],
      [1150, 690], [1100, 740], [1090, 900], [1600, 900]],
    'baum-rechts': [[1318, 280], [1402, 280], [1402, 385], [1318, 385]],
    'baum-unten': [[420, 640], [520, 640], [520, 770], [420, 770]],
    bruecke: [[560, 730], [710, 730], [710, 830], [560, 830]],
    busch: [[1000, 705], [1080, 705], [1080, 765], [1000, 765]],
    stein: [[840, 735], [885, 735], [885, 765], [840, 765]],
  },
  flaechen: {
    tor: [[690, 900], [728, 770], [880, 770], [905, 900]],
    sonnenwiese: [[640, 205], [960, 205], [960, 350], [640, 350]],
  },
};
