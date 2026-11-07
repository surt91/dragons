# Beobachtungsliste

Alles, was beobachtet oder verbessert werden muss, an einer Stelle. Quellen sind Spieltests des Auftraggebers, Balancing-Proben, Berichte der Subagenten und eigene Durchsichten. Details zu Balancing-Zahlen stehen in [balancing.md](balancing.md), offene Designentscheidungen in [offene-fragen.md](offene-fragen.md).

**Status:**
- **offen:** muss gemacht werden
- **in Arbeit:** jemand ist dran
- **beobachten:** im Spieltest prüfen, ob es stört
- **erledigt:** mit Commit, wandert nach unten

**Pflege:** Jeder Spieltest-Befund und jeder offene Punkt aus einem Bericht wird hier eingetragen. Erledigte Punkte bekommen den Commit und wandern in den Abschnitt „Erledigt“.

## Spielgefühl und Balancing

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Wirtschaft nach dem Balancing knapper: ein mittlerer Spieler hat nach 3 Jahren etwa 1000 Gold statt 2000; Steinstall und Coaches rücken weit weg | Balancing-Probe v3 | beobachten | Preisgelder oder Ausbaupreise nachstellen |
| Leerer erster Sommer: im Sommer nur Regionalturniere ab Ruf 20, in Woche 12 liegt der Ruf im Schnitt bei 13 | Balancing-Probe v3 | beobachten | Dorffeste parallel zu den Sommerturnieren |
| Gründer starten als Außenseiter und werden erst um Woche 13 zu Podestkandidaten | Balancing-Probe v3 | beobachten | Gründer gepflegter starten lassen |
| Mit 3 Boxen werden fast alle Eier abgegeben; der Bestand wächst erst mit dem Fachwerkstall (meist im 2. Jahr) | Balancing-Probe v2 | beobachten | Fachwerkstall günstiger (etwa 1000) |
| Reichen 5 Tagewerke auch bei 8 Boxen, ohne zur Pflicht zu werden? | Konzept, Probe | beobachten | im Spieltest mit vollem Stall prüfen |
| Kalibrierung der Minispiele: simulierte Spielerprofile (p ≈ 0,3 / 0,55 / 0,85) gegen echtes Spiel abgleichen | Phase 3 | beobachten | Messwerte aus Spieltests |
| Erfahrung bringt in der besten Disziplin nach 2–3 Jahren etwa +5 % Basiswert | Balancing-Probe v2 | beobachten | – |
| Albino-Eier sind fast weiß: Das Lehrgen ist schon am Ei lesbar (gewollt als „Eier lesen“) | Kern-Bericht | beobachten | falls die Überraschung beim Schlupf fehlt: Albino nur leicht aufhellen |
| Ruf wirkt bis 100, Ligen nach Ruf fehlen noch | Balancing-Probe | offen | Phase 5 |

