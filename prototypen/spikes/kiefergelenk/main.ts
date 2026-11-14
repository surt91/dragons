/**
 * Spike „Kiefergelenk“: der Glutdrache (Kopfform kopf-kraeftig) als Gliederfigur des Pakets, mit beweglichem
 * Unterkiefer als zusätzlichem Glied am Kopf.
 *
 * Der Kopf ist in Oberkopf, Unterkiefer und Kehle geteilt (teilen.py); jedes Stück wird einmal mit dem Renderer des
 * Pakets gezeichnet (eigener Renderer, in dem das Kopfteil gegen das Stück getauscht ist), in genau dem Fenster des
 * Kopfteils der Figur. Je Bild setzt die Bühne den Kopf daraus neu zusammen – Maulinneres, Kehle, um das Kiefergelenk
 * gedrehter Unterkiefer, Oberkopf – und reicht ihn über `teilbild` an `zeichneFigur`. Am Paket ändert sich nichts.
 *
 * URL-Parameter (alle optional):
 *   ablauf=frei|fressen|feuer|gaehnen   winkel=0…25 (Kiefer bei „frei“)   t=1.5 (feste Zeit)
 *   innen=gemalt|vektor|aus   ansicht=kopf|ganz   augen=zu   aufloesung=4 (Pixel je Welt-Einheit der Teile)
 *   bogen=vergleich (Vergleichsbogen: Original | geteilt in Ruhe | 10° | 25° | Auge zu | Raumgröße)
 *   bogen=wege (25° mit gemaltem und mit Vektor-Maulinneren nebeneinander)   nur=1 (nur die Bühne, für Aufnahmen)
 *   bogen=diff (Abweichung in Ruhe × 8)   debug=1 (Keil, Drehpunkt und Maulinneres halbdurchsichtig über dem Kopf)
 * Wenn gezeichnet ist, steht data-fertig="1" am <body>, die Abweichung in Ruhe in data-abweichung.
 */
import { REFERENZ_AUSSEHEN } from '@drachen/kern';
import {
  type Befehl, type Loesung, type Mat, type Stellung, DrachenRenderer, auf, gliederfigur, loese, mal, papierfigur, ruheStellung,
  stellung, zeichneFigur, SCHATTEN_LEICHT, skaliert,
} from '../../../packages/darstellung/src/index.ts';
import kiefer from './teile/kopf-kraeftig-kiefer.json';

const param = new URLSearchParams(location.search);
const zahl = (n: string, s: number): number => (param.has(n) ? Number(param.get(n)) : s);
const TAU = Math.PI * 2;
const grad = (g: number): number => (g * Math.PI) / 180;
const glatt = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const MAX_WINKEL = 25;

type Ablauf = 'frei' | 'fressen' | 'feuer' | 'gaehnen';
type Innen = 'gemalt' | 'vektor' | 'aus';
type P = [number, number];

const url = (datei: string): string => new URL(`./teile/kopf-kraeftig-${datei}.png`, import.meta.url).href;

// ------------------------------------------------------------------ Figur und Kopfstücke

const PX = zahl('aufloesung', 4);
const aussehen = REFERENZ_AUSSEHEN.glutdrache;
const g = gliederfigur(aussehen);
const mitKopf = (d: string): Promise<DrachenRenderer> => DrachenRenderer.erzeugen({ 'kopf-kraeftig': url(d) });
const [standard, rOber, rOberZu, rKiefer, rKehle] = await Promise.all([
  DrachenRenderer.erzeugen(), mitKopf('oberkopf'), mitKopf('oberkopf-zu'), mitKopf('unterkiefer'), mitKopf('kehle'),
]);
const t0 = performance.now();
const figur = papierfigur(standard, g, { aufloesung: PX });
const kopfIdx = g.kopf;
const tb = figur.bilder[kopfIdx]!;
const W = tb.bild.width, H = tb.bild.height;
const befehle = g.ebenen[g.teile[kopfIdx]!.ebene] ?? [];
const iKopf = befehle.findIndex((b) => b.name === 'kopf');
const kopfBefehl = befehle[iKopf]!;
const r = g.rahmen;
/** Befehle im Fenster des Kopfteils zeichnen (gleiches Raster wie die Figur). */
const fenster = (renderer: DrachenRenderer, bef: Befehl[]): HTMLCanvasElement => renderer.zeichnePlan({ ...g.plan, befehle: bef }, {
  breite: W, hoehe: H, massstab: PX, mitte: [r.minX + (tb.x + W / 2) / PX, r.maxY - (tb.y + H / 2) / PX], bodenschatten: false, rand: 0,
  einfaerbung: 'papier',
});
const ohneAuge: Befehl = { ...kopfBefehl, material: { ...kopfBefehl.material, auge: undefined } };
const stueck = {
  hinten: fenster(standard, befehle.slice(0, iKopf)),
  vorn: fenster(standard, befehle.slice(iKopf + 1)),
  ober: fenster(rOber, [kopfBefehl]),
  oberZu: fenster(rOberZu, [ohneAuge]),
  kiefer: fenster(rKiefer, [kopfBefehl]),
  kehle: fenster(rKehle, [kopfBefehl]),
};
const dauerTeile = performance.now() - t0;

