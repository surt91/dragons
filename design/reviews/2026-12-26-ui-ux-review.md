# UI/UX-Review 2026-12-26

Im Auftrag des Auftraggebers, geprüft auf Stand `629ad484`. Schwerpunkt: Erreichbarkeit der Funktionen, Aufbau der Menüs, Klarheit der Wege. Am Spiel wurde nichts geändert. Alle Vorschläge sind **abzunehmen**.

**Kennzeichnung:** *nachgestellt* = im laufenden Spiel ausgelöst oder gemessen; *gesehen* = am Bildschirmfoto beurteilt; *gelesen* = aus dem Code geschlossen; *Einschätzung* = Urteil ohne Messung.

## Urteil

Das Grundprinzip trägt: Fast jede Funktion hat einen passenden Ort, und ein Zustand führt meist direkt zur Handlung (Halt → Anschlagbrett, leeres Nest → Eierkiste, gesperrtes Training → Baupläne). Eine Funktion ganz ohne Zugang habe ich nicht gefunden.

Die Schwächen liegen beim **Finden**. Beschriftungen fehlen, wo Neulinge sie brauchen, wichtige Knöpfe liegen unter der Sichtkante, und das Menü als Rückfallweg ist lang, unvollständig und teils falsch sortiert. Dazu kommt ein echter Fehler beim ersten Start (U1).

| Frage | Antwort |
|---|---|
| Ist alles klar? | Meist. Unklar sind die Leiste ohne Ortsnamen (U2) und einzelne Begriffe (U9, U13). |
| Ist jede Funktion erreichbar? | Ja, aber nicht jede auf dem zweiten Weg über das Menü, den die eigene Regel verlangt (U4). |
| Sind die Menüs logisch aufgebaut? | Nach Räumen, ja. Drei Einträge stehen am falschen Ort oder heißen doppelt (U4). |
| Gibt es unerwartete Untermenüs? | Zwei: Ausflüge hinter „Tage“ (U9) und der Codex in der Fußzeile der Labortafel (U13). |
| Sind wichtige Funktionen vergraben? | Ja: Handlungen am Drachen (U3), Bauen (U6), Entscheidung über das Ei (U10). |

**Empfohlene Reihenfolge:**

1. **Vor 1.0:** U1 bis U4. U1 ist ein Fehler, die drei anderen sind kleine Änderungen mit großer Wirkung.
2. **Vor 1.0, falls noch Platz ist:** U5, U6, U8 und U10.
3. **Danach:** U7, U9, U11 bis U13.

## Hoch

### U1 – Esc und Klick daneben überspringen Gründung und Begrüßung

- **Beleg** (*nachgestellt*): Beim ersten Start „Nebelhof“ eingetragen und neben das Fenster geklickt. Ergebnis: Das Fenster ist weg, das Gestüt heißt „Aschenhorst“, die Begrüßung erscheint nicht. Mit Esc ebenso. Nur × und „Abbrechen“ zeigen die Begrüßung, die zu Plan, „Weiter“ und Festtag führt.
- **Ursache** (*gelesen*): Esc und der Klick daneben rufen `oberflaeche.schliesse()` auf. Die eigene Schließen-Logik des Fensters (`onschliessen`) läuft nur beim ×. Das betrifft auch `EinstiegFenster` (der Plan der Jahreszeit folgt nicht) und `TagFenster` (ein Bindungsmoment oder die Fortsetzung des Ausflugs folgt nicht).
- **Vorschlag:** Es gibt nur einen Weg zu schließen. Das oberste Fenster meldet seine Schließen-Logik an, und ×, Esc und Klick daneben nutzen sie. Zusätzlich lässt sich „Gestüt gründen“ nicht durch einen Klick daneben schließen, und „Abbrechen“ heißt beim ersten Start „Klassisch beginnen“, weil genau das geschieht.
- **Aufwand:** klein. Ein Test je Fenster mit eigener Logik verhindert den Rückfall.

### U2 – Die Leiste zeigt auf üblichen Bildschirmen keine Ortsnamen

- **Beleg** (*nachgestellt*): Die Namen erscheinen erst über 1950 px Breite (`stil/spiel.css:773`). Bei 1920 × 1080 stehen dort nur Symbole, obwohl die Statuszeile daneben rund 840 px breit und fast leer ist. Eine Waage steht für „Stadt“, dieselbe Waage auch für Verkaufen, Vergleichen und Bilanz.
- **Wirkung:** Neulinge müssen jedes Symbol überfahren. Auch die Gebäude auf der Übersicht tragen keinen Namen; der steht erst beim Überfahren in der Statuszeile.
- **Vorschlag:**
  - A: Ortsnamen ab etwa 1600 px neben dem Symbol, darunter klein unter dem Symbol. Den Platz gibt die Statuszeile ab.
  - B: Eigenes Symbol für die Stadt, etwa Tor oder Marktstand.
  - C: Kleine Holzschilder an den Gebäuden der Übersicht. Der Trainingsplatz hat solche Schilder an seinen Anlagen schon.
