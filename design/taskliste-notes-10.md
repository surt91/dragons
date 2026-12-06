# Taskliste aus den Spieltest-Notizen 10 (2026-12-03)

Quelle: Notizen des Auftraggebers vom 2026-12-03 (20 Punkte). Entscheidungen des Auftraggebers stehen mit Datum dabei,
eigene Vorschläge als „abzunehmen“. Erledigte Tasks hier abhaken (`[x]`), Offenes, das bleibt, nach
`design/beobachtungen/` übertragen; wenn alle Tasks erledigt sind, die Datei löschen.

**Kennzeichen:** 🖥️ **Bildserver** (lokales ComfyUI / Qwen-Image 2.1, Skill `rechenserver`; ist der Server aus,
Bescheid geben statt auszuweichen) · 🍌 **Nano Banana** (`image-generator` in Antigravity) · ohne Kennzeichen: nur Code
und Texte.

**Reihenfolge-Vorschlag:** zuerst E1 (Kompatibilitäts-Schnitt), dann die kleinen Fehler (Block A), dann Texte und Erklärungen (B), dann die Umbauten im
Kern (C), zuletzt die Bild-Aufgaben (D), damit die Bildserver-Läufe gebündelt werden können. Jeder Task ist für sich
abschließbar und wird einzeln committet.

---

## E · Vorab: Kompatibilitäts-Schnitt vor 1.0

- [x] **E1 · Spielstände bis 1.0 ohne Kompatibilität, sauberer Anker zu 1.0 (Auftraggeber 2026-12-03).** *Entscheidung:
  Vor 1.0 dürfen Spielstände kaputtgehen.* **Als erstes erledigen**, vor allen Tasks, die die gespeicherte Form ändern
  (C1, C4, C8, C9, D1) – die brauchen dann keine Migration.
  1. **ADR:** Bis zur Veröffentlichung von 1.0 gilt Kern-Regel 5 nur eingeschränkt: Änderungen an der gespeicherten
     Form brauchen keine Migration und keinen eingefrorenen Stand; die Version bleibt bis 1.0 bei 7, ältere Stände
     laden mit dem vorhandenen Hinweis „Bitte beginne ein neues Spiel“. Mit 1.0 wird der Stand als Anker eingefroren,
     danach gilt Regel 5 wieder voll. Ausnahme in `packages/kern/AGENTS.md`/`CLAUDE.md` vermerken.
  2. **Schnitt:** `SPIELSTAND_VERSION` → 7, `AELTESTE_LADBARE_VERSION` → 7. In `speichern.ts` die Migrationen 2→6
     samt Hilfsfunktionen (`v4…`, `vonVersion2…5`, `mitArtklassenIds`, `leereZucht` …), `pruefeOhneSchema`, das
     Nachholen von `starteZeit` und die Altlasten in `ergaenzeAufzaehlungen` (Titel-Umschreibung, Artklassen-IDs,
     `trainieren`-Schwerpunkte, Kundschafterin, Granatring, Bruttemperatur-Normalisierung) entfernen. Den Mechanismus
     selbst (`migriere`, `MIGRATIONEN`, Hülle mit Genschema, Auffüllen wachsender Aufzählungen) behalten. Teststände
     `version-2…6*.json` löschen, einen frischen `version-7.json` anlegen.
  3. **Sonderfälle für alte Stände entfernen:** rund 60 Stellen in Kern und App („ältere Stände“, „fehlt bei älteren …“,
     z. B. `Ergebnis.direkt`/alte Leistungszahl in `wettbewerb-einheit.ts`, Rivalen-Rückfall in `rivalen.ts`, Brief-Ton,
     Gründung/Wappen-Vorgaben, Abenteuerbuch-Güte). Optionale Felder im `Spielstand` (rund 100 in `typen.ts`) einzeln
     prüfen: nur-wegen-Altständen-optional → Pflichtfeld; Felder, deren Fehlen eine Bedeutung hat (z. B. keine Blessur
     = gesund), bleiben.
  4. **Bedeutung statt Text speichern:** Meistertitel (heute Texte, daher `bereinigeTitel`) und Lebensbuch-Einträge
     (Texte, die `hortInfo` zerlegt – Kern-Regel 8) als Kennung mit Angaben speichern, Text beim Anzeigen ableiten.
     Die Fundstück-IDs dafür gemeinsam mit D1 festlegen (D1 baut dann nur noch die Hort-Seite und Bilder). Weitere
     gespeicherte Texte suchen (Briefe, Ergebnisse, Erinnerungen) und je entscheiden: Kennung oder bewusst
     eingefrorener Text (Briefe dürfen als „geschrieben“ bleiben).
  5. **Vorsorge für nach 1.0:** (a) Test, dass jede gespeicherte ID im Anker-Stand (Szenen, Stationen, Gegenstände,
     Gebäude, Gerüchte, Trophäen …) im heutigen Katalog existiert – Umbenennen fällt so sofort auf; (b) festgelegte
     Regel für Unbekanntes beim Laden (Fehler bei Genen/Wappen/Schwierigkeit, stilles Weglassen etwa bei gestrichenen
     Szenen im Abenteuerbuch) und an einer Stelle umgesetzt; (c) vor einer Migration legt die App eine Sicherung des
     alten Stands an (Speicherplatz bzw. Export). Teil (c) darf bis kurz vor 1.0 warten.
  6. **Prüfen:** `npm test`, `npm run typecheck`, Spielstand-Export/-Import als Vollpaket, alle Demo-Stände
     (`?demo=…`) laden, simulierter Spieler und Langzeit-Probe laufen. Im Stand vermerken: eigene Spielstände des
     Auftraggebers laden danach nicht mehr.
  *Erledigt 2026-12-04* (ADR 0038, Commits `0b30741`, `4c2221e`, `cac2090`, `d8fe290`): Version 7 ohne Migrationen, Bereiche
  als Pflichtfelder, Titel als `DrachenTitel` (Siegertitel ohne Jahr), Andenken-Katalog `HORTSTUECKE` (20 IDs, für D1)
  und `LebensbuchEintrag.hort`, `ohneUnbekannteIds`, ID-Test gegen die Kataloge. Langzeit-Probe identisch mit dem
  Stand davor. Teil 5c (Sicherung vor Migration) wartet bis kurz vor 1.0 (`beobachtungen/technik-und-pflege.md`).

## A · Fehler und kleine Korrekturen

- [x] **A1 · Lebensbuch wechselt zu „Tabs“ (Punkt 14).** Die Griffmulden hängen in `packages/app/src/stil/spiel.css`
  (ab Z. ~976/1144) an `.fenster-inhalt > .reiter:first-child`. Vermutung: Sobald vor dem Register ein anderes Element
  steht (Hinweis, Erinnerungsleiste, Meldung …), greift `:first-child` nicht mehr und das Fenster fällt auf die
  normalen Reiter zurück. Ursache im Lebensbuch (`SteckbriefFenster.svelte`) nachstellen, die Bindung der Griffmulden
  robust machen (eigene Klasse/Eigenschaft am Register statt Positionsselektor) und alle Buch-Fenster prüfen.
  Bildschirmfoto: Lebensbuch vor und nach dem auslösenden Ereignis.
  *Erledigt 2026-12-04:* Ursache war der Ehrentitel vor dem Register; die Griffmulden hängen jetzt an der Klasse `daumenregister` (`Register.svelte`).
- [x] **A2 · Reiter springen beim Klick (Punkt 20).** In allen Fenstern mit Reitern (`Register.svelte` und die Fenster,
  die `.reiter` nutzen: Menü, Händler, Kinderstube, Anschlagbrett, Pläne, Standardtafel, Jahreswertung, Farbschlag,
  Werkstatt) stehen die Reiter an fester Stelle: Fenster behalten ihre Oberkante (keine vertikale Zentrierung nach
  Inhaltshöhe), die Reiterleiste scrollt nicht mit, nur der Inhalt darunter. Gemeinsam mit A1 lösen (selbe CSS-Stelle).
  Bildschirmfotos: zwei Reiter desselben Fensters, Reiterleiste deckungsgleich.
  *Erledigt 2026-12-04:* Fenster mit Reitern hängen oben an der Fensterschicht, die Reiterleiste bleibt beim Scrollen stehen (`spiel.css`).
