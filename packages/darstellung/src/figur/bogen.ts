/**
 * Sammelbögen für feste Zwischenbilder: viele kleine Bilder auf wenigen Leinwänden. Jede Leinwand, aus der gezeichnet
 * wird, muss Chrome auf Android je Bild einzeln öffnen; das kostete dort mehr als das Zeichnen selbst (ADR 0066).
 */

/** Platz eines Bildes auf einem Bogen. */
export interface Bogenplatz { bild: HTMLCanvasElement; sx: number; sy: number; b: number; h: number }

/** Abstand der Bilder (Pixel), damit beim Abtasten kein Nachbar hereinragt. */
const FUGE = 2;
/** Größte Kantenlänge (Pixel) einer Seite; größere Bilder bekommen eine eigene. */
const SEITE = 1024;

export class Bogen {
  private readonly kante: number;
  private seite: CanvasRenderingContext2D | null = null;
  private x = 0;
  private y = 0;
  private reihe = 0;

  /** `flaeche`: erwarteter Bedarf in Pixeln; kleine Figuren bekommen kleine Seiten. */
  constructor(flaeche: number) {
    this.kante = Math.min(SEITE, Math.ceil(Math.sqrt(flaeche)));
  }

  /** Freier Platz in Reihen auf der laufenden Seite, sonst auf einer neuen. */
  platz(b: number, h: number): { ctx: CanvasRenderingContext2D; platz: Bogenplatz } {
    if (this.seite && this.x + b > this.seite.canvas.width) { this.x = 0; this.y += this.reihe; this.reihe = 0; }
    if (!this.seite || this.x + b > this.seite.canvas.width || this.y + h > this.seite.canvas.height) {
      const c = document.createElement('canvas');
      c.width = Math.max(1, this.kante, b);
      c.height = Math.max(1, this.kante, h);
      const ctx = c.getContext('2d');
      if (!ctx) throw new Error('2D-Kontext nicht verfügbar');
      this.seite = ctx;
      this.x = this.y = this.reihe = 0;
    }
    const platz = { bild: this.seite.canvas, sx: this.x, sy: this.y, b, h };
    this.x += b + FUGE;
    this.reihe = Math.max(this.reihe, h + FUGE);
    return { ctx: this.seite, platz };
  }
}

/** Legt Bilder zusammen auf Bögen, die höchsten zuerst (dichtere Reihen); leere Bilder bekommen keinen Platz. */
export function aufBoegen<K>(bilder: readonly (readonly [K, HTMLCanvasElement])[]): Map<K, Bogenplatz> {
  const voll = bilder.filter(([, c]) => c.width > 0 && c.height > 0).sort((a, b) => b[1].height - a[1].height);
  const bogen = new Bogen(1.2 * voll.reduce((s, [, c]) => s + (c.width + FUGE) * (c.height + FUGE), 0));
  return new Map(voll.map(([k, c]) => {
    const { ctx, platz } = bogen.platz(c.width, c.height);
    ctx.drawImage(c, platz.sx, platz.sy);
    return [k, platz];
  }));
}
