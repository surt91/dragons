/**
 * Datenbeschreibung der Räume: Hintergrund, Ankerplätze, Requisiten und Hotspots – abhängig vom Spielzustand.
 *
 * Koordinaten in Bühnenpixeln (1600 × 900; Panoramen sind breiter und scrollen). Ein Objekt steht mit seinem
 * Fußpunkt (unterster Punkt der Silhouette, aus assets/sprites.js) auf dem Anker (x, y); `b` ist die
 * Anzeigebreite in Pixeln. Die Tiefenstaffelung folgt y (weiter unten = weiter vorn).
 *
 * Jeder Raum liefert `aufbauen(z)` → { hintergrund, breite, objekte, flaechen, schilder }. So bleibt die
 * Darstellung eine reine Funktion des Spielzustands: Zustand ändern, neu aufbauen, fertig.
 */
import { SPRITES } from './assets/sprites.js';

// ------------------------------------------------------------------ Spieldaten (Auszug für den Spike)

/** Geräte nach design/systeme/forschung-und-wissen.md; Preise sind Platzhalter. */
export const GERAETE = {
  messstand: { name: 'Messstand', zeigt: 'exakte Attributwerte (Waage, Maßband, Flugmesser)', ebene: 1, preis: 800 },
  schierlampe: { name: 'Schierlampe', zeigt: 'den Blick ins Ei: Geschlecht, Vitalität, Elementanlage', ebene: 1, preis: 600 },
  pigmentprisma: { name: 'Pigmentprisma', zeigt: 'die Farbgene: Grundton, Melanin, Albino, Schillern', ebene: 3, preis: 1500 },
  musterlinse: { name: 'Musterlinse', zeigt: 'die Mustergene', ebene: 3, preis: 1400 },
  abakus: { name: 'Erbfolge-Abakus', zeigt: 'Wahrscheinlichkeiten für Nachkommen – nur für Gene, die man bereits sehen kann', ebene: 4, preis: 2500 },
  kartentisch: { name: 'Kartentisch der Erbfolge', zeigt: 'die Kopplungskarte: Lage der Gene und Crossing-over-Raten', ebene: 5, preis: 6000 },
};

export const WISSENSCHAFTLER = {
  tieraerztin: { name: 'Tierärztin', fach: 'Gesundheit und Erbkrankheiten', deckt: 'Blutprobenkasten, dazu Heilung', gehalt: 60 },
  farbkundler: { name: 'Farbkundler', fach: 'Farbe und Muster', deckt: 'Pigmentprisma und Musterlinse', gehalt: 55 },
};

/** Futter nach packages/kern/src/spiel/daten/aufzucht.ts */
export const FUTTER = {
  hammel: { name: 'Hammel und Wild', preis: 1.5, wirkt: 'viel Protein' },
  fisch: { name: 'Fisch', preis: 2, wirkt: 'Fett und etwas Pigment' },
  kohle: { name: 'Kohle und Schwefel', preis: 1.5, wirkt: 'Elementarstoff' },
  erz: { name: 'Erze und Kristalle', preis: 2, wirkt: 'Mineralien für die Panzerung' },
  beeren: { name: 'Beeren und Blüten', preis: 1, wirkt: 'Pigmente für leuchtende Farben' },
};

export const GEBAEUDE = {
  stall: { name: 'Stall', stufen: 3, preis: [0, 0, 3000, 8000], raum: 'stall' },
  labor: { name: 'Labor', stufen: 2, preis: [0, 1500, 5000], raum: 'labor' },
  bruthaus: { name: 'Bruthaus', stufen: 1, preis: [0, 2000] },
  kontor: { name: 'Kontor', stufen: 1, preis: [0, 0] },
};

export const JAHRESZEITEN = { fruehling: 'Frühling', sommer: 'Sommer', herbst: 'Herbst', winter: 'Winter' };

