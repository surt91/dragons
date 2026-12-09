# Hinweise & Ideen zur Drachen-Darstellung (für Claude)

> Arbeitsnotiz aus einem externen Code- und Konzept-Review (Stand `HEAD`, nach E1–E5 der Taskliste „Einheitliche Drachen“). Enthält priorisierte Hebel für **Bildgüte**, **Kinematik/Posen**, **Ladezeit/Leistung**, **konkrete Bugs** und den anstehenden **Rückbau (E6)**. Nach dem Auswerten bzw. Übernehmen in Taskliste/Beobachtungen kann diese Datei wieder gelöscht werden.

---

## Einschätzung des Grundkonzepts

Das Grundkonzept (**2D-Skinning für Leib/Beine + `√2`-Auflösungsstufen + überabgetastete Schnappschüsse als einzige Wahrheit**) ist architektonisch sehr tragfähig. Es lohnt sich **nicht**, den technischen Ansatz noch einmal grundsätzlich umzubauen. Die größten sichtbaren und messbaren Verbesserungen liegen jetzt in gezielten Korrekturen an Shader, Skinning-Geometrie, Haltungen und Pipeline-Overhead.

---

## Priorität 1 · Größte sichtbare & messbare Hebel

### 1. Straight-Alpha-Mipmap-Dunkelsäume & Alpha-Clip im Shader
- **Stellen:** `packages/darstellung/src/webgl/renderer.ts:93, 120, 149, 308-309`, `packages/darstellung/src/webgl/shader.ts:187-194`, `werkzeuge/teile/teile_umzeichnen.py:198`, `werkzeuge/teile/kiefer_teilen.py:224`
- **Problem:** `bildLaden` / `hochladen` lädt Texturen als Straight-Alpha (`premultiplyAlpha: 'none'`, `UNPACK_PREMULTIPLY_ALPHA_WEBGL = false`) mit `LINEAR_MIPMAP_LINEAR` + `gl.generateMipmap`. Außerhalb der Silhouette liegen in `teile_umzeichnen.py:198` dunkles Grau (`d = 0.8` → `t.r ≈ 0.22`) und in `kiefer_teilen.py:224` (`<kopf>-kiefer.png`) sogar reines Schwarz (`t.r = 0`). Ab Mip-Stufe 2 (`DrachenKopf`, `DrachenBild mini/klein`, `Rennen`) mittelt `generateMipmap` diese dunklen Außenpixel in den Rand; `lasur()` färbt daraus einen dunklen Tintenssaum am Umriss. Gleichzeitig kappt die feste Schwelle `(t.a - 0.3) / 0.3` in Zeile 193 bei kleinen Bildern feine Barthaare, Spitzen und Hornenden komplett weg.
- **Lösung:**
  - In `hochladen` mit `UNPACK_PREMULTIPLY_ALPHA_WEBGL = true` (bzw. `premultiplyAlpha: 'premultiply'`) hochladen (`*-teilung.png` ist reines RGB ohne Alpha und bleibt unverändert).
  - In `shader.ts:187` vor `uTeilung` ent-multiplizieren:
    ```glsl
    float rawA = t.a;
    float texLum = rawA > 0.004 ? clamp(t.r / rawA, 0.0, 1.0) : 1.0;
    ```
    Damit gewichtet `generateMipmap` strikt nach Deckung – null dunkler Saum, kein Asset-Neubau nötig.
  - Die Alpha-Schwelle in `shader.ts:193` mit `fwidth(t.a)` leicht aufweiten, damit feine Striche in kleinen Bildern erhalten bleiben.

