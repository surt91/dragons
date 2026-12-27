/**
 * Adressen aller Sprachaufnahmen (`src/stimmen/<Kennung>.opus`, ADR 0059) nach Kennung. Ein eigener Bundle-Teil: Der
 * Vorleser lädt ihn erst, wenn zum ersten Mal etwas vorgelesen wird, und danach nur die Aufnahmen, die er spielt.
 */
const DATEIEN = import.meta.glob<string>('../stimmen/*.opus', { eager: true, query: '?url', import: 'default' });

export const STIMMEN_DATEIEN: ReadonlyMap<string, string> = new Map(
  Object.entries(DATEIEN).map(([pfad, adresse]) => [pfad.slice(pfad.lastIndexOf('/') + 1, -'.opus'.length), adresse]),
);
