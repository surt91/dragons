# Taskliste aus der optischen Abnahme vor 1.0 (2026-12-04)

Quelle: Rückmeldung des Auftraggebers vom 2026-12-04 zur Bildliste `packages/app/screenshots/abnahme-1-0/README.md` (Abschnitte 1–12). Alles, was dort nicht erwähnt wurde, ist **abgenommen** (Entscheidung Auftraggeber 2026-12-04). Abschnitt 9 (Kampf, Kampfliga, Turnier) wird später betrachtet, weil sich dort noch etwas ändert (C8–C11 der erledigten Taskliste Notizen 10).

Regeln: Entscheidungen des Auftraggebers mit Datum, eigene Vorschläge als „abzunehmen“. Je Task ein Commit, abhaken (`[x]`). Was offen bleibt, wandert nach `design/beobachtungen/`. Die Datei wird gelöscht, wenn alles erledigt ist. Kennzeichen: 🖥️ Bildserver · 🍌 Nano Banana · ohne Kennzeichen nur Code und Texte.

**Reihenfolge-Vorschlag:** nach Block A der Notizen 10 erst die kleinen Code-Tasks (H1, G1, G2, G4, F1), dann F2, H2, H3, danach die Bild-Tasks (G3, H4, I1) gebündelt mit D1/D2/D5/D6. I2 ist ein Gespräch und kann jederzeit stattfinden. Block J (Spielstart) kam am 2026-12-05 dazu und ist reine Code-Arbeit. Block K (2026-12-06) ebenfalls bis auf K6 (ggf. Bild 🍌); K1 zuerst, weil es Gründen-Fenster und Spielstart berührt.

---

## F · Gründerwerkstatt (Abschnitt 1)

- [x] **F1 · Gründer per Klick auf den Drachen wählen, Lupe für die Großansicht.** Die Übersicht ist abgenommen. Neu:
  - Klick auf das Drachenbild eines Gründers wählt ihn, zusätzlich zu den Knöpfen.
  - Die Großansicht öffnet eine Lupe unten rechts im Drachenbild statt des Klicks aufs Bild.
  - Dabei den Befund prüfen, dass die Großansicht auf dem Prüfbild `70q-werkstatt-grossansicht` leer war (Beobachtung in [Räume und Bilder](beobachtungen/raeume-und-bilder.md)).
  - Die Lupe als Baustein anlegen (App-Regel 7), damit andere Drachenbilder sie später nutzen können.
  - Oberflächenprüfung 70d/70q nachziehen.
  *Erledigt 2026-12-06:* Wiederverwendbarer Baustein `LupeKnopf.svelte` (`data-lupe`), Klick auf `[data-gruender-bild]` wählt in `WerkstattTeil.svelte` den Gründer, Lupe unten rechts öffnet die Großansicht; Ursache für leere `70q`-Aufnahme behoben (`klick` in `oberflaeche.pw.ts` wartet auf `[data-bild="laedt"]`), `70q` und `durchspiel.pw.ts` nachgezogen.
- [x] **F2 · Namen der Gründer in der Werkstatt festlegen.**
  - Jeder Gründer bekommt ein Namensfeld mit Vorschlag aus dem Namenskatalog (`kern/src/spiel/daten/namen.ts`).
  - Der Name geht über die Gründungs-Aktion des Kerns in den Stand, nicht direkt (App-Regel 2).
  - Gleiche Prüfregeln für Namen wie beim späteren Umbenennen (`NameFenster`).
  - Den Gründungsmarkt ebenfalls prüfen: Fehlt der Name dort auch?
  *Erledigt 2026-12-06:* Gemeinsame Prüfung `pruefeRufname`/`bereinigeRufname` in `kern/spiel/grundlagen.ts` (geteilt mit `pruefeName`), `GruenderEntwurf.name` + `gruenderNamenVorschlag` in `gruendung.ts`, Übernahme in `neuesSpiel`; Namensfelder mit Vorschlägen in `WerkstattTeil.svelte`/`GruendenFenster.svelte`. Gründungsmarkt geprüft: dort tragen alle Angebote bereits eigene Namen (`a.name`). Test in `gruendung.test.ts`.

## G · Kontor & Trophäenzimmer (Abschnitte 2 und 4)

- [x] **G1 · Kalender auf der Holzunterlage zentrieren.** Der Abreißkalender sitzt nicht mittig auf seinem Holzbrett. Anker und Fläche `kalender` in `packages/app/src/raeume/daten/kontor.ts` (`l.kalender`) je Stufe gegen das gemalte Brett messen und nachziehen. In allen drei Stufen und bei 1280 × 720 ansehen.
  *Erledigt 2026-12-06:* `KALENDERBLATT` in `kontor.ts` auf `[0.16, 0.37, 0.77, 0.87]` (Papiermitte `u ≈ 0,465`, `v ≈ 0,62`) zentriert und `l.kalender` / `abreisskalender` in `daten/kontor.ts` in allen drei Stufen mittig zwischen Fensterrahmen und Standardtafel ausgerichtet.
- [x] **G2 · Wandkarte: alle Orte prüfen und richtig setzen.**
  - Die Beschriftung der Stadt liegt auf der Nebelinsel.
  - Alle Lagen in `packages/app/src/lib/karte.ts` (6 Ziele, Gestüt, Stadt) gegen das gemalte Kartenbild `kontor/karte` prüfen. Zum Gegenprüfen hilft ein Overlay mit Punkt und Name je Ort über dem Kartenbild.
  - Falsche Lagen in `karte.ts` und gleichzeitig in `werkzeuge/raeume/layout.py` `KARTE` verschieben (`test/abenteuer.test.ts` gleicht beide ab).
  - Auch die Beschriftungen auf Überlappung mit Küste und Rand prüfen.
  *Erledigt 2026-12-06:* Alle 8 Ortslagen in `karte.ts` und `werkzeuge/raeume/layout.py` gegen `kontor/karte.webp` vermessen und am Overlay geprüft (`nebelinseln` auf der Nebelinsel 0.53/0.80, `stadt` auf der Hafenhalbinsel 0.76/0.68, `wald` 0.20/0.34, `bergsee` 0.49/0.24, `ruinen` 0.68/0.44, `gestuet` 0.46/0.51, `kueste` 0.19/0.67, `wolkenkamm` 0.85/0.17).
