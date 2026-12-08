/**
 * Prüfbogen „Halsansatz“: Zeilen = Fälle (alle Kopftypen schlafend, Kampf, Gegenproben), eine Spalte mit dem
 * aktuellen Stand. Jedes Feld: vergrößerter Ausschnitt am Halsansatz, darunter die ganze Figur klein. Zum Vergleich mit
 * einem älteren Stand die Seite dort aufnehmen und die Bilder nebeneinanderlegen (`?titel=` beschriftet die Spalte).
 * `?gross=2.5` zeigt die ganze Figur größer.
 * `?hinten=1` – statt der festen Fälle alle Arten in allen Posen, in denen der Hals von hinten an den Kopf kommt.
 * `?wurm=1` – der Lindwurm in allen Posen und Kampfphasen, Jungtier und Schlüpfling schlafend, stehend und im Kampf.
 * `?bogen=lindwurm` – Schlafposen des Lindwurms im Vergleich (siehe LW_VARIANTEN).
 * `?bogen=beine` – Beine samt Becken und Schulterblatt der Grauschwinge (Skelett) in allen Posen, im Kampf und als
 *   Gliederfigur, Glutdrache als Gegenprobe; das Halle-Skelett als Referenz in der ersten Zeile (`?halle=0` lässt es weg,
 *   `?breite=` setzt die Bildbreite).
 * `?bogen=skelett` – Grauschwinge in allen Posen, Kampfphasen und als Gliederfigur: je Zeile die ganze Figur und
 *   vergrößert Schädelansatz und Schwanzansatz (Wirbelkette durchgehend, Schädel ohne eigene Halswirbel).
 * Wenn alles gezeichnet ist, steht `data-fertig="1"` am <body>.
 */
import { type Aussehen, type Pose, REFERENZ_AUSSEHEN } from '@drachen/kern';
import { BOXTUER_VARIANTEN, type BoxtuerVariante } from '../src/geometrie/haltung.ts';
import {
  DrachenRenderer, type Figurhaltung, zeichenplan, type Gliederfigur, SCHATTEN_LEICHT, type Stellung, bauen, stellung, figurGrenzen, kampfStellung, loese, papierfigur, skaliert, weltAbbildung, zeichneFigur,
} from '../src/index.ts';
import { auf, mal } from '../src/figur/matrix.ts';
import { SKELETT_DATEIEN } from '../src/teile/skelett.ts';
import { HALTUNGSPROFILE, type Posenprofil } from '../src/geometrie/profil.ts';
import { KAMPF_BEWEGUNG } from '../src/figur/kampf.ts';
import type { KampfBewegung } from '../src/figur/kampf-namen.ts';
import HALLE_SKELETT from '../../app/src/raeume/bilder/waechterhalle/halle-skelett.webp?url';

const param = new URLSearchParams(location.search);
const D = 2;

const GRAUSCHWINGE: Aussehen = {
  ...REFERENZ_AUSSEHEN.glutdrache,
  kopfTyp: 'schlank', kopfLaenge: 78, kopfHoehe: 36, schnauze: 1.05, beinDicke: 0.78, hornLaenge: 0, kamm: 0, wangenStacheln: 0,
  rueckenTyp: 'keine', rueckenGroesse: 0, schwanzSpitze: 'keine', spitzenGroesse: 0,
  farbe: { h: 40, s: 0.18, l: 0.80 }, bauch: { h: 42, s: 0.14, l: 0.85 }, haut: { h: 40, s: 0.16, l: 0.80 },
  horn: { h: 38, s: 0.16, l: 0.74 }, auge: { h: 205, s: 0.65, l: 0.78 },
  muster: { ...REFERENZ_AUSSEHEN.glutdrache.muster, kontrast: 0 }, schillern: 0,
};

interface Fall {
  name: string;
  aussehen: Aussehen;
  pose: Pose | 'kampf';
  skelett: boolean;
  /** Nur Kampf: Bewegung und Zeitpunkt (Standard: Grundstellung; `t` fehlt = Höhepunkt bzw. bei bleibenden Bewegungen das Ende). */
  bewegung?: KampfBewegung;
}