- [x] **A3 · Steckbrief-Balken ausrichten (Punkt 5).** Alle Wertbalken im Steckbrief (`SteckbriefFenster.svelte`,
  Vergleich mit Art/Potenzial aus Commit 93a0e0b) beginnen und enden auf derselben Linie: Bezeichnungen in einer Spalte
  fester Breite (CSS-Grid über alle Zeilen statt je Zeile), Zahlen rechts in eigener Spalte. Bildschirmfoto.
  *Erledigt 2026-12-04:* Werte, Wesen und Zucht in einem Raster (`wertraster`, WertZeile als subgrid), Zahlen rechtsbündig.
- [x] **A4 · Schau: Fokus von Leertaste und Zahlentasten (Punkt 9, Teil 2).** `minispiele/schau/SchauSpiel.svelte`:
  Tasten wirken manchmal nicht. Prüfen, wo die Tastatur gehört wird (Element mit `tabindex="-1"` vs. `window`), was nach
  Klick auf Knöpfe/Info den Fokus stiehlt, und auf einen Fensterweiten Tastenhörer umstellen, der nur bei offenem Spiel
  und ohne fokussiertes Eingabefeld greift. Leertaste darf keinen fokussierten Knopf doppelt auslösen. Test im Browser
  mit Maus-Klick zwischendurch.
  *Erledigt 2026-12-04:* Die Spielbühne hört Tasten fensterweit in der Einfangphase (alle Minispiele), außer bei Eingabefeldern und einem anderen Fenster darüber.
- [x] **A5 · Verband und Kräuter bei geschonten Drachen entfernen (Punkt 8).** Anhänger `stall/verband` an der Stalltür
  und in der Box (`raeume/hilfen.ts` `verband()`, Aufrufe in `raeume/stall.ts` und `raeume/box.ts`) entfernen; Bild aus
  Manifest/Pipeline nehmen, wenn nichts mehr darauf verweist. Die Schonung bleibt erkennbar über Hotspot-Text,
  Steckbrief und Pinnwand (prüfen, dass sie dort steht). Bildschirmfotos Stall und Box.
  *Erledigt 2026-12-04:* Verband an Stalltür und Box entfernt; das Bild bleibt für den Steckbrief. Die Schonung steht neu als Pinnwand-Zettel (`schonung`).
- [x] **A6 · Box: Porträt überlappt den Bilderrahmen links (Punkt 3, Teil 1).** Lichte Weite des Rahmens für das
  Drachenporträt in der Box nachmessen (wie `RAHMEN.innen` im Trophäenzimmer) und das Porträt in die lichte Weite
  setzen; Test wie im Trophäenzimmer („Bild bleibt in der lichten Weite“). Bildschirmfoto bei allen drei Box-Stufen.
  *Erledigt 2026-12-04:* Gemeinsamer Helfer `bilderrahmen()` für Box und Erinnerungswand; Test über alle drei Box-Varianten.
- [x] **A7 · Doppelte Gerüchte (Punkt 18).** Der Kern vergibt ein Gerücht nur einmal (`ausflug.ts` Z. ~342/523), aber
  einige Szenentexte erzählen ein Gerücht, auch wenn es schon bekannt ist (z. B. `glocke` aus der Ruinen-Szene
  `ausfluege.ts` ~551 *und* aus `horn-geschenk`), oder das Gerücht gehört zu einem bereits abgeschlossenen Abenteuer.
  Aufgaben: (1) alle Quellen je Gerücht auflisten (Szenen, Expeditionen, Briefe); (2) Ursache der Meldung „neues
  Gerücht“ ohne nachgehbares Ziel finden (bekannt, abgeschlossen oder gesperrt durch fehlende Gegenstände?);
  (3) Szenen mit bereits bekanntem/erledigtem Gerücht nicht mehr ziehen bzw. eine Textvariante ohne Gerücht nutzen;
  (4) die Meldung nur zeigen, wenn wirklich ein neues Gerücht dazukam *und* „Gerücht nachgehen“ dafür möglich ist,
  sonst den Grund nennen (z. B. „dafür fehlt noch ein Seil“). Test über mehrere Seeds: keine Meldung ohne Neuzugang.
  *Erledigt 2026-12-04:* Quellen je Gerücht und offene Punkte in `beobachtungen/drachenleben-und-abenteuer.md`; freie Szenen mit bekanntem Gerücht kommen nicht mehr (Rückfall, wenn am Ziel sonst nichts bliebe); die Meldung nennt „nachgehen“ oder den Grund (`geruecht-folge.ts`); Tests in `geruechte.test.ts`.

## B · Texte und Erklärungen

- [x] **B1 · Kinderstube: „bleibt in deiner Linie“ und „Schwerpunkte werden frei“ (Punkt 4).**
  `KinderstubeFenster.svelte` Z. ~154–164. Ausformulieren, was es für den Spieler bedeutet: Linie = zählt weiter zu
  deiner Zucht (Stammbaum, eintragbar ins Zuchtbuch → Farbschläge, Rückdeckung); „Schwerpunkte werden frei“ = die
  Wochen-Zuwendung, die auf dieses Jungtier verteilt war, kann neu verteilt werden (nur zeigen, wenn es tatsächlich
  Schwerpunkte hatte). Info-Verweise `linie`, `zuchtbuch`, `schwerpunkt` anhängen. Texte nach
  `design/oberflaeche/texte-und-hilfen.md`.
- [x] **B2 · Training verständlich machen (Punkt 7).** Erst klären und aufschreiben, wie Training heute wirkt (Wochenlauf
  im Kern: Wer trainiert – Personal, Plan der Jahreszeit, Selbst trainieren? Braucht es den Trainingsplatz/eine Anlage?
  Was ändert ein Coach, was der Lehrauftrag?). Dann in der Oberfläche sichtbar machen: am Trainingsplatz und im Kontor
  eine Zeile je Drache „trainiert gerade: … (durch …)“, fehlende Voraussetzung als Grund („kein Personal für
  Flugtraining“), Katalogeintrag „Training“ mit dem Ablauf. Vorschlag zur Darstellung vorher dem Auftraggeber zeigen
  (Bildschirmfoto), da es eine Oberflächenentscheidung ist.
  *Stand 2026-12-04: Vorschlag umgesetzt (Fenster „Training“ über Pinnwand und Menü, Abschnitt „Trainiert hier nach Plan“ je Anlage, Katalogeintrag `training`, Ablauf in `systeme/aufzucht.md`); Abnahme durch den Auftraggeber offen. Befund: Die Standardpläne trainieren nicht (Beobachtung in `spielgefuehl-und-balancing.md`). Auf Wunsch des Auftraggebers kam die Trainingstafel am Trainingsplatz dazu; die Trennung von Futter und Training folgt in B5.*
- [x] **B3 · Wofür der Championpokal? (Punkt 13).** Beim Anklicken eines Pokals (und im Hotspot-Text) Anlass, Jahr,
  Drache und Veranstaltung nennen („Championpokal · Königliche Schau 3. Jahr · gewonnen von …“). Prüfen, ob der Kern den
  Anlass am Stück speichert (`kern/spiel/trophaeen.ts`); falls nicht, ableiten oder als Feld ergänzen
  (nach E1 ohne Migration). Gilt für alle Trophäen-Arten, nicht nur den Championpokal.
