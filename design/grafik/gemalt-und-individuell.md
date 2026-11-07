# Gemalter Look mit individuellen Drachen und Hybriden

Status: Entwurf, Spikes durchgeführt · Verwandte Dokumente: [Stil-Optionen](stil-optionen.md), [Grafikproben](../../prototypen/grafikproben/index.html), [Spikes](../../prototypen/spikes/index.html)

> **Ergebnis der Spikes (2026-11-06)** – Details auf der [Spike-Seite](../../prototypen/spikes/index.html)
>
> - **Spike „Bemalte Teile“ (Option 1):** funktioniert überzeugend. Acht KI-gemalte Graustufen-Teile, in WebGL auf das Skelett gelegt, kommen deutlich näher an den gemalten Look als die bisherigen prozeduralen Stile. Dabei bleibt die volle Gen-Kontrolle erhalten: stufenlos, live per Regler, Hybride automatisch, Albino und Melanist über den Farbverlauf. Offene Baustellen: Übergänge (Kopf zu Hals, Oberschenkel), grobe Schuppen, Flügeladern folgen nicht den Fingern, eigene Teile für Lindwurm und Himmelsdrache.
> - **Spike „Übermalen“ (Option 2):** sehr hohe Formtreue (IoU nach Ausrichtung 0,88–0,99), Gene und Geschwister bleiben erkennbar. Die Malqualität steigt bei strenger Anweisung aber nur moderat und wirkt wie ein „veredelter Stil A“. Eine freiere Anweisung war vorbereitet, konnte mangels API-Guthaben aber nicht getestet werden.
> - **Folgerung:** Der Vorschlag mit zwei Ebenen trägt. Spielgrafik nach Option 1, Porträts nach Option 2 + 3. Die Entscheidung trifft der Auftraggeber.

## Ausgangslage

Stil C (gemalt, KI-generiert) gefällt am besten. Aber die Bilder sind Unikate: Feine Gen-Unterschiede lassen sich nicht gezielt erzeugen, Hybride nicht ableiten. Die prozeduralen Stile (A, B, D1) können genau das, sehen aber schlichter aus.

**Ziel:** der gemalte Look von C, und trotzdem ist jeder Drache ein Individuum, dessen Aussehen aus seinen Genen folgt, inklusive Hybride.

Leitgedanke: **Struktur und Gene kommen aus dem Code, Oberfläche und Malerei aus der KI.**

## Optionen

### 1 – Bemalte Teile + prozedurale Verformung

Die KI erzeugt einmalig eine Bibliothek gemalter Teile in einheitlichem Stil. Der Generator setzt sie zur Laufzeit am prozeduralen Skelett zusammen und verformt sie stufenlos.

| Technik | Wofür | Wie |
|---|---|---|
| **Textur entlang einer Kurve** (Rope/Strip-Mapping) | Hals, Rumpf, Schwanz, Schlangenleib, Hörner, Barthaare | Ein gerader, gemalter Streifen („Schwanzsegment, Seitenansicht, von oben beleuchtet“) wird auf die Wirbelsäulen-Kurve mit Dickenprofil gelegt. Länge, Krümmung und Dicke sind damit beliebig. |
| **Gitterverformung** (Free-Form Deformation) | Köpfe, Flügel, Krallen | Ein grobes Gitter über dem Teil wird verschoben: längere Schnauze, höherer Schädel, breitere Flügel. |
| **Landmarken-Warp** (Moving Least Squares) | ganze Teile oder Körper | Kontrollpunkte (Hornspitze, Kieferwinkel, Flügelspitze) werden auf Gen-Werte gesetzt, das Bild folgt weich. |
| **Skelett-Skinning** | alles | Teile hängen an Knochen. Dieselbe Technik liefert auch die **Animation**: Die Verformung ist kein Extra-Aufwand. |
| **Überblenden zwischen Varianten** (2D-Morph-Targets) | Hornform, Kopfform | Zwei ausgerichtete Varianten (z. B. gebogen und gerade) werden für Zwischenwerte gemischt. |
| **Gradient-Map-Einfärbung** | Farbe | Die Teile liegen in Graustufen vor; ein Farbverlauf aus den Genen färbt sie ein, die gemalte Schattierung bleibt erhalten. Albino und Melanismus sind trivial. |
| **Muster-Masken** | Flecken, Streifen, Netz | Die Turing-Muster aus dem Generator werden als Maske multiplikativ über die Malerei gelegt. |
| **Detail-Overlays** | Narben, Sommersprossen, Leuchten, Alter | Kleine gemalte Aufkleber, prozedural platziert. |