/** Drachen aus dem Renderer-Export (ohne die Referenzarten). */
export const DRACHEN = Object.fromEntries(
  Object.entries(SPRITES)
    .filter(([k]) => k.startsWith('drachen/') && !k.startsWith('drachen/referenz-'))
    .map(([k, s]) => [k.slice('drachen/'.length), { name: s.name, art: s.art, sprite: k }]),
);

// ------------------------------------------------------------------ Vorgaben (Spielstände zum Ausprobieren)

const box = (drache = null, futter = null) => ({ drache, futter });

export const VORGABEN = {
  anfang: {
    gold: 1250, woche: 3, jahr: 1, jahreszeit: 'fruehling',
    ausbau: { stall: 1, labor: 1, bruthaus: 0, kontor: 1 },
    geraete: { messstand: true, schierlampe: false, pigmentprisma: false, musterlinse: false, abakus: false, kartentisch: false },
    wissenschaftler: { tieraerztin: false, farbkundler: false },
    boxen: [box('aschherz', 'hammel'), box('funkenfeder', 'beeren'), box(), box(), box()],
  },
  ausgebaut: {
    gold: 18420, woche: 9, jahr: 4, jahreszeit: 'sommer',
    ausbau: { stall: 3, labor: 2, bruthaus: 1, kontor: 1 },
    geraete: { messstand: true, schierlampe: true, pigmentprisma: true, musterlinse: true, abakus: true, kartentisch: true },
    wissenschaftler: { tieraerztin: true, farbkundler: true },
    boxen: [box('aschherz', 'hammel'), box('moosschwinge', 'fisch'), box('glutfunke', 'kohle'), box('steinklaue', 'erz'),
      box('wolkensang', 'beeren')],
  },
};

// ------------------------------------------------------------------ Hilfen

const gibt = (name) => name in SPRITES;
/** Winterbild verwenden, wenn vorhanden; sonst bekommt das Objekt einen CSS-Filter. */
function saisonal(name, z) {
  if (z.jahreszeit !== 'winter') return { sprite: name };
  return gibt(`${name}-winter`) ? { sprite: `${name}-winter` } : { sprite: name, klassen: ['ohne-winterbild'] };
}
const rechteck = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// ------------------------------------------------------------------ Gestütsübersicht

/** Bauplätze im Hintergrund hof-*.webp (automatisch segmentiert: Mitte und vorderste Ecke). */
const PLAETZE = {
  kontor: { mitte: [572, 499], unten: [568, 586] },
  stall: { mitte: [1029, 552], unten: [1029, 639] },
  labor: { mitte: [482, 300], unten: [468, 364] },
  bruthaus: { mitte: [1029, 259], unten: [1034, 324] },
  frei1: { mitte: [752, 182], unten: [767, 259] },
  frei2: { mitte: [1173, 385], unten: [1178, 456] },
};
/** Anzeigebreite je Gebäude und Ausbaustufe – höhere Stufen sind größer und ragen über den Bauplatz. */
const GEBAEUDE_BREITE = { stall: [0, 250, 290, 345], labor: [0, 215, 265], bruthaus: [0, 225], kontor: [0, 225] };

function aufPlatz(platz, anteil = 0.3) {
  const { mitte, unten } = PLAETZE[platz];
  return [unten[0] + (mitte[0] - unten[0]) * anteil, unten[1] + (mitte[1] - unten[1]) * anteil];
}

const HOF_SCHATTEN = { w: 0.95, h: 0.42, dx: 0.12, dy: -0.16, deckung: 0.42 };

