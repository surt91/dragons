/**
 * Alphamasken der Bild-Requisiten für den Treffertest (DOM): einmal je Bild-URL in geringer Auflösung gelesen.
 * Unter `file://` oder bei fremden Bildern liefert das Lesen `null` – dann gilt der Rahmen des Bildes.
 */
import type { Alphamaske } from '../raeume/geometrie.ts';

const masken = new Map<string, Promise<Alphamaske | null>>();

export function bildMaske(url: string): Promise<Alphamaske | null> {
  let m = masken.get(url);
  if (!m) {
    m = leseMaske(url).catch(() => null);
    masken.set(url, m);
  }
  return m;
}

/**
 * Dekodiert und verkleinert das Bild außerhalb des Hauptthreads (`createImageBitmap` aus der Datei, die meist schon im
 * Cache liegt) und liest nur das kleine Bild. Früher zeichnete `drawImage` das volle Bild auf eine Leinwand für den
 * Prozessor und verkleinerte es dort, im Hauptthread (Leistungsmessung K8: 235 ms von 1354 ms Skript beim
 * Raumwechsel, CPU-Drossel 4).
 */
async function leseMaske(url: string): Promise<Alphamaske | null> {
  // Maße aus dem Kopf der Datei: `load` dekodiert das Bild nicht
  const bild = new Image();
  const geladen = new Promise<void>((ok, fehler) => {
    bild.onload = () => ok();
    bild.onerror = fehler;
  });
  bild.src = url;
  const [datei] = await Promise.all([fetch(url).then((r) => (r.ok ? r.blob() : null)), geladen]);
  if (!datei) return null;
  const w = Math.max(1, Math.round(bild.naturalWidth / 3)), h = Math.max(1, Math.round(bild.naturalHeight / 3));
  const klein = await createImageBitmap(datei, { resizeWidth: w, resizeHeight: h, resizeQuality: 'low' });
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(klein, 0, 0);
  klein.close();
  const d = ctx.getImageData(0, 0, w, h).data;
  const a = new Uint8Array(w * h);
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] ?? 0;
  return { w, h, a };
}