- **Hybride:** Teile von beiden Eltern (z. B. Kopf vom Vater, Flügel von der Mutter) plus gemischte Verformungsparameter und Farben.
- **Pro:** gemalter Look, volle Gen-Kontrolle, deterministisch, animierbar, offline, keine laufenden Kosten.
- **Contra:**
  - Die Malerei hat eingebackenes Licht. Starkes Drehen von Teilen lässt das Licht falsch wirken, deshalb sind nur moderate Verformungen möglich.
  - An den Anschlüssen entstehen Nähte. Abhilfe: überlappende Teile, Schuppenkragen, ein durchgehender Körperstreifen.
  - Starkes Strecken macht die Textur unscharf; Faustregel: höchstens etwa das 1,5-Fache.
  - Die Teile müssen konsequent in Seitenansicht und mit gleicher Lichtrichtung erzeugt werden.
- **Aufwand:** mittel bis hoch. Pro Art etwa 10–20 Teile erzeugen, freistellen und mit Ankerpunkten versehen, dazu den Mesh-Renderer bauen (z. B. PixiJS `MeshRope` oder Godot `Polygon2D` mit Knochen).

### 2 – KI übermalt den prozeduralen Drachen

Der Generator rendert den Drachen exakt nach seinen Genen (Silhouette, Farben, Muster). Dieses Bild geht als Vorlage an das Bildmodell: „im Stil X übermalen, Form, Farben und Muster beibehalten“.

- **Pro:** Die Malerei-Qualität von C, die Proportionen kommen aus den Genen, Hybride ergeben sich automatisch.
- **Contra:**
  - Die Treue ist nicht garantiert: Das Modell kann Hörner verändern, Beine hinzufügen oder Muster „verschönern“.
  - Die Ergebnisse sind nicht deterministisch, jede Generierung kostet Geld und dauert etwa eine Minute.
  - Der Ansatz ist nicht animierbar, das Bild ist statisch.
- **Abhilfen:**
  - Ein Bildverständnis-Modell prüft das Ergebnis gegen die Gene und lässt bei Abweichung neu erzeugen.
  - Mit einem lokalen Modell (Stable Diffusion oder FLUX mit ControlNet für Linien, Tiefe oder Farbe) ist die Struktur deutlich strenger kontrollierbar. Das ergibt reproduzierbare Seeds, keine API-Kosten, und mit einer LoRA bleibt der Stil konsistent. Dafür braucht es eine GPU, und die Lizenzen der Basismodelle müssen geprüft werden.

### 3 – Porträt pro Individuum als Spielmechanik

> Umgesetzt wird diese Option als optionaler **Künstler** mit eigenem ComfyUI-Server: [ADR 0010](../entscheidungen/0010-kuenstler-bilder-zur-laufzeit.md), [kuenstler.md](../systeme/kuenstler.md).

Jeder Drache wird **einmal** gemalt und behält dieses Bild für immer. Er ist damit ein echtes Individuum mit eigenem Gemälde.

- **Zeitpunkt passend zur Spielwelt:** Die KI-Generierung dauert so lange wie das Ausbrüten. Das Porträt ist also fertig, wenn das Ei schlüpft.
- **Gemalt wird nur auf Wunsch:** Ein „Hofmaler“ oder eine Naturkundlerin fertigt gegen Spielgeld ein Porträt oder eine Bildtafel an, etwa für Champions, besondere Mutationen oder die eigene Rasse. Das fügt sich gut ins Thema Forschung und Codex ein.
- **Kontinuität über die Lebensphasen:** Beim Übergang vom Schlüpfling zum Erwachsenen dient das alte Porträt als Referenzbild: „derselbe Drache, jetzt erwachsen“.
- **Hybride:** Die Porträts beider Eltern dienen als Referenzbilder, zusammen mit der Gen-Beschreibung des Nachwuchses.
- **Kombinierbar mit Option 2:** Der prozedurale Render dient als Strukturvorlage, sodass das Porträt zu den Genen passt.
- **Contra:**
  - Das Spiel braucht dafür eine Online-Verbindung und einen API-Schlüssel oder einen Server.
  - Bei Hunderten Drachen pro Spieldurchgang summieren sich die Kosten.
  - Für eine Veröffentlichung muss die KI-Nutzung offengelegt werden, bei Live-Generierung gelten strengere Regeln.

