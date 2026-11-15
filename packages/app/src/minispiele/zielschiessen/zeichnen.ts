/**
 * Zeichnet das Zielschießen (Canvas 2D, logische Größe 960 × 540) als Papiertheater: Prospekt mit Himmel und Hügeln,
 * die Bahn als flacher Bogen in die Tiefe, Ziele als ausgeschnittene Papierteile mit Tuschekante und leichtem
 * Schatten, vorn die Brüstung des Stands mit dem Drachen als Papierfigur. Dazu Fadenkreuz, Windwimpel, die Linie der
 * Reichweite, der fliegende Odem und Einschläge. Was je Zielbahn anders aussieht, steht in `kulisse.ts`.
 */
import type { Zielbahn } from '@drachen/kern';
import { ZIEL_KULISSE } from './kulisse.ts';
import {
  BREITE, HOEHE, type Schuss, type Stand, ZIELSCHIESSEN_SPIEL, type ZielLage, type Zustand, boe, bodenY, fadenkreuz, flugzeit, tiefenMassstab,
} from './logik.ts';

const TUSCHE = 'rgba(62, 40, 18, 0.9)';
const SCHATTEN = { farbe: 'rgba(50, 32, 10, 0.28)', weich: 5, dx: 1.5, dy: 2.5 } as const;

/** Der Drache als Papierfigur: zeichnet sich in seinen Rahmen; `flamme` sagt, wo der Odem ansetzt. */
export interface Schuetzenfigur {
  readonly breite: number;
  readonly hoehe: number;
  /** Zeichnet die Figur in der Phase des Spiels in den Rahmen (0, 0)–(breite, hoehe). */
  zeichne(ctx: CanvasRenderingContext2D, z: Zustand, zeit: number): void;
  /** Wurzel der Flamme am Maul im Rahmen (für den Start des Odems), falls bekannt. */
  readonly mund: readonly [number, number] | null;
}

export interface ZielBild {
  stand: Stand;
  zustand: Zustand;
  /** Spielzeit in s (Countdown negativ). */
  zeit: number;
  figur: Schuetzenfigur | null;
  bewegung: boolean;
  /** Kurzer Text in der Bildmitte (z. B. „Zersprungen!“). */
  banner: string | null;
}

/** Wo der Rahmen des Drachen steht (logische Pixel): vorn links auf dem Stand. */
export const FIGUR_RAHMEN = { x: 6, unten: 528, breite: 330, hoehe: 250 } as const;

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

function huegel(x: number, saat: number, h: number): number {
  return Math.sin(x * 0.006 + saat) * h * 0.5 + Math.sin(x * 0.017 + saat * 2.1) * h * 0.25;
}

function prospekt(ctx: CanvasRenderingContext2D, b: ZielBild): void {
  const k = ZIEL_KULISSE[b.stand.aufgabe.bahn];
  const z = ZIELSCHIESSEN_SPIEL;
  const himmel = ctx.createLinearGradient(0, 0, 0, z.horizont);
  himmel.addColorStop(0, k.himmel[0]);
  himmel.addColorStop(1, k.himmel[1]);
  ctx.fillStyle = himmel;
  ctx.fillRect(0, 0, BREITE, z.horizont + 2);
  // Wolken ziehen mit dem Wind (Richtung und Stärke)
  const w = b.stand.aufgabe.wind;
  const zug = b.bewegung ? b.zeit * (6 + 40 * w.staerke) * w.richtung : 0;
  for (let i = 0; i < 4; i++) {
    const x = ((((i * 290 + zug) % 1160) + 1160) % 1160) - 100;
    const y = 50 + ((i * 53) % 70);
    const p = new Path2D();
    for (const [dx, dy, r] of [[0, 0, 24], [26, -9, 30], [56, 0, 22], [24, 8, 26]] as const) {
      p.moveTo(x + dx + r, y + dy);
      p.arc(x + dx, y + dy, r, 0, Math.PI * 2);
    }
    ctx.fillStyle = 'rgba(255, 251, 240, 0.85)';
    ctx.fill(p);
  }
  // Hügelbögen hintereinander, jeder ein flaches Papierteil
  const ketten: [number, number, string][] = [[z.horizont - 28, 26, '#c3c8c0'], [z.horizont - 10, 18, '#aab590'], [z.horizont + 2, 10, k.wiese[0]]];
  ketten.forEach(([basis, h, farbe], i) => {
    const p = new Path2D();
    p.moveTo(0, z.horizont + 4);
    for (let x = 0; x <= BREITE; x += 12) p.lineTo(x, basis - h - huegel(x, i * 3.1, h));
    p.lineTo(BREITE, z.horizont + 4);
    p.closePath();
    papier(ctx, p, farbe, 0.8);
  });
}