function hof(z) {
  const hintergrund = { fruehling: 'hof/hof-sommer', sommer: 'hof/hof-sommer', herbst: 'hof/hof-herbst', winter: 'hof/hof-winter' }[z.jahreszeit];
  const objekte = [];
  for (const typ of ['kontor', 'stall', 'labor', 'bruthaus']) {
    const stufe = z.ausbau[typ];
    const g = GEBAEUDE[typ];
    if (stufe > 0) {
      const [x, y] = aufPlatz(typ);
      const text = g.raum ? `${g.name} betreten` : `${g.name} (Stufe ${stufe}) – Innenansicht nicht Teil des Spikes`;
      objekte.push({
        id: typ, ...saisonal(`hof/${typ}-${stufe}`, z),
        x, y, b: GEBAEUDE_BREITE[typ][stufe], schatten: HOF_SCHATTEN,
        hotspot: { text: stufe < g.stufen ? `${text} · Ausbau auf Stufe ${stufe + 1} möglich` : text, aktion: g.raum ? { betreten: g.raum } : { dialog: 'gebaeude', id: typ } },
      });
    } else {
      objekte.push(bauplatz(typ, `Bauplatz: ${g.name} bauen (${g.preis[1]} Gold)`, { dialog: 'bauen', id: typ }));
    }
  }
  objekte.push(bauplatz('frei1', 'Freier Bauplatz – Trainingsanlage (nicht Teil des Spikes)', { dialog: 'bauplatz' }));
  objekte.push(bauplatz('frei2', 'Freier Bauplatz – Habitat (nicht Teil des Spikes)', { dialog: 'bauplatz' }));
  return {
    hintergrund, breite: 1600, objekte, schilder: [],
    flaechen: [
      { id: 'weg', punkte: [[700, 900], [745, 700], [820, 700], [870, 900]], text: 'Weg zum Markt (nicht Teil des Spikes)', aktion: { dialog: 'markt' } },
    ],
  };
}

function bauplatz(platz, text, aktion) {
  const { mitte } = PLAETZE[platz];
  return { id: `platz-${platz}`, sprite: 'hof/bauplatz', x: mitte[0] + 10, y: mitte[1] + 22, b: 92, schatten: { w: 0.8, h: 0.3, deckung: 0.35 }, hotspot: { text, aktion } };
}

// ------------------------------------------------------------------ Labor

/** Stellplätze je Hintergrund: die Bearbeitung „Stufe 2“ hat die Tische etwas verschoben und verkleinert. */
const LABOR_PLAETZE = {
  1: {
    schierlampe: [232, 488], pigmentprisma: [565, 488], musterlinse: [1045, 488], abakus: [1350, 488],
    messstand: [215, 805], tieraerztin: [801, 842], kartentisch: [1150, 870], farbkundler: [1432, 852],
    regal: rechteck(130, 110, 335, 325),
  },
  2: {
    schierlampe: [252, 510], pigmentprisma: [570, 510], musterlinse: [1045, 510], abakus: [1330, 510],
    messstand: [220, 808], tieraerztin: [801, 845], kartentisch: [1150, 872], farbkundler: [1432, 855],
    regal: rechteck(110, 95, 330, 470),
  },
};
/** Größe je Gerät bzw. Figur: Breite `b` oder Höhe `h` in Pixeln (Maßstab: Tischhöhe ≈ 220 px ≈ 0,9 m). */
const GROESSE = {
  schierlampe: { h: 175 }, pigmentprisma: { h: 160 }, musterlinse: { h: 165 }, abakus: { h: 150 },
  messstand: { h: 330 }, kartentisch: { b: 320 }, tieraerztin: { h: 515 }, farbkundler: { h: 495 },
};
const GERAET_AUF_TISCH = new Set(['schierlampe', 'pigmentprisma', 'musterlinse', 'abakus']);
const breiteVon = (sprite, g) => g.b ?? (g.h * SPRITES[sprite].breite) / SPRITES[sprite].hoehe;
function labor(z) {
  const stufe = z.ausbau.labor;
  const p = LABOR_PLAETZE[stufe];
  const objekte = [], flaechen = [];
  for (const [id, g] of Object.entries(GERAETE)) {
    const [x, y] = p[id];
    const b = breiteVon(`labor/${id}`, GROESSE[id]);
    if (z.geraete[id]) {
      objekte.push({
        id, sprite: `labor/${id}`, x, y, b,
        schatten: GERAET_AUF_TISCH.has(id) ? { w: 1.05, h: 0.16, deckung: 0.55 } : { w: 1.0, h: 0.2, deckung: 0.5 },
        hotspot: { text: `${g.name}: zeigt ${g.zeigt}`, aktion: { dialog: 'geraet', id } },
      });
    } else {
      // freier Stellplatz: unsichtbare Fläche, die beim Überfahren aufleuchtet
      const h = GROESSE[id].h ?? (b * SPRITES[`labor/${id}`].hoehe) / SPRITES[`labor/${id}`].breite;
      flaechen.push({ id: `frei-${id}`, punkte: rechteck(x - b / 2, y - h, x + b / 2, y + 6), text: `Freier Platz – ${g.name} aufstellen (${g.preis} Gold)`, aktion: { dialog: 'geraet', id } });
    }
  }
  for (const [id, w] of Object.entries(WISSENSCHAFTLER)) {
    if (!z.wissenschaftler[id]) continue;
    const [x, y] = p[id];
    objekte.push({ id, sprite: `labor/${id}`, x, y, b: breiteVon(`labor/${id}`, GROESSE[id]), schatten: { w: 1.3, h: 0.17, deckung: 0.5 }, hotspot: { text: `${w.name}: ${w.fach}`, aktion: { dialog: 'wissenschaftler', id } } });
  }
  flaechen.push({ id: 'regal', punkte: p.regal, text: 'Bücherregal mit Stellenaushang – Wissenschaftler einstellen', aktion: { dialog: 'personal' } });
  flaechen.push(ausgang());
  return { hintergrund: `labor/labor-${stufe}`, breite: 1600, objekte, flaechen, schilder: [] };
}