### 4 – Morphing zwischen Eltern-Porträts

Für Hybride und Nachwuchs: Die Porträts beider Eltern werden über gemeinsame Landmarken (bekannt aus dem prozeduralen Skelett) auf die Proportionen des Kindes verzerrt und überblendet. Ein optionaler, schwacher KI-Durchgang entfernt Geisterbilder.

- **Pro:** Das Kind sieht sichtbar nach seinen Eltern aus, ein schöner Vererbungseffekt.
- **Contra:** Ohne Nachbearbeitung entstehen Überblendungsartefakte, und es braucht Landmarken pro Bild.

### 5 – Gemalte Texturen auf prozeduraler Form

Weniger ambitioniert als Option 1: Die Form bleibt komplett prozedural wie bei A. Gefüllt wird sie aber mit nahtlosen, KI-gemalten Texturen (Schuppen, Bauchplatten, Flügelhaut, Horn) und weichem, gemaltem Licht.

- **Pro:** Robust, keine Nähte und keine Ausrichtungsprobleme, ein deutlicher Qualitätssprung gegenüber A.
- **Contra:** Wirkt eher wie eine „texturierte Vektorgrafik“ als wie eine Illustration.

### 6 – Stilübertragung als Filter

Klassischer neuronaler Stiltransfer der C-Bilder auf die prozeduralen Renders, lokal und deterministisch.

- **Pro:** billig, keine laufenden Kosten.
- **Contra:** Die Qualität ist meist mittelmäßig. Nur als Rückfalloption gedacht.

## Bewertung

| | 1 Teile + Verformung | 2 Übermalen | 3 Porträt als Mechanik | 4 Morphing | 5 Texturen | 6 Stiltransfer |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| Gemalter Look | ●●●○ | ●●●● | ●●●● | ●●●○ | ●●○○ | ●●○○ |
| Treue zu den Genen | ●●●● | ●●○○ | ●●○○ | ●●●○ | ●●●● | ●●●● |
| Animierbar | ja | nein | nein | nein | ja | ja |
| Offline, ohne laufende Kosten | ja | nein (API) / ja (lokal) | nein | ja | ja | ja |
| Aufwand | hoch | gering | mittel | mittel | mittel | gering |

## Vorschlag: zwei Ebenen

1. **Spielgrafik nach Option 1** (bemalte Teile + Verformung, ggf. mit Elementen aus Option 5): Sie wird überall im Spiel verwendet, in Listen, Rennen und Minispielen. Sie ist deterministisch, animierbar, ohne laufende Kosten und folgt exakt den Genen.
2. **Porträts nach Option 3 + 2** (KI übermalt den prozeduralen Render, einmal pro Drache): Sie entstehen bei besonderen Anlässen, beim Schlüpfen, beim Erwachsenwerden, für Champions oder als Codex-Tafel, und machen jeden Drachen zu einem gemalten Individuum.

## Nächste Schritte (Spikes)

- **Spike „Übermalen“:** die sechs Geschwister und den Hybrid aus dem Generator mit gpt-image-2 im Stil C übermalen lassen. Fragen dazu: Bleiben Hornunterschiede, Muster und Silhouette erhalten? Erkennt man die Geschwister als verwandt? Kosten: etwa 7–10 Bilder.
- **Spike „Bemalte Teile“:** 4–6 gemalte Teile erzeugen (Körperstreifen, Horn, Kopf, Flügelhaut), im Browser auf das prozedurale Skelett mappen und als Geschwister und Hybrid zeigen.
- Danach entscheiden, ob die zwei Ebenen tragen, und eine ADR schreiben.
