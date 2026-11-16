/**
 * Zeichnet den Kampf (Canvas 2D, logische Größe 960 × 540) als Papiertheater: hinten die Zuschauer auf der Tribüne, die
 * Bande mit dem Richterpult, davor der Sandring, je Ringregel etwas anders (Kreidekreis beim Drängen, Feuerschalen beim
 * Flammengang, Pfosten mit Bändern bei der Bänderjagd). Der eigene Drache steht links, der Gegner rechts (gespiegelt).
 * Der Richter hebt nach jedem Gang die Fahne in der Farbe dessen, der den Punkt bekommt; abgerissene Bänder fallen an
 * der Figur (Darstellung) und bleiben danach vor dem Drachen im Sand liegen. Die Figuren zeichnet `figur.ts`.
 */
import type { Ringregel } from '@drachen/kern';
import type { Band } from './texte.ts';
import { type Abriss, BAND_FAELLT, type Bewegungswunsch, type Kampffigur } from './figur.ts';

export const KAMPF_BREITE = 960;
export const KAMPF_HOEHE = 540;

const TUSCHE = 'rgba(62, 40, 18, 0.9)';
const SCHATTEN = { farbe: 'rgba(50, 32, 10, 0.28)', weich: 5, dx: 1.5, dy: 2.5 } as const;

/** Bänderfarben: der eigene Drache blau, der Gegner violett (wie die Bänder der Darstellung und `--band-eigen`, `--band-gegner`). */
export const BAND_FARBE = { eigen: '#24489a', gegner: '#6b2d8f' } as const;

export type KampfSeite = keyof typeof BAND_FARBE;

const RING = { x: 480, y: 408, rx: 452, ry: 116 } as const;
/** Bodenlinie der Drachen und ihr Abstand, solange keine Figuren da sind (sonst aus `kampfPaar`). */
const BODEN_Y = 452;
export const OHNE_FIGUR_ABSTAND = 460;
/**
 * Kamera in der Ansage: Sie rückt an den Gegner heran, bis er etwa `hoehe` Pixel hoch ist (zwischen `min` und `max`
 * mal näher), und stellt ihn bei `ziel` ins Bild – die feinen Zeichen sind klein, beim Funkendrachen am kleinsten.
 */
const KAMERA = { hoehe: 230, min: 1.25, max: 2.1, ziel: [600, 300] as const } as const;
const BANDE_Y = 262;
const PULT = { x: 480, y: BANDE_Y - 4, b: 120, h: 44 } as const;
/** Richterfigur hinter dem Pult: so hoch, das Pult verdeckt Hüfte und Beine. */
const RICHTER = { hoehe: 190 } as const;

export interface RichterBild {
  readonly bild: CanvasImageSource;
  readonly breite: number;
  readonly hoehe: number;
}

export interface KampfSeiteBild {
  readonly figur: Kampffigur | null;
  readonly wunsch: Bewegungswunsch;
  /** Sekunden seit Beginn des Wunschs. */
  readonly t: number;
  readonly baender: readonly Band[];
  /** So viele Bänder hat die Seite verloren (sie liegen im Sand, sobald sie gefallen sind). */
  readonly verloren: number;
  /** Ein Band, das gerade abreißt (die Figur zeigt, wie es fällt). */
  readonly abriss: Abriss | null;
}

export interface KampfBild {
  readonly ringregel: Ringregel;
  readonly zeit: number;
  readonly bewegung: boolean;
  readonly eigen: KampfSeiteBild;
  readonly gegner: KampfSeiteBild;
  readonly richter: RichterBild | null;
  /** Wem der Richter gerade den Punkt zeigt (`keiner`: beide halten stand), mit Sekunden seit dem Zeigen. */
  readonly punkt: { readonly fuer: KampfSeite | 'keiner'; readonly t: number } | null;
  /** Ruhiges Auge: Die Ansage des Gegners ist sicher. */
  readonly sicher: boolean;
  /** Abstand der Bodenpunkte beider Drachen (logische Pixel, aus `kampfPaar`); das Paar steht mittig im Ring. */
  readonly abstand: number;
  /** Kamera: 0 = ganzer Ring, 1 = nah am Gegner (während der Ansage). */
  readonly kamera: number;
}

