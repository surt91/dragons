/**
 * Spielschleife für Minispiele: Spielzeit mit Vorlauf und Pause, Bildschleife über requestAnimationFrame, optionales
 * Anhalten bei einer festen Spielzeit (Testmodus, Bildschirmfotos). `pausiert` und `angehalten` sind reaktiv; die
 * gemeinsame Hülle (`Spielbuehne.svelte`) zeigt damit die Pause und setzt den Haken `data-angehalten`.
 */
import { Zeichendichte } from './zeichendichte.ts';

export interface SchleifenOptionen {
  /** Vorlauf (Countdown) in s; die Spielzeit zählt ab seinem Beginn. */
  readonly vorlauf?: number;
  /** Im Testmodus bei dieser Spielzeit nach dem Vorlauf (s) anhalten und das letzte Bild stehen lassen. */
  readonly haltBei?: number | undefined;
}

/**
 * Zahl der Spielschleifen zwischen `starten` und `stoppen` (reaktiv). Solange ein Minispiel läuft, rechnet die App im
 * Leerlauf nichts vor (lib/mustervorrat.svelte.ts).
 */
export const spielschleifen = $state({ laufend: 0 });

export class Spielschleife {
  /** Der Spieler hat angehalten (Pause, Escape, Fenster verborgen). */
  pausiert = $state(false);
  /** Beim Halt (`haltBei`) stehen geblieben, das letzte Bild ist gezeichnet: Haken für Aufnahmen und Prüfungen. */
  angehalten = $state(false);
  private beginn = 0;
  private pausiertSeit: number | null = null;
  private pausen = 0;
  private bild = 0;
  private aktiv = false;
  private gezaehlt = false;
  private zuEnde = false;
  private readonly beiBild: (spielzeit: number) => void;
  private readonly halt: number | undefined;

  /** @param beiBild wird je Bild mit der aktuellen Spielzeit (s, ab Beginn des Vorlaufs) aufgerufen */
  constructor(beiBild: (spielzeit: number) => void, { vorlauf = 0, haltBei }: SchleifenOptionen = {}) {
    this.beiBild = beiBild;
    this.halt = haltBei !== undefined ? haltBei + vorlauf : undefined;
  }

  starten(): void {
    this.beginn = performance.now();
    this.aktiv = true;
    if (!this.gezaehlt) spielschleifen.laufend++;
    this.gezaehlt = true;
    this.bild = requestAnimationFrame(this.schleife);
  }

  /** Spielzeit in s zu einem Zeitstempel (performance.now() oder Event.timeStamp). */
  spielzeit(zeitstempel: number = performance.now()): number {
    const bezug = this.pausiertSeit ?? zeitstempel;
    const t = (Math.min(bezug, zeitstempel) - this.beginn - this.pausen) / 1000;
    return this.halt !== undefined ? Math.min(t, this.halt) : t;
  }

  /** Das Spiel ist zu Ende (Ergebnis gemeldet); danach gibt es keine Pause mehr. */
  get beendet(): boolean {
    return this.zuEnde;
  }

  /** Pause an oder aus (Knopf, Escape). Nach dem Ende ohne Wirkung. */
  umschalten(): void {
    if (this.pausiert) this.fortsetzen();
    else this.pausieren();
  }

  pausieren(): void {
    if (this.zuEnde || this.pausiert) return;
    this.pausiert = true;
    // Steht die Schleife schon (Halt), läuft keine Zeit mehr, die anzuhalten wäre
    if (this.aktiv) this.pausiertSeit = performance.now();
  }

  fortsetzen(): void {
    if (this.zuEnde || !this.pausiert) return;
    this.pausiert = false;
    if (this.pausiertSeit === null) return;
    this.pausen += performance.now() - this.pausiertSeit;
    this.pausiertSeit = null;
  }

  /** Spiel zu Ende: Schleife anhalten, keine Pause mehr. */
  beenden(): void {
    this.zuEnde = true;
    this.stoppen();
  }

  /** Schleife anhalten (Abbau der Komponente). */
  stoppen(): void {
    this.aktiv = false;
    if (this.gezaehlt) spielschleifen.laufend--;
    this.gezaehlt = false;
    cancelAnimationFrame(this.bild);
  }

  private readonly schleife = (): void => {
    if (!this.aktiv) return;
    const t = this.spielzeit();
    this.beiBild(t);
    if (this.halt !== undefined && t >= this.halt) {
      this.aktiv = false;
      this.angehalten = true;
      return;
    }
    if (this.aktiv) this.bild = requestAnimationFrame(this.schleife);
  };
}

/** Pixeldichte, mit der Spielflächen gezeichnet werden: die des Geräts, höchstens 2. */
export const spielflaechenDichte = (): number => Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));

/**
 * Pixelgröße der Leinwand eines Spiels: folgt der angezeigten Größe in der Dichte des Geräts und geht mit der Dichte
 * herunter, wenn das Spiel ruckelt (`Zeichendichte`).
 */
export class Spielflaeche {
  private readonly dichte = new Zeichendichte(spielflaechenDichte());
  private readonly logischeBreite: number;

  constructor(logischeBreite: number) {
    this.logischeBreite = logischeBreite;
  }

  /**
   * Einmal je Bild vor dem Zeichnen: passt die Leinwand an und liefert den Maßstab von logischen Koordinaten auf Pixel.
   * `zaehlt`: falsch, solange das Tempo nichts über das Spiel sagt (Start, Pause, Vorzeichnen).
   */
  massstab(canvas: HTMLCanvasElement, zaehlt: boolean): number {
    this.dichte.bild(performance.now(), zaehlt);
    const { dichte } = this.dichte;
    const breite = Math.max(1, Math.round(canvas.clientWidth * dichte));
    const hoehe = Math.max(1, Math.round(canvas.clientHeight * dichte));
    if (canvas.width !== breite || canvas.height !== hoehe) {
      canvas.width = breite;
      canvas.height = hoehe;
    }
    return breite / this.logischeBreite;
  }
}
