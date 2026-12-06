# D · Bilder und Räume

Teil der [Taskliste Notizen 10](README.md).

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

### Bild-Bedarf aller Blöcke auf einen Blick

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
