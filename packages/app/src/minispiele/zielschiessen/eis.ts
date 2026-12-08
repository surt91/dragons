/**
 * Eisstücke der Firn-Probe (ADR 0045, Auftraggeber 2026-12-07): Die Ziele liegen von Anfang an auf dem Firn des
 * Kraters, je ein gemalter Brocken aus klarem Eis mit einem blauen Kern in der Mitte (`EIS_BROCKEN`). Getroffen wird, was im Umkreis des
 * Ziels liegt (`schiessstand.imZiel`), je näher dem Kern, desto stärker der Treffer – wie bei der Scheibe. Wo die
 * Stücke liegen, steht im Kern (`STEHENDE_ZIELE.liegend`), hier nur, wie sie aussehen.
 *
 * Ein Treffer ab dem Mindest-Ring bricht das Stück ab dem Einschlag des Odems (`EIS_BRUCH`): ein heller Blitz, Splitter
 * fliegen auseinander und fallen, Dampf steigt auf, zurück bleibt eine Schmelzpfütze mit ein paar Bruchstücken. Ein zu
 * schwacher Treffer hinterlässt nur einen Schmelzfleck mit Rissen (`eisRiss`). Ohne Bewegung (Einstellung) liegt
 * gleich die Pfütze da.
 */
import type { schiessstand } from '@drachen/kern';
import { kulissenBild } from '../kulissenbild.ts';
import type { BildId } from '../../raeume/typen.ts';

/** Zeiten ab dem Einschlag (s): Blitz, Flug der Splitter, Dampf bis er dünn wird. */
const EIS_BRUCH = { blitz: 0.18, splitter: 1.1, dampf: 2.6 } as const;

/**
 * Gemalte Eisbrocken (P6, `werkzeuge/raeume/boden_parallax.py`, Aufträge `firn-eis-…`), reihum je Platz von links: ein
 * hoher Zacken, ein breiter Block, ein schiefer Splitter. `breite` in Radien des Trefferkreises (`ZielLage.r`, Kern),
 * die Höhe folgt dem Bild; `anker` ist der Punkt im Bild (Anteile von Breite und Höhe), der auf dem Boden des
 * Trefferkreises steht. Der Brocken füllt den Kreis fast aus, damit man trifft, was man sieht.
 */
const EIS_BROCKEN: readonly { readonly bild: BildId; readonly breite: number; readonly anker: readonly [number, number] }[] = [
  { bild: 'minispiele/firn-eis-1', breite: 1.7, anker: [0.5, 0.96] },
  { bild: 'minispiele/firn-eis-2', breite: 2.0, anker: [0.5, 0.96] },
  { bild: 'minispiele/firn-eis-3', breite: 1.55, anker: [0.5, 0.96] },
];

/** Größe der Effekte (Splitter, Pfütze, Dampf) zum Trefferkreis. */
const EIS_GROESSE = 0.92;

/** Splitter beim Bersten: Richtung (Winkel, 0 = rechts, nach oben negativ), Tempo (Radien je s) und Größe. */
const SPLITTER: readonly (readonly [number, number, number])[] = [
  [-2.6, 2.6, 0.2], [-2.0, 3.2, 0.15], [-1.55, 3.6, 0.22], [-1.1, 3.1, 0.16], [-0.5, 2.7, 0.19],
  [-2.95, 2.0, 0.12], [-0.2, 2.2, 0.13], [-1.8, 2.2, 0.11], [-1.3, 2.5, 0.14],
];

const FARBEN = {
  tusche: 'rgba(28, 44, 62, 0.95)',
  eis: 'rgba(214, 236, 248, 0.92)',
  pfuetze: 'rgba(120, 170, 214, 0.55)', schatten: 'rgba(70, 90, 110, 0.25)',
  dampf: 'rgba(252, 253, 255, 0.95)', dampfRand: 'rgba(176, 196, 218, 0.6)', splitterRand: 'rgba(28, 44, 62, 0.55)',
} as const;

const glatt = (u: number): number => {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
};

/** Ein liegendes Eisstück mit seinem Schatten auf dem Firn; die Mitte der Lage (dort wird gewertet) liegt im Brocken. */
function eisstueck(ctx: CanvasRenderingContext2D, l: schiessstand.ZielLage, platz: number): void {
  const r = l.r * EIS_GROESSE;
  const fuss = l.y + l.r;
  ctx.fillStyle = FARBEN.schatten;
  ctx.beginPath();
  ctx.ellipse(l.x + r * 0.15, fuss - r * 0.02, r * 1.1, r * 0.17, 0, 0, Math.PI * 2);
  ctx.fill();
  // Alle Brocken gleich anstoßen, damit kein Ziel später erscheint als die anderen
  for (const b of EIS_BROCKEN) kulissenBild(b.bild);
  const brocken = EIS_BROCKEN[platz % EIS_BROCKEN.length]!;
  // Solange das Bild lädt, stehen nur Schatten und (beim Ziel, das dran ist) der Trefferkreis da
  const img = kulissenBild(brocken.bild);
  if (!img) return;
  const b = brocken.breite * l.r;
  const h = (b * img.naturalHeight) / img.naturalWidth;
  ctx.drawImage(img, l.x - brocken.anker[0] * b, fuss - brocken.anker[1] * h, b, h);
}

