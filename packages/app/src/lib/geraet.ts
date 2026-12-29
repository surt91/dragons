/** Womit gespielt wird: dieselben Abfragen wie in den Stilen. */

/** Ob der Finger der Hauptzeiger des Geräts ist (Tablet); dieselbe Abfrage wie in den Stilen (ADR 0064). */
export const bedientPerFinger = (): boolean => matchMedia('(hover: none) and (pointer: coarse)').matches;

/** Smartphone im Querformat; dieselbe Abfrage wie in `stil/telefon.css` (ADR 0066). */
export const TELEFON_QUER = '(hover: none) and (pointer: coarse) and (max-height: 500px)';

/**
 * Ob gerade auf einem Smartphone im Querformat gespielt wird. Was beim Drehen schon dasteht, erfährt davon nichts: Dort
 * `MediaQuery` aus `svelte/reactivity` mit `TELEFON_QUER` nehmen.
 */
export function aufTelefon(): boolean {
  // einmal angelegt, weil die Zeichner der Minispiele in jedem Bild fragen
  telefonQuer ??= matchMedia(TELEFON_QUER);
  return telefonQuer.matches;
}
let telefonQuer: MediaQueryList | undefined;

/** Smartphone hochkant: Dafür gibt es keinen Aufbau, nur die Bitte, es zu drehen (ADR 0066). */
export const TELEFON_HOCHKANT = '(hover: none) and (pointer: coarse) and (orientation: portrait) and (max-width: 500px)';
