# Grafikstil: Optionen

Status: entschieden → [ADR 0005](../entscheidungen/0005-grafik-bemalte-teile.md)

> **Proben aller Stile (2026-11-06):** [prototypen/grafikproben/index.html](../../prototypen/grafikproben/index.html) – A, B, D1 und E prozedural aus Code, C und D2 mit dem Bildmodell gpt-image-2 erzeugt. Jeder Stil zeigt dieselben vier Arten; die prozeduralen Stile zeigen zusätzlich einen Hybrid und ein Gelege aus sechs Geschwistern.
>
> Wichtigste Erkenntnisse: Die KI-Bilder (C, D2) sehen mit Abstand am besten aus, können aber keine gezielte Gen-Variation und keine Hybride darstellen. Die prozeduralen 2D-Stile (A, B, D1) zeigen die Gene vollständig und stufenlos. Das 3D aus Blender (E) funktioniert, wirkt aber wie Plastikfiguren und ist bis zur Spielreife am aufwendigsten.

## Warum die Grafik zuerst?

Bei diesem Spiel ist die Grafik ungewöhnlich eng mit dem Kernsystem verbunden: **Jede genetische Variation muss sichtbar sein**, sonst funktionieren weder Schauen noch das Gefühl „diesen Drachen habe ich gezüchtet“. Die Wahl des Grafikansatzes bestimmt deshalb:

- wie die Drachen technisch entstehen (Code oder gezeichnete Assets),
- welche Engine bzw. welches Framework sinnvoll ist ([Technik](../technik/technik-optionen.md)),
- wer welche Arbeit machen kann – und wie viel davon.

Der **Simulationskern** (Genetik, Wirtschaft) hängt dagegen nicht von der Grafik ab und kann parallel entstehen.

## Anforderungen an die Drachen-Darstellung

1. **Stufenlose Variation**: Eine Hornkrümmung von 0,62 und eine von 0,68 sollen unterscheidbar sein.
2. **Kombinierbare Baupläne**: Hybride mit Stummelflügeln, zwei statt vier Beinen, Schlangenleib mit Flossen …
3. **Vererbbare Farben und Muster**, inklusive Mischformen.
4. **Animation**: mindestens eine Idle-Animation; für Minispiele Laufen, Fliegen, Odem.
5. **Machbarkeit**: mit kleinem Team und KI-Unterstützung produzierbar.

## Wer kann was beitragen?

Ein wichtiger Punkt für die Machbarkeit: **Claude als KI-Assistent kann Grafik sehr gut als Code erzeugen** – parametrische Formen, SVG, Shader, prozedurale Muster. **Handgezeichnete Grafiken** (Sprites, Pixelart, 3D-Modelle) kann Claude nicht direkt erstellen. Dafür bräuchte es dich, einen Grafiker oder Bildgenerierungs-KI mit viel Nacharbeit.

Bei KI-generierten Assets gilt: Teile, die zusammenpassen müssen (Körperteile verschiedener Drachen), sind schwer konsistent zu bekommen, und Plattformen wie Steam verlangen, dass die Nutzung von KI-generierten Inhalten offengelegt wird.

## Die Optionen

### A – Prozedurale Vektorgrafik (flach, modern)

Drachen werden vollständig im Code aus Kurven gebaut. Kern: Eine **Wirbelsäulen-Kurve mit Dickenprofil** ergibt den Körper; Kopf, Hörner, Beine, Flügel und Schwanz hängen als parametrische Module daran. Farben werden aus den Genen berechnet, Muster per **Reaktions-Diffusion (Turing-Muster)** erzeugt – die Gene sind direkt die Parameter des Musters, so wie echte Fellmuster in der Natur entstehen. Stil: klare Flächen, sanfte Verläufe, leichte Schattierung.

