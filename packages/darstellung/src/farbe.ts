/**
 * Farbhilfen: HSL → RGB und Farbverläufe (Gradient-Map) für die Graustufen-Teile.
 */
import type { Hsl } from '@drachen/kern';

/** RGB, Kanäle 0–1. */
export type Rgb = readonly [number, number, number];
/** Farbverlauf für Schatten, Mittelton und Licht der Graustufen-Malerei. */
export type Rampe = readonly [dunkel: Rgb, mitte: Rgb, hell: Rgb];

const klemme = (x: number, lo = 0, hi = 1): number => Math.max(lo, Math.min(hi, Number.isFinite(x) ? x : 0));

export function hslZuRgb(c: Hsl): Rgb {
  const h = ((((Number.isFinite(c.h) ? c.h : 0) % 360) + 360) % 360) / 360;
  const s = klemme(c.s), l = klemme(c.l);
  const f = (n: number): number => {
    const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l);
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)];
}

/**
 * Farbverlauf aus einer Grundfarbe: dunkler, leicht gesättigter Schatten, die Farbe selbst
 * als Mittelton, ein aufgehelltes, leicht entsättigtes Licht.
 */
export function rampe(c: Hsl, hellFaktor = 0.55): Rampe {
  const l = klemme(c.l), s = klemme(c.s);
  return [
    hslZuRgb({ h: c.h + 4, s: Math.min(1, s * 1.05), l: l * 0.22 }),
    hslZuRgb({ h: c.h, s, l }),
    hslZuRgb({ h: c.h - 4, s: s * 0.8, l: Math.min(0.96, l + (1 - l) * hellFaktor) }),
  ];
}

/** Einfarbiger „Verlauf“. */
export function flach(c: Hsl): Rampe {
  const f = hslZuRgb(c);
  return [f, f, f];
}

export function mitHelligkeit(c: Hsl, l: number): Hsl {
  return { h: c.h, s: c.s, l: klemme(l) };
}

export function hslCss(c: Hsl): string {
  return `hsl(${Math.round(c.h)} ${Math.round(klemme(c.s) * 100)}% ${Math.round(klemme(c.l) * 100)}%)`;
}
