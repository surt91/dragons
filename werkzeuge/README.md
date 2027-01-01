# Werkzeuge

Regeln: [`AGENTS.md`](AGENTS.md). Jeder Unterordner hat eine eigene README mit seinem Verfahren.

## Ist der Server an? (`server-status.sh`)

`werkzeuge/server-status.sh` prüft SSH und Bildserver in einem Aufruf und nennt die Last. Rückgabe 0: beides erreichbar. Der Server ist nicht immer eingeschaltet. Antwortet er nicht (Vorgabe des Auftraggebers, 2026-11-15):

- **Prüfungen und Rechnen fallen auf lokal zurück.** `abschluss.sh` tut das von selbst. Langzeit-Proben laufen lokal mit weniger Seeds; das steht dann im Ergebnis.
- **Bilderzeugung über die lokale Pipeline** (Panoramen, Kachel-Abschnitte, pixelgenaue In-situ-Raumumbauten, Batch-Serien) hat keinen lokalen Ersatz: den Auftraggeber bitten, den Server einzuschalten. Für freigestellte Einzelobjekte/Figuren (mit nativer RGBA-Transparenz), Porträts, Abenteuer-Szenenbilder und Minispiel-Kulissen siehe Skill `bilder-erzeugen` (Nano Banana 3 über `image-generator`); keine anderen externen Bild-APIs ohne Rückfrage.

## Serien über Nano Banana (`nano_banana.py`)

`python3 werkzeuge/nano_banana.py design/grafik/bilder-offen.md --aus input/offen` arbeitet die Liste [Offene Bilder](../design/grafik/bilder-offen.md) über `agy -p` ab. Regeln, Kontingent und Prüfung: Skill `bilder-erzeugen`. Drachen in der Zeichnung des Spiels als Referenz für Prompts: `node werkzeuge/drachen_referenzen.mjs` (schreibt nach `input/referenzen/`).

## Siegel der Rivalen (`siegel/`)

`werkzeuge/siegel/siegel.py` malt die Wachssiegel der Rivalen über den lokalen Bildserver; die Aufträge stehen als Tabelle im Skript. Verfahren: [`siegel/README.md`](siegel/README.md).

## Sprachaufnahmen (`stimmen/`)

`werkzeuge/stimmen/stimmen.sh <auftrag.json> <zielordner>` entwirft Stimmen und spricht Texte mit Qwen3-TTS auf dem Rechenserver, ohne die Bilderzeugung zu stören. Verfahren und Fallen: [`stimmen/README.md`](stimmen/README.md), Ablauf: Skill `sprachaufnahmen`.

## Abenteuer im Überblick (`abenteuer/`)

`npm run abenteuer:wege` zeichnet das Diagramm der Abenteuer neu, `npm run abenteuer:drehbuch` schreibt alle Szenen zum Durchlesen. Verfahren: [`abenteuer/README.md`](abenteuer/README.md).

## Leistung messen (`leistung/`)

`node werkzeuge/leistung/messen.mjs` fährt feste Szenen im Browser (CPU-Profil, Spur, Grafikspeicher, Netz), das Bundle und mit `--nur kern` die langsamsten Tests und die Langzeit-Probe unter `--cpu-prof`; Kennzahlen als JSON und Tabelle in `werkzeuge/leistung/ergebnis/`. Verfahren, Vorher/Nachher und Fallen: [`leistung/README.md`](leistung/README.md).

## Rechnen auf dem Server (`entfernt.sh`)

Für rechenintensive Läufe, vor allem die Langzeit-Probe des Kerns mit vielen Seeds. Die normale Testsuite läuft lokal schneller, als das Kopieren dauert. Ist der Server aus, läuft derselbe Befehl lokal, mit weniger Seeds und weniger `--parallel`; im Ergebnis vermerken, dass es ein lokaler, kleinerer Lauf war.

```bash
werkzeuge/entfernt.sh -- node packages/kern/werkzeuge/langzeit-probe.ts --alle --seeds 24 --jahre 15 --parallel 24
```

