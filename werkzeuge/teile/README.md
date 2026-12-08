# Teile der Drachen

Die gemalten Teile, aus denen die Darstellung die Drachen baut (`packages/darstellung/assets/teile/`).

| Datei | Zweck |
|---|---|
| `teile_generieren.py`, `auswahl.json`, `roh/` | Rohteile vom Bildserver (Qwen-Image 2.1), Auswahl je Rolle |
| `teile_aufbereiten.py` | Rohteile zuschneiden, normieren, Metadaten nach `src/teile/daten.generiert.ts` (Vorlage `assets/teile-gemalt/`) |
| `teile_umzeichnen.py` | Gemalte Vorlagen (`assets/teile-gemalt/`) per Bildserver in den Papierstil umzeichnen (`roh/papier/`, `--liefern` → `assets/teile/`) |
| `augen_zu.py` | Köpfe mit geschlossenem Auge (Schlaf, Dösen) aus den Papier-Köpfen erzeugen (`roh/papier/augen-zu/`, `--liefern` → `assets/teile/`) |
| `uebersicht.py` | Übersichtsbogen der Teile |
| `kiefer.json` | Aufträge des Kiefergelenks je Kopfform: Wegpunkte, Drehpunkt, Öffnungswinkel, gewählte Seeds |
| `kiefer_teilen.py` | Kopf entlang der Maullinie teilen; Teilungsmaske und Kieferdaten (`src/teile/kiefer.generiert.ts`) |
| `maulinneres.py` | Maulinneres per Inpainting am lokalen Bildserver, mit Zähnen und zahnlos |
| `teile_webp.py` | Ausgelieferte Fassung: jedes PNG als verlustfreies, bitgleiches WebP daneben (erzeugt) |

Nach jedem Liefern mit `teile_umzeichnen.py --liefern` oder `augen_zu.py --liefern` immer `python3 -I werkzeuge/teile/teile_webp.py` ausführen, damit die ausgelieferten WebP-Dateien und `webp-quellen.generiert.json` nachgezogen werden.

## Kiefergelenk

Drachen öffnen das Maul (Fressen, Gähnen, Feuerspucken). Jeder Kopf ist dafür in Oberkopf, Unterkiefer und Kehle geteilt; das Maulinnere ist eigens gezeichnet. Hergeleitet im [Spike Kiefergelenk](../../prototypen/spikes/kiefergelenk/README.md).

```bash
python3 -I werkzeuge/teile/kiefer_teilen.py [kopf …] [--zeigen]          # Teilung, Prüfung in Ruhe, Kieferdaten
python3 -I werkzeuge/teile/maulinneres.py <kopf> [--zahnlos] --seeds 3,4,5,6   # Kandidaten nach roh/kiefer/
python3 -I werkzeuge/teile/maulinneres.py <kopf> [--zahnlos] --liefern         # gewählten Seed (kiefer.json) liefern
```

### Verfahren