/** Schmelzpfütze mit ein paar Bruchstücken, wo das Eisstück lag. */
function pfuetze(ctx: CanvasRenderingContext2D, l: schiessstand.ZielLage, anteil: number): void {
  const r = l.r * EIS_GROESSE;
  const fuss = l.y + l.r;
  ctx.globalAlpha = anteil;
  ctx.fillStyle = FARBEN.pfuetze;
  ctx.beginPath();
  ctx.ellipse(l.x, fuss - r * 0.02, r * 1.0, r * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = FARBEN.eis;
  ctx.strokeStyle = FARBEN.splitterRand;
  ctx.lineWidth = 1;
  for (const [dx, h, b] of [[-0.55, 0.2, 0.16], [0.08, 0.12, 0.2], [0.5, 0.26, 0.12]] as const) {
    // kantige Bruchstücke, schief abgebrochen
    ctx.beginPath();
    ctx.moveTo(l.x + (dx - b) * r, fuss);
    ctx.lineTo(l.x + (dx - b * 0.4) * r, fuss - h * r);
    ctx.lineTo(l.x + (dx + b * 0.5) * r, fuss - h * 0.6 * r);
    ctx.lineTo(l.x + (dx + b) * r, fuss);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Fliegende Splitter, `u` = Sekunden seit dem Einschlag. */
function splitter(ctx: CanvasRenderingContext2D, l: schiessstand.ZielLage, u: number): void {
  if (u >= EIS_BRUCH.splitter) return;
  const r = l.r * EIS_GROESSE;
  const schwere = r * 9;
  ctx.globalAlpha = 1 - glatt(u / EIS_BRUCH.splitter);
  ctx.fillStyle = FARBEN.eis;
  ctx.strokeStyle = FARBEN.tusche;
  ctx.lineWidth = 1;
  SPLITTER.forEach(([winkel, tempo, groesse], i) => {
    const x = l.x + Math.cos(winkel) * tempo * r * u;
    const y = l.y + Math.sin(winkel) * tempo * r * u + 0.5 * schwere * u * u;
    const g = groesse * r, d = u * (4 + i);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(d) * g, y + Math.sin(d) * g);
    ctx.lineTo(x + Math.cos(d + 2.3) * g * 0.7, y + Math.sin(d + 2.3) * g * 0.7);
    ctx.lineTo(x + Math.cos(d + 4.1) * g * 0.8, y + Math.sin(d + 4.1) * g * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
}

/** Dampf steigt in Schwaden auf und wird dünn; danach dampft die Pfütze nur noch leicht. */
function dampf(ctx: CanvasRenderingContext2D, l: schiessstand.ZielLage, u: number, zeit: number): void {
  const r = l.r * EIS_GROESSE;
  const stark = 1 - 0.75 * glatt(u / EIS_BRUCH.dampf);
  for (let i = 0; i < 6; i++) {
    // jede Schwade läuft reihum durch: steigt, wächst und verblasst
    const phase = (zeit * 0.45 + i / 6) % 1;
    const x = l.x + (i - 2.5) * r * 0.28 + Math.sin(zeit * 1.7 + i) * r * 0.12;
    const y = l.y + r * 0.6 - phase * r * 2.4;
    const groesse = r * (0.25 + phase * 0.4);
    ctx.globalAlpha = stark * Math.sin(Math.PI * phase);
    const g = ctx.createRadialGradient(x, y, 0, x, y, groesse);
    g.addColorStop(0, FARBEN.dampf);
    g.addColorStop(0.55, FARBEN.dampfRand);
    g.addColorStop(1, 'rgba(170, 190, 212, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, groesse, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function zeichneEis(
  ctx: CanvasRenderingContext2D, l: schiessstand.ZielLage, platz: number,
  zustand: { readonly dran: boolean; readonly bruchSeit: number | null; readonly bewegung: boolean }, zeit: number,
): void {
  ctx.save();
  if (zustand.bruchSeit === null) {
    if (zustand.dran) {
      // Wo gewertet wird: ein heller, gestrichelter Kreis um den Kern
      ctx.strokeStyle = 'rgba(40, 90, 150, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.globalAlpha = 0.95;
    }
    eisstueck(ctx, l, platz);
    ctx.restore();
    return;
  }
  const u = zustand.bewegung ? zustand.bruchSeit : Infinity;
  pfuetze(ctx, l, glatt(u / EIS_BRUCH.blitz));
  if (u < EIS_BRUCH.blitz) {
    // Blitz beim Bersten: das Stück leuchtet auf und vergeht
    ctx.globalAlpha = 1 - u / EIS_BRUCH.blitz;
    eisstueck(ctx, l, platz);
    const b = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r * 1.4);
    b.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    b.addColorStop(1, 'rgba(200, 230, 255, 0)');
    ctx.fillStyle = b;
    ctx.beginPath();
    ctx.arc(l.x, l.y, l.r * 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  splitter(ctx, l, u);
  if (zustand.bewegung) dampf(ctx, l, u, zeit);
  ctx.restore();
}

/** Zu schwacher Treffer: ein Schmelzfleck mit strahlenförmigen Rissen, das Eisstück bleibt liegen. */
export function eisRiss(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.fillStyle = 'rgba(120, 170, 214, 0.55)';
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.9, r * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(28, 44, 62, 0.85)';
  ctx.lineWidth = Math.max(1, r * 0.12);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = i * 1.31 + 0.4, l = r * (1.4 + (i % 2) * 0.7);
    ctx.moveTo(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3);
    ctx.lineTo(x + Math.cos(a + 0.15) * l * 0.6, y + Math.sin(a + 0.15) * l * 0.6);
    ctx.lineTo(x + Math.cos(a - 0.1) * l, y + Math.sin(a - 0.1) * l);
  }
  ctx.stroke();
  ctx.restore();
}
