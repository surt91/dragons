/**
 * IndexedDB-Speicher für umdekorierte Raumbilder und das Musterbuch des Ateliers (ADR 0010).
 *
 * Bilder liegen bewusst außerhalb des Spielstands (getrennt in IndexedDB), damit der Spielstand klein und
 * deterministisch bleibt und ohne lokale Bilder sauber auf die Standardbilder zurückfällt.
 */
import type { DekoRaumId } from '@drachen/kern';
import { offenerPlatz } from './offener-platz.ts';
import { type PlatzId, jePlatz } from './platz-schluessel.ts';

/** Jedes Gestüt hat seine eigene Datenbank (ADR 0050). */
const dbName = (platz: PlatzId): string => jePlatz('drachen-atelier-v1', platz);
const DB_VERSION = 1;
const STORE_DEKO = 'deko';
const MAX_FASSUNGEN_JE_BILD = 12;

export interface MusterbuchFassung {
  readonly id: string;
  readonly bildId: string;
  readonly raum: DekoRaumId;
  readonly beschreibung: string;
  readonly seed: number;
  readonly erstelltAm: number;
  readonly blob: Blob;
}

/** Entwurf der Malerin, über den noch nicht entschieden ist. */
export interface WartenderEntwurf {
  readonly id: string;
  readonly seed: number;
  readonly blob: Blob;
}

export interface WartendeEntwuerfe {
  readonly raum: DekoRaumId;
  readonly beschreibung: string;
  readonly liste: readonly WartenderEntwurf[];
}

export interface BildDekoDatensatz {
  readonly bildId: string;
  /** ID der aktiven Fassung aus `fassungen` oder `null` (= Originalbild). */
  readonly aktivId: string | null;
  readonly fassungen: readonly MusterbuchFassung[];
  /** Entwürfe zur Wahl; fehlt = keine. Sie gehören nicht zum Musterbuch und kommen nicht in die Datei des Gestüts. */
  readonly entwuerfe?: WartendeEntwuerfe;
}

function oeffneDb(platz: PlatzId = offenerPlatz()): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((ok) => {
    try {
      const req = indexedDB.open(dbName(platz), DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_DEKO)) {
          db.createObjectStore(STORE_DEKO, { keyPath: 'bildId' });
        }
      };
      req.onsuccess = () => ok(req.result);
      req.onerror = () => ok(null);
    } catch {
      ok(null);
    }
  });
}

function transaktion<T>(db: IDBDatabase, modus: IDBTransactionMode, arbeit: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_DEKO, modus);
    const req = arbeit(tx.objectStore(STORE_DEKO));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB-Fehler'));
  });
}

/** Entfernt alle Raumbilder eines gelöschten Gestüts. */
export function loescheAtelier(platz: PlatzId): void {
  if (typeof indexedDB !== 'undefined') indexedDB.deleteDatabase(dbName(platz));
}

/** Lädt alle gespeicherten Deko-Datensätze eines Gestüts (je BildId aktive Fassung + Musterbuch). */
export async function ladeAlleDekos(platz: PlatzId = offenerPlatz()): Promise<BildDekoDatensatz[]> {
  const db = await oeffneDb(platz);
  if (!db) return [];
  try {
    return (await transaktion(db, 'readonly', (s) => s.getAll())) as BildDekoDatensatz[];
  } catch {
    return [];
  } finally {
    db.close();
  }
}

/** Lädt den Deko-Datensatz für eine einzelne BildId (oder `null`). */
async function ladeBildDeko(bildId: string): Promise<BildDekoDatensatz | null> {
  const db = await oeffneDb();
  if (!db) return null;
  try {
    const res = (await transaktion(db, 'readonly', (s) => s.get(bildId))) as BildDekoDatensatz | undefined;
    return res ?? null;
  } catch {
    return null;
  } finally {
    db.close();
  }
}

/** Schreibt einen Datensatz; einer ohne Fassungen und Entwürfe wird gelöscht. Liefert, was danach gilt. */
async function schreibe(satz: BildDekoDatensatz): Promise<BildDekoDatensatz | null> {
  const leer = satz.fassungen.length === 0 && !satz.entwuerfe;
  const db = await oeffneDb();
  if (db) {
    try {
      if (leer) await transaktion(db, 'readwrite', (s) => s.delete(satz.bildId));
      else await transaktion(db, 'readwrite', (s) => s.put(satz));
    } finally {
      db.close();
    }
  }
  return leer ? null : satz;
}