- [x] **G3 · Tür ins Trophäenzimmer: größer und auf dem Boden.** Die Tür im Kontor (`kontor/tuer-trophaeenzimmer`, Anker `tuer` in `raeume/daten/kontor.ts`, „in allen Stufen gleich“) wirkt klein und schwebt über dem Boden.
  - Fußpunkt auf die gemalte Bodenkante setzen.
  - Höhe am Maßstab von Menschen und Möbeln ausrichten: etwa 2,1 m, deutlich höher als der Aktenschrank.
  - Gegebenenfalls je Stufe eigener Anker.
  - Reicht das Bildteil in der Größe nicht oder fehlt der Schatten am Boden: 🖥️ in situ neu malen wie Bautisch und Esse.
  *Erledigt 2026-12-06:* `kontor-tuer-trophaeenzimmer` in `insitu.py` im 2,1-m-Maßstab (Rahmen 2520,60..2790,875, Zoom 1.0, Magenta-Schlüssel, Seed 10) direkt auf die Bodenkante in situ neu gemalt und geliefert (`h: 818`, `y: 860`, Klinke knapp über der Wandtäfelung).
- [x] **G4 · Trophäenzimmer Stufe 3: Trophäen ragen über die Schrankränder.**
  - Raster und Fächer des Pokalschranks in Stufe 3 (`raeume/daten/trophaeenzimmer.ts`) gegen das gemalte Möbel messen.
  - Die Stücke auf die lichte Weite des Fachs begrenzen, also kleiner skalieren bzw. Fachmaße korrigieren.
  - Test: Jedes Stück liegt in allen Stufen innerhalb seines Fachs (wie `test/kontor-bildteile.test.ts`).
  - Dasselbe für Vitrine und Ehrenplatz in Stufe 3 prüfen.
  *Erledigt 2026-12-06:* `lichteJeStufe` für den Pokalschrank Stufe 3 (`[385, 116, 857, 735]`) in `daten/trophaeenzimmer.ts` eingemessen, `stueckObjekt` in `trophaeenzimmer.ts` auf die lichte Fachweite begrenzt und außermittige Fußpunkte (z. B. Kompass in der Vitrine) im Fach zentriert; Vitrine & Ehrenplätze Stufe 3 geprüft; Test über alle 3 Stufen in `trophaeenzimmer.test.ts`.

## H · Darstellung, Porträts, Szenenbilder, Atelier (Abschnitte 3, 7, 8, 11)

- [x] **H1 · Vorführadresse `?woche=` verjüngt die Drachen (Ursache von Abschnitt 3).**
  - Das Alter ergibt sich aus Woche minus Schlupfwoche (`alterInWochen`, `kern/src/spiel/grundlagen.ts`). `mitAdresse` (`packages/app/src/lib/demo.ts`) setzt nur die Woche. Mit `woche=7/13/19` vor der echten Woche 23 des Vorführstands `himmelsdrache` werden die Händler-Drachen dadurch zu Jungtieren und wirken zu klein.
  - Im Spiel ist das kein Fehler; die Größe in Woche 23 ist abgenommen.
  - Lösung: `mitAdresse` verschiebt die Zeitpunkte des Stands mit, mindestens `geschluepft` aller Drachen und Eier, damit nur die Jahreszeit wechselt. Test im App-Paket.
  - Danach Händlerhof Sommer, Herbst und Winter erneut ansehen.
  *Erledigt 2026-12-06:* `verschiebeWoche` in `demo.ts` zieht `geschluepft`, `letzteVerpaarung`, `letztesGelege`, `blessur`, `markt.aufgefrischt`, `markt.angebot[*].drache`, `eier` und `halterEier` um `zielWoche - stand.woche` mit; Test in `demo-editor.test.ts`.
- [ ] **H2 · Porträts angleichen, Köpfe nie anschneiden.** *Auftraggeber 2026-12-04: „sollte vermutlich angeglichen werden“.*
  - (a) Die fünf Porträts mit beigem Kasten (`arenameister-bruno`, `schiessmeister-konrad`, `verband`, `zuechter-kaltfurt`, `zuechter-silberquell`) freistellen wie die übrigen 19. Erst lokal freistellen, sonst 🍌 nachgenerieren.
  - (b) Der Kopf ist in der Anzeige oft angeschnitten. `fenster/Portraet.svelte` zeigt das Bild ohne `ganz` mit 260 % Breite ab Oberkante, mit `ganz` als `cover` in einem Rahmen von 9,2 × 11,2 rem. Je Porträt einen Ausschnitt (Kopfmitte, Zoom) als Daten festlegen, mit Regel „Kopf samt Haaransatz und Hut ganz im Rahmen“.
  - Alle Anzeigeorte prüfen: Person, Gesindebörse, Krämer, Gerätehändler, Rivale, Brief, Verbandshaus, Atelier, Menü.
  - Kontaktbogen aller Porträts in allen Orten zur Abnahme vorlegen.
- [ ] **H3 · Szenenbilder: Der Drache verdeckt nie das Hauptmotiv.** *Auftraggeber 2026-12-04: „überall sicherstellen“*; Beispiel Grauschwinge, wo der eigene Drache vor dem Skelettdrachen steht.
  - Für alle Szenen mit Darstellung `ganz` oder `nah` (`packages/app/src/raeume/ausfluege.ts`) die freie Bildseite oder Ecke als Daten je Szene festlegen, statt einer festen Lage.
  - Wo kein Platz ist: `nah` am Rand oder `ohne`.
  - Kontaktbogen aller Szenen mit Drachen zur Abnahme.
  - Gehört zur Logik von ADR 0032. Wenn sich die Regel ändert (Lage je Szene), dort einen Nachtrag schreiben.
