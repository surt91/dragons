/**
 * PROTOTYP-Bogen „Halsansatz“ (Variantenvergleich 2026-12-08): Zeilen = Fälle, Spalten = Varianten (`HALS_PROBE`).
 * Jedes Feld: vergrößerter Ausschnitt am Halsansatz, darunter die ganze Figur klein.
 * `?bogen=beine` – Skelett-Beine (`BEIN_PROBE`) im Kampf und stehend.
 * Wenn alles gezeichnet ist, steht `data-fertig="1"` am <body>.
 */
import { type Aussehen, type Pose, REFERENZ_AUSSEHEN } from '@drachen/kern';
import {
  DrachenRenderer, SCHATTEN_LEICHT, bauen, figurGrenzen, kampfStellung, loese, papierfigur, skaliert, weltAbbildung, zeichneFigur,
} from '../src/index.ts';
import { auf, mal } from '../src/figur/matrix.ts';
import { SKELETT_DATEIEN } from '../src/teile/skelett.ts';
import { BEIN_PROBE, BEIN_VARIANTEN, HALS_PROBE, HALS_VARIANTEN } from '../src/webgl/hals-probe.ts';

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

const FAELLE: Fall[] = [
  { name: 'Glutdrache schlafend', aussehen: REFERENZ_AUSSEHEN.glutdrache, pose: 'schlafend', skelett: false },
  { name: 'Himmelsdrache schlafend', aussehen: REFERENZ_AUSSEHEN.himmelsdrache, pose: 'schlafend', skelett: false },
  { name: 'Lindwurm schlafend', aussehen: REFERENZ_AUSSEHEN.lindwurm, pose: 'schlafend', skelett: false },
  { name: 'Funkendrache liegend', aussehen: REFERENZ_AUSSEHEN.funkendrache, pose: 'liegend', skelett: false },
  { name: 'Wyvern fressend', aussehen: REFERENZ_AUSSEHEN.wyvern, pose: 'fressend', skelett: false },
  { name: 'Glutdrache stehend (Gegenprobe)', aussehen: REFERENZ_AUSSEHEN.glutdrache, pose: 'stehend', skelett: false },
  { name: 'Glutdrache Kampf (Gegenprobe)', aussehen: REFERENZ_AUSSEHEN.glutdrache, pose: 'kampf', skelett: false },
  { name: 'Grauschwinge Kampf', aussehen: GRAUSCHWINGE, pose: 'kampf', skelett: true },
  { name: 'Grauschwinge schlafend', aussehen: GRAUSCHWINGE, pose: 'schlafend', skelett: true },
];

const ZOOM_B = 340, ZOOM_H = 250, KLEIN_B = 300, KLEIN_H = 140;

/** Ganze Figur klein und Ausschnitt am Halsansatz (gemeinsamer Maßstab je Fall über alle Varianten). */
function statisch(r: DrachenRenderer, f: Fall, pose: Pose): HTMLCanvasElement[] {
  const geo = bauen(f.aussehen, { pose });
  const basis = geo.kopf.basis;
  const zoom = r.zeichne(f.aussehen, {
    pose, skelett: f.skelett, breite: ZOOM_B * D, hoehe: ZOOM_H * D, massstab: 3.2 * D, mitte: [basis[0] + 5, basis[1] + 4],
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

function kampf(r: DrachenRenderer, f: Fall, zoomMassstab = f.skelett ? 1.8 : 3.2): HTMLCanvasElement[] {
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
    const V = weltAbbildung(m, [c.width / 2, c.height / 2 + (gelenk[1] + 10) * m], gelenk[0] + 15);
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
  const titel: Record<string, string> = {
    heute: 'heute', A: 'A: Kopf ohne Halsansatz', B: 'B: längerer, weicher Übergang', C: 'C: Hals über dem Stumpf', D: 'D: Halswurzel unter dem Kopf',
  };
  const varianten = (param.get('varianten')?.split(',') ?? HALS_VARIANTEN) as typeof HALS_VARIANTEN;
  for (const v of varianten) {
    const th = document.createElement('th');
    th.textContent = titel[v]!;
    kopf.append(th);
  }
  tab.append(kopf);
  const nur = param.get('faelle')?.split(',').map(Number);
  FAELLE.forEach((f, i) => {
    if (nur && !nur.includes(i)) return;
    const tr = document.createElement('tr');
    zelle(tr, [f.name], 'fall');
    for (const v of varianten) {
      HALS_PROBE.variante = v;
      zelle(tr, f.pose === 'kampf' ? kampf(r, f) : statisch(r, f, f.pose));
    }
    tab.append(tr);
  });
  HALS_PROBE.variante = 'heute';
}

function beinBogen(r: DrachenRenderer): void {
  const tab = document.getElementById('bogen')!;
  const kopf = document.createElement('tr');
  for (const v of BEIN_VARIANTEN) {
    const th = document.createElement('th');
    th.textContent = v;
    kopf.append(th);
  }
  tab.append(kopf);
  const tr = document.createElement('tr');
  for (const v of BEIN_VARIANTEN) {
    BEIN_PROBE.variante = v;
    const f: Fall = { name: '', aussehen: GRAUSCHWINGE, pose: 'kampf', skelett: true };
    const [, klein] = kampf(r, f, 1.6);
    const gross = r.zeichne(GRAUSCHWINGE, { pose: 'stehend', skelett: true, breite: 520 * D, hoehe: 340 * D, rand: 8 * D, hintergrund: '#efe6d2' });
    const k = kopie(gross);
    zelle(tr, [k, klein!]);
  }
  tab.append(tr);
  BEIN_PROBE.variante = 'heute';
}

async function start(): Promise<void> {
  const r = await DrachenRenderer.erzeugen();
  await r.laden(SKELETT_DATEIEN);
  if (param.get('bogen') === 'beine') beinBogen(r);
  else halsBogen(r);
  document.body.dataset.fertig = '1';
}
void start();