/** Waagrechte Lage der Bodenpunkte beider Drachen. */
export function standX(abstand: number): Readonly<Record<KampfSeite, number>> {
  return { eigen: KAMPF_BREITE / 2 - abstand / 2, gegner: KAMPF_BREITE / 2 + abstand / 2 };
}

const glatt = (u: number): number => {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
};

function papier(ctx: CanvasRenderingContext2D, pfad: Path2D, farbe: string | CanvasGradient, linie = 1.4): void {
  ctx.save();
  ctx.shadowColor = SCHATTEN.farbe;
  ctx.shadowBlur = SCHATTEN.weich;
  ctx.shadowOffsetX = SCHATTEN.dx;
  ctx.shadowOffsetY = SCHATTEN.dy;
  ctx.fillStyle = farbe;
  ctx.fill(pfad);
  ctx.restore();
  ctx.strokeStyle = TUSCHE;
  ctx.lineWidth = linie;
  ctx.lineJoin = 'round';
  ctx.stroke(pfad);
}

/** Zufall ohne Zustand für die Kulisse (gleiche Zahl → gleiches Bild). */
const streu = (i: number): number => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Zeltwand, Tribüne mit Zuschauern, Wimpelkette. */
function hintergrund(ctx: CanvasRenderingContext2D, b: KampfBild): void {
  const wand = ctx.createLinearGradient(0, 0, 0, BANDE_Y);
  wand.addColorStop(0, '#e9dcc0');
  wand.addColorStop(1, '#d8c39a');
  ctx.fillStyle = wand;
  ctx.fillRect(0, 0, KAMPF_BREITE, BANDE_Y + 4);
  // Zeltbahnen
  ctx.strokeStyle = 'rgba(120, 90, 50, 0.18)';
  ctx.lineWidth = 2;
  for (let x = 40; x < KAMPF_BREITE; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, BANDE_Y);
    ctx.stroke();
  }
  // Tribüne: drei Reihen Zuschauer als Papierköpfe
  const farben = ['#7a5a3a', '#a07a4a', '#5a6a7a', '#8a4a3a', '#6a7a4a', '#9a8a6a'];
  for (let reihe = 0; reihe < 3; reihe++) {
    const y = 120 + reihe * 42;
    const brett = new Path2D();
    brett.rect(0, y + 14, KAMPF_BREITE, 12);
    papier(ctx, brett, '#b08a5a', 0.8);
    for (let i = 0; i < 26; i++) {
      const n = reihe * 31 + i;
      if (streu(n) < 0.22) continue;
      const x = 14 + i * 37 + (reihe % 2) * 18 + (streu(n + 7) - 0.5) * 10;
      if (Math.abs(x - PULT.x) < 90 && reihe > 0) continue;
      const wipp = b.bewegung ? Math.sin(b.zeit * 2 + n) * 1.2 : 0;
      const k = new Path2D();
      k.ellipse(x, y + 18 + wipp, 13, 15, 0, Math.PI, 0);
      k.closePath();
      ctx.fillStyle = farben[n % farben.length]!;
      ctx.fill(k);
      const kopf = new Path2D();
      kopf.arc(x, y - 2 + wipp, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = '#e8c9a0';
      ctx.fill(kopf);
      ctx.strokeStyle = 'rgba(62, 40, 18, 0.5)';
      ctx.lineWidth = 0.8;
      ctx.stroke(kopf);
    }
  }
  wimpelkette(ctx);
}

function wimpelkette(ctx: CanvasRenderingContext2D): void {
  const farben = ['#a8401c', '#e0a030', '#2c4a7a', '#4a5a24'];
  const y = (x: number) => 14 + 22 * Math.sin((Math.PI * x) / KAMPF_BREITE);
  ctx.strokeStyle = TUSCHE;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let x = 0; x <= KAMPF_BREITE; x += 16) ctx.lineTo(x, y(x));
  ctx.stroke();
  for (let i = 0; i < 18; i++) {
    const x = 20 + i * 53;
    const p = new Path2D();
    p.moveTo(x - 13, y(x - 13));
    p.lineTo(x + 13, y(x + 13));
    p.lineTo(x, y(x) + 26);
    p.closePath();
    papier(ctx, p, farben[i % farben.length]!, 1);
  }
}