- [x] **H4 · Atelier: „Auf Reisen“ als Bild, Atelier als Gebäude in der Stadt.**
  - *Auftraggeber 2026-12-04, Frage:* Bild der Eingangstür mit Holzschild „Auf Reisen“ statt des reinen Hinweises. 🍌 ein Bild der Ateliertür mit Schild.
  - Heute ist das Atelier kein Gebäude; es öffnet nur über das Menü („Atelier der Malerin“, `MenueFenster.svelte`).
  - *Entscheidung Auftraggeber 2026-12-04:* Das Atelier wird ein Haus in der Stadt **neben dem Krämer**, mit Hotspot zum Atelier-Fenster. 🖥️ in situ ins Stadt-Panorama (Sommer, Herbst, Winter; Abschnitt und Anker in `packages/app/src/raeume/daten/stadt.ts`). Der Menüeintrag bleibt als Abkürzung.
  - Die Tür mit Schild „Auf Reisen“ passt zum Haus in der Stadt: Ist kein Bildserver eingerichtet, zeigen Haus und Fenster das Schild.
  *Erledigt 2026-12-06:* Alle drei Stadt-Panoramen (`stadt`, `stadt-herbst`, `stadt-winter`) per `werkzeuge/raeume/stadt_atelier.py` um 556 px auf 3163 × 900 verlängert (Krämerladen vervollständigt, Atelier mit Paletten-Schild und Schaufenster nahtlos daneben), Hotspot `atelier` in `daten/stadt.ts`/`stadt.ts` ergänzt; Türbild `stadt/atelier-auf-reisen.webp` (960 × 640, via lokalem Qwen-Image 2.1, da Nano-Banana-Kontingent erschöpft) in `AtelierFenster.svelte` eingebunden.

## I · Minispiele (Abschnitt 10)

- [x] **I1 · Bessere Tore im Flugrennen.** Die Tore sind heute im Canvas gezeichnete Wimpelstangen (`minispiele/rennen/zeichnen.ts`). Als gemalte Bildteile im Stil der Parallax-Ebenen umsetzen: Pfosten mit Wimpel, Zustand durchflogen oder verfehlt. 🍌 oder 🖥️ je nach Probe, freigestellt. Abstimmen mit C8 (echtes Rennen mit Feld).
  *Erledigt 2026-12-06:* 3 deckungsgleiche gemalte Wimpelpfosten im Papiertheater-Stil (`minispiele/flug-tor-offen`, `flug-tor-durch`, `flug-tor-verfehlt`, je 5 KB via `schaustuecke.py`) in `minispiele/rennen/zeichnen.ts` eingebunden (oberer & gespiegelter unterer Pfosten, Zustandswechsel beim Durchflug/Verfehlen, leichter Wind-Schwung).
- [x] **I2 · Brainstorming: Bodenrennen ohne Tore.** *Auftraggeber 2026-12-04: andere Mechanik ohne Tore, noch zu brainstormen.* Mit dem Auftraggeber besprechen, dann ein ADR.
  *Erledigt 2026-12-06:* Besprochen und als [ADR 0044](entscheidungen/0044-bodenrennen-ohne-tore.md) festgehalten (Linienwahl am Hang mit 4 Gelände-Elementen, Öffnung für Vierbeiner & Rivalen-Felder, voll gemalte Kulisse). Umsetzung siehe I3.
- [x] **I3 · Umsetzung: Bodenrennen ohne Tore (ADR 0044).** 🖥️
  - **Kern (`rennlauf`, `daten/minispiele.ts`, `daten/wettbewerb.ts`):** Boden-Strecken mit durchgängiger Gasse und 4 Gelände-Elementen (Felsbrocken mit kurzem Stolperer, loses Geröll mit Panzerungs-Dämpfung, feste Felsplatten mit Tempo-Plus, Sonnensteine); keine Tor-Strafzeiten; deterministische Gegner-Piloten und Bezugsläufe für Zeitrennen, Meisterschafts-Feldrennen (ADR 0042) und Abenteuer-Proben.
  - **Zulassung & Felder:** `darfInRennklasse` über das Aussehen für Vierbeiner + flugunfähige Drachen (Lindwurm, Glutdrache, Funkendrache + flugunfähige Hybriden; ohne Wyvern & Himmelsdrache); Meistertechniken (`sogflug` / `langerAtem`) daran anpassen; Rivalen-Felder ab Dorfliga (Glut-/Funkendrachen) plus Lindwurm-Gastgestüte in den höheren Ligen.
  - **Optik (🖥️ Bildserver – erledigt 2026-12-06):** 4 nahtlos kachelbare Parallax-Ebenen (`minispiele/boden-himmel`, `boden-grate-fern`, `boden-hang`, `boden-rand-nah` via `werkzeuge/raeume/boden_parallax.py`) und 5 freigestellte Gelände-Sprites (`minispiele/boden-brocken-1`, `boden-brocken-2`, `boden-geroell`, `boden-felsplatte`, `boden-sonnenstein` via `werkzeuge/raeume/schaustuecke.py`) erzeugt, am Komposit gesichtet und geliefert.
  - **App & Prüfung:** Darstellung, Auswertung (gestreifte Brocken / Felsplatten statt verpasster Tore), Texte/Katalog, Tests (`npm test`, `npm run typecheck`), Sichtprüfung (Zeitrennen & Feldrennen) und Balancing-Check per Langzeit-Probe.
  *Erledigt 2026-12-06:* Kern, Zulassung, gemischte Felder, App und Doku umgesetzt; Übungslauf am Flugparcours mit Wahl der Rennklasse (Vierbeiner üben auch am Boden); Sichtprüfung im Devserver. Offen in [Beobachtungen Wettbewerbe](beobachtungen/wettbewerbe.md): Dorf-Siegquote nach der lokalen Langzeit-Probe leicht höher.