- [x] **B4 · Klauen statt Pfoten in der Schau (Punkt 9, Teil 1).** Pfoten-Symbole in `minispiele/schau/SchauSpiel.svelte`
  / `schau/zeichnen.ts` und Katalogtext durch Krallen ersetzen (gezeichnetes SVG-Symbol, kein Bild nötig).
- [x] **B5 · Futter und Training trennen (Nachtrag Auftraggeber 2026-12-04).** *Entscheidung: vor 1.0 umsetzen; das
  Training soll nicht mehr „Futterplan“ heißen, Futter wird im Stall festgelegt, Training am Trainingsplatz.* Heute
  steckt die Disziplin im Plan (`Plan.training`, `kern/spiel/typen.ts`), und die Standardpläne „Aufzucht“ und
  „Erhaltung“ trainieren nicht – wer am Trog nichts umstellt, trainiert keinen Drachen. Vorschlag (abzunehmen mit dem
  ADR):
  1. **Kern:** Training als eigene Angabe am Drachen (`training: Disziplin | null`), `Plan` nur noch Futter; nach E1
     ohne Migration. Wochenlauf (`entwickleDrache`), `trainingsstand`, Versorgung (Mehrbedarf `trainingsBedarf` aus der
     Angabe am Drachen) und Rivalen/Vorführstände nachziehen. Neue Aktion zum Setzen samt `pruefe…`.
  2. **Freischalten:** *Auftraggeber 2026-12-04: kein Vorgabe-Training, ab Werk „Kein Training“; eine Disziplin ist
     erst mit ihrer Anlage wählbar.* Schlüpflinge trainieren nicht, Jungdrachen halb wie heute.
  3. **Futterpläne** ohne Training umbenennen (etwa „Kraftfutter“, „Glanzfutter“, „Feuerfutter“ statt „Renntraining“
     usw., `START_PLAENE` in `neues-spiel.ts`); Futterplan-Fenster und Plan-Editor ohne Trainingsfeld.
  4. **Oberfläche:** Im Fenster „Training“ (Trainingstafel am Trainingsplatz, Pinnwand, Menü) je Drache die Disziplin
     wählen oder „kein Training“; der Knopf „Plan ändern“ entfällt dort. Abschnitt „Trainiert hier nach Plan“ je Anlage
     heißt dann „Trainiert hier“. Eine Anlage bleibt keine Pflicht.
  5. **Texte und Doku:** Katalog `futterplan` und `training`, `systeme/aufzucht.md`, ADR (Training getrennt vom Futter).
  6. **Prüfen:** Langzeit-Probe auf dem Rechenserver, weil mit der Vorgabe künftig fast jeder Drache trainiert (Ligen,
     Siegquoten, Futterkosten); Durchspieltest und Oberflächenprüfung der betroffenen Fenster.
- [x] **B6 · Erfahrung spürbar machen und im Lebensbuch zeigen (Nachtrag Auftraggeber 2026-12-04).** *Entscheidung:
  vor 1.0 umsetzen.* Heute hebt Erfahrung (0–100 je Disziplin) den Basiswert um höchstens 8 % (`ERFAHRUNG.bonus`,
  `daten/drachenleben.ts`); gemessen sind nach zwei bis drei Jahren etwa +5 %. Zu sehen ist sie nur als Zahlenzeile im
  Steckbrief und als „Erfahrung +x“ im Ergebnisfenster. Vorschlag (abzunehmen):
  1. **Stufen mit Namen** je Disziplin (etwa Neuling, Geübt, Erfahren, Routinier, Veteran) als Tabelle im Kern, jede mit
     ihrer Wirkung („+6 % im Rennen“); Schwellen und Wirkung an einer Stelle.
  2. **Höchstwert anheben** auf etwa 12–15 %, festgelegt erst nach einer Langzeit-Probe auf dem Rechenserver. Starts
     bleiben die Hauptquelle, Training bringt wenig.
  3. **Lebensbuch:** oben ein Laufbahn-Kopf (je Disziplin Stufe mit Balken, Starts, Siege, Titel) und ein Eintrag in
     der Chronik beim Erreichen einer neuen Stufe („Ist jetzt ein Routinier im Rennen.“).
  4. **Steckbrief** zeigt Stufen statt roher Zahlen; Ergebnisfenster meldet einen Stufenaufstieg. Katalog `erfahrung`
     mit Stufen und Wirkung; `systeme/drachenleben.md` (Laufbahn und Erfahrung) nachziehen.
  Reihenfolge: nach B5, weil beide den Wochenlauf und das Lebensbuch berühren.
  *Stand 2026-12-04: Punkte 1, 3 und 4 umgesetzt (ADR 0040: Stufen Neuling bis Souverän, `mitErfahrung` mit Lebensbuch-Eintrag, Laufbahn im Lebensbuch, Stufen im Steckbrief). Das Ergebnisfenster meldet einen Aufstieg durch einen Start. Auf Wunsch des Auftraggebers stehen Training, Techniken, Erfahrung und Wettbewerbe auf einer eigenen Seite „Laufbahn“ im Steckbrief. Höchstwert auf Wunsch des Auftraggebers direkt 15 % (2026-12-04).*

## C · Umbauten an Abenteuern und Minispielen (Kern)

*Auftraggeber 2026-12-04: Block B abgenommen; Block C ohne Zwischenabnahmen durcharbeiten, danach Abschlussprüfung und
Push. **Szenenbilder:** Der Agent schreibt die Prompts nach [Bildaufträge Block C](bildauftraege-block-c.md), der
Auftraggeber erzeugt die Bilder selbst und legt sie bereit; bis dahin nutzen neue Stationen vorhandene Szenenbilder.
C10 ist zurückgestellt (Formate gemeinsam erarbeiten). C12: Epilog-Szene ja.*

- [x] **C1 · Drachenpost: drei Briefe gleichzeitig (Punkt 1).** *Entscheidung Auftraggeber 2026-12-03: alle drei Ziele
  gleichzeitig verfügbar.* Kern: `AbenteuerStation` bekommt eine Möglichkeit für ungeordnete Stationen (z. B. eine
  Gruppe, deren Stationen alle nur das Gerücht bzw. die Station vor der Gruppe verlangen; die Station nach der Gruppe
  verlangt alle der Gruppe). Daten in `abenteuerketten.ts` (`drachenpost`, Z. ~739): Forsthaus, Sennhütte, Salzhafen
  parallel; Abschlussbrief, Posttasche, Beiname und Gerücht `netzdieb` erst nach dem dritten zugestellten Brief
  (Abschluss-Text bzw. eigene kurze Schlussstation passend zu C3). Texte anpassen („der zweite Brief“ usw. entfernen).
  Abenteuerbuch zeigt die drei offenen Ziele nebeneinander; simulierter Spieler (Kern-Regel 13) und Tests über Seeds.
  Gespeicherte Form: nach E1 ist keine Migration nötig.
  *Stand 2026-12-04:* Stationen mit `nebenDerVorigen` bilden eine ungeordnete Gruppe (`abenteuerAbschnitte`); Spuren,
  „Gerücht nachgehen“ (jetzt mit Ziel) und Buch (`naechste`, nebeneinander) zeigen alle offenen Ziele. Schlussstation
  `post-poststube` (am selben Tag, am Ziel des Ausflugs) bringt Tasche, Brief, `netzdieb` und – geöffnet über
  Geschwindigkeit – `eilbote`; Szenenbild vorläufig `post-hohlweg`. Test über alle sechs Reihenfolgen.