### 2. `haut.ts`: Defekte `aufgeweitet()`-Geometrie & Diagonal-Knicke im 2D-Skinning
- **Stellen:** `packages/darstellung/src/figur/haut.ts:21, 265-270, 322-342, 399`
- **Problem:**
  - `aufgeweitet(ziel, 0.6)` schiebt Ecken radial vom Schwerpunkt weg. Bei schmalen, hohen Leibscheiben (z. B. `4 × 80 px` bei 2× Überabtastung) ist `dx / hypot(dx, dy)` nur `0.05–0.12` – die tatsächliche Überlappung über die Scheibennaht schrumpft auf **~0,03–0,07 px**, während die freien Außenränder unnötig aufgeweitet werden (Doppel-Alpha auf Ausblendbereichen wie Schwanzspitze/`fadeEnde`).
  - Jede gekrümmte Scheibe wird entlang derselben Diagonalen `(qu0, qo1)` in zwei affine Dreiecke geteilt → sichtbare Knicke über Bauchplatten und Tuschelinien, besonders bei langen Arten (`HAUT_SCHEIBEN = 50` ergibt bei Lindwurm/Himmelsdrache mit 18 Gelenken nur ~1,1 Scheiben je Überblendung) und bei `ausgeduennt` (`SCHEIBE_MINDESTENS = 4`).
- **Lösung:**
  - Überlappung ausschließlich entlang der gemeinsamen Scheibenkanten (`qo0–qu0`, `qo1–qu1`) um je `0.5 px` längs der Scheibennormalen anwenden; Außenränder unverändert lassen.
  - `HAUT_SCHEIBEN` an die Gelenkzahl koppeln (`Math.max(50, (g.leib.length - 1) * 4)`); in kleinen Ansichten dünnt `ausgeduennt` sie weiterhin automatisch aus. Bei starker Krümmung eine Quer-Unterteilung bei `q = 0.5` einziehen.
  - `Q` und `bleibt` je `(haut, sk)` cachen und die doppelte `hautInStellung`-Berechnung zwischen `pixelGrenzen` (`haut.ts:399`) und `hautZeichnen` (`haut.ts:326`) zusammenlegen.

### 3. WebGL-Buffer-Churn, `preserveDrawingBuffer` & Rückenkamm-Durchgänge
- **Stellen:** `packages/darstellung/src/webgl/renderer.ts:262, 371-375, 505-575`, `packages/darstellung/src/figur/gliederung.ts:395-398`, `packages/darstellung/src/figur/papierfigur.ts:105-133, 218-286`, `packages/darstellung/src/figur/stufen.ts:77`
- **Problem:**
  - `befehl()` erzeugt und löscht **je Zeichenbefehl 7 `WebGLBuffer` + 7 TypedArrays** (~200–350 GL-Buffer je Drache).
  - `drachenRenderer` läuft mit `{ preserveDrawingBuffer: true, antialias: true }` und einem nur wachsenden `this.canvas` (`371`). Nach einem großen Bühnenbild (`2000×1200`) triggert jedes kleine `72×72`-Medaillon 20–25 `drawImage(this.canvas)`-Aufrufe mit MSAA-Resolve des großen Backbuffers.
  - Jedes Kammelement (`ruecken0..15`, `gliederung.ts:396`) ist eine eigene `ebene` → 10–15 separate `zeichnePlan()`-Durchgänge + GL→2D-Kopien. Zusätzlich kopieren `papierfigur.ts:266, 276` (`kopfZu`, `kiefer`) und `teilbildAus` (`105-133` bei `formen === null`) frisch gerenderte Canvases 1:1 in ein zweites Canvas.
- **Lösung:**
  - Persistenter dynamischer VBO + EBO in `Ressourcen` (`bufferSubData`, nur bei Wachstum neu allozieren).
  - `preserveDrawingBuffer: false` (alle Kopien laufen synchron im selben Aufruf) oder genau passende Offscreen-Größen.
  - **`ohneKiefer` und `ohneKopfZu` in `PapierfigurOptionen`:** `Rennen` (8 Starter!), `DrachenBild`, `DrachenKopf` (Medaillons im Zuchtbuch) und `boxtuer` (`wach`, `doesen`) brauchen weder Kiefer-Schichten noch geschlossene Augen. Für statische Porträts/Medaillons zusätzlich `ohneGruppen: ['bein', 'fluegel']` nutzen – spart **7 WebGL-Durchgänge + 14 Canvases je Figur** (im Feldrennen 56 GL-Durchgänge).
  - Alle `ruecken`-Elemente in einen gemeinsamen WebGL-Regal-Durchgang packen; bei `formen === null` `eb.bild` direkt übernehmen; temporäre Canvases in `papierfigurSchritte`, `ueberabgetastet` und `halbiert` nach Gebrauch mit `c.width = c.height = 0` sofort freigeben; statt 25–30 `1×1`-Canvases je Figur (`leeresBild()`, auch 3× in `stufen.ts:77`) eine gemeinsame `LEERES_BILD`-Instanz teilen.

