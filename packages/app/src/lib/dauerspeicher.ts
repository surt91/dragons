/**
 * Bittet den Browser, die Daten der Seite dauerhaft zu behalten: Sonst darf er sie bei knappem Platz wegräumen, und mit
 * ihnen alle Gestüte. Chromium entscheidet still, Firefox fragt den Spieler; ein Nein ist kein Fehler.
 */
export type Dauerspeicher = Pick<StorageManager, 'persist' | 'persisted'>;

function browserDauerspeicher(): Dauerspeicher | null {
  const s = globalThis.navigator?.storage as Partial<StorageManager> | undefined;
  return s && typeof s.persist === 'function' && typeof s.persisted === 'function' ? (s as StorageManager) : null;
}

/** Fragt nur, wenn es noch nicht zugesagt ist. Liefert, ob die Daten dauerhaft bleiben. */
export async function bitteUmDauerspeicher(speicher: Dauerspeicher | null = browserDauerspeicher()): Promise<boolean> {
  if (!speicher) return false;
  try {
    return (await speicher.persisted()) || (await speicher.persist());
  } catch (e) {
    console.warn('Dauerhafter Speicher nicht möglich', e);
    return false;
  }
}