- Kopiert den Arbeitsstand per `rsync` nach `/tmp/drachen/<ordner>` auf dem Server (ohne `.git`, `node_modules`, `.env`, Aufnahmen und `prototypen/`), richtet dort bei geändertem `package-lock.json` die Pakete ein und führt den Befehl mit niedriger Priorität aus. Die Ausgabe erscheint lokal.
- Adresse: `RECHEN_HOST` in der Umgebung oder in der `.env` im Projektwurzelverzeichnis. Der Zugang läuft über SSH mit Schlüssel, ohne Passwortabfrage.
- `--name <ordner>` trennt gleichzeitige Läufe, etwa „vorher“ und „nachher“ einer Balance-Änderung. Ohne den Schalter teilen sich alle Läufe den Ordner `stand`.

Fallen:

- **Kopiert wird der Arbeitsbaum, nicht ein Commit.** Arbeitet gerade jemand anderes im selben Baum, läuft dessen halber Stand mit. Für einen Vergleich „vorher“ erst den alten Stand in einen eigenen Ordner auschecken (`git worktree`) und das Skript von dort starten.
- **Der Server erzeugt auch die Bilder.** Die Proben brauchen nur Prozessorkerne; trotzdem nicht alle Kerne belegen (`--parallel`), solange Bilder entstehen.
- **`/tmp` liegt dort im Arbeitsspeicher** und ist nach einem Neustart leer. Der erste Lauf danach dauert wegen `npm ci` etwa zwei Minuten.
- **Ergebnisdateien** (`--json <datei>`) bleiben auf dem Server; mit `scp` holen oder die Ausgabe lokal umleiten.
- Browser-Prüfungen laufen nicht über `entfernt.sh` (der Abgleich löscht den Build), sondern über `abschluss.sh`.

## Abschlussprüfung im Browser (`abschluss.sh`)

Die Browser-Prüfungen der App am Ende einer Arbeit, in einem Befehl. Die Prüfungen sind Playwright-Tests
(`packages/app/pruefung/`, Konfiguration `packages/app/playwright.config.ts`): der Durchspieltest in mehreren unabhängigen
Tests (das Spieljahr als ein Ablauf in Schritten), die Oberflächenprüfung als ein Test je Fenster oder Zustand. Sie laufen
parallel auf mehreren Workern.

```bash
werkzeuge/abschluss.sh                          # die Prüfungen: Build, Durchspieltest, Oberflächenprüfung mit Kontrast
werkzeuge/abschluss.sh --mit-aufnahmen          # dazu Aufnahmen aller Räume, der Demo und Fotos des Durchspieltests
werkzeuge/abschluss.sh --nur durchspiel         # nur einzelne Schritte (durchspiel, oberflaeche, raeume, demo)
werkzeuge/abschluss.sh --nacheinander           # ein Worker, Schritte nacheinander (schont die Grafikkarte)
werkzeuge/abschluss.sh --firefox                # mit Firefox statt Chromium (Kontrolle am Ende einer Roadmap-Phase)
werkzeuge/abschluss.sh --lokal                  # auf diesem Rechner statt auf dem Server
werkzeuge/abschluss.sh --nur-server             # nur auf dem Server; Abbruch (Rückgabe 3), wenn er aus ist
```

Einzelne Tests während der Arbeit, im Paket `packages/app` (baut die App selbst, oder `AUSGABE=<gebaute App>`):

```bash
npx playwright test oberflaeche -g 36-anschlagbrett   # ein Fenster der Oberflächenprüfung
npx playwright test durchspiel -g Zucht               # ein Test des Durchspieltests
npx playwright test --grep @rauch                     # der Rauchtest der CI (Tests mit dem Tag @rauch)
AUFNAHMEN=1 npx playwright test durchspiel            # mit Fotos zum Ansehen (screenshots/durchspiel/)
npx playwright show-report screenshots/playwright/bericht   # Bericht mit Spuren (Trace) der Fehlschläge
```