/** Die Bande: Bretter quer über die Bühne. */
function bande(ctx: CanvasRenderingContext2D): void {
  const p = new Path2D();
  p.rect(-4, BANDE_Y - 30, KAMPF_BREITE + 8, 34);
  papier(ctx, p, '#9a6a3a', 1.2);
  ctx.strokeStyle = 'rgba(62, 40, 18, 0.45)';
  ctx.lineWidth = 1;
  for (let x = 30; x < KAMPF_BREITE; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, BANDE_Y - 30);
    ctx.lineTo(x, BANDE_Y + 4);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, BANDE_Y - 13);
  ctx.lineTo(KAMPF_BREITE, BANDE_Y - 13);
  ctx.stroke();
}

/** Der Richter hinter seinem Pult; nach einem Gang hebt er die Fahne in der Farbe dessen, der den Punkt bekommt. */
function richterpult(ctx: CanvasRenderingContext2D, b: KampfBild): void {
  const r = b.richter;
  if (r) {
    const s = RICHTER.hoehe / r.hoehe;
    const w = r.breite * s;
    ctx.drawImage(r.bild, PULT.x - w / 2, PULT.y - RICHTER.hoehe + 70, w, RICHTER.hoehe);
  }
  if (b.punkt) {
    const u = glatt(b.punkt.t / 0.25);
    const seite = b.punkt.fuer === 'eigen' ? -1 : b.punkt.fuer === 'gegner' ? 1 : 0;
    const fahnen: readonly (readonly [number, string])[] = seite === 0
      ? [[-1, '#e8e2d0'], [1, '#e8e2d0']]
      : [[seite, b.punkt.fuer === 'eigen' ? BAND_FARBE.eigen : BAND_FARBE.gegner]];
    for (const [s, farbe] of fahnen) {
      const fx = PULT.x + s * 46, fy = PULT.y - 40 - 70 * u;
      ctx.strokeStyle = '#5a3e22';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(PULT.x + s * 30, PULT.y - 20);
      ctx.lineTo(fx, fy);
      ctx.stroke();
      const wehen = b.bewegung ? Math.sin(b.zeit * 9) * 3 : 0;
      const p = new Path2D();
      p.moveTo(fx, fy);
      p.lineTo(fx + s * 34, fy + 6 + wehen);
      p.lineTo(fx + (seite === 0 ? s * 34 : s * 30), fy + 26 + wehen);
      p.lineTo(fx, fy + 24);
      p.closePath();
      papier(ctx, p, farbe, 1.2);
    }
  }
  const p = new Path2D();
  p.moveTo(PULT.x - PULT.b / 2, PULT.y - PULT.h);
  p.lineTo(PULT.x + PULT.b / 2, PULT.y - PULT.h);
  p.lineTo(PULT.x + PULT.b / 2 - 8, PULT.y + 6);
  p.lineTo(PULT.x - PULT.b / 2 + 8, PULT.y + 6);
  p.closePath();
  papier(ctx, p, '#7a4e2a', 1.4);
  ctx.fillStyle = '#e0a030';
  ctx.fillRect(PULT.x - PULT.b / 2 + 10, PULT.y - PULT.h + 8, PULT.b - 20, 5);
}