const R = REFERENZ_AUSSEHEN;
const FAELLE: Fall[] = [
  { name: 'Glutdrache schlafend', aussehen: R.glutdrache, pose: 'schlafend', skelett: false },
  { name: 'Wyvern schlafend', aussehen: R.wyvern, pose: 'schlafend', skelett: false },
  { name: 'Funkendrache schlafend', aussehen: R.funkendrache, pose: 'schlafend', skelett: false },
  { name: 'Lindwurm schlafend', aussehen: R.lindwurm, pose: 'schlafend', skelett: false },
  { name: 'Himmelsdrache schlafend', aussehen: R.himmelsdrache, pose: 'schlafend', skelett: false },
  { name: 'Grauschwinge schlafend', aussehen: GRAUSCHWINGE, pose: 'schlafend', skelett: true },
  { name: 'Glutdrache Kampf', aussehen: R.glutdrache, pose: 'kampf', skelett: false },
  { name: 'Grauschwinge Kampf', aussehen: GRAUSCHWINGE, pose: 'kampf', skelett: true },
  { name: 'Himmelsdrache fliegend', aussehen: R.himmelsdrache, pose: 'fliegend', skelett: false },
  { name: 'Glutdrache stehend (Gegenprobe)', aussehen: R.glutdrache, pose: 'stehend', skelett: false },
  { name: 'Funkendrache liegend (Gegenprobe)', aussehen: R.funkendrache, pose: 'liegend', skelett: false },
  { name: 'Wyvern fressend (Gegenprobe)', aussehen: R.wyvern, pose: 'fressend', skelett: false },
  { name: 'Lindwurm liegend', aussehen: R.lindwurm, pose: 'liegend', skelett: false },
  { name: 'Glutdrache liegend', aussehen: R.glutdrache, pose: 'liegend', skelett: false },
  { name: 'Wyvern liegend', aussehen: R.wyvern, pose: 'liegend', skelett: false },
  { name: 'Himmelsdrache liegend', aussehen: R.himmelsdrache, pose: 'liegend', skelett: false },
  { name: 'Grauschwinge liegend', aussehen: GRAUSCHWINGE, pose: 'liegend', skelett: true },
  { name: 'Funkendrache stehend', aussehen: R.funkendrache, pose: 'stehend', skelett: false },
  { name: 'Funkendrache Kampf', aussehen: R.funkendrache, pose: 'kampf', skelett: false },
  { name: 'Glutdrache stehend, Horn kurz', aussehen: { ...R.glutdrache, hornLaenge: 22, hornBreite: 6 }, pose: 'stehend', skelett: false },
  { name: 'Glutdrache stehend, Horn lang', aussehen: { ...R.glutdrache, hornLaenge: 80, hornBreite: 14 }, pose: 'stehend', skelett: false },
  { name: 'Funkendrache stehend, Horn lang', aussehen: { ...R.funkendrache, hornLaenge: 50, hornBreite: 10 }, pose: 'stehend', skelett: false },
];

/** Alle Arten × alle Posen mit Hals von hinten (Kampf, liegend, schlafend, fliegend, laufend). */
const HINTEN_FAELLE: Fall[] = ([
  ['Glutdrache', R.glutdrache, false], ['Funkendrache', R.funkendrache, false], ['Wyvern', R.wyvern, false],
  ['Himmelsdrache', R.himmelsdrache, false], ['Lindwurm', R.lindwurm, false], ['Grauschwinge', GRAUSCHWINGE, true],
] as const).flatMap(([art, aussehen, skelett]) => (['kampf', 'liegend', 'schlafend', 'fliegend', 'laufend'] as const)
  .map((pose): Fall => ({ name: `${art} ${pose}`, aussehen, pose, skelett })));

