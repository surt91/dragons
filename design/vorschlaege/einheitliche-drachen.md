# Vorschlag: Einheitliche Drachen

- Stand: **entschieden** (Auftraggeber 2026-12-09: Empfehlung angenommen, Umsetzung nach [Taskliste](../taskliste-einheitliche-drachen.md)). Vorschlag vom 2026-12-09. Anlass: Entscheidung des Auftraggebers vom 2026-12-09 (Roadmap „Einheitliche Drachen“): Standbilder und bewegte Figur sollen denselben Drachen in der Güte der heutigen Standbilder zeigen, vollständig (auch Boxtür), vor 1.0; ein anderer technischer Ansatz ist erlaubt.
- Bezug: [Vorschlag Animationssystem](animationssystem.md) (Abschnitte „L7 Vergleich“, „Probe D“), [ADR 0015](../entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md), Leistung in [Technik-Hinweisen](../beobachtungen/technik-hinweise.md).
- Vergleichsbogen: `packages/darstellung/demo/einheit.html` (mit E6 entfernt, der Zeichenplan-Weg ist zurückgebaut) (Bilder nicht im Repo). Aufnahme mit `demo/screenshots/foto-haut.mjs` (bei breiten Bögen Viewport auf 2400 px stellen). `?orte=fenster|buehne|portraet|hof|rennen` wählt Anzeigeorte, `?faelle=…` Fälle, `?lupe=3` zeigt Pixel. Je Fall (fünf Referenzarten, Mischling Glut × Wyvern) und Ort in App-Größe: Standbild heute, Figur heute, Figur in `ruheStellung`, Umrissvergleich, Standbild mit dem Kopfansatz der Figur, Prototypen (a) und (b), bewegte Figur mit 6,5-fach zu großen Teilen wie im Rennen. Unter jedem Bild: Schärfe S (mittlerer Helligkeitssprung je Pixel im Drachen), Helligkeit H, Sättigung Sä, Abweichung Δ zum Standbild; die Konsole bzw. `#zeit` nennt den Versatz des Auges und im Rennen Zeit und Speicher je Bild.
- **Bestes Bild zum Vorlegen:** `?orte=fenster` (alle Fälle im Fenster „klein“ 260 × 168); für den Kopf zusätzlich `?orte=portraet`.

## Ursachen

Gemessen in Chromium (ANGLE/SwiftShader), Bild für Bild am selben Weltausschnitt wie das Standbild.

| # | Ursache | Beleg | Gewicht |
|---|---|---|---|
| 1 | **Kopfansatz der Figur.** `gliederfigur` baut den Plan mit `kopf.ansatz: 'hinten'` (Kopf am Hinterhaupt geschnitten, damit er sich als Papierteil am Halsende drehen kann); das Standbild hat `'unten'` (Hals führt den gemalten Halsstumpf weiter). Damit sitzt der Kopf in **jeder** Figur tiefer und weiter hinten, der Hals wirkt kürzer und gedrungener, Halsstumpf und Mähne unter dem Kinn fehlen. | Auge der Figur in Ruhe gegen das Standbild, Fenster 260 × 168: 4–18 px tiefer (2,3–10,8 % der Bildhöhe), 2–11 px weiter hinten; Box-Porträt 7–22 % der Höhe (Funkendrache 45 px). Welt-Einheiten: Glutdrache (−19, −25), Lindwurm (−25, −18), Funkendrache (−7, −27). Spalte „Standbild mit Kopfansatz der Figur“ deckt sich mit der Figur, nicht mit dem Standbild. In der Flughaltung (Rennen) deckt sich die Figur in Ruhe exakt (0 px). | **hoch** – das ist der „andere Drache“: Kopfhaltung und Halslinie prägen den Charakter. Der L7-Bogen hat das im Ganzbild übersehen („deckungsgleich“), nur im Porträt bemerkt. |
| 2 | **Weichere Teile.** Jedes Teil wird in Zielauflösung gerendert und dann per `drawImage` mit Bruchteil-Versatz und Drehung noch einmal bilinear abgetastet. | S Standbild 17,0 / Figur 12,4 (Glutdrache), 19,1 / 15,3 (Lindwurm): rund 25 % weicher in allen Orten. Teile in 2-facher Auflösung, dann in Halbierungsschritten verkleinert: 16,6 / 19,7. | **mittel** – „eine Spur weicher“, in Fenstern neben Standbildern sichtbar. |
| 3 | **Starke Verkleinerung ohne Mipmaps (Rennen).** Die Teile sind etwa 6,5-mal größer als gezeichnet; Canvas2D verkleinert in einem Schritt. | S 27–31 statt 17: Körnung und Moiré in den Schuppen, in Bewegung Flimmern; Speicher je Renner 5–11 MB statt 0,2–1 MB. | **mittel** im Rennen (und überall, wo Teile viel größer sind als gezeichnet). |
| 4 | **Stellung der Bewegung statt Ruhe.** Ruhende Raumbilder kommen aus `stehen` bei t = 0 (Halswelle, Schwanzwelle, Schlängeln). | Δ zum Standbild 35 statt 20 in `ruheStellung`; Himmelsdrache und Lindwurm: Schwanz und Kopf um bis zu 6 % der Höhe verschoben. | gering bis mittel |
| 5 | **Papierschatten je Teil** (`SCHATTEN_LEICHT`) nur bei der Figur. | Helligkeit und Schärfe unverändert, als weicher Schatten unter Flügel und Kopf sichtbar. | gering – Stilfrage (ADR 0015): einheitlich entscheiden, nicht weglassen |
| – | Farben, Licht, Linien | Helligkeit ±3, Sättigung ±0,02; dieselben Texturen und derselbe Shader je Ebene | **keine Ursache** |
| – | Fehlende Stellungen (Boxtür) | siehe L7 | bekannt |

