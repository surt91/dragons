/**
 * Ausstieg aus einem Minispiel („Später antreten“). Das Minispielfenster stellt ihn bereit; solange ein Spiel läuft,
 * zeigt ihn die Spielbühne neben der Pause, und das Fenster lässt seinen Fuß weg. So bekommt die Bühne dessen Höhe.
 * Ohne Ausstieg (Entwicklerseite) zeigt die Bühne keinen Knopf.
 */
import { createContext } from 'svelte';

export class Ausstieg {
  /** Ein Spiel läuft (die Spielbühne ist zu sehen). */
  laeuft = $state(false);
  readonly text: string;
  readonly aktion: () => void;

  constructor(text: string, aktion: () => void) {
    this.text = text;
    this.aktion = aktion;
  }
}

const [holen, setzen, vorhanden] = createContext<Ausstieg>();

/** Im Fenster, das Minispiele zeigt, beim Aufbau aufrufen. */
export const ausstiegBereitstellen = setzen;

/** Der Ausstieg des umgebenden Fensters, falls es einen gibt. */
export function ausstieg(): Ausstieg | null {
  return vorhanden() ? holen() : null;
}