/** Jungtier wie im Kern: alle Längen mit dem Wachstumsfaktor (siehe `demo/posen.ts`). */
function jungtier(a: Aussehen, reife: number): Aussehen {
  const s = 0.35 + 0.65 * reife;
  const l = (x: number): number => Math.round(x * s * 10) / 10;
  return {
    ...structuredClone(a),
    rumpfLaenge: l(a.rumpfLaenge), rumpfDicke: l(a.rumpfDicke), beinHoehe: l(a.beinHoehe), halsLaenge: l(a.halsLaenge),
    halsDicke: l(a.halsDicke), kopfLaenge: l(a.kopfLaenge), kopfHoehe: l(a.kopfHoehe), schwanzLaenge: l(a.schwanzLaenge),
    schwanzDicke: l(a.schwanzDicke), hornLaenge: l(a.hornLaenge * reife), hornBreite: l(a.hornBreite),
    rueckenGroesse: l(a.rueckenGroesse), spitzenGroesse: l(a.spitzenGroesse),
  };
}

/** `?wurm=1` – der Lindwurm in allen Posen und Kampfphasen samt Jungtier und Schlüpfling. */
const WURM_FAELLE: Fall[] = [
  ...(['schlafend', 'liegend', 'stehend', 'kampf', 'laufend', 'fliegend'] as const)
    .map((pose): Fall => ({ name: `Lindwurm ${pose}`, aussehen: R.lindwurm, pose, skelett: false })),
  ...(['vorstoss', 'getroffen', 'niedergesunken', 'aufgeben'] as const)
    .map((bewegung): Fall => ({ name: `Lindwurm Kampf ${bewegung}`, aussehen: R.lindwurm, pose: 'kampf', skelett: false, bewegung })),
  ...([['Jungtier (Reife 0,3)', 0.3], ['Schlüpfling (Reife 0,05)', 0.05]] as const).flatMap(([name, reife]) =>
    (['schlafend', 'stehend', 'kampf'] as const).map((pose): Fall => ({ name: `Lindwurm-${name} ${pose}`, aussehen: jungtier(R.lindwurm, reife), pose, skelett: false }))),
];

/** `?gross=` vergrößert die ganze Figur (etwa 2,5 für die Lage von Kopf und Schwanz). */
const GROSS = Number(param.get('gross') ?? 1);
/** `?dx=`/`?dy=` verschieben den Ausschnitt (Welt-Einheiten, + = nach rechts/oben), `?zoom=` ändert seinen Maßstab. */
const DX = Number(param.get('dx') ?? 5), DY = Number(param.get('dy') ?? 4), ZOOM = Number(param.get('zoom') ?? 3.2);
const ZOOM_B = 340, ZOOM_H = 250, KLEIN_B = 300 * GROSS, KLEIN_H = 140 * GROSS;

/** Ganze Figur klein und Ausschnitt am Halsansatz (gemeinsamer Maßstab je Fall über alle Varianten). */
function statisch(r: DrachenRenderer, f: Fall, pose: Pose): HTMLCanvasElement[] {
  const geo = bauen(f.aussehen, { pose });
  const basis = geo.kopf.basis;
  const zoom = r.zeichne(f.aussehen, {
    pose, skelett: f.skelett, breite: ZOOM_B * D, hoehe: ZOOM_H * D, massstab: ZOOM * D, mitte: [basis[0] + DX, basis[1] + DY],
    hintergrund: '#efe6d2', bodenschatten: false,
  });
  const klein = r.zeichne(f.aussehen, { pose, skelett: f.skelett, breite: KLEIN_B * D, hoehe: KLEIN_H * D, rand: 6 * D, hintergrund: '#efe6d2' });
  return [kopie(zoom), kopie(klein)];
}

function kopie(c: HTMLCanvasElement): HTMLCanvasElement {
  const n = document.createElement('canvas');
  n.width = c.width;
  n.height = c.height;
  n.getContext('2d')!.drawImage(c, 0, 0);
  n.style.width = `${c.width / D}px`;
  return n;
}

