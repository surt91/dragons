# Leistung messen

Wiederholbare Profilläufe: Wo verbringt das Spiel seine Zeit, wie viel Grafikspeicher hält es, was lädt der Start?
Ergebnisse (Kennzahlen, Profile, Spuren) landen in `werkzeuge/leistung/ergebnis/` (von Git ignoriert).

```bash
node werkzeuge/leistung/messen.mjs                                   # alle Szenen, Grafikkarte, 5 Wiederholungen, mit Profil
node werkzeuge/leistung/messen.mjs --szenen raumwechsel --grafik gpu,swiftshader --drossel 1,4,6
node werkzeuge/leistung/messen.mjs --szenen kaltstart --leitung 4 --ohne-profil   # Start auf 4 Mbit/s (Netz gedrosselt)
node werkzeuge/leistung/messen.mjs --szenen kaltstart --chromium "--force-effective-connection-type=3G"   # sparsames Vorladen (mobile Daten)
node werkzeuge/leistung/messen.mjs --nur kern                        # Tests und Langzeit-Probe unter node --cpu-prof
werkzeuge/leistung/bauen.sh vorher main                              # Profil-Build eines Commits (Vorher/Nachher)
node werkzeuge/leistung/rennen.mjs vorher=<app> nachher=<app> --nur firefox-sichtbar,chromium-gl-sichtbar   # Feldrennen (8 Starter): Bildrate je Browser/Grafik
node werkzeuge/leistung/messen.mjs --app vorher=werkzeuge/leistung/ergebnis/apps/vorher --app nachher=werkzeuge/leistung/ergebnis/apps/stand
```

Auf dem Rechenserver (bevorzugt: der lokale Rechner ist oft durch andere Läufe belastet):

```bash
werkzeuge/leistung/bauen.sh vorher main --server                     # Build nach /tmp/drachen/leistung-apps/vorher
werkzeuge/entfernt.sh --name leistung -- env PLAYWRIGHT_BROWSERS_PATH=/tmp/drachen/ms-playwright \
  node werkzeuge/leistung/messen.mjs --app vorher=/tmp/drachen/leistung-apps/vorher --ausgabe /tmp/drachen/leistung-ergebnis/x
scp -r "$RECHEN_HOST:/tmp/drachen/leistung-ergebnis/x" werkzeuge/leistung/ergebnis/   # holen; danach dort löschen
```

## Was gemessen wird

- **Szenen** (`szenen.mjs`): Kaltstart bis `data-vorladen=fertig`, Raumwechsel, Fenster öffnen und schließen, „Weiter“
  über eine Woche und bis zum Halt, Ruhezustand (10 s) im Stall und im offenen Steckbrief, je ein Minispiel 10 s im
  Testmodus (Rennen, Feldrennen mit acht Startern `feldrennen`, Bodenrennen, Schau, Zielschießen, Kampf), Trainingsplatz, volle Räume (Stall Stufe 3 `ruhe-stall-3`,
  Trophäenzimmer mit `?trophaeen=viele`); Zuchtbuch und Paarungsbuch nach 5 und 30 s Leerlauf (`zuchtbuch-5s` …, Stand `zucht`), eine
  Box dieses Stands gleich nach dem Start (`ruhe-box-zucht`, Bildrate während des Vorrechnens) und die Fenster mit
  30 s Ruhe danach (`fenster-ruhe`: was gibt Chromium von selbst wieder frei). Fester Stand über Vorführstände bzw. Seed. Ein Schritt ist **bereit**, wenn die Haken der
  App stehen (Raum, `data-bereit`, keine Bilder in Arbeit, endliche Animationen fertig), und **still**, wenn danach
  500 ms lang keine lange Aufgabe (> 50 ms) mehr kam.
- **Je Schritt:** Skript-, Layout- und Stilzeit (`Performance.getMetrics`), lange Aufgaben, Bilder mit Skript je Sekunde
  (läuft eine `requestAnimationFrame`-Schleife?), WebGL-Zeichenaufrufe, `readPixels`, Textur-Uploads (`seite.mjs`).
- **Profillauf** (ein zusätzlicher Lauf je Szene, abschaltbar mit `--ohne-profil`): CPU-Profil (`Profiler`, 250 µs) mit
  Eigenzeit je Funktion, über die Sourcemaps des Profil-Builds auf Datei und Zeile abgebildet (eingebaute Funktionen wie
  `getImageData` zählen beim Aufrufer); Spur (`Tracing`): Anteile Skript, Stil, Layout, Zeichnen, beschäftigte Zeit des
  GPU-Prozesses, lange Aufgaben, erzwungene Layouts mit Ort.
