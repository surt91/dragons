# Oberflächen-Proben zum Papiertheater

Drei Richtungen für Rahmen, Fenster, Knöpfe, Schrift und Mauszeiger im gewählten Stil ([ADR 0015](../../../design/entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md)), zur Entscheidung durch den Auftraggeber. Einstieg: **[index.html](index.html)** im Browser öffnen (funktioniert direkt per Datei).

**Entschieden am 2026-11-13: Richtung B „Zuchtbuch“ ohne Bühnenrahmen.** Die Proben je Fensterart (Arbeitspaket 6, Schritt 1) stehen auf **[fensterarten.html](fensterarten.html)**, beschrieben im [Abschnitt Fensterarten](#fensterarten-arbeitspaket-6-schritt-1).

| Richtung | Probe | Bildschirmfoto | Kern |
|---|---|---|---|
| A · Papier und Karton | [a-papier-und-karton.html](a-papier-und-karton.html) | [aufnahmen/a-papier-und-karton.jpg](aufnahmen/a-papier-und-karton.jpg) | Fenster als aufgelegte Bögen, Registerlaschen, lasierte Papierstücke, Leiste aus Graupappe; keine Kante, nur Schatten |
| B · Zuchtbuch | [b-zuchtbuch.html](b-zuchtbuch.html) | [aufnahmen/b-zuchtbuch.jpg](aufnahmen/b-zuchtbuch.jpg) | Fenster als aufgeschlagenes Buch mit Lineatur, Griffregister, Etiketten, Schraffur, Stempel, Leiste aus Marmorpapier |
| C · Bühnenrahmen | [c-buehnenrahmen.html](c-buehnenrahmen.html) | [aufnahmen/c-buehnenrahmen.jpg](aufnahmen/c-buehnenrahmen.jpg) | Proszenium mit Vorhang um die Bühne, Leiste als Rampe mit Holzschildern, Fenster als Theaterzettel |

Alle drei Proben haben dasselbe HTML (Vorlage in `bauen.py`, Aufbau und Wortlaut aus `SteckbriefFenster.svelte` und `Leiste.svelte`). Die Richtung steckt allein im Stylesheet. Der Text ist echtes HTML; generiert sind nur Papier, Rahmen und Schmuck.

## Dateien

| Datei | Zweck |
|---|---|
| `index.html` | Übersicht: Bildschirmfotos nebeneinander, Stärken und Risiken, Schriften, Mauszeiger, offene Entscheidungen, Empfehlung |
| `gemeinsam.css` | Schriften, Maße und Aufbau des Bildschirms (1280 × 720) |
| `a.css`, `b.css`, `c.css` | je eine Richtung |
| `bauen.py` | schreibt die drei HTML-Proben, das Bühnenbild und die kleinen Mauszeiger und nimmt die Bildschirmfotos auf (headless Chromium) |
| `texturen_erzeugen.py` | Prompts, Seeds und Zuschnitt aller Texturen (Qwen-Image 2.1 Turbo, lokal über ComfyUI) |
| `texturen/` | fertige Texturen (WebP, Mauszeiger PNG), je Bild ein JSON mit Prompt und Seed |
| `schriften/` | sechs Schriften als WOFF2, alle SIL OFL ([LIES-MICH.md](schriften/LIES-MICH.md)) |
| `aufnahmen/` | Bildschirmfotos der Proben |
| `fensterarten.html` | Übersicht der Proben je Fensterart, offene Entscheidungen (Mauszeiger, Abdunkeln), Messwerte |
| `fensterart-*.html` | je Fensterart ein Bildschirm (geschrieben von `fensterarten.py`) |
| `fensterarten.css` | Stylesheet aller Fensterarten (Blatt, Pergament, Zettel, Dialog, Tabelle, Leiste, Zustände) |
| `fensterarten.py` | schreibt die Proben aus `inhalte.json`, nimmt sie auf und misst Kontrast und Fenstermaße |
| `aufnehmen.mjs` | Chromium über das DevTools-Protokoll: Bildschirmfotos und Messläufe in fester Fenstergröße |
| `inhalte.ts`, `inhalte.json` | echte Inhalte aus dem Spielstand „Jahr 8, Frühling“ der App (Kern und Texthilfen der App) |
| `aufnahmen/fensterarten/` | Bildschirmfotos (WebP) und `messwerte.json` (Kontrast je Textzeile, Fenstermaße) |

```bash
node prototypen/stilproben/oberflaeche/inhalte.ts                             # Inhalte der Fensterarten aus dem Spielstand
python3 -I prototypen/stilproben/oberflaeche/fensterarten.py                  # Fensterarten: HTML, Bildschirmfotos, Messwerte
python3 -I prototypen/stilproben/oberflaeche/texturen_erzeugen.py [kennung,…|alle] [--seed=N] [--neu] [--liste]
python3 -I prototypen/stilproben/oberflaeche/texturen_erzeugen.py --bogen     # Kontaktbogen der Rohbilder
python3 -I prototypen/stilproben/oberflaeche/bauen.py                         # HTML und Bildschirmfotos
```

Rohbilder liegen in `prototypen/stilproben/roh/oberflaeche/` und sind nicht versioniert. Alle Texturen stammen aus Seed 2; beim Siegel erst im zweiten Prompt-Versuch (der erste gab glänzendes, fotoartiges Wachs). Lizenz der Bilder wie in ADR 0005: Qwen-Image 2.1 ist nicht-kommerziell lizenziert.

## Inventar der Oberflächen-Elemente

Stand der App (`packages/app/src/stil/`, `fenster/`, `buehne/Leiste.svelte`, `lib/komponenten/`). Die Spalte „Probe“ sagt, ob das Element in den Proben zu sehen ist.

| Element | Heute | Probe |
|---|---|---|
| **Bühnenrahmen** | goldener Zierrahmen um die Raumbühne, dunkler Grund | ja (C: Proszenium; A, B: kein Rahmen) |
| **Raumtitel, Namensschild** | Schild über der Bühne, Messingschild in der Box | nein |
| **Fenster** | vier Rahmenarten: `pergament` (Dokumente), `holz` (Werkzeuge), `buch` (Zuchtbuch, Steckbrief, Notizbuch), `brief` (Ereignisse, Post); vier Breiten (schmal, mittel, breit, voll); Bühne wird abgedunkelt | ja, eine Art je Richtung (breit) |
| **Fensterkopf** | Titel in Kapitälchen, Untertitel kursiv, runder Schließen-Knopf | ja |
| **Fensterfuß** | Aktionsleiste mit Knöpfen, beim Brief mit Siegel | ja (ohne Siegel) |
| **Dialogfenster** | Porträt links, Text und Antworten rechts (`Portraet.svelte`) | nein |
| **Reiter** | Karteireiter über einer Linie | ja |
| **Knöpfe** | `.knopf` (Glut), `.leise`, `.moos`, `.see`, `.gross`, `.klein`, gesperrt mit Grund (`Aktionsknopf`) | Hauptaktion, leise, gesperrt |
| **Leiste** | Zurück, Schnellnavigation (6), Statuszeile, Halt-Hinweis, Gold, Datum, besondere Tage, Post mit Zahl, Weiter, +1, Hotspots, Menü | ja (ohne Halt-Hinweis und Hotspots) |
| **Werte** | `WertZeile`: Balken mit Zahl, Stufen (5 Felder) mit Wort, Spanne bei Schätzung | Balken und Stufen |
| **Info-Zeichen und Erklärzettel** | „i“ im Kreis, Zettel mit Titel, Text und Verweis ins Handbuch (ADR 0016) | ja |
| **Abzeichen** | `.abzeichen` in Glut, Moos, See | ja („Zuchtreif“) |
| **Hinweiskasten, Meldungen** | `.hinweis`, `Meldungen.svelte` (Zettel am Rand) | nein |
| **Listen, Tabellen** | `.liste-schlicht`, `.steckbrief` (dl), Tabellen in Finanzen und Zuchtbuch, `GeneListe` | schlichte Liste |
| **Formulare** | Textfeld, Schieberegler, Radioknöpfe, Schalter, `fieldset` | nein |
| **Bilder im Fenster** | `DrachenBild`, `DrachenKopf`, `EiBild`, `VorschauBild`, Porträtrahmen, Ahnengalerie-Rahmen | nein |
| **Piktogramme** | rund 50 Strichzeichnungen im 24er-Raster (`Piktogramm.svelte`), Textfarbe | ja, unverändert |
| **Mauszeiger** | sechs SVG-Zeiger: Pfeil, Benutzen, Ansehen, Gehen, Sprechen, Warten | Pfeil, Hand, Feder (hell, dunkel), Lupe |
| **Schrift** | Fraunces (Titel), Atkinson Hyperlegible Next (Text), Einstellung „große Schrift“ | je Richtung ein Paar |
| **Farben** | Papier, Pergament, Holz, Tinte, Glut, Moos, See, Gold, Fehler, Fokus | Tinte, Glut bzw. Karmin, Moos |
| **Fokusring, Hotspot-Marken** | blauer Ring, Marken bei Taste H | nein |

Nicht in den drei Richtungsproben, inzwischen in den [Fensterarten](#fensterarten-arbeitspaket-6-schritt-1) geprobt: Dialog mit Porträt, Brief und Urkunde, Formulare, schmale Fenster, Tabellen mit vielen Zeilen, Fokusring auf den neuen Flächen, Einstellung „große Schrift“. Weiter offen: Meldungen (`Meldungen.svelte`), Hinweiskasten, Raumtitel und Namensschild, Hotspot-Marken (Taste H), Formulare mit Schieberegler und Radioknöpfen.

## Lesbarkeit

Kontrast nach WCAG, gemessen an den Bildschirmfotos (Fläche) gegen die Schriftfarbe. Ziel ist 4,5:1 für Text.

| Paar | A | B | C |
|---|---|---|---|
| Text auf Fenstergrund | 12,6 | 15,1 | 13,1 |
| leiser Text auf Fenstergrund | 7,4 | 8,9 | 8,3 |
| Akzent (Überschrift, aktiver Reiter) auf Fenstergrund | 7,3 | 6,6 | 7,3 |
| helle Schrift auf rotem Knopf | 4,9 | 6,1 | 6,1 |
| Tinte auf hellem Knopf | 10,9 | wie Fenstergrund | 10,0 |
| Text auf Erklärzettel | 11,2 | 11,3 | 14,6 |

Der rote Knopf in A liegt nah an der Grenze; die Lasur müsste bei der Umsetzung einen Ton dunkler werden. In B kreuzt die Lineatur keine Schrift, solange alles im Zeilenraster von 24 px steht.

## Fensterarten (Arbeitspaket 6, Schritt 1)

Je Fensterart ein Bildschirm (1280 × 720) im Stil B: umgezeichnetes Raumbild bis zum Rand (aus `../raeume-umzeichnen/`, Box aus dem Spike), Leiste aus Marmorpapier, ein offenes Fenster. Inhalte aus dem Spielstand „Jahr 8, Frühling“ der App (`inhalte.ts` rechnet sie mit dem Kern und den Texthilfen der App aus), Aufbau und Wortlaut aus den Svelte-Fenstern. Einstieg und Bildschirmfotos: [fensterarten.html](fensterarten.html).

| Fensterart | Probe | Fenster der App | Aufnahmen (`aufnahmen/fensterarten/`) |
|---|---|---|---|
| Blatt, Liste | [fensterart-blatt-liste.html](fensterart-blatt-liste.html) | `PostFenster` (mittel) | `blatt-liste`, `…-grosse-schrift` |
| Blatt, Formular | [fensterart-blatt-formular.html](fensterart-blatt-formular.html) | `NameFenster` (schmal, Karteikarte) | `blatt-formular`, `…-grosse-schrift` |
| Blatt, schmal | [fensterart-blatt-rueckfrage.html](fensterart-blatt-rueckfrage.html) | `WeiterFragenFenster` (schmal, Karteikarte) | `blatt-rueckfrage`, `…-ohne-abdunkeln` |
| Blatt, Einstellungen | [fensterart-blatt-einstellungen.html](fensterart-blatt-einstellungen.html) | `MenueFenster`, Reiter Einstellungen (breit) | `blatt-einstellungen` |
| Pergament, Urkunde | [fensterart-pergament-urkunde.html](fensterart-pergament-urkunde.html) | `BriefFenster` mit `Urkunde`, `Siegel` (mittel) | `pergament-urkunde` |
| Pergament, Brief | [fensterart-pergament-brief.html](fensterart-pergament-brief.html) | `BriefFenster`, Einladung (mittel) | `pergament-brief`, `…-grosse-schrift` |
| Briefpapier, amtlich | [fensterart-pergament-amtlich.html](fensterart-pergament-amtlich.html) | `BriefFenster`, Bescheid des Verbands (Ton `amtlich`) | `pergament-amtlich`, `…-grosse-schrift` |
| Dialog mit Porträt | [fensterart-dialog-portraet.html](fensterart-dialog-portraet.html) | `HaendlerFenster` mit `Portraet` (breit) | `dialog-portraet`, `…-ohne-abdunkeln`, `…-grosse-schrift` |
| Lange Tabelle | [fensterart-tabelle.html](fensterart-tabelle.html) | `JahreswertungFenster` (breit) | `tabelle`, `…-gescrollt`, `…-grosse-schrift` |
| Übersicht | [fensterart-uebersicht.html](fensterart-uebersicht.html) | Hof mit `BauplaeneFenster` (breit) | `uebersicht`, `…-ohne-abdunkeln`, `…-ohne-fenster` |
| Zustände | [fensterart-zustaende.html](fensterart-zustaende.html) | alle Bedienelemente, Mauszeiger | `zustaende` |

Festlegungen der Proben (Vorschlag für die Umsetzung):

- **Blatt:** Geschäftspapier (`texturen/b-blatt.webp` als `border-image`), Lineatur im Raster 24 px (`--raster`, wächst mit der großen Schrift), rote Doppellinie am Rand und unter dem Kopf. Schmale Fenster sind Karteikarten ohne Randlinie. Tabellen haben eigene Zeilenlinien; dort weicht die Lineatur.
- **Briefpapier nach dem Ton** (Auftraggeber: „Ja, passendes Briefpapier gefällt mir.“; Ton im Kern: `briefTon`): Amtliche Briefe (Bescheide des Verbands) stehen auf glattem, hellem Briefpapier mit gedrucktem Kopf (Siegel als Wappen, Absender in Kapitälchen, rote Doppellinie, Datum rechts), Alltagspost auf schlichtem Pergament ohne Kopf mit Siegel am Fuß, Urkunden und Ehrungen auf dem Urkundenblatt.
- **Pergament:** `texturen/b-pergament.webp`, keine Lineatur, Zeilenabstand 1,5. Urkunde mit Doppelrahmen in Tinte und Wachssiegel (`texturen/b-siegel.webp`) unten rechts auf dem Rahmen; Brief mit Siegel links am Fuß.
- **Zettel:** Löschpapier wie in Probe B, am Info-Zeichen ausgerichtet wie `Info.svelte` (darunter, sonst darüber).
- **Dialog:** Porträt als eingeklebtes Bild mit Passepartout und Fotoecken, Rede kursiv in IM Fell English.
- **Knöpfe:** Etiketten rot (Hauptaktion), hell (Nebenaktion), grün (`texturen/b-etikett-gruen.webp`, heute `.moos`). Gesperrt: hell, flach, blass; der Grund steht daneben.
- **Zustände:** Schweben hebt Etiketten um 1 px und legt auf Listen und Karten eine Ocker-Lasur; Fokus ist ein blauer Tintenring (3 px), auf Marmorpapier hell gesäumt; gedrückt sinkt das Etikett und wird dunkler.
- **Ziffern:** immer aus EB Garamond (Versalziffern). IM Fell English hat Mediävalziffern, deren „1“ in Kapitälchen wie „I“ aussieht.
- **Mauszeiger (offen):** dunkle Feder als Grundzeiger, über Klickbarem die Hand mit 1 px Tintenkontur (`texturen/zeiger-hand-kontur-klein.png`, aus `zeiger-hand.png` abgeleitet).
- **Abdunkeln (offen):** Raum hinter einem offenen Fenster mit `rgb(30 20 10 / 0.32)`; die Leiste bleibt hell.

### Lesbarkeit der Fensterarten

Gemessen statt geschätzt: `fensterarten.py` nimmt jede Probe zweimal auf (mit Text und mit unsichtbarem Text) und lässt die Seite Lage, Farbe und Größe jeder sichtbaren Textzeile melden. Kontrast nach WCAG 2.x mit der berechneten Schriftfarbe (Deckkraft eingerechnet) gegen das 10. Perzentil der Helligkeit des Grundes unter der Zeile, also gegen die dunkelsten Stellen des Papiers. Über alle 20 Aufnahmen, auch große Schrift; Rohdaten in `aufnahmen/fensterarten/messwerte.json`.

| Schrift auf Grund | kleinster Wert | Median | kleinste Schrift |
|---|---|---|---|
| Tinte auf Blatt (Fließtext, Tabellen) | 7,5 | 13,6 | 15,5 px |
| leise Tinte auf Blatt | 6,1 | 8,0 | 14,8 px |
| rote Tinte auf Blatt (Überschriften, Verweise) | 5,4 | 5,9 | 16,2 px |
| Stempel „neu“ (`#8c2416`) auf Blatt, auch auf dem Schwebe-Ton | 5,1 | 7,0 | 14,5 px |
| Tinte auf Pergament | 11,7 | 12,6 | 16,5 px |
| leise Tinte auf Pergament | 7,2 | 7,2 | 16,5 px |
| Tinte auf Zettel | 11,9 | 11,9 | 15,5 px |
| rote Tinte auf Zettel | 5,2 | 5,3 | 15,5 px |
| Tinte auf hellem Etikett | 10,9 | 13,5 | 14,6 px |
| helle Schrift auf rotem Etikett | 5,7 | 6,5 | 12 px (Postzahl der Leiste) |
| helle Schrift auf grünem Etikett | 5,8 | 6,3 | 17,5 px |
| Tinte auf Etiketten der Leiste | 13,4 | 13,5 | 12,4 px |
| Karteireiter, Tinte / gewählt in roter Tinte | 10,6 / 6,5 | 11,4 / 6,5 | 16,2 px |
| Wahlkarte (Jahreswertung), Tinte / leise | 8,2 / 7,5 | 15,4 / 7,5 | 16,5 px |
| Grund neben gesperrtem Knopf | 7,0 | 7,9 | 15,5 px |
| Beschriftung gesperrter Knöpfe (WCAG nimmt sie aus) | 3,2 | – | höchstens 3,9 |
| Fokusring `#1d4f91` gegen Blatt / Pergament / Marmor allein | 6,8 / 6,2 / 2,3 | | darum auf Marmor hell gesäumt |

Unterwegs gefunden und behoben: Der Stempel „neu“ hatte in Rot `#a3301f` bei 13,5 px nur 3,7 : 1 (jetzt eine Stufe dunkler und größer); gesperrte Knöpfe lagen mit Deckkraft 0,62 bei 2,2 : 1 (jetzt 0,72).

**Fenstermaße mit EB Garamond 16,5 px:** Die Breiten der App (32, 46, 64 rem) reichen. Die Höhe des Inhalts wächst gegenüber Atkinson 15,3 px um 3 bis 5 % (Post 600 statt 574 px, Jahreswertung 792 statt 756 px, Urkunde 353 statt 336 px); das ist das Zeilenraster von 24 px, nicht die Schrift. Ohne Scrollen passen Rückfrage, Umbenennen, Einstellungen, Urkunde, Brief, Händlerin und Baupläne; Post (12 Briefe) und Jahreswertung scrollen. Mit großer Schrift scrollt auch die Händlerin (513 / 435 px).

## Was je Richtung umzusetzen wäre

Gemeinsam für alle: Die Farb- und Formwerte in `grundlagen.css` ändern sich (keine runden Ecken, kein Buchrahmen, Schatten statt Rand), `spiel.css` verliert den Goldrahmen und die vier Fensterarten in heutiger Form, die sechs Mauszeiger werden neu gezeichnet, und der Raumtitel, das Namensschild, Porträtrahmen und Meldungen brauchen ein Gegenstück. Die Texturen aus diesem Ordner sind Proben in Arbeitsgröße; für die App entstehen sie in doppelter Auflösung neu.

### A · Papier und Karton

- **Bilder (6):** Bogen, Graupappe, zwei Knopf-Lasuren (Glut, Ocker; Moos und See kämen dazu), Klammer, dazu die Zeiger. Alles übrige ist CSS.
- **Fenster:** ein Bogen für alle vier Breiten (das Bild lässt sich beliebig strecken, es hat keine Zeichnung). Die heutigen Fensterarten werden zu Papiersorten (Tönung), nicht zu eigenen Rahmen.
- **Reiter:** Laschen über der Oberkante; das Fenster braucht dafür oben 32 px Luft.
- **Schrift:** bleibt (Fraunces, Atkinson Hyperlegible Next). Kein Umbau der Maße.
- **Aufwand:** klein. Fast nur `grundlagen.css`, `bausteine.css` und der Fensterteil von `spiel.css`.
- **Offen:** eigenes Gesicht. Schmuck käme über Zettel, Klammern, Falzlinien und die Papiersorten.

### B · Zuchtbuch

- **Bilder (6):** Buch, Marmorpapier, Leinen, Etikett (hell, rot abgeleitet), Stempel; dazu weitere Stempelmotive.
- **Fenster:** Das Buch passt auf zweispaltige, breite Fenster (Steckbrief, Zuchtbuch, Lebensbuch, Handbuch, Notizbuch). Für schmale Fenster, Dialoge, Werkzeuge und Briefe braucht es weitere Träger: Einzelblatt, Karteikarte, Brief. Das sind mindestens drei zusätzliche Bilder und eigene Regeln je Träger.
- **Zeilenraster:** Alle Inhalte auf den Seiten müssen im Raster der Lineatur stehen (Überschriften, Absätze, Wertzeilen, Listen). Das betrifft jedes Fenster und die Einstellung „große Schrift“ (Raster wächst mit).
- **Reiter:** Griffregister am rechten Rand; das Fenster braucht rechts rund 110 px, auf schmalen Bildschirmen müssten die Reiter nach oben.
- **Schrift:** IM Fell English und EB Garamond ersetzen beide heutigen Schriften. EB Garamond braucht 16,5 px für die Lesbarkeit von 15 px Atkinson; alle Fenster verlieren rund 10 % Inhalt. IM Fell English SC setzt „ß“ als „SS“.
- **Aufwand:** groß. Jedes Fenster wird angefasst.

### C · Bühnenrahmen

- **Bilder (6):** Proszenium, Rampe, Theaterzettel, Holzschild (hell, rot, dunkel abgeleitet).
- **Bühne:** Das Proszenium liegt über dem Raumbild und verdeckt rund 6 % je Seite (Pfosten), 12 % oben und mit dem gerafften Vorhang seitlich bis 13 %. Entweder werden die Räume mit Rand gezeichnet, oder die Bühne wird im Rahmen kleiner. Hotspots und Panorama-Ränder (Stall, Kontor) müssen dazu passen; das ist vor dem Umzeichnen der Räume zu klären. Der Vorhang kann als Übergang zwischen Räumen dienen.
- **Fenster:** Theaterzettel als `border-image`, jede Breite möglich; die Zierleiste kostet rund 38 px je Seite.
- **Schrift:** Playfair Display und Literata ersetzen beide heutigen Schriften. Versalien mit Sperrung brauchen Platz; lange Titel („Funkel vom Aschenhorst“) passen, längere müssen umbrechen dürfen.
- **Aufwand:** mittel für die Fenster, dazu die Folgen für alle Raumbilder.

## Nicht gelungen, offen

- **Weiße Feder als Mauszeiger:** verschwindet auf hellem Papier. Die dunkle Feder ist zu sehen, bleibt aber schmal; in 32 px ist die Spitze kaum zu erkennen.
- **Nur ein Bildschirm:** Dialog, Brief, Formulare, Tabellen und die Übersicht sind nicht geprobt. Gerade B und C können dort anders abschneiden.
- **Bühnenbild:** Ausschnitt aus der Aufnahme des Spikes (1200 px breit, leicht vergrößert); Hotspot-Gegenstände wie Bürste, Ball und Sattel fehlen darin.
- **Maus und Tastatur:** Schwebe- und Fokuszustände sind nicht gestaltet; die Proben zeigen den Ruhezustand.
- **Stile gemischt:** Die Empfehlung (A mit Buch und Stempel aus B) ist nicht als eigene Probe gebaut.