Umgebung (`packages/app/pruefung/umgebung.ts`): `BROWSER` (`chromium` oder `firefox`), `GRAFIK` (`auto`, `gpu`,
`swiftshader`), `PORT`, `WORKERS`, `ERGEBNIS` (Ordner für Bilder und Berichte, Standard `packages/app/screenshots`),
`AUFNAHMEN=1`.

- Bilder nur zum Ansehen (alle Räume, Demo, Vergleichsbögen) entstehen nur auf Anforderung des Auftraggebers; was eine Prüfung braucht, darf entstehen. (Auftraggeber, 2026-11-15.) Darum laufen standardmäßig nur die Prüfungen; die Aufnahmen der Räume (alle Räume in allen Ständen, etwa elf Minuten) und der Demo kommen nur mit `--mit-aufnahmen` oder `--nur raeume,demo`. Die Fotos der Oberflächenprüfung entstehen immer, die Prüfung braucht sie (Kontrast, Beleg der Befunde).
- Geprüft wird der **letzte Commit** (`git archive`, mit `--stand <commit>` ein anderer), nicht der Arbeitsbaum. Er kommt nach `/tmp/drachen/abschluss-<n>` auf dem Server; `node_modules` bleiben dort liegen, `npm ci` läuft nur bei geändertem `package-lock.json`.
- Dort baut `packages/app/werkzeuge/abschluss-lauf.sh` die App und fährt die Prüfungen mit `GRAFIK=gpu`: Chromium im neuen Headless-Modus (Kanal `chromium`, nicht die Headless-Shell) mit Vulkan über ANGLE. Die Einrichtung der Tests liest den WebGL-Renderer aus und schreibt ihn in den Bericht; meldet er Software, bricht der Lauf ab, statt langsam mit Software-Rendering zu prüfen. Die Browser von Playwright liegen dort unter `/tmp/drachen/ms-playwright` (fehlende lädt der Lauf; nach einem Neustart des Servers einmal einige Minuten).
- Bilder und Prüfberichte kommen nach `packages/app/screenshots/{fenster,durchspiel,raeume,demo}/` (die letzten drei nur mit Aufnahmen) und in die Übersicht `screenshots/index.html`; der Bericht (grün/rot je Test, Befunde, Dauer, WebGL-Renderer) steht auf der Standardausgabe und in `screenshots/abschluss/bericht.txt`, die Protokolle daneben. Prüfbilder und Spuren der Fehlschläge liegen unter `screenshots/playwright/` (`npx playwright show-report`). Rückgabe 0 nur, wenn alles grün ist.
- **Ist der Grafikspeicher des Servers knapp, läuft der Lauf ebenfalls lokal** (weniger frei als Reserve und zwei Worker, `ABSCHLUSS_GRAFIK_MB`; das passiert, wenn Bilderzeugung, Messungen und Prüfläufe zugleich laufen). `--nur-server` erzwingt den Server. Vorher bittet das Skript den Bildserver, sein Modell zu entladen, wenn dessen Warteschlange leer ist (`/free`; ohne das hält er untätig rund 12 GB fest und der Server gälte fast immer als knapp). Das nächste Bild lädt das Modell von selbst wieder, nur etwas langsamer.
- **Ist der Server nicht erreichbar, läuft derselbe Lauf von selbst lokal** (am selben Commit, Kopie unter `/var/tmp/dg-abschluss-<n>`, anderer Ordner mit `ABSCHLUSS_ORDNER`, höchstens vier Worker, Grafik `auto`: Grafikkarte, sonst SwiftShader mit Meldung; Browser im Playwright-Cache des Nutzers). Am Anfang der Ausgabe und in der ersten Zeile des Berichts steht dann „Rechenserver nicht erreichbar – Lauf lokal“. Die Rückgabe hängt nur an den Prüfungen, nicht am Ort. `--nur-server` erzwingt den Server.

Fallen:

