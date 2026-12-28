---
name: bilder-erzeugen
description: Bilder für das Spiel erzeugen – Wahl zwischen Nano Banana 3 (image-generator mit nativer RGBA-Transparenz) und lokalem Bildserver (ComfyUI / Qwen-Image), Prompt-Regeln für Transparenz, Pflicht-Prüfung des Alpha-Kanals und Ablage in input/ bzw. WebP + Herkunfts-JSON. Lesen, bevor neue Bilder oder freigestellte Assets erzeugt werden.
---

# Bilder erzeugen

Welche Bildquelle wofür gilt, steht knapp in der Wurzel-`AGENTS.md`. Dieser Skill bündelt das Verfahren und die Praxis-Fallen – vor allem für **Nano Banana 3** über den eingebauten `image-generator`-Subagenten.

## Welcher Weg wofür?

| Bildart | Weg | Warum |
|---|---|---|
| Freigestellte Einzelobjekte: Fundstücke, Schaustücke, Pokale, Horte, Requisiten, Figuren, UI-Elemente | **Nano Banana 3** (`image-generator`) | Nativer RGBA-Alpha-Kanal: saubere Kanten auch bei hellen Details (Kristalle, Muscheln, Federn) ohne Nachfreistellen |
| Raumbezogene Einzel-Requisiten (drübergelegte Objekte mit passendem Licht/Stil) | **Nano Banana 3** (`image-generator`) | Raumausschnitt als Stil-/Lichtreferenz mitgeben, Ausgabe ausdrücklich *nur* als freigestelltes Objekt auf transparentem Hintergrund |
| Abenteuer-Szenenbilder (3:2), Minispiel-Kulissen (16:9), Porträts | **Nano Banana 3** (`image-generator`) | Standardformat, direkt verfügbar auch bei ausgeschaltetem Rechenserver |
| Panoramen & Kachel-Abschnitte mit Sonderformat | **Lokaler Bildserver** (`werkzeuge/raeume/`) | Exakte Kachel-Übergänge und Seitenverhältnisse |
| Pixelgenaue In-situ-Raumumbauten (direkte Bearbeitung im Raum-Koordinatensystem, `FLICKEN`) | **Lokaler Bildserver** (`werkzeuge/raeume/insitu.py`) | Phasenkorrelation, Differenzmaske, Koordinaten-Registrierung und reproduzierbare Seeds |
| Skriptgesteuerte Batch-Serien aus Tabellen (z. B. Wachssiegel, Ausbau-Serien) | **Lokaler Bildserver** (`werkzeuge/`) | Tabellengesteuert, reproduzierbare Seeds |

Keine anderen externen Bild-APIs (z. B. OpenAI) ohne ausdrückliche Rückfrage beim Auftraggeber. Für den lokalen Bildserver zuerst den Skill `rechenserver` lesen (`werkzeuge/server-status.sh`).

## Nano Banana über die Befehlszeile (`agy -p`)

Wer keinen eingebauten `image-generator` hat, ruft Antigravity über die Befehlszeile auf (Auftraggeber, 2026-12-24). Für mehr als ein Bild und für jede Serie:

```bash
python3 werkzeuge/nano_banana.py serie.json --aus input/<serie>
```

Aufbau von `serie.json` und Verhalten stehen im Kopf des Werkzeugs. Was man wissen muss:

- **Nur das Bild erzeugen lassen.** Ohne Rückfragemöglichkeit lehnt `agy -p` Shell-Befehle ab und liefert dann nichts. Der Auftrag verbietet deshalb Kopieren und Prüfen und verlangt nur den absoluten Pfad der Datei (sie liegt unter `~/.gemini/antigravity-cli/brain/…`); das Werkzeug kopiert sie selbst. `--dangerously-skip-permissions` ist nicht nötig.
- **Referenzen als PNG** mit absolutem Pfad; beim Überarbeiten sagen, was genau gleich bleibt und was sich ändert.
- **Ausgabe** etwa 1248 × 832 (3:2), rund 45 Sekunden je Bild. Nach jedem Lauf jedes Bild ansehen: Zahl der Figuren, erfundene Schrift, Gegenstände aus der falschen Zeit, freie Seite für den Drachen.
- **Zwei verschiedene Fehler:** `503 UNAVAILABLE` („No capacity“) ist vorübergehend, ein neuer Versuch nach 20 Sekunden hilft meist. Ein erschöpftes Kontingent (`429`, `RESOURCE_EXHAUSTED`, „quota“) hält länger an.

