---
name: abschnitt-abschliessen
description: Schließt einen Abschnitt (Feature, Block der Roadmap oder Taskliste) ab – Zweige der Unteragenten zusammenführen, Tests und Typprüfung, Abschlussprüfung, Push, Aufräumen, stand.md nachziehen. Lesen, bevor Zweige zusammengeführt werden, die Abschlussprüfung läuft oder gepusht wird.
---

# Abschnitt abschließen

Für die Hauptsitzung. Unteragenten mergen nicht, fahren keine volle Abschlussprüfung und pushen nie. Ausgaben kurz halten (`| tail -20`), die volle Ausgabe nur holen, wenn etwas rot ist.

## 1. Zweige zusammenführen (falls Unteragenten in Worktrees gearbeitet haben)

1. `git status` prüfen; nur eigene Pfade nennen, nie `git add -A` (andere Sitzungen arbeiten im selben Arbeitsbaum).
2. Je Zweig: Bericht des Agenten gegen den Diff prüfen (`git diff --stat develop...<zweig>`, dann gezielt), `npm test` und `npm run typecheck` im Worktree oder nach dem Merge.
3. Zweig für Zweig mit `git merge --no-ff <zweig>` auf `develop`. Die Dateien in `design/beobachtungen/` haben einen union-Merge: danach auf doppelte Zeilen sehen.
4. Bei einem Konflikt: `git merge --abort` und den Agenten `develop` in seinen Zweig führen lassen (per Nachricht an den laufenden Agenten), nicht selbst auflösen.

## 2. Prüfen

1. `npm test 2>&1 | tail -20` und `npm run typecheck 2>&1 | tail -5` an `develop`. Dazu die veröffentlichte Fassung: `npm run -w packages/app build:release 2>&1 | tail -20` muss „Release-Prüfung: in Ordnung“ melden (sonst fällt es erst in der CI auf, etwa bei neuen Dateien in `packages/app/public`). Eine neue Datei nur dann in `werkzeuge/release/build-pruefen.mjs` erlauben, wenn das Spiel sie wirklich braucht.
2. Sichtbares gezielt am Bildschirmfoto ansehen (Regel 5), nicht nur erzeugen.
3. **Abschlussprüfung genau einmal je Abschnitt**, an `develop` nach dem Zusammenführen aller Zweige der Runde ([App-Regel 11](../../../packages/app/AGENTS.md)): `./werkzeuge/abschluss.sh` (ohne `--lokal`; nimmt den Commit, nicht den Arbeitsbaum). Der Lauf dauert Minuten: im Hintergrund starten; er meldet sein Ende selbst. Bis dahin anderes tun, nicht nachsehen oder warten. Das Protokoll einmal am Ende gekürzt lesen. Eine eigene Überwachung nur für Läufe, die die Umgebung nicht selbst verfolgt (etwa abgekoppelt auf dem Rechenserver). Ist der Bildserver untätig, entlädt das Skript sein Modell und nimmt den Rechenserver ([Skill `rechenserver`](../rechenserver/SKILL.md)).
4. Gewollte Abweichungen stehen in `ERWARTET` (`packages/app/pruefung/oberflaeche/fenster.ts`) und machen nicht rot; Rot heißt etwas Neues. Rotes gezielt wiederholen (`--nur …`), keine Warteschleifen; echte Fehler beheben, committen, nur das Betroffene erneut prüfen. Meldet die Prüfung einen erwarteten Befund als verschwunden, den Eintrag löschen.
5. Am Ende einer Roadmap-Phase zusätzlich `./werkzeuge/abschluss.sh --firefox`.

## 3. Pushen und aufräumen

1. Pushen (`git push origin develop`), wenn Tests, Typprüfung, Release-Build und Abschlussprüfung grün und gefundene Probleme behoben sind. Halbfertiges wird nicht gepusht.
   Ein Release (Pull-Request nach `main`) läuft nach [ADR 0057](../../../design/entscheidungen/0057-zweige-und-releases-ab-1-0.md#ein-release-machen); zusammengeführt wird nur auf Entscheidung des Auftraggebers.
2. Worktrees und Zweige der Agenten entfernen: `git worktree remove <pfad>`, `git branch -d <zweig>`.
3. Auf dem Rechenserver unter `/tmp/drachen/` nichts liegen lassen, was nicht mehr gebraucht wird.

## 4. Dokumente nachziehen

1. Taskliste: Tasks abhaken; ist ein Block fertig, im Index vermerken; ist alles erledigt, die Liste löschen.
2. Offenes nach `design/beobachtungen/` (Datei des Themas), Entscheidungen in ein ADR. Ändert ein neues ADR ein älteres: im alten ADR die Kopfzeile `- Geändert durch:` und in `design/entscheidungen/README.md` die Statusspalte („geändert durch MMMM“) nachziehen; alte ADRs sonst nicht umschreiben.
3. **Doku-Abgleich:** Was der Abschnitt (oder sein ADR) streicht, umbenennt oder ändert, in `design/systeme/`, `design/oberflaeche/`, `design/figuren/`, den Paket-READMEs, den `AGENTS.md` und den Code-Kommentaren suchen (`grep -rn` nach den alten Begriffen und Bezeichnern) und nachziehen. Beobachtungen des Themas, die der Abschnitt erledigt oder überholt, ins Archiv. Veraltete Doku führt jede spätere Sitzung in die Irre.
4. `design/stand.md` nach den Regeln für Arbeitsdokumente in `AGENTS.md`: Eintrag unter „Gerade in Arbeit“ streichen, „Hier weitermachen“ aktualisieren, Erledigtes löschen statt aufzählen. Unter 4 KB bleiben (`wc -c design/stand.md`).
5. Als `docs: …` committen und mit pushen.
