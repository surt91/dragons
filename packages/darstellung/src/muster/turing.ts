/**
 * Turing-Muster per Gray-Scott-Reaktions-Diffusion (Portierung von `turing()` aus
 * prototypen/grafikproben/prozedural/drache.js). Reine Funktion ohne DOM; gleiche
 * Eingabe → bitgleiches Ergebnis. Ergebnisse werden in einem kleinen LRU-Cache gehalten.
 */
import type { MusterTyp } from '@drachen/kern';

/** Feed- und Kill-Rate je Mustertyp. */
export const MUSTER_PARAMETER: Readonly<Record<MusterTyp, readonly [feed: number, kill: number]>> = {
  flecken: [0.03, 0.062],
  streifen: [0.029, 0.057],
  netz: [0.039, 0.058],
};

export interface MusterFeld {
  /** V-Konzentration je Zelle, zeilenweise; Werte etwa 0 … 0,4. */
  readonly daten: Float32Array;
  readonly breite: number;
  readonly hoehe: number;
}

export interface TuringOptionen {
  breite?: number;
  hoehe?: number;
  iterationen?: number;
  /** Ergebnis aus dem Cache nehmen bzw. dort ablegen (Standard: true). */
  cache?: boolean;
}

/** Mulberry32 – derselbe Generator wie im Prototyp, damit Seeds dieselben Muster ergeben. */
export function mulberry32(seed: number): () => number {
  let a = (Number.isFinite(seed) ? seed : 0) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * So viele Muster hält der Cache (je Feld 128 × 96 Zellen à 4 Byte, rund 48 KB; zusammen höchstens rund 6 MB). Die App
 * rechnet die Muster der Drachen des Spielstands im Leerlauf vor und legt sie hier ab; ihre Obergrenzen richten sich
 * nach diesem Wert.
 */
export const MUSTER_CACHE_GROESSE = 128;
const cache = new Map<string, MusterFeld>();

export function leereMusterCache(): void {
  cache.clear();
}

function schluesselVon(typ: MusterTyp, seed: number, optionen: TuringOptionen): { schluessel: string; b: number; h: number; iter: number } {
  const b = Math.max(4, Math.floor(optionen.breite ?? 128));
  const h = Math.max(4, Math.floor(optionen.hoehe ?? 96));
  const iter = Math.max(0, Math.floor(optionen.iterationen ?? 4200));
  return { schluessel: `${typ}:${seed}:${b}x${h}:${iter}`, b, h, iter };
}

/**
 * Legt ein anderswo (z. B. in einem Worker mit `turing`) berechnetes Feld in den Cache, damit der Renderer es nicht
 * im Hauptthread rechnen muss. Das Feld muss zu Typ, Seed und Optionen passen.
 */
export function musterEintragen(typ: MusterTyp, seed: number, feld: MusterFeld, optionen: TuringOptionen = {}): void {
  const { schluessel, b, h } = schluesselVon(typ, seed, optionen);
  if (feld.breite !== b || feld.hoehe !== h || feld.daten.length !== b * h) return;
  cache.delete(schluessel);
  cache.set(schluessel, feld);
  while (cache.size > MUSTER_CACHE_GROESSE) cache.delete(cache.keys().next().value!);
}

export function turing(typ: MusterTyp, seed: number, optionen: TuringOptionen = {}): MusterFeld {
  const { schluessel, b, h, iter } = schluesselVon(typ, seed, optionen);
  const mitCache = optionen.cache ?? true;
  if (mitCache) {
    const treffer = cache.get(schluessel);
    if (treffer) {
      cache.delete(schluessel);
      cache.set(schluessel, treffer); // LRU: ans Ende
      return treffer;
    }
  }
  const [F, k] = MUSTER_PARAMETER[typ] ?? MUSTER_PARAMETER.flecken;
  const rng = mulberry32(seed * 31 + 7);
  const n = b * h;
  let U = new Float32Array(n).fill(1);
  let V = new Float32Array(n);
  let U2 = new Float32Array(n);
  let V2 = new Float32Array(n);
  for (let s = 0; s < Math.round(n / 140); s++) {
    const cx = Math.floor(rng() * b), cy = Math.floor(rng() * h);
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const i = ((cy + dy + h) % h) * b + ((cx + dx + b) % b);
        U[i] = 0.5;
        V[i] = 0.25;
      }
    }
  }
  for (let i = 0; i < n; i++) V[i] = V[i]! + rng() * 0.02;
  const Du = 0.2097, Dv = 0.105;
  for (let it = 0; it < iter; it++) {
    for (let y = 0; y < h; y++) {
      const ym = (y === 0 ? h - 1 : y - 1) * b, yp = (y === h - 1 ? 0 : y + 1) * b, y0 = y * b;
      for (let x = 0; x < b; x++) {
        // Nachbarn mit Umlauf am Rand; ohne Modulo in der innersten Schleife (sie läuft 128 · 96 · 4200-mal)
        const xm = x === 0 ? b - 1 : x - 1, xp = x === b - 1 ? 0 : x + 1, i = y0 + x;
        const u = U[i]!, v = V[i]!;
        const lu = U[y0 + xm]! + U[y0 + xp]! + U[ym + x]! + U[yp + x]! - 4 * u;
        const lv = V[y0 + xm]! + V[y0 + xp]! + V[ym + x]! + V[yp + x]! - 4 * v;
        const uvv = u * v * v;
        U2[i] = u + Du * lu - uvv + F * (1 - u);
        V2[i] = v + Dv * lv + uvv - (F + k) * v;
      }
    }
    [U, U2] = [U2, U];
    [V, V2] = [V2, V];
  }
  const feld: MusterFeld = { daten: V, breite: b, hoehe: h };
  if (mitCache) {
    cache.set(schluessel, feld);
    while (cache.size > MUSTER_CACHE_GROESSE) cache.delete(cache.keys().next().value!);
  }
  return feld;
}

/**
 * Feld als Bytes 0–255 (V linear auf 0 … `vMax` abgebildet), z. B. für eine R8-Textur.
 * Die Schwelle (Musterkante) wendet der Shader an, damit die Kanten bei jeder Vergrößerung glatt bleiben.
 */
export function musterBytes(feld: MusterFeld, vMax = 0.5): Uint8Array {
  const aus = new Uint8Array(feld.daten.length);
  for (let i = 0; i < aus.length; i++) aus[i] = Math.round(255 * Math.max(0, Math.min(1, feld.daten[i]! / vMax)));
  return aus;
}

/** Feld als weiche Maske 0–255 (Smoothstep zwischen den Kanten), wie `musterBild()` im Prototyp. */
export function musterMaske(feld: MusterFeld, kante: readonly [number, number] = [0.16, 0.26]): Uint8Array {
  const aus = new Uint8Array(feld.daten.length);
  const [k0, k1] = kante;
  for (let i = 0; i < aus.length; i++) {
    const t = Math.max(0, Math.min(1, (feld.daten[i]! - k0) / (k1 - k0)));
    aus[i] = Math.round(255 * t * t * (3 - 2 * t));
  }
  return aus;
}