### Enges Kontingent und Todo-Liste

Das Kontingent (Rate-Limit) ist **relativ eng**. Deshalb zuerst die wichtigsten Bilder, wenige gleichzeitig (Vorgabe 2), keine Varianten auf Vorrat, und vorher prüfen, ob ein hochaufgelöstes Original schon in `input/` oder `werkzeuge/raeume/roh/` liegt.

Ist es erschöpft, nicht weiter probieren und nicht auf einen anderen Bilddienst ausweichen: **Jedes Bild, das deshalb nicht mehr entsteht, kommt auf die Todo-Liste [`design/grafik/bilder-offen.md`](../../../design/grafik/bilder-offen.md)**, mit vollständigem Prompt, Referenzbildern und Format. Das Werkzeug liest die Liste direkt (`python3 werkzeuge/nano_banana.py design/grafik/bilder-offen.md --aus input/offen`); Szenenbilder liefert danach `werkzeuge/raeume/szenen_nachliefern.py` aus. So lässt es sich später über `agy` oder vom Auftraggeber von Hand erstellen. Bis dahin zeigt das Spiel ein vorhandenes Bild. Wer eine neue Bildserie beginnt, schaut zuerst in diese Liste.

## Freigestellte Assets mit Nano Banana 3 (`image-generator`)

### 1. Prompt für echte RGBA-Transparenz
- Ausdrücklich einen **echten transparenten Hintergrund (RGBA PNG mit Alpha-Kanal)** anfordern – **nicht** `#FFFFFF` (Weiß) und **kein** Schachbrettmuster.
- Formulierung für den Brief an `image-generator`:
  > *„Generate on a true transparent background (RGBA PNG with alpha channel transparency — no white backdrop, no checkerboard pattern, no solid-background drop shadow). Centered composition with clear margins around the subject so nothing is cropped at the edges.“*
- **Stil- und Familien-Referenz:** Handgezeichnete europäische Bilderbuch-Illustration in kolorierter Federzeichnung (warme dunkelbraune Tusche-Outlines, feine Schraffur, lasierende Aquarellfarben, warmes Licht von links oben – Details in `design/grafik/papiertheater-umsetzung.md` und `design/grafik/nano-banana-prompts-1-0.md`). Bei zusammengehörigen Objektfamilien (Wandstücke, Pokale, Fundstücke, Figuren) 1–2 bestehende Spiel-Assets derselben Familie als Referenzpfade im Brief mitgeben – so passen Strichstärke, Aufhängung, Papiermaserung und Farbpalette meist im ersten Versuch.
- **Porträt und Raumfigur gehören zusammen** (Auftraggeber 2026-12-11): Für jede Figur zuerst ihren Steckbrief in `design/figuren/<id>.json` (`alter`, `aussehen`, `bilder`) lesen, damit Gesicht, Alter, Kleidung, Farbpalette und Requisiten konsistent bleiben. Wird das Porträt einer Person neu erzeugt, die eine Raumfigur hat (`packages/app/src/raeume/bilder/figuren/<name>.webp` neben `portraets/<name>.webp`), wird die Figur im selben Zug neu erzeugt, mit dem **neuen** Porträt als Referenz, damit Gesicht, Haar und Kleidung übereinstimmen. Als Vorlage für den Figuren-Prompt dient der Prompt im `herkunft.json` einer Nano-Banana-Figur (etwa `figuren/arenameister-bruno.herkunft.json`: „exact same person shown in the attached portrait reference“, Ganzkörper, strikt auf Augenhöhe, Stallbursche als Referenz für Kamerahöhe). Danach den Schatten `figuren/<name>-schatten.webp` neu ableiten und die Figur im Raum am Bildschirmfoto prüfen.
- **Bestehende Bilder freistellen:** Nano Banana 3 kann auch Objekte aus vorhandenen Bildern lösen und als transparentes RGBA-PNG ausgeben.
- **Kurze `503 UNAVAILABLE`-Kapazitätsspitzen:** `image-generator` bricht bei einem 503-Kapazitätsfehler bewusst ohne Wiederholung ab; nach etwa 10–20 Sekunden einfach einen frischen Versuch starten.