### 4. Versteckte Hauptthread-, Readback- und Cache-Bremsen
- **Kopfschnitt cachen (`packages/darstellung/src/teile/kopf-schnitt.ts`):** Kostet laut Messung ~15 ms von ~27 ms je `Gliederfigur`, hängt aber nur vom `KopfName` ab (5–6 Typen). Abstands-/Schnittdaten im UV-Raum einmal je `KopfName` cachen drückt die Kosten auf ~0 ms.
- **`Gliederfigur` zwischen Ansichten teilen:** Die rein geometrische `Gliederfigur` ist auflösungsunabhängig und kann per kleinem LRU-Cache je Aussehen zwischen Stall, Box und Zuchtbuch geteilt werden.
- **Doppelte Plan-/Netz-Aufbauten entfernen:**
  - `geschnittenerKopf` (`webgl/plan.ts:714`) baut via `kopfAbbildung(...)` ein komplettes Kopfnetz samt `kieferLage` und Newton-Umkehrung nur für einen Punkt `.welt(km.schnitt.anker)` und wirft den Rest weg, bevor `zeichenplan()` es direkt noch einmal baut.
  - `teilDateienFuer` (`webgl/bedarf.ts:83`) baut einen kompletten `zeichenplan()` nur für die `TeilName`-Menge, die sich direkt aus `Aussehen` ablesen lässt.
  - `schnappschussMassstab` (`figur/schnappschuss.ts:137-140`) sollte beim Rückbau in E6 den Maßstab aus der leichtgewichtigen Geometrie (`bauen`) statt aus `zeichenplan()` bestimmen.
- **`abtastZeiten('stehen')` (`figur/raum.ts:79`):** Sampelt `GAEHN_ABSTAND = 40 s` bei `1/15 s` = **600 `loese()` + `hautInStellung()`-Läufe (~70.000 Matrix-Ops)** je stehendem Raum-Drachen. Ein `ruhe`-Zyklus + aktives Gähnen (~75 Proben) liefert dieselbe Hüllbox ~8× schneller.
- **`maskeAus` (`app/src/lib/raum-bitmaps.ts:95-113`):** Ruft für *jedes* Bild – inklusive aller 14 Zuchtbuch-Medaillons (`DrachenKopf.svelte:31`), die `maske` und `mitteX` gar nicht nutzen – `getImageData` auf dem voll aufgelösten GPU-Canvas auf (`willReadFrequently` wird nach dem ersten `getContext('2d')` ignoriert), nur um jeden 3. Pixel zu behalten. Lösung: für `DrachenKopf`/UI ganz überspringen; sonst zuerst auf `1/3` herunterskalieren → 9× weniger Readback-Bytes.
- **`deckendeGrenzen` (`figur/schnappschuss.ts:79-104`) & `kopfProbe` (`figur/boxtuer.ts:336`):** Beide machen GPU→CPU-Readbacks (`getImageData`). Für lebende Köpfe und Figuren liegen die Hüllen (`kontur` + `kiefer`, Haut-/Gliedgrenzen) bereits analytisch in JS vor.
- **`mitGesamtschatten` bei 1× statt 2× (`figur/papierfigur.ts:689-726`):** Läuft aktuell *innerhalb* `ueberabgetastet` bei 2× Auflösung (`shadowBlur = 10*d` auf bis zu 4000×2400 px + drittes 2×-Canvas `ohne`). Figur unbeschattet 2×→1× verkleinern und erst bei 1× mit Gesamtschatten (und 1×-Bodenschatten) setzen spart ein komplettes 2×-Canvas und 75 % `shadowBlur`-Pixelarbeit.
- **Größere gecachte Figur per `mipStufe` wiederverwenden (`app/src/lib/drachenbilder.ts:183`):** `figurHolen` prüft nur exaktes `aufloesung.toFixed(4)`. Liegt für denselben Drachen bereits eine größere `Papierfigur` im Cache (z. B. Steckbrief → Medaillon/Raum), kann sie in ~2 ms über `mipStufe` ohne WebGL bedient werden.
- **`kauBewegung` (`app/src/lib/raum-bitmaps.ts:221`):** Rendert `kauStufe = 0` unnötig ein zweites Mal neben `drachenRaumBild`.
- **`alsBlobUrl` (`app/src/lib/bild-cache.ts:71`):** Kodiert jeden Schnappschuss als CPU-intensives `'image/png'`. `'image/webp'` (oder `<canvas>` direkt in `DrachenBild`/`DrachenKopf`, da nur `Figur.svelte` für `SchattenEbenen` eine `mask-image`-URL braucht) vermeidet PNG-Zlib-Kompression.

