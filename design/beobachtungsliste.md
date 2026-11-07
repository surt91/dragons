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
| Boxtür-Pose der Darstellung im Stall: Die App fragt sie schon an (`drachenbilder.ts`) und zeigt bis dahin den Porträt-Ausschnitt als Platzhalter; mit der echten Pose Lage, Halsausschnitt und Trog an der Tür im Bild prüfen | Stall-Bericht | in Arbeit | Darstellung liefert `pose: 'boxtuer'` mit `tuerkante` und `halsBreite` |
| Jungtiere sollen gerade so über die Tür schauen: Die App müsste die Türhöhe des erwachsenen Referenztiers übergeben (`tuerHoehe`); die Funktion ist in der Darstellung noch nicht exportiert | Stall-Bericht | offen | `tuerHoehe` aus `@drachen/darstellung` exportieren, in `stall.ts` für Jungtiere setzen |
| `REFERENZ_LAENGE` in `drachenmassstab.ts` muss nach den neuen Haltungsprofilen nachgemessen werden (der Test vergleicht mit der Geometrie; aufrechter Wyvern und geschwungene Leiber sind kürzer) | Stall-Bericht | offen | nach Abschluss der Haltungsprofile Werte aus `bauen(REFERENZ_AUSSEHEN[art]).bbox` übernehmen, Weltbild-Test prüfen |
| Freie Box ist nur am dunklen, leeren Türausschnitt zu erkennen (ohne Schild und Trog) | Stall-Bericht | beobachten | geschlossener oberer Türflügel als gemalte Ebene je Stufe |
| Tiere der Notunterbringung liegen im Gang vor den Türen und verdecken Rosetten und Tröge (Prüfung meldet „prüfen“, gewollt) | Stall-Bericht | beobachten | Strohlager weiter nach vorn, falls es stört |
| An einer Tür haben höchstens drei Rosetten Platz; weitere Titel nennt nur die Statuszeile | Stall-Bericht | beobachten | Rosettenbrett am Pfosten |
| Boxansichten (Box, Nest, Sonnenwiese) behalten ihre Bilder: Drachenmaß nur über die größeren Drachen und die Gegenstände (Sattel, Bürste) | Stall-Bericht | beobachten | falls sie zu klein wirken: neue Blockouts mit höherer Decke und Raufe in Drachenhöhe |
| Auf der Gestütsübersicht liegen die Ruheständler der Sonnenwiese im Kartenmaßstab (≈ 60 px) | Stall-Bericht | offen | wie in der Stadt keine winzigen Drachen: Wiese leer oder als Symbol, Drachen erst in der Nahansicht |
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
| Vierbeiner liegend: Kopf etwas tiefer als im Weltbild vorgesehen (0,46 statt 0,54 der Länge) | Darstellungs-Bericht (Profile) | beobachten | – |
| Liegender und schlafender Himmelsdrache wirkt raupenartig; echte überlappende Schleifen gehen mit dem 2D-Körperstreifen nicht | Darstellungs-Bericht (Profile) | beobachten | Tiefenordnung für Körperabschnitte |
| Liegender Wyvern: hoher Schwanzbogen, steiler Hals | Darstellungs-Bericht (Profile) | offen | – |
| Lindwurm mit Keule hebt im Schlaf die Spitze sichtbar vor dem Kopf | Darstellungs-Bericht (Profile) | offen | – |
| Jungtiere in der Boxtür-Pose schauen nur knapp über die Tür | Darstellungs-Bericht (Profile) | beobachten | gewollt („gerade so“); im Stall prüfen |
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
| Wyvern sieht seltsam aus; lange Drachen zu wenig geschwungen (Haltungsprofile je Bauplan) | Auftraggeber | 80b4122 |
| Unter Last reißt der statistische Kern-Test das Zeitlimit | Pipeline-Bericht | 80b4122 |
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
| Drachen wirken kleiner als Menschen: Weltbild „Drachen größer als Menschen“ – Funkendrache 560 px (Kopf ≈ 2 m), schwache Dämpfung (Glutdrache 792 px), Höhengrenze für den aufrechten Wyvern, Boxansicht 800 px, Menschen in Drachenräumen 244 px, Händlerhof mit Drachenscheune | Auftraggeber | Commit folgt |
| Stallübersicht neu: Boxen von vorn mit Halbtür, Kopf über der Tür (Platzhalter bis zur Boxtür-Pose), Namensschild, Rosetten und Trog an der Tür gemalt, freie Box leer, Notunterbringung mit gemaltem Warnschild; damit entfallen Box 2 im Holzstall und die doppelte Hälfte im Steinstall | Auftraggeber | Commit folgt |
| Namensschilder im Stall und in der Boxansicht als HTML statt gemalt | Konzept „alles auf der Bühne ist gemalt“ | Commit folgt |
