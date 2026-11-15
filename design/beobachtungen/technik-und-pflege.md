# Technik und Pflege

Code-Struktur, Spielstand und Migration, Prüfungen (Abschlussprüfung, Playwright), CI, Werkzeuge, Dokumente und Repo. Umbauten nach Anlass: [Code-Review 2026-11-14](../reviews/2026-11-14-code-review.md). Regeln und Status: [README](README.md).

## Code und Spielstand

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Migration von Version 3: alte Ergebnisse bekommen nur ungefähre Veranstaltungsnamen, offene Starts entfallen (Startgebühr erstattet) | Kern-Bericht Block 1 | beobachten | – |
| Spielstand wächst mit langen Partien: „Vor dem Abschied“ im Jahr 31 ist 1,8 MB groß (rund 60 kB je Spieljahr). Zwei Drittel sind die 425 Drachen der Linie samt Lebensbüchern, ein Drittel die 718 Festtags-Ergebnisse. Der Browser-Speicher fasst etwa 5 MB | Spielstand-Erzeugung 2026-11-13 | offen | bis 1.0; Ergebnisse älter als einige Jahre verdichten; Lebensbücher langer Leben kürzen; vermittelte und verstorbene Tiere ohne lebende Nachkommen auf Stammbaum-Daten eindampfen; Warnung vor der Speichergrenze |
| Die Regel „seltene Art ab Ruf“ wird an mehreren Stellen ausgewertet (Händler, Deckkatalog, App) | Wartbarkeitsprüfung 2026-11-15 | beobachten | vor den Habitaten eine Funktion `artZugaenglich(stand, art)` |
| Rennklasse ist ein Ja/Nein „fliegt“; `RENNKLASSE_REIHENFOLGE` hängt nicht am Typ | Wartbarkeitsprüfung 2026-11-15 | beobachten | vor einer dritten Rennklasse (Schwimmrennen) Typ aus einer Liste ableiten und je Klasse eine Bedingung |
| Art und Mischung von Eiern stehen an drei Stellen von Hand (Ei, Eierkiste, Zuchtbuch ohne Artanteile), mit uneinheitlichem Trenner | Wartbarkeitsprüfung (App) 2026-11-15 | beobachten | `ArtAngabe` nimmt auch `{art, mischung}` an; besser `artanteile` an `EiInfo` |
| `stand.gebaeude` ist ein `Record<GebaeudeId, …>` und wächst mit den Gebäuden; das Laden füllt es nicht auf | Code-Review F2 | offen | mit dem nächsten Gebäude in `ergaenzeAufzaehlungen` aufnehmen (Anfangsstufe festlegen) |
| Die Vorführstände (`lib/demo.ts`) liegen noch im Hauptteil des Bundles (der Store importiert sie statisch), App-Regel 9 verlangt Nachladen | Wartbarkeitsprüfung 2026-11-15 | offen | `spiel.svelte.ts` lädt `demo.ts` per dynamischem Import, wenn `?demo=` gesetzt ist |
| Globale Stilklassen mit allgemeinen Namen (`.leiste`, `.beschriftung`) überformten gleichnamige Klassen in Komponenten (Ausdauerleiste des Rennens, Korridorleiste im Ergebnis) | Zielschießen in der App | beobachten | behoben für die Minispiele; bei neuen Komponenten keine allgemeinen Klassennamen nehmen oder die globalen umbenennen |
| Code-Review 2026-11-14: Umbauten, die erst mit ihrem Feature fällig werden (Riesenfunktionen der Darstellung vor Lindwurm und Kiefergelenk, Fenster-Registrierung, Browser-Prüfung in der Pipeline vor dem Tutorial u. a.) | [Code-Review](../reviews/2026-11-14-code-review.md#was-vor-einem-bestimmten-feature-getan-werden-sollte) | beobachten | Punkte F3–F14; beim Planen des jeweiligen Features nachlesen. F1 und F2 (Disziplin als Tabelle, Auffüllen beim Laden) sind mit dem Zielschießen umgesetzt (`c2f99b1`) |
| Ein JS-Chunk ist größer als 500 kB | App-Bericht | beobachten | Minispiele und Fenster nachladen |
| Vorladen: Stufe 2 holt alle übrigen Raumbilder, auch Ausbaustufen und Jahreszeiten, die lange nicht kommen – auf mobilen Daten viel | Vorladen 2026-11-15 | beobachten | bei `Save-Data` oder langsamer Leitung (`navigator.connection`) nur die erste Gruppe der Stufe 2 laden |
| Ladebildschirm: Scherenschnitt-Drache und Papierstreifen im Spieltest ansehen, auch auf langsamer Leitung und mit wenig Bewegung | Vorladen 2026-11-15 | beobachten | Aufnahmen lokal unter `packages/app/screenshots/abnahme/2026-11-15-ladebildschirm/` |
| Der Editor-Modus schreibt nichts selbst; die Ausgabe wird von Hand in die Raumdaten kopiert | App-Bericht | beobachten | Schreiben über einen Vite-Endpunkt im Entwicklungsbetrieb |

## Prüfungen und CI

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| **Umstieg der Browser-Prüfungen auf Playwright** (entschieden 2026-11-15): Durchspieltest und Oberflächenprüfung werden einzelne, parallele Playwright-Tests; die eigene Hilfe `cdp.mjs` bleibt vorerst für die reinen Aufnahme-Werkzeuge | Auftraggeber 2026-11-15 | geplant | nach der neuen Wertung; Standard nur Chromium, auf dem Rechenserver mit Grafikkarte (neuer Headless-Modus und dieselben Schalter wie `cdp.mjs`; der gemeldete WebGL-Renderer wird geprüft). Firefox als Kontrolle am Ende jeder Phase. WebKit wird nie ausgeführt. Die `data-…`-Haken und der feste Seed bleiben die Grundlage. **CI:** Der Playwright-Lauf (Chromium, Software-Rendering) ersetzt den ungetesteten Job `durchspielen` und läuft nur bei Pushes auf `main`; Aufzeichnung als Artefakt bei Fehlschlag; blockiert die Veröffentlichung erst, wenn er dort einige Male stabil lief. Firefox als von Hand auslösbarer Lauf |
| Pipeline: Job `durchspielen` (Durchspieltest mit SwiftShader auf GitHub) ist eingerichtet, aber noch nie gelaufen (nicht gepusht). Lokal dauert der Test mit SwiftShader rund 7 Minuten | Abschlussprüfung 2026-11-15 | offen | nach dem nächsten Push Dauer und Ergebnis ansehen; zu langsam oder wackelig → `continue-on-error` oder nur auf `main` |
| Durchspieltest mit Seed 2611: Es entsteht kein Bindungsmoment, der Zweig „Bindungsmoment“ wird nicht durchlaufen (die Prüfung im Vorführstand `ausgebaut` deckt das Fenster ab) | Abschlussprüfung 2026-11-15 | beobachten | Seed suchen, bei dem einer entsteht, oder den Moment in einem Vorführstand gezielt auslösen |
| Restliche Klassen-Zugriffe der Prüfwerkzeuge (App-Regel 8): Anschlagbrett (`.plakat`, `.nennungen .start`, `.starts .start`) und Ergebnis (`details tr.luecke`) – dort arbeitet ein anderer Zweig; Bildplatzhalter (`.eibild .platz`, `.kopf .platz`, `.drachenbild .platzhalter`, Vorladen); Bühne (`.raumbuehne`, `.objekt.figur`, `.schild`, `.pfeil`, `.raumtitel`); Buchaufbau (`.seiten`, `.zwei-spalten`, `.fenster-kopf`, `.fenster-fuss`, `.unsichtbar`) | Oberflächen-Befunde 2026-11-15 | offen | beim Umstieg auf Playwright Haken ergänzen |
| Auf dem Rechenserver lief noch ein Vite-Vorschauserver auf Port 4191 aus einem früheren Versuch (`/tmp/drachen/browser`); die Abschlussprüfung weicht auf eigene Ports aus und bricht bei belegtem Port ab | Abschlussprüfung 2026-11-15 | offen | den Prozess beenden (Auftraggeber oder eine Sitzung mit Erlaubnis) |
| Eingefrorene Teststände der Versionen 2 und 3 sind mit dem damaligen Kern erzeugt, nicht aus echten Spielständen der Historie | Code-Review J3 | beobachten | genügt, solange kein echter alter Stand anders aussieht |
| Der Durchspieltest braucht in der CI (Software-Rendering) rund 30 Minuten; der Job läuft deshalb nur von Hand. Die einzige dort fehlgeschlagene Prüfung („Info: beim Zeigen nicht sofort offen“) war zeitabhängig und ist entschärft (`durchspielen.mjs`) | CI-Lauf 2026-11-15 | geplant | mit dem Umstieg auf Playwright ein kürzerer, paralleler Lauf nur auf `main`; weitere Prüfungen, die an der Uhr hängen, dabei suchen |

## Dokumente und Repo

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Dokumente verlinken Bildschirmfotos unter `packages/app/screenshots/` und Aufnahmen des Papierdrachen-Spikes; diese liegen seit dem 2026-11-14 nur lokal. Auf GitHub zeigen die Links ins Leere | Bereinigung der Historie | beobachten | bei Gelegenheit auf `design/bilder/` oder auf das Aufnahme-Werkzeug verweisen; `werkzeuge/stile/galerie.py` braucht zwei lokale Bildschirmfotos |
| Das Repository wächst durch Bilder (Spikes, Teile, Räume zusammen ~70 MB) | eigene Durchsicht | beobachten | ausgewählte Rohbilder notfalls auslagern (Git LFS) |
| Kommentar an `bonusJeTag` in `packages/kern/src/spiel/daten/zuwendung.ts` nennt „+3 % je Tag“, der Wert ist 0,02 | Strukturpflege 2026-11-15 | offen | Kommentar auf die Konstante verweisen lassen statt die Zahl zu nennen |
| `design/systeme/wettbewerbe.md`: „Königlich etwa 25 % über der Dorfliga“ passt nicht sicher zu `NPC_FELD` | Strukturpflege 2026-11-15 | offen | gegen `NPC_FELD` in `daten/wettbewerb.ts` nachrechnen oder durch Verweis auf die Konstante ersetzen |
| Rund 35 Zahl-Spiegelungen in den Systemdokumenten stehen noch (Regel 1 der Wurzel-`CLAUDE.md`) | Strukturpflege 2026-11-15 | offen | nach und nach durch Verweise auf die Konstanten ersetzen, jeweils wenn ein Dokument angefasst wird |
| Die Roadmap verlinkt auf `packages/darstellung/demo/screenshots/`, das nicht im Repo liegt | Strukturpflege 2026-11-15 | offen | Link auf das Aufnahme-Werkzeug umstellen oder streichen |