- **Speicher** am Ende jeder Szene nach Speicherbereinigung: WebGL-Kontexte, Texturen und Puffer mit Größe (Breite ×
  Höhe × Bytes, Mipmaps ×4/3), geschätzte Zeichenpuffer, 2D-Leinwände und Blob-URLs, JS-Heap, RSS des GPU-Prozesses,
  auf NVIDIA-Karten dessen Grafikspeicher laut `nvidia-smi`. Im JSON zusätzlich `zuteilerTief`: alle Ebenen des
  Speicherabzugs von GPU-Prozess und Renderer ab 256 KB, Kennungen zusammengefasst (Zahl, Bytes, die größten) – etwa
  wie viele Kacheln (`cc/tile_memory`), Bildspeicher (`gpu/shared_images`) oder Skia-Texturen es sind.
- **Start:** Bytes je Stufe des Vorladens und Art (Netzprotokoll), doppelt geladene Dateien; Bundle je Chunk (roh, gzip,
  beim Start geladen) und die Quellen des Hauptchunks (`bundle.mjs`).
- **Kern** (`--nur kern`, `kern.mjs`): Dauer je Testdatei, die langsamsten einzeln mit einem Worker wiederholt und unter
  `--cpu-prof`, dazu eine kleine Langzeit-Probe (2 Seeds, 3 Jahre).

**Pixelgleichheit** nach Änderungen am Zeichnen: `pixelgleich.mjs` zeichnet über `pixel/` (Vite-Seite aus dem Quellstand)
einen festen Satz Bilder aus der Gliederfigur (Standbild je Pose, Schnappschuss ganz und Porträt, Boxtür) und Eier in
wechselnden Größen und vergleicht ihre Hashes; vorher mit `--speichern`, nachher mit `--vergleich` (Rückgabe 1 bei
Abweichung), je Grafik (`--grafik gpu|swiftshader`) auf demselben Rechner. Bezug des Stands nach „Einheitliche Drachen“
(E7, lokal): `ergebnis/pixel/bezug-<grafik>.json` (nicht im Repo; ältere Bezüge vor F1 sind ungültig).

Ausgabe: `ergebnis.json` (alles), `tabelle.txt` (lesbar: Median ± halber Quartilsabstand, Spanne, n), `profile/`
(`.cpuprofile` zum Öffnen in den DevTools, `.trace.json` für `chrome://tracing` bzw. Perfetto).

## Fallen

- **Anteile statt absoluter Zeiten:** Der Profiler und die Spur kosten selbst Zeit; deshalb laufen die Kennzahlen ohne
  sie, das Profil in einem eigenen Lauf. Für Ranglisten die Anteile nehmen.
- **Vorher/Nachher abwechselnd:** Mehrere `--app` laufen in jeder Wiederholung in wechselnder Reihenfolge, auf demselben
  Rechner. Nie zwei Messungen von verschiedenen Rechnern oder Tageszeiten vergleichen.
- **Software-Rendering:** Mit `--grafik swiftshader` rechnet der GPU-Prozess auf dem Prozessor; im CPU-Profil der Seite
  erscheint das nur als Warten an Synchronisationspunkten (`getImageData`, `readPixels`, `toBlob`, Größenänderung der
  Leinwand). Die Spur zeigt es als beschäftigte Zeit des GPU-Prozesses.
- **Drosselung** (`--drossel`) bremst nur den Hauptthread der Seite, nicht den GPU-Prozess.
- **Leitung** (`--leitung`) drosselt das Netz der Seite (40 ms Latenz); ob Anfragen aus Workern mitgedrosselt werden, ist ungeprüft. Die gedrosselte Leitung meldet der Seite `effectiveType` 4g (40 ms Latenz); das sparsame Vorladen sieht man nur mit `--force-effective-connection-type=3G` ohne `--leitung`, und dann endet die Messung bei „still“, bevor Stufe 2 durch ist (Bytes bis `data-vorladen=fertig` zählen).
- **Alte Commits bauen:** `bauen.sh` verlinkt die Pakete des Arbeitsbaums aus `node_modules`, die eigenen Pakete
  (`@drachen/…`) aber aus dem Commit; sonst baute es die App des Commits gegen den heutigen Kern.
- **Feldrennen** (`rennen.mjs`): Bilder/s, Bildabstand und Skriptzeit je Bild mit `requestAnimationFrame`-Haken, auch im
  sichtbaren Fenster und in Firefox (dort ohne CDP-Kennzahlen). Je Lauf ein Foto der Rennfläche ansehen; im sichtbaren
  Chromium zeichnet `--use-angle=vulkan` die Rennfläche nicht. `--vorab '<js>'` setzt Schalter vor dem Laden (Varianten
  ohne neuen Build). Builds vor d07b451b kennen `feld=` nicht.
- **Ports:** ab 6150 (`rennen.mjs`: ab 6290) (`--port`); 5180 gehört dem Dev-Server.
