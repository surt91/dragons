# Technik und Pflege

Code-Struktur, Spielstand und Migration, Prüfungen (Abschlussprüfung, Playwright), CI, Werkzeuge, Dokumente und Repo. Umbauten nach Anlass: [Code-Review 2026-11-14](../reviews/2026-11-14-code-review.md). Regeln und Status: [README](README.md).

## Code und Spielstand

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Kompatibilitäts-Schnitt (ADR 0038): Bis 1.0 dürfen Stände kaputtgehen. Mit 1.0 offen: `version-7.json` aus dem 1.0-Code als Anker einfrieren (README in `test/spiel/staende/`) und Kern-Regel 5 wieder voll. Die Sicherung vor einer Migration gibt es (`sichereVorUmstellung`, be41531c) | Taskliste 10, E1 | offen | kurz vor 1.0 umsetzen; danach die Ausnahme in `packages/kern/AGENTS.md` streichen |
| Texte von Werkbank und Expeditionen stehen teils im Code statt in `EXPEDITION_TEXTE`/`WERKBANK_TEXTE` (Hilfen „mehr Zeit“, „Nur im Flug“, Folgen-Zeilen, Lebensbuch); der Steckbrief blendet „Zuwendung“ für Abwesende selbst aus | Wartbarkeit Teil 3 2026-11-16 (aus drachenleben-und-abenteuer.md, 2026-12-06) | offen | beim Abnehmen der Texte in die Tabellen ziehen |
| Szenen hinter einem Schlüssel: Vorrang ist jetzt ein Feld `vorrang` der Szene; „bekannt“ im Buch hängt weiter an `WERKBANK_SZENEN` (eine Menge in `abenteuerbuch.ts`) | Kern Bauabschnitt 2 2026-11-17 (aus drachenleben-und-abenteuer.md, 2026-12-06) | offen | bevor eine zweite Quelle bekannter Szenen kommt: Grund am `SzenenEintrag` |
| Mehrere Gestüte: Das offene Gestüt liegt samt gemalter Porträts im `localStorage` (etwa 5 MB). Viele Porträts und ein später Stand (bis 1,6 MB) können ihn allein füllen; dann scheitern Speichern und Wechseln mit Meldung. | ADR 0050, 2026-12-24 | beobachten | Porträts wie die Raumbilder in IndexedDB legen |
| Mehrere Gestüte: Ein Export aller Gestüte in einer Datei fehlt. Der Browser wird gebeten, die Daten zu behalten (`dauerspeicher.ts`), kann das aber ablehnen | ADR 0050, 2026-12-24 | offen | eine Datei mit allen Gestüten |
| Mehrere Gestüte: Liegt derselbe Stand im `localStorage` und in der Ablage, gelten beim Öffnen auch Porträts, Bericht und Lehrjahr aus der Ablage; ein danach gemaltes Porträt könnte fehlen (`datenVon`) | Fehlersuche, 2026-12-25 | offen, nicht nachgestellt | Nachstellen: Porträt malen, ohne dass sich der Stand ändert, dann wechseln |
| Zuchttausch: Die fremden Partner werden nie archiviert; nach 20 Jahren mit 40 Täuschen ist der Stand 313 KB groß statt 127 KB | Fehlersuche, 2026-12-25 ([ADR 0053](../entscheidungen/0053-zuchttausch-mit-rivalen.md)) | beobachten | Wenn es stört: Tiere ohne lebende Nachkommen in `archiviereDrachen` aufnehmen, Stammbaum dabei erhalten |
| „Laden und ersetzen“ tauscht zuerst die Atelier-Bilder und speichert dann den Stand: Bei vollem Browserspeicher bleibt der alte Stand mit den Bildern des neuen zurück. Die Sicherung vor dem Ersetzen wird nicht abgewartet (beides schon vor ADR 0050 so) | ADR 0050, 2026-12-24 | offen | Erst sichern und Stand speichern, dann Bilder; „Als weiteres Gestüt“ ist nicht betroffen |

## Leistung