- [x] **C2 · Kein Schrittmacher in Renn-Proben (Punkt 2).** *Entscheidung Auftraggeber 2026-12-03: in allen
  Renn-Proben (Schlucht, Brandung) weg; in Wettbewerben bleibt er.* App: `minispiele/Rennen.svelte` /
  `rennen/zeichnen.ts` ohne Schrittmacher und Windschatten, wenn eine Probe läuft. **Kern:** Die Schwelle einer Probe
  wird aus simulierten Bezugsläufen berechnet (`PROBE`, `minispiele.ts` ~Z. 495) – die Simulation muss dann ebenfalls
  ohne Windschatten laufen (`minispiele/rennlauf.ts`), sonst stimmt die Schwierigkeit nicht. Sogflug-Meistertechnik
  wirkt in Proben folgerichtig nicht (im Tooltip/Katalog vermerken). Beobachtung `wettbewerbe.md` nachziehen.
  Schwierigkeit der Proben mit der Langzeit-Probe gegenprüfen.
  *Stand 2026-12-04:* erledigt – `Schrittmacher` (`mit`|`ohne`, `SCHRITTMACHER` in `daten/minispiele.ts`) an der
  Strecke, Proben über `PROBE.schrittmacher` ohne Windschatten in Spiel, Zeichnung und Bezugsläufen; Schwelle
  unverändert (sauberer Lauf), bester Lauf 0,1–0,35 s langsamer; Messung in `beobachtungen/wettbewerbe.md`.
- [x] **C3 · Nach jeder Probe eine Schlussstation (Punkt 15).** *Entscheidung Auftraggeber 2026-12-03: eigene
  Schlussstation.* Alle Ketten in `abenteuerketten.ts` (und Schatzsuchen/Expeditionen prüfen), deren letzte Station
  eine Probe ist, bekommen eine kurze Schlussstation `amSelbenTag` mit Text, ein bis zwei Wahlen und eigenem
  Szenenbild; Fundstück, Beiname, Brief und Gerücht wandern aus dem Probenergebnis dorthin. Erst Liste der betroffenen
  Ketten erstellen (bekannt: u. a. `stummeGlocke` – entfällt ggf. durch C4, `netzdieb`, `drachenpost` je nach C1).
  🍌 **Nano Banana:** ein Szenenbild je neuer Schlussstation (3:2-Standardformat, Darstellung `ganz|nah|ohne` nach
  ADR 0032), Einbau ins Manifest.
  *Stand 2026-12-04:* Schlussstationen für Kaltes Licht, Gefallenen Stern, Drachenpost (C1), Netzdieb (nach der
  Brandung) und alle vier Schatzsuchen (Schlussschritt nach der Grabung); Glocke und Gruft bleiben für C4/C12. Alle 8
  Szenenbilder am 2026-12-06 eingebaut (`input/` → WebP + Manifest, Ersatzbilder entfernt); Proben mitten in Ketten
  siehe [Beobachtungen](beobachtungen/drachenleben-und-abenteuer.md).
- [x] **C4 · Glocke: erst sehen, später holen (Punkt 17).** *Entscheidung Auftraggeber 2026-12-03.* Kette
  `stummeGlocke` (`abenteuerketten.ts` ~Z. 220) und L4-Reihenfolge umbauen: Beim ersten Besuch sieht man die bereifte
  Glocke und den Fahlen, flieht aber **ohne** Glocke (kein Bannstück, kein neuer Raum). Odila (`odila`-Kette) erklärt
  Grauschwinge und was Bannstücke sind; erst danach (Voraussetzung: Odila-Station erlebt bzw. eigenes Gerücht) kommt
  die Rückkehr-Station, in der man die Glocke als **erstes Bannstück** birgt; erst dann Brief/Raum (Halle des Wächters).
  Woher man von Odila erfährt, muss aus der Glocken-Episode plausibel folgen (z. B. die Inschrift der Drachenreiter →
  Hinweis auf die Chronistin). Abhängigkeiten zu den übrigen Bannstück-Ketten, Abenteuerbuch-Texten, dem Brief zur Tür
  und den Demo-Ständen (`lib/demo.ts`) nachziehen; nach E1 keine Migration nötig.
  🍌 **Nano Banana:** Szenenbild(er) für die neue Rückkehr-Station (und ggf. die geänderte erste Station).
  *Erledigt 2026-12-06:* `glocke-kapelle` (Dohlen-Gießerzeichen) → `glocke-sichtung` (Flucht ohne Glocke, Gerücht `odila`) → erst nach `odila-stube` (`nachStationen`) folgen `glocke-mittag` → `glocke-schlucht` → Schlussstation `glocke-heimweg` (`bannstueckGlocke` + Gewölbe-Brief). Bildprompts in `bildauftraege-block-c.md`, Ersatzbilder bis dahin eingetragen.
- [x] **C5 · Plausibilität aller Abenteuer (Punkt 16).** *Entscheidung Auftraggeber 2026-12-03: alle prüfen, Liste
  vorlegen, dann umschreiben.* Bekannte Fälle: (a) `horn-geschenk` (Proviant-Wahl): Das Gerücht `glocke` entsteht aus
  einem Blick des Alten – stattdessen nachvollziehbar machen (z. B. legt der Alte etwas aus seinem Hort hin – ein
  bereifter Bronzesplitter/ein Stück Glockenspeise – und blickt zu den Ruinen); (b) `horn-pruefung` „Dem Gipfelsturm
  standhalten“ / „Dem Eissturm trotzen“: das Szenenbild zeigt gutes Wetter – Text ans Bild anpassen oder Bild neu.
  Vorgehen: alle Ketten-, Schatzsuchen- und Ausflugsszenen gegen ihr Szenenbild und auf die Frage „Wie erfährt man das
  Gerücht?“ lesen; Liste der Funde mit Vorschlag in `design/beobachtungen/drachenleben-und-abenteuer.md` → dem
  Auftraggeber vorlegen → nach Freigabe umschreiben. 🍌 **Nano Banana** nur, falls ein Bild statt des Textes geändert
  wird.
  *Erledigt 2026-12-06 (ohne Zwischenabnahme, Auftraggeber 2026-12-04):* Alle Gerüchtquellen und Text-Bild-Stellen geprüft und umgeschrieben (`horn-geschenk`, `horn-pruefung`, `gruft-begegnung`, `wald-baumstamm`, `nebelinseln-landung`, `kueste-wellen`, `nebelinseln-lied`, `bergsee-einsiedelei`, `handschuh-fund`, `namensband-fund`, `steinei-fund`); offene Kleinpunkte in [Beobachtungen](beobachtungen/drachenleben-und-abenteuer.md).
- [x] **C6 · Ranken-Probe mit statischen Ranken und Brenn-Animation (Punkt 11).** Probe `ranken`
  (`PROBEN_KULISSEN`, Zielschießen-Bahn `weite`, 3 Ziele): statt neu erscheinender Zielscheiben stehen die Ranken von
  Anfang an fest im Bild (als Ziele über der Kulisse `minispiele/kulisse-probe-ranken`); ein Treffer lässt die
  getroffene Ranke sichtbar verbrennen (kurze Animation: Glut, Schwärzen, Zerfallen). Kern prüfen: Zeit je Ziel/
  Reihenfolge der Ziele bei statischen Zielen; Schwelle neu messen. Die erwarteten „Zeiger-Befunde“ der
  Abschlussprüfung (einer in der Ranken-Probe) ggf. anpassen. 🖥️ **Bildserver (optional):** Rankenbüschel als
  freigestellte Einzelteile, falls gezeichnete Ranken nicht reichen.
  *Stand 2026-12-05:* erledigt – Ranken im Canvas gezeichnet (kein Bildserver), `ZielAufstellung` `stehend` im Kern
  (alle Ziele stehen, links nach rechts, Reihenfolge und Zeit wie bisher), Brand in drei Stufen; Schwelle unverändert
  (Median 9), Zeiger-Befund der Ranken-Probe bleibt; Einzelheiten in `beobachtungen/wettbewerbe.md`.