function kampf(r: DrachenRenderer, f: Fall, zoomMassstab = f.skelett ? 2.6 : 2.4): HTMLCanvasElement[] {
  const fig = papierfigur(r, f.aussehen, { aufloesung: zoomMassstab * D * 1.1, skelett: f.skelett });
  const g = fig.glieder;
  const b = KAMPF_BEWEGUNG[f.bewegung ?? 'kampfstand'];
  const l = loese(g, kampfStellung(g, f.bewegung ?? 'kampfstand', b.bleibt ? b.dauer : b.hoehepunkt));
  const kopfI = g.teile.findIndex((t) => t.name === 'kopf');
  const kopf = g.teile[kopfI]!;
  const gelenk = auf(l.lage[kopfI]!, kopf.gelenk);
  const bilder: HTMLCanvasElement[] = [];
  // Ausschnitt
  {
    const m = zoomMassstab * D;
    const c = document.createElement('canvas');
    c.width = ZOOM_B * D;
    c.height = ZOOM_H * D;
    c.style.width = `${ZOOM_B}px`;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#efe6d2';
    ctx.fillRect(0, 0, c.width, c.height);
    const V = weltAbbildung(m, [c.width / 2, c.height / 2 + (gelenk[1] - 12) * m], gelenk[0] + 15);
    zeichneFigur(ctx, fig, l, { abbildung: V, schatten: skaliert(SCHATTEN_LEICHT, D), baender: null });
    bilder.push(c);
  }
  // klein
  {
    const gr = figurGrenzen(fig, [l]);
    const m = Math.min((KLEIN_B * D - 12) / (gr.maxX - gr.minX), (KLEIN_H * D - 12) / (gr.maxY - Math.min(0, gr.minY)));
    const c = document.createElement('canvas');
    c.width = KLEIN_B * D;
    c.height = KLEIN_H * D;
    c.style.width = `${KLEIN_B}px`;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#efe6d2';
    ctx.fillRect(0, 0, c.width, c.height);
    const V = weltAbbildung(m, [6, c.height - 6], gr.minX);
    zeichneFigur(ctx, fig, l, { abbildung: V, schatten: skaliert(SCHATTEN_LEICHT, D), baender: null });
    bilder.push(c);
  }
  void mal;
  return bilder;
}

function zelle(tr: HTMLElement, inhalt: (HTMLElement | string)[], klasse = ''): void {
  const td = document.createElement('td');
  if (klasse) td.className = klasse;
  for (const i of inhalt) td.append(i);
  tr.append(td);
}

function halsBogen(r: DrachenRenderer): void {
  const tab = document.getElementById('bogen')!;
  const kopf = document.createElement('tr');
  zelle(kopf, ['']);
  const th = document.createElement('th');
  th.textContent = param.get('titel') ?? 'aktuell';
  kopf.append(th);
  tab.append(kopf);
  const nur = param.get('faelle')?.split(',').map(Number);
  (param.has('hinten') ? HINTEN_FAELLE : param.has('wurm') ? WURM_FAELLE : FAELLE).forEach((f, i) => {
    if (nur && !nur.includes(i)) return;
    const tr = document.createElement('tr');
    zelle(tr, [f.name], 'fall');
    zelle(tr, f.pose === 'kampf' ? kampf(r, f) : statisch(r, f, f.pose));
    tab.append(tr);
  });
}

/** Ausschnitt [x0, y0, x1, y1] (Anteile) einer Leinwand als neue, auf `breite` px skalierte Leinwand. */
function ausschnitt(c: CanvasImageSource & { width: number; height: number }, q: readonly number[], breite: number): HTMLCanvasElement {
  const [x0, y0, x1, y1] = q as [number, number, number, number];
  const sw = (x1 - x0) * c.width, sh = (y1 - y0) * c.height;
  const n = document.createElement('canvas');
  n.width = breite * D;
  n.height = Math.round((breite * D * sh) / sw);
  n.style.width = `${breite}px`;
  n.getContext('2d')!.drawImage(c, x0 * c.width, y0 * c.height, sw, sh, 0, 0, n.width, n.height);
  return n;
}

/** Ganze Kampffigur in einer Bewegung zum Zeitpunkt `t` (Sekunden), auf weißem Papier. */
function kampfBild(r: DrachenRenderer, aussehen: Aussehen, skelett: boolean, bewegung: KampfBewegung, t: number): HTMLCanvasElement {
  return figurBild(r, aussehen, skelett, (g) => kampfStellung(g, bewegung, t));
}

