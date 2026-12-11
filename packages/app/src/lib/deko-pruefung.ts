/**
 * Automatische Entwurfsprüfung für das Umdekorieren (ADR 0010, kuenstler.md):
 * 1. Nieten-Filter: erkennt Entwürfe, die das Original fast unverändert lassen (`aenderung < MIN_AENDERUNG`).
 * 2. Strukturtreue: prüft über die Korrelation der Helligkeit auf einem groben Raster (32 × 18), ob Raumaufbau, Türen,
 *    Möbel und Ankerzonen erhalten geblieben sind (`strukturKorrelation >= MIN_STRUKTUR`). Kanten taugen dafür nicht:
 *    Ein Umbau bringt viel neuen Zierrat (Ranken, Schnitzwerk), ein gelungener Entwurf lag dort nicht höher als ein
 *    Raum mit verlorener Perspektive oder zugewachsenen Boxöffnungen (Versuche 2026-12-11).
 *
 * `pruefeEntwurfPixel` ist rein (ohne DOM) und direkt unit-testbar; `pruefeEntwurfBilder` rastert Original und
 * Entwurf im Browser auf ein kleines Prüfraster (160 × 90).
 */

export const DEKO_PRUEFUNG = {
  /** Prüfraster (schnell, glättet feines Pinselrauschen). */
  breite: 160,
  hoehe: 90,
  /**
   * Mindest-Pixelabweichung (normiert 0..1), sonst Niete „fast nichts geändert“. Ein Entwurf, der nur Ranken ergänzt,
   * lag bei etwa 0,18, ein spürbarer Umbau bei 0,25 bis 0,33.
   */
  minAenderung: 0.12,
  /** Seitenlänge der Blöcke des groben Rasters für die Strukturtreue (160 × 90 → 32 × 18). */
  strukturBlock: 5,
  /**
   * Mindest-Korrelation der groben Helligkeit zwischen Original und Entwurf, damit Anker & Perspektive passen.
   * Gelungene Umbauten lagen bei 0,40 bis 0,70, Ställe mit Gang-Perspektive oder zugewachsenen Öffnungen bei −0,3 bis 0,35.
   */
  minStruktur: 0.38,
  /** Höchstens so viele Nachversuche je Entwurf bei Fehlschlag. */
  maxVersucheJeEntwurf: 3,
} as const;

type DekoPruefGrund = 'zuAehnlich' | 'strukturVerloren';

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

/**
 * Mittlere Helligkeit in Blöcken von `block` × `block` Pixeln (grobes Raster). Auf ihm zeigt sich die Raumaufteilung:
 * wo Wände, Möbel und dunkle Öffnungen sitzen, nicht ihr Zierrat.
 */
function grobraster(g: Float32Array, w: number, h: number, block: number): Float32Array {
  const bw = Math.max(1, Math.floor(w / block));
  const bh = Math.max(1, Math.floor(h / block));
  const r = new Float32Array(bw * bh);
  for (let by = 0; by < bh; by++) {
    for (let bx = 0; bx < bw; bx++) {
      let summe = 0;
      let n = 0;
      for (let y = by * block; y < Math.min(h, (by + 1) * block); y++) {
        for (let x = bx * block; x < Math.min(w, (bx + 1) * block); x++) {
          summe += g[y * w + x]!;
          n++;
        }
      }
      r[by * bw + bx] = n > 0 ? summe / n : 0;
    }
  }
  return r;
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
  const block = DEKO_PRUEFUNG.strukturBlock;
  const strukturKorrelation = korrelation(
    grobraster(grauwerte(original, pixel), breite, hoehe, block), grobraster(grauwerte(entwurf, pixel), breite, hoehe, block),
  );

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
