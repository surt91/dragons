/**
 * Gezeichnete Teile der feinen Zeichen des Kampfs, die kein Gelenk ausdrücken kann: die glühenden Nüstern (Glut wie
 * beim Feuer, ein ausgeschnittener Funke und zwei Rauchfäden) und der Sand, den die grabenden Krallen hochwerfen
 * (ausgeschnittene Klümpchen mit Tuschekante). Krallen, Schweifspitze und Kamm bewegen sich außerdem an ihren Gelenken
 * (kampf.ts, stellung.ts).
 *
 * Alles in Welt-Koordinaten; gezeichnet wird mit der Abbildung der Figur.
 */
import type { Punkt } from '../geometrie/vektor.ts';
import type { Gliederfigur } from './gliederung.ts';
import { type Mat, auf } from './matrix.ts';
import type { Loesung } from './stellung.ts';

const TUSCHE = 'rgba(60, 34, 12, 0.85)';
const SAND = ['#cfae72', '#b8945a', '#dcc28d'] as const;

/** Nüstern in der Ruhelage: oben auf der Schnauze, kurz hinter ihrer Spitze. */
const NUESTERN = new WeakMap<Gliederfigur, Punkt>();
export function nuesternRuhe(f: Gliederfigur): Punkt {
  let p = NUESTERN.get(f);
  if (!p) {
    const L = f.aussehen.kopfLaenge, s = f.schnauze;
    const vorn = f.geo.kopf.umriss.filter((q) => q[0] > s[0] - 0.14 * L);
    const oben = vorn.reduce((m, q) => (q[1] > m[1] ? q : m), s);
    p = [oben[0] - 0.02 * L, oben[1] - 0.05 * f.aussehen.kopfHoehe];
    NUESTERN.set(f, p);
  }
  return p;
}