// ------------------------------------------------------------------ Geometrie: Bild des Kopfes (u, v) → Teilbild

/** Bildkoordinate des gemalten Kopfes → Pixel im Teilbild des Kopfes, über das Gitter des Kopfnetzes (30 × 24). */
function lokal(u: number, v: number): P {
  const n = kopfBefehl.netz, nu = 30, nv = 24;
  const fi = Math.min(nu - 1e-6, Math.max(0, u * nu)), fj = Math.min(nv - 1e-6, Math.max(0, v * nv));
  const i = Math.floor(fi), j = Math.floor(fj), a = fi - i, b = fj - j;
  const p = (ii: number, jj: number): P => { const k = jj * (nu + 1) + ii; return [n.pos[2 * k]!, n.pos[2 * k + 1]!]; };
  const q = [p(i, j), p(i + 1, j), p(i, j + 1), p(i + 1, j + 1)];
  const wx = (q[0]![0] * (1 - a) + q[1]![0] * a) * (1 - b) + (q[2]![0] * (1 - a) + q[3]![0] * a) * b;
  const wy = (q[0]![1] * (1 - a) + q[1]![1] * a) * (1 - b) + (q[2]![1] * (1 - a) + q[3]![1] * a) * b;
  return [(wx - r.minX) * PX - tb.x, (r.maxY - wy) * PX - tb.y];
}
const drehpunkt = lokal(kiefer.drehpunkt[0]!, kiefer.drehpunkt[1]!);
const maul: P[] = kiefer.maullinie.map(([u, v]) => lokal(u!, v!));
const dreh = (p: P, w: number): P => {
  const c = Math.cos(w), s = Math.sin(w), dx = p[0] - drehpunkt[0], dy = p[1] - drehpunkt[1];
  return [drehpunkt[0] + dx * c - dy * s, drehpunkt[1] + dx * s + dy * c];
};
/** Affine Abbildung Bildpixel des Kopfes (728 × 597) → Teilbild, angepasst an drei Punkte um das Maul. */
const BB = kiefer.breite, BH = kiefer.hoehe;
const A = ((): Mat => {
  const p0 = lokal(0.3, 0.3), p1 = lokal(0.9, 0.3), p2 = lokal(0.3, 0.7);
  const ax: P = [(p1[0] - p0[0]) / (0.6 * BB), (p1[1] - p0[1]) / (0.6 * BB)];
  const ay: P = [(p2[0] - p0[0]) / (0.4 * BH), (p2[1] - p0[1]) / (0.4 * BH)];
  return [ax[0], ax[1], ay[0], ay[1], p0[0] - ax[0] * 0.3 * BB - ay[0] * 0.3 * BH, p0[1] - ax[1] * 0.3 * BB - ay[1] * 0.3 * BH];
})();
const skala = Math.hypot(A[0], A[1]);
const RAND = Math.ceil(Math.max(W, H) * 0.45);

// ------------------------------------------------------------------ Maulinneres

