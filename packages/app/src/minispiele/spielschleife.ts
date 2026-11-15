/**
 * Spielschleife für Minispiele: Spielzeit mit Pause, Bildschleife über requestAnimationFrame,
 * optionales Anhalten bei einer festen Spielzeit (Testmodus, Bildschirmfotos).
 */
export class Spielschleife {
  private beginn = 0;
  private pausiertSeit: number | null = null;
  private pausen = 0;
  private bild = 0;
  private aktiv = false;
  private readonly beiBild: (spielzeit: number) => void;
  private readonly haltBei: number | undefined;
  private readonly beiHalt: (() => void) | undefined;

  /**
   * @param beiBild wird je Bild mit der aktuellen Spielzeit (s) aufgerufen
   * @param haltBei bei dieser Spielzeit (s) anhalten und das letzte Bild stehen lassen
   * @param beiHalt wird einmal aufgerufen, wenn das letzte Bild beim Halt gezeichnet ist (Haken für Prüfungen)
   */
  constructor(beiBild: (spielzeit: number) => void, haltBei?: number, beiHalt?: () => void) {
    this.beiBild = beiBild;
    this.haltBei = haltBei;
    this.beiHalt = beiHalt;
  }

  starten(): void {
    this.beginn = performance.now();
    this.aktiv = true;
    this.bild = requestAnimationFrame(this.schleife);
  }

  /** Spielzeit in s zu einem Zeitstempel (performance.now() oder Event.timeStamp). */
  spielzeit(zeitstempel: number = performance.now()): number {
    const bezug = this.pausiertSeit ?? zeitstempel;
    const t = (Math.min(bezug, zeitstempel) - this.beginn - this.pausen) / 1000;
    return this.haltBei !== undefined ? Math.min(t, this.haltBei) : t;
  }

  get pausiert(): boolean {
    return this.pausiertSeit !== null;
  }

  pausieren(): void {
    if (!this.aktiv || this.pausiertSeit !== null) return;
    this.pausiertSeit = performance.now();
  }

  fortsetzen(): void {
    if (this.pausiertSeit === null) return;
    this.pausen += performance.now() - this.pausiertSeit;
    this.pausiertSeit = null;
  }

  stoppen(): void {
    this.aktiv = false;
    cancelAnimationFrame(this.bild);
  }

  private readonly schleife = (): void => {
    if (!this.aktiv) return;
    const t = this.spielzeit();
    this.beiBild(t);
    if (this.haltBei !== undefined && t >= this.haltBei) {
      this.aktiv = false;
      this.beiHalt?.();
      return;
    }
    if (this.aktiv) this.bild = requestAnimationFrame(this.schleife);
  };
}

/**
 * Passt die Pixelgröße eines Canvas an seine angezeigte Größe an und liefert den Maßstab
 * von logischen Koordinaten auf Pixel.
 */
export function canvasAnpassen(canvas: HTMLCanvasElement, logischeBreite: number): number {
  const dichte = Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
  const breite = Math.max(1, Math.round(canvas.clientWidth * dichte));
  const hoehe = Math.max(1, Math.round(canvas.clientHeight * dichte));
  if (canvas.width !== breite || canvas.height !== hoehe) {
    canvas.width = breite;
    canvas.height = hoehe;
  }
  return breite / logischeBreite;
}
