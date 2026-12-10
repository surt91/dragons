# Technik und Pflege

Code-Struktur, Spielstand und Migration, Prüfungen (Abschlussprüfung, Playwright), CI, Werkzeuge, Dokumente und Repo. Umbauten nach Anlass: [Code-Review 2026-11-14](../reviews/2026-11-14-code-review.md). Regeln und Status: [README](README.md).

## Code und Spielstand

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Kompatibilitäts-Schnitt (ADR 0038): Bis 1.0 dürfen Stände kaputtgehen. Mit 1.0 offen: `version-7.json` aus dem 1.0-Code als Anker einfrieren (README in `test/spiel/staende/`), Kern-Regel 5 wieder voll, und vor einer Migration legt die App eine Sicherung des alten Stands an (Speicherplatz bzw. Export; Taskliste 10, E1 Teil 5c) | Taskliste 10, E1 | offen | kurz vor 1.0 umsetzen; danach die Ausnahme in `packages/kern/AGENTS.md` streichen |
| Wartbarkeit (Prüfung 2026-11-16): Phasen des Ablaufs werden mit `===` abgefragt statt über eine Tabelle je Phase; die Bänderfarben stehen in Darstellung, `kampf/zeichnen.ts` und `grundlagen.css`; „durchschaute Finte“ zählt die App selbst (`KampfSpiel.svelte`) | Wartbarkeitsprüfung Kampf in der App (aus wettbewerbe.md, 2026-12-06) | geplant | **vor 1.0** (Auftraggeber 2026-12-06): mit der nächsten Änderung am Ablauf eine Tabelle `PHASE`; Bandfarben aus der Darstellung exportieren; eine Kern-Abfrage `kampfBilanz` (der Gegner steht seit 005f4bae am Ergebnis, `ligakampf.gegner`) *(Regel-7-Ausnahme für Canvas-Kulissen am 2026-11-25 in `packages/app/AGENTS.md` eingetragen)* |
| Texte von Werkbank und Expeditionen stehen teils im Code statt in `EXPEDITION_TEXTE`/`WERKBANK_TEXTE` (Hilfen „mehr Zeit“, „Nur im Flug“, Folgen-Zeilen, Lebensbuch); der Steckbrief blendet „Zuwendung“ für Abwesende selbst aus | Wartbarkeit Teil 3 2026-11-16 (aus drachenleben-und-abenteuer.md, 2026-12-06) | offen | beim Abnehmen der Texte in die Tabellen ziehen |
| Wildfang: Bindung 10, „nicht trainiert“ und Kennzeichen WF- stehen beim Händler (`markt.ts`) und bei der Expedition (`expedition.ts`) je im Code; der Zufallsstrom `wildfang:<id>` hängt nicht am Versuch (wiederholbare Wildfänge brächten dasselbe Tier) | Wartbarkeit Ausbau 2026-11-17 (aus drachenleben-und-abenteuer.md, 2026-12-06) | offen | vor einem zweiten Wildfang: eine Konstante `WILDFANG` in `daten/`, Strom je Versuch |
| Szenen hinter einem Schlüssel: Vorrang ist jetzt ein Feld `vorrang` der Szene; „bekannt“ im Buch hängt weiter an `WERKBANK_SZENEN` (eine Menge in `abenteuerbuch.ts`) | Kern Bauabschnitt 2 2026-11-17 (aus drachenleben-und-abenteuer.md, 2026-12-06) | offen | bevor eine zweite Quelle bekannter Szenen kommt: Grund am `SzenenEintrag` |
| Maße der Schwanzspitzen stehen zweimal von Hand: Länge des Sprites (`SPITZEN_TEIL.laenge`, `webgl/plan-teile.ts`) und Unterkante über dem Boden (`SPITZEN_MASS.unterkante`, `bauen.ts`) folgen beide aus der Form des gemalten Teils; wird ein Teil neu erzeugt, müssen beide nachgezogen werden | Spieltest 2, Nr. 6 (Urteil Wartbarkeit) (aus drachen-darstellung.md, 2026-12-06) | offen | vor dem nächsten Austausch einer Spitze: Unterkante aus Länge und Teildaten ableiten und beide in eine Tabelle legen |

## Leistung