## Ansätze

Grundlage aller Ansätze ist Ursache 1: Ohne gleichen Kopfansatz bleibt es ein anderer Drache, egal wie scharf.

| Ansatz | Kern | Güte | Leistung Rennen (8 Starter) | Speicher | Aufwand (Agenten-Tage) | Risiko |
|---|---|---|---|---|---|---|
| **(a) Figur auf Standbild-Niveau** | Kopf der Figur an die Lage des Standbilds (Stumpf und Mähne erhalten, Naht beim Drehen anders verdecken); Teile je Anzeigegröße in 1–2-facher Zielauflösung (Auflösungsstufen); ruhende Bilder 2-fach zusammengesetzt und in Halbierungsschritten verkleinert; alle Posen als Stellungen inkl. Boxtür; Zeichenplan-Posen entfallen | Ruhe: S 16,6 gegen 17,0 – gleichwertig; Bewegung: kein Flimmern mehr, leicht weicher als Ruhe | Skript je Bild unverändert (0,6–0,9 ms bei 1-, 2- und 6,5-facher Auflösung); kleinere Quellen entlasten GPU – im sichtbaren Firefox mit `werkzeuge/leistung/rennen.mjs` zu prüfen | Rennen 0,2–1 MB statt 5–11 MB je Renner; ruhende Bilder ohne bleibende Figur | 8–12 | mittel: Kopfansatz berührt Fressen, Liegen, Kiefer (L3) |
| **(b) Standbild = Schnappschuss der Figur** | Figur ist die eine Wahrheit; feste Bilder werden aus ihr in 3-facher Auflösung gezogen und verkleinert | S 18,5 – schärfer als heute; **ohne** Kopf-Korrektur übernimmt aber das Standbild den tieferen Kopf (Güte sinkt) | wie (a) | je Bild nur das Ergebnis; Aufbau der Figur 90–110 ms statt 2–4 ms für ein Standbild (Cache je Drache nötig) | allein 2–3; mit Kopfansatz = Teil von (a) | gering technisch, hoch für die Optik, wenn ohne (a) |
| **(c) Mischweg** | ruhende Posen weiter aus dem Zeichenplan, Figur nur in Bewegung, Parameter abgestimmt (Kopfansatz, Schatten, Auflösung) | Ruhe wie heute; Bewegung wie (a) | wie (a) | wie heute | 4–6 | zwei Wege bleiben und laufen wieder auseinander; Boxtür ohne Bewegung – widerspricht „vollständig“ |
| **(d) WebGL-Teile in einem Kontext** | Teile als Texturen mit echten Mipmaps und MSAA, Haut als Netz, ganze Szene je Bild im GPU | höchste Güte auch in Bewegung | GPU gut, Software-Rendering (118 ms je Bild in Probe D) und Kontextverlust offen; Rennen müsste auf WebGL | Texturen je Drache auf der GPU | 15+ | hoch (Probe D verworfen) |

