# C · Umbauten an Abenteuern und Minispielen (Kern)

Teil der [Taskliste Notizen 10](README.md).

*Auftraggeber 2026-12-04: Block B abgenommen; Block C ohne Zwischenabnahmen durcharbeiten, danach Abschlussprüfung und
Push. **Szenenbilder:** Der Agent schreibt die Prompts nach [Bildaufträge Block C](../bildauftraege-block-c.md), der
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
  siehe [Beobachtungen](../beobachtungen/drachenleben-und-abenteuer.md).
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
  *Erledigt 2026-12-06 (ohne Zwischenabnahme, Auftraggeber 2026-12-04):* Alle Gerüchtquellen und Text-Bild-Stellen geprüft und umgeschrieben (`horn-geschenk`, `horn-pruefung`, `gruft-begegnung`, `wald-baumstamm`, `nebelinseln-landung`, `kueste-wellen`, `nebelinseln-lied`, `bergsee-einsiedelei`, `handschuh-fund`, `namensband-fund`, `steinei-fund`); offene Kleinpunkte in [Beobachtungen](../beobachtungen/drachenleben-und-abenteuer.md).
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
  *Erledigt 2026-12-06 ([ADR 0042](../entscheidungen/0042-echtes-rennen-im-feld.md)):* `Rennformat` (`zeit` | `feld`), Woche 11 Flug- und Bodenrennen ohne Schrittmacher/Windschatten, deterministische Gegnerläufe (`erzeugeGegnerPilot`, `feldRenngegner`) für identische Zeiten in Bild und Rangliste, Live-Feld in Tiefenebenen mit Namensfähnchen und Live-Rangliste in `Rennen.svelte`/`RennSpiel.svelte`/`zeichnen.ts`, Trophäen-Art `rennpokal` je Liga (3 Bildprompts in `bildauftraege-block-c.md`, vorläufiger Rückfall auf Renn-Meisterpokal).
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
  *Erledigt 2026-12-05 ([ADR 0041](../entscheidungen/0041-meisterschaften-ueber-das-jahr.md)):* `FesttagDef.meisterschaft`
  ist die Disziplin, Woche 11 heißt „Rosenfest“ und ist ein Kampfliga-Spieltag, das Kampfturnier läuft zur
  Wintersonnwende nach allen sieben Spieltagen; Meistertitel je Disziplin ein Jahr; Anschlagbrett und Kalender nennen
  die jeweilige Meisterschaft. Namen und Texte abzunehmen ([Beobachtungen](../beobachtungen/wettbewerbe.md)).
- [x] **C10 · Besonderes Format für Schau- und Zielschieß-Meisterschaft ([ADR 0043](../entscheidungen/0043-meisterschaftsformate-schau-und-zielschiessen.md), entschieden 2026-12-06).**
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