const ausgang = (breite = 1600) => ({ id: 'ausgang', punkte: rechteck(0, 872, breite, 900), text: 'Hinaus auf den Hof', aktion: { betreten: 'hof' } });

// ------------------------------------------------------------------ Stall

/**
 * Boxen je Ausbaustufe: Fußlinie des Drachen (x, y), Trog, Namensschild und `skala` = Bildpunkte je Welteinheit
 * des Renderers (gleich für alle Drachen eines Raums, damit die Arten im richtigen Größenverhältnis stehen).
 * `vordergrund` sind Prioritätsmasken: Bildteile des Hintergrunds (Pfosten, Gatter), die räumlich vor den
 * Drachen liegen und deshalb über sie gelegt werden – die klassische Technik der Adventures der 90er.
 */
const pfosten = (x0, x1, oben, tuer0, tuer1, tuerOben, unten) =>
  [[x0, oben], [x1, oben], [x1, tuerOben], [tuer1, tuerOben], [tuer1, unten], [tuer0, unten], [tuer0, tuerOben], [x0, tuerOben]];

const STALL = {
  1: { hintergrund: 'stall/stall-1', breite: 1600, skala: 0.78, boxen: [
    { x: 325, y: 668, trog: [455, 798], schild: [325, 168] },
    { x: 792, y: 668, trog: [922, 798], schild: [792, 168] },
    { x: 1280, y: 668, trog: [1410, 798], schild: [1280, 168] },
  ], vordergrund: [
    pfosten(42, 102, 100, 42, 124, 452, 708), pfosten(538, 592, 104, 514, 632, 448, 708),
    pfosten(1003, 1052, 104, 978, 1072, 446, 708), pfosten(1514, 1562, 100, 1490, 1562, 454, 708),
  ] },
  2: { hintergrund: 'stall/stall-2', breite: 1600, skala: 0.78, boxen: [
    { x: 322, y: 672, trog: [452, 802], schild: [322, 168] },
    { x: 808, y: 672, trog: [938, 802], schild: [808, 168] },
    { x: 1281, y: 672, trog: [1411, 802], schild: [1281, 168] },
  ], vordergrund: [
    pfosten(52, 118, 32, 52, 132, 455, 722), pfosten(540, 598, 32, 522, 632, 450, 724),
    pfosten(1000, 1052, 32, 985, 1072, 450, 724), pfosten(1490, 1552, 32, 1490, 1552, 455, 724),
  ] },
  // Panorama (2607 px breit, scrollt): fünf Boxen unter Bögen
  3: { hintergrund: 'stall/stall-3', breite: 2607, skala: 0.56, boxen: [
    { x: 372, y: 714, trog: [480, 808], schild: [365, 250] },
    { x: 860, y: 714, trog: [968, 808], schild: [834, 250] },
    { x: 1303, y: 714, trog: [1411, 808], schild: [1290, 250] },
    { x: 1747, y: 714, trog: [1855, 808], schild: [1747, 250] },
    { x: 2206, y: 714, trog: [2314, 808], schild: [2216, 250] },
  ], vordergrund: [
    pfosten(52, 196, 258, 52, 262, 482, 752), pfosten(541, 652, 258, 506, 718, 482, 752),
    pfosten(1010, 1121, 258, 976, 1155, 482, 752), pfosten(1466, 1577, 258, 1426, 1604, 482, 752),
    pfosten(1936, 2040, 258, 1862, 2074, 482, 752), pfosten(2392, 2535, 258, 2312, 2432, 482, 752),
  ] },
};