1. **Wegpunkte** je Kopfform in `kiefer.json`: Maullinie (Mundwinkel → Maulspitze), Kieferlinie (Unterkante des Kiefers bis zum Umriss), Hinterkante (Mundwinkel abwärts zur Kieferlinie), Drehpunkt knapp hinter und unter dem Mundwinkel. Zwischen zwei Wegpunkten sucht `kiefer_teilen.py` den dunkelsten Weg durch die Zeichnung (Kosten = Helligkeit²): Der Schnitt läuft mitten durch den Tuschestrich. Mit `<linie>_gerade` läuft eine Linie gerade von Punkt zu Punkt – für die Kieferlinie unter dem Umriss durch den durchsichtigen Grund, damit die Umrisslinie samt Saum am Kiefer bleibt. `striche` (Barthaare) gehören ganz zum Oberkopf; `breite` muss den ganzen Strich samt Saum decken (der Weg folgt einer seiner dunklen Kanten, nicht der Mitte). Mit `--zeigen` die Überlagerung in `roh/kiefer/<kopf>-linien.png` ansehen und nachsetzen.
2. **Teilung**: drei binäre Masken als Farbkanäle von `<kopf>-teilung.png` (R Oberkopf, G Unterkiefer, B Kehle). Der Renderer schneidet damit die Stücke aus dem Kopfbild und aus dem Kopf mit geschlossenem Auge; die Malerei bleibt eine Datei. Hintere Stücke reichen unter die vorderen (an Hinterkante und Kehle 6 Pixel, an der Maullinie 2). Die Prüfung in Ruhe steht in `<kopf>-teilung.json`.
3. **Eigenes Bild des Unterkiefers** (nur bei `striche`): `<kopf>-kiefer.png` ist der Kiefer, in dem die Striche wegretuschiert sind – die Haut darunter wird um `ersatz` (dx, dy) Pixel versetzt kopiert, quer zum Strich und längs der Schraffur. Der Renderer schneidet den Unterkiefer dann aus diesem Bild; so zeigt er beim Öffnen keine zweite Kopie des Barthaars.
4. **Kieferdaten**: Drehpunkt, Maullinie, Hinterkante, Umriss des Unterkiefers, Öffnungswinkel und Falte stehen je Kopf in `<kopf>-teilung.json` und gesammelt in `packages/darstellung/src/teile/kiefer.generiert.ts` (erzeugt, nicht von Hand bearbeiten).
5. **Maulinneres**: Kopf aus den Stücken mit dem größten Winkel zusammensetzen (ohne die Striche unter der Maullinie), den Spalt dunkel füllen und nur ihn vom Bildserver neu zeichnen lassen (Inpainting mit `SetLatentNoiseMask`). Den Keil ausschneiden und teilen: `maul-oben` hängt am Oberkopf, `maul-unten` am Unterkiefer (in dessen Ruhelage zurückgedreht). Zwei Fassungen: mit Zähnen und zahnlos (`--zahnlos`, für Tiere ohne Zähne). Je Kopf lassen sich in `maul` ein `prompt_zusatz`, eine hellere Füllung des Spalts (`spalt`, Standard 40) und ein schmalerer Rand der Inpainting-Maske (`rand`, Standard 18 Pixel) setzen; Rohbilder mit solchen Angaben tragen eine Kennung im Dateinamen. Seeds auf dem Kandidatenbogen wählen, in `kiefer.json` eintragen, liefern. Herkunft je Bild in der `.json` daneben, dazu die Kennung des Keils (`keil`): Ändern sich später Wegpunkte, Drehpunkt oder Winkel, meldet `kiefer_teilen.py` das Maulinnere als veraltet.

### Bekannte Fallen

- **Ohne Maske verschiebt das Bildmodell den Unterkiefer** (kleinerer Öffnungswinkel), auch mit „do not move the jaws“. Nur Inpainting trifft den Spalt.
- **Überlapp unter Alpha 250, nicht 255**: Die Teile im Papierstil haben innen meist Alpha 254; ein Überlapp „nur unter voll deckenden Pixeln“ ließ eine Fuge.
- **Halbdurchsichtige Säume nicht zerschneiden**: Läuft ein Schnitt durch den Saum eines Umrisses (Kieferlinie am Umriss, Barthaar am Kieferrand), fehlen nach Filtern und Schwelle im Renderer ein paar Pixel. Gerade Linien ein paar Pixel unter den Umriss legen.
- **Barthaare über dem Kiefer** brauchen das eigene Bild des Unterkiefers (`ersatz`); schneidet man sie nur aus, bleibt beim Öffnen ein Loch, behält der Kiefer sie, zeigt er eine zweite Kopie. Liegt der Strich in der Vorlage des Maulinneren, zeichnet das Modell ihn ins Maul (rote Sprenkel unter der Schleimhaut-Lasur).
- **Breiter Maskenrand**: Mit 18 Pixeln Rand malt das Modell die Zunge oft auf die Unterlippe, die der Kiefer danach verdeckt – das Maul wirkt dann leer und dunkel. Für kleine Mäuler `rand` 6 und eine hellere Füllung (`spalt` 110) setzen.
- **Naht an glatter Wange**: Die Hinterkante nicht senkrecht durch glatte Haut legen, sondern vom Mundwinkel schräg nach hinten zu Stacheln oder Schuppen (Funkendrache); dann braucht es keine Falte.
- **Fangzähne über der Maullinie** brauchen je drei Wegpunkte unter dem Zahn, sonst schneidet der Weg sie an.
- Das Maulinnere zeigt vorn oft Hintergrund (Luft zwischen den Zahnreihen); flaches Grau, das mit dem Hintergrund zusammenhängt, wird durchsichtig.

## Auslieferung als WebP

