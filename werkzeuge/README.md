# Werkzeuge

Regeln: [`CLAUDE.md`](CLAUDE.md). Jeder Unterordner hat eine eigene README mit seinem Verfahren.

## Ist der Server an? (`server-status.sh`)

`werkzeuge/server-status.sh` prüft SSH und Bildserver in einem Aufruf und nennt die Last. Rückgabe 0: beides erreichbar. Der Server ist nicht immer eingeschaltet; antwortet er nicht, den Auftraggeber bitten, ihn einzuschalten.

## Rechnen auf dem Server (`entfernt.sh`)

Für rechenintensive Läufe, vor allem die Langzeit-Probe des Kerns mit vielen Seeds. Die normale Testsuite läuft lokal schneller, als das Kopieren dauert.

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
- Browser-Prüfungen (Aufnahmen, Durchspieltest) laufen dort nicht.
