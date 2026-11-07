# Raumbilder: Pipeline für Räume, Requisiten und Figuren

Werkzeug für die gemalten Raumansichten ([Raumansichten](../../design/oberflaeche/raumansichten.md), [ADR 0008](../../design/entscheidungen/0008-begehbares-gestuet-raumansichten.md), [ADR 0005](../../design/entscheidungen/0005-grafik-bemalte-teile.md)). Übernommen und aufgeräumt aus dem Spike [`prototypen/spikes/raumansicht/`](../../prototypen/spikes/raumansicht/README.md). Bilder entstehen lokal mit Qwen-Image 2.1 über ComfyUI ([`werkzeuge/comfyui/`](../comfyui/README.md)); Lizenz `qwen-research`, nicht-kommerziell.

## Ablauf

```bash
python3 -I werkzeuge/raeume/erzeugen.py [name|muster* …]      # Rohbilder + JSON, Nieten-Filter bei Bearbeitungen
python3 -I werkzeuge/raeume/kontaktbogen.py [/tmp/bogen.jpg] [--nur=…]   # Sichtung
python3 -I werkzeuge/raeume/waehlen.py ziel=stem …            # Auswahl in auswahl.json
python3 -I werkzeuge/raeume/aufbereiten.py [--aufraeumen]     # export/<ziel>.webp + export/bilder.json
python3 -I werkzeuge/raeume/anker.py raster <ziel>            # Raster zum Ablesen von Ankern, Masken, Flächen
python3 -I werkzeuge/raeume/insitu.py erzeugen|ausschneiden   # Verfahren A für feste Stellplätze (Labor)
python3 -I werkzeuge/raeume/raeume.py                         # export/<raum>.json (+ Schatten-Ebenen)
python3 -I werkzeuge/raeume/probebild.py [szene …]            # probebilder/<szene>.jpg
python3 -I werkzeuge/raeume/pruefen.py [--nachweis]           # Pflicht: Worst Case + Überlappungsbericht
python3 -I werkzeuge/raeume/app_liefern.py                    # in die App: packages/app/src/raeume/bilder/
```

Gestufte Ketten (Stufe 1 → 2 → 3, Sommer → Winter) entstehen in mehreren Läufen: `erzeugen.py` überspringt Einträge, deren Basis (`@ziel`) noch nicht gewählt ist.

## Dateien

| Datei | Zweck |
|---|---|
| `bausteine.py` | Stil-Satz, Kamera-Bausteine (`hof`, `gebaeude`, `hof-objekt`, `innen`, `strasse`, `objekt`, `wand`, `figur`), Vorlagen für Bearbeitungen (Ausbau, Rückbau, Winter, Jahreszeit, Inhalt, Variante, Porträt), `Bild`-Datenklasse, Referenzen auflösen |
| `katalog.py` | **alle Prompts als Daten** je Raum; `ZIELE` (Export-Ziel → Art, Kantenlänge) |
| `erzeugen.py` | Erzeugung; JSON neben jedem Bild (Prompt, Seed, Größe, Referenzen, Modell, Dauer, Urteil des Nieten-Filters) |
| `skizzen.py` | Blockout-Skizzen als Referenz, wo der Text die Proportionen nicht trägt (breite Box, Stall mit 8 Boxen) |
| `kontaktbogen.py`, `waehlen.py`, `auswahl.json` | Sichtung und Auswahl als Daten (Ziel → Rohbild bzw. `spike:<stem>`); `insitu/<raum>/<hg>/<anker>`: Hand-Auswahl oder `-` = Rückfall auf das Sprite |
| `aufbereiten.py` | Zuschnitt (Bühne 1600 × 900, Panorama Höhe 900), Alpha-Bereinigung, Fußpunkt/Standfläche/Schwerpunkt, WebP; `--aufraeumen` |
| `ebenen.py` | **Ebenenpaar** Objekt + Schatten: Schatten-Ebene eines Sprites aus Alphakanal und Lichtrichtung (Schlag- und Kontaktschatten als Abdunklungsfaktor) |
| `insitu.py` | Verfahren A: Zielrahmen, Registrierung (Phasenkorrelation), Differenzmaske, Trennung in Objekt- und Schatten-Ebene, Nieten-Filter mit Maßstabsprüfung, Rückfall auf das Sprite |
| `raeume.py` | **Raumbeschreibungen als Daten** (Anker je Hintergrundvariante, Masken, Hotspots, Licht, Weltmaßstab) → `export/<raum>.json` |
| `anker.py` | Raster zum Ablesen; Anker per lokaler Korrelation auf eine Bearbeitung übertragen; Anker eines Raums anzeigen |
| `probebild.py`, `probeszenen.py` | Probebilder aus dem Export (dieselbe Darstellung wie die Bühne); Szenen und Worst-Case-Belegungen |
| `pruefen.py` | Überlappungsprüfung, Worst-Case-Probebilder, Nachweis zum Spike-Fehler |
| `app_liefern.py` | Lieferung in die App (Schlüssel der App, Ebenenpaare, `schattenVersatz`, In-situ-Anker) |

Nicht versioniert: `roh/verworfen/`, `roh/insitu/*.png`, Diagnose- und Kontaktbögen, `logs/`. Ausgewählte Rohbilder liegen als WebP in `roh/` (Referenzen für weitere Bearbeitungen); alles lässt sich über Prompt und Seed neu erzeugen.

## Regeln, die sich bewährt haben