Messung und Verfahren: [`werkzeuge/leistung/`](../../werkzeuge/leistung/README.md) (Messung 2026-11-16, Rechenserver: Grafikkarte und SwiftShader, je 5 Läufe; Rohwerte lokal unter `werkzeuge/leistung/ergebnis/`). Umgesetzt ist, was Bild und Ergebnis nicht ändert (Commits `perf(…)` vom 2026-11-16); hier steht, was vorliegt oder offen ist.

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Muster über das Neuladen hinaus aufheben (IndexedDB, je Muster rund 48 KB): Nach dem Vorrechnen im Leerlauf (`940add2`) hilft es nur in den ersten Sekunden nach dem Laden und beim ersten Raum (Muster laufen in bis zu vier Workern parallel, also höchstens rund 0,3 s je Raum; ein Zuchtbuch in den ersten 4 s nach dem Start bis rund 1 s). Braucht einen Schlüssel mit Fassung des Verfahrens (sonst zeigte ein geändertes `turing` alte Muster), asynchrones Lesen vor dem Worker und Pflege des Speichers | Leistungsmessung 2026-11-16 | vorgelegt | erst angehen, wenn Spieler den Start oder das erste Zuchtbuch als langsam melden |
| Ladebildschirm: Scherenschnitt-Drache und Papierstreifen im Spieltest ansehen, auch auf langsamer Leitung und mit wenig Bewegung | Vorladen 2026-11-15 | beobachten | Aufnahmen lokal unter `packages/app/screenshots/abnahme/2026-11-15-ladebildschirm/` |
| Vorladen: Nach dem Ausblenden des Ladebildschirms zeichnet der Renderer die Papierfiguren der ersten Szene noch (Zeitscheiben); der Musterrechner (Worker) wird erst beim ersten Drachen geholt | Vorladen 2026-11-15 (aus drachen-darstellung.md, 2026-12-06) | beobachten | im Spieltest mit vielen Drachen auf der Übersicht ansehen; falls störend, den Ladebildschirm bis zur ersten gezeichneten Figur halten |
| Laden nach Bedarf ([ADR 0020](../entscheidungen/0020-vorladen-in-zwei-stufen.md), Nachtrag): Ein Drache einer Art, deren Teile Stufe 2 noch nicht hatte (Händlerhof gleich nach dem Start, neuer Kauf), erscheint auf der Bühne erst nach einigen Sekunden, einzeln und ohne Platzhalter | Laden nach Bedarf 2026-11-15 (aus drachen-darstellung.md, 2026-12-06) | beobachten | im Spieltest auf langsamer Leitung ansehen; falls störend, Teile beim Betreten eines Raums mit Vorrang laden oder einen ruhigen Schatten als Platzhalter zeigen |

## Prüfungen und CI

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Firefox (Kontrolle, 2026-11-15): Im Zuchtnotizbuch (`47-notizbuch`, normal und groß) bricht die Tabelle der erschlossenen Gene nicht über die Spalten des Buchs um – am 2026-11-22 auf Grid-Zeilenblöcke (`NotizbuchFenster.svelte`) umgestellt | Firefox-Lauf der Oberflächenprüfung 2026-11-15 | zur Abnahme | beim nächsten `--firefox`-Lauf (`47-notizbuch`) gegenprüfen |
| Firefox (Kontrolle, 2026-11-15): Im Ei-Fenster des Lindwurms (`54e-lindwurm-ei`) war die Zeile „Potenzial · Knochenleuchte“ halb angeschnitten – am 2026-11-22 `schnittkante.ts` um Debounce-Fallback & ganzzahlige Schritte erweitert | Firefox-Lauf der Oberflächenprüfung 2026-11-15 | zur Abnahme | beim nächsten `--firefox`-Lauf (`54e-lindwurm-ei`) gegenprüfen |

## Dokumente und Repo

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| `design/systeme/wettbewerbe.md`: „Königlich etwa 25 % über der Dorfliga“ passt nicht sicher zu `NPC_FELD` | Strukturpflege 2026-11-15 | offen | gegen `NPC_FELD` in `daten/wettbewerb.ts` nachrechnen oder durch Verweis auf die Konstante ersetzen |
| Rund 35 Zahl-Spiegelungen in den Systemdokumenten stehen noch (Regel 1 der Wurzel-`AGENTS.md`) | Strukturpflege 2026-11-15 | offen | nach und nach durch Verweise auf die Konstanten ersetzen, jeweils wenn ein Dokument angefasst wird |
| Liefernde Werkzeuge (`kiefer_teilen.py`, `maulinneres.py --liefern`, `augen_zu.py`, `teile_umzeichnen.py` des Spikes) schreiben nur die PNG; die WebP erzeugt `teile_webp.py` getrennt (ein Test meldet veraltete) | Laden nach Bedarf 2026-11-15 (aus drachen-darstellung.md, 2026-12-06) | offen | am Ende des Lieferns `teile_webp.py` aufrufen, sobald ein Werkzeug wieder angefasst wird |
| Rest aus ADR 0037: alte 26–36-°C-Skala in `BRUT` (`daten/aufzucht.ts`: `temperaturMin/Max`, `warmAb`, `brutdauer`-Stufen unter 32 °C, `optimalMin/Max`/`temperaturMalus`), obwohl nur noch 32/34 °C einstellbar sind; die Thermometer-Anzeige (`TemperaturFenster`, `raeume/bruthaus.ts`) nutzt die Skala, Tests (`zucht.test.ts`, `test/spiel/hilfen.ts`) rechnen mit freien Gradzahlen | Unteragent K11a 2026-12-07, Rest nach K7 | offen | beim nächsten Umbau des Bruthauses: Stand speichert den Brutmodus statt der Gradzahl (ADR 0038 erlaubt es bis 1.0), Brutdauer und Malus fallen weg |
| Öffentlicher Eingang zu breit: Der Index von Kern und Darstellung reicht rund 100 Werte und 150 Typen weiter, die außerhalb des Pakets niemand liest (`knip --include-entry-exports`, K7) | Unteragent K7 2026-12-07 | beobachten | nicht auf Vorrat kürzen (Regel 4); beim nächsten Umbau eines Moduls seine Weiterreichungen im Index mitprüfen. Ungenutzte Exporte innerhalb der Pakete hat K7 entfernt |
