/**
 * Soundeffekte der Minispiele (`src/klaenge/<art>.opus`, erzeugt mit `werkzeuge/klaenge/`) als Data-URL. Ein eigener
 * Bundle-Teil, den das erste Minispiel nachlädt; eingebettet liegt er ohne Netz bereit wie jeder andere Code.
 */
const DATEIEN = import.meta.glob<string>('../klaenge/*.opus', { eager: true, query: '?inline', import: 'default' });

export const KLANG_DATEIEN: ReadonlyMap<string, string> = new Map(
  Object.entries(DATEIEN).map(([pfad, adresse]) => [pfad.slice(pfad.lastIndexOf('/') + 1, -'.opus'.length), adresse]),
);
