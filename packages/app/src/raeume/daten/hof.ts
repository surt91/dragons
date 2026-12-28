/**
 * Gestütsübersicht: ein Hintergrund je Jahreszeit (deckungsgleich, ein Ankersatz; Frühling als Bearbeitung des
 * Sommerbilds aus werkzeuge/raeume). Gebäude aller Stufen samt Winterfassung als Ebenenpaar (Objekt + Schatten).
 *
 * Anker: `<gebaeude>-<stufe>` (Fußpunkt und Breite des Gebäudes je Ausbaustufe; Bauplätze aus dem Spike, per
 * Farbsegmentierung gefunden), `wiese-i`
 * (Ruheständler), `liebling` (Drache mit Seelenband), `trainingsplatz` (ab der ersten Anlage, links vom Kontor).
 * `schild-…` (Ortsschilder mit Taste H, wo kein Gebäude steht). Kein Briefkasten (Spieltest 2, Nr. 9).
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
    // Freigestellte Gebäude je Stufe (Sommer/Neutral + `-winter` teilen denselben Bauplatz; Schatten-Ebene:
    // werkzeuge/raeume/gebaeudeschatten.py, dort steht `b` noch einmal).
    // 2026-11-14 gegenüber dem oberen Rand und dem Raumtitel versetzt: Labor, Kontor, Stall 40 px tiefer, Bruthaus
    // 45 px tiefer und 70 px nach rechts (frei vom Raumtitel).
    'stall-1': { x: 1047, y: 622, b: 287 },
    'stall-2': { x: 1082, y: 624, b: 307 },
    'stall-3': { x: 1025, y: 646, b: 313 },
    'labor-1': { x: 472, y: 385, b: 215 },
    'labor-2': { x: 472, y: 385, b: 265 },
    'labor-3': { x: 472, y: 385, b: 300 },
    'bruthaus-1': { x: 1102, y: 362, b: 190 },
    'bruthaus-2': { x: 1102, y: 362, b: 225 },
    'bruthaus-3': { x: 1102, y: 362, b: 275 },
    'kontor-1': { x: 569, y: 600, b: 225 },
    'kontor-2': { x: 569, y: 600, b: 250 },
    'kontor-3': { x: 590, y: 600, b: 285 },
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
    // auf 166 px verkleinert; Winter- und Sommerbild sind deckungsgleich. Das Bild trägt kein Gras: Eines reicht für
    // Frühling, Sommer und Herbst.
    // Abstand zu allen Gebäuden in allen Stufen und Jahreszeiten: test/hof-ueberdeckung.test.ts.
    trainingsplatz: { x: 265, y: 495, b: 166 },
    'trainingsplatz-winter': { x: 265, y: 495, b: 166 },
    // Ortsschilder ohne Gebäude (Taste H): Sonnenwiese unter dem Raumtitel, Stadt auf dem Weg zum Tor
    'schild-sonnenwiese': { x: 800, y: 215 },
    'schild-tor': { x: 800, y: 835 },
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
    busch: [[1000, 705], [1080, 705], [1080, 765], [1000, 765]],
    stein: [[840, 735], [885, 735], [885, 765], [840, 765]],
  },
  flaechen: {
    tor: [[690, 900], [728, 770], [880, 770], [905, 900]],
    sonnenwiese: [[640, 205], [960, 205], [960, 350], [640, 350]],
  },
};