### 2. Pflicht-Prüfung: Alpha-Kanal technisch & visuell prüfen

> **Bekannte Falle:** Der `image-generator`-Subagent sieht sein eigenes Ergebnis im Viewer oft auf weißem Grund und meldet dann fälschlich, das Bild habe keinen transparenten Hintergrund. Ob Alpha vorhanden ist, entscheidet deshalb die technische Prüfung unten, nicht seine Einschätzung.

1. **Kanäle und Alpha-Verteilung prüfen:**
   ```bash
   python3 -c '
   from PIL import Image; import numpy as np
   im = Image.open("<pfad.png>")
   print(im.format, im.mode, im.size)
   if "A" in im.getbands():
       a = np.array(im.getchannel("A"))
       print("alpha min/max:", int(a.min()), int(a.max()), "transparent:", f"{(a==0).mean():.1%}")
   '
   ```
   Erwartet: `mode: RGBA`, `alpha min/max: 0 255` und echter transparenter Außenbereich (`alpha == 0`).
2. **Sichtprüfung auf dunklem Grund:** Das Bild per Python/PIL über ein dunkles Schachbrett legen (in einem temporären Ordner außerhalb von Git) und das Ergebnis mit dem Bild-Lesewerkzeug der Sitzung ansehen. So fallen weiße Säume, Blitzer oder abgeschnittene Ränder sofort auf.
3. Nur wenn das PNG tatsächlich kein Alpha enthält (`RGB` oder `alpha min == 255`), entweder neu anfordern oder gezielt nachfreistellen.

### 3. Ablage, Zielformate und Herkunft
- **Hochauflösendes Original** außerhalb von Git in `input/` ablegen (nicht löschen, nicht einchecken).
- **Nachbearbeitung (Alpha-Rauschen abfangen):** Nano Banana 3 hinterlässt im transparenten Außenbereich oft vereinzelte unsichtbare Rauschpixel (`alpha = 1..2`), durch die ein naives `Image.getbbox()` leeren Rand mit einschneidet. Vor dem Zuschnitt deshalb `alpha < 4` auf `0` setzen, die Inhalts-Bounding-Box über `alpha >= 8` (plus 2 px Puffer) bestimmen, auf das Zielmaß skalieren und als WebP exportieren (`packages/app/src/raeume/bilder/…`).
- **Manifest-Fußpunkt (`fuss`) prüfen:** `raumbilder.eintrag()` / `insitu._manifest_eintraege()` bestimmt `fuss[0]` über den tiefsten Pixel der Silhouette. Bei asymmetrischen oder diagonal hängenden Stücken (z. B. Rundschild mit schrägem Schwert) verschiebt das den Anker seitlich – das Manifest-Diff deshalb auf `fuss` prüfen und bei mittig aufgehängten Wandstücken ggf. auf `0.5` korrigieren.
- **Standard-Zielmaße** (Vollbilder):
  - Abenteuer-Szenenbilder: **1500 × 1000 px (3:2)** als WebP
  - Minispiel-Kulissen: **1920 × 1080 px (16:9)** als WebP
- **Herkunft dokumentieren:** Neben jedes gelieferte Bild gehört seine `<schlüssel>.herkunft.json` (bzw. der Eintrag im entsprechenden Pipeline-Werkzeug).
- **Sichtprüfung im Spiel:** Fertige Bilder nicht nur isoliert prüfen, sondern am Bildschirmfoto im Spiel (Regel 5 der Wurzel-`AGENTS.md`); Ablauf und Werkzeuge: Skill `bilder-pruefen`.