async function laden(datei: string): Promise<HTMLImageElement> {
  const b = new Image();
  b.src = url(datei);
  await b.decode();
  return b;
}
/** Graustufe → Schleimhaut-Lasur: Tinte dunkelbraun, Papier blassrosa (Platzhalter für eine Lasur im Shader). */
function lasieren(b: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = b.width;
  c.height = b.height;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(b, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height);
  const tinte = [52, 22, 18], rosa = [214, 128, 116], hell = [246, 214, 196];
  for (let i = 0; i < d.data.length; i += 4) {
    const t = d.data[i]! / 255;
    for (let k = 0; k < 3; k++) {
      const m = t < 0.75 ? tinte[k]! + (rosa[k]! - tinte[k]!) * (t / 0.75) : rosa[k]! + (hell[k]! - rosa[k]!) * ((t - 0.75) / 0.25);
      d.data[i + k] = m;
    }
  }
  ctx.putImageData(d, 0, 0);
  return c;
}
const [maulOben, maulUnten] = (await Promise.all([laden('maul-oben'), laden('maul-unten')])).map(lasieren) as [HTMLCanvasElement, HTMLCanvasElement];

const keil = (w: number): P[] => [...maul, ...maul.map((p) => dreh(p, w)).reverse()];
function pfad(ctx: CanvasRenderingContext2D, punkte: readonly P[]): void {
  ctx.beginPath();
  punkte.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  ctx.closePath();
}
/** Um den Drehpunkt drehen (Kontext im Raster des Teilbilds). */
function umGelenk(ctx: CanvasRenderingContext2D, w: number): void {
  ctx.translate(drehpunkt[0], drehpunkt[1]);
  ctx.rotate(w);
  ctx.translate(-drehpunkt[0], -drehpunkt[1]);
}

/** Maulinneres von Hand: Rachen als Verlauf, Zunge und Zähne als Formen, Tuschekontur. */
function innenVektor(ctx: CanvasRenderingContext2D, w: number): void {
  const spitze = maul[maul.length - 1]!;
  const rachen = ctx.createLinearGradient(drehpunkt[0], drehpunkt[1], spitze[0], spitze[1]);
  rachen.addColorStop(0, '#2a0d0a');
  rachen.addColorStop(0.45, '#6e2620');
  rachen.addColorStop(1, '#b4584c');
  ctx.fillStyle = rachen;
  // Rachen nur im hinteren Teil des Keils: vorn geht der Blick zwischen den Zahnreihen am Maul vorbei (Luft)
  const k = Math.floor(maul.length * 0.7);
  const hinten = maul.slice(0, k + 1);
  pfad(ctx, [...hinten, ...hinten.map((p) => dreh(p, w)).reverse()]);
  ctx.fill();
  const normale = (i: number): P => {
    const a = maul[Math.max(0, i - 1)]!, b = maul[Math.min(maul.length - 1, i + 1)]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];        // zeigt nach unten (ins Maul unter der Oberlippe)
  };
  const zahn = (i: number, richtung: number, laenge: number): void => {
    const p = maul[i]!, n = normale(i), t: P = [n[1], -n[0]];
    ctx.beginPath();
    ctx.moveTo(p[0] - t[0] * laenge * 0.35, p[1] - t[1] * laenge * 0.35);
    ctx.lineTo(p[0] + n[0] * laenge * richtung, p[1] + n[1] * laenge * richtung);
    ctx.lineTo(p[0] + t[0] * laenge * 0.35, p[1] + t[1] * laenge * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  ctx.lineWidth = Math.max(0.8, 1.2 * skala);
  ctx.strokeStyle = '#3a1a10';
  ctx.fillStyle = '#f2e8d4';
  const L = 34 * skala;
  for (let i = 4; i < maul.length - 1; i += 2) zahn(i, 1, L * (0.6 + 0.4 * (i / maul.length)));
  // Zunge und untere Zähne hängen am Kiefer
  ctx.save();
  umGelenk(ctx, w);
  const von = Math.floor(maul.length * 0.1), bis = Math.floor(maul.length * 0.68);
  ctx.beginPath();
  for (let i = von; i <= bis; i++) {
    const s = (i - von) / (bis - von), n = normale(i), d = 46 * skala * Math.sin(Math.PI * Math.min(1, s * 1.3)) + 6 * skala;
    const p = maul[i]!;
    if (i === von) ctx.moveTo(p[0] - n[0] * d, p[1] - n[1] * d);
    else ctx.lineTo(p[0] - n[0] * d, p[1] - n[1] * d);
  }
  for (let i = bis; i >= von; i--) ctx.lineTo(maul[i]![0] + normale(i)[0] * 6 * skala, maul[i]![1] + normale(i)[1] * 6 * skala);
  ctx.closePath();
  ctx.fillStyle = '#c4675c';
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f2e8d4';
  for (let i = 5; i < maul.length - 1; i += 2) zahn(i, -1, L * 0.75);
  ctx.restore();
}

// ------------------------------------------------------------------ Kopf zusammensetzen

const leinwand = (): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas');
  c.width = W + 2 * RAND;
  c.height = H + 2 * RAND;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.translate(RAND, RAND);
  return [c, ctx];
};
const [kopfBild, kopfCtx] = leinwand();
const [innenBild, innenCtx] = leinwand();
const [maskeBild, maskeCtx] = leinwand();