- **Varianten immer als Bearbeitung der Basis**, gestuft und mit 2–3 Seeds. Ausnahme Rückbau: Das Spike-Bruthaus (Kuppel) ist jetzt Stufe 2, Stufe 1 entstand als „kleinere, einfachere Fassung“ derselben Basis.
- **Nieten-Filter**: Anteil deutlich geänderter Pixel (> 60 Grauwerte; bei Sprites nur innerhalb der Silhouetten). Unter 1,5 % gilt eine Bearbeitung als Niete (fast das Original), unter 7 % als „kaum verändert?“; Hintergründe mit sehr großer mittlerer Differenz bekommen „neu gemalt?“. Die mittlere Differenz allein versagt bei kleinen, lokalen Änderungen (Feuer hinter der Ofentür) und bei kleinen Sprites.
- **Proportionen über eine Blockout-Skizze** (Empfehlung des Spikes, hier bestätigt): Die breite Box der Boxansicht und der Steinstall mit genau 8 Boxen ließen sich per Text nicht erzwingen (Diorama-Box, 6 statt 8 Bögen), per Skizze sofort. Die Platzhalter-Skizzen der App (Bruthaus) taugen ebenso – die Anker der App passen dann ohne Nacharbeit.
- **Ausschnitt-Referenz** (`ausschnitt:<ziel>:x0,y0,x1,y1`) malt einen vergrößerten Bildteil scharf nach – Komposition bleibt, ändert aber wenig (für die Boxansicht verworfen, weil die Box zu schmal blieb).
- Wörter ziehen Inhalte: „view through a window“ malt einen Fensterrahmen, eine Landschaft „im Bilderbuchstil“ bekommt eine Figur. Der Fensterausblick im Kontor ist deshalb ein Ausschnitt der Übersicht je Jahreszeit.

## Weltmaßstab und Größen

Pixel je Welteinheit (E) des Drachen-Renderers, gemessen an gemalten Bezugsgrößen (Tischkante, Täfelung, Bank, Boxöffnung). In der App gilt 1 E ≈ 3,2 mm (Glutdrache ≈ 530 E ≈ 1,7 m). Die Export-JSON (`raeume.py`) rechnet noch mit 200 E/m und eigenen Welthöhen der Requisiten; die **App-Daten** (`packages/app/src/raeume/daten/`) sind maßgeblich:

| Raum | App-Weltmaßstab | Bezug |
|---|---|---|
| Stall 1–3 | 0,78 | Fachwerkstall (5 Boxen) × 1,054 und Steinstall (8 Boxen) × 1,18 vergrößert, damit die Boxöffnung wie im Holzstall misst |
| Labor 1/2, 3 | 0,78, 0,60 | Tischhöhe (Hinterkante bis Boden) 220 bzw. 168 px; Figuren nach der Tischvorderkante 380–400 px |
| Kontor | 0,78 | Wandtäfelung 0,9 m = 225 px |
| Bruthaus | 1,5 | Nahansicht nach der Platzhalter-Skizze der App (Eier gut sichtbar; bewusst vergrößert) |
| Boxansicht | 1,3 | breite Box, Drache ≈ 690 px |
| Stadt | 0,33 | Panorama; Bank 1,8 m = 170 px, Menschen ≈ 165 px |
| Übersicht | 0,15 | Kartenmaßstab |

## Ebenenpaare und Überlappungen

Jede Requisite, Figur und jedes Gebäude kommt als **Objekt-Ebene** (nur Objektpixel) und **Schatten-Ebene** (Abdunklungsfaktor, weiß = unverändert, `multiply`). Die Bühne zeichnet nach der Standlinie (z = Ebene · 10000 + Fuß-y; in der App Schatten `2·z`, Objekt `2·z + 1`); der Schatten eines vorderen Objekts darf ein hinteres abdunkeln.

- **Sprites (B):** Schatten-Ebene aus Alphakanal und Lichtrichtung des Raums (`ebenen.py`), relativ zum Sprite.
- **In situ (A):** Die Objekt-Ebene enthält nur Pixel im Zielrahmen um den Anker, die sich deutlich ändern; reine Abdunklung im Sockelbereich ist Schatten; große Lücken zwischen Geräteteilen bleiben offen. Die Schatten-Ebene ist das Luminanzverhältnis bearbeitet/original, auf [0, 1] begrenzt, geglättet. Kennzahl `hintergrund_anteil` (Objektpixel, die unverändert Hintergrund zeigen) steht im Manifest. Nachweis zum Spike-Fehler (Messstand übermalt das Ei der Schierlampe): `probebilder/nachweis-labor-messstand-schierlampe.jpg`.
- **Prüfung (`pruefen.py`):** Worst Case je Raum und Stufe (alle Geräte, Nester, Pokale …), Begrenzungen aller Objekte samt Schatten paarweise geschnitten → `probebilder/ueberlappungen.json` und je Szene ein Bogen mit den Paaren. Gefundene Konflikte wurden durch Verschieben der Anker gelöst (Sonnenwiese auf den hinteren Platz, Streifpunkte, Pfleger, Nester im Bruthaus); unsaubere Ausschnitte fallen auf das Sprite zurück.

## Stand (2026-11-07)

Erzeugt: 267 Bilder (davon 36 In-situ-Bearbeitungen des Labors), ausgewählt 119 Ziele (35 davon aus dem Spike übernommen). Probebilder: [`probebilder/`](probebilder/). Lücken und offene Punkte stehen im Bericht an den Auftraggeber und in [`packages/app/src/raeume/README.md`](../../packages/app/src/raeume/README.md).
