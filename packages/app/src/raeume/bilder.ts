/**
 * Zugriff auf das Manifest der Raumbilder (rein, testbar). Die URLs liefert bildquellen.ts (Vite).
 *
 * Das Manifest schreibt `packages/app/werkzeuge/raumbilder.py`; Format siehe README.md.
 */
import MANIFEST from './bilder/manifest.json';
import type { BildEintrag, BildId, HintergrundBild, Kachel, Ladeklasse } from './typen.ts';
import { BUEHNE } from './typen.ts';

export const BILDER: Readonly<Record<BildId, BildEintrag>> = MANIFEST as unknown as Record<BildId, BildEintrag>;

export function gibtBild(id: BildId): boolean {
  return id in BILDER;
}

/** Eintrag eines Bildes; wirft bei unbekannten Schlüsseln (Tippfehler sollen in Tests auffallen). */
export function bild(id: BildId): BildEintrag {
  const e = BILDER[id];
  if (!e) throw new Error(`Raumbild „${id}“ fehlt im Manifest (src/raeume/bilder/manifest.json)`);
  return e;
}

export function istPlatzhalter(id: BildId): boolean {
  return BILDER[id]?.platzhalter === true;
}

/** Ladeklasse eines Manifest-Eintrags (Standard `'stufen'`). */
export function ladeklasse(e: Pick<BildEintrag, 'vorladen'>): Ladeklasse {
  return e.vorladen ?? 'stufen';
}

/** Ob ein Bild nur bei Bedarf nachgeladen wird (`vorladen: 'bedarf'`) und aus Stufe 2 herausbleibt. */
export function istBedarfsbild(id: BildId): boolean {
  return BILDER[id]?.vorladen === 'bedarf';
}

/** Erstes vorhandene Bild aus einer Liste (z. B. höchste vorhandene Ausbaustufe als Ersatz). */
export function erstesBild(...kandidaten: BildId[]): { bild: BildId; ersatz: boolean } {
  for (const [i, k] of kandidaten.entries()) if (gibtBild(k)) return { bild: k, ersatz: i > 0 };
  throw new Error(`Keines der Raumbilder vorhanden: ${kandidaten.join(', ')}`);
}

/** Kacheln eines Hintergrunds mit aufgelöster Lage und Größe auf der Bühne. */
export interface KachelLage {
  readonly bild: BildId;
  readonly x: number;
  readonly breite: number;
  readonly hoehe: number;
  /** Ausschnitt in Bildpixeln. */
  readonly ausschnitt: readonly [number, number, number, number];
  readonly filter?: string;
}

export function kachelLagen(h: HintergrundBild): KachelLage[] {
  const kacheln: readonly Kachel[] = typeof h === 'string' ? [{ bild: h }] : h;
  let rechts = 0;
  return kacheln.map((k) => {
    const e = bild(k.bild);
    const a = k.ausschnitt ?? [0, 0, e.breite, e.hoehe];
    const breite = k.breite ?? ((a[2] - a[0]) * BUEHNE.hoehe) / (a[3] - a[1]);
    const x = k.x ?? rechts;
    rechts = x + breite;
    return { bild: k.bild, x, breite, hoehe: BUEHNE.hoehe, ausschnitt: a, ...(k.filter ? { filter: k.filter } : {}) };
  });
}

/** Alle Bilder eines Hintergrunds (für Vorladen und Prüfungen). */
export function hintergrundBilder(h: HintergrundBild): BildId[] {
  return typeof h === 'string' ? [h] : h.map((k) => k.bild);
}

/** Größe eines Sprites bei vorgegebener Breite oder Höhe (Seitenverhältnis bleibt). */
export function spriteGroesse(id: BildId, groesse: { b?: number; h?: number }): { b: number; h: number } {
  const e = bild(id);
  if (groesse.b !== undefined) return { b: groesse.b, h: (groesse.b * e.hoehe) / e.breite };
  if (groesse.h !== undefined) return { b: (groesse.h * e.breite) / e.hoehe, h: groesse.h };
  return { b: e.breite, h: e.hoehe };
}