Messung und Verfahren: [`werkzeuge/leistung/`](../../werkzeuge/leistung/README.md) (Messung 2026-11-16, Rechenserver: Grafikkarte und SwiftShader, je 5 Läufe; Rohwerte lokal unter `werkzeuge/leistung/ergebnis/`). Umgesetzt ist, was Bild und Ergebnis nicht ändert (Commits `perf(…)` vom 2026-11-16); hier steht, was vorliegt oder offen ist.

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Drachenporträts vorhalten: Im Arbeitsspeicher sind sie es schon (`raumBilder`, die letzten 160). Zuchtbuch (18 Bilder, lokal, CPU-Drossel 4, 2 Läufe) beim ersten Öffnen 1,6–1,7 s, danach 0,25 s. Offen ist nur das erste Zeichnen nach jedem Laden | Frage des Auftraggebers, Messung 2026-12-29 | vorgelegt | Porträts im Leerlauf vorzeichnen, wie die Muster (`mustervorrat.svelte.ts`); dauerhaft ablegen (IndexedDB) nur, wenn das nicht reicht: braucht einen Schlüssel mit Fassung des Zeichenverfahrens |
| Muster über das Neuladen hinaus aufheben (IndexedDB, je Muster rund 48 KB): Nach dem Vorrechnen im Leerlauf (`940add2`) hilft es nur in den ersten Sekunden nach dem Laden und beim ersten Raum (Muster laufen in bis zu vier Workern parallel, also höchstens rund 0,3 s je Raum; ein Zuchtbuch in den ersten 4 s nach dem Start bis rund 1 s). Braucht einen Schlüssel mit Fassung des Verfahrens (sonst zeigte ein geändertes `turing` alte Muster), asynchrones Lesen vor dem Worker und Pflege des Speichers | Leistungsmessung 2026-11-16 | vorgelegt | erst angehen, wenn Spieler den Start oder das erste Zuchtbuch als langsam melden |
| Ladebildschirm: Scherenschnitt-Drache und Papierstreifen im Spieltest ansehen, auch auf langsamer Leitung und mit wenig Bewegung | Vorladen 2026-11-15 | beobachten | Aufnahmen lokal unter `packages/app/screenshots/abnahme/2026-11-15-ladebildschirm/` |
| Vorladen: Nach dem Ausblenden des Ladebildschirms zeichnet der Renderer die Papierfiguren der ersten Szene noch (Zeitscheiben); der Musterrechner (Worker) wird erst beim ersten Drachen geholt | Vorladen 2026-11-15 (aus drachen-darstellung.md, 2026-12-06) | beobachten | im Spieltest mit vielen Drachen auf der Übersicht ansehen; falls störend, den Ladebildschirm bis zur ersten gezeichneten Figur halten |
| Laden nach Bedarf ([ADR 0020](../entscheidungen/0020-vorladen-in-zwei-stufen.md), Nachtrag): Ein Drache einer Art, deren Teile Stufe 2 noch nicht hatte (Händlerhof gleich nach dem Start, neuer Kauf), erscheint auf der Bühne erst nach einigen Sekunden, einzeln und ohne Platzhalter | Laden nach Bedarf 2026-11-15 (aus drachen-darstellung.md, 2026-12-06) | beobachten | im Spieltest auf langsamer Leitung ansehen; falls störend, Teile beim Betreten eines Raums mit Vorrang laden oder einen ruhigen Schatten als Platzhalter zeigen |
| Vorladen nach dem Spielstand (ADR 0020, Nachtrag 2026-12-28): Fensterbilder (Baupläne, Wandkarte, Porträts) laden erst beim Öffnen; auf langsamer Leitung stehen Karte und Rahmen kurz leer | Umbau 2026-12-28 | beobachten | falls es stört: das Bild des Fensters beim Überfahren seines Hotspots laden (`ladeImHintergrund`) |