- [x] **C7 · Alle Abenteuertexte auf Nachvollziehbarkeit und Logik prüfen (Nachtrag Auftraggeber 2026-12-03).**
  Ergänzt C5 (dort: Gerüchtquellen und Text-Bild-Widersprüche) um die erzählerische Logik: Wird jedes Ding, jede Figur
  und jede Handlung eingeführt, bevor sie gebraucht wird? Weiß der Spieler, woher etwas kommt und warum er es tut? Folgt
  jede Station aus der vorigen? Gilt für alle Abenteuerketten, Schatzsuchen, Expeditionen und mehrteiligen
  Ausflugsszenen, jeweils über alle Wahlen hinweg gelesen (auch die per Wesen/Wert geöffneten).
  **Bekannter Fall – Netzdieb** (`abenteuerketten.ts` `netzdieb`, Gerücht in `abenteuer.ts`): Die grünen Glaskugeln
  wirken unmotiviert. Gemeint sind wohl die gläsernen Schwimmer, die die Fischernetze oben halten und die der junge
  Seedrache sammelt – das sagt aber nirgends jemand. Außerdem bietet „Eine Glaskugel auslegen“ eine Kugel an, die der
  Spieler nie bekommen hat. Mindestens: ein klärender Satz früh in der Kette (z. B. der Fischer bzw. Kapitänin Wiebke:
  an jedem Netz hängen grüne Glasschwimmer, und genau die verschwinden mit) und eine Herkunft der ausgelegten Kugel
  (vom Fischer geliehen). Wenn das nicht reicht: die Kette großflächig umschreiben (Ablauf Steg → Brandung → Grotte,
  Motiv des Seedrachen, Belohnung). Zusammen mit C2 (Brandung ohne Schrittmacher) und C3 (Schlussstation) planen.
  Vorgehen wie C5: Funde mit Vorschlag in `design/beobachtungen/drachenleben-und-abenteuer.md` sammeln, dem
  Auftraggeber vorlegen, nach Freigabe umschreiben; C5 und C7 können als ein Durchgang laufen.
  🍌 **Nano Banana:** neue oder geänderte Szenenbilder, wo ein Umschreiben das Bild betrifft (z. B. sichtbare Glasschwimmer
  an den Netzen am Steg).
  *Erledigt 2026-12-06:* `netzdieb` vollständig auf Glasschwimmer, Herkunft vom Steggeländer und klares Motiv des Seedrachen umgeschrieben (alle 5 Bilder zeigten die Glasschwimmer bereits); dazu doppelte `harfensaiten` in `handschuh-ufer` entfernt, Werkbank-Zutaten (`glockenbronze`, `laternenkappe`) erst nach der Probe in die Schlussstation gelegt, `odila-stube` um `GRAUSCHWINGE_RUHT`-Text ergänzt, fehlende Einführungen/Übergänge in `bruch-mitte`, `brunnen-schreihals`, `leuchten-feuer`, `geroell-rutsch`, `lichterfest-spirale`, `wildweiden` und `reiter-keller` behoben.

- [x] **C8 · Echtes Rennen mit sichtbarem Feld als besonderes Ereignis (Nachtrag Auftraggeber 2026-12-03).**
  Vorbild ist der K.-o.-Kampf (ADR 0034/0036): Der Alltag bleibt beim Zeitrennen, ein besonderer Termin bekommt eine
  eigene Rennart. *Entscheidungen des Auftraggebers vom 2026-12-03:*
  - **Termin:** das Rennen der **Meisterschaft**, je Liga. Nach C9 ist das die Rennmeisterschaft im Sommer (Woche 11);
    das Kampfturnier zieht dann in den Winter. Alle anderen Festtage bleiben Zeitrennen mit Schrittmacher und Marken
    auf der Streckenleiste.
  - **Format:** **ein Lauf mit dem ganzen Feld**; der Platz ist der Zieleinlauf.
  - **Beide Rennklassen:** Flug- und Bodenrennen (Felspfad) am Termin als echtes Rennen, gleiche Mechanik, andere
    Kulisse wie heute.
  - **Kein Schrittmacher.** Die Gegner nutzen keinen Windschatten und beeinflussen sich nicht gegenseitig. Da die
    Drachen in unterschiedlichen Tiefen gezeichnet werden, nutzt auch der eigene Drache keinen Windschatten (Sogflug
    wirkt hier nicht, im Katalog/Tooltip vermerken).
  - **Trophäe:** eigener **Rennpokal je Liga** (Dorf, Regional, Königlich), sichtbar unterschieden von Rennpokal,
    Meisterpokal und Turnierpokal.

  Umsetzung, zuerst als **ADR** (Rennart neben dem Zeitrennen, analog `Kampfart`/`Wettbewerbsmodus`, ADR 0034/0036)
  zur Abnahme vorlegen:
  - **Kern:** Aufzählung der Rennart (z. B. `zeit` | `feld`) mit Vollständigkeitsprüfung; Festtag Woche 11 setzt sie
    für Flug- und Bodenrennen. Für jeden Gegner ein **ganzer simulierter Flug** (Spur über die Zeit: Position, Höhe,
    Sprint/Thermik, Torfehler) aus seinen Fahrwerten und seiner Führungsgüte (`FUEHRUNG`, ADR 0021), deterministisch
    über einen eigenen Zufallsstrom (Kern-Regel 7) – der Gegner fliegt im Bild genau die Zeit, die gewertet wird
    („Was man sieht, wird gewertet“). Simulation und Wertung (`rennlauf.ts`) ohne Windschatten für alle; Personal und
    Assistenzmodus laufen wie bisher über die Bezugsläufe. Jahreswertung, Preisgeld (Meisterschaft) und Ruf wie beim
    bisherigen Meisterschaftsrennen; simulierter Spieler (Kern-Regel 13) und Langzeit-Probe nachziehen.
  - **App/Darstellung:** Alle Starter fliegen gleichzeitig als animierte Papierfiguren (Rivalen mit ihrem Aussehen,
    Gastgestüte im Bodenrennen), gestaffelt in mehreren Tiefenebenen hinter/vor der Bahn des eigenen Drachen, mit
    Siegel oder Namensfähnchen; Zwischenstand-Leiste mit Positionen statt Podest-Marken; Zieleinlauf mit Reihenfolge.
    Leistung prüfen (6–8 Figuren gleichzeitig, auch bei 1280×720 und in Firefox).
  - **Trophäen:** neue Trophäen-Art im Kern (`TROPHAEEN_ARTEN`) samt Ausstellungsregeln im Trophäenzimmer.
    🍌 **Nano Banana:** drei Rennpokale (Dorf, Regional, Königlich) im Stil der Turnierpokale.
  - Bezug zu C2 (keine Schrittmacher in Proben): Die Darstellung „ohne Schrittmacher“ gemeinsam bauen.
  *Erledigt 2026-12-06 ([ADR 0042](entscheidungen/0042-echtes-rennen-im-feld.md)):* `Rennformat` (`zeit` | `feld`), Woche 11 Flug- und Bodenrennen ohne Schrittmacher/Windschatten, deterministische Gegnerläufe (`erzeugeGegnerPilot`, `feldRenngegner`) für identische Zeiten in Bild und Rangliste, Live-Feld in Tiefenebenen mit Namensfähnchen und Live-Rangliste in `Rennen.svelte`/`RennSpiel.svelte`/`zeichnen.ts`, Trophäen-Art `rennpokal` je Liga (3 Bildprompts in `bildauftraege-block-c.md`, vorläufiger Rückfall auf Renn-Meisterpokal).