## J · Spielstart (Notizen vom 2026-12-05)

Quelle: Notizen des Auftraggebers vom 2026-12-05 (`notes_10_2.md`).

- [x] **J1 · Gründungsmarkt: nur bezahlbare Angebote, Knopf „Neu würfeln“.** *Auftraggeber 2026-12-05:* Angebote, die mehr kosten als die Gründungspunkte, sind sinnlos, weil kein Tier negative Kosten hat (`marktPreis` ≥ 0).
  - `gruendungsmarkt(seed, grad)` in `kern/spiel/gruendung.ts` zieht nur Angebote mit Preis ≤ Punkte der Voreinstellung (`GRUENDUNG_JE_GRAD`, `punkte`; `null` = ohne Grenze). Verfehlte Angebote werden neu gezogen, deterministisch aus dem Weltsamen, mit einer Versuchsgrenze als Daten in `GRUENDUNGSMARKT`.
  - Knopf „Neu würfeln“ in `GruendungsmarktTeil.svelte`: Alle nicht gewählten Angebote werden neu ausgewürfelt, die gewählten bleiben. Vorschlag (abzunehmen): Der Kern bekommt eine Würfelrunde als Eingabe (z. B. `gruendungsmarkt(seed, grad, runde)`), damit die Gründung nachvollziehbar bleibt. `pruefeMarktwahl` und `neuesSpiel` prüfen dann gegen dieselbe Runde, und gewählte Tiere werden über ihre Angebots-ID übernommen. Unbegrenzt oft würfeln (abzunehmen).
  - Tests: Kein Angebot ist teurer als die Punkte (alle Grade, viele Samen); gewählte Tiere überleben das Neuwürfeln.
  *Erledigt 2026-12-06:* `gruendungsmarkt(seed, grad, wuerfe)` mit eigenem festem Strom je Platz und Wurf, zu teure Angebote werden als Wildfang neu gezogen (`GRUENDUNGSMARKT.versuche`); die Art des freien Paars hängt nur am Samen. `neuGewuerfelt` zählt die nicht gewählten Plätze hoch, `Gruenderwahl` `markt` trägt `wuerfe`. Knopf „Neu würfeln“ (`data-neu-wuerfeln`) in `GruendungsmarktTeil.svelte`. Tests in `gruendung.test.ts`, am Devserver geprüft.
- [x] **J2 · Kein automatisches Ei am Start, dafür sofort verpaaren.** *Auftraggeber 2026-12-05:* Wer seine Drachen aussucht, soll am Anfang nie automatisch ein Ei bekommen. Dafür darf man gleich zu Beginn ein Ei legen lassen.
  - Heute legt `neuesSpiel` (`kern/spiel/neues-spiel.ts`, `erstesPaar` + `legeEier`) für jedes Paar derselben Art ein sicheres Ei ins Nest. Das setzt `letztesGelege` und damit die Legepause.
  - *Entscheidung Auftraggeber 2026-12-06:* Nur Gründerwerkstatt und Gründungsmarkt starten ohne Ei. Der klassische Start behält sein erstes Ei, weil Tutorial und `design/systeme/spielstart.md` darauf aufbauen (ADR 0007).
  - Prüfen, dass die Gründer in Woche 0 zuchtreif sind (`istZuchtreif`) und keine Legepause haben, damit die Verpaarung sofort geht. Willkommensbrief (`willkommen`, `mitEi`) und Vorschlag der Schwerpunkte (Platz für den Schlüpfling) anpassen; Hilfe/Tutorial-Texte nach `design/oberflaeche/texte-und-hilfen.md` prüfen.
  - `spielstart.md` nachziehen; Tests in `neues-spiel`/`gruendung`.
  *Erledigt 2026-12-06:* Tabelle `GRUENDUNG_START_EI` je Startweg in `daten/gruendung.ts` (nur `klassisch`). `neuesSpiel` legt das Ei nur dort; der Vorschlag der Schwerpunkte bleibt. Der Willkommensbrief sagt bei einem Paar ohne Ei, dass es gleich verpaart werden kann. Tests: kein Ei, `pruefeVerpaarung` in Woche 0 ist frei. `spielstart.md` und die Kern-README sind nachgezogen.

## K · Vereinfachen vor 1.0 (Gespräch vom 2026-12-06)

Quelle: Gespräche mit dem Auftraggeber am 2026-12-06 über die offenen Beobachtungen und die Punkte „zur Abnahme“ (Bogen `packages/app/screenshots/zur-abnahme/README.md`, lokal). Alles kommt vor 1.0. K7 und K8 kamen am 2026-12-07 dazu und laufen am Ende des Blocks, wenn der übrige Code für 1.0 steht; K9 und K10 (ebenfalls 2026-12-07) kommen davor. K11 (Doku-Abgleich, 2026-12-07) kommt als Erstes.

