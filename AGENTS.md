# Drachengestüt – Anleitung für die Arbeit am Code

Kurz und dauerhaft gültig. Zahlen, Stände und Listen stehen nicht hier, sondern im Code und in `design/`.

## Aufbau

- `packages/kern`: Spielregeln als reine Funktionen, ohne DOM. Kennt die anderen Pakete nicht.
- `packages/darstellung`: zeichnet Drachen und Eier. Kennt den Kern, nicht die App.
- `packages/app`: Oberfläche. Nutzt Kern und Darstellung nur über den Paketeingang (`@drachen/…`).
- `werkzeuge/`: erzeugt die Bilder der lokalen Pipeline (welche Bilder über Nano Banana entstehen, steht unter „Arbeitsweise“). `prototypen/` ist Archiv und Beleg.
- `design/`: Konzept, Entscheidungen (ADRs), Roadmap, Beobachtungen, Figurenregister (`design/figuren/`, verbindliche JSON-Steckbriefe mit Schema). Was wo steht (auch Bildmaße und Formate): Tabelle „Wo steht was?“ in `design/README.md`. Wo die Arbeit gerade steht und was als Nächstes kommt: `design/stand.md` – beim Einstieg zuerst lesen, nach jedem Abschnitt aktualisieren.

**Arbeitsdokumente bleiben kurz.** Was jede Sitzung liest, kostet bei jeder Sitzung:
- `design/stand.md` höchstens 4 KB und nur diese Abschnitte: „Gerade in Arbeit“, „Hier weitermachen“ (höchstens etwa fünf Punkte), „Liegt beim Auftraggeber“, „Arbeitsweise, die nicht in den Regeln steht“. Erledigtes wird beim Commit gelöscht, nicht aufgezählt: Es steht im Git-Log, in der Roadmap und den ADRs. Bevor etwas gelöscht wird, das nur hier steht (etwa eine Entscheidung des Auftraggebers), kommt es an seinen Platz (ADR, Roadmap, Beobachtungen).
- Tasklisten (`design/taskliste-*`) haben je Block eine Datei und einen kurzen Index; ist alles erledigt, wird die Liste gelöscht.
- Beobachtungen: Geschlossene Punkte wandern ins Archiv (`design/beobachtungen/README.md`). Roadmap: Erledigte Punkte und abgeschlossene Phasen wandern nach `design/roadmap-archiv.md`.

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
- Commits: klein, thematisch getrennt, im Stil deutscher Conventional Commits (`feat(kern): …`, `docs: …`), regelmäßig nach jedem abgeschlossenen, geprüften Schritt ohne Rückfrage direkt auf `develop`; `main` bekommt nur Releases und dringende Korrekturen, per Pull-Request ([ADR 0057](design/entscheidungen/0057-zweige-und-releases-ab-1-0.md)) (vorher `git status` prüfen; nur eigene Pfade ausdrücklich nennen, nie `git add -A`, da andere Sitzungen im selben Arbeitsbaum arbeiten können). Wird eine `Co-Authored-By`-Zeile gesetzt, unterschreibt jeder Agent mit seinem eigenen Modell (Unteragenten bekommen kein Modell der Hauptsitzung vorgeschrieben). Gepusht wird nach jedem abgeschlossenen Abschnitt (ein Feature oder Block der Roadmap, etwa eine Disziplin), wenn Tests, Typprüfung und Abschlussprüfung durch und gefundene Probleme behoben sind. Am Ende einer Roadmap-Phase kommt vorher der Firefox-Lauf dazu. Halbfertiges wird nicht gepusht. Unteragenten pushen nie.
- Wiederaufsetzbarkeit bei langen/parallelen Sitzungen (Quota- und Sitzungsschutz): Nach jedem abgeschlossenen, geprüften Teilblock sofort committen und `design/stand.md` knapp nachziehen, statt mehrere Blöcke anzusammeln. Blöcke laufen sequenziell (siehe unten); laufende Blöcke samt Dateibereich führt die Hauptsitzung in `design/stand.md` unter „Gerade in Arbeit“ und streicht jeden Eintrag sofort nach dem Commit – so kann jede Folgesitzung nach einer Pause nahtlos weitermachen.
- Spieltexte folgen `design/oberflaeche/texte-und-hilfen.md`; jede Figur im Spiel (Personal, Stadtfigur, Rivale, Halter, Weltfigur, Absender, Institution) braucht einen verbindlichen Steckbrief in `design/figuren/<id>.json` (`packages/app/test/figuren.test.ts` prüft die Vollständigkeit). Bevor Texte, Bilder oder Stimmen einer Figur entstehen oder geändert werden, immer ihren Steckbrief lesen; neue Figuren, neue Textgruppen und größere Textänderungen vor der Sprachaufnahme mit dem Steckbrief einem Prüfunteragenten auf Stil-, Register- und Faktenkonsistenz vorlegen.
- Bilder entstehen je nach Bildart über den lokalen Bildserver (ComfyUI / Qwen-Image 2.1: Panoramen, Kachel-Abschnitte, pixelgenaue In-situ-Raumumbauten, Batch-Serien) oder – auf Freigabe des Auftraggebers (2026-11-22; Transparenz 2026-12-08) – über Nano Banana (`image-generator` in Antigravity: Abenteuer-Szenenbilder, Minispiel-Kulissen, Porträts sowie freigestellte Einzelobjekte, Figuren, Requisiten, Horte, Pokale, Schaustücke/Fundstücke und UI-Elemente mit nativer RGBA-Transparenz). Keine anderen externen Bild-APIs (z. B. OpenAI) ohne Rückfrage. Hochauflösende Originale bleiben außerhalb von Git (`input/` bzw. `werkzeuge/raeume/roh/`) erhalten und werden nicht gelöscht; neue Abenteuer-Szenenbilder werden in 1500 × 1000 px (3:2) und neue Minispiel-Kulissen in 1920 × 1080 px (16:9) als WebP ausgeliefert. Verfahren (auch Nano Banana über `agy -p`) und Alpha-Prüfung: Skill `bilder-erzeugen`. Das Kontingent von Nano Banana ist eng; was deshalb nicht entsteht, kommt auf die Todo-Liste `design/grafik/bilder-offen.md`.
- Für ein Urteil über Struktur und Wartbarkeit einer Änderung gibt es den Skill/Agenten `wartbarkeit` (`.agents/skills/wartbarkeit/SKILL.md`), für Zusammenführen, Abschlussprüfung und Push eines Abschnitts den Skill `abschnitt-abschliessen`, für Bilderzeugung `bilder-erzeugen`, für die Prüfung gelieferter Bilder `bilder-pruefen`, für Sprachaufnahmen `sprachaufnahmen` für den Heimserver `rechenserver` und für echte Handys `handys-verbinden`. Skills liegen in `.agents/skills/`; `.claude/skills` ist ein Symlink darauf. Skills und `AGENTS.md` werden von mehreren Agenten-Umgebungen gelesen (u. a. Claude Code und Antigravity) und enthalten deshalb nur umgebungsneutrale Regeln, ohne Werkzeugnamen einer bestimmten Umgebung; einzig das Nano-Banana-Verfahren darf Antigravity-spezifisch sein (Auftraggeber, 2026-12-10).