- [x] **C9 · Meisterschaften über das Jahr verteilen (Nachtrag Auftraggeber 2026-12-03).** *Entscheidung: je Disziplin
  eine Meisterschaft in einer anderen Jahreszeit, jeweils am zweiten Festtag der Jahreszeit:* **Schau im Frühling
  (W5, Blütenfest), Rennen im Sommer (W11), Zielschießen im Herbst (W17, Herbstmarkt), Kampf im Winter (W23,
  Wintersonnwende).** An diesen Tagen laufen die übrigen Disziplinen als normaler Festtag.
  - **Kern:** `FesttagDef.meisterschaft: boolean` wird zur Disziplin der Meisterschaft (z. B. `meisterschaft?:
    Disziplin`), mit Vollständigkeitsprüfung „jede Disziplin genau eine Meisterschaft im Jahr“ (Test).
    `FESTTAGE` (`daten/wettbewerb.ts` ~Z. 532) umstellen: W11 wird ein gewöhnlicher Kampfliga-Spieltag, W23 das
    Kampfturnier. Damit spielt die Kampfliga ihre 7 Spieltage vor dem Turnier, die Setzliste ist die ganze Tabelle
    (`ligatabelleBisWoche`); prüfen, ob die Kampfliga-Ehrung und die Jahresehrung in W24 dann noch passen.
    Alle Nutzer von `meisterschaft` anpassen (rund 13 Dateien: `festtage.ts`, `wettbewerb*.ts`, `trophaeen*.ts`,
    `zeit.ts`, `halte.ts`, `trainingsplatz.ts`, `abenteuer-probe.ts`, `speichern.ts` …): Preisgeld-Faktor, Meistertitel
    „bis zur nächsten Meisterschaft“ je Disziplin, Meisterpokal, Halte, Einladungstexte der vier Festtage.
  - **Balancing:** Langzeit-Probe; Titelverlauf, Preisgeld je Jahr und Turnier-Setzliste vergleichen.
  - **Doku:** neues ADR (ändert ADR 0013, 0034 und den Termin aus C8), `systeme/wettbewerbe.md`, Katalogtexte.
  *Erledigt 2026-12-05 ([ADR 0041](entscheidungen/0041-meisterschaften-ueber-das-jahr.md)):* `FesttagDef.meisterschaft`
  ist die Disziplin, Woche 11 heißt „Rosenfest“ und ist ein Kampfliga-Spieltag, das Kampfturnier läuft zur
  Wintersonnwende nach allen sieben Spieltagen; Meistertitel je Disziplin ein Jahr; Anschlagbrett und Kalender nennen
  die jeweilige Meisterschaft. Namen und Texte abzunehmen ([Beobachtungen](beobachtungen/wettbewerbe.md)).
- [x] **C10 · Besonderes Format für Schau- und Zielschieß-Meisterschaft ([ADR 0043](entscheidungen/0043-meisterschaftsformate-schau-und-zielschiessen.md), entschieden 2026-12-06).**
  - **Schau (W5, Blütenfest):** Richtergremium (3 Richter gleichzeitig am Pult, 3 Tafeln, Mittelwert) + Finalring „Best in Show“ der Top 3 gleichzeitig im Ring; Vorrunde (Erscheinung + 2 Runden, Cut auf Top 3) + Finalkür (1–2 Runden) zählen zusammen. Eigene Trophäe je Liga: `ehrenrosette` (🍌 **Nano Banana**, 3 Bilder).
  - **Zielschießen (W17, Herbstmarkt):** 3-Etappen-Ausscheidungsschießen: Etappe 1 = 2 Weitziele (8 → 5), Etappe 2 = 2 Tonkrüge (5 → 2), Etappe 3 Finale = großes Scheibenduell (0:0-Neustart, eigener Drache links, Gegner-Drache sichtbar rechts, große gemeinsame Scheibe in der Mitte, je 3 Schüsse abwechselnd bei gleichem Wind, markierte Brandflecken, Stechschuss nach Mittelpunkts-Abstand bei Gleichstand). Eigene Trophäe je Liga: `schuetzenpokal` (🍌 **Nano Banana**, 3 Bilder).
  - Anschlagbrett-Formattext, Katalog, simulierter Spieler und Tests nachziehen.
  *Erledigt 2026-12-06 (Commits `279b4c0`, `657410b` + 6 Trophäenbilder):* Schau-Meisterschaft (`Schauformat`, `ehrenrosette`, 3er-Gremium + 3 Tafeln + Vorrunden-Cut + Finalring mit 3 Drachen) und Zielschieß-Meisterschaft (`Schiessformat`, `schuetzenpokal`, 3-Etappen-Ausscheidung 2 Weitziele → 2 Tonkrüge → Scheibenduell mit sichtbarem Gegner rechts & Stechen) in Kern, App und Anschlagbrett umgesetzt; alle 6 Nano-Banana-Trophäenbilder (`ehrenrosette-*`, `schuetzenpokal-*`) erzeugt, freigestellt und ins Manifest geliefert.
- [x] **C11 · Anschlagbrett neu gestalten, Meisterschaft hervorheben (Nachtrag Auftraggeber 2026-12-03).**
  *Entscheidung: Disziplinen über Reiter/Griffmulden wechselbar statt vier Plakate nebeneinander.*
  `AnschlagbrettFenster.svelte` (528 Zeilen; heute Liga-Reiter oben, Plakate je Disziplin nebeneinander, darunter
  `KampfligaTeil`, rechts Nennungen):
  - Je Liga ein Plakat zur Zeit, Disziplinen über feste Reiter (setzt A1/A2 voraus: Reiter springen nicht). Liga und
    Disziplin als zwei Ebenen klar trennen (z. B. Liga oben, Disziplinen als Griffmulden seitlich). Das Plakat bekommt
    dadurch Platz: Aussicht, Gegner und Einflüsse wieder ohne Aufklappen.
  - Feste rechte Spalte, immer sichtbar: Nennungen mit „Starts austragen“, **Jahreswertung kompakt** (eigener Platz je
    Disziplin in der gewählten Liga), nächste Festtage samt kommender Meisterschaft.
  - **Meisterschaft deutlich abheben:** eigenes Plakat mit Banner/Wappen, anderer Papierton, Hinweis „Meisterschaft der
    Schau“ schon auf dem Reiter; Vorankündigung an den Festtagen davor („in 3 Wochen: Rennmeisterschaft – echtes
    Rennen gegen das Feld“). Bei Kampfturnier/echtem Rennen das Format kurz erklären.
  - Kampfliga-Tabelle und Spielplan in den Kampf-Reiter verlegen.
  - Vor dem Umbau einen Entwurf als Bildschirmfoto zur Abnahme zeigen; danach Bildschirmfotos bei 1280×720 und
    großer Schrift (die Schnittspalten-Logik `schnittkante.ts` prüfen). Texte nach `texte-und-hilfen.md`.
  - Reihenfolge: nach C9 (Kalender) bauen, damit das Brett gleich die neuen Meisterschaften zeigt.
  *Erledigt 2026-12-06:* Zwei getrennte Reiterebenen (Liga oben, Disziplinen darunter mit Meisterschafts-Stern & Angemeldet-Häkchen), Einzelplakat mit offen lesbarer Aussicht/Einflüssen/Gegnern, Meisterschafts-Banner + abgesetztem Papierton + Format-Erklärung für Feldrennen & Kampfturnier, `KampfligaTeil` im Kampf-Reiter, rechte Spalte mit Anmeldungen, Jahreswertung kompakt und Meisterschafts-Vorankündigung.

