/**
 * Service Worker anmelden und neue Fassungen übernehmen (ADR 0069). Angemeldet wird er nur in der veröffentlichten
 * Fassung: Prüfungen, Messungen und der Test auf Handys sollen immer den frischen Build zeigen. Mit `?offline` in der
 * Adresse geht es auch im gewöhnlichen Build.
 */
import { DATEIEN_ABLAGE, DIENST } from './ablage.ts';

const gewuenscht = import.meta.env.MODE === 'release'
  || (import.meta.env.PROD && typeof location !== 'undefined' && new URLSearchParams(location.search).has('offline'));

/** Ob dieser Browser das Spiel ablegen kann (nur über https oder localhost). */
export const kannOffline = (): boolean => gewuenscht && 'serviceWorker' in navigator && 'caches' in globalThis;

/** So lange (ms) wartet der Start höchstens auf den Wechsel zur neuen Fassung. */
const WECHSEL_FRIST_MS = 5000;

const nach = <T>(ms: number, wert: T): Promise<T> => new Promise((ok) => setTimeout(() => ok(wert), ms));

/**
 * Wartet schon eine neue Fassung, übernimmt sie jetzt, und die Seite lädt neu. Nur vor dem Spiel aufrufen (Start oder
 * gescheitertes Laden). Kehrt zurück, wenn es nichts zu übernehmen gibt oder ein zweites Fenster noch spielt.
 */
export async function uebernimmNeueFassung(): Promise<void> {
  if (!kannOffline()) return;
  try {
    const wartend = (await navigator.serviceWorker.getRegistration())?.waiting;
    if (!wartend || !navigator.serviceWorker.controller) return;
    const gewechselt = new Promise<boolean>((ok) => navigator.serviceWorker.addEventListener('controllerchange', () => ok(true), { once: true }));
    const kanal = new MessageChannel();
    const antwort = new Promise<boolean>((ok) => (kanal.port1.onmessage = (e: MessageEvent<boolean>) => ok(e.data)));
    wartend.postMessage('uebernehmen', [kanal.port2]);
    if (!(await Promise.race([antwort, nach(WECHSEL_FRIST_MS, false)]))) return;
    if (!(await Promise.race([gewechselt, nach(WECHSEL_FRIST_MS, false)]))) return;
    location.reload();
    await new Promise<never>(() => {});
  } catch (e) {
    console.warn('Neue Fassung nicht übernommen', e);
  }
}

/** Vor dem ersten Laden: Der Browser merkt sich sonst nur 250 Dateien, `legeGeladenesAb` braucht alle. */
export function merkeGeladenes(): void {
  if (kannOffline()) performance.setResourceTimingBufferSize(4000);
}

/** Beim allerersten Besuch kamen Bilder, bevor der Service Worker da war. Sie kommen aus dem HTTP-Cache nachträglich in die Ablage. */
async function legeGeladenesAb(): Promise<void> {
  const ablage = await caches.open(DATEIEN_ABLAGE);
  const wurzel = new URL('assets/', document.baseURI).href;
  const da = new Set((await ablage.keys()).map((r) => r.url));
  const adressen = new Set(performance.getEntriesByType('resource').map((e) => e.name).filter((u) => u.startsWith(wurzel) && !da.has(u)));
  for (const u of adressen) {
    const antwort = await fetch(u, { cache: 'force-cache' });
    if (antwort.ok) await ablage.put(u, antwort);
  }
}

/**
 * Nach dem Start, damit das Einrichten der ersten Szene keine Leitung wegnimmt. Der Haken `data-offline` an <html> sagt
 * Prüfungen, dass alles bisher Geladene auf dem Gerät liegt.
 */
export async function meldeDienstAn(): Promise<void> {
  if (!kannOffline()) return;
  try {
    const erstesMal = !navigator.serviceWorker.controller;
    await navigator.serviceWorker.register(new URL(DIENST, document.baseURI), { updateViaCache: 'none' });
    await navigator.serviceWorker.ready;
    if (erstesMal) await legeGeladenesAb();
    document.documentElement.dataset['offline'] = 'bereit';
  } catch (e) {
    // Das Spiel läuft auch ohne; es braucht dann nur das Netz
    console.warn('Spiel ohne Netz nicht möglich', e);
  }
}