/** Der Sandring und was die Ringregel hinstellt. */
function ring(ctx: CanvasRenderingContext2D, b: KampfBild): void {
  const boden = ctx.createLinearGradient(0, BANDE_Y, 0, KAMPF_HOEHE);
  boden.addColorStop(0, '#c9ae7a');
  boden.addColorStop(1, '#b0915c');
  ctx.fillStyle = boden;
  ctx.fillRect(0, BANDE_Y + 2, KAMPF_BREITE, KAMPF_HOEHE - BANDE_Y);
  const sand = new Path2D();
  sand.ellipse(RING.x, RING.y, RING.rx, RING.ry, 0, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(RING.x, RING.y - 20, 40, RING.x, RING.y, RING.rx);
  g.addColorStop(0, '#ecd9a8');
  g.addColorStop(1, '#d9bf86');
  papier(ctx, sand, g, 1.2);
  // Harkenspuren im Sand
  ctx.strokeStyle = 'rgba(150, 120, 70, 0.25)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    const y = RING.y - RING.ry * 0.8 + i * RING.ry * 0.2;
    const halb = RING.rx * Math.sqrt(Math.max(0, 1 - ((y - RING.y) / RING.ry) ** 2)) * 0.9;
    ctx.beginPath();
    ctx.moveTo(RING.x - halb, y);
    ctx.lineTo(RING.x + halb, y);
    ctx.stroke();
  }
  switch (b.ringregel) {
    case 'draengen': {
      // Kreidekreis: Wer hinausgedrängt wird, verliert ein Band.
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 252, 240, 0.85)';
      ctx.lineWidth = 4;
      ctx.setLineDash([16, 9]);
      ctx.beginPath();
      ctx.ellipse(RING.x, RING.y + 6, RING.rx * 0.78, RING.ry * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'flammengang':
      for (const [x, y] of [[90, 340], [870, 340], [40, 470], [920, 470]] as const) feuerschale(ctx, x, y, b);
      break;
    case 'baenderjagd':
      for (const [x, y, i] of [[70, 330, 0], [890, 330, 1], [30, 480, 2], [930, 480, 3]] as const) pfosten(ctx, x, y, i, b);
      break;
    default:
      b.ringregel satisfies never;
  }
}

function feuerschale(ctx: CanvasRenderingContext2D, x: number, y: number, b: KampfBild): void {
  ctx.strokeStyle = '#4a3420';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 12, y);
  ctx.lineTo(x, y - 34);
  ctx.lineTo(x + 12, y);
  ctx.stroke();
  const flacker = b.bewegung ? Math.sin(b.zeit * 13 + x) * 4 : 0;
  const f = new Path2D();
  f.moveTo(x - 18, y - 40);
  f.quadraticCurveTo(x - 14, y - 70 - flacker, x, y - 84 - flacker);
  f.quadraticCurveTo(x + 14, y - 66 + flacker, x + 18, y - 40);
  f.closePath();
  const g = ctx.createLinearGradient(x, y - 84, x, y - 40);
  g.addColorStop(0, '#ffe08a');
  g.addColorStop(1, '#e0601c');
  ctx.fillStyle = g;
  ctx.fill(f);
  const schale = new Path2D();
  schale.moveTo(x - 24, y - 42);
  schale.lineTo(x + 24, y - 42);
  schale.quadraticCurveTo(x + 20, y - 26, x, y - 26);
  schale.quadraticCurveTo(x - 20, y - 26, x - 24, y - 42);
  papier(ctx, schale, '#6a5a4a', 1.2);
}

function pfosten(ctx: CanvasRenderingContext2D, x: number, y: number, i: number, b: KampfBild): void {
  const p = new Path2D();
  p.rect(x - 5, y - 96, 10, 96);
  papier(ctx, p, '#8a5a2a', 1.2);
  const farben = ['#a8401c', '#e0a030', '#2c4a7a', '#4a5a24'];
  for (let k = 0; k < 3; k++) {
    const wehen = b.bewegung ? Math.sin(b.zeit * 4 + k + i) * 6 : 0;
    const s = x < KAMPF_BREITE / 2 ? 1 : -1;
    const by = y - 90 + k * 10;
    const band = new Path2D();
    band.moveTo(x, by);
    band.quadraticCurveTo(x + s * 18, by + 4 + wehen, x + s * 34, by + 12 + wehen);
    band.lineTo(x + s * 30, by + 18 + wehen);
    band.quadraticCurveTo(x + s * 14, by + 10 + wehen, x, by + 6);
    band.closePath();
    papier(ctx, band, farben[(i + k) % farben.length]!, 0.8);
  }
}

/** Ein Band, das im Sand liegt. */
function bandImSand(ctx: CanvasRenderingContext2D, x: number, y: number, farbe: string, drehung: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(drehung);
  const p = new Path2D();
  p.moveTo(-16, 0);
  p.quadraticCurveTo(-4, -6, 6, -1);
  p.quadraticCurveTo(12, 3, 18, -2);
  p.lineTo(17, 3);
  p.quadraticCurveTo(10, 8, 4, 4);
  p.quadraticCurveTo(-6, 0, -15, 5);
  p.closePath();
  papier(ctx, p, farbe, 1);
  ctx.restore();
}