## Unteragenten und Token sparen

Jeder Schritt einer Sitzung liest ihren ganzen bisherigen Verlauf erneut. Was einmal im Kontext steht, wird bei jedem weiteren Schritt wieder bezahlt; lange Läufe mit großem Kontext verbrauchen das Kontingent am schnellsten.

- **Kleine Aufträge.** Ein Unteragent bekommt genau einen Task (z. B. C4, nicht C4 + C12). Er schließt nach etwa 60–80 Schritten ab: committen und berichten, was offen ist. Für den Rest startet die Hauptsitzung einen frischen Agenten, statt einen Lauf mit großem Kontext weiterzuführen.
- **Kontext steht im Auftrag.** Die Hauptsitzung schreibt die für den Task nötigen Regeln, Dateien und Entscheidungen (die relevanten Zeilen aus `design/stand.md`, Taskliste und Paket-`AGENTS.md`) knapp in den Auftrag, statt „lies zuerst …“. Der Agent liest nur nach, was dort fehlt.
- **Ein Unteragent zur Zeit.** Blöcke laufen nacheinander; parallel nur, wenn der Auftraggeber es ausdrücklich will.
- **Kurze Ausgaben.** Gezielt lesen: erst `grep -n`, dann höchstens etwa 80 Zeilen mit `sed -n`; kein `cat` auf große Dateien, Netzwerk-Mitschnitte nur mit Filter. Tests und Prüfungen mit gekürzter Ausgabe laufen lassen (`npm test 2>&1 | tail -20`, ebenso `typecheck`); die volle Ausgabe nur holen, wenn etwas rot ist.