/** Kopf mit um `winkel` (Grad) geöffnetem Kiefer; Ursprung des Bildes bei (−RAND, −RAND) des Teilbilds. */
function komposit(winkel: number, zu: boolean, innen: Innen): HTMLCanvasElement {
  const w = grad(winkel);
  const ctx = kopfCtx;
  ctx.clearRect(-RAND, -RAND, kopfBild.width, kopfBild.height);
  ctx.drawImage(stueck.hinten, 0, 0);
  if (innen !== 'aus' && winkel > 0.05) {
    const ic = innenCtx;
    ic.save();
    ic.clearRect(-RAND, -RAND, innenBild.width, innenBild.height);
    if (innen === 'gemalt') {
      ic.save();
      ic.transform(...A);
      ic.drawImage(maulOben, 0, 0);
      ic.restore();
      ic.save();
      umGelenk(ic, w);
      ic.transform(...A);
      ic.drawImage(maulUnten, 0, 0);
      ic.restore();
    } else {
      innenVektor(ic, w);
    }
    // nur im Keil zwischen Ober- und Unterlippe, um ein paar Pixel erweitert (reicht unter die Lippen); die Maske
    // entsteht in einem eigenen Bild, denn jeder Zeichenbefehl mit 'destination-in' löscht alles außerhalb seiner Form
    const mc = maskeCtx;
    mc.clearRect(-RAND, -RAND, maskeBild.width, maskeBild.height);
    mc.fillStyle = '#000';
    mc.strokeStyle = '#000';
    mc.lineJoin = 'round';
    mc.lineWidth = 2 * 4 * skala;
    pfad(mc, keil(w));
    mc.fill();
    mc.stroke();
    ic.globalCompositeOperation = 'destination-in';
    ic.drawImage(maskeBild, -RAND, -RAND);
    ic.restore();
    ctx.drawImage(innenBild, -RAND, -RAND);
  }
  ctx.drawImage(stueck.kehle, 0, 0);
  ctx.save();
  umGelenk(ctx, w);
  ctx.drawImage(stueck.kiefer, 0, 0);
  ctx.restore();
  ctx.drawImage(zu ? stueck.oberZu : stueck.ober, 0, 0);
  ctx.drawImage(stueck.vorn, 0, 0);
  if (param.has('debug')) {
    ctx.strokeStyle = '#00f';
    ctx.lineWidth = 2;
    pfad(ctx, keil(w));
    ctx.stroke();
    ctx.fillStyle = '#f0f';
    ctx.fillRect(drehpunkt[0] - 4, drehpunkt[1] - 4, 8, 8);
    ctx.save();
    ctx.transform(...A);
    ctx.globalAlpha = 0.5;
    ctx.drawImage(maulOben, 0, 0);
    ctx.restore();
  }
  return kopfBild;
}

