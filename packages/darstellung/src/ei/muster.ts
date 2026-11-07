/**
 * Zeichnung der Eischale als Maske (0 = Schale, 1 = Zeichnung) – rein und deterministisch.
 *
 * Die Maske liegt im Bildraum des gemalten Eis (u nach rechts, v nach unten). Sprenkel, Streifen und
 * Marmorierung werden auf der gewölbten Oberfläche berechnet (Längengrad φ aus der Bildposition): Zum Rand hin
 * werden sie verkürzt, Ringe biegen sich wie bei einer leichten Aufsicht. Gleicher Typ, Seed und Form → bitgleiche Maske.
 */
import type { EiMuster } from '@drachen/kern';
import { mulberry32 } from '../muster/turing.ts';

export interface EiMusterFeld {
  /** Deckung der Zeichnung je Pixel, 0–255, zeilenweise (v nach unten). */
  readonly daten: Uint8Array;
  readonly breite: number;
  readonly hoehe: number;
}

export interface EiMusterOptionen {
  breite?: number;
  hoehe?: number;
  /** Höhe der breitesten Stelle (Anteil von oben), Standard wie das gemalte Ei. */
  breitesteStelle?: number;
  cache?: boolean;
}

const glatt = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Ganzzahl-Hash → [0, 1). */
function hash(x: number, y: number, s: number): number {
  let h = (Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(s | 0, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Wertrauschen mit glatter Interpolation, Bereich 0–1. */
function rauschen(x: number, y: number, s: number): number {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, s: number, oktaven = 4): number {
  let summe = 0, amp = 0.5, f = 1, norm = 0;
  for (let i = 0; i < oktaven; i++) {
    summe += amp * rauschen(x * f, y * f, s + i * 101);
    norm += amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return summe / norm;
}

const cache = new Map<string, EiMusterFeld>();

/**
 * Maske der Schalenzeichnung.
 * @param form Breite zu Höhe des gezeichneten Eis (für die Verkürzung zum Rand hin).
 */
export function eiMuster(typ: EiMuster, seed: number, form = 0.75, optionen: EiMusterOptionen = {}): EiMusterFeld {
  const B = Math.max(8, Math.floor(optionen.breite ?? 192));
  const H = Math.max(8, Math.floor(optionen.hoehe ?? 256));
  const yw = Math.max(0.2, Math.min(0.8, optionen.breitesteStelle ?? 0.535));
  const s = Number.isFinite(seed) ? Math.floor(seed) : 0;
  const f = Math.max(0.3, Math.min(1.5, Number.isFinite(form) ? form : 0.75));
  const schluessel = `${typ}:${s}:${f.toFixed(3)}:${B}x${H}:${yw}`;
  const mitCache = optionen.cache ?? true;
  const treffer = mitCache ? cache.get(schluessel) : undefined;
  if (treffer) return treffer;

  const daten = new Uint8Array(B * H);
  const zufall = mulberry32(s * 977 + 31);
  /** halbe Breite (in Höhen-Einheiten) an der Höhe y. */
  const halbbreite = (y: number): number => {
    const t = y < yw ? (yw - y) / yw : (y - yw) / (1 - yw);
    return 0.5 * f * Math.sqrt(Math.max(0, 1 - t * t));
  };

  let wert: (phi: number, y: number, r: number) => number;
  switch (typ) {
    case 'gesprenkelt': {
      // Sprenkel, zum stumpfen Ende (unten) hin dichter, dazu wenige größere Flecken
      const anzahl = 80 + Math.floor(zufall() * 70);
      const flecken: { phi: number; y: number; r: number; a: number; b: number }[] = [];
      while (flecken.length < anzahl) {
        const y = zufall();
        if (zufall() > 0.35 + 0.65 * Math.pow(y, 1.4)) continue;
        const gross = zufall() < 0.12;
        const r = gross ? 0.025 + zufall() * 0.03 : 0.006 + Math.pow(zufall(), 2) * 0.018;
        flecken.push({ phi: (zufall() * 2 - 1) * 1.75, y, r, a: zufall() * 6.283, b: zufall() * 6.283 });
      }
      wert = (phi, y, r) => {
        let p = 0;
        for (const k of flecken) {
          const dy = y - k.y;
          if (Math.abs(dy) > k.r * 1.6) continue;
          const dx = r * (phi - k.phi);
          if (Math.abs(dx) > k.r * 1.6) continue;
          const th = Math.atan2(dy, dx);
          const rand = k.r * (1 + 0.28 * Math.sin(3 * th + k.a) + 0.14 * Math.sin(5 * th + k.b));
          const d = Math.hypot(dx, dy) / rand;
          p = Math.max(p, 1 - glatt(0.78, 1.0, d));
        }
        return p;
      };
      break;
    }
    case 'gestreift': {
      // Ringe um das Ei, wellig und unterschiedlich breit; manchmal leicht gewendelt
      const anzahl = 3 + Math.floor(zufall() * 4);
      const breite = 0.28 + zufall() * 0.22;
      const wendel = zufall() < 0.4 ? (zufall() * 2 - 1) * 0.12 : 0;
      const a = zufall() * 6.283, b = zufall() * 6.283, versatz = zufall();
      wert = (phi, y) => {
        // leichte Aufsicht: Ringe vorn tiefer als am Rand
        const ring = y - 0.035 * Math.cos(phi) + 0.022 * Math.sin(3 * phi + a) + 0.012 * Math.sin(7 * phi + b) + (wendel * phi) / Math.PI
          + 0.03 * (fbm(phi * 2.2, y * 9, s) - 0.5);
        const fr = ring * anzahl + versatz;
        const g = fr - Math.floor(fr);
        const w = breite * (0.8 + 0.4 * fbm(phi * 1.5 + 7, y * 4, s + 5));
        return glatt(0, 0.06, g) * (1 - glatt(w - 0.06, w, g));
      };
      break;
    }
    case 'marmoriert': {
      // Adern aus verzerrten Sinuswellen, dazu wolkige Schlieren
      const frequenz = 3 + zufall() * 3;
      const neigung = (zufall() * 2 - 1) * 1.2;
      const staerke = 3 + zufall() * 3;
      wert = (phi, y, r) => {
        const sx = (r * phi) / Math.max(0.05, f) * 2.2, sy = y * 2.2;
        const n = fbm(sx * 1.6, sy * 1.6, s, 5);
        const m = Math.abs(Math.sin(Math.PI * (frequenz * (sy + neigung * sx) + staerke * n)));
        // Aderbreite schwankt: mal haarfein, mal breiter verlaufen
        const breite = 0.06 + 0.3 * Math.pow(fbm(sx * 0.9 + 11, sy * 0.9, s + 29, 3), 2);
        const ader = 1 - glatt(breite * 0.3, breite, m);
        const wolke = glatt(0.55, 0.8, fbm(sx * 2.4 + 3, sy * 2.4, s + 17, 4));
        return Math.max(ader, wolke * 0.45);
      };
      break;
    }
    default:
      wert = () => 0;
  }

  for (let j = 0; j < H; j++) {
    const y = (j + 0.5) / H;
    const hb = halbbreite(y);
    for (let i = 0; i < B; i++) {
      const x = ((i + 0.5) / B - 0.5) * f; // in Höhen-Einheiten
      if (hb <= 1e-4 || Math.abs(x) > hb * 1.02) continue;
      const phi = Math.asin(Math.max(-1, Math.min(1, x / hb)));
      const p = wert(phi, y, hb);
      daten[j * B + i] = Math.round(255 * Math.max(0, Math.min(1, p)));
    }
  }
  const feld: EiMusterFeld = { daten, breite: B, hoehe: H };
  if (mitCache) {
    cache.set(schluessel, feld);
    while (cache.size > 64) cache.delete(cache.keys().next().value!);
  }
  return feld;
}