function stall(z) {
  const s = STALL[z.ausbau.stall];
  const objekte = [], schilder = [], flaechen = [];
  s.boxen.forEach((bx, i) => {
    const belegt = z.boxen[i] ?? { drache: null, futter: null };
    const d = belegt.drache ? DRACHEN[belegt.drache] : null;
    if (d) {
      const spr = SPRITES[d.sprite];
      const b = (spr.breite / spr.massstab) * s.skala;
      objekte.push({
        id: `drache-${i}`, sprite: d.sprite, x: bx.x, y: bx.y, b, klassen: ['drache'], ankerU: spr.schwerpunkt?.[0],
        schatten: { w: 0.62, h: 0.1, dy: -0.01, deckung: 0.55, mitte: true },
        hotspot: { text: `${d.name} · ${d.art}`, aktion: { dialog: 'drache', box: i } },
      });
      schilder.push({ x: bx.schild[0], y: bx.schild[1], text: d.name, klein: d.art });
    } else {
      schilder.push({ x: bx.schild[0], y: bx.schild[1], text: 'frei', leer: true });
      const halb = 150 * s.skala / 0.78;
      flaechen.push({ id: `box-${i}`, punkte: rechteck(bx.x - halb, bx.y - 2.2 * halb, bx.x + halb, bx.y + 20), text: 'Freie Box – Drachen einstellen', aktion: { dialog: 'einstellen', box: i } });
    }
    const futter = belegt.futter;
    objekte.push({
      id: `trog-${i}`, sprite: `stall/trog-${futter ?? 'leer'}`, x: bx.trog[0], y: bx.trog[1], b: 150,
      schatten: { w: 1.0, h: 0.2, deckung: 0.55 },
      hotspot: { text: futter ? `Trog: ${FUTTER[futter].name} – Futter wechseln` : 'Leerer Trog – Futter einfüllen', aktion: { dialog: 'futter', box: i } },
    });
  });
  flaechen.push(ausgang(s.breite));
  const vordergrund = s.vordergrund.map((punkte) => ({ punkte, z: Math.max(...punkte.map((q) => q[1])) }));
  return { hintergrund: s.hintergrund, breite: s.breite, objekte, flaechen, schilder, vordergrund };
}

export const RAEUME = {
  hof: { titel: 'Gestüt Drachenfels', aufbauen: hof },
  labor: { titel: 'Labor', aufbauen: labor },
  stall: { titel: 'Stall', aufbauen: stall },
};