/** Abweichung des geschlossenen, geteilten Kopfes vom Kopfteil der Figur (8-Bit-Stufen, vormultipliziert). */
function abweichung(zu: boolean): { max: number; mittel: number; ueber8: number; pixel: number } {
  const c = komposit(0, zu, 'aus');
  const a = c.getContext('2d')!.getImageData(RAND, RAND, W, H).data;
  const vergleich = document.createElement('canvas');
  vergleich.width = W;
  vergleich.height = H;
  const vc = vergleich.getContext('2d', { willReadFrequently: true })!;
  vc.drawImage(zu ? figur.kopfZu : tb.bild, 0, 0);
  const b = vc.getImageData(0, 0, W, H).data;
  let max = 0, summe = 0, ueber8 = 0, pixel = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i + 3] === 0 && b[i + 3] === 0) continue;
    pixel++;
    let m = 0;
    for (let k = 0; k < 4; k++) {
      const x = k === 3 ? a[i + 3]! : (a[i + k]! * a[i + 3]!) / 255, y = k === 3 ? b[i + 3]! : (b[i + k]! * b[i + 3]!) / 255;
      m = Math.max(m, Math.abs(x - y));
    }
    max = Math.max(max, m);
    summe += m;
    if (m > 8) ueber8++;
  }
  return { max: Math.round(max), mittel: Math.round((summe / Math.max(1, pixel)) * 100) / 100, ueber8, pixel };
}
const ruhe = abweichung(false), ruheZu = abweichung(true);
document.body.dataset.abweichung = JSON.stringify({ offen: ruhe, zu: ruheZu });

// ------------------------------------------------------------------ Abläufe

interface Bild { stellung: Stellung; winkel: number; feuer: number }
const MORPHS = { atmen: true, stauchen: false, blinzeln: true };

function ablauf(a: Ablauf, t: number, frei: number): Bild {
  if (a === 'fressen') {
    // Kopf senken wie die Bewegung des Pakets, dazu Maul auf und zu im Takt des Kauens
    const p = stellung(g, 'fressen', t, MORPHS), u = t % 7;
    const e = glatt(u / 1.3) * (1 - glatt((u - 5) / 1.3));
    const vorn = glatt((u - 0.6) / 0.7) * (1 - glatt((u - 1.6) / 0.4));   // vor dem ersten Bissen weit auf
    const kauen = e > 0.95 ? 0.5 - 0.5 * Math.cos(TAU * u * 2.4) : 0;
    return { stellung: p, winkel: Math.max(18 * vorn, 13 * kauen), feuer: 0 };
  }
  if (a === 'feuer') {
    const p = stellung(g, 'ruhe', t, MORPHS), u = t % 6;
    const einatmen = glatt(u / 1.4) * (1 - glatt((u - 1.5) / 0.3));
    const spucken = glatt((u - 1.5) / 0.25) * (1 - glatt((u - 4.2) / 0.5));
    p.kopf += grad(-14) * einatmen + grad(5) * spucken;
    p.vorn = p.vorn.map((x, i) => x + (grad(-3) * einatmen + grad(2) * spucken) * (i >= p.vorn.length - 4 ? 1 : 0));
    p.atem += 0.05 * einatmen;
    p.augenZu = 0;
    return { stellung: p, winkel: 6 * einatmen + MAX_WINKEL * spucken, feuer: spucken };
  }
  if (a === 'gaehnen') {
    const p = stellung(g, 'ruhe', t, MORPHS), u = t % 7;
    const auf = glatt((u - 0.5) / 1.6) * (1 - glatt((u - 3.4) / 1.1));
    p.kopf += grad(-12) * auf;
    p.vorn = p.vorn.map((x, i) => x + grad(-2.5) * auf * (i >= p.vorn.length - 4 ? 1 : 0));
    p.augenZu = u > 1.5 && u < 3.7 ? 1 : p.augenZu;
    return { stellung: p, winkel: MAX_WINKEL * auf, feuer: 0 };
  }
  const p = stellung(g, 'ruhe', t, MORPHS);
  if (param.get('augen') === 'zu') p.augenZu = 1;
  return { stellung: p, winkel: frei, feuer: 0 };
}

// ------------------------------------------------------------------ Zeichnen

const canvas = document.getElementById('buehne') as HTMLCanvasElement;
const BREITE = zahl('breite', 1100), HOEHE = zahl('hoehe', 620);
const dpr = devicePixelRatio;

/** Kopf-Raster → Welt in einer Lösung. */
const kopfWelt = (l: Loesung): Mat => mal(l.zeichnen[kopfIdx]!, figur.rasterZuWelt);
const kopfMitte = (l: Loesung): P => auf(kopfWelt(l), [tb.x + W / 2, tb.y + H * 0.55]) as P;

