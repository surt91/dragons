/** Testhilfen: Lage gemalter Bildteile gegen ihre Herkunft (werkzeuge/raeume) abgleichen. */
import { expect } from 'vitest';
import { bild } from '../src/raeume/bilder.ts';
import { polygonRahmen } from '../src/raeume/geometrie.ts';
import type { Variante } from '../src/raeume/typen.ts';

type Kasten = [number, number, number, number];
interface Herkunft {
  readonly bbox_buehne?: Kasten;
  readonly eingemalt?: readonly { readonly schluessel: string; readonly bbox_buehne: Kasten }[];
}
const HERKUNFT = import.meta.glob<Herkunft>('../src/raeume/bilder/**/*.herkunft.json', { eager: true, import: 'default' });
const herkunft = (schluessel: string): Herkunft | undefined => HERKUNFT[`../src/raeume/bilder/${schluessel}.herkunft.json`];

/** Ein Bildteil steht mit Fußpunkt und Höhe dort, wo es herausgelöst wurde (Bild-x = Kern-x + Seitenreserve). */
export function pruefeBildteil(schluessel: string, a: { x: number; y: number; h?: number }, seitenreserve: number): void {
  const h = herkunft(schluessel)?.bbox_buehne;
  expect(h, schluessel).toBeDefined();
  const [x0, y0, x1, y1] = h!;
  const { fuss } = bild(schluessel);
  expect(Math.abs(a.x - (x0 + fuss![0] * (x1 - x0) - seitenreserve)), `${schluessel} x`).toBeLessThanOrEqual(1);
  expect(Math.abs(a.y - (y0 + fuss![1] * (y1 - y0))), `${schluessel} y`).toBeLessThanOrEqual(1);
  expect(Math.abs((a.h ?? 0) - (y1 - y0)), `${schluessel} h`).toBeLessThanOrEqual(1);
}

/** Eine Fläche deckt das ins Raumbild der Variante eingemalte Bildteil (einmalen.py, Herkunft `eingemalt`). */
export function pruefeEingemalt(v: Variante, teil: string, flaeche: string): void {
  const hg = v.hintergrund.standard;
  expect(typeof hg, `${v.id} Hintergrund aus einem Bild`).toBe('string');
  const e = herkunft(hg as string)?.eingemalt?.find((t) => t.schluessel === teil);
  expect(e, `${v.id} ${teil}`).toBeDefined();
  const [x0, y0, x1, y1] = e!.bbox_buehne;
  const r = polygonRahmen(v.flaechen[flaeche]!);
  const sr = v.seitenreserve ?? 0;
  const links = typeof sr === 'number' ? sr : sr.links;
  for (const [ist, soll] of [[r.x0, x0 - links], [r.y0, y0], [r.x1, x1 - links], [r.y1, y1]] as const) {
    expect(Math.abs(ist - soll), `${v.id} ${flaeche}`).toBeLessThanOrEqual(1);
  }
}