function bahn(ctx: CanvasRenderingContext2D, b: ZielBild): void {
  const k = ZIEL_KULISSE[b.stand.aufgabe.bahn];
  const z = ZIELSCHIESSEN_SPIEL;
  const wiese = ctx.createLinearGradient(0, z.horizont, 0, HOEHE);
  wiese.addColorStop(0, k.wiese[0]);
  wiese.addColorStop(1, k.wiese[1]);
  ctx.fillStyle = wiese;
  ctx.fillRect(0, z.horizont + 2, BREITE, HOEHE - z.horizont);
  // Bahnränder und Entfernungslinien laufen auf den Fluchtpunkt zu
  ctx.strokeStyle = 'rgba(70, 60, 30, 0.35)';
  ctx.lineWidth = 1.2;
  for (const seite of [-1.25, 1.25]) {
    ctx.beginPath();
    ctx.moveTo(z.fluchtX + seite * z.seitenweite * tiefenMassstab(1.15), bodenY(1.15));
    ctx.lineTo(z.fluchtX + seite * z.seitenweite * tiefenMassstab(0.12), bodenY(0.12));
    ctx.stroke();
  }
  ctx.setLineDash([3, 7]);
  for (const e of [0.25, 0.5, 0.75, 1]) {
    const y = bodenY(e), m = tiefenMassstab(e);
    ctx.beginPath();
    ctx.moveTo(z.fluchtX - 1.25 * z.seitenweite * m, y);
    ctx.lineTo(z.fluchtX + 1.25 * z.seitenweite * m, y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

/** Linie der Reichweite im Gras: Bis hier trägt der Odem voll geladen. */
function reichweite(ctx: CanvasRenderingContext2D, b: ZielBild): void {
  const r = b.stand.aufgabe.fuehrung.reichweite;
  if (r >= 1.1) return;
  const z = ZIELSCHIESSEN_SPIEL;
  const y = bodenY(r), m = tiefenMassstab(r);
  ctx.strokeStyle = 'rgba(150, 46, 20, 0.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(z.fluchtX - 1.3 * z.seitenweite * m, y);
  ctx.lineTo(z.fluchtX + 1.3 * z.seitenweite * m, y);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** Beschriftung der Reichweite, vor den Zielen (damit kein Krug sie verdeckt). */
function reichweiteSchild(ctx: CanvasRenderingContext2D, b: ZielBild): void {
  const r = b.stand.aufgabe.fuehrung.reichweite;
  if (r >= 1.1) return;
  const z = ZIELSCHIESSEN_SPIEL;
  const y = bodenY(r), m = tiefenMassstab(r);
  const x = z.fluchtX + 1.3 * z.seitenweite * m;
  ctx.font = '700 14px "Atkinson Hyperlegible Next Variable", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  // heller Grund unter der Schrift (Kontrast auf dem Gras)
  const w = ctx.measureText('Reichweite').width;
  ctx.fillStyle = 'rgba(248, 240, 220, 0.9)';
  ctx.fillRect(x + 4, y - 9, w + 8, 18);
  ctx.fillStyle = '#7d2c10';
  ctx.fillText('Reichweite', x + 8, y);
}

/** Windwimpel an einem Mast hinten links: Richtung und Länge nach Wind und Böe. */
function wimpel(ctx: CanvasRenderingContext2D, b: ZielBild, entfernung: number, seite: number): void {
  const z = ZIELSCHIESSEN_SPIEL;
  const w = b.stand.aufgabe.wind;
  const m = tiefenMassstab(entfernung);
  const x = z.fluchtX + seite * z.seitenweite * m, fuss = bodenY(entfernung), kopf = fuss - 170 * m;
  ctx.strokeStyle = '#5a3e22';
  ctx.lineWidth = Math.max(1.5, 5 * m);
  ctx.beginPath();
  ctx.moveTo(x, fuss);
  ctx.lineTo(x, kopf);
  ctx.stroke();
  const t = b.bewegung ? b.zeit : 0;
  const staerke = w.staerke * boe(w, b.stand.boenPhase, t);
  // still: hängt herab; Sturm: steht waagrecht
  const winkel = (Math.PI / 2) * (1 - Math.min(1, staerke * 1.4));
  const laenge = 70 * m;
  const flattern = b.bewegung ? Math.sin(t * (4 + 8 * staerke)) * 0.08 : 0;
  const dx = Math.cos(winkel + flattern) * laenge * w.richtung, dy = Math.sin(winkel + flattern) * laenge;
  const breit = 18 * m;
  const p = new Path2D();
  p.moveTo(x, kopf);
  p.lineTo(x + dx, kopf + dy + breit * 0.15);
  p.lineTo(x, kopf + breit);
  p.closePath();
  papier(ctx, p, '#c8441c', 1);
}

/** Ein Ziel mit seinem Ständer; `aktiv` hebt es hervor, getroffene tragen ihre Einschläge. */
function ziel(ctx: CanvasRenderingContext2D, bahnId: Zielbahn, l: ZielLage, aktiv: boolean, schuss: Schuss | undefined, sicht: boolean): void {
  const form = ZIEL_KULISSE[bahnId].form;
  const m = l.massstab;
  // Ständer
  ctx.strokeStyle = '#5a3e22';
  ctx.lineCap = 'round';
  switch (form) {
    case 'scheibe': {
      ctx.lineWidth = Math.max(1.5, 6 * m);
      ctx.beginPath();
      ctx.moveTo(l.x - l.r * 0.7, l.boden);
      ctx.lineTo(l.x, l.y);
      ctx.lineTo(l.x + l.r * 0.7, l.boden);
      ctx.moveTo(l.x, l.y);
      ctx.lineTo(l.x, l.boden + 2);
      ctx.stroke();
      break;
    }
    case 'mast': {
      ctx.lineWidth = Math.max(1.5, 7 * m);
      ctx.beginPath();
      ctx.moveTo(l.x, l.boden);
      ctx.lineTo(l.x, l.y - l.r - 16 * m);
      ctx.stroke();
      const f = new Path2D();
      f.moveTo(l.x, l.y - l.r - 16 * m);
      f.lineTo(l.x + 26 * m, l.y - l.r - 10 * m);
      f.lineTo(l.x, l.y - l.r - 4 * m);
      f.closePath();
      papier(ctx, f, '#2c4a7a', 0.8);
      break;
    }
    case 'krug': {
      // Bank aus einem Brett auf zwei Beinen
      const brett = l.y + l.r * 0.9;
      ctx.lineWidth = Math.max(1.5, 5 * m);
      ctx.beginPath();
      ctx.moveTo(l.x - l.r * 0.7, brett);
      ctx.lineTo(l.x - l.r * 0.8, l.boden);
      ctx.moveTo(l.x + l.r * 0.7, brett);
      ctx.lineTo(l.x + l.r * 0.8, l.boden);
      ctx.stroke();
      const p = new Path2D();
      p.rect(l.x - l.r * 1.05, brett, l.r * 2.1, Math.max(3, 9 * m));
      papier(ctx, p, '#8a6238', 1);
      break;
    }
  }
  // Ziel
  const zersprungen = schuss?.zersprungen === true;
  switch (form) {
    case 'scheibe':
    case 'mast': {
      const ringe = [['#f4ecd8', 1], ['#2b2a28', 0.78], ['#f4ecd8', 0.6], ['#2b2a28', 0.42], ['#b0283c', 0.22]] as const;
      ringe.forEach(([farbe, a], i) => {
        const p = new Path2D();
        p.arc(l.x, l.y, l.r * a, 0, Math.PI * 2);
        if (i === 0) papier(ctx, p, farbe, 1.2);
        else {
          ctx.fillStyle = farbe;
          ctx.fill(p);
        }
      });
      break;
    }
    case 'krug': {
      if (zersprungen) {
        // Scherben am Boden und ein Wölkchen
        ctx.fillStyle = '#b06a3a';
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const p = new Path2D();
          const sx = l.x + Math.cos(a) * l.r * 0.9, sy = l.y + l.r * 0.75 + Math.sin(a) * l.r * 0.15;
          p.moveTo(sx, sy);
          p.lineTo(sx + l.r * 0.25, sy - l.r * 0.12);
          p.lineTo(sx + l.r * 0.12, sy + l.r * 0.1);
          p.closePath();
          papier(ctx, p, '#b06a3a', 0.8);
        }
        break;
      }
      // Henkel hinter dem Krug
      ctx.strokeStyle = TUSCHE;
      ctx.lineWidth = Math.max(2, l.r * 0.16);
      ctx.beginPath();
      ctx.moveTo(l.x + l.r * 0.32, l.y - l.r * 0.72);
      ctx.bezierCurveTo(l.x + l.r * 1.05, l.y - l.r * 0.85, l.x + l.r * 1.05, l.y - l.r * 0.1, l.x + l.r * 0.62, l.y - l.r * 0.05);
      ctx.stroke();
      ctx.strokeStyle = '#a8602e';
      ctx.lineWidth = Math.max(1, l.r * 0.1);
      ctx.stroke();
      const p = new Path2D();
      // bauchiger Krug: schmaler Hals mit Rand, breiter Bauch, schmaler Fuß
      p.moveTo(l.x - l.r * 0.3, l.y - l.r * 0.9);
      p.lineTo(l.x + l.r * 0.3, l.y - l.r * 0.9);
      p.bezierCurveTo(l.x + l.r * 0.26, l.y - l.r * 0.65, l.x + l.r * 0.82, l.y - l.r * 0.45, l.x + l.r * 0.8, l.y + l.r * 0.15);
      p.bezierCurveTo(l.x + l.r * 0.78, l.y + l.r * 0.6, l.x + l.r * 0.45, l.y + l.r * 0.82, l.x + l.r * 0.38, l.y + l.r * 0.9);
      p.lineTo(l.x - l.r * 0.38, l.y + l.r * 0.9);
      p.bezierCurveTo(l.x - l.r * 0.45, l.y + l.r * 0.82, l.x - l.r * 0.78, l.y + l.r * 0.6, l.x - l.r * 0.8, l.y + l.r * 0.15);
      p.bezierCurveTo(l.x - l.r * 0.82, l.y - l.r * 0.45, l.x - l.r * 0.26, l.y - l.r * 0.65, l.x - l.r * 0.3, l.y - l.r * 0.9);
      p.closePath();
      papier(ctx, p, '#c47a44', 1.2);
      // Rand des Halses
      const rand = new Path2D();
      rand.ellipse(l.x, l.y - l.r * 0.9, l.r * 0.36, l.r * 0.09, 0, 0, Math.PI * 2);
      papier(ctx, rand, '#a8602e', 1);
      // Glanz auf dem Ton
      ctx.strokeStyle = 'rgba(255, 236, 200, 0.55)';
      ctx.lineWidth = Math.max(1, l.r * 0.08);
      ctx.beginPath();
      ctx.arc(l.x - l.r * 0.1, l.y + l.r * 0.1, l.r * 0.55, Math.PI * 1.05, Math.PI * 1.35);
      ctx.stroke();
      // Bauch angedeutet (dorthin muss der Odem)
      ctx.strokeStyle = 'rgba(90, 40, 16, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r * 0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (schuss && schuss.art === 'treffer') {
        // Sprung im Ton
        ctx.strokeStyle = TUSCHE;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(schuss.x, schuss.y);
        ctx.lineTo(schuss.x + l.r * 0.2, schuss.y - l.r * 0.3);
        ctx.lineTo(schuss.x + l.r * 0.05, schuss.y - l.r * 0.5);
        ctx.moveTo(schuss.x, schuss.y);
        ctx.lineTo(schuss.x - l.r * 0.25, schuss.y + l.r * 0.2);
        ctx.stroke();
      }
      break;
    }
  }
  // Einschlag: Brandfleck
  if (sicht && schuss && schuss.art === 'treffer' && !zersprungen) {
    ctx.fillStyle = 'rgba(40, 24, 10, 0.75)';
    ctx.beginPath();
    ctx.arc(schuss.x, schuss.y, Math.max(2, l.r * 0.11), 0, Math.PI * 2);
    ctx.fill();
  }
  if (aktiv) {
    // Markierung des aktiven Ziels: ein kleiner Papierpfeil darüber
    const y = l.y - l.r - (form === 'mast' ? 26 : 10) * m - 10;
    const p = new Path2D();
    p.moveTo(l.x, y);
    p.lineTo(l.x - 8, y - 12);
    p.lineTo(l.x + 8, y - 12);
    p.closePath();
    papier(ctx, p, '#e0a030', 1);
  }
}

/** Fehlschuss: Rußfleck, wo der Odem verpuffte. */
function fehlschuss(ctx: CanvasRenderingContext2D, s: Schuss): void {
  if (s.art !== 'daneben') return;
  ctx.fillStyle = 'rgba(60, 50, 40, 0.35)';
  ctx.beginPath();
  ctx.ellipse(s.x, s.y, 7, 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Brüstung des Stands vorn (das vorderste Papierteil). */
function bruestung(ctx: CanvasRenderingContext2D): void {
  const p = new Path2D();
  p.rect(0, 486, 420, 54);
  papier(ctx, p, '#9a7246', 1.4);
  ctx.strokeStyle = 'rgba(62, 40, 18, 0.45)';
  ctx.lineWidth = 1;
  for (let y = 500; y < 540; y += 13) {
    ctx.beginPath();
    ctx.moveTo(2, y);
    ctx.lineTo(418, y);
    ctx.stroke();
  }
  const pfosten = new Path2D();
  pfosten.rect(404, 470, 22, 70);
  papier(ctx, pfosten, '#7d5a34', 1.2);
}

/** Der Odem im Flug: ein Feuerball auf einem flachen Bogen vom Maul zum Einschlag, mit der Tiefe kleiner. */
function odem(ctx: CanvasRenderingContext2D, b: ZielBild, start: readonly [number, number]): void {
  const z = b.zustand;
  if (z.phase !== 'flug') return;
  const s = z.schuesse.at(-1);
  if (!s) return;
  const u = Math.min(1, (z.t - z.phaseSeit) / flugzeit(b.stand, s.ziel));
  const e = b.stand.aufgabe.ziele[s.ziel]!.entfernung;
  const hoehe = 60 + 90 * e;
  const x = start[0] + (s.x - start[0]) * u;
  const y = start[1] + (s.y - start[1]) * u - hoehe * 4 * u * (1 - u);
  const r = (16 - 10 * u) * (0.6 + 0.4 * s.ladung);
  for (let i = 4; i >= 1; i--) {
    const v = Math.max(0, u - i * 0.035);
    const tx = start[0] + (s.x - start[0]) * v, ty = start[1] + (s.y - start[1]) * v - hoehe * 4 * v * (1 - v);
    ctx.fillStyle = `rgba(236, 138, 42, ${0.18 * (5 - i)})`;
    ctx.beginPath();
    ctx.arc(tx, ty, r * (1 - i * 0.15), 0, Math.PI * 2);
    ctx.fill();
  }
  const kugel = new Path2D();
  kugel.arc(x, y, r, 0, Math.PI * 2);
  papier(ctx, kugel, '#ec8a2a', 1);
  ctx.fillStyle = '#f8d46a';
  ctx.beginPath();
  ctx.arc(x - r * 0.15, y - r * 0.15, r * 0.5, 0, Math.PI * 2);
  ctx.fill();
}

/** Aufflammen am Einschlag kurz nach dem Treffer. */
function aufflammen(ctx: CanvasRenderingContext2D, b: ZielBild): void {
  const z = b.zustand;
  if (z.phase !== 'treffer') return;
  const s = z.schuesse.at(-1);
  if (!s || s.art === 'zeit') return;
  const u = Math.min(1, (z.t - z.phaseSeit) / 0.6);
  if (u >= 1) return;
  const r = (10 + 30 * u) * (s.zersprungen ? 1.6 : 1) * tiefenMassstab(b.stand.aufgabe.ziele[s.ziel]!.entfernung) * 1.6;
  ctx.fillStyle = `rgba(236, 120, 40, ${0.75 * (1 - u)})`;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, rr = i % 2 ? r * 0.55 : r;
    ctx.lineTo(s.x + Math.cos(a) * rr, s.y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

/** Fadenkreuz mit Ladungsring; beim Schwenk blass, voll geladen glutrot. */
function kreuz(ctx: CanvasRenderingContext2D, b: ZielBild): void {
  const z = b.zustand;
  if (z.phase === 'fertig' || z.phase === 'flug' || z.phase === 'treffer') return;
  const [x, y] = fadenkreuz(b.stand, z);
  const voll = z.phase === 'laden' && z.vollSeit !== null;
  const farbe = z.phase === 'schwenk' ? 'rgba(40, 28, 16, 0.45)' : voll ? '#a8201c' : '#2a1c10';
  ctx.save();
  // heller Hof, damit das Kreuz auf jedem Grund lesbar bleibt
  ctx.strokeStyle = 'rgba(255, 248, 230, 0.85)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, 15, 0, Math.PI * 2);
  ctx.moveTo(x - 24, y); ctx.lineTo(x - 7, y); ctx.moveTo(x + 7, y); ctx.lineTo(x + 24, y);
  ctx.moveTo(x, y - 24); ctx.lineTo(x, y - 7); ctx.moveTo(x, y + 7); ctx.lineTo(x, y + 24);
  ctx.stroke();
  ctx.strokeStyle = farbe;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = farbe;
  ctx.beginPath();
  ctx.arc(x, y, 1.8, 0, Math.PI * 2);
  ctx.fill();
  if (z.phase === 'laden') {
    ctx.strokeStyle = voll ? '#c8441c' : '#ec8a2a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * z.ladung);
    ctx.stroke();
  }
  ctx.restore();
}

function banner(ctx: CanvasRenderingContext2D, text: string): void {
  ctx.font = '700 30px "Fraunces Variable", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + 44;
  const p = new Path2D();
  p.rect(BREITE / 2 + 60 - w / 2, 64, w, 50);
  papier(ctx, p, '#f4ead0', 1.4);
  ctx.fillStyle = '#4a2410';
  ctx.fillText(text, BREITE / 2 + 60, 90);
}

/** Startpunkt des Odems (logische Pixel): am Maul der Figur, sonst rechts oben am Rahmen. */
export function odemStart(figur: Schuetzenfigur | null): [number, number] {
  const r = FIGUR_RAHMEN;
  const oben = r.unten - r.hoehe;
  if (figur?.mund) return [r.x + (figur.mund[0] / figur.breite) * r.breite, oben + (figur.mund[1] / figur.hoehe) * r.hoehe];
  return [r.x + r.breite * 0.62, oben + r.hoehe * 0.3];
}

/** Wimpelkette quer über den oberen Rand: die Soffitte des Papiertheaters, die den Festtag ansagt. */
function wimpelkette(ctx: CanvasRenderingContext2D): void {
  const farben = ['#a8401c', '#e0a030', '#2c4a7a', '#4a5a24'];
  const y = (x: number) => 14 + 26 * Math.sin((Math.PI * x) / BREITE);
  ctx.strokeStyle = TUSCHE;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let x = 0; x <= BREITE; x += 16) ctx.lineTo(x, y(x));
  ctx.stroke();
  for (let i = 0; i < 18; i++) {
    const x = 20 + i * 53;
    const p = new Path2D();
    p.moveTo(x - 13, y(x - 13));
    p.lineTo(x + 13, y(x + 13));
    p.lineTo(x, y(x) + 26);
    p.closePath();
    papier(ctx, p, farben[i % farben.length]!, 0.9);
  }
}

export function zeichneZielschiessen(ctx: CanvasRenderingContext2D, skala: number, b: ZielBild): void {
  ctx.setTransform(skala, 0, 0, skala, 0, 0);
  prospekt(ctx, b);
  bahn(ctx, b);
  reichweite(ctx, b);
  wimpel(ctx, b, 0.95, -1.05);
  wimpel(ctx, b, 0.35, 1.15);
  const s = b.stand;
  const z = b.zustand;
  // von hinten nach vorn
  const reihenfolge = s.lagen.map((l, i) => ({ l, i })).sort((a, c) => a.l.boden - c.l.boden);
  for (const { l, i } of reihenfolge) {
    const schuss = z.schuesse.find((x) => x.ziel === i);
    const sicht = !(z.phase === 'flug' && schuss === z.schuesse.at(-1));
    ziel(ctx, s.aufgabe.bahn, l, i === z.ziel && z.phase !== 'fertig', sicht ? schuss : undefined, sicht);
  }
  for (const x of z.schuesse) if (!(z.phase === 'flug' && x === z.schuesse.at(-1))) fehlschuss(ctx, x);
  reichweiteSchild(ctx, b);
  bruestung(ctx);
  if (b.figur) {
    const r = FIGUR_RAHMEN;
    ctx.save();
    ctx.translate(r.x, r.unten - r.hoehe);
    ctx.scale(r.breite / b.figur.breite, r.hoehe / b.figur.hoehe);
    b.figur.zeichne(ctx, z, b.zeit);
    ctx.restore();
  }
  odem(ctx, b, odemStart(b.figur));
  aufflammen(ctx, b);
  wimpelkette(ctx);
  kreuz(ctx, b);
  if (b.banner) banner(ctx, b.banner);
}
