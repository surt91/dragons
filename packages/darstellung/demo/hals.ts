/**
 * Prüfbogen „Halsansatz“: Zeilen = Fälle (alle Kopftypen schlafend, Kampf, Gegenproben), eine Spalte mit dem
 * aktuellen Stand. Jedes Feld: vergrößerter Ausschnitt am Halsansatz, darunter die ganze Figur klein. Zum Vergleich mit
 * einem älteren Stand die Seite dort aufnehmen und die Bilder nebeneinanderlegen (`?titel=` beschriftet die Spalte).
 * `?gross=2.5` zeigt die ganze Figur größer.
 * `?bogen=beine` – Skelett-Beine (`BEIN_PROBE`) im Kampf und stehend.
 * Wenn alles gezeichnet ist, steht `data-fertig="1"` am <body>.
 */
import { type Aussehen, type Pose, REFERENZ_AUSSEHEN } from '@drachen/kern';
import {
  DrachenRenderer, SCHATTEN_LEICHT, bauen, figurGrenzen, kampfStellung, loese, papierfigur, skaliert, weltAbbildung, zeichneFigur,
} from '../src/index.ts';
import { auf, mal } from '../src/figur/matrix.ts';
import { SKELETT_DATEIEN } from '../src/teile/skelett.ts';
import { BEIN_PROBE, BEIN_VARIANTEN, type BeinVariante } from '../src/webgl/hals-probe.ts';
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
  const l = loese(g, kampfStellung(g, 'kampfstand', 0));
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
  FAELLE.forEach((f, i) => {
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
function kampfBild(r: DrachenRenderer, bewegung: KampfBewegung, t: number): HTMLCanvasElement {
  const fig = papierfigur(r, GRAUSCHWINGE, { aufloesung: 2.4 * D, skelett: true });
  const l = loese(fig.glieder, kampfStellung(fig.glieder, bewegung, t));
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

interface BeinZeile {
  name: string;
  bild: (r: DrachenRenderer) => HTMLCanvasElement;
  /** Ausschnitt der Beine (Anteile der Leinwand). */
  beine: readonly number[];
}

const BEIN_ZEILEN: readonly BeinZeile[] = [
  {
    name: 'stehend',
    bild: (r) => r.zeichne(GRAUSCHWINGE, { pose: 'stehend', skelett: true, breite: 560 * D, hoehe: 360 * D, rand: 8 * D, hintergrund: '#efe6d2' }),
    beine: [0.38, 0.5, 0.92, 1],
  },
  { name: 'Kampf: Wahl (Kampfstand)', bild: (r) => kampfBild(r, 'kampfstand', 0), beine: [0.3, 0.45, 0.9, 1] },
  { name: 'Kampf: Vorstoß (Treffer)', bild: (r) => kampfBild(r, 'vorstoss', KAMPF_BEWEGUNG.vorstoss.hoehepunkt), beine: [0.3, 0.45, 0.9, 1] },
  { name: 'Kampf: getroffen', bild: (r) => kampfBild(r, 'getroffen', KAMPF_BEWEGUNG.getroffen.hoehepunkt), beine: [0.3, 0.45, 0.9, 1] },
];

const BEIN_TITEL: Readonly<Record<BeinVariante, string>> = {
  heute: 'heute', bild: 'a: Knochenbild (Bildserver)', schmal: 'b: schmal + Gelenkköpfe', knochen: 'c: Einzelknochen (Hantelprofil)',
};

async function beinBogen(r: DrachenRenderer): Promise<void> {
  const tab = document.getElementById('bogen')!;
  const kopf = document.createElement('tr');
  zelle(kopf, ['']);
  for (const v of BEIN_VARIANTEN) {
    const th = document.createElement('th');
    th.textContent = BEIN_TITEL[v];
    kopf.append(th);
  }
  const th = document.createElement('th');
  th.textContent = 'Referenz: Halle-Skelett';
  kopf.append(th);
  tab.append(kopf);
  const halle = new Image();
  halle.src = HALLE_SKELETT;
  await halle.decode();
  BEIN_ZEILEN.forEach((z, i) => {
    const tr = document.createElement('tr');
    zelle(tr, [z.name], 'fall');
    for (const v of BEIN_VARIANTEN) {
      BEIN_PROBE.variante = v;
      const c = z.bild(r);
      zelle(tr, [ausschnitt(c, [0, 0, 1, 1], 300), ausschnitt(c, z.beine, 300)]);
    }
    zelle(tr, i === 0 ? [ausschnitt(halle, [0.28, 0.2, 0.78, 0.72], 300), ausschnitt(halle, [0.33, 0.45, 0.66, 0.72], 300)] : []);
    tab.append(tr);
  });
  BEIN_PROBE.variante = 'heute';
}

async function start(): Promise<void> {
  const r = await DrachenRenderer.erzeugen();
  await r.laden(SKELETT_DATEIEN);
  if (param.get('bogen') === 'beine') await beinBogen(r);
  else halsBogen(r);
  document.body.dataset.fertig = '1';
}
void start();