function flamme(ctx: CanvasRenderingContext2D, M: Mat, w: number, staerke: number, t: number): void {
  if (staerke <= 0.01) return;
  // Ursprung im Maul, etwas hinter den Lippenspitzen, zwischen Ober- und Unterkiefer
  const spitze = maul[Math.floor(maul.length * 0.82)]!;
  const unten = dreh(spitze, w);
  const lokalZuBild = (q: P): P => auf(M, [tb.x + q[0], tb.y + q[1]]) as P;
  const mund = lokalZuBild([spitze[0] * 0.5 + unten[0] * 0.5, spitze[1] * 0.5 + unten[1] * 0.5]);
  const gelenk = lokalZuBild(drehpunkt);
  const richtung = Math.atan2(mund[1] - gelenk[1], mund[0] - gelenk[0]) - (w / 2) * Math.sign(M[0]) * 0.3;
  const kopfLaenge = Math.hypot(mund[0] - gelenk[0], mund[1] - gelenk[1]);
  const laenge = kopfLaenge * 2.6 * staerke;
  // Platzhalter: Flammenzunge aus weichen Kreisen, außen glutrot, innen hell. Kein 'lighter': Auf hellem Papier
  // verschwände additives Licht; die Flamme wird wie eine Lasur aufgetragen.
  ctx.save();
  for (const [schicht, breite, farben] of [[0, 1, ['255, 120, 30', '200, 50, 10']], [1, 0.6, ['255, 236, 150', '255, 160, 40']]] as const) {
    for (let k = 0; k < 22; k++) {
      const s = ((k / 22 + t * 1.6 + schicht * 0.37) % 1) ** 1.4;
      const wobble = Math.sin(t * 19 + k * 1.7 + schicht) * 0.16 * s;
      const d = s * laenge * (schicht ? 0.8 : 1);
      const x = mund[0] + Math.cos(richtung + wobble) * d, y = mund[1] + Math.sin(richtung + wobble) * d - s * s * kopfLaenge * 0.2;
      const rad = kopfLaenge * (0.07 + 0.34 * s) * breite * (0.6 + 0.4 * staerke);
      const a = Math.min(1, (1 - s) * 1.1) * 0.7 * staerke;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, `rgba(${farben[0]}, ${a})`);
      gr.addColorStop(0.6, `rgba(${farben[1]}, ${a * 0.6})`);
      gr.addColorStop(1, `rgba(${farben[1]}, 0)`);
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Drache mit Kiefer zeichnen; `mitte` (Welt) landet bei (cx, cy) des Kontexts, `m` Pixel je Welt-Einheit. */
function drache(ctx: CanvasRenderingContext2D, b: Bild, innen: Innen, m: number, cx: number, cy: number, mitte: P | null, t: number): void {
  const l = loese(g, b.stellung);
  const welt = mitte ?? kopfMitte(l);
  const abbildung: Mat = [m, 0, 0, -m, cx - welt[0] * m, cy + welt[1] * m];
  zeichneFigur(ctx, figur, l, {
    abbildung, schatten: skaliert(SCHATTEN_LEICHT, m / PX * 1.5),
    teilbild: (i, augenZu) => (i === kopfIdx ? { bild: komposit(b.winkel, augenZu, innen), versatz: RAND } : undefined),
  });
  flamme(ctx, mal(abbildung, kopfWelt(l)), grad(b.winkel), b.feuer, t);
}
/** Nur das Original (Kopfteil der Figur ohne Gelenk). */
function original(ctx: CanvasRenderingContext2D, m: number, cx: number, cy: number): void {
  const l = loese(g, ruheStellung(g));
  const welt = kopfMitte(l);
  zeichneFigur(ctx, figur, l, { abbildung: [m, 0, 0, -m, cx - welt[0] * m, cy + welt[1] * m], schatten: skaliert(SCHATTEN_LEICHT, m / PX * 1.5) });
}

const PAPIER = '#efe6d2';
function grund(ctx: CanvasRenderingContext2D, x: number, y: number, b: number, h: number): void {
  ctx.fillStyle = PAPIER;
  ctx.fillRect(x, y, b, h);
}

function bogen(art: string): void {
  const spalten = art === 'vergleich' ? 6 : 2;
  const PB = 420, PH = 380, KOPF = 220;
  canvas.width = PB * spalten * dpr;
  canvas.height = (PH + 40) * dpr;
  canvas.style.width = `${PB * spalten}px`;
  canvas.style.height = `${PH + 40}px`;
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#1d1b19';
  ctx.fillRect(0, 0, PB * spalten, PH + 40);
  const m = (KOPF / aussehen.kopfLaenge);
  const ruheBild = (winkel: number, zu = false): Bild => {
    const p = ruheStellung(g);
    p.augenZu = zu ? 1 : 0;
    return { stellung: p, winkel, feuer: 0 };
  };
  const panel = (i: number, titel: string, malen: (cx: number, cy: number) => void): void => {
    const x = i * PB;
    grund(ctx, x + 4, 4, PB - 8, PH - 8);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 4, 4, PB - 8, PH - 8);
    ctx.clip();
    malen(x + PB / 2 - 20, PH * 0.42);
    ctx.restore();
    ctx.fillStyle = '#e9e3d8';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(titel, x + 10, PH + 22);
  };
  if (art === 'diff') {
    // Abweichung in Ruhe sichtbar machen: Original | geteilt | Unterschied × 8
    const a = komposit(0, false, 'aus').getContext('2d')!.getImageData(RAND, RAND, W, H);
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const cc = c.getContext('2d', { willReadFrequently: true })!;
    cc.drawImage(tb.bild, 0, 0);
    const b = cc.getImageData(0, 0, W, H);
    const d = cc.createImageData(W, H);
    for (let i = 0; i < a.data.length; i += 4) {
      let m = 0;
      for (let k = 0; k < 4; k++) m = Math.max(m, Math.abs(a.data[i + k]! * (k === 3 ? 1 : a.data[i + 3]! / 255) - b.data[i + k]! * (k === 3 ? 1 : b.data[i + 3]! / 255)));
      d.data[i] = Math.min(255, m * 8);
      d.data[i + 1] = d.data[i + 2] = 0;
      d.data[i + 3] = 255;
    }
    cc.putImageData(d, 0, 0);
    ctx.drawImage(tb.bild, 0, 0, PB, PB * H / W);
    ctx.drawImage(c, PB, 0, PB, PB * H / W);
    return;
  }
  if (art === 'wege') {
    panel(0, '25°, Maulinneres gemalt (Bildserver)', (cx, cy) => drache(ctx, ruheBild(25), 'gemalt', m, cx, cy, null, 0));
    panel(1, '25°, Maulinneres von Hand (Vektor)', (cx, cy) => drache(ctx, ruheBild(25), 'vektor', m, cx, cy, null, 0));
  } else {
    panel(0, 'Original (Kopfteil der Figur)', (cx, cy) => original(ctx, m, cx, cy));
    panel(1, `geteilt, Ruhe (max. ${ruhe.max}/255)`, (cx, cy) => drache(ctx, ruheBild(0), 'gemalt', m, cx, cy, null, 0));
    panel(2, 'Kiefer 10°', (cx, cy) => drache(ctx, ruheBild(10), 'gemalt', m, cx, cy, null, 0));
    panel(3, 'Kiefer 25°', (cx, cy) => drache(ctx, ruheBild(25), 'gemalt', m, cx, cy, null, 0));
    panel(4, 'Gähnen: 20°, Auge zu', (cx, cy) => drache(ctx, ruheBild(20, true), 'gemalt', m, cx, cy, null, 0));
    // Maßstab des Brutraums für den Glutdrachen (packages/app/src/raeume/drachenmassstab.ts: ≈ 1,75 px je Einheit)
    panel(5, 'Raumgröße 1,75 px/E: zu | 25° | Feuer', (cx, cy) => {
      const mr = 1.75;
      const feld = (x: number, y: number, b: number, h: number, bild: Bild, t: number, dx: number): void => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, b, h);
        ctx.clip();
        drache(ctx, bild, 'gemalt', mr, x + b / 2 + dx, y + h * 0.5, null, t);
        ctx.restore();
        ctx.strokeStyle = '#b9ae9c';
        ctx.strokeRect(x + 0.5, y + 0.5, b - 1, h - 1);
      };
      const x0 = cx - PB / 2 + 4, y0 = 4, b = PB - 8, h = (PH - 8) / 2;
      feld(x0, y0, b / 2, h, ruheBild(0), 0, 0);
      feld(x0 + b / 2, y0, b / 2, h, ruheBild(25), 0, 0);
      feld(x0, y0 + h, b, h, ablauf('feuer', 2.6, 0), 2.6, -95);
      void cy;
    });
  }
}

