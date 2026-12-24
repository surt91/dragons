/** Eine IndexedDB mit einem Ablagefach. Ein Aufruf ist erst fertig, wenn die Transaktion abgeschlossen ist. */
export interface Fach {
  readonly db: string;
  readonly store: string;
  readonly keyPath: string;
}

const VERSION = 1;

function oeffneDb(fach: Fach): Promise<IDBDatabase> {
  return new Promise((ok, fehler) => {
    if (typeof indexedDB === 'undefined') {
      fehler(new Error('Kein IndexedDB'));
      return;
    }
    const req = indexedDB.open(fach.db, VERSION);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(fach.store)) req.result.createObjectStore(fach.store, { keyPath: fach.keyPath });
    };
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fehler(req.error ?? new Error('IndexedDB-Fehler'));
  });
}

/** Führt `arbeit` in einer Transaktion aus und wartet, bis sie abgeschlossen (beim Schreiben: auf der Platte) ist. */
export async function mitFach<T>(fach: Fach, modus: IDBTransactionMode, arbeit: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await oeffneDb(fach);
  try {
    return await new Promise<T>((ok, fehler) => {
      const tx = db.transaction(fach.store, modus, { durability: 'strict' });
      const req = arbeit(tx.objectStore(fach.store));
      tx.oncomplete = () => ok(req.result);
      tx.onerror = () => fehler(tx.error ?? new Error('IndexedDB-Fehler'));
      tx.onabort = () => fehler(tx.error ?? new Error('IndexedDB-Abbruch'));
    });
  } finally {
    db.close();
  }
}
