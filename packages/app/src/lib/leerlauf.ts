/** Ruft `f`, wenn der Hauptthread ruht, spätestens nach fünf Sekunden (ohne `requestIdleCallback`, etwa Safari: nach einer halben). */
export function imLeerlauf(f: () => void): void {
  if ('requestIdleCallback' in globalThis) requestIdleCallback(f, { timeout: 5000 });
  else setTimeout(f, 500);
}
