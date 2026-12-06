/**
 * Kulisse des Bodenrennens (ADR 0017, 0044): ein Geröllhang in Seitenansicht, oben im Bild ist hangauf. Gemalte,
 * nahtlos kachelbare Parallax-Ebenen (Himmel, ferne Grate, Hang, naher Rand) und freigestellte Gelände-Sprites
 * (Felsbrocken, Geröll, Felsplatte, Sonnenstein), jeweils dort, wo der Kern sie wertet. Solange die Bilder nachladen,
 * zeichnet `felsLandschaft` den Hang prozedural und das Gelände als einfache Formen.
 */
import { RENNLAUF, rennlauf } from '@drachen/kern';
import { kulissenBild } from '../kulissenbild.ts';
import type { BildId } from '../../raeume/typen.ts';

/** Ausschnitt, den die Kulisse braucht (logische Pixel 960 × 540, Welt → Bild mit `s`). */
export interface FelsBild {
  readonly breite: number;
  readonly hoehe: number;
  readonly s: number;
  readonly zeit: number;
  readonly bewegung: boolean;
}

/** Fester Pseudozufall je Ganzzahl (für Steine, die beim Rollen der Kamera an ihrem Platz bleiben). */
function wuerfel(i: number, k = 0): number {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function grat(x: number, saat: number, hoehe: number): number {
  // spitzer als die Hügel des Flugrennens: Beträge der Wellen ergeben Zacken
  return (
    Math.abs(Math.sin(x * 0.0019 + saat)) * hoehe * 0.6 +
    Math.abs(Math.sin(x * 0.0061 + saat * 1.7)) * hoehe * 0.3 +
    Math.sin(x * 0.017 + saat * 0.4) * hoehe * 0.08
  );
}

/** Himmel, ferne Grate und der Hang, auf dem das Rennen läuft. */
export function felsLandschaft(ctx: CanvasRenderingContext2D, b: FelsBild, kameraX: number): void {
  const { breite, hoehe } = b;
  const himmel = ctx.createLinearGradient(0, 0, 0, hoehe * 0.4);
  himmel.addColorStop(0, '#c6d3d2');
  himmel.addColorStop(1, '#ecdcc0');
  ctx.fillStyle = himmel;
  ctx.fillRect(0, 0, breite, hoehe);

  // ferne Grate (blass, bläulich) hinter dem Hang
  for (const [parallaxe, basis, h, farbe] of [[0.1, 120, 70, '#c4c3c4'], [0.22, 150, 60, '#b3aa9a']] as const) {
    ctx.fillStyle = farbe;
    ctx.beginPath();
    ctx.moveTo(0, hoehe);
    for (let sx = 0; sx <= breite + 8; sx += 8) ctx.lineTo(sx, basis - grat(kameraX * parallaxe + sx, parallaxe * 10, h));
    ctx.lineTo(breite, hoehe);
    ctx.closePath();
    ctx.fill();
  }

  // der Hang: oben die Kante knapp über der Rennbahn, nach unten dunkler
  const oben = RENNLAUF.decke * b.s - 14;
  const hang = ctx.createLinearGradient(0, oben, 0, hoehe);
  hang.addColorStop(0, '#cbb894');
  hang.addColorStop(0.5, '#b49c76');
  hang.addColorStop(1, '#8f7a5a');
  ctx.fillStyle = hang;
  ctx.beginPath();
  ctx.moveTo(0, hoehe);
  for (let sx = 0; sx <= breite + 8; sx += 8) ctx.lineTo(sx, oben - grat(kameraX * 0.6 + sx, 3, 16));
  ctx.lineTo(breite, hoehe);
  ctx.closePath();
  ctx.fill();

  // Felsbänder: schräge Schichtlinien, mit der Kamera
  ctx.strokeStyle = 'rgba(96, 74, 48, 0.28)';
  ctx.lineWidth = 2;
  for (let k = 0; k < 6; k++) {
    const y0 = oben + 50 + k * 80;
    ctx.beginPath();
    for (let sx = 0; sx <= breite + 10; sx += 10) {
      const wx = kameraX + sx;
      const y = y0 + Math.sin(wx * 0.004 + k) * 10 + Math.sin(wx * 0.013 + k * 2) * 4;
      if (sx === 0) ctx.moveTo(sx, y);
      else ctx.lineTo(sx, y);
    }
    ctx.stroke();
  }

  // Geröll: feste Steine je Raster, mit der Kamera
  const raster = 46;
  for (let i = Math.floor(kameraX / raster) - 1; i < Math.floor(kameraX / raster) + Math.ceil(breite / raster) + 2; i++) {
    for (let k = 0; k < 3; k++) {
      const sx = i * raster - kameraX + wuerfel(i, k) * raster;
      const sy = oben + 20 + wuerfel(i, k + 7) * (hoehe - oben - 30);
      const r = 3 + wuerfel(i, k + 13) * 7;
      stein(ctx, sx, sy, r, wuerfel(i, k + 21));
    }
  }
}

/** Ein Stein: unregelmäßiges Vieleck mit heller Kante oben und Schatten unten. */
function stein(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, form: number): void {
  ctx.beginPath();
  const ecken = 6;
  for (let e = 0; e < ecken; e++) {
    const w = (e / ecken) * Math.PI * 2 + form;
    const rr = r * (0.75 + 0.35 * wuerfel(e, form * 100));
    const px = x + Math.cos(w) * rr * 1.3;
    const py = y + Math.sin(w) * rr * 0.8;
    if (e === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = form > 0.5 ? '#9c8a70' : '#a8977b';
  ctx.fill();
  ctx.strokeStyle = 'rgba(70, 52, 34, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

/** Gemalte Parallax-Ebenen des Bodenrennens (Qwen-Image 2.1, `werkzeuge/raeume/boden_parallax.py`), kachelbar. */
const BODEN_EBENEN = {
  himmel: { bild: 'minispiele/boden-himmel' as BildId, faktor: 0.03, y: 0, b: 960, h: 540 },
  grate: { bild: 'minispiele/boden-grate-fern' as BildId, faktor: 0.15, y: -20, b: 1280, h: 173 },
  hang: { bild: 'minispiele/boden-hang' as BildId, faktor: 1, y: 30, b: 1500, h: 500 },
  rand: { bild: 'minispiele/boden-rand-nah' as BildId, faktor: 1.15, y: 478, b: 1100, h: 80 },
} as const;

/** Gelände-Sprites (freigestellt, `werkzeuge/raeume/schaustuecke.py`). */
const GELAENDE_BILD = {
  brocken: ['minispiele/boden-brocken-1' as BildId, 'minispiele/boden-brocken-2' as BildId],
  geroell: 'minispiele/boden-geroell' as BildId,
  platte: 'minispiele/boden-felsplatte' as BildId,
  sonnenstein: 'minispiele/boden-sonnenstein' as BildId,
} as const;

function kachel(ctx: CanvasRenderingContext2D, img: HTMLImageElement, versatz: number, y: number, b: number, h: number, breite: number): void {
  const x0 = -(((versatz % b) + b) % b);
  for (let x = x0; x < breite; x += b) ctx.drawImage(img, x, y, b, h);
}

/** Hintergrund des Bodenrennens: gemalte Ebenen, solange sie noch laden die prozedurale Landschaft. */
export function bodenLandschaft(ctx: CanvasRenderingContext2D, b: FelsBild, kameraX: number): void {
  const e = BODEN_EBENEN;
  const bilder = [e.himmel, e.grate, e.hang, e.rand].map((x) => kulissenBild(x.bild));
  if (bilder.some((x) => x === null)) {
    felsLandschaft(ctx, b, kameraX);
    return;
  }
  [e.himmel, e.grate, e.hang, e.rand].forEach((x, i) => kachel(ctx, bilder[i]!, kameraX * x.faktor, x.y, x.b, x.h, b.breite));
}

/** Ein Sprite in die Ellipse eines Felds bzw. eines Kreises; ohne Bild eine einfache Form als Rückfall. */
function sprite(ctx: CanvasRenderingContext2D, id: BildId, x: number, y: number, w: number, h: number, rueckfall: string): void {
  const img = kulissenBild(id);
  if (img) {
    ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
    return;
  }
  ctx.fillStyle = rueckfall;
  ctx.beginPath();
  ctx.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Namen der Gelände-Elemente für die Beschriftung (aus der Kulisse). */
export interface GelaendeNamen {
  readonly brocken: string;
  readonly geroell: string;
  readonly platte: string;
  readonly sonnenstein: string;
}

/**
 * Das Gelände am Hang, an genau den Stellen, die der Kern wertet: Felsplatten und Geröll als Ellipse ihres Felds,
 * Sonnensteine im Feld ihrer Wärme, Felsbrocken in ihrem Trefferkreis (etwas größer gemalt, der Schatten zählt nicht).
 * Gestreifte Brocken liegen verrutscht und blasser da. Der nächste Sonnenstein trägt seinen Namen.
 */
export function gelaende(
  ctx: CanvasRenderingContext2D, b: FelsBild, strecke: rennlauf.Strecke, z: rennlauf.RennZustand, kameraX: number, namen: GelaendeNamen,
): void {
  const s = b.s;
  const sichtbar = (x0: number, x1: number): boolean => (x1 - kameraX) * s > -60 && (x0 - kameraX) * s < b.breite + 60;
  const mitte = (f: rennlauf.Feld) => ({ x: ((f.x0 + f.x1) / 2 - kameraX) * s, y: ((f.y0 + f.y1) / 2) * s, w: (f.x1 - f.x0) * s, h: (f.y1 - f.y0) * s });
  for (const f of strecke.platten) {
    if (!sichtbar(f.x0, f.x1)) continue;
    const m = mitte(f);
    sprite(ctx, GELAENDE_BILD.platte, m.x, m.y, m.w, m.h, 'rgba(214, 196, 160, 0.9)');
  }
  for (const f of strecke.geroell) {
    if (!sichtbar(f.x0, f.x1)) continue;
    const m = mitte(f);
    sprite(ctx, GELAENDE_BILD.geroell, m.x, m.y, m.w, m.h, 'rgba(110, 104, 96, 0.85)');
  }
  for (const t of strecke.thermiken) {
    if (!sichtbar(t.x0, t.x1)) continue;
    const x = ((t.x0 + t.x1) / 2 - kameraX) * s;
    const y = t.mitte * s;
    const puls = b.bewegung ? 1 + Math.sin(b.zeit * 3) * 0.04 : 1;
    sprite(ctx, GELAENDE_BILD.sonnenstein, x, y, (t.x1 - t.x0) * s * puls, t.hoehe * s * puls, 'rgba(240, 186, 110, 0.75)');
    ctx.fillStyle = '#7d2c10';
    ctx.font = '700 14px "Atkinson Hyperlegible Next Variable", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(namen.sonnenstein, x, (t.mitte - t.hoehe / 2) * s - 2);
  }
  strecke.brocken.forEach((br, i) => {
    if (!sichtbar(br.x - br.r, br.x + br.r)) return;
    const gestreift = z.gestreift.includes(i);
    const x = (br.x - kameraX) * s + (gestreift ? 6 : 0);
    const y = br.y * s;
    const d = br.r * 2 * s * 1.35;
    ctx.globalAlpha = gestreift ? 0.6 : 1;
    sprite(ctx, GELAENDE_BILD.brocken[i % 2]!, x, y - d * 0.08, d * 1.25, d, 'rgba(80, 76, 72, 0.95)');
    ctx.globalAlpha = 1;
  });
}
