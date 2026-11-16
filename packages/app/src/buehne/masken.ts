/**
 * Alphamasken der Bild-Requisiten für den Treffertest (DOM): einmal je Bild-URL in geringer Auflösung gelesen.
 * Unter `file://` oder bei fremden Bildern liefert das Lesen `null` – dann gilt der Rahmen des Bildes.
 */
import type { Alphamaske } from '../raeume/geometrie.ts';

const masken = new Map<string, Promise<Alphamaske | null>>();

export function bildMaske(url: string): Promise<Alphamaske | null> {
  let m = masken.get(url);
  if (!m) {
    m = new Promise((ok) => {
      const bild = new Image();
      bild.decoding = 'async';
      // decode() dekodiert außerhalb des Hauptthreads; drawImage nimmt dann das fertige Bild (sonst dekodierte es selbst,
      // synchron – bei einem Raumbild Hunderte Millisekunden mit Software-Rendering)
      bild.src = url;
      bild.decode().then(() => {
        try {
          const w = Math.max(1, Math.round(bild.naturalWidth / 3)), h = Math.max(1, Math.round(bild.naturalHeight / 3));
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          const ctx = c.getContext('2d', { willReadFrequently: true });
          if (!ctx) return ok(null);
          ctx.drawImage(bild, 0, 0, w, h);
          const d = ctx.getImageData(0, 0, w, h).data;
          const a = new Uint8Array(w * h);
          for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] ?? 0;
          ok({ w, h, a });
        } catch {
          ok(null);
        }
      }, () => ok(null));
    });
    masken.set(url, m);
  }
  return m;
}
