/**
 * Pixeldichte einer Spielleinwand: beginnt mit der vollen und senkt sie stufenweise, wenn das Gerät die Bilder nicht
 * schafft. Bringt eine Stufe nichts (das Gerät zeigt etwa im Stromsparmodus ohnehin nur 30 Bilder je Sekunde), gilt
 * wieder die vorige; nach dem zweiten vergeblichen Versuch bleibt es dabei. Hinauf geht es sonst nicht: Ein Spiel dauert
 * kurz, und Wechsel sieht man.
 *
 * Kennt weder DOM noch Uhr und ist ohne Browser prüfbar.
 */

/**
 * Anteile der vollen Dichte (unter ein Pixel je CSS-Pixel geht es nie) und der mittlere Bildabstand (ms), ab dem es von
 * dort weiter hinuntergeht: unter 40 Bildern je Sekunde ein wenig gröber, auf die gröbste Stufe erst unter gut 30, denn
 * dort wird Schrift im Bild weich.
 */
const STUFEN = [{ anteil: 1, langsamAb: 25 }, { anteil: 0.75, langsamAb: 32 }, { anteil: 0.5, langsamAb: Infinity }] as const;
/** So viel kürzer muss der Bildabstand nach dem Senken sein, damit es sich gelohnt hat. */
const GEWINN = 0.9;
/** Eine einzelne Messung kann täuschen (die Szene wurde gerade voller): So oft wird das Senken versucht. */
const VERSUCHE = 2;

export class Zeichendichte {
  private readonly dichten: readonly number[];
  private stufe = 0;
  private vergeblich = 0;
  private vorher: number | null = null;
  private seit: number | null = null;
  private bilder = 0;

  /** `voll`: Dichte, mit der auf diesem Gerät gezeichnet werden soll. */
  constructor(voll: number) {
    this.dichten = [...new Set(STUFEN.map((s) => Math.max(1, voll * s.anteil)))];
  }

  get dichte(): number {
    return this.dichten[this.stufe]!;
  }

  /** Je Bild rufen, `jetzt` in ms; `zaehlt`: falsch, solange anderes bremst (Laden, Vorzeichnen, Pause). */
  bild(jetzt: number, zaehlt: boolean): void {
    if (this.vergeblich >= VERSUCHE) return;
    if (!zaehlt || this.seit === null) {
      this.seit = zaehlt ? jetzt : null;
      this.bilder = 0;
      return;
    }
    this.bilder++;
    const dauer = jetzt - this.seit;
    if (dauer < 1000) return;
    this.werte(dauer / this.bilder);
    this.seit = null;
  }

  private werte(abstand: number): void {
    if (this.vorher !== null && abstand > this.vorher * GEWINN) {
      this.stufe--;
      this.vergeblich++;
      this.vorher = null;
      return;
    }
    this.vorher = null;
    if (abstand <= STUFEN[this.stufe]!.langsamAb || this.stufe === this.dichten.length - 1) return;
    this.vorher = abstand;
    this.stufe++;
  }
}
