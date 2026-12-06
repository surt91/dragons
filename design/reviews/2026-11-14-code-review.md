# Code-Review 2026-11-14: Wartbarkeit und Ausbau

Status: Befunde aufgenommen · J1–J6 am 2026-11-14 umgesetzt · F1 und F2 am 2026-11-15 mit dem Zielschießen umgesetzt (Kern und App), F12 ebenso · F11 am 2026-11-15 zum großen Teil umgesetzt (Haken für die Abläufe, Job in der Pipeline noch ungeprüft) · F13 am 2026-11-16 umgesetzt (Stellwerte über eine Stelle, noch ohne Grade) · F3–F10, F14 stehen in der Roadmap bei ihrem Feature · Verwandte Dokumente: [Roadmap](../roadmap.md), [Beobachtungen](../beobachtungen/technik-und-pflege.md), `CLAUDE.md` im Wurzelverzeichnis und in jedem Paket

Frage des Auftraggebers: Ist der Code gut strukturiert und gut auszubauen, wenn das Spiel wächst? Umbauten nur, wo sie nötig sind und Vorteile bringen.

Drei Durchsichten haben Kern, App sowie Darstellung, Bild-Werkzeuge und Repo geprüft, jeweils an den Erweiterungen aus [Phase 5](../roadmap-archiv.md#phase-5--kern-10). Zahlen sind Stand vom 2026-11-14.

## Urteil

Der Code ist gut strukturiert und trägt das geplante Wachstum. Ein großer Umbau ist nicht nötig.

- **Kern:** reine Funktionen, keine Importzyklen, Daten getrennt von Logik, schnelle Tests, die Regeln prüfen. Gebäude, Geräte, Briefarten, Halte und Tätigkeiten lassen sich über Daten ergänzen.
- **App:** Die Spielregeln liegen fast vollständig im Kern. Räume sind reine Funktionen vom Spielstand zur Szene. Eine neue Art kostet in der App fast nichts.
- **Darstellung:** klare öffentliche Schnittstelle, Arten und Bewegungen als Daten, Tests prüfen Eigenschaften statt Pixel.
- **Pakete:** Die Abhängigkeiten laufen in eine Richtung (Kern ← Darstellung ← App).

Es gibt wenige, klar umrissene Schwachstellen. Drei davon würden beim Wachsen still Fehler erzeugen und stehen deshalb oben.

## Was jetzt getan werden sollte

Klein und unabhängig von jedem Feature. **Alle sechs Punkte sind am 2026-11-14 umgesetzt.** Zu J1: Die Historie ist von 578 auf 267 MB geschrumpft; entfernt sind nur Bildschirmfotos und Aufnahmen. Zu J6: Die Voreinstellung ist `papier`; am 2026-11-15 hat der Auftraggeber entschieden, die gemalte Fassung zu entfernen. Sie ist samt Sprite-Blatt und Komfort-Exporten entfernt (`b9835ec`, `fa4b354`).

| Nr. | Befund | Maßnahme | Aufwand |
|---|---|---|---|
| J1 | **Die Git-Historie wächst zu schnell.** 578 MB nach neun Tagen, davon rund 315 MB Bildschirmfotos der App und 210 MB Aufnahmen der Spikes. Das Spiel selbst braucht etwa 30 MB an Bildern. | Bildschirmfotos und Spike-Aufnahmen nicht mehr versionieren, bis auf einen kleinen ausgewählten Satz. Die Historie einmalig bereinigen, solange das Repo privat ist (schreibt die Historie um, braucht die Freigabe des Auftraggebers). | klein, Bereinigung mittel |
| J2 | **Programmfehler werden verschluckt.** Der Store fängt jeden Fehler ab und zeigt nur „Unerwarteter Fehler“ (`packages/app/src/lib/spiel.svelte.ts`). In der Konsole steht nichts; der Durchspieltest sieht solche Fehler nie. | Alles außer `Spielfehler` zusätzlich in die Konsole schreiben. | klein |
| J3 | **Migrationen sind nicht eingefroren.** Die Tests bauen „alte“ Spielstände aus dem heutigen Code, und alte Migrationen rufen heutige Funktionen auf (`packages/kern/src/spiel/speichern.ts`). Ändert sich eine davon, ändern sich alte Migrationen still mit. | Je Version einen eingefrorenen Stand als Testdatei ablegen: laden, einige Wochen weiterspielen. Migrationen auf rohem JSON mit eigenen Konstanten. | klein |
| J4 | **Doppelte Zahlen in der Doku.** Die README des Kerns spiegelt Zahlen aus `daten/`; `design/systeme/spielstart.md` nennt 1 500 Startgold, der Code hat 1 200. | Regel: Doku verweist auf den Code und nennt keine Stellwerte. Schrittweise bereinigen; das Änderungsprotokoll aus der Kern-README entfernen. | klein, laufend |
| J5 | **Python-Abhängigkeiten sind nirgends festgehalten** (numpy, Pillow, scipy). | `werkzeuge/requirements.txt` anlegen. | klein |
| J6 | **Voreinstellung des Renderers ist noch der alte Stil** (`einfaerbung = 'gemalt'`). | Auf `papier` stellen; die alte Fassung nach der Entscheidung des Auftraggebers entfernen (ungenutzte Animation und Komfort-Exporte gleich mit). | klein |

## Was vor einem bestimmten Feature getan werden sollte

Nicht vorher. Jeder Punkt wird mit dem Feature zusammen umgesetzt, das ihn braucht.

| Nr. | Vor | Befund | Maßnahme | Aufwand |
|---|---|---|---|---|
| F1 | Zielschießen (umgesetzt 2026-11-15: Kern `c2f99b1`, App `3839e4e`) | **Disziplin ist als Zweierfall verdrahtet.** Rund 19 Stellen im Kern und 20 in der App prüfen „Schau, sonst Rennen“. Eine dritte Disziplin liefe ohne Compilerfehler durch und würde als Schau oder Rennen gewertet. | Eine Tabelle je Disziplin (Basiswert, NPC-Grundwert, Grenzen, Namen). Dabei `wettbewerb.ts` teilen in Wertung, Ablauf und Anzeige. | mittel |
| F2 | Zielschießen (umgesetzt 2026-11-15, `c2f99b1`; offen: Gebäude) | **Felder, die mit einer Aufzählung wachsen.** Die Erfahrung je Disziplin fehlt in alten Ständen für eine neue Disziplin und ergibt dann ungültige Werte. | Beim Laden auffüllen. | klein |
| F3 | Kampf | Ein Start kennt nur einen Wert für die Leistung. Rundenbasierte Kommandos brauchen einen Zwischenstand. | Muster des Ausflugs übernehmen (laufender Zustand, der „Weiter“ blockiert). Entwurfsfrage, kein Umbau. Dazu prüfen, ob die Eingabe der Minispiele einen Gegner abbilden kann. | mittel |
| F4 | Lindwurm | **Stiller Rückfall auf den Funkendrachen**, wenn einer Art NPC-Werte oder ein Idealstandard fehlen. Zwei Listen für „spielbare Arten“. | Eine Liste, vollständige Tabellen darüber. | klein |
| F5 | Lindwurm, Kiefergelenk (Kiefergelenk 2026-11-15: Kopf nach `webgl/kiefer.ts`, Grenzen als `planGrenzen` aus `planAus`; `bauen` unberührt) | **Zwei Riesenfunktionen in der Darstellung** (`bauen` rund 855 Zeilen, `planAus` rund 570). 19 verstreute Fallunterscheidungen nach Art. | Entlang der vorhandenen Abschnitte in Funktionen teilen. Kein neues Konzept. | mittel |
| F6 | neue Art, neue Kopfform (Kiefergelenk 2026-11-15: `kiefer_teilen.py`, `maulinneres.py` in `werkzeuge/teile/`; offen: `teile_umzeichnen.py`, `augen_zu.py`) | **Bild-Werkzeuge hängen an `prototypen/`.** Die Teile der App entstehen mit Skripten aus einem Spike. | Die Skripte nach `werkzeuge/teile/` holen. | mittel |
| F7 | Schlag, Rasse, Altersklassen | **Der Kalender ist eine reine Funktion der Woche**, und Schauklassen stecken in zerlegten IDs. Klassen, die vom Spieler abhängen, passen nicht hinein. Titel werden per Textvergleich ausgewertet. | Klasse als strukturiertes Feld; Titel strukturiert speichern. Vorher entscheiden, ob der Kalender den Stand bekommt. | mittel |
| F8 | viele neue Fenster (umgesetzt 2026-11-15, `e209410`: `fenster/fensterarten.ts` und Kurztext-Tabelle in `lib/fenster.ts`) | **Ein neues Fenster braucht sechs bis sieben Stellen**, und nichts erzwingt die Vollständigkeit. Fehlt ein Zweig, bleibt der Bildschirm leer. | Eine Registrierung je Fensterart mit Komponente und Kurztext; der Compiler prüft die Vollständigkeit. | klein bis mittel |
| F9 | neue Räume (umgesetzt 2026-11-15, `9bf5c8b`: `zurueck`, `name`, `leistenEintrag` in der `RaumDef`) | Navigation einzelner Räume steht in `App.svelte`. | In die Raumdefinition verlegen. | klein |
| F10 | neue Räume, neue Requisiten | `werkzeuge/raeume/insitu.py` mischt Archiv und aktive Pipeline auf 1 300 Zeilen. | Aufträge als Daten in eine eigene Datei, altes Verfahren abtrennen. | mittel |
| F11 | Tutorial (umgesetzt 2026-11-15: Durchspieltest wartet auf `data-…`-Haken statt auf Zeiten, fester Seed, eigener Job `durchspielen` in der Pipeline – noch nicht auf GitHub gelaufen; Selektoren innerhalb einzelner Fenster hängen noch an Stilklassen) | **Browser-Prüfungen laufen nicht in der Pipeline.** Der Durchspieltest hängt an Stilklassen. | Eigener Job mit dem Durchspieltest; `data-…`-Haken für Testziele. Das Tutorial braucht dieselben Haken. | mittel |
| F12 | drittes Minispiel (umgesetzt 2026-11-15: Minispiele, Entwicklerseite und Editor nachgeladen; Vorführstände noch im Hauptteil) | Ein Bundle-Teil von 1,19 MB, in dem auch Editor und Entwicklerseite stecken. | Editor, Entwicklerseite und Minispiele nachladen. | klein |
| F13 | Schwierigkeitsgrade (umgesetzt 2026-11-16: `stellwerte(stand)` mit Startgold, Preisen, Gegnerniveau und Führungsdeckel der Gegner; nur „Ausgewogen“, siehe README des Kerns, „Stellwerte“) | Balancing-Konstanten werden überall direkt gelesen. | Wenige Stellschrauben über einen Zugriff lesen, der den Stand kennt. | mittel |
| F14 | Rivalen-Linien, Gesundheit | **Der Spielstand wächst** um rund 60 kB je Spieljahr; Tiere bei Haltern sind als volle Drachen gespeichert. | Archivform für Tiere außerhalb des Gestüts; Größe je Jahr in der Langzeit-Probe mitmessen. | mittel |

## Was bewusst so bleibt

- **`typen.ts` und `grundlagen.ts` im Kern** als große Sammelmodule: Sie sind das Schema des Spielstands bzw. eine stabile, zyklenfreie Basis.
- **Der Wochenlauf als lange, nummerierte Abfolge:** Die Reihenfolge ist die Regel.
- **Texte im Kern und im Markup der Fenster:** Eine Übersetzung ist nicht geplant. Herauslösen lohnt erst, wenn sie beschlossen ist.
- **Die Datei mit den gezeichneten Platzhaltern** in der App: Sie schrumpft mit jedem gemalten Bild.
- **Lange Fenster wie das Zuchtbuch:** Die Hälfte ist Stil, die Logik ist schlank.
- **Die drei globalen Stildateien:** klar gegliedert; eine Umverteilung brächte kaum etwas.
- **Standbild-Renderer neben der Gliederfigur:** keine Doppelung, die Figur baut darauf auf.
- **`prototypen/` als ungepflegtes Archiv:** Proben sind Belege für Entscheidungen. Nur die Werkzeuge dürfen nicht daran hängen.
- **Deutsche Bezeichner, `sys.path`-Importe in Python, kein Formatter:** bei einem Entwickler ohne spürbare Kosten.

## Was das Projekt gut hält

- `CLAUDE.md` im Wurzelverzeichnis und je eine in `packages/kern`, `packages/app`, `packages/darstellung` und `werkzeuge`: kurze, dauerhaft gültige Regeln, ohne Zahlen und Stände.
- Agent `wartbarkeit` (`.claude/agents/wartbarkeit.md`): prüft eine Änderung oder einen Bereich gegen diese Regeln und ändert nichts. Gedacht vor dem Abschluss eines größeren Features.