- **Pro**
  - Jede Genvariation stufenlos darstellbar; Hybride entstehen durch Interpolation der Parameter.
  - Schlangenartige Körper (Lindwurm, Himmelsdrache) sind mit Kurve und Profil fast geschenkt.
  - Kein Asset-Engpass: alles ist Code, kleiner Download, beliebig skalierbar.
  - Animation über das Skelett der Kurve (Wellenbewegung, Flügelschlag) ebenfalls prozedural.
- **Contra**
  - Gefahr eines „sterilen“, generischen Looks; organisch schöne Formen brauchen viel Feintuning.
  - Ausdrucksstarke Gesichter und Charakter sind schwieriger als bei gezeichneter Grafik.
- **Werkzeuge**: Code (TypeScript + SVG/Canvas/PixiJS oder Godot), optional Figma oder Inkscape für Formskizzen. Keine Lizenzkosten.
- **Umsetzbarkeit**: **hoch**.

### B – Naturkunde-Illustration (prozedural + Stil-Shader)

Technisch wie A, aber im Look **alter naturkundlicher Bildtafeln**: Tuschekonturen mit variabler Strichstärke, Schraffur, Aquarell-Kolorierung (dunklere Farbränder, Pigmentkörnung), Papierstruktur. Die Oberfläche wirkt wie das Forschungsjournal eines Drachenkundlers, Gen-Ansichten wie Bildtafeln.

- **Pro**
  - Starke, eigenständige Identität – hebt sich von typischen Indie- und Mobile-Spielen ab.
  - Passt thematisch perfekt zu Zucht, Forschung und Codex.
  - Der „handgemachte“ Look kaschiert Schwächen prozeduraler Formen: Leichte Unregelmäßigkeiten wirken gewollt.
  - Alle Vorteile von A bleiben erhalten.
- **Contra**
  - Shader-Feintuning nötig, bis es nach Aquarell aussieht und nicht nach Filter.
  - Schnelle Minispiele in diesem Stil sind ungewohnt; dort evtl. vereinfachte Darstellung (Silhouetten, Skizzenstil).
  - Eher ruhige, „erwachsene“ Anmutung – weniger knallig.
- **Werkzeuge**: wie A, plus Shader (GLSL bzw. Godot Shading Language) und Papiertexturen (z. B. aus CC0-Quellen).
- **Umsetzbarkeit**: **mittel bis hoch**.

### C – Modulare, gezeichnete 2D-Teile mit Skelettanimation

Körperteile werden gezeichnet (in Graustufen), zur Laufzeit per Shader eingefärbt, mit Muster-Masken versehen und mit einer Skelettanimation bewegt. Kontinuierliche Werte werden durch Skalieren und Verformen der Teile angenähert.

- **Pro**
  - Kann sehr schön und charaktervoll aussehen; bewährter Ansatz bei Haustier- und Monster-Zuchtspielen.
  - Flüssige, ausdrucksstarke Animationen.
- **Contra**
  - **Großer Zeichenaufwand**: 7 Arten × ~8 Körperteile × 3–5 Varianten ≈ 200–300 Grafiken, dazu ein Animations-Rig pro Bauplan.
  - Hybride sind kombinatorisch schwierig: Teile verschiedener Baupläne müssen an den Anschlussstellen sauber zusammenpassen.
  - Variation eher stufig als stufenlos; feine Genunterschiede werden kaum sichtbar.
  - Abhängig von einem Zeichner oder viel KI-Nacharbeit.
- **Werkzeuge**: Krita (kostenlos), Procreate oder Photoshop; Skelettanimation mit Spine (kommerziell), DragonBones (kostenlos, aber kaum noch gepflegt) oder den eingebauten Werkzeugen von Godot (Skeleton2D) bzw. Unity (2D Animation).
- **Umsetzbarkeit**: **mittel** – steht und fällt mit den Grafik-Ressourcen.

### D – Pixelart (modular zusammengesetzt)

Drachen als kleine Pixelgrafiken (z. B. 64–96 px), aus Teilen zusammengesetzt, Farben per Paletten-Tausch.