/** Ganze Gliederfigur in der Stellung `stellungVon(figur)`, auf weißem Papier. */
function figurBild(
  r: DrachenRenderer, aussehen: Aussehen, skelett: boolean, stellungVon: (g: Gliederfigur) => Stellung, haltung: Figurhaltung = 'stehend',
): HTMLCanvasElement {
  const fig = papierfigur(r, aussehen, { aufloesung: 2.4 * D, skelett, haltung });
  const l = loese(fig.glieder, stellungVon(fig.glieder));
  const gr = figurGrenzen(fig, [l]);
  const B = 560 * D, H = 360 * D;
  const m = Math.min((B - 20) / (gr.maxX - gr.minX), (H - 20) / (gr.maxY - Math.min(0, gr.minY)));
  const c = document.createElement('canvas');
  c.width = B;
  c.height = H;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#efe6d2';
  ctx.fillRect(0, 0, B, H);
  zeichneFigur(ctx, fig, l, { abbildung: weltAbbildung(m, [10, H - 10], gr.minX), schatten: skaliert(SCHATTEN_LEICHT, D), baender: null });
  return c;
}

function standBild(r: DrachenRenderer, aussehen: Aussehen, skelett: boolean, pose: Pose, phase = 0): HTMLCanvasElement {
  return r.zeichne(aussehen, { pose, phase, skelett, breite: 560 * D, hoehe: 360 * D, rand: 8 * D, hintergrund: '#efe6d2' });
}

interface BeinZeile {
  name: string;
  bild: (r: DrachenRenderer) => HTMLCanvasElement;
  /** Ausschnitt der Beine (Anteile der Leinwand). */
  beine: readonly number[];
}

const G = GRAUSCHWINGE;
const KAMPF_BEINE = [0.3, 0.45, 0.9, 1] as const;
const BEIN_ZEILEN: readonly BeinZeile[] = [
  { name: 'Grauschwinge stehend', bild: (r) => standBild(r, G, true, 'stehend'), beine: [0.38, 0.5, 0.92, 1] },
  { name: 'Grauschwinge gehend (Phase 0)', bild: (r) => standBild(r, G, true, 'laufend', 0), beine: [0.3, 0.33, 0.95, 1] },
  { name: 'Grauschwinge gehend (Phase ½)', bild: (r) => standBild(r, G, true, 'laufend', 0.5), beine: [0.3, 0.33, 0.95, 1] },
  { name: 'Kampf: Wahl (Kampfstand)', bild: (r) => kampfBild(r, G, true, 'kampfstand', 0), beine: KAMPF_BEINE },
  { name: 'Kampf: Vorstoß (Treffer)', bild: (r) => kampfBild(r, G, true, 'vorstoss', KAMPF_BEWEGUNG.vorstoss.hoehepunkt), beine: KAMPF_BEINE },
  { name: 'Kampf: getroffen', bild: (r) => kampfBild(r, G, true, 'getroffen', KAMPF_BEWEGUNG.getroffen.hoehepunkt), beine: KAMPF_BEINE },
  { name: 'Grauschwinge liegend', bild: (r) => standBild(r, G, true, 'liegend'), beine: [0.2, 0.5, 0.9, 1] },
  { name: 'Grauschwinge schlafend', bild: (r) => standBild(r, G, true, 'schlafend'), beine: [0.2, 0.5, 0.9, 1] },
  { name: 'Grauschwinge fressend', bild: (r) => standBild(r, G, true, 'fressend'), beine: [0.3, 0.3, 0.9, 1] },
  { name: 'Grauschwinge fliegend', bild: (r) => standBild(r, G, true, 'fliegend'), beine: [0.2, 0.3, 0.8, 0.9] },
  { name: 'Gliederfigur: Gehen', bild: (r) => figurBild(r, G, true, (g) => stellung(g, 'gehen', 0.5)), beine: [0.3, 0.33, 0.95, 1] },
  { name: 'Gliederfigur: Fressen', bild: (r) => figurBild(r, G, true, (g) => stellung(g, 'fressen', 3)), beine: [0.3, 0.3, 0.9, 1] },
  { name: 'Gliederfigur: Liegen', bild: (r) => figurBild(r, G, true, (g) => stellung(g, 'liegen', 1)), beine: [0.2, 0.5, 0.9, 1] },
  { name: 'Gliederfigur: Fliegen', bild: (r) => figurBild(r, G, true, (g) => stellung(g, 'fliegen', 1), 'fliegend'), beine: [0.2, 0.3, 0.8, 0.9] },
  { name: 'Glutdrache stehend (Gegenprobe)', bild: (r) => standBild(r, R.glutdrache, false, 'stehend'), beine: [0.38, 0.5, 0.92, 1] },
  { name: 'Glutdrache Kampf (Gegenprobe)', bild: (r) => kampfBild(r, R.glutdrache, false, 'kampfstand', 0), beine: KAMPF_BEINE },
];

