/**
 * Automatische Sicherungen des Spielstands (IndexedDB, getrennt vom laufenden Stand im Browserspeicher): zu jedem
 * Jahresbeginn und immer, bevor ein anderer Stand den laufenden ersetzt (neues Spiel, Laden). Das Menü zeigt sie und lädt
 * sie über dieselbe Vorschau wie eine Datei. Atelier-Bilder sind nicht dabei; dafür gibt es die Sicherung als Datei.
 */
import { type Spielstand, serialisiere } from '@drachen/kern';

const DB_NAME = 'drachen-sicherungen-v1';
const DB_VERSION = 1;
const STORE = 'sicherungen';

export type SicherungsAnlass = 'jahr' | 'ersetzt';

/** So viele Sicherungen je Anlass bleiben; ältere fallen weg. */
export const SICHERUNGEN_JE_ANLASS = { jahr: 5, ersetzt: 5 } as const satisfies Record<SicherungsAnlass, number>;

export interface Sicherung {
  readonly id: string;
  readonly anlass: SicherungsAnlass;
  /** Zeitpunkt (ms seit 1970). */
  readonly erstelltAm: number;
  readonly gestuet: string;
  readonly woche: number;
  /** Spielstand wie in einer Datei. */
  readonly text: string;
}

export function alsSicherung(stand: Spielstand, anlass: SicherungsAnlass, erstelltAm: number): Sicherung {
  return { id: `${erstelltAm}-${anlass}`, anlass, erstelltAm, gestuet: stand.gestuet.name, woche: stand.woche, text: serialisiere(stand) };
}

/** Die IDs, die über `SICHERUNGEN_JE_ANLASS` hinausgehen: je Anlass die ältesten. */
export function ueberzaehlige(liste: readonly Sicherung[]): string[] {
  const zahl: Record<SicherungsAnlass, number> = { jahr: 0, ersetzt: 0 };
  return neuesteZuerst(liste).filter((x) => ++zahl[x.anlass] > SICHERUNGEN_JE_ANLASS[x.anlass]).map((x) => x.id);
}

function neuesteZuerst(liste: readonly Sicherung[]): Sicherung[] {
  return [...liste].sort((a, b) => b.erstelltAm - a.erstelltAm);
}

function oeffneDb(): Promise<IDBDatabase> {
  return new Promise((ok, fehler) => {
    if (typeof indexedDB === 'undefined') {
      fehler(new Error('Kein IndexedDB'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fehler(req.error ?? new Error('IndexedDB-Fehler'));
  });
}

/** Führt `arbeit` in einer Transaktion aus und wartet, bis sie abgeschlossen ist. */
async function mitStore<T>(modus: IDBTransactionMode, arbeit: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await oeffneDb();
  try {
    return await new Promise<T>((ok, fehler) => {
      const tx = db.transaction(STORE, modus);
      const req = arbeit(tx.objectStore(STORE));
      tx.oncomplete = () => ok(req.result);
      tx.onerror = () => fehler(tx.error ?? new Error('IndexedDB-Fehler'));
      tx.onabort = () => fehler(tx.error ?? new Error('IndexedDB-Abbruch'));
    });
  } finally {
    db.close();
  }
}

/** Alle Sicherungen, die neueste zuerst; leer, wenn der Browser keine Datenbank erlaubt. */
export async function ladeSicherungen(): Promise<Sicherung[]> {
  try {
    return neuesteZuerst(await mitStore('readonly', (s) => s.getAll() as IDBRequest<Sicherung[]>));
  } catch {
    return [];
  }
}

/** Legt eine Sicherung an und räumt ältere weg. Liefert, ob sie gespeichert ist. */
export async function sichere(sicherung: Sicherung): Promise<boolean> {
  try {
    await mitStore('readwrite', (s) => s.put(sicherung));
  } catch (e) {
    console.warn('Sicherung nicht möglich', e);
    return false;
  }
  for (const id of ueberzaehlige(await ladeSicherungen())) await mitStore('readwrite', (s) => s.delete(id)).catch(() => undefined);
  return true;
}
