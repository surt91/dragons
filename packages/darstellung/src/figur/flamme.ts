/**
 * Flamme beim Feuerspucken: drei ausgeschnittene Papierzungen (glutrot, orange, gelb) mit Tuschekante, wie die übrigen
 * Teile des Papiertheaters. Sie wird nicht gemalt, sondern aus der Lage des Mauls gebaut und flackert, indem die
 * Zungen je Bildtakt eine andere, feste Form annehmen (wie ein von Hand bewegtes Papierteil).
 *
 * Alles in Welt-Koordinaten; gezeichnet wird mit der Abbildung der Figur.
 */
import type { Punkt } from '../geometrie/vektor.ts';
import type { Gliederfigur } from './gliederung.ts';
import { type Mat, auf } from './matrix.ts';
import type { Loesung } from './stellung.ts';

/** Schichten der Flamme: Farbe, Breite und Länge relativ zur äußeren Zunge. */
const SCHICHTEN = [
  { farbe: '#c8441c', breite: 1, laenge: 1 },
  { farbe: '#ec8a2a', breite: 0.68, laenge: 0.8 },
  { farbe: '#f8d46a', breite: 0.38, laenge: 0.55 },
] as const;
const TUSCHE = 'rgba(70, 32, 12, 0.85)';
/** Länge der Flamme in Längen des Mauls (Kiefergelenk bis Maulspitze, mindestens 0,7 Kopflängen) bei voller Stärke. */
const REICHWEITE = 2.6;

/** Pseudozufall 0 … 1 aus zwei ganzen Zahlen. */
function rausch(i: number, k: number): number {
  const x = Math.sin(i * 91.7 + k * 47.3) * 24634.6345;
  return x - Math.floor(x);
}

/** Maul der Figur in einer Lösung: Mitte zwischen den Lippen nahe der Spitze, Richtung und Länge des Mauls (Welt). */
function maul(f: Gliederfigur, l: Loesung): { mund: Punkt; richtung: Punkt; laenge: number } | null {
  const k = f.kiefer;
  if (!k || k.lage.maullinie.length < 2) return null;
  const spitze = k.lage.maullinie[Math.floor((k.lage.maullinie.length - 1) * 0.85)]!;
  const oben = auf(l.lage[f.kopf]!, spitze), unten = auf(l.lage[k.teil]!, spitze), gelenk = auf(l.lage[f.kopf]!, k.lage.drehpunkt);
  const mund: Punkt = [(oben[0] + unten[0]) / 2, (oben[1] + unten[1]) / 2];
  // Richtung: entlang der Oberlippe, nur ein Drittel des Öffnungswinkels nach unten (die Flamme schießt nach vorn)
  const d: Punkt = [oben[0] - gelenk[0], oben[1] - gelenk[1]];
  const laenge = Math.hypot(d[0], d[1]) || 1;
  const w = -l.kiefer * 0.33, c = Math.cos(w), s = Math.sin(w);
  const richtung: Punkt = [(d[0] * c - d[1] * s) / laenge, (d[0] * s + d[1] * c) / laenge];
  return { mund, richtung, laenge: Math.max(laenge, 0.7 * f.aussehen.kopfLaenge) };
}

/** Umriss einer Zunge (Welt), von der Wurzel am Maul zur gezackten Spitze und zurück. */
function zunge(m: NonNullable<ReturnType<typeof maul>>, staerke: number, schicht: (typeof SCHICHTEN)[number], takt: number, nr: number): Punkt[] {
  const L = m.laenge * REICHWEITE * staerke * schicht.laenge;
  const B = m.laenge * 0.42 * schicht.breite * (0.5 + 0.5 * staerke);
  const [ex, ey] = m.richtung, nx = -ey, ny = ex;
  // die Flamme steigt leicht auf: ihre Achse biegt sich zum Ende hin nach oben (Welt-y)
  const achse = (s: number): Punkt => [m.mund[0] + ex * L * s, m.mund[1] + ey * L * s + L * 0.12 * s * s];
  // an der Wurzel im Maul schmal und rund, zur Mitte hin breit, zur gezackten Spitze wieder etwas schmaler
  const halb = (s: number): number => B * (0.12 + 0.88 * Math.sin(Math.PI * Math.min(1, s / 0.62) * 0.5) ** 0.8) * (1 - 0.35 * Math.max(0, s - 0.62) / 0.38);
  const n = 14, zacken = 3 + (nr % 2);
  const seite = (vz: number): Punkt[] => {
    const pts: Punkt[] = [];
    for (let i = 0; i <= n; i++) {
      const s = (i / n) * 0.82;
      const welle = 1 + 0.16 * Math.sin(s * 11 + takt * 1.7 + nr + vz) + 0.08 * (rausch(takt + i, nr * 7 + (vz > 0 ? 1 : 2)) - 0.5);
      const p = achse(s), h = halb(s) * welle * vz;
      pts.push([p[0] + nx * h, p[1] + ny * h]);
    }
    return pts;
  };
  // Spitze: Zacken quer über das Ende, jede mit eigener Länge
  const spitze: Punkt[] = [];
  for (let z = 0; z < zacken; z++) {
    const q = zacken === 1 ? 0 : z / (zacken - 1) * 2 - 1;
    const s = 0.82 + 0.18 * (0.55 + 0.45 * rausch(takt * 3 + z, nr + 11));
    const p = achse(s), h = halb(0.82) * q * 0.8;
    spitze.push([p[0] + nx * h, p[1] + ny * h]);
    if (z + 1 < zacken) {
      const pz = achse(0.84), hz = halb(0.82) * (q + 1 / (zacken - 1)) * 0.8;
      spitze.push([pz[0] + nx * hz, pz[1] + ny * hz]);
    }
  }
  return [...seite(1), ...spitze.reverse(), ...seite(-1).reverse()];
}

/** Umrisse der Flammenschichten (Welt), außen zuerst; leer ohne Feuer. */
export function flammenUmrisse(f: Gliederfigur, l: Loesung): Punkt[][] {
  if (l.feuer <= 0.01) return [];
  const m = maul(f, l);
  if (!m) return [];
  return SCHICHTEN.map((s, i) => zunge(m, l.feuer, s, l.flackern, i));
}

/** Zeichnet die Flamme mit der Abbildung Welt → Kontext; Schatten wie die Papierteile. */
export function zeichneFlamme(
  ctx: CanvasRenderingContext2D, f: Gliederfigur, l: Loesung, V: Mat, schatten: { farbe: string; weich: number; dx: number; dy: number } | null,
): void {
  const umrisse = flammenUmrisse(f, l);
  if (umrisse.length === 0) return;
  const massstab = Math.hypot(V[0], V[1]);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(0.6, massstab * 0.35);
  ctx.strokeStyle = TUSCHE;
  umrisse.forEach((pts, i) => {
    ctx.beginPath();
    pts.forEach((p, j) => {
      const q = auf(V, p);
      if (j === 0) ctx.moveTo(q[0], q[1]);
      else ctx.lineTo(q[0], q[1]);
    });
    ctx.closePath();
    ctx.save();
    if (schatten) {
      ctx.shadowColor = schatten.farbe;
      ctx.shadowBlur = schatten.weich;
      ctx.shadowOffsetX = schatten.dx;
      ctx.shadowOffsetY = schatten.dy;
    }
    ctx.fillStyle = SCHICHTEN[i]!.farbe;
    ctx.globalAlpha = Math.min(1, 0.4 + l.feuer);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = Math.min(1, 0.4 + l.feuer);
    ctx.stroke();
  });
  ctx.restore();
}