- **Empfehlung:** A und B vor 1.0, C nach Geschmack. **Aufwand:** klein.

### U3 – Alle Handlungen am Drachen liegen im Steckbrief unter der Sichtkante

- **Beleg** (*nachgestellt*): Zuwendung, Vergleichen, Futterplan, Ruhestand, Verkaufen und Vermitteln sind bei 1280 × 720, 1440 × 900 und 1920 × 1080 beim Öffnen unsichtbar. In Full HD liegt „Zuwendung“ 541 px unter der Kante. Die [Beobachtungen](../beobachtungen/oberflaeche-und-texte.md) führen bisher nur „Vermitteln“.
- **Vorschlag:** Zuwendung, Futterplan und Vergleichen in die feste Fußzeile, wie in fast allen anderen Fenstern. Ruhestand, Vermitteln und Verkaufen hinter einen Knopf „Abgeben …“ daneben. So stehen die endgültigen Schritte auch nicht mehr direkt neben den alltäglichen.
- **Aufwand:** klein.

### U4 – Das Menü ist als Rückfallweg lang, lückenhaft und teils falsch sortiert

- **Beleg:**
  - *Zu lang* (*nachgestellt*): 36 Einträge schon im neuen Spiel. Im ausgebauten Gestüt ist in Full HD beim Öffnen nur ein Drittel der Liste zu sehen (500 von 1.467 px); „Stadt“ mit Anschlagbrett und Händlerin steht ganz unten. Allein das Kontor hat 15 Einträge.
  - *Lücken* (*gelesen*): Werkbank, Ausflug, Expedition und die Drachen selbst fehlen. Die eigene Regel verlangt jede Funktion auch im Menü ([Raumansichten](../oberflaeche/raumansichten.md#leitbild), [ADR 0008](../entscheidungen/0008-begehbares-gestuet-raumansichten.md)).
  - *Falscher Ort* (*nachgestellt*): „Atelier der Malerin“ steht unter Übersicht, das Haus steht in der Stadt. „Jahreswertung“ steht unter Kontor, zu finden ist sie am Anschlagbrett.
  - *Doppelter Name:* „Truhe“ gibt es zweimal, einmal für Finanzen, einmal für Trophäen.
  - *Ungefragter Ortswechsel* (*nachgestellt*): Menü → Zuchtbuch aus dem Stall lässt einen nach dem Schließen im Kontor stehen. Mit Taste Z bleibt man im Stall.
  - *Tastaturhilfe* (*gelesen*): Taste 7 (Trainingsplatz) fehlt.
- **Vorschlag:**
  - Oben eine Zeile „Häufig“: Plan der Jahreszeit, Anschlagbrett, Paarungsbuch, Zuchtbuch, Baupläne, Post.
  - Darunter die Orte in der Reihenfolge der Leiste, das Fenster so hoch wie der Bildschirm erlaubt.
  - Neuer Abschnitt „Drachen“ mit allen eigenen Tieren; ein Klick öffnet den Steckbrief.
  - Atelier und Jahreswertung unter Stadt, dazu Werkbank und Ausflug. „Truhe“ wird zu „Finanzen“ und „Trophäentruhe“.
  - Einträge öffnen nur das Fenster, der Raum bleibt. Wer den Ort will, klickt auf die Überschrift.
  - Die Tastaturhilfe aus `NAVIGATION` erzeugen statt von Hand schreiben.
- **Aufwand:** klein bis mittel.

## Mittel

### U5 – Von der Wandkarte kann man den ersten Ausflug nicht beginnen

- **Beleg** (*nachgestellt*): Vor dem ersten Ausflug sind auf der Karte nur Gestüt und Stadt anklickbar. Das Ausflugsfenster bietet im selben Stand sechs Ziele an. Das Abenteuerbuch ist dann leer und verweist nur zurück auf die Wandkarte.
- **Vorschlag:** Ziele, die das Ausflugsfenster anbietet, stehen auch auf der Karte, blass und mit „noch nicht besucht“. Über Funde verrät das nichts. Im leeren Abenteuerbuch führt ein Knopf „Ausflug planen“ weiter.
- **Aufwand:** klein.

### U6 – Bauen ist schwer zu entdecken

- **Beleg** (*nachgestellt*): Der Bautisch liegt beim Betreten des Kontors in allen drei geprüften Größen außerhalb des Bilds (0–19 % sichtbar), ebenso die Tür ins Trophäenzimmer. Vom Stall, Bruthaus und Kontor führt im Normalfall kein Weg zum eigenen Ausbau; das Labor hat einen (*gelesen*).
- **Beachten:** Ein eigener Hinweis auf bezahlbare Ausbauten ist seit 2026-11-15 nicht gewollt. Der Vorschlag kommt ohne ihn aus.
- **Vorschlag:** Den Anfangsausschnitt des Kontors nach rechts rücken, sodass der Bautisch angeschnitten ist. Dazu wird das Titelschild eines Raums („Steinstall · 6 von 8 Boxen belegt“) anklickbar und öffnet dessen Ausbau-Fenster.
- **Aufwand:** klein.

### U7 – Kein Weg von einem Drachen zum nächsten

- **Beleg** (*gesehen, gelesen*): Box und Steckbrief haben kein Vor und Zurück. Für den nächsten Drachen geht man zurück in den Stall, schiebt das Panorama und wählt neu. In einem Stall mit acht Boxen liegen beim Betreten die ersten Boxen links außerhalb.
- **Vorschlag:** Pfeile „voriger / nächster Drache“ im Kopf des Steckbriefs und in der Box, in Boxenreihenfolge. Der Stall merkt sich den letzten Ausschnitt.
- **Aufwand:** klein bis mittel.

### U8 – Entwürfe gehen ohne Rückfrage verloren

- **Beleg** (*nachgestellt*): Neuer Futterplan, Name eingetragen, Klick daneben: Fenster zu, Entwurf weg, keine Meldung. Esc wirkt genauso.
- **Vorschlag:** Mit ungespeicherten Eingaben schließt der Klick daneben nicht. Esc fragt: „Entwurf verwerfen?“ Ein Schalter am Fenster genügt, zusammen mit U1.
- **Aufwand:** klein.

### U9 – Ausflüge verstecken sich hinter „Tage“

- **Beleg** (*nachgestellt*): Der Weg aus der Leiste lautet: Rauten → Plan der Jahreszeit → „Tage“ → „Ziel wählen“ → „Aufbrechen“. Das sind vier Klicks und drei gestapelte Fenster. „Tage“ sagt nicht, dass es dort zu Ausflug und Technik geht. In der Box führen Drache, Bürste, Ball und Sattel alle ins selbe Fenster.
- **Vorschlag:** Im Plan heißt der Knopf „Ausflug …“ und öffnet direkt die Zielwahl; „Technik …“ steht daneben. In der Box öffnet der Sattel gleich die Techniken. Der Ball bleibt bei der Zuwendung, weil er zwei Dinge anbietet.
- **Aufwand:** klein.

### U10 – Die Entscheidung über ein Ei steht unter der ganzen Tabelle

- **Beleg** (*nachgestellt*): „Selbst ausbrüten“ und „An einen Halter“ liegen in allen drei Größen unter der Sichtkante. Der Inhalt ist bei 1440 × 900 rund 1.400 px hoch, sichtbar sind 627.
- **Vorschlag:** Beide Knöpfe je Ei direkt unter das Bild im Kopf der Spalte, der beim Scrollen stehen bleibt.
- **Aufwand:** klein bis mittel.

### U11 – Browser-Zurück wechselt den Raum hinter dem Fenster

- **Beleg** (*nachgestellt*): Im Stall das Zuchtbuch geöffnet, dann Zurück im Browser: Das Zuchtbuch bleibt offen, dahinter liegt die Übersicht.
- **Vorschlag:** Zurück schließt zuerst das oberste Fenster, wie Esc. Nur bei laufendem Minispiel bleibt es ohne Wirkung.
- **Aufwand:** mittel.

### U12 – Das Tutorial ist leicht zu übersehen

- **Beleg** (*gesehen*): „Lehrjahr-Tutorial“ ist die letzte, leere Checkbox der Gründung. Die Begrüßung erwähnt es nicht. Freiwillig soll es bleiben, das ist entschieden.
- **Vorschlag:** Beim ersten Spiel zwei gleichwertige Antworten in der Begrüßung: „Mit Lehrjahr beginnen“ und „Allein loslegen“.
- **Aufwand:** klein.

## Niedrig

### U13 – Kleinigkeiten

| Befund | Beleg | Vorschlag |
|---|---|---|
| „Weiter?“ bietet „Jetzt antreten“ und „Trotzdem weiter“, aber kein „Abbrechen“; dafür bleibt nur × | nachgestellt | Knopf „Noch nicht“ ergänzen |
| Anschlagbrett: „Antreten“ und „Starts austragen“ beginnen dasselbe Minispiel | gelesen | Solange ein eigener Start offen ist, nur „Antreten“ zeigen |
| „+1“ ist ebenso rot wie „Weiter“ und erklärt sich erst beim Überfahren | gesehen | Leiser Knopf „1 Woche“ |
| Codex steht nur in der Fußzeile der Labortafel und im Menü | gelesen | Rechtes Bücherregal im Labor als Hotspot; es ist gemalt, aber ohne Funktion |
| Die leere Sonnenwiese ist auf der Übersicht nicht als Ort erkennbar | gesehen | Kleines Schild oder Gatter ab Beginn |
| Anschlagbrett mit 11 Info-Zeichen auf einer Seite, Steckbrief mit 12 | nachgestellt | Je Begriff eines, Alltagswörter ohne (eigene Regel in [Texte und Hilfen](../oberflaeche/texte-und-hilfen.md)) |
| Der Knopf „Schließen“ ist mal rot, mal zurückhaltend | gesehen | Rot nur für die Haupthandlung des Fensters |
| Steckbrief und Zuchtnotizbuch: Register zeigt nur Symbole | gesehen | Name des gewählten Abschnitts neben dem Symbol |
| Die leere Kinderstube füllt den ganzen Bildschirm | gesehen | Ohne Tiere schmales Fenster mit Weg zum Paarungsbuch |

## Wege zu den wichtigsten Funktionen

Klicks ab der Übersicht über Leiste und Räume; Schieben und Scrollen extra. Gezählt nach Code und Bildschirmfotos, nicht mit Testpersonen.

| Funktion | Weg | Klicks | Urteil |
|---|---|---|---|
| Zeit weiterlaufen lassen | Leiste | 1 | gut |
| Plan der Jahreszeit | Leiste | 1 | gut |
| Post | Leiste | 1 | gut |
| Zum Festtag anmelden | Stadt → Anschlagbrett → Anmelden | 3 | gut |
| Verpaaren | Bruthaus → Paarungsbuch → Verpaaren | 3 | gut |
| Gerät kaufen | Stadt → Feinmechaniker → Kaufen | 3 | gut |
| Gebäude ausbauen | Kontor → schieben → Bautisch → Ausbauen | 3 + schieben | versteckt (U6) |
| Deckkatalog | Stadt → Verbandshaus → Deckkatalog | 3 | plausibel |
| Codex | Labor → Labortafel → Codex | 3 | unerwarteter Ort (U13) |
| Drachen verkaufen | Stall → Namensschild → scrollen → Verkaufen → Ja | 4 + scrollen | versteckt (U3) |
| Ausflug | Leiste → Tage → Ziel wählen → Aufbrechen | 4 im Plan, 5 über die Box | zu tief (U9) |

## Was gut funktioniert und so bleiben sollte

- **Halt-Fenster:** Jeder Anlass hat einen Knopf, der an den richtigen Ort führt und sagt, was dort geschieht.
- **Statuszeile:** nennt beim Überfahren Ding und Handlung („Futtertrog – Futterplan ändern“) und sonst den nächsten Anlass.
- **Rückfrage vor „Weiter“:** nur bei wirklich offenen Entscheidungen.
- **Taste H** hebt alles Anklickbare hervor; jeder Hotspot ist auch mit Tab erreichbar.
- **Fensterstapel:** Mehrmaliges Wechseln zwischen Paarungsbuch und Deckkatalog blieb bei drei Fenstern und wuchs nicht weiter (*nachgestellt*).
- **Verbandshaus:** Vier Wege mit je einer Zeile Zustand, ein gutes Muster für andere Sammelfenster.

## Prüfumfang

- Gebaute App in Chromium; 10 Räume und rund 30 Fenster, meist im Vorführstand `ausgebaut`, dazu `start`, `zucht` und `trainingsplatz`.
- Sichtbarkeit von Hotspots und Knöpfen in 1280 × 720, 1440 × 900 und 1920 × 1080; alle Verweise zwischen Räumen und Fenstern im Code.

**Nicht geprüft:** echte Spieler, die Wächterhalle, ein spätes Spiel mit sehr vielen Drachen, Minispiele von innen, Touch und Telefon (nach 1.0), große Schrift, Vorlesesoftware, Firefox. Der Zettel „Nächstes Ziel“ (G8) war noch in Arbeit und fehlt hier.