---

## Priorität 2 · Konkrete Optik-, Kinematik- und Nahtverbesserungen

### 5. Kopf-Hals-Naht: Kamm-Lücke, fehlende Kehlfarbe & Schillern-Sprung
- **Stellen:** `packages/darstellung/src/geometrie/teile.ts:37`, `packages/darstellung/src/webgl/plan.ts:843, 846-848`, `packages/darstellung/src/figur/haut.ts:140`
- **Problem:**
  - `rueckenBauen` (`teile.ts:37`) stoppt absichtlich 0,8 Segmente vor dem Kopf (`iR1 = iKopf - round(proSeg * 0.8)`), weil früher dort der gemalte Halsstumpf saß. Nach E1 bleibt genau dort ein kahler Streifen hinter dem Kopf.
  - `plan.ts:847` setzt bei `vonHinten` überall konstant `q = KOPF_Q_HINTEN = 0.15` und verwirft `kehle` (Zeile 846). Dadurch bekommt kein geschnittener Kopf mehr die `bauchR`-Lasur an Kinn/Kehle, und beim Schillern (`vQ * 0.35`) entsteht zur Halsunterseite ein Farbton-Sprung von 44–82° (bes. Himmelsdrache). Zudem zieht Zeile 843 (`muStarr`) fälschlich `lamJ` statt `lamHinten` ab.
  - Bei stark gebeugtem Hals weicht der Rückenkamm bis zu 12 % von der Hautsehne ab.
- **Lösung:**
  - Bei `ansatz === 'hinten'` `rueckenBauen` bis `iGelenk` weiterführen (liegt in `reihenfolge` vor `kopf` und dreht über `haut.gewichte` bis `±25°` mit) – optional das abgeschnittene Nackenmähnen-/Stachelstück hinter `KOPF_SCHNITT` als kleines `anhang`-Teil auf dem letzten Halsglied erhalten.
  - `plan.ts:843` auf `lamHinten` umstellen und `q` am Kopf vertikal über die Kopfhöhe von `0` (Scheitel) bis `bauchAb..1.0` an Kinn/Kehle führen (bzw. Schillern-Phase im Shader über ein eigenes Uniform am Halsende anknüpfen).
  - Den Rückenkamm über `hautAbbildung` (`haut.ts:140`) statt über die rohe Gliedmatrix setzen.

