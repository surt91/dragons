/**
 * Was ein Minispiel und das Fenster, das es zeigt, voneinander brauchen: der Ausstieg des Fensters und der Startknopf des Spiels.
 *
 * Ausstieg aus einem Minispiel („Später antreten“, „Aufgeben“). Das Minispielfenster stellt ihn bereit; solange ein Spiel läuft,
 * zeigt ihn die Spielbühne neben der Pause, und das Fenster lässt seinen Fuß weg. So bekommt die Bühne dessen Höhe.
 * Ohne Ausstieg (Entwicklerseite, außer auf dem Smartphone) zeigt die Bühne keinen Knopf.
 *
 * Füllende Bühne (ADR 0058): Verlangt das laufende Spiel es (`fuellend` der Spielbühne), füllt es mit dem Fenster den ganzen
 * Bildschirm; das Fenster gibt `fuellt` an `Fenster.svelte` weiter.
 *
 * Startknopf: Der Minispielrahmen reicht ihn dem Fenster (`zeigeStart`), solange die Einführung steht. Das Fenster setzt ihn in
 * seine Fußzeile neben den Ausstieg; dort ist er ohne Bildlauf zu sehen, so lang die Einführung auch ist.
 *
 * Mit `folgen` zählt der Lauf, sobald er beginnt: Während er läuft, heißt der Ausstieg „Aufgeben“ und fragt erst nach.
 */
import { createContext, type Snippet } from 'svelte';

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
  /** Das laufende Spiel füllt den ganzen Bildschirm, ohne Fenstertitel und Spielleiste. */
  fuellt = $state(false);
  /** Die Nachfrage steht offen; die Spielbühne hält das Spiel dafür an. */
  fragt = $state(false);
  /** Der Startknopf für die Fußzeile des Fensters; `null`, wenn gerade keine Einführung steht. */
  start = $state.raw<Snippet | null>(null);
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

  /** Der Rahmen gibt dem Fenster seinen Startknopf; der Rückgabewert nimmt ihn wieder weg (Aufräumen des Effekts). */
  zeigeStart(knopf: Snippet): () => void {
    this.start = knopf;
    return () => {
      // Beim neuen Lauf im selben Fenster kann der nächste Rahmen seinen Knopf schon gesetzt haben
      if (this.start === knopf) this.start = null;
    };
  }

  beginnt(fuellt: boolean): void {
    this.laeuft = true;
    this.fuellt = fuellt;
    this.folgen?.beginn();
  }

  endet(): void {
    this.laeuft = false;
    this.fuellt = false;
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