## Räume und Optik

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Drachen zu klein, vor allem auf dem Markt und in der Stallübersicht | Auftraggeber | in Arbeit | zentraler Drachenmaßstab, Funkendrache ≈ 500 px ([Raumansichten](oberflaeche/raumansichten.md#darstellung-der-drachen-im-raum)) |
| Steinstall: Boxen schmaler als ein Drache, Kopf und Schwanz verschwinden; Namensschild kollidiert mit dem Raumtitel | eigene Durchsicht | in Arbeit | Ställe mit breiten Boxen neu erzeugen |
| Fressender Drache steht im Gang statt in seiner Box | eigene Durchsicht | in Arbeit | Trog in bzw. vor der Box |
| Markt: angebotene Drachen winzig | Auftraggeber | in Arbeit | eigener Händlerhof als Nahansicht |
| Zettel am Anschlagbrett passen nicht zum Stil | Auftraggeber | in Arbeit | gemalte Aushänge |
| Tafel im Labor ist ein Fremdkörper und unnötig | Auftraggeber | in Arbeit | entfernen; Belegung steht im Raumtitel |
| Wochentafel im Stall von der App gezeichnet | eigene Durchsicht | in Arbeit | gemalte Schiefertafel oder gemalter Gegenstand |
| Bruthaus: Feuer und Thermometer flach gezeichnet | eigene Durchsicht | in Arbeit | gemalte Varianten nach Temperatur |
| Kontor: Poststapel und Kalender gezeichnet | Pipeline-Bericht | in Arbeit | gemalte Varianten |
| Nahansichten für Nest und Sonnenwiese fehlen (`box-nest`, `box-wiese`) | Pipeline-Bericht | in Arbeit | – |
| Startaussicht am Anschlagbrett anzeigen; „Nenngeld angeschrieben“ statt „Startgebühr“ | Kern-Bericht v3 | in Arbeit | – |
| Stil nicht ganz aus einem Guss: Hintergründe eher realistisch gemalt, Gebäude eher wie Spiel-Assets | Spike | beobachten | Stil-Satz nachschärfen, gemeinsame Farbangleichung |
| In-situ-Ausschnitte stoßen bei Figuren an Grenzen; Blutprobenkasten, Talentspäher und Messstand (Stufe 3) fallen auf das Sprite zurück | Pipeline-Bericht | beobachten | Masken verbessern oder bei Sprites bleiben |
| Sonnenwiese und Tor liegen als Sprites vor, die App hat dafür keine Logik; Box je Stall-Stufe nur im Export | Pipeline-Bericht | offen | – |
| Wo Winterbilder fehlen, gleicht nur ein CSS-Filter an | App-Bericht | offen | fehlende Winterfassungen erzeugen |
| Schnee- und Regenpartikel, Postbote als Figur fehlen | App-Bericht | offen | Phase 6 |
| Trainingsplatz und Personalhaus nur als Bauplätze; Ahnengalerie als Buch im Kontor | App-Bericht | offen | Phase 5 |

## Drachen-Darstellung

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Angelegte Flügel sind in kleinen Bildern nur ein schmaler Kamm | Darstellungs-Bericht | offen | – |
| Schlafender Lindwurm und Himmelsdrache wirken ausgestreckt statt eingerollt | Darstellungs-Bericht | offen | – |
| Beim Fressen drehen die Hörner mit dem Kopf nach vorn | Darstellungs-Bericht | offen | – |
| Marmorierung der Eier erinnert an Höhenlinien; das gemalte Ei wirkt glatter als die Drachen | Darstellungs-Bericht | offen | – |
| Lauf ohne Schwebephase; ein flügelloser Vierbeiner „fliegt“ mit Körperwelle | Darstellungs-Bericht | beobachten | – |
| Mähne wirkt wolkig; gemalter und prozeduraler Kamm überlappen; Schwanzspitze verdickt; Naht zwischen Flügel und Rücken | Phase 2/3 | offen | – |
| Eine Animations-Bildfolge kostet neun Zeichenpläne und Renderdurchgänge je Drache | Darstellungs-Bericht | beobachten | bei vielen Drachen im Raum messen |

## Technik und Pflege

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Ein JS-Chunk ist größer als 500 kB | App-Bericht | beobachten | Minispiele und Fenster nachladen |
| Minispiele im Holzfenster: bei kleinen Browserfenstern muss man scrollen | App-Bericht | offen | eigenes Bühnenlayout für Minispiele |
| Der Editor-Modus schreibt nichts selbst; die Ausgabe wird von Hand in die Raumdaten kopiert | App-Bericht | beobachten | Schreiben über einen Vite-Endpunkt im Entwicklungsbetrieb |
| Unter hoher Last kann der Kern-Test `drachenleben` das 5-s-Timeout reißen | Pipeline-Bericht | beobachten | Timeout erhöhen |
| `werkzeuge/raeume/raeume.py` rechnet noch mit 200 Einheiten je Meter; zwei Bruthaus-Fassungen im Export | Pipeline-Bericht | offen | aufräumen |
| Das Repository wächst durch Bilder (Spikes, Teile, Räume zusammen ~70 MB) | eigene Durchsicht | beobachten | ausgewählte Rohbilder notfalls auslagern (Git LFS) |
| Qwen-Image 2.1 ist nur nicht-kommerziell lizenziert | ADR 0005 | beobachten | vor einer kommerziellen Veröffentlichung neu erzeugen |

## Erledigt

| Punkt | Quelle | Commit |
|---|---|---|
| Weiße Seite beim Start ohne Fehlermeldung | Auftraggeber | 583ecea (Notfallanzeige) |
| Überlappende Laborgeräte übermalen einander | Auftraggeber | b2494e6 (Ebenenpaare, Überlappungsprüfung) |
| Laborgeräte ohne Schatten, falsche Perspektive | Auftraggeber | 0c1fd8e, b2494e6 |
| Schau zu leicht für Funkendrachen; Rennen ohne erkennbare Chance; Gönner-Falle bei 0 Gold; Ruf über 20 wirkungslos | Balancing-Probe v2 | 61182b6 |
| Zu viele Drachen und Eier; Oberfläche wie eine Tabellenkalkulation | Auftraggeber | ADR 0007/0008, 15bb7cd, 250355f |
| Drache im Rennen nicht animiert | Auftraggeber | b7fc6dc |
