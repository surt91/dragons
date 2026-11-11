/**
 * Vorbereitete Spielstände für den Spieltest (`public/spielstaende/`, geschrieben von
 * `packages/kern/werkzeuge/spielstaende.ts`): `index.json` mit Titel und Beschreibung je Stand, daneben die Stände im
 * Speicherformat (`serialisiere`). Das Lesen ist robust: Fehlt das Verzeichnis oder der Index, liefert der Server eine
 * HTML-Seite oder ist der Index beschädigt, gibt es eben keine vorbereiteten Stände.
 */

export interface VorbereiteterStand {
  /** Dateiname im Verzeichnis (nur `name.json`, keine Pfade). */
  readonly datei: string;
  readonly titel: string;
  readonly beschreibung: string;
  readonly jahr: number | null;
  readonly jahreszeit: string | null;
  readonly woche: number | null;
}

export type IndexErgebnis =
  | { readonly art: 'liste'; readonly staende: readonly VorbereiteterStand[] }
  | { readonly art: 'keine'; readonly grund: string };

/** Verzeichnis relativ zur Seite (Vite `base: './'`). */
export const SPIELSTAENDE_VERZEICHNIS = 'spielstaende/';

const DATEI = /^[\w.-]+\.json$/;

const text = (x: unknown): string | null => (typeof x === 'string' && x.trim() ? x.trim() : null);
const zahl = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);

/**
 * Einträge aus einem gelesenen Index: eine Liste `[{ datei, titel, beschreibung, … }]` oder ein Objekt mit
 * `staende`/`spielstaende`. Unbrauchbare Einträge (ohne Datei, mit Pfad, ohne Titel) fallen heraus; `index.json`
 * selbst nie.
 */
export function leseIndex(roh: unknown): VorbereiteterStand[] {
  const liste = Array.isArray(roh) ? roh
    : roh && typeof roh === 'object' ? ((roh as Record<string, unknown>)['staende'] ?? (roh as Record<string, unknown>)['spielstaende'])
      : null;
  if (!Array.isArray(liste)) return [];
  const gesehen = new Set<string>();
  const ergebnis: VorbereiteterStand[] = [];
  for (const e of liste) {
    if (!e || typeof e !== 'object') continue;
    const o = e as Record<string, unknown>;
    const datei = text(o['datei']);
    if (!datei || !DATEI.test(datei) || datei === 'index.json' || gesehen.has(datei)) continue;
    gesehen.add(datei);
    ergebnis.push({
      datei, titel: text(o['titel']) ?? datei.replace(/\.json$/, ''), beschreibung: text(o['beschreibung']) ?? '',
      jahr: zahl(o['jahr']), jahreszeit: text(o['jahreszeit']), woche: zahl(o['woche']),
    });
  }
  return ergebnis;
}

type Holen = (url: string) => Promise<Pick<Response, 'ok' | 'status' | 'text' | 'headers'>>;

/** Index laden; Fehler werden zu „keine vorbereiteten Stände“ mit Grund. */
export async function ladeIndex(holen: Holen = (u) => fetch(u, { cache: 'no-cache' })): Promise<IndexErgebnis> {
  let antwort;
  try {
    antwort = await holen(`${SPIELSTAENDE_VERZEICHNIS}index.json`);
  } catch {
    return { art: 'keine', grund: 'Das Verzeichnis der vorbereiteten Spielstände ist nicht erreichbar.' };
  }
  if (!antwort.ok) return { art: 'keine', grund: 'Es liegen keine vorbereiteten Spielstände bei.' };
  let roh: unknown;
  try {
    roh = JSON.parse(await antwort.text());
  } catch {
    // z. B. die Startseite statt der Datei (Entwicklungsserver ohne Verzeichnis)
    return { art: 'keine', grund: 'Es liegen keine vorbereiteten Spielstände bei.' };
  }
  const staende = leseIndex(roh);
  return staende.length ? { art: 'liste', staende } : { art: 'keine', grund: 'Das Verzeichnis enthält keine brauchbaren Spielstände.' };
}

/** Einen vorbereiteten Stand als Text laden (Format von `serialisiere`); wirft mit deutscher Meldung. */
export async function ladeVorbereitetenStand(datei: string, holen: Holen = (u) => fetch(u, { cache: 'no-cache' })): Promise<string> {
  if (!DATEI.test(datei)) throw new Error('Ungültiger Dateiname.');
  let antwort;
  try {
    antwort = await holen(`${SPIELSTAENDE_VERZEICHNIS}${datei}`);
  } catch {
    throw new Error(`„${datei}“ ist nicht erreichbar.`);
  }
  if (!antwort.ok) throw new Error(`„${datei}“ fehlt (${antwort.status}).`);
  return antwort.text();
}