// ------------------------------------------------------------------ Bühne mit Reglern

const zustand = {
  ablauf: (param.get('ablauf') ?? 'frei') as Ablauf,
  winkel: zahl('winkel', 0),
  innen: (param.get('innen') ?? 'gemalt') as Innen,
  ansicht: param.get('ansicht') ?? 'kopf',
};
const status = document.getElementById('status')!;
function schalter(): void {
  const wahl = (id: string, optionen: [string, string][], wert: string, setzen: (v: string) => void): void => {
    const s = document.getElementById(id) as HTMLSelectElement;
    s.innerHTML = optionen.map(([v, n]) => `<option value="${v}"${v === wert ? ' selected' : ''}>${n}</option>`).join('');
    s.onchange = () => setzen(s.value);
  };
  wahl('ablauf', [['frei', 'Regler'], ['fressen', 'Fressen'], ['feuer', 'Feuerspucken'], ['gaehnen', 'Gähnen']], zustand.ablauf, (v) => { zustand.ablauf = v as Ablauf; });
  wahl('innen', [['gemalt', 'gemalt (Bildserver)'], ['vektor', 'von Hand (Vektor)'], ['aus', 'aus']], zustand.innen, (v) => { zustand.innen = v as Innen; });
  wahl('ansicht', [['kopf', 'Kopf nah'], ['ganz', 'ganzer Drache']], zustand.ansicht, (v) => { zustand.ansicht = v; });
  const regler = document.getElementById('winkel') as HTMLInputElement;
  regler.value = String(zustand.winkel);
  regler.oninput = () => { zustand.winkel = Number(regler.value); zustand.ablauf = 'frei'; (document.getElementById('ablauf') as HTMLSelectElement).value = 'frei'; };
}