/** `?breite=` – Breite der Bilder im Beinbogen (px). */
const BREITE = Number(param.get('breite') ?? 300);

async function beinBogen(r: DrachenRenderer): Promise<void> {
  const tab = document.getElementById('bogen')!;
  const kopf = document.createElement('tr');
  zelle(kopf, ['']);
  const th = document.createElement('th');
  th.textContent = param.get('titel') ?? 'aktuell';
  kopf.append(th);
  const mitHalle = param.get('halle') !== '0';
  if (mitHalle) {
    const thH = document.createElement('th');
    thH.textContent = 'Referenz: Halle-Skelett';
    kopf.append(thH);
  }
  tab.append(kopf);
  const halle = new Image();
  halle.src = HALLE_SKELETT;
  await halle.decode();
  BEIN_ZEILEN.forEach((z, i) => {
    const tr = document.createElement('tr');
    zelle(tr, [z.name], 'fall');
    const c = z.bild(r);
    zelle(tr, [ausschnitt(c, [0, 0, 1, 1], BREITE), ausschnitt(c, z.beine, BREITE)]);
    if (mitHalle) zelle(tr, i === 0 ? [ausschnitt(halle, [0.28, 0.2, 0.78, 0.72], 300), ausschnitt(halle, [0.33, 0.45, 0.66, 0.72], 300)] : []);
    tab.append(tr);
  });
}

/**
 * `?bogen=lindwurm`: Schlafposen des Lindwurms als Daten, je Zeile eine Variante (eingebaut ist B, das Hufeisen). Die
 * anderen bleiben als Vergleich: A Spirale (hohe Leibschlinge), C gestreckt in Wellen, D Doppelschlinge.
 */
const LW = HALTUNGSPROFILE.wurm.posen.schlafend;
const LW_VARIANTEN: readonly { name: string; pp: Posenprofil }[] = [
  { name: 'B Hufeisen (eingebaut)', pp: LW },
  { name: 'A Spirale', pp: { ...LW, welle: { faktor: 1, mindest: 1.7, boegen: 1, wandert: false } } },
  { name: 'C gestreckt', pp: { ...LW, welle: { faktor: 1, mindest: 1.0, boegen: 3, wandert: false }, hals: { ...LW.hals, laenge: 0.95, winkel: 6 }, schwanz: { ...LW.schwanz, form: 'boden' } } },
  { name: 'D Doppelschlinge', pp: { ...LW, welle: { faktor: 1, mindest: 1.25, boegen: 2, wandert: false } } },
];

function lindwurmBogen(r: DrachenRenderer): void {
  const tab = document.getElementById('bogen')!;
  const posen = HALTUNGSPROFILE.wurm.posen as Record<Pose, Posenprofil>;
  const f: Fall = { name: '', aussehen: R.lindwurm, pose: 'schlafend', skelett: false };
  const nur = param.get('faelle')?.split(',').map(Number);
  LW_VARIANTEN.forEach((v, i) => {
    if (nur && !nur.includes(i)) return;
    posen.schlafend = v.pp;
    const tr = document.createElement('tr');
    zelle(tr, [v.name], 'fall');
    const [zoom, klein] = statisch(r, f, 'schlafend');
    zelle(tr, [klein!, zoom!]);
    tab.append(tr);
  });
  posen.schlafend = LW;
}

/** Eine Zeile des Skelettbogens: ganze Figur und die Weltpunkte von Schädelansatz und Schwanzansatz darin (Pixel). */
interface SkelettBild { bild: HTMLCanvasElement; kopf: Punkt2; schwanz: Punkt2; massstab: number }
type Punkt2 = [number, number];

