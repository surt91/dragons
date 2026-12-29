/**
 * Schatten bewegter Papierteile ohne Weichzeichner in jedem Bild (ADR 0066): `shadowBlur` rechnet den Schatten bei jedem
 * Setzen neu und kostete in Firefox auf einem Handy mehr als alles übrige Zeichnen. Starre Teile bekommen ihren
 * Schatten einmal vorab (`mitTeilschatten`), die Häute, die in jedem Bild anders aussehen, aus einer verkleinerten
 * Kopie (`Hautschatten`).
 */

import { Bogen, type Bogenplatz } from './bogen.ts';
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

/** Schattenbild eines starren Teils auf seinem Bogen: `k` Schattenpixel je Bildpixel, `rand` Schattenpixel um das Bild. */
interface Teilschatten { k: number; rand: number; platz: Bogenplatz }
/** Schatten aller starren Teile einer Figur für einen Maßstab und eine Schattenart. */
interface Schattenbogen { farbe: string; weich: number; teile: ReadonlyMap<HTMLCanvasElement, Teilschatten> }
const schattenboegen = new Massstabsvorrat<object, Schattenbogen>();

/** Weichzeichnung im Schattenbild (Pixel): Weicheres wird kleiner gezeichnet statt weiter gerechnet. */
const WEICH_IM_BILD = 2.5;

/** Alle Schatten entstehen beim ersten Bedarf in einem Zug: Im Wechsel mit dem Malen kopierte der Browser jedes Mal den Bogen. */
function schattenbogenZeichnen(bilder: readonly HTMLCanvasElement[], farbe: string, weich: number, sk: number): Schattenbogen {
  const k = Math.min(1, (sk * WEICH_IM_BILD) / weich), imBild = (weich * k) / sk;
  const rand = Math.ceil(imBild * 1.5) + 1;
  const masse = bilder.map((bild) => ({ bild, b: Math.ceil(bild.width * k) + 2 * rand, h: Math.ceil(bild.height * k) + 2 * rand }));
  const bogen = new Bogen(1.3 * masse.reduce((s, m) => s + m.b * m.h, 0));
  const teile = new Map(masse.map(({ bild, b, h }) => {
    const { ctx, platz } = bogen.platz(b, h), weit = ctx.canvas.width;
    ctx.save();
    ctx.beginPath();
    ctx.rect(platz.sx, platz.sy, b, h);
    ctx.clip();
    ctx.shadowColor = farbe;
    ctx.shadowBlur = imBild;
    // nur der Schatten: Das Bild selbst liegt links neben dem Bogen
    ctx.shadowOffsetX = weit;
    ctx.drawImage(bild, platz.sx + rand - weit, platz.sy + rand, bild.width * k, bild.height * k);
    ctx.restore();
    return [bild, { k, rand, platz }] as const;
  }));
  return { farbe, weich, teile };
}

/** Starre Teile einer Figur: ihre Bilder auf Bögen; der Schlüssel ist das Bild des Teils. */
export type Teilebogen = ReadonlyMap<HTMLCanvasElement, Bogenplatz>;

/**
 * Setzt ein Teil, dessen Bild sich nicht mehr ändert, bei (x, y) der eingestellten Abbildung samt seinem Schatten.
 * `sk`: Zielpixel je Bildpixel der ganzen Figur (nicht des einzelnen Teils, das sich in der Bewegung verkürzen kann).
 */
export function mitTeilschatten(ctx: CanvasRenderingContext2D, teile: Teilebogen, bild: HTMLCanvasElement, x: number, y: number, s: Papierschatten, sk: number): void {
  const p = teile.get(bild);
  if (!p) return;
  // auch die Weichheit stammt aus der Abbildung des Kontexts (`skaliert`) und schwankt mit der Neigung in den letzten Stellen
  const weich = massstabStufe(s.weich);
  const bogen = schattenboegen.hole(teile, sk, (stufe) => schattenbogenZeichnen([...teile.keys()], s.farbe, weich, stufe), (b) => b.farbe === s.farbe && b.weich === weich);
  const { k, rand, platz: t } = bogen.teile.get(bild)!, m = ctx.getTransform();
  // der Versatz gilt wie bei `shadowOffsetX/Y` in Pixeln, unabhängig von der Drehung des Teils
  ctx.setTransform(m.a, m.b, m.c, m.d, m.e + s.dx, m.f + s.dy);
  ctx.drawImage(t.bild, t.sx, t.sy, t.b, t.h, x - rand / k, y - rand / k, t.b / k, t.h / k);
  ctx.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
  ctx.drawImage(p.bild, p.sx, p.sy, p.b, p.h, x, y, p.b, p.h);
}

/** Rand (Pixel der kleinen Leinwand) um jeden Umriss: So weit streut das Vergrößern. */
export const HAUTSCHATTEN_RAND = 2;

/**
 * Schatten aller Häute einer Figur: ihre Umrisse, auf 1/`weich` verkleinert, nebeneinander auf einer kleinen Leinwand. Beim
 * Setzen wieder vergrößert, sind sie so weich wie mit `shadowBlur = weich` (beide streuen um `weich / 2` Pixel). Die
 * Umrisse werden gleich klein gemalt: Aus den fertig gemalten Häuten stufenweise verkleinert, wechselte der Browser je
 * Drache und Bild drei- bis viermal die Leinwand, und das kostete auf Handys mehr als alles übrige Zeichnen (ADR 0066).
 */
export class Hautschatten {
  private ctx: CanvasRenderingContext2D | null = null;
  /** Zielpixel je Pixel der kleinen Leinwand. */
  faktor = 1;

  /** Leere Leinwand für Umrisse auf `b` × `h` kleinen Pixeln. */
  beginnen(b: number, h: number, faktor: number): CanvasRenderingContext2D {
    this.faktor = faktor;
    const ctx = (this.ctx ??= neueLeinwand(1, 1)), c = ctx.canvas;
    if (c.width < b || c.height < h) {
      c.width = Math.max(c.width, Math.ceil(b));
      c.height = Math.max(c.height, Math.ceil(h));
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, c.width, c.height);
    return ctx;
  }

  /** Färbt die gemalten Umrisse als Schatten. */
  faerben(s: Papierschatten): void {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = s.farbe;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }

  /**
   * Setzt den Schatten eines Umrisses (`sx`, `sy`, `b`, `h` auf der kleinen Leinwand) an seine Stelle: `x0`, `y0` ist seine
   * linke obere Ecke in kleinen Pixeln des Ziels, dessen Abbildung in Pixeln stehen muss.
   */
  setzen(ctx: CanvasRenderingContext2D, a: { sx: number; sy: number; b: number; h: number; x0: number; y0: number }, s: Papierschatten): void {
    if (!this.ctx) return;
    const f = this.faktor, r = HAUTSCHATTEN_RAND, b = a.b + 2 * r, h = a.h + 2 * r;
    ctx.drawImage(this.ctx.canvas, a.sx - r, a.sy - r, b, h, (a.x0 - r) * f + s.dx, (a.y0 - r) * f + s.dy, b * f, h * f);
  }
}
