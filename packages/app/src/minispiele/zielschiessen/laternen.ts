/**
 * Kalte Laternen der Laternen-Probe (K10, `laterne-licht`): Die Ziele hängen von Anfang an an Ketten von der Decke, je
 * eine Laterne aus Messing und bereiftem Glas mit einem Docht in der Mitte. Getroffen wird, was im Umkreis des Ziels
 * liegt (`schiessstand.imZiel`), je näher dem Docht, desto mehr Punkte – wie bei der Scheibe.
 *
 * Ein Treffer entzündet den Docht ab dem Einschlag des Odems (`LATERNE_LICHT`): Die Flamme wächst, das Glas taut auf
 * und wird warm, ein Lichtschein legt sich um die Laterne und flackert danach ruhig weiter. Ein Fehlschuss lässt sie kalt
 * (der Ruß daneben kommt aus `zeichnen.ts`). Ohne Bewegung (Einstellung) brennt sie gleich ruhig.
 */
import type { schiessstand } from '@drachen/kern';

/** Zeiten ab dem Einschlag (s): bis die Flamme steht und bis das Glas ganz aufgetaut ist. */
const LATERNE_LICHT = { flamme: 0.5, tauen: 1.2 } as const;

/**
 * Größe der gezeichneten Laterne zum Trefferkreis (`ZielLage.r`, Kern): 1 = Gehäuse 1,25 r breit. Kleiner gezeichnet
 * (L2, Auftraggeber 2026-12-07: „Laternen kleiner“); der Trefferkreis bleibt, die Probe wird dadurch nicht schwerer.
 */
const LATERNE_GROESSE = 0.65;

const FARBEN = {
  tusche: 'rgba(30, 24, 12, 0.95)',
  messing: '#8a6a2e', messingHell: '#c39a4a',
  kalt: 'rgba(176, 198, 214, 0.78)', reif: 'rgba(240, 248, 252, 0.85)',
  warm: 'rgba(255, 214, 140, 0.85)',
  docht: '#2a2118',
  kette: '#4a4034',
} as const;

const glatt = (u: number): number => {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
};

/** Maße einer Laterne um ihren Docht (Mitte der Lage). */
function masse(l: schiessstand.ZielLage) {
  const r = l.r;
  return { breite: r * 1.25, oben: l.y - r * 1.05, unten: l.y + r * 0.85, dach: r * 0.55, ring: r * 0.28 };
}

