/**
 * Kulisse des Bodenrennens (ADR 0017): ein Felspfad am Geröllhang in Seitenansicht, gezeichnet wie die Himmelskulisse
 * des Flugrennens (Canvas 2D, prozedural, keine Bilder). Oben im Bild ist hangauf. Ferne Grate mit Parallaxe, der Hang
 * mit Felsbändern und Geröll, Felstore aus aufgeschichteten Brocken, Sonnensteine als warme Platten.
 */
import { RENNLAUF, rennlauf } from '@drachen/kern';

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

/** Sonnensteine (statt Thermik): warme, flache Platten; Sonnenzeichen statt nur Farbe. */
export function sonnensteine(ctx: CanvasRenderingContext2D, b: FelsBild, strecke: rennlauf.Strecke, kameraX: number, name: string): void {
  const s = b.s;
  for (const t of strecke.thermiken) {
    const x0 = (t.x0 - kameraX) * s;
    const x1 = (t.x1 - kameraX) * s;
    if (x1 < -20 || x0 > b.breite + 20) continue;
    const oben = (t.mitte - t.hoehe / 2) * s;
    const unten = (t.mitte + t.hoehe / 2) * s;
    const glut = ctx.createRadialGradient((x0 + x1) / 2, (oben + unten) / 2, 10, (x0 + x1) / 2, (oben + unten) / 2, Math.max(x1 - x0, unten - oben) / 1.6);
    glut.addColorStop(0, 'rgba(240, 186, 110, 0.55)');
    glut.addColorStop(1, 'rgba(240, 186, 110, 0.12)');
    ctx.fillStyle = glut;
    ctx.beginPath();
    ctx.roundRect(x0, oben, x1 - x0, unten - oben, 40);
    ctx.fill();
    ctx.strokeStyle = 'rgba(168, 64, 28, 0.4)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);
    // kleine Sonnen als Zeichen, sachte pulsierend
    const puls = b.bewegung ? 1 + Math.sin(b.zeit * 3) * 0.12 : 1;
    ctx.strokeStyle = 'rgba(168, 64, 28, 0.6)';
    ctx.lineWidth = 2;
    for (let y = oben + 30; y < unten - 16; y += 56) {
      for (let x = x0 + 30; x < x1 - 16; x += 60) {
        ctx.beginPath();
        ctx.arc(x, y, 6 * puls, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 8; k++) {
          const w = (k / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(w) * 9 * puls, y + Math.sin(w) * 9 * puls);
          ctx.lineTo(x + Math.cos(w) * 13 * puls, y + Math.sin(w) * 13 * puls);
          ctx.stroke();
        }
      }
    }
    ctx.fillStyle = '#7d2c10';
    ctx.font = '700 14px "Atkinson Hyperlegible Next Variable", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(name, (x0 + x1) / 2, oben - 4);
  }
}

/** Pfosten eines Felstors: aufgeschichtete Brocken von der Kante der Lücke weg (`richtung` −1 nach oben, 1 nach unten). */
export function felsPfosten(ctx: CanvasRenderingContext2D, x: number, y: number, richtung: -1 | 1, naechstes: boolean, i: number): void {
  for (let k = 0; k < 4; k++) {
    const r = 15 - k * 1.5 + wuerfel(i, k) * 4;
    const dx = (wuerfel(i, k + 5) - 0.5) * 14;
    stein(ctx, x + dx, y + richtung * (r * 0.6 + k * 17), r, wuerfel(i, k + 9));
  }
  // Markierung am obersten Brocken: rote Farbe des Streckenwarts (Zeichen, nicht nur Farbe: ein Strich)
  ctx.strokeStyle = naechstes ? '#a8401c' : '#b98a5e';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 9, y + richtung * 8);
  ctx.lineTo(x + 9, y + richtung * 8);
  ctx.stroke();
  ctx.lineCap = 'butt';
}
