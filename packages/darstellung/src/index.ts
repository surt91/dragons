/**
 * @drachen/darstellung – prozedurale Drachen-Geometrie und WebGL-Renderer für gezeichnete Teile im Stil des
 * Papiertheaters (ADR 0015): Die Teile sind Federzeichnungen, die Farbe aus dem `Aussehen` liegt als Lasur darüber.
 *
 * - `bauen(aussehen)`: reine Geometrie (ohne DOM); Grundlage der Gliederfigur (Stand- und Flugpose).
 * - `turing(typ, seed)`: Turing-Muster (Gray-Scott) als Float32Array, mit Cache.
 * - `TEILE`: Manifest der Teile (Vite-Asset-URLs + Metadaten).
 * - `zeichenplan(aussehen)`: alle Netze und Materialien (ohne GL, testbar); die Gliederfigur teilt ihn in Glieder.
 * - `DrachenRenderer` (gemeinsam: `standardRenderer()`): führt Zeichenpläne aus (Teile der Papierfigur, Eier: `zeichneEi`,
 *   `eiBild`), deterministisch. Teile lädt er nach Bedarf: vor dem Zeichnen `laden(teilDateienFuer(aussehen))` bzw.
 *   `teilDateienFuerEi`; `erzeugen()` lädt alle. Verliert er seinen WebGL-Kontext, baut er sich bei der Rückkehr neu auf;
 *   Aufträge scheitern solange mit `GrafikFehler` ('unterbrochen': nach `bereit()` erneut versuchen; 'fehlt': kein WebGL,
 *   `grafikNeuVersuchen()`).
 * - Alle Drachenbilder kommen aus der Gliederfigur (Entscheidung des Auftraggebers 2026-12-09): feste Bilder sind
 *   Schnappschüsse der Figur (`figurSchnappschuss`: ganz oder Porträt; `schnappschussMassstab`/`umrissGeschaetzt`
 *   schätzen den Maßstab vorab), Ruhebilder der Räume Standbilder ihrer Bewegung (`posenFigur`, `standStellung`).
 * - Boxtür aus der Figur (figur/boxtuer.ts): `figurBoxtuerSchritte(figur, { variante, massstab, kauStufe, tuerHoehe })`
 *   stellt die Standfigur an die Tür (Hals gehoben, Kopf je Haltung gedreht) und schneidet sie an der Türkante; Türkante,
 *   Ausschnitt und Schnauzenspitze folgen Lösung und Kopfprobe. `BOXTUER_OHNE`: Gruppen ohne Bild in dieser Figur;
 *   `BOXTUER_MAUL`/`KAU_TAKT`: Kaubewegung; `tuerHoehe`: Bezugshöhe der Tür für Jungtiere.
 * - `eiPlan`: Eier aus `EiAussehen`.
 * - Gliederfigur aus Papier (figur/, ADR 0015): `gliederfigur(aussehen)` zerlegt den stehenden Drachen in Glieder mit
 *   Gelenken (ohne DOM, testbar); `papierfigur(renderer, aussehen)` zeichnet die Teile einmal; `stellung(figur, bewegung, t)`
 *   und `loese(figur, stellung)` liefern die Lage jedes Teils; `zeichneFigur(ctx, figur, loesung, …)` setzt sie in 2D zusammen.
 *   Bewegung im Spiel läuft nur so (kein Sprite-Blatt).
 * - Kiefergelenk: Der gemalte Kopf ist in Oberkopf, Unterkiefer, Kehle und Maulinneres geteilt (`KIEFER`, Teile aus
 *   werkzeuge/teile/). Im Zeichenplan öffnet `kieferWinkel` das Maul; in der Gliederfigur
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
