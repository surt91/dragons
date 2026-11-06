/**
 * @drachen/darstellung – prozedurale Drachen-Geometrie und WebGL-Renderer für bemalte Teile.
 *
 * - `bauen(aussehen)`: reine Geometrie (ohne DOM).
 * - `turing(typ, seed)`: Turing-Muster (Gray-Scott) als Float32Array, mit Cache.
 * - `TEILE`: Manifest der gemalten Teile (Vite-Asset-URLs + Metadaten).
 * - `zeichenplan(aussehen)`: alle Netze und Materialien (ohne GL, testbar).
 * - `rendere(aussehen, canvas | optionen)`: WebGL2-Bild, deterministisch.
 */
export * from './geometrie/index.ts';
export * from './muster/index.ts';
export * from './teile/index.ts';
export * from './webgl/index.ts';
export { hslZuRgb, rampe, flach, hslCss, type Rgb, type Rampe } from './farbe.ts';