/** Legt fertige Entwürfe zur Wahl bereit (ältere desselben Bilds weichen) oder räumt sie mit `null` weg. */
export async function speichereEntwuerfe(bildId: string, entwuerfe: WartendeEntwuerfe | null): Promise<BildDekoDatensatz | null> {
  const bestehend = await ladeBildDeko(bildId);
  return schreibe({
    bildId, aktivId: bestehend?.aktivId ?? null, fassungen: bestehend?.fassungen ?? [], ...(entwuerfe ? { entwuerfe } : {}),
  });
}

/** Speichert eine neue Fassung im Musterbuch, setzt sie direkt als aktiv und räumt die übrigen Entwürfe weg (kappt auf `MAX_FASSUNGEN_JE_BILD`). */
export async function speichereFassung(fassung: MusterbuchFassung): Promise<BildDekoDatensatz> {
  const bestehend = await ladeBildDeko(fassung.bildId);
  const fassungen = [fassung, ...(bestehend?.fassungen ?? []).filter((f) => f.id !== fassung.id)].slice(0, MAX_FASSUNGEN_JE_BILD);
  const neu: BildDekoDatensatz = { bildId: fassung.bildId, aktivId: fassung.id, fassungen };
  const db = await oeffneDb();
  if (db) {
    try {
      await transaktion(db, 'readwrite', (s) => s.put(neu));
    } finally {
      db.close();
    }
  }
  return neu;
}

/** Schaltet auf eine bestehende Fassung im Musterbuch um oder auf `null` (Original wiederherstellen). */
export async function setzeAktiveFassung(bildId: string, fassungId: string | null): Promise<BildDekoDatensatz | null> {
  const bestehend = await ladeBildDeko(bildId);
  if (!bestehend) return null;
  const gueltig = fassungId !== null && bestehend.fassungen.some((f) => f.id === fassungId) ? fassungId : null;
  const neu: BildDekoDatensatz = { ...bestehend, aktivId: gueltig };
  const db = await oeffneDb();
  if (db) {
    try {
      await transaktion(db, 'readwrite', (s) => s.put(neu));
    } finally {
      db.close();
    }
  }
  return neu;
}

/** Löscht eine einzelne Fassung aus dem Musterbuch (war sie aktiv, fällt das Bild aufs Original zurück). */
export async function loescheFassung(bildId: string, fassungId: string): Promise<BildDekoDatensatz | null> {
  const bestehend = await ladeBildDeko(bildId);
  if (!bestehend) return null;
  const fassungen = bestehend.fassungen.filter((f) => f.id !== fassungId);
  const aktivId = bestehend.aktivId === fassungId ? null : bestehend.aktivId;
  return schreibe({ ...bestehend, aktivId, fassungen });
}

/** Ersetzt alle gespeicherten Deko-Datensätze atomar (für den Import eines Spielstand-Pakets). */
export async function ersetzeAlleDekos(saetze: readonly BildDekoDatensatz[], platz: PlatzId = offenerPlatz()): Promise<boolean> {
  const db = await oeffneDb(platz);
  if (!db) return saetze.length === 0;
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DEKO, 'readwrite');
      const store = tx.objectStore(STORE_DEKO);
      store.clear();
      for (const satz of saetze) {
        const fassungen: MusterbuchFassung[] = satz.fassungen.slice(0, MAX_FASSUNGEN_JE_BILD).map((f) => ({
          id: f.id,
          bildId: f.bildId,
          raum: f.raum,
          beschreibung: f.beschreibung,
          seed: f.seed,
          erstelltAm: f.erstelltAm,
          blob: f.blob,
        }));
        if (fassungen.length === 0) continue;
        const aktivId = satz.aktivId !== null && fassungen.some((f) => f.id === satz.aktivId) ? satz.aktivId : null;
        store.put({ bildId: satz.bildId, aktivId, fassungen } satisfies BildDekoDatensatz);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB-Fehler'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB-Abbruch'));
    });
    return true;
  } catch {
    return false;
  } finally {
    db.close();
  }
}
