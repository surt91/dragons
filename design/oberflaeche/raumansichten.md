# Raumansichten: das begehbare Gestüt

Status: Entwurf · Grundsatzentscheidung: [ADR 0008](../entscheidungen/0008-begehbares-gestuet-raumansichten.md) · Technik: [ADR 0009](../entscheidungen/0009-technik-nach-neuausrichtung.md) · Grafik: [ADR 0005](../entscheidungen/0005-grafik-bemalte-teile.md), Optik seit 2026-11-13: [ADR 0015](../entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md) (Papiertheater in kolorierter Federzeichnung, [Umsetzung](../grafik/papiertheater-umsetzung.md)) · Spike: `prototypen/spikes/raumansicht/`

## Leitbild

Das Spiel präsentiert sich wie ein Management-Spiel der 90er. Man sieht keine Tabellen, sondern gemalte Orte. Man klickt auf Dinge, nicht auf Menüpunkte. Und man sieht, was man aufgebaut hat. Zwei Regeln gelten für jeden Raum:

1. **Was man besitzt, sieht man.**
   - Jedes Gerät, jede Person, jedes Futter, jeder Pokal, jede Ausbaustufe und jeder Drache hat eine sichtbare Darstellung.
   - Ein Feature ist erst fertig, wenn es im passenden Raum zu sehen ist. Im ersten Durchgang gilt die Regel auch mit einem Platzhalterbild als erfüllt (siehe [Bilder bis zur Stilentscheidung](#bilder-bis-zur-stilentscheidung)).
2. **Jede Funktion hat einen Ort.**
   - Den Futterplan öffnet man am Trog, die Bruttemperatur am Thermometer, und „Weiter“ drückt man am Wandkalender.
   - Jede Funktion ist zusätzlich über die Leiste, die Tastatur und das Menü erreichbar.

### Bilder bis zur Stilentscheidung

Entschieden vom Auftraggeber am 2026-11-11 nach der [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md#hinterfragte-grundsatzentscheidungen). Bisher machte die Regel „Was man besitzt, sieht man“ jeden neuen Inhalt zu einem Bildauftrag, und jedes Bild vor dem neuen Grafikstil aus Phase 6 würde zweimal bezahlt.

- **Der Feinschliff der Optik ruht**, bis der Langzeit-Slice spielbar ist.
- **Neue Inhalte dürfen im ersten Durchgang mit Platzhalterbild erscheinen**, zum Beispiel die neuen Laborgeräte ([ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md)) und die Ausflugsszenen ([Drachenleben](../systeme/drachenleben.md#ausflüge)). Drachen und ihre Porträts, auch in Briefen und im Zuchtbuch, kommen wie bisher aus dem Renderer. Die Regel „Was man besitzt, sieht man“ gilt damit als erfüllt.
- **Der endgültige Grafikstil wird entschieden, bevor weitere Raumbilder entstehen** ([Roadmap, Phase 6](../roadmap.md#phase-6--feinschliff-und-veröffentlichung)).

## Bildschirmaufbau

```
╔══════════════════════════════════════════════════════════════════╗
║                                                                  ║
║                    gemaltes Raumbild (Bühne)                     ║
║        Hintergrund · Requisiten · Figuren · Drachen · Hotspots   ║
║                                                                  ║
║            ┌─────────────── Fenster ───────────────┐             ║
║            │ Holz-/Pergamentrahmen, Inhalte wie     │             ║
║            │ Steckbrief, Futterplan, Stammbaum …    │             ║
║            └────────────────────────────────────────┘             ║
╠══════════════════════════════════════════════════════════════════╣
║ ◄ Übersicht │ „Futtertrog von Funkel – Futterplan ändern“ │ 1 240 G │ ║
║ ⌂ Stall  ✦ Brut  ⚗ Labor  ✉ Kontor  ⚑ Reisen │ Frühling, Woche 3, Jahr 2 ║
╚══════════════════════════════════════════════════════════════════╝
```

- **Bühne:**
  - logische Fläche 1600 × 900 (16:9), die als Ganzes in das Fenster skaliert wird
  - kein Bühnenrahmen (ADR 0015). Seit 2026-11-14 (`87755d9`, `98207b1`): Das Raumbild ist immer in voller Höhe zu sehen, nichts wird beschnitten. Breite Formate zeigen mehr vom Raum zur Seite: Panoramen mehr Breite, Räume ohne Panorama ihre Seitenreserve (seitlich erweiterte Bilder, Raumdaten `seitenreserve`), mittig und ohne Schiebepfeile. Die Schiebepfeile der Panoramen sind kleine Papierschilder wie die Blätterpfeile der Box, am linken und rechten Rand unten am Boden, unterhalb aller Köpfe und Schilder; der Blick gleitet, sobald der Zeiger den Rand erreicht, ein Klick oder Tippen schiebt ebenfalls. Restflächen füllt ein gezeichnetes Rankenornament (`--buehnenfuellung`)
  - alle Positionen sind Bühnenkoordinaten
- **Leiste unten:**
  - Zurück und Schnellnavigation zu den Orten, immer mit Namen: ab etwa 1600 px Breite neben dem Symbol, darunter klein darunter (Auftraggeber 2026-12-26). Den Platz gibt die Statuszeile ab; sie fasst zwei Zeilen
  - **Statuszeile**, die beim Überfahren benennt, was ein Klick tut. Einen Raumgruß gibt es nicht (Auftraggeber 2026-12-06); sonst zeigt sie nur, was gerade etwas sagt: Sperrgrund von „Weiter“, Meldung des Raums (Schonung, unterwegs), die offenen Entscheidungen des letzten Halts (das Fähnchen daneben ist nur noch Zeichen mit Zahl, Taste A) oder den nächsten Anlass aus dem Kern („Erntefest in 2 Wochen“). Ein Klick darauf führt dorthin.
  - Gold, Datum und Jahreszeit
  - Postsymbol mit Zahl der ungelesenen Briefe
  - Knopf „Weiter“ (dieselbe Funktion wie der Wandkalender): Die Zeit läuft bis zum nächsten Halt ([ADR 0013](../entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md)). Daneben steht schlicht „1 Woche“ für den Einzelschritt.
- **Fenster** öffnen sich über der Bühne. Der Raum bleibt abgedunkelt sichtbar. Fensterarten im Stil „Zuchtbuch“ ([Umsetzung, 5.3](../grafik/papiertheater-umsetzung.md#53-oberfläche)):
  - Buch für breite, zweispaltige Inhalte (Steckbrief, Zuchtbuch, Handbuch), mit Daumenregister am Seitenrand und sichtbarem Falz; jede Seite scrollt für sich
  - Blatt (liniertes Papier oder Karteikarte) für Listen, Formulare und schmale Fenster
  - Pergament für Urkunden, Briefe und Einladungen; Briefpapier nach dem Ton des Briefs
  - Zettel für Tooltips und Erklärungen
- **Dialoge** mit Figuren zeigen links ein Porträt (Händler, Rivale, Richterin, Personal) und rechts den Text mit Antwortmöglichkeiten.
- **Mauszeiger** je nach Ziel: Hand (benutzen), Lupe (ansehen), Pfeil bzw. Tür (Raum wechseln), Sanduhr (Zeit läuft).

## Navigation

```
                       Gestütsübersicht (Hub)
        ┌──────────┬──────────┬────┴─────┬──────────┬──────────┐
      Stall     Bruthaus    Labor     Kontor   Trainings-   Ahnen-
        │                                       platz      galerie
   Boxansicht                                      
   (je Drache)                    Tor ──► Reisekarte
                                  ┌──────────┼──────────┐
                              Stadt/Markt  Festplätze  Ausflugsziele
                                  │       (je Liga)
                      Händlerhof, Gesindebörse,
                       Anschlagbrett, Verbandshaus
```

## Gestütsübersicht

Ein gemaltes Bild des Anwesens in erhöhter Dreiviertel-Vogelperspektive.

| Element | Dynamik |
|---|---|
| Gebäude: Stall, Bruthaus, Labor, Kontor, Trainingsplatz, Ahnengalerie, Personalhaus | je in Ausbaustufe 1–3; nicht gebaute Gebäude erscheinen nicht, es gibt keine Bauplätze. Gebaut wird am Bautisch im Kontor (Entscheidung 2026-11-13); in Stall, Bruthaus, Labor und Kontor öffnet auch das Titelschild den Ausbau (Auftraggeber 2026-12-26) |
| Banner und Wappen | ab Stufe 3 Banner mit dem **Gestütswappen**; Farben und Symbol wählt der Spieler zu Beginn, umgesetzt wie bei den Drachen als eingefärbte Graustufen-Sprites |
| Sonnenwiese | Ruheständler liegen dort in der Sonne |
| Lieblingsdrache | Ein Drache mit Seelenband streift über das Gelände |
| Jahreszeit und Wetter | vier Varianten des Hintergrunds (Blüte, Sommer, Laub, Schnee); Regen und Schnee als Partikel |
| Post | ~~Briefkasten am Weg vor dem Kontor~~ – entfallen (Spieltest 2, Nr. 9): Briefe liegen im Kontor auf dem Schreibtisch, die Zahl der ungelesenen steht in Leiste und Statuszeile |
| Besucher | Postbote, Händlerkarren am Markttag, Rivale zu Besuch (noch nicht umgesetzt) |
| Personal | Figuren bei der Arbeit (Pfleger mit Schubkarre, Wissenschaftlerin am Laborfenster) |

## Raumkatalog

| Raum | Ausbau | Dynamisch sichtbar | Hotspots → Funktion |
|---|---|---|---|
| **Stall** | Holzstall 3 Boxen → Fachwerkstall 5 → Steinstall 8 | **Boxen von vorn mit Halbtür, der Drache streckt Hals und Kopf (im Profil) über die Tür** (Entscheidung 2026-11-08): wach mit Blick nach links oder rechts, dösend mit auf der Tür abgelegtem Kopf und geschlossenen Augen, fressend mit dem Kopf in der Raufe an der Tür; Jungdrachen schauen gerade so über die Tür. Etwa 4 Boxen je Bildschirm, der Steinstall ist ein kurzes Panorama. An der Tür: Namensschild, Rosetten der Titel, Raufe bzw. Trog mit dem Futter laut Plan; Pfleger im Gang. Den ganzen Drachen zeigt die Boxansicht. | Drache bzw. Tür → Boxansicht; Raufe → Futterplan; Schiefertafel → Plan der Jahreszeit; leere Box → Drachen einstellen |
| **Boxansicht** | – | der Drache groß, sein Hort, seine Stimmung; Bürste, Spielzeug, Leckerbissen, Sattel als Gegenstände | Gegenstände → Zuwendung (Schwerpunkte der Jahreszeit, besondere Tage), Sattel → Techniken; Namensschild → umbenennen, Pfeile daneben → voriger bzw. nächster Drache (Reihenfolge wie im Menü); Pergament → Steckbrief (Seiten Steckbrief, Laufbahn, Lebensbuch …, [ADR 0040](../entscheidungen/0040-erfahrungsstufen-und-laufbahn.md)) |
| **Bruthaus** | 2 → 4 → 6 Nester; Kinderstube mit 1 Platz, ab Stufe 3 mit 2 | **Panorama in Drachenmaß:** links der Brutbereich, rechts hinter einem Zaun die eingerichtete Kinderstube; man scrollt hinüber, einen klickbaren Durchgang gibt es bewusst nicht (Entscheidung 2026-11-14). Nester mit **Eiern in ihrer Schalenfarbe** (aus den Genen); Feuerbecken bzw. Ofen, dessen Flammen der eingestellten Temperatur folgen; Thermometer; Schierlampe, falls gekauft; Schlüpflinge im Nest; **Kinderstube** mit dem Jungtier, das dort bis zum Erwachsenwerden aufwächst | Ei → Ei-Fenster (Befund der Schierlampe und der Geräte am Ei, ausbrüten oder an einen Halter abgeben); Kinderstube → Jungtier, beim Erwachsenwerden die Entscheidung (behalten, vermitteln, verkaufen); Thermometer → Temperatur; Paarungsbuch → Verpaarung planen (eigene Tiere, Rückdeckung, Deckkatalog) |
| **Labor** | Kammer (6 Stellplätze) → Werkstatt (10) → Turmlabor (14); seit Teil 3 der Abenteuer ein Panorama mit der Werkecke rechts ([ADR 0025](../entscheidungen/0025-werkbank-und-expeditionen.md)) | **genau die gekauften Geräte** an ihren Stellplätzen; freie Plätze mit Staubumriss; **angestellte Wissenschaftler** an ihren Arbeitsplätzen; Belegung der Stellplätze im Raumtitel; in der Werkecke die **Werkbank mit Esse**, sobald gebaut (vorher ein Staubumriss an ihrem Platz) | Gerät → seine Ansicht (z. B. Pigmentprisma → Farbgene, Erbfolge-Abakus → Prognose); Wissenschaftler → Gespräch, Erklärung; Archivregal → Stammbaum; Bücherregal rechts → Codex; Werkbank → Fenster „Werkbank“ (ungebaut: zum Bau) |
| **Kontor** (Wohnhaus) | Stube → Arbeitszimmer → Bibliothek | Schreibtisch mit Poststapel (Höhe = ungelesene Briefe); **Arbeitswand** an der Stelle des früheren Schranks: **Pinnwand** mit den dringendsten Zetteln (höchstens sieben; Notizzettel, Zeitungsausschnitt, Brief; neue mit roter Nadel), darunter der **Aktenschrank** ([ADR 0030](../entscheidungen/0030-kontor-arbeitswand-pinnwand-aktenschrank.md); die Trophäen stehen nur im Trophäenzimmer); **Tür ins Trophäenzimmer** an der rechten Seitenwand; **Bautisch** mit den Bauplänen aller Gebäude (statt Bauschildern auf der Übersicht); Rosettenwand; Wandkarte; Bücherregal, das mit dem Codex wächst; **Zuchtbuch**; **Abenteuerbuch** links auf dem Schreibtisch unter der Wandkarte; **Standardtafel**; Fenster mit Jahreszeit | Kalender → „Weiter“, Festtage, Plan der Jahreszeit; Post → Briefe, Schlupfbriefe; Zuchtbuch → Zuchtbuch; Abenteuerbuch → Abenteuerbuch; Standardtafel → Idealstandard; Truhe → Finanzen; Wandkarte → Karte groß (bekannte Ziele, Klick ins Abenteuerbuch, Weg in die Stadt; ADR 0024); Regal → Codex, Zuchtnotizbuch; Pinnwand → Übersicht (Gruppen, jede Zeile zur Quelle); Aktenschrank → Dossiers der Rivalen; Tür → Trophäenzimmer |
| **Trainingsplatz** | je Disziplin eine Anlage, je 2 Stufen; erscheint auf der Übersicht erst mit der ersten Anlage | ein Panorama im Freien; **gebaute Anlagen** als eingesetzte Bildteile je Stufe (Präsentationsring, Flugparcours-Masten und Geröllhang, Schießstand; der Kampfring mit dem Kampf); Coaches an ihrer Anlage; Drachen beim Training laut ihrer Trainingswahl ([ADR 0039](../entscheidungen/0039-training-getrennt-vom-futter.md)) | Anlage → Übungslauf des Minispiels (Strecke bzw. Bahn wählen, ohne Lohn und ohne Gegnerfeld); Coach → Lehrauftrag für die Meistertechnik, Gespräch ([ADR 0022](../entscheidungen/0022-trainingsplatz-und-meistertechniken.md)) |
| **Trophäenzimmer** (hinter der Tür im Kontor) | wächst mit dem Kontor und wird epischer: je Stufe eigene Bilder der Abschnitte; Pokalschrank 4 × 2 → 4 × 3 → 5 × 4 Plätze (oberstes Fach doppelt hoch), Vitrine 4 × 2 → 5 × 3 → 6 × 4 Felder, 4 → 6 → 8 Rahmenplätze, 1 → 2 → 4 Ehrenplätze; ein Panorama aus Abschnitten (Eingang, Ehrenhalle, Vitrine, Erinnerungen), die nahtlos anschließen und angebaut werden können | **Trophäen und Fundstücke an ihrer Lage im Raster** in ihrer eigenen Größe (große Pokale doppelt so hoch, zwei Plätze breit, im obersten Fach), Stücke auf den Podesten der **Ehrenplätze**, **Erinnerungen in gleich großen Rahmen** (Bildnis aus dem Renderer in der lichten Weite, die übrigen Arten als Bild oder Form, Gedenktafel mit Trauerflor), verdiente Wandstücke; **leere Plätze sind nicht zu sehen**, sie erscheinen beim Zeigen und Ziehen | Stücke und Erinnerungen **im Raum ziehen** (Maus, Finger) oder antippen und einen Platz antippen; freien Platz antippen → Leiste mit dem Passenden; Truhe, Schubladenschrank → Leiste am rechten Rand (Liste → Fenster); über die Tastatur: Pokalschrank, Vitrine, Stück → Einräumen; Ehrenplatz, Truhe → Truhe; Schubladenschrank → Schubladenschrank; Erinnerung → groß mit Text; Wandstück → ansehen; Tür → Kontor ([ADR 0023](../entscheidungen/0023-trophaeenzimmer-im-kern.md), [ADR 0026](../entscheidungen/0026-trophaeenzimmer-abschnitte-ehrenplaetze.md), [Entwurf](../systeme/trophaeenzimmer.md)) |
| **Halle des Wächters** (hinter dem Tor im Trophäenzimmer) | – | sieben Steinsockel mit den gefundenen Bannstücken, nach dem Finale Grauschwinges Skelett ([ADR 0032](../entscheidungen/0032-abenteuer-fuer-1-0-horn-bannstuecke-szenenbilder.md)); das Tor erscheint mit dem ersten Bannstück | Sockel → Bannstück; „Zurück“ → Trophäenzimmer |
| **Ahnengalerie** | Kapelle → Halle | Porträts aller verabschiedeten Drachen, Rahmen nach Titeln | Porträt → Lebensbuch |
| **Personalhaus** (zurückgestellt, ADR 0022) | Kammer → Gesindehaus | Betten bzw. Plätze je angestellter Person | Person → Vertrag, Gehalt |
| **Stadt / Markt** | – (wächst mit dem Ruf) | Drachenhändlerin mit ihrem Gehege (auf der Übersicht leer); Futterstand mit Waren der Saison; Feinmechaniker mit Geräten im Schaufenster; Gesindebörse mit wartenden Bewerbern; Anschlagbrett mit Aufträgen und Turnierplakaten; Verbandshaus | Gehege, Händlerin → Händlerhof; Stand → Handel; Bewerber → Gespräch, einstellen; Anschlagbrett (gemalte Aushänge) → Aufträge, Nennungen, Startaussicht; Verbandshaus → Register, Standardtafel, Deckkatalog, Anerkennung (Farbschlag, später Schlag und Rasse) |
| **Händlerhof** | – | Gehege der Drachenhändlerin als Nahraum: **die angebotenen Drachen groß im Bild**, die Händlerin vor ihrer Scheune | Drache, Händlerin → Handel; Weg → zurück auf den Markt |
| **Festplatz** (je Liga) | Dorfwiese → Regionalarena → Königliche Arena | Tribünen, Fahnen, Plakate; Rivalen mit ihren Drachen | Meldestelle → Start, Wahl des selbst geführten Drachen; Tribüne → Ergebnisse, Jahreswertung |
| **Reisekarte** | – | gemalte Landkarte; erreichbare Ziele markiert; Jahreszeit | Ziel → Reise bzw. Ausflug |

### Neue Fenster aus der Konzept-Überarbeitung

Mit [ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md)–[0014](../entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md) kommen neue Fenster hinzu. Jedes hat einen Ort; im ersten Durchgang genügt dort ein [Platzhalterbild](#bilder-bis-zur-stilentscheidung).

| Fenster | Ort | Rahmen | Inhalt |
|---|---|---|---|
| **Standardtafel** | Verbandshaus und Kontor (als gemalte Tafel im Raum) | Pergament | der gezeichnete Idealdrache der Art mit den Merkmalen des Standards; Einträge anerkannter Farbschläge |
| **Zuchtbuch** | Kontor | Buch | Porträts und Stammbaum der Linie, Inzuchtkoeffizient, die zwölf Plätze für eingetragene Tiere bei Haltern |
| **Abenteuerbuch** | Kontor (Schreibtisch, Wandkarte), Menü, Taste E | Buch | links die bekannten Ausflugsziele mit „neu“ und die Ausrüstung, rechts die Seite des Ziels: Schatzsuchen mit Zustand, Gerüchten, Schritten, Funden, nächstem Schritt und Schatz, erlebte Szenen ([Abenteuer](../systeme/abenteuer.md#in-der-app-gebaut)) |
| **Pinnwand** | Kontor (Arbeitswand), Menü | Blatt | alles Laufende in Gruppen: Aufträge (angenommene Lieferaufträge, [ADR 0035](../entscheidungen/0035-lieferauftraege-und-deckanfragen.md)), Hinweise (Schatzsuchen, bekannte Expeditionen), Unterwegs, Nächster Festtag, Laufendes (Lehraufträge, Schlupf, Briefe mit Handlung), Nächstes Ziel (höchstens ein Zettel), Aus der Zeitung; jede Zeile öffnet ihre Quelle, Schließen führt zurück ([ADR 0030](../entscheidungen/0030-kontor-arbeitswand-pinnwand-aktenschrank.md)) |
| **Aktenschrank, Dossier** | Kontor (Arbeitswand), Menü; Dossier auch aus Rangliste, Anschlagbrett, Brief, Jahreswertung | Blatt | je begegnetem Rivalen eine Akte (Züchter, Aushängeschild, Bilanz), unbekannte als leere Mappe; das Dossier ist die frühere Rivalen-Karte |
| **Wandkarte** | Kontor | Pergament | die Gegend mit Gestüt und Stadt; alle Ausflugsziele, vor dem ersten Besuch blass mit Kreis, nur gehörte gestrichelt, gehobene Schätze mit Kreuz; Klick → Vorhaben am Ort (Ausflug, Spur, Expedition, Seite im Abenteuerbuch) |
| **Deckkatalog** | Verbandshaus | Buch | vier bis fünf fremde Deckrüden je Jahreszeit mit Aussehen, Zertifikaten und Deckgebühr |
| **Vergleich** | Steckbrief und Kinderstube | Blatt | zwei frei wählbare Drachen der Linie nebeneinander: Werte, Potenzial, Wesen und Zucht, Leben und Unterschiede der bekannten Gene |
| **Kinderstube** | Bruthaus | Holz | das Jungtier bis zum Erwachsenwerden; danach die Entscheidung: behalten, an einen Halter vermitteln oder verkaufen |
| **Schlupfbrief** | Post im Kontor | Brief | das Bild des Schlüpflings, sein Halter und sein Rufname; Eintragen ins Zuchtbuch |
| **Plan der Jahreszeit** | Wandkalender im Kontor; die einzelnen Schwerpunkte auch in der Boxansicht | Pergament | fünf Schwerpunkte und drei besondere Tage; öffnet sich beim Halt zu Beginn jeder Jahreszeit |
| **Startaussicht** | Anschlagbrett und Meldestelle | Pergament | Einschätzung in Worten, Gegner (Gestüt und Art), mit Messstand die eigenen Zahlen |

## Darstellung der Drachen im Raum

**Die Drachen sind die Hauptdarsteller.** Nach dem ersten Anspielen der Räume wirkten sie zu klein, vor allem auf dem Markt und in der Stallübersicht. Deshalb gilt:

- **Größe:**
  - In Nahräumen (Stall, Boxansicht, Händlerhof) nimmt ein erwachsener Funkendrache, die kleinste Art, etwa ein Drittel der Bühnenbreite ein, also rund 500 px Länge. In der Boxansicht ist er deutlich größer.
  - Größere Arten werden gedämpft vergrößert, höchstens auf etwa die halbe Bühnenbreite. Die Dämpfung richtet sich nach der Art (Referenzlänge des erwachsenen Tiers), nicht nach dem Individuum. So bleiben Wachstum und individuelle Größe sichtbar.
  - Menschen und Architektur behalten ihre Größe; die Drachen sind damit im Weltbild größer als bisher: ein Funkendrache etwa pferdegroß, ein Glutdrache deutlich größer.
- **Drachen sind größer als Menschen** (Nachtrag 2026-11-08). Man reitet sie auf Ausflügen, deshalb gilt dieses Weltbild:

  | | Länge | Kopfhöhe im Stand | Vergleich |
  |---|---|---|---|
  | Mensch | – | 1,8 m | – |
  | Funkendrache | ≈ 4 m | ≈ 2 m | pferdegroß, Kopf auf Augenhöhe |
  | Wyvern | ≈ 6 m | ≈ 3 m (aufrecht auf zwei Beinen) | deutlich größer als ein Mensch |
  | Glutdrache | ≈ 6–7 m | ≈ 3,5 m | wuchtig, Mensch reicht bis zur Schulter |
  | Lindwurm | ≈ 8–9 m | ≈ 2 m (Vorderkörper erhoben) | lang und massig |
  | Himmelsdrache | ≈ 10 m | ≈ 3 m | sehr lang, schwebend |

  - In Drachenräumen (Stall, Box, Händlerhof, Sonnenwiese) ist die Architektur auf Drachen ausgelegt: Boxen, Tore und Hallen haben Drachenmaß. Menschen wirken darin klein, etwa 220–250 px hoch.
  - Am Bildschirm wachsen die Drachen nur moderat (Funkendrache ≈ 560 px lang). Der Größeneindruck entsteht vor allem durch den Vergleich mit Menschen und Architektur.
  - Die Dämpfung großer Arten fällt schwächer aus, damit der Glutdrache sichtbar größer ist als der Funkendrache.
  - In Räumen ohne Drachen (Labor, Kontor, Stadt) bleibt der Menschenmaßstab wie bisher.
- **Räume folgen den Drachen:**
  - Boxen sind so breit, dass der größte Drache darin Platz hat. Mehr Boxen bedeuten ein längeres Panorama, nicht kleinere Drachen.
  - Auf Übersichtsbildern (Gestütsübersicht, Stadt) zeigen wir keine winzigen Drachen. Angebotene Drachen stehen in einer eigenen Nahansicht beim Händler (Händlerhof).
- **Alles auf der Bühne ist gemalt.** Die App zeichnet keine eigenen Grafiken in die Räume (keine Vektorflammen, Kreidetafeln oder Zettel aus CSS). Dinge, die von Werten abhängen, kommen als gemalte Varianten:
  - Feuer in mehreren Stärken, Thermometer mit gemaltem Gehäuse, Poststapel in Höhen, Aushänge am Anschlagbrett
  - Text steht nur auf gemalten Trägern und in passender Schrift.
  - Informationen, die keinen Ort im Raum brauchen (z. B. „6 von 8 Boxen belegt“), gehören in den Raumtitel oder die Statuszeile, nicht auf eine gemalte Tafel. Die Stellplätze des Labors stehen nur im Fenster „Labortafel“ (Auftraggeber 2026-12-27).
- **Umsetzung** (2026-11-07): ein zentraler Darstellungsmaßstab je Raumklasse in `packages/app/src/raeume/drachenmassstab.ts` – Länge des Referenztiers = Ziel · (L_Art / L_Funkendrache)^0,6, höchstens 800 px (Nahraum: Funkendrache 500 px, Glutdrache 610 px, Himmelsdrache 654 px; Boxansicht: Funkendrache 720 px). Die Ställe haben Boxöffnungen von 600–700 px (Holzstall 2933 px, Fachwerkstall 4516 px, Steinstall 6888 px breit); der Trog steht vorn in der Box, der fressende Drache dahinter.
- **Umsetzung** (2026-11-08, ersetzt die Werte darüber): Exponent 0,85, Obergrenzen 900 px Länge und 600 px Höhe (Nahraum: Funkendrache 560 px, Kopf ≈ 2 m; Glutdrache 792 px, Himmelsdrache 799 px; Boxansicht: Funkendrache 800 px, höchstens 660 px hoch, damit der aufrechte Wyvern unter die Decke passt). Menschen in Drachenräumen 244 px. Ställe von vorn mit etwa 400 px je Box (Holzstall 1598 px, Fachwerkstall 2498 px, Steinstall 3802 px), Trog, Namensschild und Rosetten an der Tür; Händlerhof mit Drachenscheune.
- **Nachtrag** (2026-11-11, neue Formen): Referenzlängen Lindwurm 511 und Himmelsdrache 597 Welteinheiten. Nahraum: Lindwurm ≈ 786 px, Himmelsdrache ≈ 897 px (knapp unter der Obergrenze); Boxansicht: Himmelsdrache ≈ 1282 px. An der Boxtür bleibt das Auge auch beim Fressen über der Türkante.


- **Boxtür-Pose für die Stallübersicht** (Entscheidung 2026-11-08): Hals steigt hinter der Türkante auf, der Kopf schaut im Profil über die Tür. Der Körper wird nicht gezeichnet, er steckt hinter der Tür. Varianten: wach, dösend (Kopf auf der Tür, Augen zu), fressend (Kopf gesenkt in der Raufe). Blick nach links oder rechts durch Spiegeln. Für die Platzierung liefert die Darstellung den Punkt, an dem der Hals die Türkante kreuzt. So bleiben die Boxen schmal, die Köpfe groß und die gemalten Teile der Seitenansicht nutzbar. Eine echte Frontalansicht mit zweiter Teilebibliothek und zweitem Rig wurde verworfen, weil der Aufwand hoch und die Konsistenz bei Mischlingen schwer zu halten ist.
- **Haltungsprofile je Bauplan** (Nachtrag 2026-11-08). Ein gemeinsames Skelett mit Zahlenparametern reicht nicht: Im Vergleich mit den Konzeptbildern (`prototypen/grafikproben/bilder/c-wyvern.jpg`, `a-himmelsdrache.png`, `c-lindwurm.jpg`) wirkten die langen Drachen flach. Jeder Bauplan bekommt deshalb ein eigenes Profil für Stand, Posen und Bewegung:
  - **Wyvern:** steht aufrecht auf zwei langen Vogelbeinen (Oberschenkel, Unterschenkel, Lauf). Der Rumpf ist um die Hüfte geneigt, der Hals S-förmig erhoben. Die Flügel werden wie Arme angelegt bzw. aufgestützt. Der Schwanz ist leicht angehoben und dient als Gegengewicht; am Ende rollt er sich ein.
  - **Himmelsdrache:** Der Leib ist in allen Posen in zwei bis drei Bögen gewellt, die Beine hängen. Liegend und schlafend bildet der Leib eingerollte S-Schleifen, kein gerader Strang. Seit 2026-11-11 grazil: schlanker Leib in drei Bögen, der Schwanz setzt die Bögen fort und läuft offen aus (er bleibt länger kräftig, statt im letzten Drittel zum Draht zu werden).
  - **Lindwurm:** schlängelt sich in S-Bögen am Boden, der Vorderkörper ist erhoben. Schlafend liegt er eingerollt. Seit 2026-11-11 länger und im Stand in zwei Bögen (Wahl des Auftraggebers), mit größerem Kopf, großen Rückenplatten, kräftigen Vorderbeinen und höher aufgerichteter Brust. Die Bogenhöhe ist an die Bogenbreite gebunden, damit sich der dicke Leib im Laufen nicht faltet.
  - **Schwanzende** (2026-11-11): Ohne Schwanzspitze läuft der Schwanz in eine runde Spitze aus. Das gemalte Schwanzstück vor einer Spitze reicht nur so weit zurück, wie der Schwanz gerade verläuft.
  - **Vierbeiner:** wie bisher, mit Schwanz in sanfter S-Form und optional eingerollter Spitze.
- **Drachen sind Papierfiguren** (ADR 0015, seit 2026-11-13): Gliederfiguren aus den Teilen im Papierstil (`packages/darstellung/src/figur/`), je Drache einmal gezeichnet und an den Gelenken bewegt. Die Bühne setzt ein Standbild in fester Stellung (Rahmen, Alphamaske, Schatten) und zeichnet darüber die laufende Bewegung der Pose Bild für Bild (Atmen, Fressen, Schlafen, Gehen, Fliegen); bei reduzierter Bewegung bleibt das Standbild. Das frühere Atmen per CSS entfällt. Fürs Fliegen gibt es eine zweite Figur aus der Flugpose.
  - **Posen:** stehend, liegend, schlafend, fressend, laufend, fliegend; im Stall die Boxtür-Pose (vorerst ein gerendertes Standbild)
  - **Maßstab nach Tiefe:** Drachen weiter hinten im Raum erscheinen kleiner
- **Eier:** eine eigene kleine Darstellung mit Grundform, Schalenfarbe und Muster aus den Genen. So lassen sich „Eier lesen“ ([Aufzucht](../systeme/aufzucht.md#brut)) und Schierlampe auch zeigen.
- **Porträts** für die Ahnengalerie und die Boxansicht: Kopf und Hals vergrößert, im Rahmen.

## Stilmittel der 90er und was wir besser machen

| Übernehmen | Vermeiden |
|---|---|
| gemalte, detailreiche Räume mit kleinen Animationsschleifen (Feuer, Kerzen, Staub, Blubbern) | Pixelsuche → eine Taste (und ein Knopf) hebt alle Hotspots hervor |
| Statuszeile, die beim Überfahren benennt, was ein Klick tut | lange Laufwege → Schnellnavigation in der Leiste, Tastenkürzel |
| Figuren mit Porträts, Briefe und Zeitungsmeldungen | unlesbare Schrift → moderne Schrift in Fenstern, skalierbar |
| Raumklang und Klickgeräusche je Raum | Hotspots nur für die Maus → per Tab erreichbar, Hotspot-Liste für Screenreader |
| Etiketten als Knöpfe, Stempel, Wachssiegel (Stil „Zuchtbuch“) | Bewegungsüberladung → Einstellung „Bewegung reduzieren“ |

Optionaler Spaß: ein **Retro-Filter** (reduzierte Palette, leichtes Dithering), standardmäßig aus ([Ideen-Pool](../ideen-pool.md)).

## Technischer Aufbau (Kurzfassung)

Siehe [ADR 0009](../entscheidungen/0009-technik-nach-neuausrichtung.md).

- **Raumbeschreibung als Daten**, etwa so:

  ```ts
  const LABOR: Raum = {
    hintergrund: { 1: 'labor-1', 2: 'labor-2', 3: 'labor-3' },     // je Ausbaustufe
    fenster: 'jahreszeit',                                          // Ausblick folgt der Jahreszeit
    anker: [
      { id: 'messstand', x: 412, y: 610, massstab: 1, ebene: 3, stufeAb: 1 },
      { id: 'pigmentprisma', x: 780, y: 540, massstab: 0.9, ebene: 2, stufeAb: 1 },
      // …
    ],
    hotspots: [{ id: 'tafel', polygon: [[1180, 140], [1460, 150], [1450, 360], [1175, 350]], aktion: 'prognose' }],
  };
  ```

- Svelte rendert die Ebenen reaktiv aus dem Spielstand. Requisiten haben weiche Kontaktschatten. Der Hit-Test nutzt die Alphamaske des Sprites bzw. ein Polygon. Die Datenstruktur des Spikes (`prototypen/spikes/raumansicht/raeume.js`) ist die Vorlage.
- **Asset-Werkzeug** `werkzeuge/raeume/`:
  - Prompts als Daten, Seeds, Kontaktbogen
  - Varianten (Ausbaustufe, Jahreszeit) per Bildbearbeitung mit Referenz, damit die Komposition erhalten bleibt

## Befunde aus dem Spike (2026-11-07)

Der [Spike](../../prototypen/spikes/raumansicht/README.md) hat Gestütsübersicht, Labor und Stall mit Qwen-Image 2.1 erzeugt. Sie passen sich live an den Spielzustand an: gekaufte Geräte, Ausbaustufen, Jahreszeiten, Drachen aus dem Renderer, Futter im Trog. Ergebnis: **Die Pipeline trägt das Konzept.** Daraus folgen diese Regeln:

- **Varianten immer als Bearbeitung der Basis:** Ausbaustufen (1 → 2 → 3) und Jahreszeiten (Sommer → Herbst, Winter) mit der vorigen Fassung als Referenz. So bleiben Identität und Perspektive erhalten; frei neu erzeugte Varianten driften.
  - Nur etwa 50–70 % der Bearbeitungen treffen, der Rest ist fast das Original. Diese Nieten sortiert ein automatischer Vergleich mit der Referenz aus.
- **Anker gehören zur Hintergrundvariante, nicht zum Raum:** Bearbeitete Innenräume verschieben Tische und Böden um bis zu etwa 20 px. Die Raumbeschreibung hält deshalb Anker je Ausbaustufe; bei Jahreszeiten (deckungsgleich) reicht ein Satz.
- **Prioritätsmasken** – einige Polygone je Raum, die Bildteile (z. B. Boxenpfosten) über die Drachen legen – lösen Verdeckungen billig.
- **Einheitlichkeit:** Kontaktschatten aus der Standfläche, leichte Farbangleichung der Sprites und ein Licht-Overlay je Raum sind nötig. Ohne sie wirken Drachen und Requisiten ausgeschnitten.
- **Breite Räume als Panorama:** Die Bühne darf breiter sein als 1600 px und scrollt dann seitlich (Stall Stufe 3 mit 8 Boxen). Proportionen lassen sich per Prompt kaum steuern; der nächste Versuch ist eine grobe Blockout-Skizze als Referenzbild.
- **Ein Maßstab für Drachen über alle Räume:** Der Spike musste den Drachen im Prachtstall kleiner skalieren als im Holzstall – das soll im Spiel nicht vorkommen. Jeder Hintergrund bekommt deshalb einen festen Weltmaßstab, an dem sich die Erzeugung ausrichtet.
- **Requisiten perspektivisch und mit Schatten einsetzen** (Nachauftrag zum Spike, Vergleich in `prototypen/spikes/raumansicht/bilder/vergleich-labor-stufe2.jpg`). Es gibt zwei Verfahren, die zusammen genutzt werden:
  - **Grundlage für alles: Sprites mit festem Kamera-Baustein.** Die Geräte werden gerade von vorn gemalt, nicht gedreht, mit einer Kamera, die etwa 25° nach unten blickt. Dazu kommen ein projizierter Schlagschatten aus dem Alphakanal und ein Kontaktschatten. Die Lichtrichtung ist ein Datum je Raum (im Labor fällt der Schatten nach vorn, im Stall nach hinten). Für diese Sprites gibt es keinen Mehraufwand je Stellplatz, Stufe oder Jahreszeit, und sie bleiben beweglich (Drachen, laufende Figuren, Tröge).
  - **Veredelung für feste Stellplätze: in situ gemalt.** Das Gerät wird per Bearbeitung direkt in den leeren Hintergrund gemalt, mit einem roten Zielrahmen für Ort und Größe (82 % Treffer). Danach werden die Bildverschiebung des Modells korrigiert und das Gerät samt Schatten über eine Differenzmaske als Ebene herausgelöst. Das sieht am besten aus, weil Perspektive, Licht und Kontakt vom Modell stammen. Jeder Ausschnitt gilt aber nur für einen Stellplatz auf einem Hintergrund. Dafür braucht es einen Nieten-Filter mit Maßstabsprüfung, eine kurze Sichtung und den automatischen Rückfall auf das Sprite. Sinnvoll ist das für Laborgeräte und Wissenschaftler an ihren festen Arbeitsplätzen.
- **Überlappungen müssen korrekt aussehen.**
  - Im Spike übermalte der In-situ-Ausschnitt des Messstands das Ei der Schierlampe dahinter mit leerem Tisch.
  - Deshalb besteht jede Requisite aus einem **Ebenenpaar**: das Objekt ohne Hintergrundpixel und ein Schatten, der multiplikativ abdunkelt. Gezeichnet wird nach der Standlinie, vorn vor hinten.
  - Die Pipeline prüft jedes Paar sich überlappender Stellplätze und erzeugt je Raum und Stufe ein Probebild für den ungünstigsten Fall, also mit allen Requisiten gleichzeitig. Lässt sich ein Paar nicht sauber darstellen, wird der Stellplatz verschoben oder fällt auf das Sprite zurück.
- **Anker-Editor:** Der Engpass ist Handarbeit, geschätzt 15–25 Stunden für alle Räume: Anker, Masken, Maßstab. Ein Editor-Modus der Bühne (Anker per Klick setzen, Masken und Hotspots als Polygone zeichnen, Raumbeschreibung schreiben) zahlt sich aus; Bauplätze und Tischflächen lassen sich teils per Farbsegmentierung vorbelegen.

## Asset-Bedarf (Schätzung für das Kern-1.0)

| Gruppe | Anzahl (grob) |
|---|---|
| Übersicht: Hintergrund × 4 Jahreszeiten, Gebäude 7 × 3 Stufen, Bauplätze, Banner | 30–40 |
| Innenräume: 9 Räume × 2–3 Stufen, Fensterausblicke × 4 Jahreszeiten | 30–40 |
| Requisiten: 14 Geräte, Tröge × 5 Futtersorten, Hort 6 Arten × 3 Größen, Pokale, Rosetten, Anlagen | 70–90 |
| Figuren: Wissenschaftler, Coaches, Pfleger, Händler, Rivalen, Richter (Figur + Porträt) | 50–70 |
| Fenster und Rahmen, Symbole der Leiste, Mauszeiger | 30–40 |
| Ausflugs- und Abschiedsszenen | 15–25 |
| **Summe** | **etwa 250–350** |

Bei 4–15 s je Bild ist die GPU-Zeit kein Thema; der Spike brauchte für 123 Erzeugungen rund 14 Minuten. Qwen liefert echtes Alpha, Freistellen entfällt. Den Aufwand machen Auswahl, Anker, Masken und Maßstab (siehe Befunde). Der Spike schätzt grob 200–250 ausgewählte Bilder.

## Umbau der bestehenden App

| Bisherige Seite | Wird zu |
|---|---|
| Gestüt (Drachenliste) | Gestütsübersicht + Stall |
| Drache (Steckbrief) | Boxansicht mit Steckbrief-Fenster (Steckbrief, Laufbahn, Lebensbuch) |
| Zucht (Verpaarung, Brut) | Bruthaus (Paarungsbuch, Nester, Thermometer) |
| Pläne | Fenster am Trog (Futterplan), Fenster „Training“ (Trainingstafel am Trainingsplatz) und Schiefertafel im Stall (Plan der Jahreszeit) |
| Wettbewerbe | Anschlagbrett in der Stadt bzw. Festplatz; Minispiele bleiben eigene Szenen |
| Markt | Stadt mit Ständen |
| Labor | Laborraum mit Geräten; Geräte-Fenster |
| Einstellungen | Menü (Zahnrad in der Leiste) |