### 6. Flügelansatz `B` reißt im Flug, Liegen und Kampf ab
- **Stellen:** `packages/darstellung/src/geometrie/fluegel.ts:64-65, 157`, `figur/gliederung.ts:463`, `figur/stellung.ts:187, 189`, `figur/bewegung.ts:173`
- **Problem:** Der hintere Membranpunkt `B` auf dem Rücken hängt an der starren `fluegel-innen`-Form. Bei `+32°` (`liegend`), `+22°` (`vorstoss`), `−55°` (`zurueckweichen`) oder beim negativen `dehne(fl.R, 0, 1, …)` im Flügelschlag (`stellung.ts:187`) schwingt `B` vom Rumpf weg – im Liegen ~42 Einheiten tief durch den Bauch, beim Abschlag über die Schulter. Außerdem transformiert `fluegelTief` (`bewegung.ts:173`) `fl.hautUmriss` (inkl. `R, E, B`) fälschlich mit `hand` statt `innen`, was das Anlegen der Flügel beim Hinlegen unnötig drosselt.
- **Lösung:** `R–B` am Rumpf (`eltern`) pinnen und nur `E, W` mit `innen` bewegen (kleines 3–4-Dreiecks-Skinning der Innenmembran über `haut.ts`); `fluegelTief` trennen (`R, E, W, B` mit `innen`, nur `F` + hinterer Bogen mit `hand`); bei `liegend` `fluegelInnen` flacher halten (`+10°..15°`, Wyvern leicht negativ).

### 7. Liegepose: schwebende Knöchel, steile Pfoten, gestreckte Schlangen & Halsknick
- **Stellen:** `packages/darstellung/src/figur/stellung.ts:207`, `figur/bewegung.ts:214-259, 356-381`, `figur/bewegung-hilfen.ts:45-51`, `figur/beinhaut.ts:86`
- **Problem:**
  - `stellung.ts:207` klemmt `T[1]` auf `>= b.knoechel[1] - 0.001` (Stehhöhe des Knöchels!). Beim Liegen (`dy = -absenkung`) bleiben alle Knöchel in der Luft hängen (beim Wyvern ~30 % der Beinhöhe über dem Boden), die Füße zeigen steil nach unten und die Beine falten sich in `d < dMin` unnatürlich.
  - `halsBeugen` (`bewegung-hilfen.ts:48`) verteilt mit `liegeHals = 1.6` linear `[1.0, 0.6, 0.2, -0.2, -0.6]`: 100 % der Senkung landen im Schultergelenk, während `p.kopf` bis zu `80°` gegen das letzte Halsglied dreht (`KOPF_MITDREHEN = 25°` klemmt hart → Knick unter dem Kinn, bes. Funkendrache).
  - `bewegung.ts:252` schaltet `rollen` für `istSchlange` komplett ab (`wurm`/`himmel` liegen brettgerade statt eingerollt); der Wyvern neigt den Rumpf im Liegen nicht ab (`p.dreh = 0`).
  - `beinhaut.ts:86` lässt `linie(J, f.anfang, a.r)` auf der Gelenk-Innenseite um `+a.r` über `J` ins Nachbarglied ragen.
- **Lösung:** `stellung.ts:207` gegen echte Bodenhöhe (`b.dicke * 0.6 + st`) klemmen; in `liegeStellung` `fuss.dy` auf Bodenhöhe senken, `fuss.dreh` auf waagrechte Sohle drehen, Rumpf leicht vorbeugen (Wyvern `-14°`); für Schlangen die äußere Schwanzhälfte sanft einrollen + leichte Rumpf-S-Welle; `beinhaut`-Innenkante auf die Winkelhalbierende beschneiden.