- [x] **K1 · Schwierigkeitsgrad „Schwer“ streichen.** *Auftraggeber 2026-12-06: „wir streichen schwer“.* Es bleiben Normal (`ausgewogen`) und Sandbox.
  - `Schwierigkeit` in `kern/spiel/typen.ts` verliert `'schwer'`; der Compiler zeigt alle Stellen (Gründungspunkte `GRUENDUNG_JE_GRAD`, Stellwerte der Grade aus F13, Gründen-Fenster, Gründungsurkunde, Menü, Spielstand-Paket und Import).
  - Spielstände mit `schwer`: bis 1.0 dürfen sie brechen (ADR 0038). Vorschlag (abzunehmen): beim Laden still auf Normal setzen statt abzulehnen, wenn das nur eine Zeile kostet.
  - Beobachtungen mit Schwer nachziehen oder archivieren: `spielgefuehl-und-balancing.md` (Gründungspunkte, Stellwerte der Grade) und `technik-hinweise.md` (Stellwert-Hinweise).
  - ADR 0031 um einen Nachtrag ergänzen, `design/systeme/spielstart.md` und die Kern-README nachziehen. Die Beobachtungen zu Schwer schließen: die Zeilen zu den Gründungspunkten und zu den Stellwerten der Grade in [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md) sowie der Spieltest-Punkt „Schwer mit Leistungs-Gründern“ in `stand.md`.
  - Tests: keine Erwartung an `schwer` mehr; Langzeit-Proben, die über alle Grade laufen, auf zwei Grade umstellen.
  *Erledigt 2026-12-07:* `Schwierigkeit` = `ausgewogen | sandbox`; Daten, Gründen-Fenster (`gradAusText`), Katalog „Voreinstellung“, Tests und Werkzeuge nachgezogen; Prüfeinträge 70e/70h auf Normal, 70g wählt Bernstein reinerbig (26 > 25 Punkte; `waehle` nimmt mehrere Auswahlen), Durchspieltest prüft die Pfeiltasten Normal ↔ Sandbox. **Abzunehmen:** Gespeicherte Stände mit `schwer` laden still als Normal (eine Zeile in `deserialisiere`). ADR 0031 (Nachtrag), `spielstart.md`, Kern-README und Beobachtungen nachgezogen; ein Spieltest-Punkt zu Schwer stand nicht in `stand.md`.
- [x] **K2 · Halter in Spielworten erklären statt in Regeln.** *Auftraggeber 2026-12-06:* Weg 1 (Halter bleiben wie sie sind), aber nicht technisch erklärt, sondern etwa so: „bleibt im Dorf, der Halter wird dir Briefe über [Name] schicken“. Die Mechanik (Zuchtbuch, Rückdeckung, Farbschlag) ändert sich nicht.
  - Dort, wo man entscheidet: Vermitteln aus der Kinderstube (gegenüber dem Verkauf an den Händler), Ei abgeben und Eierkiste („geht nach zwei Wochen an einen Halter“). Wenn der Halter schon feststeht, beim Namen nennen („Bleibt im Dorf bei Postmeister Fritz. Er schreibt dir, wie es Glimmer geht.“); sonst „bei einer Familie im Dorf“. Prüfen, ob der Kern den Halter vor der Entscheidung kennt; falls nicht, wird er vorher gezogen (gleicher Strom, kein Unterschied im Ergebnis).
  - Händler im selben Ton als Gegenstück („zieht weiter, du hörst nichts mehr von ihm“), ohne Prozentzahlen; Erlös und Ruf stehen wie bisher als Zahl daneben.
  - Katalogeinträge `halter`, `vermitteln`, `zuchtbuch`, `linie` (`app/src/lib/katalog.ts`) im selben Ton umschreiben; Regeln wie Zuchtbuch, Rückdeckung und Farbschlag stehen erst im Zuchtbuch, mit einem Satz, warum ein Tier im Dorf noch zählt.
  - Texte nach `design/oberflaeche/texte-und-hilfen.md`; Sichtprüfung am Bildschirmfoto (Kinderstube, Ei-Fenster, Zuchtbuch). Danach die Beobachtung „Halter-Konzept“ in [Drachenleben und Abenteuer](beobachtungen/drachenleben-und-abenteuer.md) auf „zur Abnahme“ setzen.
  *Erledigt 2026-12-07:* Halter steht vorab fest (Kern-Abfragen `halterFuerEi`, `halterFuerVermittlung`, `KinderstubenPlatz.halter`; Aktionen nutzen sie, Test vorher = nachher); Kinderstube, Ei-Fenster, Eierkiste und Statuszeile nennen ihn beim Namen, Händler „zieht weiter in die Fremde“; Katalog und Feste Begriffe umgeschrieben; Fotos 16, 20, 21, 26 angesehen.
