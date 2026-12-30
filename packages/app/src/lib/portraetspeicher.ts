/**
 * Gemalte Drachenporträts je Gestüt (ADR 0010, 0050, 0070). Sie liegen in IndexedDB, denn ein einziges Bild ist als
 * Data-URL oft größer als ein Megabyte. Beim Start kommen die des offenen Gestüts in den Arbeitsspeicher; die Oberfläche
 * liest sie von dort ohne Warten.
 */
import { mitFach } from './idb.ts';
import { browserSpeicher, offenerPlatz } from './offener-platz.ts';
import { type PlatzId, platzSchluessel } from './platz-schluessel.ts';

export type Portraets = Readonly<Record<string, string>>;

const FACH = { db: 'drachen-portraets-v1', store: 'portraets', keyPath: 'platz' };

interface Satz {
  readonly platz: PlatzId;
  readonly portraets: Portraets;
}

/** Drachen-ID → Data-URL, für das offene Gestüt. */
let geladen: Portraets = {};

/** Porträts aus einem Rohtext (Browserspeicher bis ADR 0070, ruhende Gestüte von damals); Unbrauchbares fällt weg. */
export function lesePortraets(raw: string | null | undefined): Portraets {
  if (!raw) return {};
  try {
    return nurBilder(JSON.parse(raw) as Record<string, unknown>);
  } catch {
    return {};
  }
}

function nurBilder(roh: Readonly<Record<string, unknown>>): Portraets {
  return Object.fromEntries(Object.entries(roh).filter((e): e is [string, string] => typeof e[1] === 'string' && e[1].startsWith('data:image/')));
}

/** Schreibt alle Porträts eines Gestüts; liefert, ob sie gespeichert sind. */
async function schreibe(platz: PlatzId, portraets: Portraets): Promise<boolean> {
  try {
    if (Object.keys(portraets).length === 0) await mitFach(FACH, 'readwrite', (s) => s.delete(platz));
    else await mitFach(FACH, 'readwrite', (s) => s.put({ platz, portraets } satisfies Satz));
    return true;
  } catch (e) {
    console.warn('Porträts nicht gespeichert', e);
    return false;
  }
}

/** Die Porträts eines Gestüts; wirft, wenn die Datenbank nicht antwortet. */
export async function portraetsVon(platz: PlatzId): Promise<Portraets> {
  return ((await mitFach(FACH, 'readonly', (s) => s.get(platz) as IDBRequest<Satz | undefined>))?.portraets) ?? {};
}

/**
 * Holt die Porträts des offenen Gestüts in den Arbeitsspeicher. Lagen sie noch im Browserspeicher, ziehen sie um; dort
 * verschwinden sie erst, wenn sie in der Datenbank stehen.
 */
export async function verbindePortraets(): Promise<void> {
  const platz = offenerPlatz();
  const speicher = browserSpeicher();
  const schluessel = platzSchluessel('portraets', platz);
  const alt = lesePortraets(speicher?.getItem(schluessel));
  try {
    geladen = { ...alt, ...(await portraetsVon(platz)) };
  } catch (e) {
    console.warn('Porträts nicht lesbar', e);
    geladen = alt;
    return;
  }
  if (speicher?.getItem(schluessel) != null && (await schreibe(platz, geladen))) speicher.removeItem(schluessel);
}

/** Porträts des offenen Gestüts. */
export function ladePortraets(): Portraets {
  return geladen;
}

/** Nimmt ein Porträt auf; liefert, ob es das Neuladen übersteht. */
export function speicherePortraet(drachenId: string, dataUrl: string): Promise<boolean> {
  geladen = { ...geladen, [drachenId]: dataUrl };
  return schreibe(offenerPlatz(), geladen);
}

export function entfernePortraet(drachenId: string): Promise<boolean> {
  const { [drachenId]: _weg, ...rest } = geladen;
  geladen = rest;
  return schreibe(offenerPlatz(), geladen);
}

/**
 * Ersetzt alle Porträts des offenen Gestüts (Laden eines Pakets); liefert, ob sie gespeichert sind. Misslingt es, gibt es
 * keine: Die alten gehören zu anderen Drachen.
 */
export async function ersetzePortraets(portraets: Portraets): Promise<boolean> {
  geladen = nurBilder(portraets);
  if (await schreibe(offenerPlatz(), geladen)) return true;
  geladen = {};
  await schreibe(offenerPlatz(), {});
  return false;
}

/** Legt die Porträts eines Gestüts ab, das erst entsteht. */
export function legePortraetsAn(platz: PlatzId, portraets: Portraets): Promise<boolean> {
  return schreibe(platz, nurBilder(portraets));
}

/** Entfernt die Porträts eines gelöschten Gestüts. */
export function loeschePortraets(platz: PlatzId): Promise<boolean> {
  return schreibe(platz, {});
}