### 8. Boxtür-Fressen, Übergänge & Downsampling-Feinschliff
- **Boxtür-Fressen (`figur/boxtuer.ts:179`):** `tuerLinie` wird aktuell ab Schnauzenspitze berechnet (`unten + 0.22 * kopfLaenge`), wodurch die Türkante bei großen Köpfen auf Augenhöhe rutscht. Besser `y` wie bei `wach`/`doesen` an der Schulter-/Brusthöhe verankern und den Hals als **S-Kurve** (am Grund steil über die Tür, erst vorn nach unten in die Raufe) wölben lassen.
- **Schatten-Popping (Standbild ↔ Bewegung):** Da feste Bilder nur einen Gesamtschatten haben und die bewegte Figur Papierschatten je Teil, ploppen beim Start einer Bewegung die inneren Schatten auf. Innere Schatten über `seit` (~0,25 s) weich einblenden und beim Zurückkehren ins Standbild ebenso kurz ausblenden.
- **Ungerade Canvas-Größen in `stufen.ts:65-75`:** `halbiert()` rundet die Zielgröße mit `Math.ceil(c.width / 2)`, zeichnet aber mit `c.width / 2` (leichter Subpixel-Shift bei ungeraden Breiten). Ausgangsgrößen auf gerade Pixel ausrichten oder Skalierung exakt an `n.width / c.width` koppeln.

---

## Priorität 3 · Konkrete Einzelbugs (schnelle Fixes)

1. **`packages/app/src/minispiele/rennen/zeichnen.ts:461` (`zeichneFeldgegner`):** Übergibt `skala` (`0.76..1.0`) als 6. Argument (`alpha`) an `drache()`, überschreibt damit `ctx.globalAlpha = deckung` (Zeile 459) und skaliert die Gegner je Tiefenbahn gar nicht.
2. **`packages/app/src/buehne/Figur.svelte:244-245` & `app/src/lib/raum-bitmaps.ts:255`:** `bewegung.x/y` sind ungerundete CSS-Pixel relativ zum Standbild → permanentes Subpixel-Resampling des gesamten Animations-Canvas (auf `1 / d` rastern).
3. **`packages/darstellung/src/figur/papierfigur.ts:565-607` (`kopfMitKiefer`):** `rand = 0.45 * max(b, h)` macht drei Zwischen-Canvases 3,6× größer als nötig; `clip()` des leicht aufgeweiteten Maulkeils direkt auf `l.kopf` macht `l.innen` und `l.maske` (samt `destination-in`) überflüssig.
4. **`packages/darstellung/src/figur/bewegung.ts:430` (`fliegen`/`gleiten`):** Im Gleitflug zuckt `p.spitze` mit `SCHLAGDAUER = 0.88 s` statt `4.4 s`.
5. **`packages/app/src/minispiele/kampf/figur.ts:104`:** Übergang blendet linear (`t / UEBERGANG`) statt mit `weich(...)`.
6. **`packages/app/src/minispiele/Rennen.svelte:117-125`:** Bei `gleiten ↔ fliegen` wird `alt` auf ein Standbild eingefroren statt weiterzulaufen.

---

## Empfohlene Reihenfolge

1. **E5** abschließen (Boxtür-`tuerLinie` an Schulterhöhe + S-Kurve beim Fressen) und **E6 (Rückbau)** sauber durchziehen (`schnappschussMassstab` direkt von `zeichenplan` lösen).
2. **Optik-Quick-Wins (sehr hohes Wirkung/Aufwand-Verhältnis):** Straight-Alpha-Premultiply in `renderer.ts`/`shader.ts` (#1), `aufgeweitet()`-Fix in `haut.ts` (#2), Kamm-Weiterführung + `q`/`lamHinten` in `teile.ts`/`plan.ts` (#5), sowie die 6 Einzelbugs (Prio 3).
3. **Ladezeit-Block (Phase-6-Leistungsoptimierung / vor E7):** `kopf-schnitt`-Cache, `ohneKiefer`/`ohneKopfZu`/Porträt-Abspecken, `maskeAus`-Skip für UI, `mitGesamtschatten` bei 1×, `abtastZeiten('stehen')`, persistenter WebGL-VBO (#3 & #4).
4. **Haltungs-Feinschliff:** Flügelansatz `B` (#6) und Liegepose (`stellung.ts:207`, Schlangen-Rollen, Wyvern-Rumpf, `beinhaut`-Innenkante, #7) gezielt an den Extremfällen (*Glutdrache, Lindwurm, Himmelsdrache, Wyvern, Mischling*) mit `?lupe=3` abnehmen.