## Prüfungen und CI

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Firefox hat auf dem Rechenserver kein WebGL2; `abschluss.sh --firefox` ist dort in allen Tests rot, ohne etwas über das Spiel zu sagen. Bis das behoben ist, `--firefox --lokal` nehmen (am selben Tag 448 von 448 grün); dafür braucht `/tmp` einige GB frei, sonst entstehen leere Bilder und Tests scheitern ohne klare Meldung | Firefox-Lauf 2026-12-24 | offen | `einrichtung.ts` könnte bei Firefox ohne WebGL sofort abbrechen, statt alle Tests laufen zu lassen; auf dem Server Grafiktreiber für Firefox prüfen |
| Firefox (Kontrolle, 2026-11-15): Im Zuchtnotizbuch (`47-notizbuch`, normal und groß) bricht die Tabelle der erschlossenen Gene nicht über die Spalten des Buchs um – am 2026-11-22 auf Grid-Zeilenblöcke (`NotizbuchFenster.svelte`) umgestellt | Firefox-Lauf der Oberflächenprüfung 2026-11-15 | zur Abnahme | beim nächsten `--firefox`-Lauf (`47-notizbuch`) gegenprüfen |
| Firefox: Im Ei-Fenster wird das Bild im stehenden Kopf über `animation-timeline` kleiner. Kann der Browser das nicht, schneidet der Rand das Bild oben an; Name und Knöpfe bleiben zu sehen (U10, nur in Chromium geprüft) | Umbau U10, 2026-12-27 | offen | beim nächsten `--firefox`-Lauf `oberflaeche-ei.pw.ts` und `54e-lindwurm-ei` ansehen |
| Abschlussprüfung lokal (Rechenserver aus) mit 8 Workern: Bei 30 GB ging der Speicher aus, das System beendete einen Testbrowser („Target crashed“). Zwei Durchspieltests wurden rot, einzeln wiederholt grün | Abschlussprüfung 2026-12-26 | beobachten | lokal weniger Worker, wenn es wieder vorkommt; daneben keine Aufnahmen laufen lassen |
| Abschlussprüfung auf dem Rechenserver (8 Worker): In sechs Oberflächentests ging der WebGL-Kontext verloren („Grafikkarte verloren“), ohne Befund am Spiel; einzeln (lokal) wiederholt grün, der Lauf davor am selben Tag ohne Verlust. Ursache nicht geklärt | Abschlussprüfung 2026-12-28 (`302a1962`) | beobachten | kommt es wieder: Grafikspeicher und gleichzeitige Läufe auf dem Server mitschreiben, dann weniger Worker |

## Dokumente und Repo

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Rund 35 Zahl-Spiegelungen in den Systemdokumenten stehen noch (Regel 1 der Wurzel-`AGENTS.md`) | Strukturpflege 2026-11-15 | offen | nach und nach durch Verweise auf die Konstanten ersetzen, jeweils wenn ein Dokument angefasst wird |
| Liefernde Werkzeuge (`kiefer_teilen.py`, `maulinneres.py --liefern`, `augen_zu.py`, `teile_umzeichnen.py` des Spikes) schreiben nur die PNG; die WebP erzeugt `teile_webp.py` getrennt (ein Test meldet veraltete) | Laden nach Bedarf 2026-11-15 (aus drachen-darstellung.md, 2026-12-06) | offen | am Ende des Lieferns `teile_webp.py` aufrufen, sobald ein Werkzeug wieder angefasst wird |
| Öffentlicher Eingang zu breit: Der Index von Kern und Darstellung reicht rund 100 Werte und 150 Typen weiter, die außerhalb des Pakets niemand liest (`knip --include-entry-exports`, K7) | Unteragent K7 2026-12-07 | beobachten | nicht auf Vorrat kürzen (Regel 4); beim nächsten Umbau eines Moduls seine Weiterreichungen im Index mitprüfen. Ungenutzte Exporte innerhalb der Pakete hat K7 entfernt |
| Abschlussprüfung lokal mit vollem `/tmp` (tmpfs mit Kontingent je Nutzer): Fünf Durchspieltests wurden rot mit „Unknown system error -122“ (Kontingent überschritten) beim Schreiben der Testspuren; mit Kopie und Spuren auf der Festplatte am selben Commit grün | Abschlussprüfung G4/G8 2026-12-26 | offen | `abschluss.sh` vor dem lokalen Lauf freien Platz in `/tmp` prüfen lassen oder den Ordner wählbar machen |

## Test unter Volllast (2026-12-27)

- `stellwerte.test.ts` („gegnerNiveau“) braucht allein gut 8 s, reißt aber das Zeitlimit von 30 s, wenn alle Testteile und die Typprüfung gleichzeitig laufen. Bei fremder oder paralleler Last traf es auch `zeit.test.ts` („Post läuft nicht über“) und `vorladen.test.ts`; einzeln sind alle grün. Beobachten; bei Wiederholung den Test verkleinern statt das Limit zu erhöhen.
| Lokale Abschlussprüfung scheitert, wenn das Benutzerkontingent von `/tmp` (tmpfs) voll ist: „Unknown system error -122“, leere Fotos. Dazu verlor der Browser bei acht Workern mehrfach die Grafikkarte. Mit Temp-Ordner auf der Platte und vier Workern waren dieselben 34 Tests grün | Abschlussprüfung 2026-12-27 | offen | lokalen Lauf (`/tmp/dg-abschluss*`) auf die Platte legen und weniger Worker nehmen; alte Ordner in `/tmp` aufräumen |