- [x] **C12 · Grauschwinge vor den Bannstücken: Warnung, Flucht, beliebige Reihenfolge (Auftraggeber 2026-12-04).**
  *Entscheidung:* Der Spieler darf Grauschwinge schon vor allen Bannstücken stellen („Gerücht nachgehen“ zur Gruft
  bleibt nach Odila möglich). Dazu:
  1. **Warnung in der Rolle:** Geht man vor dem sechsten Bannstück zur Gruft, warnt die Szene erzählerisch (Odilas
     Worte, Kälte, Stille), nicht als Spielmeldung.
  2. **Anderer Ablauf:** Vor den Bannstücken läuft das Ereignis spürbar anders. Man merkt, dass der Fahle sehr stark
     ist, und es gibt eine Wahl zur Flucht. Kern: Stationen `gruft-abstieg`/`gruft-begegnung` (`abenteuerketten.ts`,
     Kette `ruheDesFahlen`) mit Wahlen/Texten je nach Zahl der gelösten Bannstücke (über Voraussetzungen, keine
     Textlogik); Schwierigkeit der Probe nach gelösten Bannstücken prüfen.
  3. **Beliebige Reihenfolge:** Wird Grauschwinge besiegt, bevor alle Bannstücke gefunden sind, müssen die übrigen
     Bannstück-Abenteuer stimmig weiterlaufen (Texte wie „Nun fehlt nur noch Grauschwinges Gruft“ in `steinei-fund`,
     Odila, Halle des Wächters, Briefe). Alle Reihenfolgen per Test über die Ketten durchspielen.
  4. **Stärkekurve nach gelösten Bannstücken (Auftraggeber 2026-12-04):** Alle Bannstücke aktiv → praktisch
     unbesiegbar; eins fehlt → noch sehr stark. Messung 2026-12-04 (voll entwickelte, untrainierte Drachen, Führung
     0,45–1,0): 0–4 gelöst 0 %, 5 gelöst Glutdrache 33–75 % / Lindwurm 0–25 %, 6 gelöst 98–100 %. Vorschlag: statt
     linearem Abzug (`GRAUSCHWINGE_KAMPF`, −8 Kampfwert / −0,06 Führung je Stück) eine Tabelle je Anzahl; Ziel bei 5
     gelösten etwa 10–20 % für einen guten, trainierten Drachen mit guter Führung, bei 6 etwa 70–90 % (Finale bleibt
     eine Herausforderung). Als Test über Seeds und Arten festschreiben. Dabei: die 88 steht doppelt (`GRAUSCHWINGE_KAMPF`
     und fest in `gruft-begegnung`) → eine Wahrheit; der **Himmelsdrache** gewinnt selbst bei 6 gelösten nie (0 %) –
     Ursache klären (Kampfwerte der Art oder Fehler).
  5. **Epilog-Ritual nach dem Kampf (Auftraggeber 2026-12-04: ja):** Kein Ritual vor dem Kampf (Auftraggeber 2026-12-04).
     Möglich wäre eine kurze Epilog-Szene nach dem Sieg: Mit der Holzkugel als siebtem Stück werden alle Bannstücke in
     der Halle des Wächters auf ihre Sockel gelegt, Odila spricht den Abschied, Grauschwinges Gebein kommt zur Ruhe
     (heute geschieht das nur im Brief). Vorher dem Auftraggeber vorlegen.
  Zusammen mit C4 (Glocke erst sehen, später holen) planen. 🍌 **Nano Banana** für Szenenbilder der neuen Wahlen/Flucht
  und ggf. des Epilogs.
  *Erledigt 2026-12-06:* `GRAUSCHWINGE_STAERKE` (Tabelle 0..6: 88→46, Führung 0,90→0,58) + `GRAUSCHWINGE_ART_MASS` (alle 5 Arten inkl. Himmelsdrache ~75–85 % bei 6, ~15–20 % bei 5, 0 % bei 0–4); `textJe` + Flucht/Warnung in `gruft-abstieg`/`gruft-begegnung`, Schlussstation `gruft-ruhe` (Holzkugel) + Epilog `gruft-epilog` (Sockel + Odilas Abschiedsbrief), stimmige Texte bei beliebiger Reihenfolge; Bildprompts in `bildauftraege-block-c.md`.

## D · Bilder und Räume

- [x] **D1 · Hort-Seite im Lebensbuch mit Bildern (Punkt 6, Teil 2).** Klick auf den Hort in der Box öffnet eine neue
  Seite „Hort“ (auch als eigene Griffmulde im Lebensbuch), die die Stücke mit Bild zeigt. **Kern:** Hort-Stücke sind
  heute Freitexte aus dem Lebensbuch (`wissen.ts` `hortInfo`, Textzerlegung – verstößt gegen Kern-Regel 8): Fundstücke
  bekommen feste IDs in einem Katalog (`daten/`), Lebensbuch-Einträge speichern die ID – das erledigt E1 Schritt 4
  (ohne Migration); D1 baut darauf auf. *Entscheidung Auftraggeber 2026-12-03:* 🖥️ **Bildserver:** die
  rund 30 Stücke vorerst als Qwen-Image-Serie erzeugen; Teil des Tasks ist die Beurteilung, ob sie gut aussehen (gern
  mit Rückfrage und Kontaktbogen an den Auftraggeber); im Zweifel einzelne mit 🍌 **Nano Banana** nachgenerieren.
  *Erledigt 2026-12-06:* Alle 20 `HORTSTUECKE` (`hort/<id>`) und 4 `GLUECKSBRINGER` (`hort/glueck-<id>`) als freigestellte Qwen-Image-Serie (`schaustuecke.py`, 320 px, 3 Ausreißer per Sichtprüfung nachgebessert) geliefert; `HortInfo.eintraege` im Kern, neue Griffmulde „Hort“ in `SteckbriefFenster.svelte` mit Kartenraster & Bildern, Klick auf den Hort in der Box öffnet direkt die Hort-Seite. Kontaktbogen zur Sichtung beim Auftraggeber: `/tmp/d1_hort_bogen.jpg` (+ Nachbesserungen).
- [x] **D2 · Hort größer, hinten links in der Box (Punkt 19).** Der Hort wächst mit der Stufe deutlich (heute in allen
  Stufen ~132×82 px, `raeume/daten/box.ts` Anker `hort`): neue Anker in der hinteren linken Ecke je Box-Variante, Größe
  je Stufe (Stufe 3 nimmt einen angemessen großen Teil der Ecke ein). 🖥️ **Bildserver:** die drei Hort-Stufen in situ
  in die Ecke inpainten (Schatten, Perspektive), wie bei Kontor-Bautisch/Labor-Esse; Varianten für alle Box-Bilder und
  Jahreszeiten, in denen die Ecke sichtbar ist. Zusammen mit D1 planen (gleiche Fundstücke).
  *Erledigt 2026-12-06:* 6 In-situ-Horte in der hinteren linken Ecke (`box/hort-1..3` für Stall & Nest, `box/wiese-hort-1..3` für Sonnenwiese inkl. Herbst & Winter, `insitu.py`, Magenta-Schlüssel, mit Bodenschatten), Größe wächst deutlich von 130×88 über 257×156 auf 411×243 px; alte `requisiten/hort-1..3` entfernt.
- [x] **D3 · Erinnerungswand als Salonhängung im Raster (Punkt 3, Teil 2).** *Entscheidung Auftraggeber 2026-12-03:
  Querformat, Salonhängung im Raster.* Wand der Erinnerungen (`raeume/daten/trophaeenzimmer.ts` `RAHMEN`,
  `rahmenLagen`) in ein festes Zellraster teilen; jedes Bild belegt je nach Format (quer 3:2, hoch) und Rang mehrere
  Zellen (z. B. 3×2, 2×3, 2×2, wie Android-Widgets); ein kleiner, deterministischer Packalgorithmus füllt die Wand
  lückenarm (größere/jüngere zuerst, Rest füllt Lücken). Rahmen als **9-Slice** (Ecken fest, Leisten gedehnt) aus
  einem gemalten Rahmen-Asset, damit beliebige Größen ohne viele Assets gehen. Tests: kein Überlappen, Bild in lichter
  Weite, Wand bleibt im Abschnitt. 🖥️ **Bildserver:** falls der vorhandene `requisiten/bilderrahmen` nicht 9-Slice-fähig
  ist (ungleichmäßige Leisten, Verzierung in der Leistenmitte), einen Rahmen mit dehnbaren Leisten neu malen.
  *Erledigt 2026-12-06:* `SALON` (14×9-Zellraster à 42 px über dem Schubladenschrank) und deterministische `salonHaengung` (quer/hoch/quadrat, Highlight-Stufe, lückenarmes Zentrieren, freie Umräum-Plätze in den Lücken); 9-Slice (`NeunSlice`, `bilderrahmen9Slice`, `border-image` in `Buehne.svelte` + `spiel.css`) direkt mit dem vorhandenen `requisiten/bilderrahmen` (gerade Leisten, geschnitzte Ecken unverzerrt – kein Bildserver nötig); Tests und Bildschirmfotos (`58o`, `58p`) geprüft.
