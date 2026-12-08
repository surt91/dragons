/**
 * Zeichenplan eines Eis aus `EiAussehen`: das gemalte Graustufen-Ei der Teilebibliothek (Licht von oben links),
 * per Farbverlauf in der Schalenfarbe, darüber die Zeichnung (Maske aus `eiMuster`) in ihrer Farbe und ein
 * Glanzlicht nach `glanz`. Reine Funktion ohne GL.
 *
 * Koordinaten wie beim Drachen: y nach oben, das Ei steht auf dem Boden (y = 0) mit dem stumpfen Ende,
 * Höhe `groesse`, Breite `groesse · form`.
 */
import type { EiAussehen } from '@drachen/kern';
import { flach, hslZuRgb, type Rampe } from '../farbe.ts';
import type { Hsl } from '@drachen/kern';
import type { Rechteck } from '../geometrie/typen.ts';
import type { Punkt } from '../geometrie/vektor.ts';
import { TEILE } from '../teile/manifest.ts';
import { faecher, gitter, netzGrenzen } from '../webgl/netz.ts';
import type { Befehl, Zeichenplan } from '../webgl/plan.ts';

const klemme = (x: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, Number.isFinite(x) ? x : lo));

/** Maße eines Eis in Welt-Einheiten. */
export function eiMasse(ei: EiAussehen): { hoehe: number; breite: number; form: number } {
  const hoehe = klemme(ei.groesse, 1, 2000);
  const form = klemme(ei.form, 0.4, 1.2);
  return { hoehe, breite: hoehe * form, form };
}

/** Weiche Ellipse (Fächer, q = 0 innen, 1 am Rand). */
function ellipse(c: Punkt, rx: number, ry: number, winkel = 0, n = 32): ReturnType<typeof faecher> {
  const w = (winkel * Math.PI) / 180;
  const rand: Punkt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2;
    const x = Math.cos(t) * rx, y = Math.sin(t) * ry;
    rand.push([c[0] + x * Math.cos(w) - y * Math.sin(w), c[1] + x * Math.sin(w) + y * Math.cos(w)]);
  }
  return faecher(c, rand);
}

/**
 * Farbverlauf für Eischalen: Schalen sind hell und matt, der Schatten bleibt deshalb heller und wärmer als bei
 * der Drachenhaut (sonst werden helle Schalen im Kernschatten schmutzig oliv).
 */
export function schalenRampe(c: Hsl, hellFaktor = 0.6): Rampe {
  const l = klemme(c.l, 0, 1), s = klemme(c.s, 0, 1);
  return [
    // Gelbtöne im Schatten Richtung Orange verschieben (sonst oliv), übrige leicht wärmer
    hslZuRgb({ h: c.h + (((c.h % 360) + 360) % 360 >= 35 && ((c.h % 360) + 360) % 360 <= 80 ? -18 : 6), s: Math.min(1, s * 1.1), l: l * 0.42 }),
    hslZuRgb({ h: c.h, s, l }),
    hslZuRgb({ h: c.h - 4, s: s * 0.75, l: Math.min(0.97, l + (1 - l) * hellFaktor) }),
  ];
}

export function eiPlan(ei: EiAussehen): Zeichenplan {
  const { hoehe: H, breite: W, form } = eiMasse(ei);
  const meta = TEILE.ei.meta;
  const [u0, v0, u1, v1] = meta.inhalt;
  const uc = (u0 + u1) / 2;
  // Bild (u, v) → Welt: der deckende Bereich füllt [−W/2, W/2] × [0, H]
  const welt = (u: number, v: number): Punkt => [((u - uc) / (u1 - u0)) * W, ((v1 - v) / (v1 - v0)) * H];
  const befehle: Befehl[] = [];
  const neu = (name: string, netz: Befehl['netz'], material: Befehl['material'], schatten = false): void => {
    if (netz.idx.length > 0) befehle.push({ name, netz, material, schatten });
  };
  const glanz = klemme(ei.glanz, 0, 1);
  const kontrast = klemme(ei.kontrast, 0, 1);

  // Bodenschatten
  neu('bodenschatten', ellipse([0, 0], W * 0.62, Math.max(0.5, W * 0.09)), {
    textur: null, haut: flach({ h: 30, s: 0.25, l: 0.14 }), deckung: 0.32, fadeQ: [1, 0],
  }, true);

  // Schale mit Zeichnung: Musterkoordinate = Bildkoordinate (die Maske liegt im Bildraum, 128 × 96 je Einheit)
  neu('ei', gitter((u, v) => welt(u, v), 4, 4, (u, v) => ({ mu: [u * 128, v * 96] })), {
    textur: 'ei',
    haut: schalenRampe(ei.schale, 0.62),
    musterRampe: schalenRampe(ei.zeichnung, 0.35),
    muster: kontrast,
    musterKante: [0.05, 0.95],
    kontrast: 0.86 + 0.3 * glanz,
  });

  // Glanzlicht oben links: weicher Hof und kleiner, heller Kern
  if (glanz > 0.01) {
    const c = welt(0.34, 0.25);
    neu('glanz', ellipse(c, W * 0.15, H * 0.1, -35), {
      textur: null, haut: flach({ h: 45, s: 0.3, l: 0.97 }), deckung: 0.38 * glanz, fadeQ: [1, 0],
    });
    neu('glanz-kern', ellipse(plus(c, [-W * 0.02, H * 0.01]), W * 0.055, H * 0.035, -35), {
      textur: null, haut: flach({ h: 45, s: 0.2, l: 1 }), deckung: 0.75 * glanz * glanz, fadeQ: [1, 0.2],
    });
  }

  const bbox: Rechteck = { minX: -W / 2, minY: 0, maxX: W / 2, maxY: H };
  for (const b of befehle) {
    if (b.schatten) continue;
    const g = netzGrenzen(b.netz);
    if (!g) continue;
    bbox.minX = Math.min(bbox.minX, g.minX);
    bbox.maxX = Math.max(bbox.maxX, g.maxX);
    bbox.maxY = Math.max(bbox.maxY, g.maxY);
  }
  bbox.minY = 0;
  return {
    befehle,
    bbox,
    schwebt: false,
    muster: { art: 'ei', typ: ei.muster, seed: ei.seed, form },
    pose: 'stehend',
    boden: { x: 0, von: -W * 0.3, bis: W * 0.3, amBoden: true },
    anker: [0, H / 2],
    auge: null,
    portraet: null,
    kopfTief: null,
    kiefer: null,
    kopfAnsatz: null,
    koerper: null,
    halsGelenk: null,
    tuer: null,
  };
}

const plus = (a: Punkt, b: Punkt): Punkt => [a[0] + b[0], a[1] + b[1]];