- **Pro**
  - Retro-Charme – passt zur Kindheitserinnerung.
  - Paletten-Tausch macht Farbgenetik technisch trivial.
  - Pro Asset weniger Aufwand als hochauflösende Zeichnungen.
- **Contra**
  - **Feine Genunterschiede sind auf wenigen Pixeln unsichtbar** – das schwächt Schauen und das Gefühl von Zuchtfortschritt erheblich.
  - Größen- und Proportionsunterschiede lassen sich schlecht stufenlos skalieren.
  - Gute Pixelart ist Handarbeit; prozedurale oder KI-Pixelart sieht schnell schlecht aus.
  - Sehr verbreiteter Indie-Stil.
- **Werkzeuge**: Aseprite (günstig), LibreSprite oder Pixelorama (kostenlos).
- **Umsetzbarkeit**: **mittel**.

### E – Stilisiertes 3D mit Morph-Targets

Ein Basismodell pro Bauplan, Proportionen über Blend Shapes, Farben und Muster per Shader, Animation per Rig.

- **Pro**
  - Stufenlose Variation über Blend Shapes; sehr eindrucksvolle Präsentation (Drehteller bei der Schau).
  - Rennen in 3D mit freier Kamera.
- **Contra**
  - **Höchster Aufwand**: Modellieren, Riggen und Animieren pro Bauplan.
  - Hybride mit anderer Anzahl an Gliedmaßen oder Flügeln brauchen modulare Modelle mit sauberen Übergängen – schwierig.
  - Benötigt 3D-Know-how; Blender-Skripte lassen sich zwar per Code schreiben, ein Modell „schön“ formen aber nicht.
- **Werkzeuge**: Blender (kostenlos); Engine (Godot, Unity) oder three.js/Babylon.js im Browser; optional Material Maker (kostenlos) oder Substance Painter (kommerziell).
- **Umsetzbarkeit**: **niedrig** für ein kleines Projekt.

## Vergleich

| Kriterium | A Vektor | B Naturkunde | C Modulare Teile | D Pixelart | E 3D |
|---|:-:|:-:|:-:|:-:|:-:|
| Stufenlose Gen-Variation | +++ | +++ | + | − | +++ |
| Hybride / Baupläne kombinieren | +++ | +++ | − | + | − |
| Erreichbare Schönheit | ++ | +++ | +++ | ++ | +++ |
| Animation | ++ | + | +++ | ++ | +++ |
| Asset-Aufwand | gering | gering | hoch | mittel | sehr hoch |
| Von Claude umsetzbar | sehr gut | gut | nur Technik | eingeschränkt | eingeschränkt |
| Eigenständigkeit des Looks | + | +++ | ++ | + | ++ |
| Hauptrisiko | steril | Shader-Tuning | Asset-Pipeline | Detailauflösung | Umfang |

## Empfehlung

**Option A als Technik, mit Option B als Stilziel.** Die Drachen entstehen prozedural (Wirbelsäulen-Kurve + Module + Turing-Muster), darauf setzt ein Naturkunde-Stil auf. Überzeugt der Stil-Shader nicht, bleibt A als solide Rückfallebene, ohne dass etwas weggeworfen werden muss.

Hintergründe, Ornamente und UI-Elemente können zusätzlich klassisch gestaltet werden (gezeichnet, CC0-Ressourcen oder KI-generiert), weil sie nicht mit den Genen zusammenpassen müssen.

## Nächster Schritt: Grafik-Spike

Statt auf dem Papier zu entscheiden: ein kleiner **Drachen-Baukasten** im Browser.

- Ein parametrischer Drache mit Schiebereglern für etwa 15 Gen-Parameter (Länge, Leibform, Flügel, Hörner, Farbe, Muster).
- Umschaltbar zwischen flachem Stil (A) und Naturkunde-Stil (B).
- Ein Knopf „Zufällige Verpaarung“, der zwei Drachen mischt.

Ergebnis: eine fundierte Stilentscheidung – und wiederverwendbarer Code für das eigentliche Spiel.