- [x] **D4 · Meisterurkunde mit Großansicht (Punkt 12).** Klick auf die Meisterurkunde im Trophäenzimmer
  (`WandstueckFenster.svelte`) zeigt die Urkunde groß wie die Gründungsurkunde (`Gruendungsurkunde.svelte` /
  `Urkunde.svelte`): Name, Drache, Titel, Jahr, Siegel. Wenn möglich ohne neues Bild (Komponente wiederverwenden).
  *Erledigt 2026-12-06:* `meisterurkundeVon` im Kern (`trophaeenzimmer.ts`), neue Komponente `Meisterurkunde.svelte` auf Basis von `Urkunde.svelte` mit Wappen, Gestüt, Züchter, Drache, Meistertitel, Veranstaltung, Datum und goldenem Verbandssiegel; angebunden in `WandstueckFenster.svelte`, am Bildschirmfoto `58g-trophaeenzimmer-wandstueck` geprüft.
- [x] **D5 · Hintergrundbilder auf 4K schärfer (Punkt 6, Teil 1).** Erst messen: Auflösung der ausgelieferten
  Hintergründe (z. B. `kontor`) gegen die Bühnengröße bei 3840×2160 und Gerätepixelverhältnis; prüfen, ob die App eine
  zu kleine Stufe lädt (ADR 0020, Vorladen in zwei Stufen) oder die Quelle selbst zu klein ist. Danach
  🖥️ **Bildserver:** Hochskalierung bzw. Neurendern der Panoramen in höherer Auflösung über die Pipeline
  (`werkzeuge/`), dazu eine dritte Auflösungsstufe für große Bildschirme; Dateigrößen prüfen (CLAUDE.md Regel 7).
  *Erledigt 2026-12-06 (Entscheidung Auftraggeber: 2×-Stufe für alle 52 Raum-Hintergründe):* Alle 52 Raum-Hintergründe (bisher 900 px) per `werkzeuge/raeume/upscale_2x.py` (nahtloses Kachel-Upscaling mit Qwen-Image 2.1 Edit + Phasenkorrelation) als `@2x.webp` (1800 px Höhe, WebP q76, gesamt 56,25 MB) erzeugt; `raumbilder.py` trägt `zweiX` im Manifest ein, `hintergrundUrl` in `bildquellen.ts`/`Hintergrund.svelte` lädt die 2×-Fassung automatisch bei effektiver Höhe > 1100 physischen Pixeln (4K & HiDPI), während 720p/1080p-1× weiter die 900-px-Bilder laden.
- [x] **D6 · Grabungskarte mit generierten Bildern (Punkt 10).** *Entscheidung Auftraggeber 2026-12-03: erst ein
  Vorschlag.* Zwei bis drei Probebilder zur Auswahl vorlegen, z. B. (a) kachelbare Geländefelder (6 Geländearten aus
  `GELAENDE`) plus 12 Landmarken (`LANDMARKEN`) als Einzelteile, (b) eine gemalte Karte je Ausflugsziel mit Raster
  darüber. 🖥️ **Bildserver** (Kachel-Abschnitte und Serien sind Qwen-Image-Arbeit). Nach der Wahl des Auftraggebers
  einbauen.
  *Erledigt 2026-12-06 (Freigabe Auftraggeber für Konzept a2 – integrierte Kombi-Kacheln):* Alle 6 randlosen Geländekacheln (`minispiele/karte-<gelaende>`) und alle 46 real in den vier Schatzsuchen vorkommenden `(Gelände, Landmarke)`-Kombi-Kacheln (`minispiele/karte-<gelaende>-<landmarke>`, je 256×256 WebP q82, `vorladen: "bedarf"`, mit sanftem Rand-Farbabgleich an die jeweilige Geländekachel) über `werkzeuge/raeume/grabungskarte.py` erzeugt, am 52er-Kontaktbogen gesichtet, geliefert und in `KartenSpiel.svelte` (Raster + Legende) eingebunden.

- [ ] **D7 · Alltagsszenen ohne Gerücht für Wolkenkamm, Nebelinseln und Küste (Auftraggeber 2026-12-04).**
  Seit A7 kommen freie Szenen mit schon bekanntem Gerücht nicht mehr; am Wolkenkamm und auf den Nebelinseln trägt
  aber jede freie Szene ein Gerücht (je 3), an der Küste 5 von 6. *Entscheidung:* je Ziel zwei bis drei neue
  Alltagsszenen ohne Gerücht (`ALLTAGSSZENEN`, Texte nach `texte-und-hilfen.md`, Wahlen per Wesen/Wert wie die
  übrigen). 🍌 **Nano Banana:** ein Szenenbild je neuer Szene (3:2, Darstellung `ganz|nah|ohne` nach ADR 0032). Danach
  den Rückfall in `waehleSzene` prüfen (sollte dann nicht mehr greifen) und den Test in `geruechte.test.ts` auf alle
  Ziele ausweiten.
  *Stand 2026-12-06:* Alle 8 neuen Alltagsszenen ohne Gerücht im Kern umgesetzt (`kueste-duenen`, `kueste-gezeitenbecken`, `wolkenkamm-aufwind`, `wolkenkamm-gletscherbach`, `wolkenkamm-adler`, `nebelinseln-heide`, `nebelinseln-basalt`, `nebelinseln-lichtung`, je mit geöffneter Wahl nach Wesen/Wert), `AUSFLUG.neuGewicht` für unentdeckte Szenen ergänzt, `geruechte.test.ts` auf alle Ausflugsziele ausgeweitet (Rückfall greift nirgends mehr). 3 von 8 Nano-Banana-Szenenbildern (`kueste-duenen`, `kueste-gezeitenbecken`, `wolkenkamm-aufwind`) als 1500×1000-WebP im Manifest; für die restlichen 5 (`wolkenkamm-gletscherbach`, `wolkenkamm-adler`, `nebelinseln-heide`, `nebelinseln-basalt`, `nebelinseln-lichtung`) war das Nano-Banana-Quota erschöpft (`429 RESOURCE_EXHAUSTED`, vorläufig über `AUSFLUG_SZENEN_ERSATZBILD` abgedeckt).

---

## Bild-Bedarf auf einen Blick

| Task | 🖥️ Bildserver | 🍌 Nano Banana |
|---|---|---|
| C3 Schlussstationen | – | ja (Szenenbild je neue Station) |
| C4 Glocke später holen | – | ja (Rückkehr-Station) |
| C5 Plausibilität | – | nur falls Bilder statt Texte geändert werden |
| C6 Ranken-Probe | optional (Rankenteile) | – |
| C7 Logik aller Abenteuertexte | – | wo das Umschreiben Bilder betrifft (z. B. Netzdieb) |
| C8 Echtes Rennen Woche 11 | – | ja (drei Rennpokale) |
| C12 Grauschwinge vor den Bannstücken | – | falls neue Wahlen ein Bild brauchen |
| C10 Formate Schau/Zielschießen | – | falls neue Pokale gewählt werden |
| D1 Hort-Seite | ja (Serie ~30 Stücke) | nur zum Nachbessern einzelner Stücke |
| D2 Hort in der Box | ja (Inpainting, 3 Stufen × Box-Varianten) | – |
| D3 Erinnerungswand | nur falls neuer 9-Slice-Rahmen nötig | – |
| D5 4K-Hintergründe | ja (Hochskalieren/Neurendern) | – |
| D6 Grabungskarte | ja (Probebilder, dann Serie) | – |
| D7 Alltagsszenen ohne Gerücht | – | ja (Szenenbild je neue Szene, 6–9) |