- [x] **K3 · Ranken-Probe: große Ranken, die den Durchgang versperren, freie Zielwahl.** *Auftraggeber 2026-12-06:* „können die ranken viel größer sein und den durchgang sichtbar versperren, gerne auf unterschiedlichen Höhen. Außerdem müssen die Fahnen und die Holzbühne, auf der der Drache steht, weg. Ich fände freie Zielwahl besser.“
  - Ranken (`minispiele/zielschiessen/ranken.ts`, `ZielAufstellung` `stehend` in `zieleAufstellen`): deutlich größer, so dass sie zusammen den Torbogen sichtbar zuhängen, Knospen auf verschiedenen Höhen. Größe und Höhen als Daten der Aufstellung, nicht im Zeichnen.
  - Wimpel weg: Wimpelkette und Windwimpel (`wimpel`, `wimpelkette` in `zeichnen.ts`) in Proben-Kulissen nicht zeichnen. *Auftraggeber 2026-12-07: angenommen.* Im Keller weht kein Wind; die Wind-Anzeige entfällt dort mit.
  - Holzbühne (Brüstung vorn links) in der Keller-Kulisse weg; der Drache steht auf dem Boden.
  - Freie Zielwahl: Jede noch stehende Ranke ist Ziel; gewertet wird die getroffene. Die Zeit läuft für die ganze Probe statt je Ziel (*Auftraggeber 2026-12-07: angenommen*). Der Kern-Teil der Wertung (Punkte je Treffer, Schwelle) bleibt; die Schwelle mit den simulierten Schützen neu messen und ggf. anheben (Probe ist heute leicht).
  - Brand: Heute läuft eine Glutfront mit Funken und Rauch über die Ranke (`RANKE_BRAND`), es gibt keine sichtbaren Flammen. Vorschlag (abzunehmen): kurze Flammenzungen an der Glutfront.
  - Sichtprüfung am Bildschirmfoto (`59l-probe-ranken`, `59m-probe-ranken-8s`); `laterne-licht` nutzt dieselbe Kulisse und wird mitgeprüft.
  - *Erledigt 2026-12-07:* Drei große Ranken auf verschiedenen Höhen im vorderen Torbogen (`STEHENDE_ZIELE`), freie Zielwahl (Ziel ist die offene Ranke am Fadenkreuz, gewertet die getroffene, so viele Schüsse wie Ranken, 40 s für alles), windstill (`windstill` der Probe); Wimpel, Windanzeige und Brüstung als `ZielAusstattung` in `PROBEN_ANSICHT` (alle Proben ohne Wimpel, die Ranken-Probe auch ohne Wind und Brüstung; die Brüstung war gezeichnet, nicht gemalt). Messung (40 Seeds, Schwierigkeit 25/40/55, gleich starker Drache): Schwelle ohne Wind 12–19 statt 9–12 Punkte; „mittel“ 75–93 % (vorher 85–98 %), „schwach“ 18–35 %. Ein Zuschlag (p 0,45: „mittel“ 55–68 %) bricht schon ab +0,05 die Regel „schwache Jungtiere schaffen es allein irgendwann“, daher keiner; Entscheidung beim Auftraggeber ([Wettbewerbe](beobachtungen/wettbewerbe.md)). *Abzunehmen:* Flammenzungen an der Glutfront. `laterne-licht` hat keinen eigenen Prüfeintrag, nutzt aber dieselbe Probe.
- [x] **K4 · Kampf: größeres Bild, Kommandos rechts senkrecht, Erklärungen hinter Info-Zeichen.** *Auftraggeber 2026-12-06:* „Das Bild ist so klein. Wir müssen die Schaltflächen kleiner machen und vielleicht die Angriffe rechts vertikal anordnen. Die Anleitung kann dann hinter Info-Zeichen an passenden Stellen versteckt werden. Auch Info-Zeichen bei den Angriffsknöpfen, um zu erklären, wogegen sie stark sind, wodurch sie gekontert werden (vielleicht auch, was der Drache zur Vorbereitung macht).“
  - `minispiele/kampf/KampfSpiel.svelte`: Die fünf Kommandos (Vorstoß, Abwehr, Ausweichen, Odem, Ruhiges Auge) stehen kompakt und senkrecht rechts neben dem Bild; die Leinwand bekommt die frei werdende Breite und Höhe. Die Lage in Worten („viel stärker als …“) bleibt auf der Karte, kurz.
  - Die Anleitung rechts (Ansagen und „Was schlägt was“) wandert hinter Info-Zeichen: je Kommando ein Info-Zeichen mit „schlägt …“, „wird gekontert von …“ und der Ansage, an der man es beim Gegner erkennt („duckt sich – die Krallen graben sich in den Sand“). Die Texte kommen aus dem Katalog bzw. `minispiele/kampf/texte.ts` (App-Regel 6), nicht aus dem Fenster.
  - Der Satz „Schau, wie … ansetzt“ und die Tastenhinweise bleiben kurz im Spiel (Ausnahme der App-Regel 6: was die Hände tun). Der Spickzettel bleibt.
  - Prüfen bei 1280 × 720 und 1920 × 1080 (`68b-kampf-*`), auch Übungskampf (`68h`) und Turnier (`68o`).
  - *Erledigt 2026-12-07:* Kommandos senkrecht und einzeilig rechts neben der Bühne (Taste, Name, Lage kurz „viel stärker“ – der lange Satz im Titel –, Kraft mit Blitz), je mit Info-Zeichen daneben: „Schlägt …“, „Wird gekontert von …“, „So kündigt der Gegner es an: Er duckt sich – …“ (`kommandoErklaerung` in `kampf/texte.ts`, aus `AUFLOESUNG`/`ZEICHEN`/`FEINE_ZEICHEN`). Bericht unter den Kommandos, Tastenhinweis in der Kopfzeile; der Spickzettel (H) klappt unter der Bühne auf und ist zu Beginn zu (Einstellung `kampfSpickzettel` jetzt standardmäßig aus). Bei 1280 × 720 ist das Bild von etwa 500 auf 685 px Breite gewachsen. Neue Prüfeinträge `68b-kampf-info-1280x720`, `68b-kampf-spickzettel-1280x720`. *Abzunehmen:* Spickzettel zu Beginn zu; bei 1920 × 1080 begrenzt die Fensterbreite (90rem) das Bild, es bleibt Platz über und unter ihm.
- [x] **K5 · Leiste: Gruß streichen, Platz besser nutzen.** *Auftraggeber 2026-12-06:* „Der Gruß kann ganz gestrichen werden. Können wir den Platz sinnvoller nutzen?“ Bei 1280 × 720 wurde auch der gekürzte Gruß noch abgeschnitten.
  - Die Raumgrüße („Klicke auf Post, Bücher, Karte oder Bautisch.“ u. a. in `raeume/*.ts`, `grundSzene`) entfallen. Die Statuszeile zeigt nur noch, was gerade etwas sagt: Hover-Text eines Hotspots, Sperrgrund („Weiter geht gerade nicht …“), Schonung, Meldungen.
  - *Auftraggeber 2026-12-07:* Ohne anderen Inhalt zeigt die Statuszeile den nächsten Anlass („Erntefest in 2 Wochen“), der heute nur als Fähnchen erscheint. Den Anlass liefert der Kern (wie für Kalender und Halt), die Leiste rechnet nichts nach (App-Regel 1). Klick öffnet wie das Fähnchen; prüfen, ob das Fähnchen daneben dann noch nötig ist.
  - Prüfen in allen Formaten (`7-*-1280x720`, `64-uebersicht-1280`), auch mit großer Schrift.
  - *Erledigt 2026-12-07:* Raumgrüße samt Feld `gruss` entfernt; die Box meldet Schonung, unterwegs und „lebt nicht mehr hier“ über `meldung`. Kern-Abfrage `naechsterAnlass`; die Statuszeile zeigt ohne anderen Inhalt die offenen Entscheidungen („Noch offen: …“, rote Tinte, Klick öffnet den Halt) oder den nächsten Anlass („Frühlingsfest nächste Woche“, Klick zum Anschlagbrett). *Abzunehmen:* Das Fähnchen bleibt als kurzer Knopf (Zeichen, Zahl, Taste A, fester Fokus), sein Text steht jetzt in der Statuszeile. Entfallen sind auch die Hinweise Händlerhof (Angebot/Scheune), Trainingsplatz („Baupläne im Kontor“), Trophäenzimmer und Wächterhalle (Bannstücke).
