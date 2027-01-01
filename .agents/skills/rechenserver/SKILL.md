---
name: rechenserver
description: Den Rechenserver im Heimnetz nutzen – für rechenintensive Läufe (Langzeit-Proben, viele Seeds) und für die Bilderzeugung über den lokalen Bildserver. Lesen, bevor ein Bild erzeugt, eine Langzeit-Probe gestartet oder der Server per SSH angesprochen wird, und wenn der Server nicht antwortet.
---

# Rechenserver

Ein Rechner im Heimnetz des Auftraggebers dient zwei Zwecken: Er erzeugt die Bilder der lokalen Pipeline (Panoramen, Kachel-Abschnitte, In-situ-Raumumbauten, Batch-Serien), und er rechnet, was lokal zu lange dauert. Adressen stehen nur in der `.env` im Projektwurzelverzeichnis (`RECHEN_HOST` für SSH, `COMFY_URL` für den Bildserver), nie im Code, in Doku oder in Berichten.

## Erst prüfen, ob er läuft

Der Server ist **nicht immer eingeschaltet**. Vor der ersten Nutzung in einer Sitzung prüfen:

```bash
werkzeuge/server-status.sh
```

Es meldet SSH (Rechnen) und Bildserver getrennt, dazu die Last; Rückgabe 0 heißt beides erreichbar.

Antwortet er nicht, kommt es auf den Zweck an (Vorgabe des Auftraggebers, 2026-11-15):

- **Prüfungen und Rechnen fallen auf lokal zurück.** `werkzeuge/abschluss.sh` läuft dann von selbst lokal und sagt das am Anfang und im Bericht. Langzeit-Proben laufen lokal mit weniger Seeds; das im Ergebnis vermerken.
- **Bilderzeugung (lokale Pipeline) hat keinen lokalen Ersatz.** Für Panoramen, Kachel-Abschnitte, pixelgenaue In-situ-Raumumbauten und Batch-Serien den Auftraggeber bitten, den Server einzuschalten, und sagen, wofür er gebraucht wird.
- **Nano Banana als freigegebene Bildquelle (Auftraggeber, 2026-11-22 / 2026-12-08):** Für Abenteuer-Szenenbilder, Minispiel-Kulissen, Porträts sowie freigestellte Einzelobjekte, Figuren, Requisiten, Horte, Pokale, Schaustücke/Fundstücke und UI-Elemente (mit nativer RGBA-Transparenz) wird `image-generator` (Nano Banana 3 in Antigravity) eingesetzt; Details zu Alpha-Prüfung, Zuschnitt/WebP und Herkunfts-JSON stehen im Skill `bilder-erzeugen`.
- **Nie eine andere externe Bild-API (z. B. OpenAI) ohne Rückfrage nehmen.**
- In der Zwischenzeit weiterarbeiten, was ohne ihn geht. Als Unteragent: das Fehlen im Bericht nennen statt zu warten.
- Läuft der Rechner, aber nur der Bildserver antwortet nicht, ebenfalls fragen. Dienste dort nicht selbst starten, beenden oder umkonfigurieren.

## Rechnen

`werkzeuge/entfernt.sh -- <befehl>` kopiert den Arbeitsstand auf den Server und führt den Befehl dort aus. Verfahren und Fallen: `werkzeuge/README.md`.

- Lohnt sich für die Langzeit-Probe des Kerns und andere Läufe über Minuten. Die Testsuite und die Typprüfung laufen lokal schneller.
- Kopiert wird der Arbeitsbaum, nicht ein Commit. Für einen Vergleich mit einem älteren Stand einen `git worktree` anlegen und mit eigenem `--name` starten.
- Nicht alle Kerne belegen: Der Server erzeugt nebenher Bilder, und es laufen dort fremde Aufgaben. Parallelität begrenzen.

## Browser-Prüfungen

`werkzeuge/abschluss.sh` fährt die Abschlussprüfung (Build, Durchspieltest, Oberflächenprüfung mit Kontrast; Playwright-Tests in `packages/app/pruefung/`, Chromium) am letzten Commit auf dem Server mit Grafikkarte und holt Bilder und Bericht zurück. Einzelne Schritte mit `--nur`, Firefox am Ende einer Roadmap-Phase mit `--firefox`. Ist der Server aus, läuft es lokal weiter; `--lokal` erzwingt den lokalen Lauf, `--nur-server` den Server. Verfahren und Fallen: `werkzeuge/README.md`.

- Die Browser von Playwright liegen auf dem Server unter `/tmp/drachen/ms-playwright` (beide Plätze teilen sie); der Lauf lädt fehlende selbst. Nichts davon gehört in den Nutzer-Cache des Servers.

- Einmal am Ende einer Arbeit, im Hintergrund (App-Regel 11, Ablauf im Skill `abschnitt-abschliessen`); während der Arbeit nur gezielte Aufnahmen.
- Bilder nur zum Ansehen (alle Räume, Demo, Vergleichsbögen) entstehen nur auf Anforderung des Auftraggebers; was eine Prüfung braucht, darf entstehen. Aufnahmen der Räume und der Demo also nur mit `--mit-aufnahmen` oder `--nur raeume,demo`, wenn er sie anfordert.
- Die Schritte laufen gleichzeitig und teilen sich die Grafikkarte mit dem Bildserver. Bilderzeugung und Prüfläufe dürfen nebeneinander laufen (Auftraggeber, 2026-11-16: Das Bildmodell belegt seinen Speicher ohnehin dauernd, das Tempo leidet kaum); die Zahl der Worker richtet sich nach dem freien Grafikspeicher.

## Bilder

Der Bildserver ist ein ComfyUI. Client und Verfahren: `werkzeuge/comfyui/README.md`; je Bildart die README des Ordners (`werkzeuge/raeume/`, `werkzeuge/teile/`, `werkzeuge/stile/`).

- Bilder des lokalen Bildservers entstehen über die Werkzeuge in `werkzeuge/`, als Auftrag in deren Tabellen, nicht über lose Aufrufe.
- Rohbilder und Kandidaten bleiben außerhalb von Git; jedes gelieferte Bild bekommt seine Herkunft daneben.
- Die Grafikkarte bearbeitet einen Auftrag nach dem anderen. Erzeugen mehrere Sitzungen gleichzeitig, dauert jede länger; Zeitgrenzen großzügig wählen.

## Umgang mit dem Server

- Dort nur unter `/tmp/drachen/` schreiben. Ausnahmen für Gewichte: `~/drachen-sprachmodelle` (Sprachmodelle, Auftraggeber, 2026-12-27) und die Modellordner von ComfyUI unter `~/ComfyUI/models/` (Auftraggeber, 2027-01-01), sonst nichts. Dort nur ergänzen, nichts überschreiben oder löschen. Nichts installieren, nichts außerhalb davon ändern oder löschen, kein `sudo`.
- `/tmp` hat ein Kontingent von rund 25 GB für alle Prozesse zusammen, auch für ComfyUI. Vor großen Downloads `df -h /tmp` ansehen; Ablauf der Sprachaufnahmen: Skill `sprachaufnahmen`.
- Sonst liegt auf dem Server nichts Dauerhaftes: `/tmp` ist nach einem Neustart leer. Ergebnisse, die bleiben sollen, zurückholen.
- Geheimnisse und die `.env` werden nicht kopiert.
