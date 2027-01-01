/**
 * Soundeffekte der Minispiele (`src/klaenge/<art>-<seed>.opus`, erzeugt mit `werkzeuge/klaenge/`) als Data-URL. Ein eigener
 * Bundle-Teil, den das erste Minispiel nachlädt; eingebettet liegt er ohne Netz bereit wie jeder andere Code.
 */
const DATEIEN = import.meta.glob<string>('../klaenge/*.opus', { eager: true, query: '?inline', import: 'default' });

/** Je Klang seine Fassungen. */
export const KLANG_DATEIEN: ReadonlyMap<string, readonly string[]> = (() => {
  const fassungen = new Map<string, string[]>();
  for (const [pfad, adresse] of Object.entries(DATEIEN)) {
    const art = pfad.slice(pfad.lastIndexOf('/') + 1, pfad.lastIndexOf('-'));
    fassungen.set(art, [...(fassungen.get(art) ?? []), adresse]);
  }
  return fassungen;
})();
