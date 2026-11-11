/**
 * Zustand der Erklärzettel (ADR 0016): Es ist immer höchstens ein Zettel offen. Jedes Info-Zeichen hat eine eigene
 * Kennung; `offen` ist die Kennung des Zeichens, dessen Zettel gerade zu sehen ist.
 */
let zaehler = 0;

class Erklaerung {
  /** Kennung des offenen Info-Zeichens oder `null`. */
  offen = $state<string | null>(null);
  /** Der offene Zettel kam vom Zeigen mit der Maus (schließt wieder, wenn die Maus geht). */
  perZeigen = $state(false);

  neueKennung(): string {
    zaehler += 1;
    return `info-${zaehler}`;
  }

  oeffne(kennung: string, perZeigen = false): void {
    this.offen = kennung;
    this.perZeigen = perZeigen;
  }

  schliesse(kennung?: string): void {
    if (kennung === undefined || this.offen === kennung) {
      this.offen = null;
      this.perZeigen = false;
    }
  }
}

export const erklaerung = new Erklaerung();
