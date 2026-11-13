/**
 * @drachen/darstellung – prozedurale Drachen-Geometrie und WebGL-Renderer für bemalte Teile.
 *
 * - `bauen(aussehen)`: reine Geometrie (ohne DOM).
 * - `turing(typ, seed)`: Turing-Muster (Gray-Scott) als Float32Array, mit Cache.
 * - `TEILE`: Manifest der gemalten Teile (Vite-Asset-URLs + Metadaten).
 * - `zeichenplan(aussehen)`: alle Netze und Materialien (ohne GL, testbar).
 * - `rendere(aussehen, canvas | optionen)`: WebGL2-Bild, deterministisch.
 * - Posen (`pose`: stehend, liegend, schlafend, fressend, fliegend, laufend) und Animationsphase (`phase`)
 *   für `bauen`, `zeichenplan` und alle Render-Funktionen. Wie jeder Bauplan sie hält, steht in den Haltungsprofilen
 *   (`HALTUNGSPROFILE`, geometrie/profil.ts): Vierbeiner, Wyvern auf Vogelbeinen, Lindwurm in Bögen, Himmelsdrache gewellt.
 * - Boxtür-Pose (`pose: 'boxtuer'`, `variante`: wach, doesen, fressen; `tuerHoehe`): nur Hals und Kopf über der Halbtür,
 *   im Bild mit `tuerkante` und `halsBreite`.
 * - `rendereBild` / `DrachenRenderer.bild`: Bitmap für Räume mit Bodenpunkt und Maßstab; Porträt-Ausschnitt.
 * - `rendereAnimation`: Sprite-Blatt einer Bewegung (Flügelschlag, Gangzyklus) mit festem Anker.
 * - `eiPlan`, `rendereEi`, `rendereEiBild`: Eier aus `EiAussehen`.
 * - Gliederfigur aus Papier (figur/, ADR 0015): `gliederfigur(aussehen)` zerlegt den stehenden Drachen in Glieder mit
 *   Gelenken (ohne DOM, testbar); `papierfigur(renderer, aussehen)` zeichnet die Teile einmal; `stellung(figur, bewegung, t)`
 *   und `loese(figur, stellung)` liefern die Lage jedes Teils; `zeichneFigur(ctx, figur, loesung, …)` setzt sie in 2D zusammen.
 */
export * from './geometrie/index.ts';
export * from './muster/index.ts';
export * from './teile/index.ts';
export * from './webgl/index.ts';
export * from './ei/index.ts';
export * from './figur/index.ts';
export { hslZuRgb, rampe, flach, hslCss, type Rgb, type Rampe } from './farbe.ts';
