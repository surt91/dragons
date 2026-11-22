# Drachengestüt – Anleitung für die Arbeit am Code

Kurz und dauerhaft gültig. Zahlen, Stände und Listen stehen nicht hier, sondern im Code und in `design/`.

## Aufbau

- `packages/kern`: Spielregeln als reine Funktionen, ohne DOM. Kennt die anderen Pakete nicht.
- `packages/darstellung`: zeichnet Drachen und Eier. Kennt den Kern, nicht die App.
- `packages/app`: Oberfläche. Nutzt Kern und Darstellung nur über den Paketeingang (`@drachen/…`).
- `werkzeuge/`: erzeugt alle Bilder, die das Spiel ausliefert. `prototypen/` ist Archiv und Beleg.
- `design/`: Konzept, Entscheidungen (ADRs), Roadmap, Beobachtungen. Wo die Arbeit gerade steht und was als Nächstes kommt: `design/stand.md` – beim Einstieg zuerst lesen, nach jedem Abschnitt aktualisieren.

Jedes Paket hat eine eigene `AGENTS.md` mit seinen Regeln. Lies sie, bevor du dort etwas änderst.

## Regeln für alles

1. **Eine Wahrheit je Sache.** Zahlen und Kataloge stehen an genau einer Stelle im Code. Doku verweist darauf und wiederholt sie nicht.
2. **Vollständigkeit erzwingt der Compiler.** Wer eine Aufzählung erweitert (Art, Disziplin, Raum, Fenster …), soll an jeder betroffenen Stelle einen Typfehler bekommen. Kein stiller Rückfall auf einen Standardwert.
3. **Neues kommt als Daten, wo es geht.** Erst prüfen, ob ein Eintrag in einer Tabelle reicht, bevor eine neue Fallunterscheidung entsteht.
4. **Umbauen nur mit Anlass.** Refactoring geschieht dort, wo das nächste Feature hinmuss, und nur so weit, wie es dieses Feature leichter macht.
5. **Fertig heißt geprüft.** `npm test` und `npm run typecheck` laufen durch. Sichtbares wird am Bildschirmfoto angesehen, nicht nur erzeugt.
6. **Offenes gehört in `design/beobachtungen/` (Datei des Themas)**, Entscheidungen in ein ADR. Nicht nur in den Bericht.
7. **Ins Repo kommt nur, was Spiel oder Pipeline brauchen.** Keine Belegfotos, Zwischenstände oder Rohbilder. Vor dem Einchecken großer Dateien die Größe prüfen.

## Arbeitsweise

- Sprache: Deutsch, auch Bezeichner, Kommentare und Commits; echte Umlaute in Texten.
- Commits: klein, thematisch getrennt, im Stil deutscher Conventional Commits (`feat(kern): …`, `docs: …`), regelmäßig nach jedem abgeschlossenen, geprüften Schritt ohne Rückfrage direkt auf `main` (vorher `git status` prüfen; nur eigene Pfade ausdrücklich nennen, nie `git add -A`, da andere Sitzungen im selben Arbeitsbaum arbeiten können). Wird eine `Co-Authored-By`-Zeile gesetzt, unterschreibt jeder Agent mit seinem eigenen Modell (Unteragenten bekommen kein Modell der Hauptsitzung vorgeschrieben). Gepusht wird nach jedem abgeschlossenen Abschnitt (ein Feature oder Block der Roadmap, etwa eine Disziplin), wenn Tests, Typprüfung und Abschlussprüfung durch und gefundene Probleme behoben sind. Am Ende einer Roadmap-Phase kommt vorher der Firefox-Lauf dazu. Halbfertiges wird nicht gepusht. Unteragenten pushen nie.
- Wiederaufsetzbarkeit bei langen/parallelen Sitzungen (Quota- und Sitzungsschutz): Nach jedem abgeschlossenen, geprüften Teilblock sofort committen und `design/stand.md` knapp nachziehen, statt mehrere Blöcke anzusammeln. Höchstens ein bis zwei parallele Blöcke (oder sequenziell), um Quota und Konflikte zu schonen; laufende Blöcke samt Dateibereich führt die Hauptsitzung in `design/stand.md` unter „Gerade in Arbeit“ und streicht jeden Eintrag sofort nach dem Commit – so kann jede Folgesitzung nach einer Pause nahtlos weitermachen.
- Cross-Model-Review vor dem Push: Größere Features, Refactorings und Subagenten-Blöcke werden vor dem Push rein lesend von einem anderen Modell geprüft (Gemini-Änderungen durch Claude, Claude-Änderungen durch Gemini, z. B. per `swarm` mit `.agents/skills/wartbarkeit/SKILL.md` plus Fehler- und Randfall-Prüfung). Kleine Fixes und reine Doku-Commits brauchen kein eigenes Review.
- Spieltexte folgen `design/oberflaeche/texte-und-hilfen.md`.
- Bilder entstehen je nach Bildart über den lokalen Bildserver (ComfyUI / Qwen-Image 2.1: Panoramen, Kachel-Abschnitte, In-situ-Umbauten, Batch-Serien) oder – auf Freigabe des Auftraggebers (2026-11-22) – über Nano Banana (`image-generator` in Antigravity: Abenteuer-Szenenbilder im Standardformat, Porträts, einzelne Schaustücke/Fundstücke). Keine anderen externen Bild-APIs (z. B. OpenAI) ohne Rückfrage.
- Für ein Urteil über Struktur und Wartbarkeit einer Änderung gibt es den Skill/Agenten `wartbarkeit` (`.agents/skills/wartbarkeit/SKILL.md`).
