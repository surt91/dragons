# Raumbilder: Pipeline für Räume, Requisiten und Figuren

Werkzeug für die gemalten Raumansichten ([Raumansichten](../../design/oberflaeche/raumansichten.md), [ADR 0008](../../design/entscheidungen/0008-begehbares-gestuet-raumansichten.md), [ADR 0005](../../design/entscheidungen/0005-grafik-bemalte-teile.md)). Übernommen und aufgeräumt aus dem Spike [`prototypen/spikes/raumansicht/`](../../prototypen/spikes/raumansicht/README.md). Bilder entstehen lokal mit Qwen-Image 2.1 über ComfyUI ([`werkzeuge/comfyui/`](../comfyui/README.md)); Lizenz `qwen-research`, nicht-kommerziell.

**Stil:** Papiertheater in kolorierter Federzeichnung ([ADR 0015](../../design/entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md), [Umsetzung](../../design/grafik/papiertheater-umsetzung.md)). Die Stil-Sätze kommen aus [`werkzeuge/stile/stile.py`](../stile/README.md) (`GEWAEHLT`); kein Prompt der Pipeline trägt mehr einen festen Stil-Satz. Vorhandene Bilder werden **umgezeichnet** (`umzeichnen.py`), Räume mit Maßstabsfehlern **neu aufgebaut** (Skizze → `erzeugen.py`). Ablauf unten im Abschnitt [Neuer Stil](#neuer-stil-umzeichnen-neu-aufbauen-liefern).

## Ablauf

```bash
python3 -I werkzeuge/raeume/umzeichnen.py erzeugen <schlüssel> …   # App-Bild umzeichnen, richten, Nieten-Kennzahlen
python3 -I werkzeuge/raeume/umzeichnen.py bogen|anker|liefern …    # sichten, Anker prüfen, in die App (siehe unten)
python3 -I werkzeuge/raeume/erzeugen.py [name|muster* …]      # Rohbilder + JSON, Nieten-Filter bei Bearbeitungen
python3 -I werkzeuge/raeume/kontaktbogen.py [/tmp/bogen.jpg] [--nur=…]   # Sichtung
python3 -I werkzeuge/raeume/waehlen.py ziel=stem …            # Auswahl in auswahl.json
python3 -I werkzeuge/raeume/aufbereiten.py [--aufraeumen]     # export/<ziel>.webp + export/bilder.json
python3 -I werkzeuge/raeume/skizzen.py [--nur=praefix,…]       # Blockout-Skizzen roh/papier/skizze-<name>.png
python3 -I werkzeuge/raeume/anker.py raster <ziel>            # Raster zum Ablesen von Ankern, Masken, Flächen
python3 -I werkzeuge/raeume/anker.py tueren <ziel>            # Stall von vorn: Türöffnungen und Türkante messen
python3 -I werkzeuge/raeume/insitu.py erzeugen|ausschneiden   # Verfahren A für feste Stellplätze (Labor)
python3 -I werkzeuge/raeume/raeume.py                         # export/<raum>.json (+ Schatten-Ebenen)
python3 -I werkzeuge/raeume/probebild.py [szene …]            # probebilder/<szene>.jpg
python3 -I werkzeuge/raeume/pruefen.py                         # Pflicht: Worst Case + Überlappungsbericht
python3 -I werkzeuge/raeume/pruefen.py --farbigkeit           # Pflicht nach jedem Raumbild: Sättigung in der gemeinsamen Spanne
python3 -I werkzeuge/raeume/upscale_2x.py [muster …]          # 2×-Hintergründe (`<schlüssel>@2x.webp`, Manifest-Feld `zweiX`)
python3 -I werkzeuge/raeume/app_liefern.py --nur=praefix,…    # in die App: packages/app/src/raeume/bilder/ (nur mit --nur!)
```

Gestufte Ketten (Stufe 1 → 2 → 3, Sommer → Winter) entstehen in mehreren Läufen: `erzeugen.py` überspringt Einträge, deren Basis (`@ziel`) noch nicht gewählt ist.

## Dateien

| Datei | Zweck |
|---|---|
| `bausteine.py` | Stil-Sätze aus `stile.py` (`SATZ`: `szene` für Innenräume, `aussen` für Übersicht und Straße, `objekt` für Freigestelltes; Zuordnung je Kamera `SATZ_JE_KAMERA`; `VERWEIS` am Schluss jeder Bearbeitung), Kamera-Bausteine (`hof`, `gebaeude`, `hof-objekt`, `innen`, `strasse`, `objekt`, `wand`, `figur`), Vorlagen für Bearbeitungen (Ausbau, Rückbau, Winter, Jahreszeit, Inhalt, Variante, Porträt), `Bild`-Datenklasse, Referenzen auflösen, Herkunft schreiben |
| `umzeichnen.py` | **Umzeichnen** vorhandener App-Bilder in den Stil (Fassungen `a`, `c`, `objekt`), Richten, Nieten-Kennzahlen, Bogen, Anker-Bild, Liefern mit Herkunft |
| `richten.py` | Messen und Richten (aus der Probe `raeume-umzeichnen`): Versatzfeld, affiner Ausgleich, Restversatz, Stilkennzahlen, Silhouette der Sprites, Anker der App auslesen |
| `katalog.py` | **alle Prompts als Daten** je Raum; `ZIELE` (Export-Ziel → Art, Kantenlänge) |
| `erzeugen.py` | Erzeugung nach `roh/papier/`; JSON neben jedem Bild (Prompt, Seed, Größe, Referenzen, Stil, Modell, Dauer, Urteil des Nieten-Filters, bei Hintergründen Anteil dunkler Pixel); `--prompts` zeigt die vollständigen Prompts |
| `skizzen.py` | Blockout-Skizzen als Referenz, wo der Text die Proportionen nicht trägt (breite Box, Ställe von vorn, Händlerhof in Drachenmaß); `--nur=` schreibt nur ausgewählte |
| `layout.py` | Geometrie des Stalls von vorn (geplant für die Skizze: `STALL_FRONT`, gemessen am Bild: `STALL_FRONT_GEMESSEN`, Anker wie die App: `stall_front_anker`), Händlerhof in Drachenmaß, Darstellungsmaßstab der Drachen (Spiegel von `drachenmassstab.ts` der App); frühere breite Ställe (`STALL`) nur noch für die alten Skizzen |
| `kontaktbogen.py`, `waehlen.py`, `auswahl.json` | Sichtung und Auswahl als Daten (Ziel → Rohbild); `insitu/<raum>/<hg>/<anker>`: Hand-Auswahl oder `-` = Rückfall auf das Sprite |
| `anlagen_saeubern.py` | **Anlagen säubern** (Trainingsplatz): Wiesenreste im Farbton vom Umriss her lösen, angefressene Bretter und Masten auf Magenta ergänzen lassen, neu freistellen; Schatten und Manifest zieht `liefern` nach. Fallen: Das Modell malt das Magenta blasser und in Zwickeln dunkler (Ton messen, dort zählt die Sättigung); fast fehlende Teile lässt es weg (vorher aus einem heilen Nachbarn kopieren). Zweiter Gang (`vorher`, `sauber`): auf dem schon gesäuberten Stand etwas ergänzen lassen (Pfosten, Anschluss an den Boden) |
| `flammen_saeubern.py` | **Flammen im Bruthaus säubern**: blasses Holz und Wandreste nach Sättigung lösen, Löcher schließen (auch im Glasprisma). Falle: Lücken zwischen den Kohlen sind keine Löcher; geschlossen wird nur, was hell umgeben ist |
| `werkecke.py` | **Rechter Teil des Labors**: Raum ohne und mit Werkbank (Nano Banana bzw. Bildserver) an das alte Bild setzen; der Unterschied wird das Bildteil `labor/werkbank-<stufe>` samt Schornstein und Schatten. `liefern` nennt den Anker für `daten/labor.ts`. Fallen: Die Fassung mit Werkbank ist höher aufgelöst als die leere, deshalb gilt sie überall außer hinter der Werkbank; ein Helligkeitssprung in der Vorlage wandert ins Ergebnis, vorher glätten |
| `hoffest.py` | **Szene des Hoffests** (`feste/hoffest`): gemalte Drachen vom Bildserver entfernen lassen, nur deren Bereich übernehmen. Davor stehen im Spiel Drachen vom eigenen Hof, Plätze in `packages/app/src/raeume/hoffest.ts`. Falle: Das Modell dehnt das Bild, rechts um 10 Pixel (`VERSATZ`); ohne Ausgleich stehen am Rand des Bereichs doppelte Umrisse, etwa ein zweiter Ärmel neben dem Gast |
| `nahtbogen.py` | **Nahtbogen** zur Sichtprüfung: bei jedem kachelbaren Bild rechter an linkem Rand (Skill `bilder-pruefen`) |
| `aufbereiten.py` | Zuschnitt (Bühne 1600 × 900, Panorama Höhe 900), Alpha-Bereinigung, Fußpunkt/Standfläche/Schwerpunkt, WebP; Panoramen aus zwei Rohbildern mit Naht (`NAEHTE`, Auswahl „a+b“); Nachbearbeitung je Ziel (`NACHBEARBEITUNG`: Flammen freistellen, Thermometer leer/voll); `--aufraeumen` |
| `ebenen.py` | **Ebenenpaar** Objekt + Schatten: Schatten-Ebene eines Sprites aus Alphakanal und Lichtrichtung (Schlag- und Kontaktschatten als Abdunklungsfaktor); Lichtart `wand` für Hängendes (versetzter weicher Schatten auf der Wand) |
| `insitu.py` | Verfahren A: Zielrahmen, Registrierung (Phasenkorrelation), Differenzmaske, Trennung in Objekt- und Schatten-Ebene, Nieten-Filter mit Maßstabsprüfung, Rückfall auf das Sprite. Seit Arbeitspaket 5 vor allem **In situ auf den Bildern der App** (`app-liste`, `app-erzeugen`, `app-ausschneiden`, `app-liefern`, `app-teilen`, `app-gemeinsam`): Requisit in den leeren Raum des Papierstils zeichnen, mit einer Schlüsselfarbe je Auftrag freistellen, leichter Papierschatten; Aufträge in `AUFTRAEGE` (Stall, Labor, Kontor, Box) |
| `insitu_bruthaus.py` | In-situ-Aufträge für Bruthaus und Stadt (eigene Tabelle, gleiche Befehle wie `insitu.py`) |
| `figuren_freistellen.py` | Figuren und Porträts im Papierstil: Rohbild der Umzeichnung oder neues Rohbild (`papier/<name>-s<seed>`) per Grün-Bearbeitung freistellen, zuschneiden, liefern; `papiergrund`: schon gemalte Porträts auf hellem Papiergrund (Nano Banana, Original unter `input/`) ohne Bildserver freistellen und liefern (`freistellen.alpha_papier`; Falle: von Haarsträhnen eingeschlossenes Papier bleibt als heller Hof, auf dem hellen Porträtrahmen unsichtbar). Neues Porträt: Kopflage in `packages/app/src/raeume/portraets.ts` eintragen; blasser Stoff auf reinweißem Grund: `--blass`, nur unterhalb der Haare, sonst füllen sich deren Lücken; `weissgrund`: Geräte mit offenen Zwischenräumen, `--glas` schützt die Lichter einer Kugel |
| `nano_liefern.py` | Freigestelltes von Nano Banana (RGBA) in die App liefern: Alpha säubern, zuschneiden, Zielhöhe, Herkunft, Schatten, Manifest; `modell` in der Serie nennt eine andere Herkunft (Weboberfläche); ein neu gezeichnetes Bildteil behält seine Lage (`bbox_buehne`, seitlicher Fußpunkt), `lage` in der Serie nimmt die eines anderen Bilds (Winterfassung) |
| `rosette_bronze.py` | Bronzene Preisrosette aus der silbernen **tönen** (nur der graue Stoff, das Holz bleibt); danach `nano_liefern.py`. `schaustuecke.py liefern` und `insitu.py` würden Rosetten und Trainingsplatz der Übersicht mit den alten Bildern überschreiben |
| `papierreste.py` | Papierreste (weiße Flächen zwischen Arm und Körper, heller Saum) aus gelieferten Figuren und Porträts lösen; erst den Bogen ansehen, dann `--schreiben` |
| `freistellen.py` | **Freistellen per Schlüsselfarbe** (gemeinsamer Baustein für Figuren und Schaustücke): Grün- bzw. Magenta-Bild in der Größe des Rohbilds, Alpha mit Wahl der Lochfüllung (`alle` für Figuren, `klein` für Pokale mit offenen Henkeln) |
| `umbau.py` | **Umbau eines gelieferten Raumbilds**: ein Möbel ersetzen, nur in einem Fenster, außerhalb Pixel für Pixel gleich (Arbeitswand im Kontor, ADR 0030); Abschnitt unten |
| `wandkarte_kontor.py` | **Wandkarte im Kontor**: die Spielkarte (`kontor/karte`) per Bearbeitung mit Referenz in die Rahmenöffnung von `kontor-1…3` malen, nur in der Öffnung eingesetzt (Auftraggeber 2026-12-10); Abschnitt unten |
| `grabungskarte.py` | **Kacheln für „Karte lesen“**: gemalte Kartenzeichen freistellen und zu nahtlosen Geländekacheln setzen, Landmarken einzeln; Abschnitt unten |
| `abschnitte.py` | **Räume aus Abschnitten** (Trophäenzimmer, Labor-Werkecke): Wandvorlage je Stufe als Kachel, Möbel je Abschnitt auf die Wand an seiner Stelle, Richten, Ton, Randzonen aus der Vorlage; Messung der Möbelkanten und der Nähte, Anbau-Probe; Abschnitt unten |
| `boden_parallax.py` | **Parallax-Ebenen der Rennen** als Tabelle `EBENEN`: Bodenrennen (`boden-…`) und Renn-Proben je Ort (P8, Präfix des Orts, z. B. `spalte-…`, eigener Stil-Vorsatz `stil`). Rohbild → 50 % rollen → Mittelnaht per Qwen-Edit heilen → weiche Überblendung (exakt kachelbar) → Weiß von oben oder unten (`frei_von`, Felsdecke) freistellen → WebP, Herkunft, Manifest (`vorladen: "bedarf"`). `erzeugen`/`liefern [ebene …]`. Fallen: Qwen setzt ungefragt Tiere ins Bild und färbt Fels ocker – Prompt ausdrücklich leer und kalt halten; ein Streifen, der nicht von Rand zu Rand reicht, kachelt mit Lücken. Steht eine Himmelsfarbe („sky blue“) im Stil-Vorsatz, malen auch die Streifen Himmel statt weißen Grund und das Freistellen scheitert – Himmelsfarben nur in den Prompt des Hintergrunds; weiße Wolken lassen sich vom weißen Grund nicht trennen und gehören in den Hintergrund (ziehend per `drift`). Falle: Das Heilen lässt die Naht manchmal einfach stehen (Kante in `geheilt-….png`), am einzelnen Bild sieht man das nicht – nach dem Liefern am Nahtbogen ansehen (`nahtbogen.py`); hilft kein anderer Seed, `luecke=(breite, seed)`: Der Streifen um die Naht wird gelöscht und neu gemalt, außerhalb bleiben Bild und Umriss stehen. Kandidaten mit mehreren Seeds vorher in `/tmp` sichten, den besten als `seeds` eintragen. Nebel als eigene Ebene (`frei_von="nebel"`): weißer Dunst auf Schwarz gemalt, Helligkeit wird Deckkraft (Nebelschlucht). Läuft ein Pfad durchs Bild, bricht er an der geheilten Naht auf zwei Höhen ab – `naht_zusatz` sagt dem Heilen, ihn zu verbinden. Steht Fels („rock“) im Stil-Vorsatz, malt Qwen auch in einen reinen Meereshintergrund Felsblöcke – Hintergründe der Küste mit eigenem Stil ohne Fels (`MEER_STIL`). Einzelstücke am Start oder Ziel einer Strecke (Kutter der Hafenausfahrt, Wolkenkamm und Horst der Klamm; `start`/`ziel` als `StreckenStueck` in `rennen/ebenen.ts`, mit eigenem Parallax-Faktor): `kachelbar=False` – kein Naht-Heilen, Grün-Key mit `was_freistellen`, ringsum beschnitten, Höhe aus dem Seitenverhältnis (`ziel_groesse=(b, 0)`). Ebenso die Eisbrocken der Firn-Probe (`firn-eis-…`, `EIS_BROCKEN` in `zielschiessen/eis.ts`; Schatten aus dem Canvas, „no shadow, no snow“ im Prompt). Falle: „glowing blue heart“ malte in zwei von neun Kandidaten ein Herz – „core“ sagen; ohne „ink pen contour lines“ im Motiv fehlten die Federstriche der Kulisse. Sonnenhelle Felsflanken (Windscharte, `scharte-flanken`) frisst das Weiß-Freistellen von oben weg – dort Grün-Key mit `was_freistellen`. Falle (Q4): Ferne Küstenstreifen (Klippen der Brandung, Stadt am Hafen) malt Qwen mit eigenem, zum Weiß hin ausbleichendem Wasser am Fuß; über dem Meer des Hintergrunds zeichnet das einen hellen Streifen mit Kante. `wasser_unten_ab` (Rohbild-Zeile) stellt dieses Wasser beim Liefern von unten frei (kühle Töne und Schaum, warmer Fels und Mauerwerk bleiben) und beschneidet unten; Lage im Satz dann so wählen, dass der Fuß auf dem Horizont des Hintergrunds steht. Falle (Q6): Bei Einzelstücken mit Grün oder hellen Flächen (Wiese, Sand, Wasser, grüne Glaskugeln) verlor der Grün-Key fast alles (am Strand blieb nur die Schleifspur), ein Magenta-Key färbte das ganze Bild um – dort `key="papier"` (Abstand zum Papiergrund, `fs.alpha_papier`, ohne Bildserver). Weißer Schnee verschwindet bei jedem Freistellen mit dem weißen Grund – kein Firnfeld als Motiv (Kessel der Windscharte: Bergwiese) |
| `ebenen_nacharbeit.py` | **Nacharbeit an Ebenen**, deren Freistellen nicht reicht; wird von `boden_parallax.py liefern` aufgerufen (`inseln`, `wolke_seeds` in `EBENEN`). `inseln`: jede Insel einzeln vor Grün neu gezeichnet, deckend bis zur Wasserlinie. `wolke_vor_fels`: Fels ohne Wolke, dann die Wolke vor Grün gemalt und ihre Halbtransparenz herausgerechnet; ein gerechneter Auslauf sah künstlich aus. Falle: einzelne Restpixel verfälschen den Beschnitt, deshalb zählt nur das größte zusammenhängende Stück; ändert sich die Bildhöhe, `h` in `rennen/ebenen.ts` nachziehen |
| `rennen_winter.py` | **Winterfassung der Festtagsrennen** als Tabelle `WINTER`: Ebenen und Gelände per Qwen-Edit aus den grünen Bildern umgemalt, Umriss und Alphakanal bleiben. Kachelbare Ebenen werden vor der Bearbeitung um ihre eigene Fortsetzung verlängert und danach im Randstreifen überblendet – ohne eigenes Naht-Heilen. `ton` dunkelt den Schnee ab, damit helle Drachen sich abheben. Weißer Schnee übersteht das Freistellen hier, weil der Alphakanal vom Grundbild kommt. `erzeugen`/`liefern [bild …]`. Fallen: Manche Seeds verschieben ferne Berge ungleichmäßig, dann steht neben den Gipfeln ein Saum vom Grund – auf dunklem Grund ansehen, anderen Seed nehmen (über 12 px Versatz bricht das Liefern ab). „Snow cap on its top“ schneite die ganze helle Flanke des Brockens ein – schneefreie Flächen ausdrücklich nennen |
| `schaustuecke.py` | **Schaustücke in hoher Auflösung** (Verfahren B): Trophäen und Fundstücke als Einzelbild, Metallreihen als Bearbeitung, Freistellen, Bogen im gemalten Zimmer, Liefern mit 600 px und Schatten-Ebene; Abschnitt unten |
| `boxinneres.py` | **Inneres der Stallboxen** (Bretter, Balken, Stroh) in die Türöffnungen von `stall-1…3` malen, je Stufe ein Bild für alle Boxen; dazu den schwarzen Saum der Tröge an der Tür abtragen (`troege`), die Kanten der Tröge in der Box begradigen (`troege-box`) und das Zuchtbuch des Kontors beschneiden (`zuchtbuch`). Abschnitt „Stall von vorn und Drachenmaß“ |
| `einzelbilder.py` | **Freigestellte Einzelbilder** als Tabelle `BILDER`: Laterne kalt/brennend, Schießstand, Richterpult. Qwen gibt über die Prompt-Hülle selbst RGBA aus, ein Schlüsselbild entfällt. `erzeugen`/`bogen <name> [--seeds=…]`, `liefern <name> …`. Fallen: Ohne ein Bild der App als `stilbild` malt Qwen Metall und Holz glatt (Seeds 1–4 der Laterne). Der Rand trägt einen hellen Saum; ihn nur abzutragen frisst die Tuschekontur an, deshalb nimmt der Randstreifen (`rand`) die dunkelste Nachbarfarbe an – nicht bei Schnee. „Ohne Lücken“ zwischen Brettern befolgt Qwen nicht. Zwei Zustände: den zweiten als Bearbeitung des ersten malen und mit `umriss_von` auf dessen Alphakanal legen; er verschiebt sich sonst um wenige Pixel |
| `vorlagen/` | versionierte Vorlagen, die ein späterer Lauf genau so wieder braucht: die Wandkacheln des Trophäenzimmers (`<raum>-wand-<stufe>.webp` mit Herkunft) |
| `stadt_haendler.py` | Teilneubau der Stadt: Abschnitt Drachenhändler in Drachenmaß in die umgezeichnete Stadt einblenden |
| `massstab.py` | Maßstab eines Raumbilds prüfen: Messbogen mit Bezugsmenschen und Horizont (Maßstabs-Durchsicht) |
| `gebaeudeschatten.py` | **Schatten der Gebäude auf der Übersicht** als eigene Ebene aus dem Grundriss: dunkler Sockel, kurzer Schlagschatten nach rechts, im Schnee bläulich; nach jedem neuen Gebäudebild neu laufen lassen, `--probe=` zeigt alle auf der Wiese |
| `bodenkontakt.py` | Bodenkontakt der Gebäude auf der Übersicht: Gras bzw. Schnee am Sockel, Kontaktschatten, Erde vor der Tür; je Gebäude, Stufe und Jahreszeit (Abschnitt „Bodenkontakt der Gebäude“) |
| `umrisse.py` | Umrisse (Alpha > 24, Raster 2 px) aller Sprites unter `hof/` und weiterer Bildteile (`WEITERE`, z. B. Abenteuerbuch) nach `packages/app/test/umrisse.json`, mit SHA-256 und Randanteil je Bild: Grundlage der Tests, dass sich Bildteile der Übersicht in keiner Stufe und Jahreszeit unzulässig überdecken (`test/hof-ueberdeckung.test.ts`) und dass ein Bildteil nicht vom Ausschnitt abgeschnitten ist (`test/kontor-bildteile.test.ts`). **Nach jedem Liefern eines dieser Bilder neu laufen lassen**, sonst schlägt der Test an der Prüfsumme fehl |
| `raeume.py` | **Raumbeschreibungen als Daten** (Anker je Hintergrundvariante, Masken, Hotspots, Licht, Weltmaßstab) → `export/<raum>.json` |
| `anker.py` | Raster zum Ablesen; Anker per lokaler Korrelation auf eine Bearbeitung übertragen; Anker eines Raums anzeigen; Türöffnungen eines Stalls von vorn messen (`tueren`) |
| `probebild.py`, `probeszenen.py` | Probebilder aus dem Export (dieselbe Darstellung wie die Bühne); Szenen und Worst-Case-Belegungen; Boxtür-Pose als Kopf-Ausschnitt des Drachen-Exports (`boxtuer_bauen`) |
| `pruefen.py` | Überlappungsprüfung, Worst-Case-Probebilder, Farbigkeit (`--farbigkeit`) und Abschnittsnähte (`--naehte`) |
| `app_liefern.py` | Lieferung in die App (Schlüssel der App, Ebenenpaare, `schattenVersatz`, In-situ-Anker, `FLICKEN`: bearbeitete Ausschnitte nur innerhalb eines Rechtecks zurück in einen Hintergrund); schreibt `<schlüssel>.herkunft.json` neben jedes gelieferte Bild |
| `nachbessern.py` | **Nachbessern ohne neue Erzeugung**: rechnet Farbbrüche, Flickkanten und Störendes aus gelieferten Raumbildern heraus und schneidet die Fensterausblicke je Jahreszeit (`FENSTER`, Box und Labor). Aufträge als Daten (`AUFTRAEGE`), Ausgang ist die Git-Revision `VORHER`, damit ein zweiter Lauf nicht doppelt nachbessert. Erst `--aus <Ordner>` ansehen, dann `--liefern` und das Manifest neu schreiben. Wird ein Raumbild neu gemalt: Auftrag löschen, oder das neue Bild committen, die Revision in `NEU_GEMALT` eintragen und neu liefern. **Nadelbäume im Herbst sind grün** (Auftraggeber 2026-12-27), bunt werden nur Laubbäume und Büsche (`nadelbaeume_gruen`): Farbe und Kontrast kommen Stufe für Stufe von echten Fichten desselben Bilds; ein bloßer Farbton machte die Bäume flach und ließ orange Säume stehen. Was Laub ist, zeigen die anderen Jahreszeiten (im Winter kahl). Nach einer Änderung an der Übersicht `--ausblick <jahreszeit>`: schneidet die Fensterausblicke von Kontor, Box und Labor neu |
| `ausbessern.py` | **Einzelne Schadstellen** gelieferter Raumbilder ausbessern, alles andere bleibt Pixel für Pixel stehen (Abschnitt „Ausbessern“) |
| `szenen_nachliefern.py` | Szenenbilder der Abenteuer aus den Originalen bzw. neuen Rohbildern (`--neu <Ordner>`) in 1500 × 1000 px ausliefern, mit Herkunft |

Nicht versioniert: `roh/papier/` (alles, was seit ADR 0015 entsteht: Rohbilder, Skizzen, Umzeichnungen), `roh/verworfen/`, `roh/insitu/*.png`, Diagnose- und Kontaktbögen, `logs/`, `export/`, `probebilder/`. Die ausgewählten Rohbilder des alten Malstils liegen als WebP in `roh/` (Referenzen für die alten Rezepte, nur lesen); alles lässt sich über Prompt und Seed neu erzeugen. Die Herkunft eines gelieferten Bildes steht als `<schlüssel>.herkunft.json` neben ihm in `packages/app/src/raeume/bilder/`.

## Neuer Stil: umzeichnen, neu aufbauen, liefern

**Stand 2026-11-14:** Alle Bilder der App sind im neuen Stil geliefert; Bestand in [`packages/app/src/raeume/README.md`](../../packages/app/src/raeume/README.md). Ab hier entstehen Bilder nur noch nach den Abschnitten unten; die alten Rezepte (`@ziel` auf alte Rohbilder) ziehen den alten Malstil zurück (alte `spike:`-Referenzen sind aus `bausteine.py` entfernt). Tote Schlüssel in `app_liefern.py` (`hof/bauplatz`, `requisiten/bauschild`, `requisiten/pokal-gold`, `stadt/aushang-zettel`, `bruthaus/flammen-stark-3`) sind entfernt.

Seit 2026-11-13 (Arbeitspaket 1 der [Umsetzung](../../design/grafik/papiertheater-umsetzung.md)). Verfahren und Grenzen: [Abschnitt 5.2](../../design/grafik/papiertheater-umsetzung.md#52-räume-und-sprites) und [Probe „Räume umzeichnen“](../../prototypen/stilproben/raeume-umzeichnen/README.md). Alle Rohbilder landen in `roh/papier/` (nicht versioniert); geliefert wird mit Herkunft (`<schlüssel>.herkunft.json` neben dem Bild in der App).

### Umzeichnen (Räume und Gebäude ohne Maßstabsfehler)

```bash
python3 -I werkzeuge/raeume/umzeichnen.py liste labor/* hof/hof-*         # Bildart, Arbeitsgröße, Fassung je Schlüssel
python3 -I werkzeuge/raeume/umzeichnen.py erzeugen labor/labor-1          # Innenraum: Fassung a, Seeds 3–6
python3 -I werkzeuge/raeume/umzeichnen.py erzeugen hof/hof-herbst stadt/stadt   # Übersicht, Stadt: Fassung c (Farben der Jahreszeit)
python3 -I werkzeuge/raeume/umzeichnen.py erzeugen haendlerhof/haendlerhof --seeds=3,4,5,6,7,8   # Außenraum: mehr Seeds
python3 -I werkzeuge/raeume/umzeichnen.py erzeugen hof/stall-2            # Sprite: Fassung objekt, Alpha der Vorlage
python3 -I werkzeuge/raeume/umzeichnen.py bogen labor/labor-1             # probebilder/umzeichnen-labor-labor-1.jpg
python3 -I werkzeuge/raeume/umzeichnen.py anker labor/labor-1 a-s4        # Anker/Flächen der App + Kanten-Überlagerung
python3 -I werkzeuge/raeume/umzeichnen.py liefern labor/labor-1=a-s4 hof/stall-2=objekt-s3   # in die App
```

- **Schlüssel** sind die der App (`packages/app/src/raeume/bilder/<schlüssel>.webp`); Muster wie `hof/hof-*` gehen. Die Fassung folgt aus dem Bild: mit Alpha `objekt`, `hof/`, `stadt/`, `haendlerhof/` → `c`, sonst `a`; `--fassung=` überschreibt. Fassung `c` nennt die Farben der Jahreszeit aus dem Schlüssel (`--zeit=` überschreibt).
- **`erzeugen`** sichert die Vorlage (`roh/papier/umzeichnen/<schlüssel>/vorlage.webp`, mit Git-Blob-Kennung), zeichnet je Seed um und wertet sofort aus: Hintergründe werden auf die Vorlage gestreckt und **gerichtet** (affiner Ausgleich), Sprites zurückskaliert und mit dem **Alpha der Vorlage** freigestellt. Ergebnis `<stem>.webp` in Vorlagengröße, `<stem>.json` mit Herkunft, Messwerten und Urteil. Vorhandene Stems werden übersprungen (`--neu` überschreibt). `messen` wertet vorhandene Rohbilder neu aus.
- **Urteil** (`richten.py`): `niete: …` bei Anteil dunkler Pixel ≥ 20 % (Original mit Flecken), Maßstab des Ausgleichs mehr als 3 % von 1 (verkleinert, verzogen), Rest nach dem Richten Median > 2 px oder < 70 % der Ausschnitte ≤ 3 px (Abnahmekriterium), Sprite-IoU < 0,96. Sonst `ansehen`, dazu Hinweise: Farbdrift > 25 (Jahreszeit, Farben), heller Saum bei Sprites. Nieten nicht nachbessern, anderen Seed nehmen. Ansehen bleibt Pflicht: Papierrand, Kulissenschatten, fremde Inhalte, Text, gemalte Figurenschatten.
- **`liefern`** schreibt `<schlüssel>.webp` (Hintergrund q80, Sprite q86/Alpha q90) und `<schlüssel>.herkunft.json`, trägt `quelle` ins Manifest und ruft `packages/app/werkzeuge/raumbilder.py`. Raumdaten, Masken und Schatten-Ebenen (`-schatten.webp`) bleiben. Nieten liefert es nur mit `--trotzdem`; `--app=/tmp/ordner` liefert probeweise woanders hin (ohne Manifest). Danach `pruefen.py` und die Tests.
- **Stall von vorn** (`stall/stall-*`, Fassung `dunkel`): Mit Fassung `a` wurden die dunklen Türöffnungen in 12 von 12 Seeds zu hellen, leeren Boxen – dahinter sähe man den Körper des Drachen nicht verschwinden. Fassung `dunkel` ist `a` mit dem Satz `DUNKLE_OEFFNUNGEN` (dicht schraffiert, gleichmäßig dunkel, nichts darin). Ausbeute 2026-11-13: Stall 1 7 von 12, Stall 2 7 von 12, Stall 3 2 von 8 (Seeds ab 3; Nieten fast nur „nicht deckungsgleich“). Weil die Öffnungen 20–25 % des Bildes sind, gilt der Anteil dunkler Pixel ≥ 20 % dort nur als Niete, wenn auch außerhalb der dunklen Flächen der Vorlage ≥ 4 % dunkel sind (`dunkel_ausserhalb`; Seed 1 = Original mit Flecken: 10 %, fleckig nachgeschärftes Labor 3: 5 %, gelieferte Ställe ≤ 2,5 %). Das Innere der Boxen kommt danach mit `boxinneres.py` hinein.
- **Weitere Fassungen je Raum** (`FASSUNG_JE_PRAEFIX`): `filz` für `kontor/kontor-*` (die grüne Filztafel wurde mit `a` in 24 von 24 Seeds deckend), `ziegel` für `box/box-nest` (die roten Ziegelwände wurden mit `a` in 6 von 6 Seeds weiß), `farbig` für `labor/labor-*` (siehe unten). Muster: erst einen Satz Seeds mit `a` ansehen; was gewollt farbig oder dunkel bleiben muss und verloren geht, bekommt einen Satz vor „Keep exactly …“.
- **Farbigkeit (2026-11-15):** Mit Fassung `a` wird ein heller Innenraum blass – der Satz „pale, restrained washes“ bleicht Holz zu Grau (Labor 0,23–0,26 mittlere Sättigung gegen 0,35 im Kontor; Kennzahl wie `pruefen.py --farbigkeit`). Fassung `farbig` benennt die Farben der Dinge (Holz honig- und kastanienbraun, Buchrücken, Messing, Glas), nicht die der Fenster und keinen Teppich („the rug in deep red“ legte in Labor 1 rote Läufer unter die Tische). Ergebnis Labor 1/2/3: 0,37/0,36/0,33. Für die Boxansicht gibt es eigene Sätze (`farbig-box`, `farbig-nest`, `farbig-wiese`: Bretter, Stroh „pale golden straw-yellow, never orange“, Ziegel bzw. Wiese und Himmel; der Labor-Satz nennt Bücher und Flaschen und zöge sie in die Box); Ergebnis Box/Nest/Wiese 0,39/0,35/0,38, Ausbeute 4 von 4, 4 von 4, 3 von 4. Danach immer `pruefen.py --farbigkeit`.
- **Aufhellen:** `--hell` entsättigt die Vorlage zur Hälfte und mischt sie mit Papierweiß – das Modell übernimmt die halbe Farbe (so wurde Labor 1 grau). `--licht` mischt nur mit Papierweiß (Stem `<fassung>p-s<seed>`); für Innenräume `--licht` nehmen. Ausbeute Labor 1 mit `farbig --licht`: 2 von 8 deckungsgleich (Seeds 8, 10).
- **Pseudo-Schrift flicken:** `umzeichnen.py flicken <schlüssel> <stem> x0,y0,x1,y1 …` ersetzt in den Rechtecken Striche durch das umgebende Papier (Kriterium „Räume“ 5, Skelett-Tafel im Labor) und schreibt `<stem>f` mit der Nachbearbeitung in der Herkunft; geliefert wird `<stem>f`.
- **Übersicht liefern** schneidet den Fensterausblick des Kontors derselben Jahreszeit neu zu (`kontor/ausblick-<jahreszeit>`, Ausschnitt wie `app_liefern.AUSBLICK_AUSSCHNITT`), mit Herkunft.
- **Ausbeute der Serie 2026-11-13** (Seeds ab 3, ohne Nieten): Labor 1 1 von 24 (nur mit `--hell`; ohne Aufhellung 0 von 18 deckungsgleich, 52–64 % ≤ 3 px), Labor 2 7 von 8, Labor 3 6 von 8, Kontor (`filz`) 14 von 18, Box 4 von 6, Nest (`ziegel`) 8 von 10, Wiese 2 von 6, Übersicht (`c`, Jahreszeitfarben) 23 von 24. Gleiche Seeds geben über die Jahreszeiten bzw. Stufen eines Raums ähnliche Linien – für Varianten denselben Seed bevorzugen.
- **Flicken vor dem Umzeichnen** (Maßstabskorrektur, z. B. Stall 1 mit einer Lage Strohballen): die geflickte Vorlage als `vorlage.webp` (verlustfrei) ablegen, die unveränderte daneben, und in `vorlage.json` das Feld `geflickt` beschreiben; es wandert als `vorlage_geflickt` in die Herkunft jedes Ergebnisses. Gerichtet und gemessen wird dann gegen die geflickte Vorlage.
- **Varianten** (Jahreszeiten, Ausbaustufen): jede einzeln aus ihrer eigenen Vorlage umzeichnen; sie wird auf sich selbst gerichtet.
- **Nach dem Liefern** ist das App-Bild ersetzt; weitere Seeds nutzen die gesicherte Vorlage. Fehlt sie, bricht `erzeugen` ab und nennt den Git-Befehl, mit dem die alte Fassung zurückkommt.

### Anbauen: ein Raum wird zum Panorama (Kontor, 2026-11-15)

Rückmeldung des Auftraggebers: Der Bautisch war im Kontor zu klein. Das Kontor ist deshalb nach rechts zum Panorama verlängert, mit einem Bauwinkel (Wand mit angepinnten Plänen und Lampe, davor der Zeichentisch in Menschenmaß).

```bash
python3 -I werkzeuge/raeume/umzeichnen.py anbauen kontor/kontor-2 --seeds=3,4,5,6        # Modell malt den neuen Teil
python3 -I werkzeuge/raeume/umzeichnen.py anbauen-bogen kontor/kontor-2                   # probebilder/anbauen-…jpg
python3 -I werkzeuge/raeume/umzeichnen.py anbauen kontor/kontor-1 kontor/kontor-3 --von=kontor/kontor-2:s6   # gleicher neuer Teil
python3 -I werkzeuge/raeume/umzeichnen.py liefern-anbau kontor/kontor-2=s6 kontor/kontor-1=von-s6 kontor/kontor-3=von-s6
```

- **Daten:** `ANBAU` in `umzeichnen.py` je Schlüssel-Präfix: `schnitt` (Kern-x, bis zu der das gelieferte Bild bleibt), `breite` (neue Kernbreite), Raum und Inhalt des neuen Teils. Grundlage ist das gelieferte, erweiterte Bild (`anbauen/<schlüssel>/basis.webp`, beim ersten Lauf gesichert).
- **Verfahren:** linke Reserve und Kern bis `schnitt` auf eine Leinwand `RESERVE + breite`, rechts grau; das Modell malt weiter; das Ergebnis wird auf die Grundlage gerichtet und die Grundlage exakt eingesetzt (weiche Naht 40 px links von `schnitt`). Die rechte Seitenreserve geht verloren (dort knickte die Wand zur Seitenwand ab); die App kennt dafür `seitenreserve: { links: 344, rechts: 0 }`.
- **Varianten:** Ausbaustufen bekommen mit `--von` denselben neuen Teil (kein Modelllauf); so steht ein Requisit im neuen Teil in allen Stufen gleich. Naht Kontor 1 und 3 gegen den Teil von Stufe 2: 12 bzw. 11 Grauwerte im Nahtstreifen, am Bild nicht zu sehen.
- **Ausbeute 2026-11-15:** 4 von 4 deckungsgleich (Rest 0 px). Das Modell setzt die Ecke zur rechten Seitenwand früher als verlangt (bei x ≈ 2075 statt am Bildrand); die freie Seitenwand dahinter bleibt Platz für die spätere Tür zum Trophäenzimmer.
- **Requisit im neuen Teil** (seit 2026-12-11 ins Raumbild eingemalt, Abschnitt „Einmalen“): `insitu.py app-erzeugen kontor-bautisch` (Rahmen in Bildpixeln = Kern-x + 344), Zustand mit Plan als Bearbeitung; beide Zustände mit `app-gemeinsam kontor-bautisch-plan:s5 --vorn=kontor-bautisch:s3 --ab=300` auf eine Leinwand (gleiche Größe und gleicher Fuß, unter der Zeile 300 gilt die Basis – die Bearbeitung hatte ein Bein 9 px tiefer gezeichnet).
- **Falle (Abenteuerbuch, 2026-11-17):** Das Freistellen mit Grün läuft nur in einem Ausschnitt um den Zielrahmen (1,7-fache Breite). Malt das Modell den Gegenstand größer als den Rahmen (Abenteuerbuch: Maßstab 1,4), schneidet der Ausschnitt ihn ab – geliefert war ein Buch ohne Oberkante und rechtes Ende, dazu eine helle Tischplatte darunter. Auftragsfeld `weite` vergrößert den Ausschnitt (Abenteuerbuch 2,6); `umrisse.py` misst den Rand (`rand`), `test/kontor-bildteile.test.ts` prüft ihn. Ausbeute mit `weite` 2,6 und dem Zusatz „lies well inside the frame … the desk top itself stays“: 4 von 4 ok, davon zwei ganz frei (s3, s4), s5 wieder an der Oberkante, s6 schräg; geliefert s4.
- **Koordinaten mit Seitenreserve:** Alle In-situ-Aufträge auf Bildern mit linker Seitenreserve (`kontor-*`, `labor-*`, `hof-*`) nennen ihre Rahmen in Bildpixeln (`Kern-x + 344`). Die Trophäen des Kontors und der Auftrag `kontor-plakette` sind entfallen (ADR 0030; die Plakette ist jetzt ein Schaustück, `trophaeenzimmer/plakette`).

### Umbau: Arbeitswand im Kontor (2026-11-17, `umbau.py`)

```bash
python3 -I werkzeuge/raeume/umbau.py erzeugen kontor-1 kontor-2 kontor-3 --seeds=3,4,5,6,7,8
python3 -I werkzeuge/raeume/umbau.py bogen kontor-1                     # probebilder/umbau-kontor-1.jpg
python3 -I werkzeuge/raeume/umbau.py waehlen kontor-1=s3 kontor-2=s4 kontor-3=s8
python3 -I werkzeuge/raeume/umbau.py liefern kontor-1 kontor-2 kontor-3
```

Der Trophäenschrank verschwindet, an seiner Stelle hängt eine leere Pinnwand über einem Aktenschrank (Bildliste in `design/beobachtungen/raeume-und-bilder.md`, Geometrie `layout.KONTOR_ARBEITSWAND`). **Verfahren:** Leinwand ist ein Ausschnitt des gelieferten Bilds (Bild-x 1500–2100, ganze Höhe, ≈ 1,2 MP), darin das alte Möbel durch eine grobe Wand ersetzt (je Zeile zwischen den Wandstreifen links und rechts gemittelt: Putz, Täfelung, Fußleiste und Dielen liegen genau auf ihrer Höhe; oben die Zeile über dem Schrank fortgesetzt, so läuft der Balken bis an die Pinnwand), darauf flache Blöcke der neuen Möbel mit den Schubladenfugen. Bearbeitung mit dem Verweis des Stils, Richten (affin), Ton je Zeile aus den Wandstreifen, dann **Ton der Möbel** (`ton`: Faktor je Kanal auf ein Sollmittel – das Modell malt Kork kräftig orange und das Holz heller und flacher als die übrigen Möbel des Raums; Holz nur, wo es sich von der groben Wand abhebt und gesättigt ist, sonst färbt der Faktor den Schlagschatten an der Wand bläulich). **Einsetzen nur im Fenster** (Kern-x 1282–1590, y 70–750, je Stufe um den Versatz verschoben): An jeder der vier Seiten läuft zwischen Fensterrand und Kern (altes Möbel ∪ neue Blöcke) ein Schnitt minimaler Abweichung (`abschnitte.schnitt`, 4 px weich); außerhalb ist das Bild vor dem Kodieren gleich der Vorlage (Messung `ausserhalb_fenster` in der Herkunft: 0). Das Kodieren als WebP 80 wie bisher kostet außerhalb im Mittel ≈ 1 Grauwert (einzelne Pixel bis 18; verlustfrei wären es 2,1 MB statt 0,4 MB je Stufe).

- **Ausbeute:** Stufe 1 5 von 6 deckungsgleich (alle sechs brauchbar), Stufe 2 5 von 6, Stufe 3 6 von 6. Gewählt nach Möbeln (Füße, Griffe mit leerem Schildchen, Rollverschluss in Stufe 3) und Anschluss des Balkens.
- **Fallen:** „greyish cork“ malte Filz bzw. Pappe, „warm light-brown“ kräftiges Orange – der Ton wird deshalb gesetzt, nicht beschrieben. Ein Tonfaktor über den ganzen Kasten der Pinnwand traf auch den schon getönten Kork (in Stufe 3 wurde er hellgelb): Was ein Eintrag getönt hat, nimmt der nächste aus. Unter dem Schrank nur 3 px über den Kasten hinaus tönen, sonst bekommen die Dielen zwischen den Füßen einen gelben Schein.
- **Nur entfernen (`TEXT_LEER`, Aufträge `kontor-kalender-<stufe>`, 2026-11-17):** Ein Auftrag ohne Blöcke lässt das Modell die grobe Wand als Putz fertig malen – so verschwand der gemalte Monatskalender hinter dem Abreißkalender der App, der ihn rechts und unten nicht ganz deckte (Spieltest 2, Nr. 12). Kasten samt Schlagschatten je Stufe am Bild gemessen (`_MONATSKALENDER`); das Fenster endet rechts vor der grünen Tafel. Gewählt s4 in allen drei Stufen (s3 und s5 ließen einen etwas dunkleren Fleck). Die Vorlage ist das gelieferte Bild mit Arbeitswand; deren Herkunft steht verschachtelt unter `vorlage.herkunft`.
- **Draußen entfernen (`TEXT_WEG`, Auftrag `trainingsplatz-schuppen`, 2026-11-17):** Der Schuppen im Panorama des Trainingsplatzes stand in der Zaunlinie (Riegel endeten an seinen Wänden, ein Pfosten stand vor ihm; Spieltest 2, Nr. 11). Die grobe Wand ist hier ein waagrechtes Streifenbild aus Baum, Hügel und Zaun; das Modell malt Zaun, Baum und Hügel weiter. Falle: Der Kasten muss bis zum Fuß des Pfostens vor dem Schuppen reichen, sonst bleibt unten ein Stumpf stehen. Gewählt s7 (Pfosten an der alten Stelle).
- **Kein Prüfwerkzeug für Nähte von Kacheln:** Das Kontor ist ein Bild je Stufe; geprüft wird die Differenz außerhalb des Fensters und am Bild die vier Ränder (Abnahmebogen mit Differenz ×4).

### Einmalen: Bildteile fest ins Raumbild (2026-12-11, `einmalen.py`)

Was immer im Raum steht (Tür ins Trophäenzimmer, Bautisch im Kontor), gehört ins Raumbild: Dann malt der Raumumbau der
Künstlerin es mit, und Wand, Fußleiste und Boden laufen um es herum durch. Die App behält nur die Klickfläche
(`flaechen`); was sich mit dem Spielstand ändert (der aufgerollte Plan), bleibt ein kleines Bildteil.

```bash
python3 -I werkzeuge/raeume/einmalen.py teil kontor/bautisch-rolle                 # Unterschied zweier Zustände als Bildteil
python3 -I werkzeuge/raeume/einmalen.py erzeugen kontor-1 kontor-2 kontor-3 [--seeds=1,2,3]
python3 -I werkzeuge/raeume/einmalen.py bogen kontor-2                              # probebilder/einmalen-kontor-2.jpg
python3 -I werkzeuge/raeume/einmalen.py liefern kontor-1=s3 kontor-2=s3 kontor-3=s3
```

- **Daten:** `EINMALEN` (Bildteile mit App-Anker, Ausbesserungen mit Ausschnitt, Kern und Prompt), `TEILE` (Unterschiede).
  Vorlage und Bildteile werden beim ersten Lauf nach `roh/papier/einmalen/` gesichert; danach dürfen die Bildteile aus
  der App verschwinden.
- **Verfahren:** in 2× einsetzen (Schatten multiplikativ), Ausschnitt um das Bildteil mit Qwen Turbo ausbessern, nur im
  Kern weich einsetzen (Farbausgleich aus dem Ring), 1× nur dort ersetzen, wo sich 2× geändert hat. Klickflächen der App
  sind gegen `eingemalt` der Herkunft getestet (`test/herkunft.ts`).
- **Fallen:** Ein freigestelltes In-situ-Bildteil trägt seine eigene Wand im halbtransparenten Rand mit (Bautisch: 30 %
  halbtransparent); mit harter Maske bleibt ein Rechteck fremder Wand stehen, deshalb ausbessern statt freistellen.
  Mancher Seed malt das Brett anders (s1: Brett verschoben); das herausgelöste Bildteil auf dem Brett passt dann nicht
  mehr, deshalb im Bogen auf die Geometrie achten (Kontor: s3 in allen Stufen). Ausbeute: 9 von 9 ohne Versatz
  (Phasenkorrelation 0 px), Farbdrift um −4 Grauwerte.

### Nähte zwischen den Abschnitten des Trophäenzimmers (2026-12-27, `naehte.py`)

Am Stoß zweier Abschnitte sprangen Leisten, Tapete und Maserung um einige Pixel. Je Naht malt Qwen Turbo einen durchgehenden
Streifen der Wandvorlage in 2× nach; er wird auf beide Bilder gerichtet und über die Naht gelegt. Fallen:

- **Zuletzt laufen lassen:** `nachbessern.py`, `ausbessern.py` und `abschnitte.py` setzen die Nähte eines Abschnitts zurück. Danach
  committen, die Revision in `naehte.py` (`NEU_GELIEFERT`) eintragen und `liefern --stufen=<stufe>`.
- Der Versatz geht gerade von einer Seite zur anderen über; läuft er zur Mitte auf null aus, bekommen Leisten und Dielenfugen eine
  Welle. In x wird er über viele Zeilen gemittelt, sonst zittern die senkrechten Rahmen.
- 1×- und 2×-Fassung weichen in Ton und Lage voneinander ab; jede bekommt ihren eigenen Streifen. Den verkleinerten 2×-Streifen
  ins 1×-Bild zu setzen, gab zwei neue Kanten. Deshalb beide Fassungen ansehen, der Bogen zeigt nur 2×.

### Kachelschnitte der 2×-Fassungen (2026-12-27, `upscale_2x.py`)

Große Bilder werden in überlappenden Kacheln hochgerechnet und an einem Schnitt zusammengesetzt. Die Kacheln liegen 1 bis 3 px
auseinander; ohne Ausgleich springen dort Leisten, Dielenfugen und Pfosten, die 1×-Fassung ist davon frei. `fuegen` misst den Versatz am
Schnitt und zieht beide Seiten je zur Hälfte aufeinander zu. Fallen:

- **Fertige Bilder:** `upscale_2x.py --schnitte [muster]` rechnet den alten Schnittweg aus den Rohkacheln (`roh/papier/upscale2x/`, nicht
  versioniert) nach und schließt ihn. Bilder von vor dem 24.12.2026 haben eine andere Tonbindung und damit einen anderen Schnittweg; der
  Lauf probiert beide und nimmt die besser passende.
- **Nach jedem Liefern wiederholen:** `ausbessern.py`, `nachbessern.py` und `naehte.py` setzen auf alten Revisionen auf und bringen die
  Sprünge zurück. Danach `--schnitte` für diese Bilder laufen lassen, für unveränderte nicht (jeder Lauf komprimiert neu).
- **`eingang-3`, `waechtertuer-3`:** `ausbessern.py` geht hier vom Stand mit geschlossenen Nähten aus. Nach `naehte.py`: committen,
  Revision in `NEU_GEMALT` eintragen, `ausbessern.py liefern <bild>`, zuletzt `--schnitte` (nur, wenn die Vorlage sie noch nicht hatte).
- Stellen, deren Linien seit dem Hochrechnen geändert wurden, bleiben unberührt.
- Bilder aus `EINFACH_AUS_DOPPELT` (`ausbessern.py`) tragen die Sprünge auch in 1×.

### Ausbessern: Schadstellen in fertigen Raumbildern (2026-12-27, `ausbessern.py`)

Je Eintrag in `STELLEN` ein Ausschnitt der 2×-Fassung, eine Vorarbeit und ein Umriss mit weichem Rand; Ausgang ist die Git-Revision
`VORHER`. `erzeugen <stelle>`, `bogen <stelle>` (Vergleichsblatt), Seed eintragen, `liefern <schlüssel>`.

- **Auch die 1×-Fassung ansehen.** Der Bogen zeigt nur 2×. Die geänderte Stelle wird verkleinert ins 1×-Bild gesetzt; hängt dort etwas
  anders (Leuchter, die `nachbessern.py` je Auflösung eigens ausgerichtet hat), passt sie nicht. Dann den Schlüssel in
  `EINFACH_AUS_DOPPELT` eintragen: 1× entsteht ganz aus 2×.
- **Verbogene oder versetzte Leisten neben Möbeln:** `_leisten` spiegelt sie aus der heilen Täfelung herüber. 1× und 2× weichen in Lage und
  Ton voneinander ab, deshalb `je_groesse=True`; sonst entsteht in 1× am Rand ein Absatz.
- **1× und 2× haben nicht denselben Ton:** Ein 2×-Stück, hart nach 1× übernommen, zeichnet sich dort als Rechteck ab (Gesims über den
  Türen). `einfach_binden` misst den Unterschied außen, trägt ihn nach innen und blendet am Rand ein.
- **Stelle steckt schon in der Vorlage aus `NEU_GEMALT`:** `enthalten=True` setzen, sonst wird sie doppelt eingesetzt.
- **Großflächig vor Himmel ausgebessert:** Der gemalte Himmel weicht im Ton ab, am Umriss bleiben Kanten, die erst mit erhöhtem
  Kontrast auffallen. Schlüssel in `HIMMEL_BEHALTEN` eintragen: Freier Himmel bleibt der alte.
- **Zuerst rechnen, dann malen.** Meist gibt es denselben Gegenstand im Raum schon unbeschädigt (Wand im Nachbarabschnitt, Diele neben
  der Naht, Wegrand weiter oben). Ein solches Stück, auf den Verlauf geschoben und im Ton angeglichen, trifft den Strich genau
  (`prompt=None`). Qwen verzieht Gesimse, glättet Dielen und malte am Weg statt kurzer Tuschestriche einen dunklen Grasstreifen.
- **Ton nur an Gleichem messen:** Möbel, Leuchter oder Schatten im Messbereich geben Flecken und Helligkeitsrampen.
  Bilder mit einer kräftig farbigen Fläche daneben: `ton_ohne` nimmt sie aus der Messung (die rote Scheune färbte den Schnee rosa).
- **Kahle Bäume** (`kahl-*`, Prompt `_KAHL`): Qwen malt belaubte Winterkronen in einem Durchgang kahl, Stamm und Gebautes bleiben
  (alle Läufe brauchbar). Den Umriss ein paar Pixel **in** Pfosten, Mauern und Dächer hineinlegen: Knapp daneben bleibt vom alten Laub
  ein dunkler Hof stehen. Was der Prompt nicht nennt (Büschel im Schnee, Büsche am Haus), bleibt belaubt und braucht eine eigene Stelle;
  mit `nach` setzt sie auf den schon ausgebesserten Bäumen auf.
- **Der Rand des Ausschnitts ist nicht der Bildrand:** Nur am echten Bildrand geht die Maske ohne Auslauf hinaus.
- **Im Spiel ansehen**, nicht nur den Ausschnitt: Eine Kante quer durch die Tapete fiel erst dort auf.
- **Spätere Läufe anderer Werkzeuge** (`umzeichnen.py`, `abschnitte.py`, `einmalen.py`, `wandkarte_kontor.py`, `upscale_2x.py`) gehen von
  ihren eigenen Vorlagen aus und bringen die alten Fehler zurück; danach committen, die Revision in `NEU_GEMALT` eintragen und
  `ausbessern.py erzeugen` und `liefern` wiederholen. `nachbessern.py --liefern` bricht bei ausgebesserten Bildern ab, außer mit
  `--ausgebesserte-neu`.
- **Gespiegelte Ränder:** Fehlende Randpixel wurden früher gespiegelt ergänzt; schräge Fugen, Leisten und Dielen knicken dort. Solche
  Streifen stehen in `RAENDER` (Breite in 1×): Sie fallen weg, das Bild daneben wird sanft bis an den Rand gedehnt. Eine Messung allein
  findet sie nicht (waagerechte Maserung sieht auch gespiegelt aus), also den Randstreifen vergrößert ansehen. Die Breite ist die
  Entfernung der Knickachse vom Rand; zu klein gewählt bleibt der Knick stehen.
- **Leisten und Dielen lieber rechnen als malen:** Neben Podesten, Tisch- und Türbeinen verschiebt das Modell die Täfelung um einige Pixel.
  `_gespiegelt` holt die Stücke (`Stueck`) spiegelbildlich aus der heilen Nachbarschaft und legt einen Bodenschatten (`Schatten`) darauf.
- **Zweiter Durchgang:** Bilder in `ZWEITER_DURCHGANG` gehen vom Stand `a2d246a2` aus; ihre älteren Stellen sind dort `enthalten`.
- **Freistellen vor weißem Himmel:** Schnee und Eis laufen beim Füllen nach Helligkeit aus (Löcher im Hang). In `boden_parallax.py` dafür
  `was_freistellen` setzen (Schlüsselbild) und die gelieferte Höhe mit `zeilen` festhalten; blasse Geisterfelsen nimmt `Papier.weg` heraus.

### Neu aufbauen (Räume mit Maßstabsfehlern) und neue Bilder

1. Skizze im richtigen Maßstab: `layout.py` und `skizzen.py` ergänzen, `python3 -I werkzeuge/raeume/skizzen.py --nur=<name>` → `roh/papier/skizze-<name>.png`.
2. Eintrag in `katalog.py`, z. B. `Bild(<ziel>, _SKIZZE + <inhalt> + " " + _STIL_INNEN, breite=…, hoehe=928, referenzen=["skizze-<name>"], seeds=[1, 2, 3], diff_max=999)`; Außenräume mit `_STIL_AUSSEN`. Neu-Prompts (ohne Referenz) bekommen den Stil-Satz automatisch nach der Kamera (`innen` → `szene`, `hof`/`strasse` → `aussen`, freigestellt → `objekt`), Bearbeitungen enden mit `VERWEIS`.
3. `python3 -I werkzeuge/raeume/erzeugen.py <name> [--seeds=…]` → `roh/papier/<name>-s<seed>.png` + JSON; `--prompts` zeigt den vollständigen Prompt vorher.
4. Sichten (`kontaktbogen.py --nur=<name>`), wählen (`waehlen.py <ziel>=papier/<name>-s<seed>`), `aufbereiten.py --nur=<ziel>`, Anker/Flächen/Türmessung neu (`anker.py`, `raeume.py`, App-Daten), `pruefen.py`, `app_liefern.py --nur=<schlüssel>` (schreibt die Herkunft mit).
5. Varianten eines neuen oder umgezeichneten Bilds als Bearbeitung mit Referenz im Stil: `"umzeichnen:<schlüssel>:<stem>"` (Ergebnis von `umzeichnen.py`), `"app:<schlüssel>"` (gelieferte Fassung) oder `"papier/<stem>"`. Referenzen auf alte Rohbilder (`@ziel` der alten Auswahl) ziehen den alten Malstil zurück.

### Neue Figuren und Porträts ohne Vorlage (2026-11-16)

Figuren, für die es kein Bild im alten Stil zum Umzeichnen gibt (Richter und Richterin der Ringvorführung, Schießmeister Konrad, Schreiberin des Verbands):

```bash
python3 -I werkzeuge/raeume/erzeugen.py neu-richter neu-schiessmeister-konrad        # katalog.py: neu-<id>, Seeds 3–6
python3 -I werkzeuge/raeume/figuren_freistellen.py freistellen figuren/richter=papier/neu-richter-s4 --bogen=/tmp/b.jpg
python3 -I werkzeuge/raeume/figuren_freistellen.py liefern figuren/richter=neu-richter-s4
# Porträt ohne Figur im Spiel: Figur wählen, Porträt als Bearbeitung (PORTRAET), dann freistellen und liefern
python3 -I werkzeuge/raeume/waehlen.py figuren/schreiberin=papier/neu-schreiberin-s4
python3 -I werkzeuge/raeume/erzeugen.py neu-schreiberin-portraet
python3 -I werkzeuge/raeume/figuren_freistellen.py freistellen portraets/verband=papier/neu-schreiberin-portraet-s3
```

- Die Einträge `neu-<id>` sind Neu-Prompts mit Kamera `figur` (Stil-Satz `objekt`) auf Papiergrund, nicht RGBA: Freigestellt wird wie bei den umgezeichneten Figuren mit Grün.
- **Falle (behoben):** Das Grün-Bild entstand quadratisch (1024 × 1024); zu einem hohen Rohbild (768 × 1152) gestreckt schnitt das Alpha die Arme ab. Es entsteht jetzt in der Größe des Rohbilds.
- Ausbeute: Richter 4 von 4, Richterin 3 von 4 (eine mit unförmigen Kniehosen), Konrad 4 von 4, Schreiberin 4 von 4, Porträt 3 von 3. Die neuen Figuren sind etwas naturalistischer und kühler als die umgezeichneten (die tragen noch die runden Gesichter der alten Vorlagen).
- Porträts als Bearbeitung laufen unten in Papier aus; im Porträtrahmen (`object-fit: cover`) sieht man davon nur einen weichen Rand.
- Figuren, die nicht auf einer Bühne stehen (Richter in der Ringvorführung), brauchen keine Schatten-Ebene: `liefern … --ohne-schatten`.
- **Porträt ohne Figur nach einem älteren Porträt (Züchter der Rivalen, 2026-11-16):** Einträge `zuechter-<rivale>` sind eine Bearbeitung eines älteren, umgezeichneten Porträts der App (`app:portraets/haendlerin`, `…/feinmechaniker`, `…/stallbursche`) mit der Vorlage `_ZUECHTER_PORTRAET` („ein ganz anderer Mensch in derselben Technik, demselben Ausschnitt, derselben Kopfgröße“). So treffen sie Wärme, runde Gesichter und Ausschnitt der älteren Porträts besser als der Weg über eine neue Ganzfigur; Gesicht und Kleidung des Vorbilds übernahm das Modell in keinem Seed. Dann wie oben `figuren_freistellen.py freistellen portraets/zuechter-<rivale>=papier/zuechter-<rivale>-s<seed>` und `liefern`. Fallen: Brandnarben im Gesicht malt es als frische Wunde (deshalb „clean, unmarked skin“); „steel-blue leather flying jacket“ wurde ein glänzender, moderner Anzug, eine Fliegerjacke aus braunem Leder der Mantel von Rieke – geliefert ist ein Reitmantel aus Wolle mit Lederkragen. Ausbeute: Ammerland 4 von 6 (die ersten zwei zu freundlich, nicht stolz), Glutgrund 2 von 8 (Narbe), Kaltfurt 4 von 10 (Jacke), Silberquell 3 von 4 (einmal schwebt der Bleistift neben dem Haarknoten), Wolkenweid 4 von 4.

### Trainingsplatz: Panorama und Anlagen in situ (2026-11-16)

```bash
python3 -I werkzeuge/raeume/skizzen.py --nur=trainingsplatz                 # layout.TRAININGSPLATZ
python3 -I werkzeuge/raeume/erzeugen.py trainingsplatz-v2                     # leere Wiese, Seeds 3–8
python3 -I werkzeuge/raeume/waehlen.py trainingsplatz/trainingsplatz=papier/trainingsplatz-v2-s7
python3 -I werkzeuge/raeume/aufbereiten.py --nur=trainingsplatz/trainingsplatz # Zielbreite 2800 (ZIELE: kante)
python3 -I werkzeuge/raeume/app_liefern.py --nur=trainingsplatz/trainingsplatz
python3 -I werkzeuge/raeume/insitu.py app-erzeugen 'tp-*-1' hof-trainingsplatz --seeds=3,4,5,6
echo s4 > roh/papier/insitu/tp-praesentationsring-1/auswahl.txt              # Basis der Stufe 2 (je Anlage)
python3 -I werkzeuge/raeume/insitu.py app-erzeugen 'tp-*-2' hof-trainingsplatz-winter
python3 -I werkzeuge/raeume/insitu.py app-ausschneiden 'tp-*' 'hof-trainingsplatz*'
python3 -I werkzeuge/raeume/insitu.py app-liefern trainingsplatz/praesentationsring-1=tp-praesentationsring-1:s4 … --licht=papier
```

- **Panorama mit Zielbreite:** Die Erzeugungsgröße ist ein Vielfaches von 16 (2896 × 928 → 2809 × 900); `ZIELE[…] = ("panorama", 2800)` schneidet auf die Breite der App. Die Skizze zeichnet in 2809 px, die Stellplätze liegen wie in der App.
- **Leere Wiese:** Mit gleichmäßiger Baumreihe in der Skizze (v1) malte das Modell eine eintönige Allee; v2 mit unregelmäßigen Baumgruppen, Schuppen und Linde links außerhalb der Stellplätze. Ein Bild für alle Jahreszeiten wie Stadt und Händlerhof.
- **Stufe 2 als Ausbau** (`ausbau: True`, Vorlage `AUSBAU_APP`): Bearbeitung des gerichteten Fensters der Stufe 1, darf über deren Umriss hinaus wachsen (`hoeher`). Stufe 1 bekommt deshalb einen niedrigeren Rahmen als den Stellplatz. Falle: Verschiebt das Modell die vorhandenen Teile, entstehen beim Vereinen Doppelungen – am Bogen prüfen. Breiten im Text begrenzen („no wider than …“), sonst malt es über das ganze Fenster.
- **Anker je Bild:** Die App setzt jeden Bildteil an `anlage-<anlage>-<stufe>` (`daten/trainingsplatz.ts`, `ANLAGEN_LAGE`) bzw. `trainingsplatz`, `trainingsplatz-winter` (`daten/hof.ts`): x, y = Ecke aus `bbox_buehne` der Herkunft + Fußpunkt des Manifests × Größe, b = Breite in Bühnenpixeln (Übersicht: minus 344 Seitenreserve). `test/trainingsplatz.test.ts` gleicht das ab.
- **Übersicht:** nur Sommer und Winter; Herbst und Frühling als Bearbeitung unterschieden sich kaum (freigestellt sind Zaun, Ring, Masten, Scheibe, kein Gras).
- **Trainingstafel (2026-12-04, Spieltest 10, B2):** `insitu.py app-erzeugen tp-trainingstafel --seeds=3,4,5,6`, `app-ausschneiden`, `app-liefern trainingsplatz/trainingstafel=tp-trainingstafel:s6 --licht=papier`. Leer gemalt, die Kreideschrift setzt die App (`TRAININGSTAFEL_FLAECHE`). Falle: Seed 4 malte die Tafel höher als den Zielrahmen; der Freistell-Ausschnitt schnitt dann den oberen Rahmen ab und ließ ein Loch im Schiefer. Am Ausschnitt prüfen, ob die Bühnen-Box im Rahmen bleibt. Ausbeute 3 von 4.
- **Falle (2026-11-17):** In situ gemalt lag der Platz (294, 561) so nah am Kontor, dass dessen gemalter Grasfleck (Bodenkontakt, vorn gezeichnet) den Zaun mit harter Kante abschnitt. Der Anker ist deshalb vom Malort abgerückt (Sommer und Winter um denselben Versatz und Maßstab, `test/trainingsplatz.test.ts`); Abstand zu allen Gebäuden prüft `test/hof-ueberdeckung.test.ts`. Ein Bildteil ohne Gras darf man so verschieben, eines mit Wiese nicht.

### Kampf: Kampfring, Pokal, Aushang, Arenameister, Verband (2026-11-16)

```bash
python3 -I werkzeuge/raeume/insitu.py app-erzeugen tp-kampfring-1 --seeds=3,4,5,6       # wie die übrigen Anlagen
python3 -I werkzeuge/raeume/schaustuecke.py erzeugen kampf-gold verband                 # Pokal im Zimmer, Verband
python3 -I werkzeuge/raeume/insitu_bruthaus.py app-erzeugen stadt-aushang-kampf
python3 -I werkzeuge/raeume/erzeugen.py neu-arenameister-bruno arenameister-bruno-portraet
```

- **Arena (Stufe 2):** Mit `hoeher` 1,8 reichte das Ausschneide-Rechteck über den oberen Rand des Fensters, und `app-ausschneiden` brach ab (leerer Ring um das Rechteck, `polyfit`); 1,65 geht. Ein Seed, der das ganze Fenster neu malt (Boxring statt Sandring), bricht ebenso ab – nach `roh/verworfen/` legen. Das dunkelgrüne Zeltdach wurde mit dem grünen Schlüssel halb durchsichtig: `schluessel: magenta`. Ausbeute Stufe 1 4 von 4, Stufe 2 2 von 8 (Ring verdoppelt, Pfosten doppelt, Boxring, zu breit).
- **Pokal:** Die Krone braucht einen Ort („on the plinth between their feet“), schwebend über den Köpfen malte das Modell sie in keinem von vier Seeds. (Die schmalen In-situ-Fassungen fürs Kontor-Regal entfielen mit ADR 0030: Zwei Drachen mit ausgebreiteten Flügeln wurden dort fast 100 px breit bei 55 px Platz; „narrow, twice as tall as wide … wings folded“ half, Gold ging nur als Bearbeitung von Messing.)
- **Aushang:** Ein Bild „in a round ring“ füllte das halbe Blatt; „wide and low, fills only the upper third“ lässt Platz für die Schrift. Drei von vier Seeds malten das Brett zu einem Schrank um (Niete).
- **Arenameister:** Porträt als Bearbeitung des Stallburschen (`_ZUECHTER_PORTRAET`); mit Gürtel, Hose und Stiefeln im Text malte es ein Halbbild mit kleinem Kopf, nur mit Kopf und Weste das Brustbild.
- **Verband:** In situ auf der Halbtür (Zoom 3) malte das Modell den Stall in allen Seeds zu einem Schrank um, das Freistellen nahm dunkle Flecken mit. Als Einzelbild (`schaustuecke.py`, Kamera `wandstueck`, Licht `papier`) sauber; quer, damit „geschont“ darauf passt.

### Trophäenzimmer, Wandkarte und Abenteuer-Dinge (2026-11-16, Trophäenzimmer neu nach ADR 0026)

```bash
python3 -I werkzeuge/raeume/skizzen.py --nur=trophaeenzimmer-eingang-1,karte     # layout.TROPHAEENZIMMER (Abschnitte), layout.KARTE
python3 -I werkzeuge/raeume/insitu.py app-erzeugen kontor-tuer-trophaeenzimmer …   # Tür in situ, seit 2026-12-11 eingemalt (einmalen.py)
python3 -I werkzeuge/raeume/aufbereiten.py --nur=kontor/karte,trophaeenzimmer/erinnerung          # Art „deckend“
python3 -I werkzeuge/raeume/app_liefern.py --nur=kontor/karte
```

- **Trophäenzimmer aus Abschnitten (ADR 0026):** Je Abschnitt und Kontor-Stufe ein eigenes Bild `trophaeenzimmer/<abschnitt>-<stufe>` in der Breite des Abschnitts × 900, gemalt mit `abschnitte.py` (Abschnitt „Räume aus Abschnitten“ unten). Was jedes Bild zeigt und was nicht, steht in der Bildliste in `design/beobachtungen/raeume-und-bilder.md`.
- **Warum nicht mehr „derselbe Raum, der wächst“:** Bis 2026-11-17 waren Stufe 2 und 3 das Bild der Stufe 1 mit neu gemaltem Pokalschrank und neuer Vitrine (weiche Naht, Farbversatz), die hellen Stellen der Erinnerungswand versetzte Abzüge (`trophaeenzimmer.py`, entfernt). Neu gemalte Tapete wich im Ton sichtbar ab (acht von acht Seeds), und am Regal blieb eine Kante – der Auftraggeber sah sie.
- **Anker gegen Herkunft:** Tür im Kontor und Abenteuerbuch haben Fuß und Höhe aus `bbox_buehne` + Fußpunkt (`test/trophaeenzimmer.test.ts`); Abschnitte, Anschluss, Raster, Rahmen, Podeste und Möbel des Trophäenzimmers gleicht derselbe Test mit `layout.TROPHAEENZIMMER` ab, die Lagen der Karte `test/abenteuer.test.ts` mit `layout.KARTE`.
- **Wandkarte:** In v1 malte das Modell Ruinen und Höfe doppelt (zwei von vier mit der Ruine am falschen Hügel); v2 nennt jedes Ziel „genau einmal“, 4 von 4 an der richtigen Stelle. Die Skizze trägt keine Schrift; die Windrose hat keine Buchstaben.
- **Erinnerungen (deckende Bildchen):** Der Außen-Satz zieht mit seinen Landschaftsfarben Wiesen und Häuser hinter jeden Gegenstand; `_STIL_BILDCHEN` ersetzt sie durch „each thing in its own natural colours“. „Like a naturalist's study“ malte Tiere und Menschen auf Urkunde und Brief, eine Verbotsliste („no animals …“) erst recht – ohne beides ging es.

### Räume aus Abschnitten: Trophäenzimmer (2026-11-17, `abschnitte.py`)

```bash
python3 -I werkzeuge/raeume/skizzen.py --nur=trophaeenzimmer-                          # Wand- und Abschnittsskizzen
python3 -I werkzeuge/raeume/abschnitte.py wand trophaeenzimmer 1 --seeds=3,4,5,6       # leere Wand, gerichtet, Licht geebnet
python3 -I werkzeuge/raeume/abschnitte.py wand-waehlen trophaeenzimmer 1 s3            # Kachel → vorlagen/ (+ Stoßprobe)
python3 -I werkzeuge/raeume/abschnitte.py erzeugen trophaeenzimmer 1 eingang           # Möbel auf die Wand, Seeds 3–6
python3 -I werkzeuge/raeume/abschnitte.py bogen trophaeenzimmer 1 eingang              # Kandidaten mit Sollkanten
python3 -I werkzeuge/raeume/abschnitte.py waehlen trophaeenzimmer 1 eingang=s5 …
python3 -I werkzeuge/raeume/abschnitte.py naehte trophaeenzimmer 1                     # Panorama, Nahtbogen, Messwerte
python3 -I werkzeuge/raeume/abschnitte.py liefern trophaeenzimmer 1
python3 -I werkzeuge/raeume/pruefen.py --naehte                                        # Nähte der gelieferten Bilder
python3 -I werkzeuge/raeume/pruefen.py --farbigkeit                                    # Ausnahme mit eigener Spanne 0,55–0,75
```

**Verfahren (Wandvorlage).** Je Stufe wird zuerst nur die leere Wand gemalt (Skizze `trophaeenzimmer-wand-<stufe>`: Tapete, Täfelung mit Feldern im Raster `skizzen.TZ_FELD` = 200 px, Gesims, Fußleiste, Dielen; 1800 × 900). `linien_richten` legt Goldkranz, Leiste und Dielenkante waagrecht auf ihre Sollhöhen, `licht_ebnen` nimmt den waagrechten Helligkeitsverlauf heraus, `kachel_aus` macht daraus eine Kachel mit der Periode 1600 (Feldraster des Gemalten gemessen und auf genau 1600 gestreckt, dann ein Schnitt minimaler Abweichung zwischen Anfang und Fortsetzung). Diese Kachel ist **die eine Wand** der Stufe in globalem x; sie liegt versioniert in `vorlagen/` (≈ 320 KB, WebP 85), weil ein Anbau genau sie braucht. Jeder Abschnitt entsteht dann für sich: Leinwand = Wand an seiner Stelle, darauf flache Farbblöcke der Möbel und Leuchter (`skizzen._trophaeenzimmer(…, nur_moebel=True)`); Bearbeitung mit dem Verweis des Stils („Keep the wall exactly as it is“). Danach `richten` (affin gegen die Leinwand; das Modell staucht 1000-px-Abschnitte senkrecht um ≈ 2,5 %), Ton je Zeile aus den Randzonen (`farbe_uebertragen`, auf Möbeln ein mittlerer Faktor), und in den Randzonen (60 px) exakt die Wand der Vorlage, nach innen über 40 px mit einem Schnitt minimaler Abweichung ins Gemalte (Möbel sperren den Schnitt). So zeigen beide Seiten jeder Grenze dieselbe Wand.

**Anbau.** Ein neuer Abschnitt rechts (oder irgendwo) ist ein Eintrag mehr: Skizze der Möbel, Eintrag in `RAEUME` mit seinem globalen x, `erzeugen` – die Wand an seiner Stelle kommt aus derselben Kachel, kein geliefertes Bild ändert sich. Probe: `anbau-probe` (600 px leere Wand rechts von den Erinnerungen) wird mit erzeugt und in `naehte` mitgemessen, aber nie geliefert.

**Prüfen.** `messen`: Möbelkanten (Fachböden, Podest, Schubladenschrank) gegen `layout.py` (± `TOLERANZ` 6 px; die Kante „dunkel oben, hell unten“ trifft bei Fachböden manchmal die Vorderkante – am Bogen nachsehen), Papierrand an den Bildkanten. `wand_messen`: Höhen der Wandlinien und Gleichmaß. `naht_sprung` (auch `pruefen.py --naehte`): harte Kante über die Naht im Verhältnis zur Körnung daneben (`NAHT_KANTE_FAKTOR` 1,5) und Helligkeit der beiden Randzonen (`NAHT_HELL_MAX` 4 Grauwerte).

**Was nicht ging (Versuche 2026-11-17).**
- Ein durchgehendes Panorama je Stufe (3920 × 928, `katalog.py` `tz-panorama-*`): Nähte von selbst gut, aber in dieser Größe hält das Modell die Skizze nicht (Schrank mit vier gleichen Fächern statt zwei) und malt glatt und digital (Sättigung 0,72–0,77). Eine halb aufgehellte Skizze (`-licht`) änderte daran nichts.
- Eine Kette mit dem Nachbarrand als Vorgabe (links 240 px des gewählten Nachbarn, rechts die Skizze): Tapetenmuster, Gesimsfarbe und Täfelungsfelder sprangen an jeder Naht; ein Nachmalen des Nahtfensters („make it seamless“) ließ die Naht stehen.
- Biegen der Linien an den Rändern auf die Vorlage (je Zeilenfenster ein senkrechter Versatz): Gesims und Dielen wurden wellig. Ursache war eine gleichmäßige senkrechte Stauchung, die der affine Ausgleich sauber nimmt.
- Ein allgemeiner affiner Ausgleich der Wand gegen ihre Skizze kippte die Linien um 4 px auf 1600 px; am Stoß der Kachel sprangen sie. Deshalb `linien_richten` (nur senkrechter Maßstab, Neigung, Versatz aus den Linien).

**Labor-Werkecke (Nachbarrand).** `abschnitte.py erzeugen labor-werkecke <stufe> werkecke`: Leinwand links die rechten 240 px des gelieferten Laborbilds (bis Bild-x 1944), rechts die Skizze `labor-werkecke-<stufe>` (`layout.LABOR_WERKECKE`); gerichtet über den Nachbarrand, Ton je Zeile stark geglättet (Möbel im Nachbarrand), linker Rand an den Nachbarn angeschlossen. Schrank und Bild, die das Laborbild an der Kante anschneidet, malt das Modell weiter – am Nahtausschnitt den Seed mit sauberem Anschluss wählen. Die Werkbank mit Esse ist ein Sprite aus `schaustuecke.py` (Eintrag `werkbank`, Kamera `objekt`, ohne Rauchfang: der hängt gemalt in der Werkecke).

**Fallen.**
- Gemalte und vorgegebene Wand nie weich übereinanderlegen: Ihre Linien liegen einige Pixel verschieden, das gibt doppelte, verschmierte Leisten. Das Gemalte bleibt nur hart am Umriss der Möbel (`moebel_saum`), an Aufsätzen und Leuchtern, die sich deutlich abheben; alles andere ist die Vorlage.
- In der App überlappen die Kacheln des Hintergrunds um 2 px (`buehne/Hintergrund.svelte`); sonst schien bei skalierter Bühne an den Grenzen der dunkle Grund als Linie durch (Prüfung `pruefung/grafik.pw.ts`).
- Leuchter: nicht dort, wo die App etwas an die Wand hängt (Wandstück der Ehrenhalle x 500, Rahmen der Erinnerungswand) und nicht über dem bis zur Decke reichenden Pokalschrank der Stufe 3 – Lage je Abschnitt und Stufe in `skizzen.TZ_LEUCHTER`.
- Truhe: Ein Deckel als reiner Sinusbogen auf dem Kasten (an den Enden Höhe 0) malte das Modell als Beule auf einem flachen Deckel; die Skizze hat jetzt senkrechte Deckelenden und einen flachen Bogen, der Text sagt „rounded barrel lid spanning its whole width“ (Spieltest 2, Nr. 10; neu gemalt Erinnerungen s5 in allen Stufen, Vitrine 1 s10, 2 s10, 3 s9 – die alte rechte Glaswand war verzeichnet). Einzelne Abschnitte liefert `liefern … --nur=vitrine,erinnerungen`; die Nähte danach mit `pruefen.py --naehte`.
- Werte über 255 nach `licht_ebnen` erst begrenzen, dann in Bytes wandeln (sonst grüne Striche an dunklen Linien).
- Das gezeichnete Damastmuster hat eine Körnung von 6–8 (RGB-Abstand benachbarter 4er-Spaltengruppen) – ein absoluter Grenzwert für Nähte schlägt dort an; deshalb das Verhältnis zur Körnung.

### Schaustücke in hoher Auflösung (2026-11-17, `schaustuecke.py`)

```bash
python3 -I werkzeuge/raeume/schaustuecke.py erzeugen 'schau-gold' championpokal kompass --seeds=3,4,5,6   # Einzelbild + Grün
python3 -I werkzeuge/raeume/schaustuecke.py bogen championpokal          # probebilder/schaustueck-<id>.jpg
python3 -I werkzeuge/raeume/schaustuecke.py waehlen championpokal=s6 …
python3 -I werkzeuge/raeume/schaustuecke.py erzeugen '*-messing' '*-zinn' rosette-bronze --seeds=3,4   # Varianten
python3 -I werkzeuge/raeume/schaustuecke.py reihe schau-gold            # Gold, Messing, Zinn nebeneinander
python3 -I werkzeuge/raeume/schaustuecke.py liefern                     # alle gewählten, 600 px, mit Schatten-Ebene
```

**Verfahren B** (Versuch in `design/beobachtungen/bild-pipeline.md`): Einzelbild auf Papiergrund mit dem Stil-Satz `schaustueck` (`stile.py`; wie `objekt`, aber ohne Papierbühne – `objekt` malte in einen Pokal ein Zimmer) und einer Kamera nach Art (`bausteine.KAMERA`: `schaustueck` wie auf einem Regalbrett knapp unter Augenhöhe, `fundstueck` auf der geneigten Samtablage ohne Sockel, `wandstueck` flach). Die Arbeitsgröße folgt dem Kasten, in den die App das Stück einpasst (`stueckMass`: Pokal 84 × 114, großer Pokal 184 × 244, Fundstück seine Felder der Vitrine – Kompass und Eisblume liegen deshalb quer). Varianten sind Bearbeitungen des gewählten Bilds mit ausdrücklich benannter Farbe (Messing „clearly darker, duller and less golden than gold, with olive-brown shadows“, Zinn „dull, matt grey pewter … not shiny like chrome or silver“; die Krone der Königlichen Liga fällt dabei weg). Freistellen mit `freistellen.py` (Pokale: nur kleine Löcher füllen; der Kompass mit Magenta wegen der grünen Patina). Liefern: lange Kante `LIEFER_KANTE` 600 px, WebP `LIEFER_GUETE` 82 / Alpha 90, Schatten-Ebene `papier-boden` für die Anzeigegröße, Herkunft daneben; Schlüssel `trophaeenzimmer/trophaee-<id>` und `trophaeenzimmer/fundstueck-<id>`.

**Plakette und Zettel.** Die Plakette der Stapel (`trophaeenzimmer/plakette`, 27 px hoch, 160 px geliefert, ohne Schatten-Ebene) und die Zettel der Pinnwand im Kontor (`kontor/zettel-<form>`, `kontor/nadel-neu`) sind Einträge in `STUECKE`. Zettel haben eine feste Ausgabe (doppelte Darstellungsgröße aus `ZETTEL` der App) mit eingerechnetem leichtem Schatten gerade nach unten (die App spiegelt jeden zweiten Zettel und zeichnet keinen Schatten); die gemalte Messing-Reißzwecke wird gesucht und waagrecht in die Mitte gesetzt, ihre Höhe steht in der Herkunft (`lieferung.zettel.nadel`) und muss `ZETTEL.<form>.nadel` sein (Test). Falle: Das Format im Text („wider than tall“) hielt das Modell beim Zeitungsausschnitt und der Plakette nicht; „landscape format, half again as wide as it is tall“ bzw. „lying oval“.

**Eine Fassung der Trophäen** (ADR 0030). Die kleinen In-situ-Bilder des Kontor-Schranks (`kontor/trophaee-<id>`) sind entfallen: Die Trophäen stehen nur im Trophäenzimmer; Truhe und Fenster zeigen das Einzelbild verkleinert (`trophaeenBild(t)` in `packages/app/src/raeume/trophaeen.ts`, Test: jede Trophäe außer der flachen Urkunde hat ihr Bild).

### Bodenkontakt der Gebäude (Übersicht, 2026-11-14)

**Abgelöst:** Seit die Gebäude mit Nano Banana freigestellt sind, liefert `gebaeudeschatten.py` ihren Schatten als eigene Ebene (2026-12-26). Das Folgende beschreibt das frühere Verfahren.

Freigestellte Gebäude lagen „oben auf der Wiese drauf“: harte Unterkante, mitgebrachter Bodenfleck. `bodenkontakt.py` zeichnet den Übergang je Gebäude, Ausbaustufe und Jahreszeit neu (48 Bilder, Schlüssel `hof/<gebäude>-<stufe>` für den Sommer, `-fruehling`, `-herbst`, `-winter`):

1. **Fenster:** Hintergrund der Jahreszeit (`hof/hof-<zeit>`, mit Seitenreserve) um das Gebäude, darauf das gelieferte Sprite (im Winter die Winterfassung) an seinem Anker (`LAGE`), vergrößert auf die Arbeitsgröße 1664 × 928.
2. **Bearbeitung** (Qwen, Seeds ab 3, `PROMPT` mit Gras bzw. Schnee je Jahreszeit aus `BODEN`): Gras oder Schnee wächst an den Sockel, leichter Kontaktschatten in Federschraffur, getretene Erde vor der Tür; ein mitgebrachter Bodenfleck geht in der Wiese auf. Gebäude und Umgebung bleiben.
3. **Richten** auf das Fenster (`richten.py`), Farbdrift nur als Versatz je Kanal aus der weiteren Umgebung (höchstens ±15).
4. **Differenzmatte** gegen den leeren Hintergrund: Alpha aus dem Farbabstand (weich, nur nahe am Gebäude); der obere Teil des Gebäudes bleibt immer deckend (verschneite Dächer heben sich vom Schnee nicht ab), unten entscheidet die Matte. Nur der mit dem Gebäude zusammenhängende Teil zählt; Gras, Schatten und Erde kommen als halbdurchsichtiger Saum mit.
5. **Liefern:** auf den Umriss zuschneiden, WebP mit Herkunft; die Schatten-Ebene entfällt (der Kontaktschatten ist gezeichnet). `liefern` gibt die Anker je Jahreszeit für `packages/app/src/raeume/daten/hof.ts` aus (`<gebäude>-<stufe>[-<zeit>]`, Fußpunkt laut Manifest, Breite des Bilds).

Befehle: `vorlagen` (gelieferte Sprites einmal sichern), `erzeugen [<gebäude-stufe> …|alle] [--zeit=…] [--seeds=3,4]`, `bogen` (Vergleich vorher und je Seed in `probebilder/boden-<gebäude-stufe>.jpg`), `liefern <gebäude-stufe>=<seed>[,<zeit>:<seed>…]`. Alles Erzeugte liegt in `roh/papier/boden/` (nicht versioniert).

**Prüfregel:**
- Je Seed schreibt `erzeugen` zwei Messwerte ins JSON: `deckung_gebaeude` ist der Anteil des alten Gebäudeumrisses, der deckend bleibt (nahe 1, sonst hat die Matte Teile des Gebäudes verloren). `ausserhalb_gebaeude` ist der Saum außerhalb des Umrisses im Verhältnis zur Gebäudefläche (klein; viel heißt, das Modell hat Umgebung verändert).
- Ausgewählt wird am Bogen nach dem Abnahmekriterium „Gegenstände“ 3: Gras oder Schnee am Sockel, leichter Kontaktschatten, Erde vor der Tür; keine harte Unterkante, kein Bodenfleck.
- Kriterium „Gegenstände“ 4 prüft `packages/app/test/raeume.test.ts` in jeder Stufe und Jahreszeit: Kein Gebäude ragt über den Bühnenrand (24 px Abstand) oder unter den Raumtitel. Dazu bleibt der Streifen des Titels (`titelBreite`, `titelMitte` in `daten/hof.ts`) bis vier Zeilen frei; ein langer Gestütsname bricht dort um.

### Neu aufgebaut (Arbeitspaket 4, 2026-11-13)

| Raum | Skizze, Katalog | Befund |
|---|---|---|
| Händlerhof | `skizze-haendlerhof-koppel-innen`, `haendlerhof-koppel-innen` (Außen-Satz), gewählt s9 | 6 von 8; Nieten mit Papierrand unten (s5, s8). Die erste Runde mit schwarzer Toröffnung war zu dunkel (Helligkeit 160 statt ≈ 183). |
| Bruthaus 1–3 | `skizze-bruthaus-panorama-<stufe>`, `bruthaus-druck-1`, `bruthaus-ton-2/-3`, gewählt s3, s3, s4 | Mit dem Bühnen-Satz (`szene`) malte das Modell den Neuaufbau als Papiermodell mit weißem Rand und fast weißen Wänden. Das Druckbild ohne Bühne mit Innenraumfarben (`_STIL_INNEN_DRUCK`) trifft den Stil; „warm red brick“ wurde zu satt, heller Stein blieb papierweiß – nachgestimmt in `bruthaus-ton-*`. Je Stufe 2–3 von 6 ohne Rand. |

Prüfen je Seed (Zahlen, dann ansehen): Helligkeit 175–195 wie Box und umgezeichnete Außenbilder, Anteil weißer Pixel in den unteren 6 % der Zeilen, in den Ecken und in den äußeren 12 Spalten (Papierrand); große Öffnungen im Bild nicht schwarz skizzieren.

### Probelauf (2026-11-13)

Bilder verkleinert mit Herkunft in `probebilder/ap1-stil/` (nicht versioniert); Rohbilder in `roh/papier/`.

| Lauf | Ergebnis |
|---|---|
| `umzeichnen.py erzeugen kontor/kontor-1` (Innenraum, `a`, Seeds 3–6) | 3 von 4 brauchbar (Rest Median 1,0–1,4 px, 73–81 % ≤ 3 px); s3 knapp nicht deckungsgleich (67 %). Hell, braune Linie mit Schraffur, keine weißen Ränder. Die Pseudo-Ziffern des Wandkalenders stammen aus der Vorlage. |
| `umzeichnen.py erzeugen hof/kontor-2` (Sprite, `objekt`, Seeds 3–5) | 1 von 3 (s4, IoU 0,975); s3 0,937 und s5 0,958 Nieten. Kein weißer Rand. |
| `umzeichnen.py erzeugen hof/hof-winter` (Jahreszeit, `c`) | **Mit den Sommerfarben von `c` 0 von 3:** deckungsgleich (Rest 0–1 px), aber der Schnee ist weg, die Wiese grün – die Kennzahlen merken es nicht, daher der Hinweis „Farbdrift“ (36–44 gegen 9–17 bei brauchbaren Bildern). **Mit den Winterfarben (`c-winter`) 3 von 3** (Rest 0 px, 99–100 % ≤ 3 px); alle 21 Anker der Übersicht höchstens 1 px daneben. |
| `erzeugen.py app-bruthaus-1` (Neuaufbau nach Skizze, `szene`) | Stil getroffen, kein Papiermodell, Aufbau der Skizze gehalten; oben ein schmaler heller Streifen. |
| `erzeugen.py haendlerhof-drachenmass-skizze` (Außenraum nach Skizze, `aussen`) | Stil getroffen, Aufbau gehalten; das Rot der Scheune ist kräftig. |
| `erzeugen.py tor` (Sprite neu, `objekt` + Kamera `hof-objekt`) | Stil getroffen, freigestellt, ohne weißen Rand; Blick flacher als 45°, bei s3 trotz Verbot ein Stück Boden. |
| Winter des umgezeichneten Kontors (Bearbeitung mit `WINTER_GEBAEUDE` + `VERWEIS`, Referenz `umzeichnen:hof/kontor-2:objekt-s4`) | 2 von 2: Stil bleibt, Schnee, Form gehalten (IoU 0,986 und 0,993). |

Kein Prompt in den JSON-Dateien enthält einen der alten Stil-Sätze (`STIL`, `_STIL_SKIZZE`, Teile-`STIL`, „painting style“); geprüft auch für alle 135 Katalog- und 31 Teile-Prompts.

## Regeln, die sich bewährt haben

- **Varianten immer als Bearbeitung der Basis**, gestuft und mit 2–3 Seeds. Ausnahme Rückbau: Das Spike-Bruthaus (Kuppel) ist jetzt Stufe 2, Stufe 1 entstand als „kleinere, einfachere Fassung“ derselben Basis.
- **Nieten-Filter**: Anteil deutlich geänderter Pixel (> 60 Grauwerte; bei Sprites nur innerhalb der Silhouetten). Unter 1,5 % gilt eine Bearbeitung als Niete (fast das Original), unter 7 % als „kaum verändert?“; Hintergründe mit sehr großer mittlerer Differenz bekommen „neu gemalt?“. Die mittlere Differenz allein versagt bei kleinen, lokalen Änderungen (Feuer hinter der Ofentür) und bei kleinen Sprites.
- **Proportionen über eine Blockout-Skizze** (Empfehlung des Spikes, hier bestätigt): Die breite Box der Boxansicht und der Steinstall mit genau 8 Boxen ließen sich per Text nicht erzwingen (Diorama-Box, 6 statt 8 Bögen), per Skizze sofort. Die Platzhalter-Skizzen der App (Bruthaus) taugen ebenso – die Anker der App passen dann ohne Nacharbeit.
- **Ausschnitt-Referenz** (`ausschnitt:<ziel>:x0,y0,x1,y1`) malt einen vergrößerten Bildteil scharf nach – Komposition bleibt, ändert aber wenig (für die Boxansicht verworfen, weil die Box zu schmal blieb).
- Wörter ziehen Inhalte: „view through a window“ malt einen Fensterrahmen, eine Landschaft „im Bilderbuchstil“ bekommt eine Figur. Der Fensterausblick im Kontor ist deshalb ein Ausschnitt der Übersicht je Jahreszeit.

## Weltmaßstab und Größen

Pixel je Welteinheit (E) des Drachen-Renderers, gemessen an gemalten Bezugsgrößen (Tischkante, Täfelung, Bank, Boxöffnung). In der App gilt 1 E ≈ 3,2 mm (Glutdrache ≈ 530 E ≈ 1,7 m). Die Export-JSON (`raeume.py`) rechnet noch mit 200 E/m und eigenen Welthöhen der Requisiten; die **App-Daten** (`packages/app/src/raeume/daten/`) sind maßgeblich:

| Raum | App-Weltmaßstab | Bezug |
|---|---|---|
| Stall 1–3 (von vorn) | 1,36 (Drachenmaß; Drachen: Raumklasse `nah`) | Menschen ≈ 244 px (1,8 m), Türöffnung ≈ 4,3 m, Halbtür ≈ 1,6 m; 1598, 2498, 3802 px |
| Händlerhof | 1,36 (Drachenmaß; Drachen: `nah`) | Rieke ≈ 244 px; an der Koppel ≈ 119 px/m: Scheunentor ≈ 4,8 m, Gatteröffnung ≈ 4,7 m, Zaun ≈ 2,5 m, Heu ≈ 2,5 m, Tränke ≈ 1 m (`layout.HAENDLERHOF_KOPPEL`, neu aufgebaut 2026-11-13); Panorama 2607 px |
| Labor 1/2, 3 | 0,78, 0,60 | Tischhöhe (Hinterkante bis Boden) 220 bzw. 168 px; Figuren nach der Tischvorderkante 380–400 px |
| Kontor | 0,78 | Wandtäfelung 0,9 m = 225 px; Panorama 2500 px (Bauwinkel rechts), Zeichentisch ≈ 364 px hoch an der Vorderkante |
| Bruthaus | 1,5 (Drachenmaß; Schlüpflinge und Jungtiere: `brut`) | Panorama 2902 px mit Kinderstube (`layout.BRUTHAUS_PANORAMA`, neu aufgebaut 2026-11-13): Mensch vorn 260 px, Rückwand ≈ 98 px/m; Pult ≈ 1,3 m, Feuerbecken ≈ 1 m, Tor der Kinderstube ≈ 4,0 × 4,6 m |
| Boxansicht | 1,3 (Drachen: `box`) | breite Box; Funkendrache ≈ 800 px |
| Stadt | 0,33 | Panorama; Bank 1,8 m = 170 px, Menschen ≈ 165 px |
| Übersicht | 0,15 | Kartenmaßstab |

**Drachen sind die Hauptdarsteller:** In Räumen mit Raumklasse folgen sie nicht dem Weltmaßstab, sondern einem
zentralen Darstellungsmaßstab je Art (App: `packages/app/src/raeume/drachenmassstab.ts`, hier gespiegelt in
`layout.drachen_massstab`): erwachsener Funkendrache im Nahraum 560 px, größere Arten schwach gedämpft mit dem Exponenten
0,85 (Glutdrache 792 px, Himmelsdrache 799 px), höchstens 900 px lang und 600 px hoch; Boxansicht 800 px, höchstens 660 px hoch (aufrechter Wyvern). **Weltbild „Drachen sind größer
als Menschen“** (2026-11-08): In Drachenräumen (Stall, Box, Händlerhof, Sonnenwiese) hat die Architektur Drachenmaß,
Menschen sind ≈ 244 px hoch (`layout.MENSCH`). In den Probeszenen tragen Drachen-Anker `massstab` 1 und die Belegung den
Maßstab der Art als `faktor`.

## Ebenenpaare und Überlappungen

Jede Requisite, Figur und jedes Gebäude kommt als **Objekt-Ebene** (nur Objektpixel) und **Schatten-Ebene** (Abdunklungsfaktor, weiß = unverändert, `multiply`). Die Bühne zeichnet nach der Standlinie (z = Ebene · 10000 + Fuß-y; in der App Schatten `2·z`, Objekt `2·z + 1`); der Schatten eines vorderen Objekts darf ein hinteres abdunkeln.

- **Sprites (B):** Schatten-Ebene aus Alphakanal und Lichtrichtung des Raums (`ebenen.py`), relativ zum Sprite.
- **In situ (A):** Die Objekt-Ebene enthält nur Pixel im Zielrahmen um den Anker, die sich deutlich ändern; reine Abdunklung im Sockelbereich ist Schatten; große Lücken zwischen Geräteteilen bleiben offen. Die Schatten-Ebene ist das Luminanzverhältnis bearbeitet/original, auf [0, 1] begrenzt, geglättet. Kennzahl `hintergrund_anteil` (Objektpixel, die unverändert Hintergrund zeigen) steht im Manifest.
- **Prüfung (`pruefen.py`):** Worst Case je Raum und Stufe (alle Geräte, Nester, Pokale …), Begrenzungen aller Objekte samt Schatten paarweise geschnitten → `probebilder/ueberlappungen.json` und je Szene ein Bogen mit den Paaren. Gefundene Konflikte wurden durch Verschieben der Anker gelöst (Sonnenwiese auf den hinteren Platz, Streifpunkte, Pfleger, Nester im Bruthaus); unsaubere Ausschnitte fallen auf das Sprite zurück.

## Nachbesserung nach dem Feedback (2026-11-07)

- **Ställe neu** aus Blockout-Skizzen (`layout.py`, `skizze-stall-breit-<stufe>`), Stil wie bisher: Holzstall (3 Boxen,
  mit dem Spike-Stall als zweitem Referenzbild), Fachwerkstall (5), Steinstall (8). Der Steinstall entstand als Hälfte mit
  vier offenen Bögen (`stall-breit-3-offen`, ohne Türen – die Türen der ersten Fassung ragten ≈ 100 px in die Boxen) und
  wird aus zweimal derselben Hälfte mit einer Naht in der Mitte eines Pfeilers zusammengesetzt; acht Boxen am Stück
  (7104 px) malte das Modell mit zehn statt acht Bögen.
- **Händlerhof** (`haendlerhof`, Skizze + Markt als Stilvorbild), **Boxansichten** Nest und Sonnenwiese als Bearbeitung
  der Stall-Box (Anker bleiben), **leeres Anschlagbrett** als geflickter Ausschnitt des Markts.
- **Gemalte Wert-Requisiten:** Aushänge (Schau, Rennen, Zettel), Schiefertafel, Abreißkalender, Flammen in drei Stärken
  mit je zwei bis drei Einzelbildern (dunkle Unterlagen freigestellt), Thermometer leer und voll (aus dem vorhandenen
  Thermometer abgeleitet, deckungsgleich), Poststapel (vorhanden).
- **Pipeline-Modell** (`raeume.py`, `probeszenen.py`): Stall, Händlerhof, Bruthaus (jetzt mit den Hintergründen und
  Ankern der App), Kontor und Stadt folgen der App; Worst Case im Stall mit Himmelsdrachen in jeder Box.
- **Vorsicht beim Liefern:** Ausgewählte Rohbilder liegen als WebP (q72) in `roh/`. Ein vollständiger Lauf von
  `aufbereiten.py` und `app_liefern.py` kodiert deshalb alle älteren Bilder verlustbehaftet neu – neue Bilder nur mit
  `--nur=…` liefern und unbeabsichtigt geänderte App-Bilder per Git zurücksetzen.

## Stall von vorn und Drachenmaß (2026-11-08)

- **Ställe 1–3 von vorn** (Entscheidung in [Raumansichten](../../design/oberflaeche/raumansichten.md)): Boxfronten mit
  hoher Türöffnung und Halbtür, der Drache schaut in der Boxtür-Pose über die Tür. Geplant in `layout.STALL_FRONT`
  (≈ 400 px je Box, also etwa vier Boxen je Bildschirm), Blockout `skizze-stall-front-<stufe>`, gemalt nur nach der
  Skizze (`stall-front-<stufe>-s1`; mit dem bisherigen Stall als zweitem Bild verschob das Modell die Türen). Der
  Steinstall entsteht jetzt am Stück (3920 × 928, acht Bögen). Türen gemessen mit `anker.py tueren`
  (`layout.STALL_FRONT_GEMESSEN`, gleich in `daten/stall.ts`); das Messen braucht die Fassung mit schwarzen Öffnungen.
- **Inneres der Boxen** (Auftraggeber 2026-12-26, `boxinneres.py`): dunkle Bretter, Balken und Stroh statt der schwarzen
  Fläche. Qwen malt nur die Öffnung einer Box; das Ergebnis kommt in alle Boxen der Stufe. Vorlage ist das Raumbild davor
  aus Git, jeder Lauf beginnt also bei der schwarzen Fassung. Ausbeute: 12 von 12 Seeds brauchbar, gewählt je Stufe s3.
  Weil vor dem helleren Inneren der schwarze Schnittsaum der Tröge auffiel, trägt `troege` ihn ab. Wird ein Stall neu
  umgezeichnet, die Git-Kennungen in `INNERES` nachführen.
- **Gemalte Teile an der Tür:** Namensschild (Messing auf Eiche, `stall/namensschild`), Trog zum Einhängen
  (`stall/tuertrog-hammel` neu, die übrigen fünf Futter als Inhalts-Bearbeitung), Warnschild der Notunterbringung,
  Rosette Gold (Variante der blauen). Licht `wand` für die Schatten-Ebenen.
- **Händlerhof in Drachenmaß** (`haendlerhof-drachenmass-skizze-s2`): Drachenscheune mit Tor ≈ 4 m, nur nach der
  Skizze – mit dem alten Händlerhof als Stilvorbild malte das Modell wieder die kleine Scheune.
- **Prüfung** (`pruefen.py stall-<stufe>-voll haendlerhof-voll`): Worst Case mit Glutdrachen-Köpfen an jeder Tür, je
  drei Rosetten, Trog, Schild und drei Tieren in der Notunterbringung. Köpfe, Tröge und Schilder überlappen nicht
  ungewollt; „prüfen“ melden nur die Tiere der Notunterbringung, die im Gang vor Rosetten und Trögen liegen – gewollt
  (der Gang liegt vor den Türen). Die Boxtür-Pose zeigen die Probebilder als Kopf-Ausschnitt des Spike-Exports.

## Stand (2026-11-07)

Erzeugt: 267 Bilder (davon 36 In-situ-Bearbeitungen des Labors), ausgewählt 119 Ziele (35 davon aus dem Spike übernommen). Probebilder: [`probebilder/`](probebilder/). Lücken und offene Punkte stehen im Bericht an den Auftraggeber und in [`packages/app/src/raeume/README.md`](../../packages/app/src/raeume/README.md).

### Kacheln für „Karte lesen“ (2026-12-26, `grabungskarte.py`)

```bash
python3 -I werkzeuge/raeume/grabungskarte.py erzeugen [wald,eiche,…]   # fehlende Rohbilder: roh/papier/kartenkacheln/
python3 -I werkzeuge/raeume/grabungskarte.py bogen                    # probebilder/grabungskarte.jpg, farbig und grau
python3 -I werkzeuge/raeume/grabungskarte.py liefern
```

Der Bildserver malt keine Kacheln, sondern Kartenzeichen auf Weiß (je Gelände ein Bogen mit zwölf, je Landmarke eines), mit der Wandkarte `kontor/karte` als Stilreferenz. Das Werkzeug stellt sie frei und setzt die Kacheln. Aufträge, Farben und Dichte stehen in `GELAENDE` und `LANDMARKEN`.

- **Nahtlos:** Zeichen auf den Kanten stehen in allen Kacheln eines Geländes gleich, nur das Innere wechselt. Blieben alle Zeichen im Inneren, sähe man jede Kachel als Block.
- **Seed gleich, Farbwort anders:** Die Form des Bogens bleibt, die Farbe folgt dem Wort stark („blue-green“ wird türkis, „yellowish“ senfgelb). Für neue Töne nur das Farbwort ändern.
- **Freistellen ohne Schlüsselbild:** Auf Weiß genügt der Abstand zu Weiß. Körper (Krone, Fels) decken ganz, Halme und Dünen bleiben durchsichtig (`deckt`). Zu große Lochfüllung malte dem Wrack zwischen Mast und Tauen ein Segel.
- **Ohne Farbe prüfen:** Die untere Hälfte des Bogens ist grau; Fels, Heide und Moos müssen dort verschieden aussehen.
- Der Papierton `grund` steht auch als `--gelaende-…` in `packages/app/src/stil/grundlagen.css` (sichtbar, bis das Bild geladen ist).

### Wandkarte im Kontor (2026-12-11, `wandkarte_kontor.py`)

```bash
python3 -I werkzeuge/raeume/wandkarte_kontor.py erzeugen kontor-1,kontor-2,kontor-3 --seeds=3,4
python3 -I werkzeuge/raeume/wandkarte_kontor.py bogen                  # probebilder/wandkarte-kontor.jpg
python3 -I werkzeuge/raeume/wandkarte_kontor.py liefern kontor-1=s3 kontor-2=s3 kontor-3=s3
```

Bild 1 ist ein Ausschnitt der doppelten Auflösung mit der gestreckt eingelegten Spielkarte, Bild 2 die Spielkarte; das
Modell zeichnet sie in Strich und Licht des Raums mit natürlichen Proportionen neu. Gerichtet wird nur per Verschiebung,
eingesetzt nur in der Öffnung, die einfache Auflösung entsteht aus der doppelten. Fallen: Kandidaten mit großer
Verschiebung (`dy` über etwa 10 px) zeigen die Leiste doppelt – nicht wählen. In `kontor-3` verdeckt das Regal die linke
Leiste; die Öffnung beginnt dort an der Regalkante, sonst bleibt ein Streifen der alten Karte stehen. `liefern` bricht ab,
wenn das gelieferte Bild nicht mehr die gesicherte Vorlage ist (wie `umbau.py`).

