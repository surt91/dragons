# Taskliste aus der optischen Abnahme vor 1.0 (2026-12-04)

Quelle: Rückmeldung des Auftraggebers vom 2026-12-04 zur Bildliste `packages/app/screenshots/abnahme-1-0/README.md` (Abschnitte 1–12). Alles, was dort nicht erwähnt wurde, ist **abgenommen** (Entscheidung Auftraggeber 2026-12-04). Abschnitt 9 (Kampf, Kampfliga, Turnier) wird später betrachtet, weil sich dort noch etwas ändert (C8–C11 der [Taskliste Notizen 10](taskliste-notes-10/README.md)).

Gleiche Regeln wie in der [Taskliste Notizen 10](taskliste-notes-10/README.md): Entscheidungen des Auftraggebers mit Datum, eigene Vorschläge als „abzunehmen“. Je Task ein Commit, abhaken (`[x]`). Was offen bleibt, wandert nach `design/beobachtungen/`. Die Datei wird gelöscht, wenn alles erledigt ist. Kennzeichen: 🖥️ Bildserver · 🍌 Nano Banana · ohne Kennzeichen nur Code und Texte.

**Reihenfolge-Vorschlag:** nach Block A der Notizen 10 erst die kleinen Code-Tasks (H1, G1, G2, G4, F1), dann F2, H2, H3, danach die Bild-Tasks (G3, H4, I1) gebündelt mit D1/D2/D5/D6. I2 ist ein Gespräch und kann jederzeit stattfinden. Block J (Spielstart) kam am 2026-12-05 dazu und ist reine Code-Arbeit. Block K (2026-12-06) ebenfalls; K1 zuerst, weil es Gründen-Fenster und Spielstart berührt.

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

Quelle: Gespräch mit dem Auftraggeber am 2026-12-06 über die offenen Beobachtungen. Beide Tasks sind reine Code- und Textarbeit und kommen vor 1.0.

- [ ] **K1 · Schwierigkeitsgrad „Schwer“ streichen.** *Auftraggeber 2026-12-06: „wir streichen schwer“.* Es bleiben Normal (`ausgewogen`) und Sandbox.
  - `Schwierigkeit` in `kern/spiel/typen.ts` verliert `'schwer'`; der Compiler zeigt alle Stellen (Gründungspunkte `GRUENDUNG_JE_GRAD`, Stellwerte der Grade aus F13, Gründen-Fenster, Gründungsurkunde, Menü, Spielstand-Paket und Import).
  - Spielstände mit `schwer`: bis 1.0 dürfen sie brechen (ADR 0038). Vorschlag (abzunehmen): beim Laden still auf Normal setzen statt abzulehnen, wenn das nur eine Zeile kostet.
  - ADR 0031 um einen Nachtrag ergänzen, `design/systeme/spielstart.md` und die Kern-README nachziehen. Die Beobachtungen zu Schwer schließen: die Zeilen zu den Gründungspunkten und zu den Stellwerten der Grade in [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md) sowie der Spieltest-Punkt „Schwer mit Leistungs-Gründern“ in `stand.md`.
  - Tests: keine Erwartung an `schwer` mehr; Langzeit-Proben, die über alle Grade laufen, auf zwei Grade umstellen.
- [ ] **K2 · Halter in Spielworten erklären statt in Regeln.** *Auftraggeber 2026-12-06:* Weg 1 (Halter bleiben wie sie sind), aber nicht technisch erklärt, sondern etwa so: „bleibt im Dorf, der Halter wird dir Briefe über [Name] schicken“. Die Mechanik (Zuchtbuch, Rückdeckung, Farbschlag) ändert sich nicht.
  - Dort, wo man entscheidet: Vermitteln aus der Kinderstube (gegenüber dem Verkauf an den Händler), Ei abgeben und Eierkiste („geht nach zwei Wochen an einen Halter“). Wenn der Halter schon feststeht, beim Namen nennen („Bleibt im Dorf bei Postmeister Fritz. Er schreibt dir, wie es Glimmer geht.“); sonst „bei einer Familie im Dorf“. Prüfen, ob der Kern den Halter vor der Entscheidung kennt; falls nicht, wird er vorher gezogen (gleicher Strom, kein Unterschied im Ergebnis).
  - Händler im selben Ton als Gegenstück („zieht weiter, du hörst nichts mehr von ihm“), ohne Prozentzahlen; Erlös und Ruf stehen wie bisher als Zahl daneben.
  - Katalogeinträge `halter`, `vermitteln`, `zuchtbuch`, `linie` (`app/src/lib/katalog.ts`) im selben Ton umschreiben; Regeln wie Zuchtbuch, Rückdeckung und Farbschlag stehen erst im Zuchtbuch, mit einem Satz, warum ein Tier im Dorf noch zählt.
  - Texte nach `design/oberflaeche/texte-und-hilfen.md`; Sichtprüfung am Bildschirmfoto (Kinderstube, Ei-Fenster, Zuchtbuch). Danach die Beobachtung „Halter-Konzept“ in [Drachenleben und Abenteuer](beobachtungen/drachenleben-und-abenteuer.md) auf „zur Abnahme“ setzen.
