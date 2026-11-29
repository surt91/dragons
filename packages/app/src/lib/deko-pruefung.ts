/**
 * Automatische Entwurfsprüfung für das Umdekorieren (ADR 0010, kuenstler.md):
 * 1. Nieten-Filter: erkennt Entwürfe, die das Original fast unverändert lassen (`aenderung < MIN_AENDERUNG`).
 * 2. Strukturtreue: prüft über die Korrelation der Sobel-Kantenbilder, ob Raumaufbau, Türen, Möbel und Ankerzonen
 *    erhalten geblieben sind (`strukturKorrelation >= MIN_STRUKTUR`).
 *
 * `pruefeEntwurfPixel` ist rein (ohne DOM) und direkt unit-testbar; `pruefeEntwurfBilder` rastert Original und
 * Entwurf im Browser auf ein kleines Prüfraster (160 × 90).
 */

export const DEKO_PRUEFUNG = {
  /** Prüfraster (schnell, glättet feines Pinselrauschen). */
  breite: 160,
  hoehe: 90,
  /** Mindest-Pixelabweichung (normiert 0..1; ~7 Graustufen im Mittel), sonst Niete „fast nichts geändert“. */
  minAenderung: 0.025,
  /** Mindest-Korrelation der Kantenstärken zwischen Original und Entwurf, damit Anker & Perspektive passen. */
  minStruktur: 0.30,
  /** Höchstens so viele Nachversuche je Entwurf bei Fehlschlag. */
  maxVersucheJeEntwurf: 3,
} as const;

export type DekoPruefGrund = 'zuAehnlich' | 'strukturVerloren';

export interface DekoPruefErgebnis {
  readonly ok: boolean;
  readonly grund: DekoPruefGrund | null;
  readonly aenderung: number;
  readonly strukturKorrelation: number;
}

/** Grauwert (Luminanz 0..1) je Pixel. */
function grauwerte(rgba: Uint8ClampedArray, pixel: number): Float32Array {
  const g = new Float32Array(pixel);
  for (let i = 0; i < pixel; i++) {
    const o = i * 4;
    g[i] = (0.299 * (rgba[o] ?? 0) + 0.587 * (rgba[o + 1] ?? 0) + 0.114 * (rgba[o + 2] ?? 0)) / 255;
  }
  return g;
}

/** Sobel-Kantenstärke auf dem inneren Rechteck (ohne 1-px-Rand). */
function sobelKanten(g: Float32Array, w: number, h: number): Float32Array {
  const k = new Float32Array(Math.max(0, (w - 2) * (h - 2)));
  let idx = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const tl = g[(y - 1) * w + (x - 1)]!;
      const tc = g[(y - 1) * w + x]!;
      const tr = g[(y - 1) * w + (x + 1)]!;
      const ml = g[y * w + (x - 1)]!;
      const mr = g[y * w + (x + 1)]!;
      const bl = g[(y + 1) * w + (x - 1)]!;
      const bc = g[(y + 1) * w + x]!;
      const br = g[(y + 1) * w + (x + 1)]!;
      const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      k[idx++] = Math.hypot(gx, gy);
    }
  }
  return k;
}

/** Pearson-Korrelation zweier gleich langer Vektoren (−1..1). */
function korrelation(a: Float32Array, b: Float32Array): number {
  const n = a.length;
  if (n === 0) return 1;
  let sa = 0;
  let sb = 0;
  for (let i = 0; i < n; i++) {
    sa += a[i]!;
    sb += b[i]!;
  }
  const ma = sa / n;
  const mb = sb / n;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < n; i++) {
    const va = a[i]! - ma;
    const vb = b[i]! - mb;
    num += va * vb;
    da += va * va;
    db += vb * vb;
  }
  const nenner = Math.sqrt(da * db);
  if (nenner < 1e-9) return da < 1e-9 && db < 1e-9 ? 1 : 0;
  return num / nenner;
}

/** Reine Pixelprüfung auf zwei gleich großen RGBA-Puffern. */
export function pruefeEntwurfPixel(
  original: Uint8ClampedArray, entwurf: Uint8ClampedArray, breite: number, hoehe: number,
): DekoPruefErgebnis {
  const pixel = breite * hoehe;
  if (pixel === 0 || original.length < pixel * 4 || entwurf.length < pixel * 4) {
    return { ok: false, grund: 'strukturVerloren', aenderung: 0, strukturKorrelation: 0 };
  }
  let diffSum = 0;
  for (let i = 0; i < pixel; i++) {
    const o = i * 4;
    diffSum += (
      Math.abs((original[o] ?? 0) - (entwurf[o] ?? 0))
      + Math.abs((original[o + 1] ?? 0) - (entwurf[o + 1] ?? 0))
      + Math.abs((original[o + 2] ?? 0) - (entwurf[o + 2] ?? 0))
    ) / (3 * 255);
  }
  const aenderung = diffSum / pixel;
  const kOrig = sobelKanten(grauwerte(original, pixel), breite, hoehe);
  const kEntw = sobelKanten(grauwerte(entwurf, pixel), breite, hoehe);
  const strukturKorrelation = korrelation(kOrig, kEntw);

  if (aenderung < DEKO_PRUEFUNG.minAenderung) {
    return { ok: false, grund: 'zuAehnlich', aenderung, strukturKorrelation };
  }
  if (strukturKorrelation < DEKO_PRUEFUNG.minStruktur) {
    return { ok: false, grund: 'strukturVerloren', aenderung, strukturKorrelation };
  }
  return { ok: true, grund: null, aenderung, strukturKorrelation };
}

async function ladeRgba(quelle: string | Blob, breite: number, hoehe: number): Promise<Uint8ClampedArray> {
  const url = typeof quelle === 'string' ? quelle : URL.createObjectURL(quelle);
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = url;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = breite;
    c.height = hoehe;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Kein 2D-Kontext für Entwurfsprüfung.');
    ctx.drawImage(img, 0, 0, breite, hoehe);
    return ctx.getImageData(0, 0, breite, hoehe).data;
  } finally {
    if (typeof quelle !== 'string') URL.revokeObjectURL(url);
  }
}

/** Prüft einen vom Bildserver gelieferten Entwurf gegen den Original-Raumhintergrund im Browser. */
export async function pruefeEntwurfBilder(originalUrl: string, entwurfBlob: Blob): Promise<DekoPruefErgebnis> {
  const { breite, hoehe } = DEKO_PRUEFUNG;
  const [orig, entw] = await Promise.all([ladeRgba(originalUrl, breite, hoehe), ladeRgba(entwurfBlob, breite, hoehe)]);
  return pruefeEntwurfPixel(orig, entw, breite, hoehe);
}