function buehne(): void {
  canvas.width = BREITE * dpr;
  canvas.height = HOEHE * dpr;
  canvas.style.width = `${BREITE}px`;
  canvas.style.height = `${HOEHE}px`;
  const ctx = canvas.getContext('2d')!;
  const start = performance.now();
  const fest = param.has('t') ? zahl('t', 0) : null;
  const l0 = loese(g, ruheStellung(g));
  const rumpf = auf(l0.lage[g.leib[g.wurzel]!]!, g.teile[g.leib[g.wurzel]!]!.gelenk) as P;
  const kopf0 = kopfMitte(l0);
  const bild = (): void => {
    const t = fest ?? (performance.now() - start) / 1000;
    const b = ablauf(zustand.ablauf, t, zustand.winkel);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    grund(ctx, 0, 0, BREITE, HOEHE);
    const nah = zustand.ansicht === 'kopf';
    // Nahansicht folgt dem Kopf nicht, damit man das Senken sieht: fester Weltpunkt um den Kopf in Ruhe; beim
    // Fressen reicht der Ausschnitt bis zum Boden
    const fressen = zustand.ablauf === 'fressen';
    const m = nah ? (fressen ? 2.2 : 3.2) * HOEHE / 620 : 1.6 * HOEHE / 620;
    const mitte: P = nah ? (fressen ? [kopf0[0] - 10, kopf0[1] * 0.5] : [kopf0[0] - 20, kopf0[1] - 35]) : rumpf;
    drache(ctx, b, zustand.innen, m, BREITE * (nah ? 0.5 : 0.45), HOEHE * (nah ? 0.45 : 0.55), mitte, t);
    status.textContent = `Kiefer ${b.winkel.toFixed(1)}° · Teile ${PX} px/E, Kopfstücke gezeichnet in ${Math.round(dauerTeile)} ms · `
      + `Abweichung des geteilten Kopfes in Ruhe: max ${ruhe.max}/255, Mittel ${ruhe.mittel}, ${ruhe.ueber8} von ${ruhe.pixel} Pixeln über 8 `
      + `(Auge zu: max ${ruheZu.max}, ${ruheZu.ueber8} über 8)`;
    if (fest === null) requestAnimationFrame(bild);
  };
  bild();
}

if (param.has('bogen')) {
  document.body.classList.add('nackt');
  bogen(param.get('bogen')!);
} else {
  if (param.has('nur')) document.body.classList.add('nackt');
  schalter();
  buehne();
}
document.body.dataset.fertig = '1';