/** Wo die verlorenen Bänder einer Seite im Sand liegen (vor dem Drachen, eines neben dem anderen). */
function sandOrt(b: KampfBild, seite: KampfSeite, i: number): readonly [number, number, number] {
  const x = standX(b.abstand)[seite];
  const richtung = seite === 'eigen' ? 1 : -1;
  return [x + richtung * (40 + i * 34), BODEN_Y + 22 + (i % 2) * 8, (i - 1) * 0.4 * richtung];
}

/** Ein Drache mit Schatten; der Gegner gespiegelt (blickt nach links). */
function drache(ctx: CanvasRenderingContext2D, b: KampfBild, seite: KampfSeite, s: KampfSeiteBild): void {
  const st = { x: standX(b.abstand)[seite], y: BODEN_Y };
  const schatten = new Path2D();
  schatten.ellipse(st.x, st.y + 4, 120, 16, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(80, 56, 24, 0.22)';
  ctx.fill(schatten);
  const f = s.figur;
  if (!f) {
    // ohne Figur (keine Grafik): ein schlichter Umriss, damit der Kampf spielbar bleibt
    const p = new Path2D();
    p.ellipse(st.x, st.y - 50, 100, 50, 0, 0, Math.PI * 2);
    papier(ctx, p, seite === 'eigen' ? '#c8b89a' : '#b8a08a', 1.2);
    return;
  }
  ctx.save();
  ctx.translate(st.x, st.y);
  if (seite === 'gegner') ctx.scale(-1, 1);
  f.zeichne(ctx, s.wunsch, s.t, s.baender, seite, s.abriss);
  ctx.restore();
}

/** Ruhiges Auge: Über dem Gegner steht ein goldenes Auge, seine Ansage ist sicher. */
function ruhigesAuge(ctx: CanvasRenderingContext2D, b: KampfBild): void {
  if (!b.sicher) return;
  const x = standX(b.abstand).gegner, y = 200;
  ctx.save();
  ctx.globalAlpha = 0.95;
  const p = new Path2D();
  p.moveTo(x - 30, y);
  p.quadraticCurveTo(x, y - 24, x + 30, y);
  p.quadraticCurveTo(x, y + 24, x - 30, y);
  p.closePath();
  papier(ctx, p, '#f6e2a0', 2);
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#7d5a10';
  ctx.fill();
  ctx.restore();
}

/** Zeichnet ein Bild des Kampfs. */
export function zeichneKampf(ctx: CanvasRenderingContext2D, massstab: number, b: KampfBild): void {
  ctx.setTransform(massstab, 0, 0, massstab, 0, 0);
  ctx.clearRect(0, 0, KAMPF_BREITE, KAMPF_HOEHE);
  // Kamera: in der Ansage rückt sie an den Gegner heran
  const k = glatt(b.kamera);
  if (k > 0) {
    const r = b.gegner.figur?.rahmen ?? { x: -100, y: -120, breite: 220, hoehe: 140 };
    // Mitte des Gegners (gespiegelt) und wie nah die Kamera kommt
    const ax = standX(b.abstand).gegner - (r.x + r.breite / 2), ay = BODEN_Y + r.y + r.hoehe / 2;
    const voll = Math.min(KAMERA.max, Math.max(KAMERA.min, KAMERA.hoehe / r.hoehe));
    const z = 1 + (voll - 1) * k;
    ctx.translate(ax + (KAMERA.ziel[0] - ax) * k, ay + (KAMERA.ziel[1] - ay) * k);
    ctx.scale(z, z);
    ctx.translate(-ax, -ay);
  }
  hintergrund(ctx, b);
  richterpult(ctx, b);
  bande(ctx);
  ring(ctx, b);
  // Bänder, die schon im Sand liegen (das fallende erst, wenn es an der Figur zu Ende gefallen ist)
  for (const seite of ['eigen', 'gegner'] as const) {
    const s = seite === 'eigen' ? b.eigen : b.gegner;
    const liegen = s.abriss && s.abriss.seit < BAND_FAELLT ? s.verloren - 1 : s.verloren;
    for (let i = 0; i < liegen; i++) {
      const [x, y, d] = sandOrt(b, seite, i);
      bandImSand(ctx, x, y, BAND_FARBE[seite], d);
    }
  }
  drache(ctx, b, 'eigen', b.eigen);
  drache(ctx, b, 'gegner', b.gegner);
  ruhigesAuge(ctx, b);
}