Die PNG unter `assets/teile/` sind die Quelle: Alle Werkzeuge lesen und schreiben sie, die Herkunft steht in der `.json` daneben. Ausgeliefert wird nur `<teil>.webp`, verlustfrei und bitgleich (rund ein Fünftel kleiner); das Manifest der Darstellung lädt nur sie. Nach jeder Änderung an einem Teil:

```bash
python3 -I werkzeuge/teile/teile_webp.py            # fehlende oder veraltete WebP erzeugen
python3 -I werkzeuge/teile/teile_webp.py --pruefen  # alle Pixel für Pixel prüfen (Rückgabe 1 bei Abweichung)
```

Das Skript dekodiert jede neue WebP vor dem Schreiben und vergleicht sie Pixel für Pixel (RGBA) mit der PNG. In `webp-quellen.generiert.json` hält es je WebP den SHA-256 ihrer PNG; ein Test der Darstellung (`test/teil-dateien.test.ts`) schlägt fehl, sobald eine PNG geändert und ihre WebP nicht neu erzeugt ist.

### Bekannte Fallen

- **`exact=True` ist Pflicht.** Ohne setzt libwebp die Farbe unter durchsichtigen Pixeln auf Schwarz. Der Renderer lädt die Texturen mit nicht vormultipliziertem Alpha und mischt beim Filtern (Mipmaps, lineare Filter, Schnitte der Teilungsmaske) diese Farbe an den Rändern mit hinein: dunkle Striche an den Schnittkanten.
- **Nur verlustfrei.** Verlustbehaftetes WebP verschiebt Alpha und Grauwerte; die Teilungsmasken müssen binär bleiben.
- Pillow liest die Graustufe-mit-Alpha-PNG als `LA` und schreibt das WebP als RGBA; verglichen wird deshalb nach RGBA.

## Skelett-Teilesatz (Grauschwinge)

Eigener Satz unter `packages/darstellung/assets/teile-skelett/` (`SKELETT_TEILE`), deckungsgleich zu den Basisteilen `kopf-schlank`, `koerper`, `glied`. Vorbild ist das ausgestellte Skelett der Wächterhalle (`halle-skelett`): offener Brustkorb ohne Bauchplatten, Wirbelsäule mit Dornfortsätzen, Schädel mit großer Augenhöhle und zwei langen Hörnern, Flügel ohne Haut (kein Membran-Bild; der Plan zeichnet nur Arm- und Fingerknochen).

```bash
python3 -I werkzeuge/teile/skelett_erzeugen.py [koerper|kopf|knochen] --seeds=1,2   # Rohbilder nach werkzeuge/teile/roh/skelett/ (Bildserver)
python3 -I werkzeuge/teile/skelett_aufbereiten.py --kontrolle               # gewählte Seeds (GEWAEHLT) → PNG, WebP, Prüfliste
```

- **Körper:** Text zu Bild mit Grün-Key (Elfenbein auf Papier verschwindet beim Weiß-Freistellen), dann eine ganze Zahl von Rippenabständen (Autokorrelation) ausgeschnitten und an der Naht überblendet. Der Plan legt den Streifen zweimal an: über die ganze Länge nur das obere Band (Wirbelsäule; Hals und Schwanz werden so zur Wirbelkette) und zwischen Schulter und Hüfte ganz (Rippen). Wo das Band endet, gibt das Skript aus; es muss zu `SKELETT_WIRBEL_Q` in `webgl/plan.ts` passen.
- **Kopf:** Bearbeitung des früheren Schädels (`input/skelett-kopf.jpg`), damit Kiefer und Schnauze deckungsgleich zu `kopf-schlank` bleiben; freigestellt über Weiß wie zuvor (der Schädel hat eine dunkle Umrisslinie).
- `skelett-glied` stammt weiter aus `input/skelett-glied-2.jpg`.
- **Knochen (PROTOTYP, Variantenvergleich Skelett-Beine):** ein waagrechter Röhrenknochen mit Gelenkköpfen (Text zu Bild, Grün-Key, knapp beschnitten, 1024 breit). Der Plan spannt ihn je Beinabschnitt zwischen zwei Gelenke (`BEIN_PROBE` „bild“); die Gelenkenden behalten ihr Seitenverhältnis, nur der Schaft wird gestreckt. Lage der Gelenkmitten und Seitenverhältnis stehen in `KNOCHEN_BILD` (`webgl/plan-teile.ts`) und müssen nach einem neuen Seed nachgezogen werden (das Skript gibt das Seitenverhältnis aus).
