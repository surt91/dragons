/**
 * Ausstieg aus einem Minispiel („Später antreten“, „Aufgeben“). Das Minispielfenster stellt ihn bereit; solange ein Spiel läuft,
 * zeigt ihn die Spielbühne neben der Pause, und das Fenster lässt seinen Fuß weg. So bekommt die Bühne dessen Höhe.
 * Ohne Ausstieg (Entwicklerseite) zeigt die Bühne keinen Knopf.
 *
 * Mit `folgen` zählt der Lauf, sobald er beginnt: Während er läuft, heißt der Ausstieg „Aufgeben“ und fragt erst nach.
 */
import { createContext } from 'svelte';

/** Was ein begonnener Lauf nach sich zieht. */
export interface Ausstiegsfolgen {
  /** Nachfrage vor dem Aufgeben: was dann gilt. */
  readonly frage: string;
  /** Der Lauf beginnt (die Spielbühne erscheint). */
  readonly beginn: () => void;
  readonly aufgeben: () => void;
}

export class Ausstieg {
  /** Ein Spiel läuft (die Spielbühne ist zu sehen). */
  laeuft = $state(false);
  /** Die Nachfrage steht offen; die Spielbühne hält das Spiel dafür an. */
  fragt = $state(false);
  /** Beschriftung, solange nichts zählt. */
  readonly text: string;
  readonly folgen: Ausstiegsfolgen | null;
  private readonly aktion: () => void;

  constructor(text: string, aktion: () => void, folgen: Ausstiegsfolgen | null = null) {
    this.text = text;
    this.aktion = aktion;
    this.folgen = folgen;
  }

  /** Beschriftung des Knopfs neben der Pause. */
  get textImSpiel(): string {
    return this.folgen ? 'Aufgeben' : this.text;
  }

  beginnt(): void {
    this.laeuft = true;
    this.folgen?.beginn();
  }

  endet(): void {
    this.laeuft = false;
    this.fragt = false;
  }

  /** Knopf oder Schließkreuz: geht hinaus; in einem Lauf mit Folgen erst nach der Nachfrage. */
  verlassen(): void {
    if (this.laeuft && this.folgen) this.fragt = true;
    else this.aktion();
  }
}

const [holen, setzen, vorhanden] = createContext<Ausstieg>();

/** Im Fenster, das Minispiele zeigt, beim Aufbau aufrufen. */
export const ausstiegBereitstellen = setzen;

/** Der Ausstieg des umgebenden Fensters, falls es einen gibt. */
export function ausstieg(): Ausstieg | null {
  return vorhanden() ? holen() : null;
}