- [ ] **K6 · Kampf-Bilder auf den aktuellen Stand bringen.** *Auftraggeber 2026-12-06:* „Ist das noch aktuell? Der Verband wird nicht mehr genutzt und mindestens der Stallbursche hat mittlerweile ein anderes Bild.“
  - Verband: Seit Spieltest 10 (Nr. 8) steht die Schonung nur noch an Namensschild, Statuszeile und Steckbrief; `stall/verband.webp` samt Schatten und Herkunft liegt aber noch im Repo und im Manifest. Bild, Schatten, Herkunft und Manifest-Eintrag entfernen (Werkzeug, das ihn liefert, mit anpassen).
  - Bruno: Figur und Porträt stammen vom 2026-11-16; Stallbursche und andere Coaches haben seit dem 2026-12-01 neue Figuren (Augenhöhe-Figuren, Nano Banana). Bruno neben den heutigen Coaches im Raum und im Porträt vergleichen; passt er nicht mehr, neu malen 🍌 im Stil der neuen Figuren (Porträt im Standardformat der Porträts, vgl. H2).
  - Kampfring Stufe 1 und 2 und Kampf-Pokal im heutigen Trainingsplatz bzw. Trophäenzimmer ansehen und als abgenommen melden oder als Befund eintragen.
- [ ] **K7 · Ungenutzte Bilder und ungenutzten Code aufräumen.** *Auftraggeber 2026-12-07:* vor 1.0 aufräumen.
  - Bilder: Jeder Eintrag in `raeume/bilder/manifest.json` und jede Datei unter `packages/app/src/**/bilder/` und `public/` wird vom Code angesprochen, sonst fliegt sie heraus (Beispiel: `stall/verband`, siehe K6). Ein kleines Prüfwerkzeug, das Manifest-Schlüssel und Dateien gegen die Verweise im Code abgleicht; wo Schlüssel zusammengesetzt werden (`portraets/${id}`), gegen die Kataloge prüfen. Bleibt als Test, damit nichts Neues liegen bleibt.
  - Doku und Kommentare, die Gestrichenes beschreiben, etwa die Artklassen der Schau (seit ADR 0037 eine Schau je Liga; Fundstellen in [Technik und Pflege](beobachtungen/technik-und-pflege.md)).
  - Code: ungenutzte Exporte, Dateien und Abhängigkeiten in allen drei Paketen (z. B. mit `knip` als Entwicklungs-Werkzeug); Stellwerte und Texte ohne Leser; Vorführstände und Prüfeinträge, die auf Gestrichenes zeigen (nach K1, K6).
  - Rohbilder: der geplante Punkt „Alte Rohbilder im Repo“ in [Bild-Pipeline](beobachtungen/bild-pipeline.md) (aus Git nehmen, im Dateisystem lassen) gehört hierher.
  - Werkzeuge in `werkzeuge/` ohne Aufrufer und ohne Rolle in der Pipeline prüfen; was nur Beleg ist, bleibt im Archiv `prototypen/`.
  - Danach `npm test`, `npm run typecheck`, Build; Größe des Repos und des Builds vorher/nachher notieren.
