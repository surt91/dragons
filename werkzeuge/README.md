# Werkzeuge

Regeln: [`CLAUDE.md`](CLAUDE.md). Jeder Unterordner hat eine eigene README mit seinem Verfahren.

## Ist der Server an? (`server-status.sh`)

`werkzeuge/server-status.sh` prüft SSH und Bildserver in einem Aufruf und nennt die Last. Rückgabe 0: beides erreichbar. Der Server ist nicht immer eingeschaltet. Antwortet er nicht (Vorgabe des Auftraggebers, 2026-11-15):

- **Prüfungen und Rechnen fallen auf lokal zurück.** `abschluss.sh` tut das von selbst. Langzeit-Proben laufen lokal mit weniger Seeds; das steht dann im Ergebnis.
- **Bilderzeugung hat keinen lokalen Ersatz:** den Auftraggeber bitten, den Server einzuschalten, und nie eine externe Bild-API nehmen.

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

Die Browser-Prüfungen der App am Ende einer Arbeit, in einem Befehl:

```bash
werkzeuge/abschluss.sh                          # die Prüfungen: Build, Durchspieltest, Oberflächenprüfung mit Kontrast
werkzeuge/abschluss.sh --mit-aufnahmen          # dazu Aufnahmen aller Räume, der Demo und Fotos des Durchspieltests
werkzeuge/abschluss.sh --nur durchspiel         # nur einzelne Schritte (durchspiel, oberflaeche, raeume, demo)
werkzeuge/abschluss.sh --nacheinander           # Schritte nacheinander statt gleichzeitig
werkzeuge/abschluss.sh --lokal                  # auf diesem Rechner statt auf dem Server
werkzeuge/abschluss.sh --nur-server             # nur auf dem Server; Abbruch (Rückgabe 3), wenn er aus ist
```

- Bilder nur zum Ansehen (alle Räume, Demo, Vergleichsbögen) entstehen nur auf Anforderung des Auftraggebers; was eine Prüfung braucht, darf entstehen. (Auftraggeber, 2026-11-15.) Darum laufen standardmäßig nur die Prüfungen; die Aufnahmen der Räume (alle Räume in allen Ständen, etwa elf Minuten) und der Demo kommen nur mit `--mit-aufnahmen` oder `--nur raeume,demo`. Die Fotos der Oberflächenprüfung entstehen immer, die Prüfung braucht sie (Kontrast, Beleg der Befunde).
- Geprüft wird der **letzte Commit** (`git archive`, mit `--stand <commit>` ein anderer), nicht der Arbeitsbaum. Er kommt nach `/tmp/drachen/abschluss-<n>` auf dem Server; `node_modules` bleiben dort liegen, `npm ci` läuft nur bei geändertem `package-lock.json`.
- Dort baut `packages/app/werkzeuge/abschluss-lauf.sh` die App und fährt die Prüfungen mit `GRAFIK=gpu`. Ohne nutzbare Grafikkarte bricht der Lauf ab, statt langsam mit Software-Rendering zu prüfen.
- Bilder und Prüfberichte kommen nach `packages/app/screenshots/{fenster,durchspiel,raeume,demo}/` (die letzten drei nur mit Aufnahmen) und in die Übersicht `screenshots/index.html`; der Bericht (grün/rot je Prüfung, Fehlschläge, Dauer, WebGL-Renderer) steht auf der Standardausgabe und in `screenshots/abschluss/bericht.txt`, die Protokolle daneben. Rückgabe 0 nur, wenn alles grün ist.
- **Ist der Server nicht erreichbar, läuft derselbe Lauf von selbst lokal** (am selben Commit, Kopie unter `/tmp/dg-abschluss-<n>`, Grafik nach `cdp.mjs`: Grafikkarte, sonst SwiftShader mit Meldung). Am Anfang der Ausgabe und in der ersten Zeile des Berichts steht dann „Rechenserver nicht erreichbar – Lauf lokal“. Die Rückgabe hängt nur an den Prüfungen, nicht am Ort. `--nur-server` erzwingt den Server.

Fallen:

- **Mehrere Läufe zugleich:** Jeder Lauf bekommt einen eigenen Platz mit eigenem Ordner (`/tmp/drachen/abschluss-<n>`, lokal `/tmp/dg-abschluss-<n>`) und eigenem Portbereich. Auf dem Server gibt es zwei Plätze, lokal einen (`PLAETZE_SERVER`, `PLAETZE_LOKAL`). Sind alle belegt, wartet der Lauf auf einen freien Platz, statt abzubrechen (`ABSCHLUSS_WARTEN`, Sekunden; danach Rückgabe 4).
- **Ports:** Die Prüfungen nutzen auf dem Server einen eigenen Bereich (`PORT_BASIS`, siehe `abschluss-lauf.sh`). Ist ein Port belegt, bricht die Prüfung ab, statt still gegen einen alten Server zu prüfen.
- **Aufräumen:** Browser, Vite-Server und Profile enden mit dem Lauf, auch bei Strg+C (die Verbindung läuft mit Terminal, der Abbruch kommt dort als Signal an). Nach einem harten Abbruch der Verbindung mit `ps` nach `drachen-cdp-` und `vite` sehen.
- **Gleichzeitig:** Die Schritte laufen auf eigenen Ports gleichzeitig; gemessen dauerte keiner länger als allein. Sie teilen sich die Grafikkarte mit dem Bildserver: erzeugt er gerade (`server-status.sh`), mit `--nacheinander` prüfen.
- **Die Oberflächenprüfung ist rot**, sobald sie einen neuen Befund hat (angeschnittene Zeile, Linie durch Schrift …). Gewollte Abweichungen stehen mit Grund und Datum in `ERWARTET` in `packages/app/werkzeuge/oberflaeche.mjs` und zählen nicht; tritt einer nicht mehr auf, steht ein „Hinweis:“ im Bericht – dann den Eintrag löschen. Offene Befunde stehen in `design/beobachtungen/` (meist `oberflaeche-und-texte.md`).