**Ehrliche Einschätzung.** Die Güte der heutigen Standbilder erreichen (a) und (b) gemeinsam: Kopfansatz angleichen ist der entscheidende Schritt, Überabtastung mit Halbierungsschritten schließt die Schärfe-Lücke vollständig (gemessen). (c) erreicht sie in Ruhe, lässt aber den Unterschied zwischen Ruhe und Bewegung bestehen. (d) wäre in Bewegung besser, ist aber nicht nötig, um das Ziel zu erreichen.

## Empfehlung

**(a) mit (b) als Mechanismus:** Die Figur wird die einzige Wahrheit; feste Bilder sind Schnappschüsse der Figur in `ruheStellung` (bzw. der Stellung der Pose), überabgetastet und in Halbierungsschritten verkleinert. Reihenfolge nach Wirkung: zuerst der Kopfansatz (größter Effekt, auch in Räumen und Rennen sofort sichtbar), dann Auflösungsstufen (Rennen, Schärfe), dann Ganzbild/Porträt, zuletzt Boxtür und Rückbau.

**Entscheidungen des Auftraggebers (2026-12-09):** (1) Ansatz (a) mit (b) als Mechanismus. (2) Feste Bilder bekommen nur einen Gesamtschatten, keinen Papierschatten je Teil. (3) Ruhende Raumbilder kommen aus der Ruhestellung statt aus t = 0 der Bewegung.

Fragen, wie sie vorgelegt wurden:
1. Ansatz (a)/(b) wie empfohlen?
2. Papierschatten je Teil auch in festen Bildern (Papiertheater wie in Räumen) oder nur Gesamtschatten?
3. Ruhende Raumbilder aus der Ruhe (ohne Wellen) wie das Standbild, oder weiter aus t = 0 der Bewegung?

## Entwurf der Taskliste

| Task | Auftrag | Prüfung | Tage |
|---|---|---|---|
| E1 | Kopf der Figur an die Lage des Standbilds: Kopfansatz der Gliederfigur so, dass Auge und Halslinie mit dem Standbild übereinstimmen (Stumpf/Mähne sichtbar), Naht beim Drehen (Fressen, Liegen, Kiefer) weiter verdeckt | Bogen `einheit.html`: Augenversatz < 1 px in allen Orten; Fress- und Liegebögen ohne Naht; Tests | 2–3 |
| E2 | Auflösungsstufen: Teile in 1–2-facher Zielauflösung je Anzeigegröße (Rennen, Kampf, Räume), ruhende Bilder 2-fach mit Halbierungsschritten (`figurBild`-Option) | S ≥ 0,95 × Standbild; `rennen.mjs` Firefox/Chromium sichtbar 60 /s; Speicher | 1–1,5 |
| E3 | Ruhebild und Schatten nach Entscheidung 2 und 3 vereinheitlichen | Bogen | 0,5 |
| E4 | Ganzbild (`DrachenBild`), Porträt (Box, Trophäenzimmer, `DrachenKopf`) und Ersatzbild im Rennen aus der Figur; Porträtausschnitt aus Kopf und Hals, ferne Glieder ausblenden; Cache je Drache | App-Fotos Fenster, Box, Trophäenzimmer | 1–1,5 |
| E5 | Boxtür als drei Stellungen samt Kauen; Türkante, Halsbreite, Schnauzenpunkt aus der Lösung; Stallmasken | App-Fotos Stall, Bogen Boxtür | 2–3 |
| E6 | Rückbau: feste Posen und Boxtür aus `bauen`/`zeichenplan` (Regel 6), Posen-Demos, Tests | `npm test`, Typprüfung | 1–2 |
| E7 | Abschluss: Vergleichsbogen, Leistung, Firefox-Lauf | Abschlussprüfung | 0,5–1 |

Zusammen etwa 8–12 Agenten-Tage.
