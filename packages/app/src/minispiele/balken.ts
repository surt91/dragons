/**
 * Balken und Marken der Spielanzeigen ändern sich in jedem Bild. Sie werden darum gestaucht oder verschoben
 * (`transform`): Eine neue Breite oder Lage (`width`, `left`) ließe den Browser je Bild die ganze Anzeige neu umbrechen.
 */
const auf01 = (x: number): number => Math.max(0, Math.min(1, x));

/** `transform` einer Füllung, die sonst den ganzen Balken füllt (`transform-origin: left`): bis zum Anteil `x` (0–1). */
export const fuellstand = (x: number): string => `scaleX(${auf01(x).toFixed(3)})`;

/** `transform` von etwas, das so breit ist wie seine Leiste: um den Anteil `x` (0–1) der Leiste nach rechts. */
export const verschoben = (x: number): string => `translateX(${(auf01(x) * 100).toFixed(1)}%)`;

/** Wie `verschoben`, aber die rechte Kante liegt beim Anteil `x`: eine Füllung mit gezeichnetem Ende, das nicht gestaucht wird. */
export const rechteKante = (x: number): string => `translateX(${((auf01(x) - 1) * 100).toFixed(1)}%)`;