// Groß gezeichnet, damit die vergrößerten Ausschnitte scharf bleiben
const SK_B = 1400 * D, SK_H = 900 * D;
const halbwegs = (a: readonly number[], b: readonly number[]): Punkt2 => [(a[0]! + b[0]!) / 2, (a[1]! + b[1]!) / 2];

function skelettStand(r: DrachenRenderer, pose: Pose, phase = 0, variante?: BoxtuerVariante): SkelettBild {
  const plan = zeichenplan(G, { pose, phase, variante, skelett: true });
  const geo = bauen(G, { pose, phase, variante });
  const b = plan.bbox;
  const m = Math.min((SK_B - 16 * D) / (b.maxX - b.minX), (SK_H - 16 * D) / (b.maxY - b.minY));
  const mitte: Punkt2 = [(b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2];
  const bild = r.zeichne(G, { pose, phase, variante, skelett: true, breite: SK_B, hoehe: SK_H, massstab: m, mitte, hintergrund: '#efe6d2' });
  const px = (p: readonly number[]): Punkt2 => [SK_B / 2 + (p[0]! - mitte[0]) * m, SK_H / 2 - (p[1]! - mitte[1]) * m];
  return { bild, kopf: px(halbwegs(plan.auge!, geo.koerper.mitte.at(-1)!)), schwanz: px(geo.koerper.mitte[geo.index.huefte]!), massstab: m };
}

function skelettFigur(r: DrachenRenderer, stellungVon: (g: Gliederfigur) => Stellung, haltung: Figurhaltung = 'stehend'): SkelettBild {
  const fig = papierfigur(r, G, { aufloesung: 4 * D, skelett: true, haltung });
  const g = fig.glieder;
  const l = loese(g, stellungVon(g));
  const gr = figurGrenzen(fig, [l]);
  const m = Math.min((SK_B - 20) / (gr.maxX - gr.minX), (SK_H - 20) / (gr.maxY - Math.min(0, gr.minY)));
  const bild = document.createElement('canvas');
  bild.width = SK_B;
  bild.height = SK_H;
  const ctx = bild.getContext('2d')!;
  ctx.fillStyle = '#efe6d2';
  ctx.fillRect(0, 0, SK_B, SK_H);
  const V = weltAbbildung(m, [10, SK_H - 10], gr.minX);
  zeichneFigur(ctx, fig, l, { abbildung: V, schatten: skaliert(SCHATTEN_LEICHT, D), baender: null });
  const pose = haltung === 'fliegend' ? 'fliegend' : 'stehend';
  const geo = bauen(G, { pose });
  const huefte = geo.koerper.mitte[geo.index.huefte]!;
  // Leibteil, dessen Gelenk der Hüfte am nächsten liegt, trägt den Schwanzansatz
  const leib = g.teile.map((t, i) => ({ t, i })).filter(({ t }) => t.name.startsWith('leib'));
  const nah = leib.reduce((a, c) => (Math.hypot(c.t.gelenk[0] - huefte[0], c.t.gelenk[1] - huefte[1]) < Math.hypot(a.t.gelenk[0] - huefte[0], a.t.gelenk[1] - huefte[1]) ? c : a));
  const kopfI = g.teile.findIndex((t) => t.name === 'kopf');
  const px = (p: readonly number[]): Punkt2 => [V[0] * p[0]! + V[2] * p[1]! + V[4], V[1] * p[0]! + V[3] * p[1]! + V[5]];
  const plan = zeichenplan(G, { pose, skelett: true });
  return { bild, kopf: px(auf(l.lage[kopfI]!, halbwegs(plan.auge!, geo.koerper.mitte.at(-1)!))), schwanz: px(auf(l.lage[nah.i]!, huefte)), massstab: m };
}

const SKELETT_ZEILEN: readonly { name: string; bild: (r: DrachenRenderer) => SkelettBild }[] = [
  { name: 'stehend', bild: (r) => skelettStand(r, 'stehend') },
  { name: 'gehend (Phase 0)', bild: (r) => skelettStand(r, 'laufend', 0) },
  { name: 'gehend (Phase ½)', bild: (r) => skelettStand(r, 'laufend', 0.5) },
  ...(['kampfstand', 'vorstoss', 'abwehr', 'getroffen', 'niedergesunken', 'jubel'] as const).map((bew) => ({
    name: `Kampf: ${bew}`,
    bild: (r: DrachenRenderer) => skelettFigur(r, (g) => kampfStellung(g, bew, KAMPF_BEWEGUNG[bew].bleibt ? KAMPF_BEWEGUNG[bew].dauer : KAMPF_BEWEGUNG[bew].hoehepunkt)),
  })),
  { name: 'liegend', bild: (r) => skelettStand(r, 'liegend') },
  { name: 'schlafend', bild: (r) => skelettStand(r, 'schlafend') },
  { name: 'fressend', bild: (r) => skelettStand(r, 'fressend') },
  { name: 'fliegend', bild: (r) => skelettStand(r, 'fliegend') },
  ...BOXTUER_VARIANTEN.map((v) => ({ name: `Boxtür ${v}`, bild: (r: DrachenRenderer) => skelettStand(r, 'boxtuer', 0, v) })),
  { name: 'Gliederfigur: Gehen', bild: (r) => skelettFigur(r, (g) => stellung(g, 'gehen', 0.5)) },
  { name: 'Gliederfigur: Fressen', bild: (r) => skelettFigur(r, (g) => stellung(g, 'fressen', 3)) },
  { name: 'Gliederfigur: Liegen', bild: (r) => skelettFigur(r, (g) => stellung(g, 'liegen', 1)) },
  { name: 'Gliederfigur: Fliegen', bild: (r) => skelettFigur(r, (g) => stellung(g, 'fliegen', 1), 'fliegend') },
];

/** Quadratischer Ausschnitt um einen Bildpunkt, `halb` Welt-Einheiten in jede Richtung. */
function umPunkt(s: SkelettBild, p: Punkt2, halb: number, breite: number): HTMLCanvasElement {
  const h = halb * s.massstab;
  const q = [(p[0] - h) / s.bild.width, (p[1] - h) / s.bild.height, (p[0] + h) / s.bild.width, (p[1] + h) / s.bild.height];
  return ausschnitt(s.bild, q, breite);
}

/** `?zb=` – Breite der vergrößerten Ausschnitte im Skelettbogen (px), `?kh=`/`?sh=` ihre halbe Weite (Welt) an Schädel bzw.
 * Schwanz; `?nur=` zeigt nur Zeilen mit diesem Namensteil. */
const ZOOM_BREITE = Number(param.get('zb') ?? 220);

function skelettBogen(r: DrachenRenderer): void {
  const tab = document.getElementById('bogen')!;
  const kopf = document.createElement('tr');
  for (const t of ['', param.get('titel') ?? 'aktuell', 'Schädelansatz', 'Schwanzansatz']) {
    const th = document.createElement('th');
    th.textContent = t;
    kopf.append(th);
  }
  tab.append(kopf);
  const nur = param.get('nur');
  for (const z of SKELETT_ZEILEN) {
    if (nur && !z.name.includes(nur)) continue;
    const tr = document.createElement('tr');
    zelle(tr, [z.name], 'fall');
    const s = z.bild(r);
    zelle(tr, [ausschnitt(s.bild, [0, 0, 1, 1], BREITE)]);
    zelle(tr, [umPunkt(s, s.kopf, Number(param.get('kh') ?? 45), ZOOM_BREITE)]);
    zelle(tr, [umPunkt(s, s.schwanz, Number(param.get('sh') ?? 50), ZOOM_BREITE)]);
    tab.append(tr);
  }
}

async function start(): Promise<void> {
  const r = await DrachenRenderer.erzeugen();
  await r.laden(SKELETT_DATEIEN);
  if (param.get('bogen') === 'beine') await beinBogen(r);
  else if (param.get('bogen') === 'lindwurm') lindwurmBogen(r);
  else if (param.get('bogen') === 'skelett') skelettBogen(r);
  else halsBogen(r);
  document.body.dataset.fertig = '1';
}
void start();