- **Mehrere Läufe zugleich:** Jeder Lauf bekommt einen eigenen Platz mit eigenem Ordner (`/tmp/drachen/abschluss-<n>`, lokal `/var/tmp/dg-abschluss-<n>`) und eigenem Portbereich. Auf dem Server gibt es zwei Plätze, lokal einen (`PLAETZE_SERVER`, `PLAETZE_LOKAL`). Sind alle belegt, wartet der Lauf auf einen freien Platz, statt abzubrechen (`ABSCHLUSS_WARTEN`, Sekunden; danach Rückgabe 4).
- **Ports:** Die Prüfungen nutzen einen eigenen Bereich (`PORT_BASIS`, siehe `abschluss-lauf.sh`). Ist ein Port belegt, bricht die Prüfung ab (Playwright: `reuseExistingServer: false`), statt still gegen einen alten Server zu prüfen.
- **Aufräumen:** Browser, Vite-Server und Profile enden mit dem Lauf, auch bei Strg+C oder TERM (die Verbindung läuft mit Terminal, der Abbruch kommt dort als Signal an). Die Profile der Browser liegen im Temp-Ordner des Laufs (`<ergebnis>/tmp`); nach einem harten Abbruch der Verbindung mit `ps` nach `abschluss-` und `vite` sehen.
- **Gleichzeitig:** Die Tests verteilen sich auf Worker: die Hälfte der Kerne, höchstens acht, und auf einer NVIDIA-Karte nicht mehr, als der freie Grafikspeicher trägt (`worker_zahl` in `abschluss-lauf.sh`; `WORKERS` setzt die Zahl fest). Der Bericht nennt Worker und freien Speicher. Grund: Der Bildserver hält sein Modell im Grafikspeicher; reicht der Rest nicht, stürzt der GPU-Prozess der Browser ab und sie zeichnen ohne WebGL weiter – die Tests werden dann rot mit „Grafikkarte verloren“. Erzeugt der Bildserver gerade (`server-status.sh`), mit `--nacheinander` prüfen.
- **Fehlersuche in der Grafik:** `BROWSER_PROTOKOLL=1 DEBUG=pw:browser npx playwright test …` schreibt das Protokoll von Chromium in die Ausgabe (GPU-Abstürze, Vulkan-Fehler). Der Bericht nennt je Test verlorene WebGL-Kontexte und Meldungen der Grafik.
- **Nie gegen die Uhr:** Die Tests warten auf `data-…`-Haken und Zustände (`data-vorladen`, `data-raum`, `data-bereit`, `data-bild`, `data-angehalten` …); wo eine Verzögerung der App selbst zu prüfen ist (Erklärzettel), steuert der Test die Uhr der Seite (Playwright `clock`). Zeitgrenzen sind nur Notbremsen und wachsen mit Software-Rendering.
- **Die Oberflächenprüfung ist rot**, sobald sie einen neuen Befund hat (angeschnittene Zeile, Linie durch Schrift, Kontrast unter 4,5 : 1 …). Gewollte Abweichungen stehen mit Grund und Datum in `ERWARTET` in `packages/app/pruefung/oberflaeche/fenster.ts` und zählen nicht; tritt einer nicht mehr auf, steht ein „Hinweis:“ im Bericht – dann den Eintrag löschen. Offene Befunde stehen in `design/beobachtungen/` (meist `oberflaeche-und-texte.md`).
- **Firefox** (`--firefox`) prüft dieselben Tests; Abweichungen, die echte Unterschiede im Spiel zeigen, kommen nach `design/beobachtungen/`. WebKit wird nie eingerichtet.
- **CI:** Der Job `browser` in `.github/workflows/ci.yml` fährt nach Pushes auf `develop` und `main` nur den Rauchtest (Tests mit dem Tag `@rauch` im Durchspieltest) mit Chromium und SwiftShader. Alles Übrige prüft nur die Abschlussprüfung; was zum Rauchtest gehört, steht am Kopf von `packages/app/pruefung/durchspiel.pw.ts`.
- **Release:** `.github/workflows/release.yml` macht aus einem Merge auf `main` ein Release ([ADR 0057](../design/entscheidungen/0057-zweige-und-releases-ab-1-0.md)); Nummer und Änderungsliste kommen aus `werkzeuge/release/release.mjs` (`pruefe`, `aenderungen`).
