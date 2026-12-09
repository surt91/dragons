/**
 * @drachen/darstellung – prozedurale Drachen-Geometrie und WebGL-Renderer für gezeichnete Teile im Stil des
 * Papiertheaters (ADR 0015): Die Teile sind Federzeichnungen, die Farbe aus dem `Aussehen` liegt als Lasur darüber.
 *
 * - `bauen(aussehen)`: reine Geometrie (ohne DOM).
 * - `turing(typ, seed)`: Turing-Muster (Gray-Scott) als Float32Array, mit Cache.
 * - `TEILE`: Manifest der Teile (Vite-Asset-URLs + Metadaten).
 * - `zeichenplan(aussehen)`: alle Netze und Materialien (ohne GL, testbar).
 * - `DrachenRenderer` (gemeinsam: `standardRenderer()`): `zeichne`/`zeichneEi` in ein Canvas, deterministisch. Teile lädt
 *   er nach Bedarf: vor dem Zeichnen `laden(teilDateienFuer(aussehen))` bzw. `teilDateienFuerEi`; `erzeugen()` lädt alle.
 *   Verliert er seinen WebGL-Kontext, baut er sich bei der Rückkehr neu auf; Aufträge scheitern solange mit
 *   `GrafikFehler` ('unterbrochen': nach `bereit()` erneut versuchen; 'fehlt': kein WebGL, `grafikNeuVersuchen()`).
 * - Posen (`pose`: stehend, liegend, schlafend, fressend, fliegend, laufend) und Animationsphase (`phase`)
 *   für `bauen`, `zeichenplan` und alle Render-Funktionen. Wie jeder Bauplan sie hält, steht in den Haltungsprofilen
 *   (`HALTUNGSPROFILE`, geometrie/profil.ts): Vierbeiner, Wyvern auf Vogelbeinen, Lindwurm in Bögen, Himmelsdrache gewellt.
 * - Boxtür-Pose (`pose: 'boxtuer'`, `variante`: wach, doesen, fressen; `tuerHoehe`): nur Hals und Kopf über der Halbtür,
 *   im Bild mit `tuerkante` und `halsBreite` (Zeichenplan; die App nutzt sie nicht mehr, Rückbau in E6).
 * - Boxtür aus der Figur (figur/boxtuer.ts): `figurBoxtuerSchritte(figur, { variante, massstab, kauStufe, tuerHoehe })`
 *   stellt die Standfigur an die Tür (Hals gehoben, Kopf je Haltung gedreht) und schneidet sie an der Türkante; Türkante,
 *   Ausschnitt und Schnauzenspitze folgen Lösung und Kopfprobe. `BOXTUER_OHNE`: Gruppen ohne Bild in dieser Figur.
 * - `DrachenRenderer.bild` / `eiBild`: Bitmap für Räume mit Bodenpunkt und Maßstab; Porträt-Ausschnitt.
 * - `eiPlan`: Eier aus `EiAussehen`.
 * - Gliederfigur aus Papier (figur/, ADR 0015): `gliederfigur(aussehen)` zerlegt den stehenden Drachen in Glieder mit
 *   Gelenken (ohne DOM, testbar); `papierfigur(renderer, aussehen)` zeichnet die Teile einmal; `stellung(figur, bewegung, t)`
 *   und `loese(figur, stellung)` liefern die Lage jedes Teils; `zeichneFigur(ctx, figur, loesung, …)` setzt sie in 2D zusammen.
 *   Bewegung im Spiel läuft nur so (kein Sprite-Blatt).
 * - Kiefergelenk: Der gemalte Kopf ist in Oberkopf, Unterkiefer, Kehle und Maulinneres geteilt (`KIEFER`, Teile aus
 *   werkzeuge/teile/). Im Zeichenplan öffnet `kieferWinkel` das Maul (Boxtür „fressen“ von selbst); in der Gliederfigur
 *   ist der Unterkiefer ein Glied (`Stellung.kiefer`). Bewegungen mit offenem Maul: fressen, gaehnen, feuerspucken
 *   (mit Flamme, `Stellung.feuer`) und `stehen` (Ruhe, gähnt gelegentlich).
 * - Bänderkampf (figur/kampf.ts, ADR 0028): Ansagen, feine Zeichen, Ausführungen und Bänder für alle Baupläne
 *   (`KAMPF_BEWEGUNG`, `kampfStellung`, `kampfFolge`, `kampfPaar`); Beispiel eines Gangs in der README des Pakets.
 */
export * from './geometrie/index.ts';
export * from './muster/index.ts';
export * from './teile/index.ts';
export * from './webgl/index.ts';
export * from './ei/index.ts';
export * from './figur/index.ts';
export { hslZuRgb, rampe, flach, hslCss, type Rgb, type Rampe } from './farbe.ts';