/** Kette von der Decke (oberer Rand) bis zum Ring: dunkle Glieder mit hellem Messingglanz, damit sie auch vor dunklen Balken zu sehen ist. */
function kette(ctx: CanvasRenderingContext2D, l: schiessstand.ZielLage, bis: number): void {
  const glied = Math.max(4, l.r * 0.22);
  for (const [farbe, breite] of [[FARBEN.kette, 0.1], [FARBEN.messingHell, 0.04]] as const) {
    ctx.strokeStyle = farbe;
    ctx.lineWidth = Math.max(1, l.r * breite);
    for (let y = 0; y < bis; y += glied) {
      ctx.beginPath();
      ctx.ellipse(l.x, y + glied / 2, glied * (Math.floor(y / glied) % 2 ? 0.18 : 0.32), glied * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

/** Gehäuse: Dach, Ring, Glas (kalt bis warm nach `warm` 0–1), Streben und Fuß. */
function gehaeuse(ctx: CanvasRenderingContext2D, l: schiessstand.ZielLage, warm: number): void {
  const m = masse(l);
  const links = l.x - m.breite / 2, rechts = l.x + m.breite / 2;
  ctx.lineJoin = 'round';
  // Glas
  ctx.fillStyle = FARBEN.kalt;
  ctx.fillRect(links, m.oben, m.breite, m.unten - m.oben);
  if (warm > 0) {
    ctx.globalAlpha = warm;
    ctx.fillStyle = FARBEN.warm;
    ctx.fillRect(links, m.oben, m.breite, m.unten - m.oben);
    ctx.globalAlpha = 1;
  }
  // Reif an den Scheiben, taut mit der Wärme
  if (warm < 1) {
    ctx.globalAlpha = 1 - warm;
    ctx.fillStyle = FARBEN.reif;
    for (let k = 0; k < 7; k++) {
      const x = links + m.breite * (0.12 + ((k * 0.37) % 0.78));
      const y = m.oben + (m.unten - m.oben) * (0.1 + ((k * 0.53) % 0.82));
      ctx.beginPath();
      ctx.arc(x, y, l.r * (0.05 + (k % 3) * 0.025), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = FARBEN.tusche;
  ctx.lineWidth = Math.max(1.2, l.r * 0.07);
  ctx.strokeRect(links, m.oben, m.breite, m.unten - m.oben);
  // Mittelstreben
  ctx.lineWidth = Math.max(1, l.r * 0.05);
  ctx.beginPath();
  ctx.moveTo(l.x - m.breite * 0.18, m.oben);
  ctx.lineTo(l.x - m.breite * 0.18, m.unten);
  ctx.moveTo(l.x + m.breite * 0.18, m.oben);
  ctx.lineTo(l.x + m.breite * 0.18, m.unten);
  ctx.stroke();
  // Dach (Messing) mit Ring für die Kette
  ctx.fillStyle = FARBEN.messing;
  ctx.beginPath();
  ctx.moveTo(links - l.r * 0.12, m.oben);
  ctx.lineTo(l.x, m.oben - m.dach);
  ctx.lineTo(rechts + l.r * 0.12, m.oben);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = Math.max(1.2, l.r * 0.07);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(l.x, m.oben - m.dach - m.ring * 0.6, m.ring * 0.6, 0, Math.PI * 2);
  ctx.strokeStyle = FARBEN.messingHell;
  ctx.stroke();
  // Fuß
  ctx.fillStyle = FARBEN.messing;
  ctx.strokeStyle = FARBEN.tusche;
  ctx.beginPath();
  ctx.rect(links - l.r * 0.08, m.unten, m.breite + l.r * 0.16, l.r * 0.2);
  ctx.fill();
  ctx.stroke();
  // Docht in der Mitte (dort wird gewertet)
  ctx.fillStyle = FARBEN.docht;
  ctx.fillRect(l.x - l.r * 0.05, l.y, l.r * 0.1, l.r * 0.3);
  ctx.fillStyle = FARBEN.messingHell;
  ctx.fillRect(l.x - l.r * 0.22, l.y + l.r * 0.3, l.r * 0.44, l.r * 0.12);
}

/** Flamme am Docht, Größe 0–1, mit leichtem Flackern. */
function flamme(ctx: CanvasRenderingContext2D, l: schiessstand.ZielLage, groesse: number, zeit: number): void {
  if (groesse <= 0) return;
  const flackern = 1 + Math.sin(zeit * 13) * 0.06 + Math.sin(zeit * 7.3) * 0.05;
  const h = l.r * 0.6 * groesse * flackern, b = l.r * 0.2 * groesse;
  const fuss = l.y + l.r * 0.02;
  ctx.save();
  ctx.shadowColor = 'rgba(255, 170, 60, 0.9)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(l.x, fuss - h);
  ctx.quadraticCurveTo(l.x + b * 1.3, fuss - h * 0.35, l.x, fuss);
  ctx.quadraticCurveTo(l.x - b * 1.3, fuss - h * 0.35, l.x, fuss - h);
  ctx.fill();
  ctx.fillStyle = '#fff1c2';
  ctx.beginPath();
  ctx.ellipse(l.x, fuss - h * 0.3, b * 0.45, h * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Warmer Lichtschein um die brennende Laterne. */
function schein(ctx: CanvasRenderingContext2D, l: schiessstand.ZielLage, staerke: number, zeit: number): void {
  if (staerke <= 0) return;
  const weite = l.r * (3.2 + Math.sin(zeit * 5.1) * 0.12);
  const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, weite);
  g.addColorStop(0, `rgba(255, 196, 96, ${0.42 * staerke})`);
  g.addColorStop(1, 'rgba(255, 150, 50, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(l.x, l.y, weite, 0, Math.PI * 2);
  ctx.fill();
}

export function zeichneLaterne(
  ctx: CanvasRenderingContext2D, treffer: schiessstand.ZielLage,
  zustand: { readonly dran: boolean; readonly lichtSeit: number | null; readonly bewegung: boolean }, zeit: number,
): void {
  const l = { ...treffer, r: treffer.r * LATERNE_GROESSE };
  const m = masse(l);
  ctx.save();
  kette(ctx, l, m.oben - m.dach - m.ring * 1.2);
  if (zustand.lichtSeit === null) {
    if (zustand.dran) {
      // Wo gewertet wird: ein heller, gestrichelter Kreis um den Docht
      ctx.strokeStyle = 'rgba(255, 244, 214, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(treffer.x, treffer.y, treffer.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.globalAlpha = 0.9;
    }
    gehaeuse(ctx, l, 0);
    ctx.restore();
    return;
  }
  const seit = zustand.bewegung ? zustand.lichtSeit : Infinity;
  const an = glatt(seit / LATERNE_LICHT.flamme);
  const warm = glatt(seit / LATERNE_LICHT.tauen);
  schein(ctx, l, an, zeit);
  gehaeuse(ctx, l, warm);
  flamme(ctx, l, an, zustand.bewegung ? zeit : 0);
  ctx.restore();
}
