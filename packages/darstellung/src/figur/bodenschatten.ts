/**
 * Bodenschatten der Figur in 2D, nach der Lösung: ein flacher Fächer unter dem Rumpf und ein kleiner je Fuß – wie
 * `bodenschattenZeichnen` im Zeichenplan (webgl/plan-teile.ts), aber an der Stelle, an der Rumpf und Füße in der
 * Stellung stehen. Der Schatten liegt immer auf dem Boden (Welt-y 0); schwebende Drachen werfen keinen.
 */
import type { Rechteck } from '../geometrie/typen.ts';
import type { Punkt } from '../geometrie/vektor.ts';
import type { Gliederfigur } from './gliederung.ts';
import { type Mat, auf } from './matrix.ts';
import type { Loesung } from './stellung.ts';

/** Ein Schattenfleck: Ellipse am Boden (Welt), innen `deckung`, zum Rand hin auslaufend. */
interface Fleck {
  x: number;
  rx: number;
  ry: number;
  deckung: number;
  /** Helligkeit (HSL-l) des Schattens. */
  l: number;
}

/** Schattenflecken einer Figur in einer Stellung (leer, wenn sie schwebt). */
function flecken(g: Gliederfigur, l: Loesung): Fleck[] {
  const geo = g.geo;
  if (geo.schwebt || !g.plan.boden.amBoden) return [];
  const K = geo.koerper, st = geo.statur;
  const rumpfX: number[] = [];
  for (let i = Math.max(0, geo.index.huefte - 8); i <= geo.index.kopf && i < K.mitte.length; i++) {
    rumpfX.push(auf(l.lage[g.stelleTeil[i]!]!, K.mitte[i]!)[0]);
  }
  if (!rumpfX.length) return [];
  const x0 = Math.min(...rumpfX), x1 = Math.max(...rumpfX);
  const rx = Math.max(10 * st, (x1 - x0) * 0.75);
  const aus: Fleck[] = [{ x: (x0 + x1) / 2, rx, ry: Math.max(3 * st, rx * 0.07), deckung: 0.2, l: 0.14 }];
  // ferne Füße zuerst, wie im Zeichenplan
  const beine = [...g.beine].sort((a, b) => Number(b.bein.fern) - Number(a.bein.fern));
  for (const b of beine) {
    const fuss = l.lage[b.fuss]!;
    const fx = (auf(fuss, b.bein.zehe)[0] + auf(fuss, b.bein.fuss)[0]) / 2;
    aus.push({ x: fx, rx: b.bein.zehR * 4, ry: b.bein.zehR * 0.8, deckung: b.bein.fern ? 0.18 : 0.3, l: 0.12 });
  }
  return aus;
}

/** Weltausschnitt des Bodenschattens; null ohne Schatten. */
export function bodenschattenGrenzen(g: Gliederfigur, l: Loesung): Rechteck | null {
  const f = flecken(g, l);
  if (!f.length) return null;
  return {
    minX: Math.min(...f.map((s) => s.x - s.rx)), maxX: Math.max(...f.map((s) => s.x + s.rx)),
    minY: -Math.max(...f.map((s) => s.ry)), maxY: Math.max(...f.map((s) => s.ry)),
  };
}

/** Zeichnet den Bodenschatten; `V` bildet die Welt in den Kontext ab (wie bei `zeichneFigur`, ohne Drehung). */
export function zeichneBodenschatten(ctx: CanvasRenderingContext2D, g: Gliederfigur, l: Loesung, V: Mat): void {
  const sx = Math.hypot(V[0], V[1]), sy = Math.hypot(V[2], V[3]);
  for (const s of flecken(g, l)) {
    const [px, py]: Punkt = auf(V, [s.x, 0]);
    const rx = s.rx * sx, ry = s.ry * sy;
    if (rx <= 0 || ry <= 0) continue;
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(1, ry / rx);
    const verlauf = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    verlauf.addColorStop(0, `hsla(30, 25%, ${s.l * 100}%, ${s.deckung})`);
    verlauf.addColorStop(1, `hsla(30, 25%, ${s.l * 100}%, 0)`);
    ctx.fillStyle = verlauf;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
