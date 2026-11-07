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
| Drachen wirken kleiner als Menschen | Auftraggeber | in Arbeit | Weltbild „Drachen größer als Menschen“: Architektur in Drachenmaß, Menschen kleiner, Drachen moderat größer |
| Holzstall: Box 2 ist nur 601 px breit; ein Himmelsdrache (654 px) verschwindet an den Enden knapp hinter den Pfosten | Optik-Bericht | offen | Box verbreitern oder Maske anpassen |
| Steinstall aus zwei gleichen Hälften zusammengesetzt: Boxen 5–8 wiederholen 1–4, Halbtüren entfallen | Optik-Bericht | beobachten | eigene zweite Hälfte erzeugen |
| Händlerhof und Box auf der Sonnenwiese nur in einer Jahreszeit | Optik-Bericht | offen | Herbst- und Winterfassung per Bearbeitung |
| Kontor: Der Abreißkalender deckt den gemalten Monatskalender nur ab | Optik-Bericht | offen | Hintergrund ohne Kalender flicken |
| Anschlagbrett zeigt höchstens drei Aushänge; weitere Termine nur im Fenster | Optik-Bericht | beobachten | – |
| Pipeline: `app_liefern.py` ohne `--nur` kodiert alle App-Bilder aus verlustbehafteten Rohbildern neu | Optik-Bericht | beobachten | nur mit `--nur=…` liefern (steht im README); Rohbilder verlustfrei halten |
| Pipeline-Modell der Stadt zeigt noch die alten gemalten Zettel (Flicken erst bei der Lieferung) | Optik-Bericht | offen | Flicken in das Modell übernehmen |
| Stil nicht ganz aus einem Guss: Hintergründe eher realistisch gemalt, Gebäude eher wie Spiel-Assets | Spike | beobachten | Stil-Satz nachschärfen, gemeinsame Farbangleichung |
| In-situ-Ausschnitte stoßen bei Figuren an Grenzen; Blutprobenkasten, Talentspäher und Messstand (Stufe 3) fallen auf das Sprite zurück | Pipeline-Bericht | beobachten | Masken verbessern oder bei Sprites bleiben |
| Sonnenwiese und Tor liegen als Sprites vor, die App hat dafür keine Logik; Box je Stall-Stufe nur im Export | Pipeline-Bericht | offen | – |
| Wo Winterbilder fehlen, gleicht nur ein CSS-Filter an | App-Bericht | offen | fehlende Winterfassungen erzeugen |
| Schnee- und Regenpartikel, Postbote als Figur fehlen | App-Bericht | offen | Phase 6 |
| Trainingsplatz und Personalhaus nur als Bauplätze; Ahnengalerie als Buch im Kontor | App-Bericht | offen | Phase 5 |

## Drachen-Darstellung

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Wyvern sieht seltsam aus (flach, kurze Beine, gestreckter Schwanz); lange Drachen weniger geschwungen als in den Konzepten | Auftraggeber | in Arbeit | Haltungsprofile je Bauplan |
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
| Drachen zu klein (zentraler Drachenmaßstab, Funkendrache ≈ 500 px) | Auftraggeber bzw. Berichte | 1057d1c |
| Ställe mit zu schmalen Boxen; Namensschild kollidiert mit dem Raumtitel | Auftraggeber bzw. Berichte | 1057d1c |
| Fressender Drache steht im Gang | Auftraggeber bzw. Berichte | 1057d1c |
| Markt: angebotene Drachen winzig (neuer Händlerhof) | Auftraggeber bzw. Berichte | 1057d1c |
| Zettel am Anschlagbrett nicht im Stil (gemalte Aushänge) | Auftraggeber bzw. Berichte | 1057d1c |
| Tafel im Labor (entfernt) | Auftraggeber bzw. Berichte | 1057d1c |
| Wochentafel im Stall (gemalte Schiefertafel) | Auftraggeber bzw. Berichte | 1057d1c |
| Bruthaus: Feuer und Thermometer gemalt | Auftraggeber bzw. Berichte | 1057d1c |
| Kontor: Poststapel und Abreißkalender gemalt | Auftraggeber bzw. Berichte | 1057d1c |
| Nahansichten für Nest und Sonnenwiese | Auftraggeber bzw. Berichte | 1057d1c |
| Startaussicht am Anschlagbrett, „Nenngeld angeschrieben“ | Auftraggeber bzw. Berichte | 1057d1c |