- [ ] **K8 · Leistung: leicht zu Holendes und mögliche Engpässe, mit Profiler gemessen.** *Auftraggeber 2026-12-07:* „low hanging fruits und Stellen, die Performance-Engpässe verursachen könnten (mit Profiler messen)“.
  - Erst messen: `werkzeuge/leistung/messen.mjs` (alle Szenen, Grafikkarte und Swiftshader, CPU-Drossel 4–6, Kaltstart auf 4 Mbit/s), bevorzugt auf dem Rechenserver; Vorher-Build von `main` (`bauen.sh vorher main`). Dazu Minispiele (Rennen, Bodenrennen, Zielschießen, Kampf, Schau) und volle Räume (Stall Stufe 3, Trophäenzimmer mit vielen Stücken, Zuchtbuch und Paarungsbuch).
  - Bekannte Kandidaten aus [Technik-Hinweise, Leistung](beobachtungen/technik-hinweise.md#leistung): Hauptchunk über 500 kB (Fenster und Vorführstände nachladen), `ctx.font` je Bild im Rennen, Zuchtbuch/Paarungsbuch nach dem Vorrechnen, Kauen an der Boxtür; außerdem Vorladen der Stufe 2 auf mobilen Daten ([Technik und Pflege](beobachtungen/technik-und-pflege.md)).
  - Umsetzen nur, was die Messung als teuer zeigt und mit wenig Umbau geht; Größeres als Beobachtung mit Messwert eintragen. Je Änderung Vorher/Nachher mit demselben Lauf, Ergebnisse in `technik-hinweise.md` (Abschnitt Leistung).
  - Darstellung bleibt pixelgleich, wo nichts Sichtbares gemeint ist (`werkzeuge/leistung/pixelgleich.mjs`).
- [x] **K9 · Proben mitten in einer Kette: eine Station, die den Tag rund abschließt.** *Auftraggeber 2026-12-07:* „ja gerne eine Station, die es rund abschließt“.
  - Betroffen: `horn-windscharte` (Wilddrachenhorn), `reiter-keller` (Drachenreiter, bringt den Plan der Burg), `krone-klamm` (Nebelkrone, bringt die Sternkarte). Heute endet der besondere Tag mit dem Ergebnis der Probe.
  - Nach der Probe folgt am selben Tag eine kurze Station ohne neue Wahl von Gewicht: Rückweg, Blick auf das Gefundene, ein Satz, der zur nächsten Station zieht. Je Ausgang der Probe (gelungen / misslungen) passend. Als Daten der Kette, nach dem Muster, mit dem C3 Kettenenden und den Netzdieb umgebaut hat; keine neue Fallunterscheidung.
  - Bilder: vorhandene Szenenbilder des Ziels nutzen, wo sie passen; fehlt eines, ein neues Szenenbild 🍌 (1500 × 1000, WebP).
  - Durchspieltest des Horn-Abenteuers anpassen; Texte nach `design/oberflaeche/texte-und-hilfen.md`.
  *Erledigt 2026-12-07:* Ausklang als Daten (`ausklang`/`ProbenAusklang`, `mitAusklang`): Nach der Probe an Windscharte, Burgkeller und Klamm folgt am selben Tag „Über den Wolken“, „Im Burghof“ bzw. „Am alten Horst“, gelungen wie misslungen, Text je Ausgang, zwei leichte Wahlen ohne Abschluss. Kern- und App-Tests, Durchspieltest (Horn) nachgezogen. **Abzunehmen:** Texte. Bilder: vorhandene des Ziels (`wolkenkamm-aufstieg`, `wolkenkamm-horst`, `ruinen-warme-steine`) als Ersatzbild; eigene 🍌 nur auf Wunsch (Beobachtung in `raeume-und-bilder.md`).
- [ ] **K10 · Abenteuer: die drei offenen Logikpunkte aus C5/C7 beheben.** *Auftraggeber 2026-12-07:* „die noch offenen Punkte sollten behoben werden. Plane die Änderungen und neuen Bilder ein.“
  - `glocke-sichtung`: Nach `GRAUSCHWINGE_RUHT` ein zweites Szenenbild ohne Skelettdrachen, die Mauer mit Amseln, wie der Text (`textJe`) es schon sagt 🍌. Bildwahl je Zustand als Daten der Szene.
  - `laterne-licht`, Wahl 2: eigene Kulisse für die Probe statt der Ranken-Kulisse (eine Laterne, die angezündet wird, statt Dornenranken) 🍌 bzw. 🖥️ je nach Bildart (Minispiel-Kulisse 1920 × 1080, WebP). Nach K3, weil die Ranken-Kulisse dort umgebaut wird.
  - Odila: Wer sie über `bergsee-einsiedelei` vor `ruinen-dohlen`/`horn-geschenk` besucht, bekommt das Gerücht `glocke` gleich dort, wo sie davon erzählt.
  - Die Texte der 24 behobenen Lücken hat der Auftraggeber noch nicht geprüft (liegt bei ihm).
- [x] **K11 · Doku-Abgleich: Systemdokumente, READMEs und Kommentare auf den Stand der ADRs bringen.** *Auftraggeber 2026-12-07:* „Einige deiner Informationen waren veraltet. Liegt das daran, dass wir veraltete Doku haben? Können wir das bereinigen?“ Kommt **vor K1**, weil jede Sitzung und jeder Unteragent für Block K diese Doku liest.
  - Anlass: In der Abnahme-Runde am 2026-12-06/07 beschrieben `design/systeme/wettbewerbe.md`, die Kern-README und Kommentare noch Artklassen der Schau (seit ADR 0037 eine Schau je Liga), und eine Beobachtung (Akten im Aktenschrank) beschrieb eine Regel, die längst geändert war.
  - Vorgehen je ADR ab 0030 (vor allem 0037 mit 14 Einzelpunkten, 0038–0044): Was das ADR streicht oder ändert, in `design/systeme/`, `design/oberflaeche/`, den Paket-READMEs (`packages/kern/src/spiel/README.md` u. a.), den `AGENTS.md` und den Code-Kommentaren suchen und nachziehen. Stichprobe vom 2026-12-07: Begriffe wie Artklasse, Ringregel, Schauvorbereitung, Brutpflege (als besonderer Tag), Übungstechnik, „Selbst trainieren“ stehen noch in Doku und Kommentaren; je Fund prüfen, ob er Gestrichenes meint oder noch gilt.
  - Beobachtungen: alle Zeilen mit Status „offen“, „zur Abnahme“, „geplant“ gegen Code und Git-Log prüfen; was schon erledigt oder überholt ist, ins Archiv.
  - Code-Reste gestrichener Mechaniken (Bezeichner, Texte, Ladecode für alte Felder) nicht hier, sondern mit K7 aufräumen; hier nur notieren.
  - Damit es nicht wieder passiert: Im Skill `abschnitt-abschliessen` einen Schritt „Doku-Abgleich“ ergänzen (vom ADR des Abschnitts aus nach Gestrichenem suchen; Beobachtungen des Themas nachziehen).
  *Erledigt 2026-12-07:* K11a (ADR 0037), K11b (ADR 0030–0036, 0038–0044) und K11c (Beobachtungen) in drei Unteragenten-Läufen; nur Doku und Kommentare. Code-Reste und ADR-Abweichungen stehen in [Technik und Pflege](beobachtungen/technik-und-pflege.md) (für K7 bzw. die ADR-Abnahme). Skill um den Schritt „Doku-Abgleich“ ergänzt.
