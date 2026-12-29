/**
 * Schatten bewegter Papierteile ohne Weichzeichner in jedem Bild (ADR 0066): `shadowBlur` rechnet den Schatten bei jedem
 * Setzen neu und kostete in Firefox auf einem Handy mehr als alles übrige Zeichnen. Starre Teile bekommen ihren
 * Schatten einmal vorab (`mitTeilschatten`), die Häute, die in jedem Bild anders aussehen, aus einer verkleinerten
 * Kopie (`Hautschatten`).
 */

import { Massstabsvorrat, massstabStufe } from './massstab.ts';

/** Leichter Schatten eines Papierteils; Maße in Pixeln des Kontexts (wie `shadowBlur`, `shadowOffsetX/Y`). */
export interface Papierschatten {
  farbe: string;
  weich: number;
  dx: number;
  dy: number;
}

function neueLeinwand(b: number, h: number): CanvasRenderingContext2D {
  const c = document.createElement('canvas');
  c.width = b;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('2D-Kontext nicht verfügbar');
  return ctx;
}

/** Schattenbild eines starren Teils: `k` Schattenpixel je Bildpixel, `rand` Schattenpixel um das Bild. */
interface Teilschatten { farbe: string; weich: number; k: number; rand: number; bild: HTMLCanvasElement }
const teilschatten = new Massstabsvorrat<HTMLCanvasElement, Teilschatten>();

/** Weichzeichnung im Schattenbild (Pixel): Weicheres wird kleiner gezeichnet statt weiter gerechnet. */
const WEICH_IM_BILD = 2.5;

function teilschattenHolen(bild: HTMLCanvasElement, s: Papierschatten, sk: number): Teilschatten {
  // auch die Weichheit stammt aus der Abbildung des Kontexts (`skaliert`) und schwankt mit der Neigung in den letzten Stellen
  const weich = massstabStufe(s.weich);
  return teilschatten.hole(bild, sk, (stufe) => teilschattenZeichnen(bild, s.farbe, weich, stufe), (t) => t.farbe === s.farbe && t.weich === weich);
}

function teilschattenZeichnen(bild: HTMLCanvasElement, farbe: string, weich: number, sk: number): Teilschatten {
  const k = Math.min(1, (sk * WEICH_IM_BILD) / weich), imBild = (weich * k) / sk;
  const rand = Math.ceil(imBild * 1.5) + 1;
  const b = Math.ceil(bild.width * k) + 2 * rand, h = Math.ceil(bild.height * k) + 2 * rand;
  const ctx = neueLeinwand(b, h);
  ctx.shadowColor = farbe;
  ctx.shadowBlur = imBild;
  // nur der Schatten: Das Bild selbst liegt links neben der Leinwand
  ctx.shadowOffsetX = b;
  ctx.drawImage(bild, rand - b, rand, bild.width * k, bild.height * k);
  return { farbe, weich, k, rand, bild: ctx.canvas };
}

/**
 * Setzt ein Teil, dessen Bild sich nicht mehr ändert, bei (x, y) der eingestellten Abbildung samt seinem Schatten.
 * `sk`: Zielpixel je Bildpixel der ganzen Figur (nicht des einzelnen Teils, das sich in der Bewegung verkürzen kann).
 */
export function mitTeilschatten(ctx: CanvasRenderingContext2D, bild: HTMLCanvasElement, x: number, y: number, s: Papierschatten, sk: number): void {
  if (bild.width === 0 || bild.height === 0) return;
  const t = teilschattenHolen(bild, s, sk), m = ctx.getTransform();
  // der Versatz gilt wie bei `shadowOffsetX/Y` in Pixeln, unabhängig von der Drehung des Teils
  ctx.setTransform(m.a, m.b, m.c, m.d, m.e + s.dx, m.f + s.dy);
  ctx.drawImage(t.bild, x - t.rand / t.k, y - t.rand / t.k, t.bild.width / t.k, t.bild.height / t.k);
  ctx.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
  ctx.drawImage(bild, x, y);
}

/** Pixel, um die der Schatten einer Haut über sie hinausreicht. */
export const schattenRand = (s: Papierschatten): number => Math.ceil(1.5 * Math.max(1, s.weich)) + 1;

/**
 * Schatten aller Häute einer Sammelleinwand: Auf 1/`weich` verkleinert und beim Setzen wieder vergrößert, ist das Bild so
 * weich wie mit `shadowBlur = weich` (beide streuen um `weich / 2` Pixel).
 */
export class Hautschatten {
  private readonly stufen: CanvasRenderingContext2D[] = [];
  private faktor = 1;

  /** Übernimmt den Umriss aus dem Bereich `b` × `h` der Sammelleinwand. */
  aufnehmen(quelle: HTMLCanvasElement, b: number, h: number, s: Papierschatten): void {
    this.faktor = Math.max(1, s.weich);
    let bild = quelle, qb = b, qh = h, rest = this.faktor, i = 0;
    // in Schritten von höchstens 2,5: Größere Sprünge ließen beim Verkleinern Pixel aus (Flimmern)
    do {
      const f = rest > 2.5 ? 2 : rest;
      const zb = qb / f, zh = qh / f;
      const ctx = (this.stufen[i] ??= neueLeinwand(1, 1)), c = ctx.canvas;
      if (c.width < zb || c.height < zh) {
        c.width = Math.max(c.width, Math.ceil(zb));
        c.height = Math.max(c.height, Math.ceil(zh));
      }
      // nicht `copy`: Das legt in Chrome je Aufruf eine Zwischenebene an
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.drawImage(bild, 0, 0, qb, qh, 0, 0, zb, zh);
      bild = c; qb = zb; qh = zh; rest /= f; i++;
    } while (rest > 1);
    this.stufen.length = i;
    const ctx = this.stufen[i - 1]!;
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = s.farbe;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }

  /** Setzt den Schatten des Ausschnitts (`sx`, `sy`, `b`, `h` der Sammelleinwand) unter sein Ziel bei (`x0`, `y0`). */
  setzen(ctx: CanvasRenderingContext2D, a: { sx: number; sy: number; b: number; h: number; x0: number; y0: number }, s: Papierschatten): void {
    const f = this.faktor, r = schattenRand(s), b = a.b + 2 * r, h = a.h + 2 * r;
    ctx.drawImage(this.stufen[this.stufen.length - 1]!.canvas, (a.sx - r) / f, (a.sy - r) / f, b / f, h / f, a.x0 - r + s.dx, a.y0 - r + s.dy, b, h);
  }
}
