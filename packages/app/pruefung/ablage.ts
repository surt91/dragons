/** Blick in den Speicher des Browsers: Wo das Spiel Stände und Porträts ablegt (ADR 0050, 0070). */
import type { Page } from '@playwright/test';

const GESTUETE = { db: 'drachen-gestuete-v1', store: 'ruhend', keyPath: 'id' } as const;
const PORTRAETS = { db: 'drachen-portraets-v1', store: 'portraets', keyPath: 'platz' } as const;
type Fach = typeof GESTUETE | typeof PORTRAETS;

/** Liest oder löscht einen Datensatz. Legt das Fach an wie die App, falls es noch fehlt. */
function datensatz(page: Page, fach: Fach, schluessel: string, tun: 'lesen' | 'loeschen'): Promise<unknown> {
  return page.evaluate(async ({ f, k, t }) => {
    const db = await new Promise<IDBDatabase>((ok, fehler) => {
      const req = indexedDB.open(f.db, 1);
      req.onupgradeneeded = () => void req.result.createObjectStore(f.store, { keyPath: f.keyPath });
      req.onsuccess = () => ok(req.result);
      req.onerror = () => fehler(req.error);
    });
    try {
      return await new Promise<unknown>((ok, fehler) => {
        const tx = db.transaction(f.store, t === 'lesen' ? 'readonly' : 'readwrite');
        const s = tx.objectStore(f.store);
        const req = t === 'lesen' ? s.get(k) : s.delete(k);
        tx.oncomplete = () => ok(req.result ?? null);
        tx.onerror = () => fehler(tx.error);
      });
    } finally {
      db.close();
    }
  }, { f: fach, k: schluessel, t: tun });
}

/** Kennung des offenen Gestüts laut Verzeichnis; vor dem ersten Speichern `null`. */
export function offenesGestuet(page: Page): Promise<string | null> {
  return page.evaluate(() => (JSON.parse(localStorage.getItem('drachengestuet.plaetze.v1') ?? 'null') as { aktiv: string } | null)?.aktiv ?? null);
}

export async function warteAufGestuet(page: Page, passt: (id: string) => boolean): Promise<void> {
  // Ein Wechsel lädt die Seite neu; dabei geht eine laufende Abfrage verloren
  for (;;) {
    const id = await offenesGestuet(page).catch(() => null);
    if (id !== null && passt(id)) return;
    await page.waitForTimeout(50);
  }
}

/** Führt aus, was das Gestüt wechselt, und wartet, bis die Seite danach wirklich neu geladen ist. */
export async function wechsleGestuet(page: Page, tun: () => Promise<void>, passt: (id: string) => boolean): Promise<void> {
  // Das Verzeichnis nennt das neue Gestüt schon kurz vor dem Neuladen: Erst wenn die Marke der alten Seite fehlt, ist sie weg
  await page.evaluate(() => void Object.assign(window, { alteSeite: true }));
  await tun();
  await page.waitForFunction(() => !('alteSeite' in window));
  await warteAufGestuet(page, passt);
}

/** Der Stand, mit dem das Gestüt beim nächsten Start aufgeht: der Nachtrag, sonst der aus der Ablage. */
export async function gespeicherterStand(page: Page, id: string): Promise<string | null> {
  const nachtrag = await page.evaluate((k) => localStorage.getItem(k), standSchluessel(id));
  if (nachtrag !== null) return nachtrag;
  return ((await datensatz(page, GESTUETE, id, 'lesen')) as { daten: { spielstand: string } } | null)?.daten.spielstand ?? null;
}

export function standSchluessel(id: string): string {
  return `drachengestuet.spielstand.v1${id === 'erster' ? '' : `@${id}`}`;
}

/** Ein Browser wie vor ADR 0050: nur der Einzelstand im `localStorage`, kein Verzeichnis, keine Ablage. */
export async function stelleAltenEinzelstandHer(page: Page): Promise<string> {
  const text = (await gespeicherterStand(page, 'erster'))!;
  await datensatz(page, GESTUETE, 'erster', 'loeschen');
  await page.evaluate(({ k, t }) => {
    localStorage.removeItem('drachengestuet.plaetze.v1');
    localStorage.setItem(k, t);
  }, { k: standSchluessel('erster'), t: text });
  return text;
}

export async function gespeichertePortraets(page: Page, id: string): Promise<string[]> {
  return Object.keys(((await datensatz(page, PORTRAETS, id, 'lesen')) as { portraets: Record<string, string> } | null)?.portraets ?? {});
}

export async function loeschePortraets(page: Page, id: string): Promise<void> {
  await datensatz(page, PORTRAETS, id, 'loeschen');
}
