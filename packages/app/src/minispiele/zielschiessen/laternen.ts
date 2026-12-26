/**
 * Kalte Laternen der Laternen-Probe (K10, `laterne-licht`): Die Ziele hängen von Anfang an an Ketten von der Decke, je
 * eine gemalte Laterne aus Messing und bereiftem Glas mit einer Kerze, deren Docht in der Mitte des Ziels steht. Getroffen wird, was im Umkreis des Ziels
 * liegt (`schiessstand.imZiel`), je näher dem Docht, desto mehr Punkte – wie bei der Scheibe.
 *
 * Ein Treffer entzündet den Docht ab dem Einschlag des Odems (`LATERNE_LICHT`): Die Kerze flammt auf, das Glas taut
 * und wird warm, ein Lichtschein legt sich um die Laterne und flackert danach ruhig weiter. Ein Fehlschuss lässt sie kalt
 * (der Ruß daneben kommt aus `zeichnen.ts`). Ohne Bewegung (Einstellung) brennt sie gleich ruhig.
 */
import type { schiessstand } from '@drachen/kern';
import type { BildId } from '../../raeume/typen.ts';
import { kulissenBild } from '../kulissenbild.ts';

/** Zeiten ab dem Einschlag (s): bis die Flamme steht und bis das Glas ganz aufgetaut ist. */
const LATERNE_LICHT = { flamme: 0.5, tauen: 1.2 } as const;

/**
 * Größe der gezeichneten Laterne zum Trefferkreis (`ZielLage.r`, Kern). Kleiner gezeichnet (L2, Auftraggeber
 * 2026-12-07: „Laternen kleiner“); der Trefferkreis bleibt, die Probe wird dadurch nicht schwerer.
 */
const LATERNE_GROESSE = 0.65;

/**
 * Gemalte Laterne, kalt und brennend deckungsgleich (`werkzeuge/raeume/einzelbilder.py`). `hoehe` in Radien der
 * gezeichneten Laterne; `docht` ist der Punkt im Bild (Anteile von Breite und Höhe), an dem gewertet wird.
 */
const LATERNE_BILD = {
  kalt: 'minispiele/laterne-kalt', brennend: 'minispiele/laterne-brennend', hoehe: 3, docht: [0.49, 0.61],
} as const satisfies { kalt: BildId; brennend: BildId; hoehe: number; docht: readonly [number, number] };

const FARBEN = { messingHell: '#c39a4a', kette: '#4a4034' } as const;

const glatt = (u: number): number => {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
};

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

/** Die Laterne mit dem Docht in der Mitte der Lage; `warm` (0–1) blendet von kalt nach brennend über. */
function gehaeuse(ctx: CanvasRenderingContext2D, l: schiessstand.ZielLage, warm: number): void {
  // Beide gleich anstoßen, damit die brennende beim Treffer bereitsteht
  const kalt = kulissenBild(LATERNE_BILD.kalt), brennend = kulissenBild(LATERNE_BILD.brennend);
  // Solange die Bilder laden, sind nur Kette und (beim Ziel, das dran ist) der Trefferkreis zu sehen
  if (!kalt || !brennend) return;
  const h = LATERNE_BILD.hoehe * l.r, b = (h * kalt.naturalWidth) / kalt.naturalHeight;
  const male = (bild: HTMLImageElement): void => ctx.drawImage(bild, l.x - LATERNE_BILD.docht[0] * b, l.y - LATERNE_BILD.docht[1] * h, b, h);
  if (warm < 1) male(kalt);
  if (warm <= 0) return;
  ctx.save();
  ctx.globalAlpha *= warm;
  male(brennend);
  ctx.restore();
}

/** Flackerndes Licht der Flamme auf dem Glas. */
function flamme(ctx: CanvasRenderingContext2D, l: schiessstand.ZielLage, groesse: number, zeit: number): void {
  if (groesse <= 0) return;
  const flackern = 0.75 + Math.sin(zeit * 13) * 0.14 + Math.sin(zeit * 7.3) * 0.11;
  const y = l.y - l.r * 0.25, weite = l.r * 0.55;
  const g = ctx.createRadialGradient(l.x, y, 0, l.x, y, weite);
  g.addColorStop(0, `rgba(255, 244, 200, ${0.6 * groesse * flackern})`);
  g.addColorStop(1, 'rgba(255, 200, 90, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(l.x, y, weite, 0, Math.PI * 2);
  ctx.fill();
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
  ctx.save();
  // bis in den Ring der Laterne, der davor liegt
  kette(ctx, l, l.y - (LATERNE_BILD.docht[1] - 0.02) * LATERNE_BILD.hoehe * l.r);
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