/** Pseudozufall 0 … 1 aus zwei ganzen Zahlen. */
function rausch(i: number, k: number): number {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function pfad(ctx: CanvasRenderingContext2D, V: Mat, punkte: readonly Punkt[]): void {
  ctx.beginPath();
  punkte.forEach((q, j) => {
    const z = auf(V, q);
    if (j === 0) ctx.moveTo(z[0], z[1]);
    else ctx.lineTo(z[0], z[1]);
  });
  ctx.closePath();
}

/** Glühende Nüstern: weiche Glut, ein Funke aus Papier, zwei aufsteigende Rauchfäden. */
function zeichneNuestern(ctx: CanvasRenderingContext2D, f: Gliederfigur, l: Loesung, V: Mat, s: number): void {
  const m = auf(l.lage[f.kopf]!, nuesternRuhe(f));
  const L = f.aussehen.kopfLaenge, massstab = Math.hypot(V[0], V[1]);
  const flacker = 0.82 + 0.18 * rausch(l.flackern, 7);
  const z = auf(V, m), r = L * 0.2 * (0.75 + 0.25 * s) * flacker * massstab;
  ctx.save();
  const g = ctx.createRadialGradient(z[0], z[1], 0, z[0], z[1], r);
  g.addColorStop(0, `rgba(255, 244, 170, ${0.95 * s})`);
  g.addColorStop(0.35, `rgba(255, 150, 40, ${0.75 * s})`);
  g.addColorStop(1, 'rgba(230, 70, 20, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(z[0], z[1], r, 0, Math.PI * 2);
  ctx.fill();
  // Funke: kleiner gezackter Stern aus Papier mit Tuschekante
  const k = L * 0.05 * (0.6 + 0.4 * s);
  const funke: Punkt[] = Array.from({ length: 10 }, (_, i) => {
    const w = (i / 10) * Math.PI * 2 + l.flackern * 0.7, rr = i % 2 === 0 ? k : k * 0.45;
    return [m[0] + Math.cos(w) * rr, m[1] + Math.sin(w) * rr];
  });
  pfad(ctx, V, funke);
  ctx.fillStyle = '#ffd25a';
  ctx.globalAlpha = Math.min(1, 0.3 + s);
  ctx.fill();
  ctx.lineWidth = Math.max(0.5, massstab * 0.25);
  ctx.strokeStyle = TUSCHE;
  ctx.stroke();
  // Rauchfäden: zwei kleine Kringel, die nach oben steigen und vergehen
  for (let i = 0; i < 2; i++) {
    const u = ((l.flackern / 12 + i * 0.5) % 1 + 1) % 1;
    const q: Punkt = [m[0] - L * (0.04 + 0.1 * u) + Math.sin(u * 7 + i) * L * 0.03, m[1] + L * (0.06 + 0.32 * u)];
    const zq = auf(V, q);
    ctx.globalAlpha = s * 0.55 * (1 - u);
    ctx.fillStyle = 'rgba(90, 80, 74, 1)';
    ctx.beginPath();
    ctx.arc(zq[0], zq[1], Math.max(0.8, L * (0.035 + 0.04 * u) * massstab), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Füße, die graben: die vorderen (Wyvern: die einzigen), beim Lindwurm seine beiden. */
function grabendeFuesse(f: Gliederfigur): Gliederfigur['beine'] {
  const vorn = f.beine.filter((r) => r.bein.vorne);
  return vorn.length > 0 ? vorn : f.beine;
}

/** Sand: Klümpchen fliegen von den grabenden Krallen nach hinten, dazu ein kleiner Wall vor jeder Zehe. */
function zeichneSand(ctx: CanvasRenderingContext2D, f: Gliederfigur, l: Loesung, V: Mat, s: number): void {
  const L = f.aussehen.kopfLaenge, massstab = Math.hypot(V[0], V[1]);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(0.5, massstab * 0.25);
  ctx.strokeStyle = TUSCHE;
  grabendeFuesse(f).forEach((r, nr) => {
    const zeh = auf(l.lage[r.fuss]!, r.bein.zehe);
    const x0 = zeh[0], y0 = Math.max(0, Math.min(zeh[1], L * 0.15));
    // Wall aus aufgeschobenem Sand vor der Zehe
    const w = L * 0.22 * s, h = L * 0.06 * s;
    pfad(ctx, V, [[x0 - w * 0.9, 0], [x0 - w * 0.4, h * 0.9], [x0 + w * 0.1, h], [x0 + w * 0.5, h * 0.4], [x0 + w * 0.7, 0]]);
    ctx.globalAlpha = Math.min(1, s * 1.5);
    ctx.fillStyle = SAND[0];
    ctx.fill();
    ctx.stroke();
    // Klümpchen im Bogen nach hinten
    for (let i = 0; i < 5; i++) {
      const u = ((l.flackern / 7 + i / 5 + nr * 0.13) % 1 + 1) % 1;
      const weit = L * (0.35 + 0.25 * rausch(i, nr)), hoch = L * (0.22 + 0.15 * rausch(i + 9, nr));
      const c: Punkt = [x0 - weit * u, y0 + 4 * hoch * u * (1 - u)];
      const g = L * (0.035 + 0.02 * rausch(i + 3, nr)) * (0.6 + 0.4 * s);
      const brocken: Punkt[] = Array.from({ length: 5 }, (_, j) => {
        const a = (j / 5) * Math.PI * 2 + i, rr = g * (0.7 + 0.5 * rausch(i * 5 + j, nr + 1));
        return [c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr];
      });
      pfad(ctx, V, brocken);
      ctx.globalAlpha = s * (u < 0.85 ? 1 : (1 - u) / 0.15);
      ctx.fillStyle = SAND[(i + nr) % SAND.length]!;
      ctx.fill();
      ctx.stroke();
    }
  });
  ctx.restore();
}

/** Zeichnet die feinen Zeichen, die gezeichnet werden (Nüstern, Sand), über die Figur. */
export function zeichneKampfzeichen(ctx: CanvasRenderingContext2D, f: Gliederfigur, l: Loesung, V: Mat): void {
  if (l.fein.nuestern > 0.01) zeichneNuestern(ctx, f, l, V, Math.min(1, l.fein.nuestern));
  if (l.fein.krallen > 0.01 && f.beine.length > 0) zeichneSand(ctx, f, l, V, Math.min(1, l.fein.krallen));
}

/** Punkte, die die gezeichneten Zeichen höchstens erreichen (für die Grenzen der Figur). */
export function kampfzeichenPunkte(f: Gliederfigur, l: Loesung): Punkt[] {
  const aus: Punkt[] = [];
  const L = f.aussehen.kopfLaenge;
  if (l.fein.nuestern > 0.01) {
    const m = auf(l.lage[f.kopf]!, nuesternRuhe(f));
    aus.push([m[0] - L * 0.2, m[1] - L * 0.2], [m[0] + L * 0.2, m[1] + L * 0.45]);
  }
  if (l.fein.krallen > 0.01) {
    for (const r of grabendeFuesse(f)) {
      const z = auf(l.lage[r.fuss]!, r.bein.zehe);
      aus.push([z[0] - L * 0.65, 0], [z[0] + L * 0.2, L * 0.45]);
    }
  }
  return aus;
}
