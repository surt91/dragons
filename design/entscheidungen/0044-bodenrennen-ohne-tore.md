# 0044 – Bodenrennen ohne Tore: Linienwahl am Hang und Öffnung für Vierbeiner

- Status: angenommen (Entscheidung des Auftraggebers am 2026-12-06); Stellwerte und Bilder vorläufig, abzunehmen
- Datum: 2026-12-06
- Ändert / ergänzt: [ADR 0017](0017-lindwurm-als-vierte-art.md) (Bodenrennen), [ADR 0021](0021-anschauliche-wertung.md) (direkte Rennzeit-Wertung), [ADR 0022](0022-trainingsplatz-und-meistertechniken.md) (Meistertechniken), [ADR 0042](0042-echtes-rennen-im-feld.md) (Feldrennen zur Rennmeisterschaft)
- Grundlage: Taskliste Abnahme 1.0 (erledigt und gelöscht 2026-12-07), Task I2
- Betrifft: [Wettbewerbe](../systeme/wettbewerbe.md), [Beobachtungen](../beobachtungen/wettbewerbe.md)

## Kontext

Bislang teilt sich das Bodenrennen dieselbe Tor-Mechanik wie das Flugrennen (`rennlauf.ts` mit aufgeschichteten Felstoren und 1,5 s Torstrafe) und steht ausschließlich flugunfähigen Drachen (im Kern dem seltenen Lindwurm ab Ruf 25) offen. In der optischen Abnahme vom 2026-12-04 wirkten Tore am Geröllhang fremd; zudem sehen viele Spieler die Disziplin lange oder gar nicht.

## Entscheidung

1. **Eigene Mechanik: Linienwahl am Hang ohne Tore (Auftraggeber 2026-12-06):**
   - Das Bodenrennen verzichtet auf Tore und künstliche Tor-Strafzeiten. Jeder Fehler wirkt unmittelbar über das Tempo im Lauf (im Meisterschafts-Feldrennen ziehen Gegner im selben Moment sichtbar vorbei).
   - **Steuerung:** Identisch zum Flugrennen – freie, stufenlose Bewegung hangauf/hangab (`W/S`, `↑/↓` bzw. Maus/Touch) plus Schnellstoß (`Leertaste`).
   - **Vier Gelände-Elemente auf dem Felspfad:**
     - **Felsbrocken (Hindernis):** Ein Treffer löst einen kurzen Stolperer aus (Tempo bricht kurz ein, der Drache rutscht am Brocken vorbei – kein Feststecken, je Brocken höchstens einmal). Die Streckenerzeugung garantiert immer eine durchgängige brockenfreie Gasse. **Wendigkeit** bestimmt, wie flink der Drache ausweicht.
     - **Loses Geröll (Bremse):** Spürbarer Tempoverlust; **Panzerung** dämpft den Verlust.
     - **Feste Felsplatten (Bonus):** Glatter, fester Tritt mit leichtem Tempo-Plus; belohnt vorausschauendes Linienlesen.
     - **Sonnensteine (Energie):** Warme Platten wie bisher, laden Ausdauer/Energie auf und liegen teils abseits der schnellsten Felsplatten-Linie (bewusste Abwägung: schnelle Linie halten vs. Energie tanken).
   - **Streckenprofile (`sprint`, `langstrecke`, `bergpass`):** Steuern Dichte und Verteilung derselben vier Elemente – *Sprint* offener mit mehr Felsplatten, *Langstrecke* mit breiteren Geröllfeldern und taktischen Sonnensteinen, *Bergpass* mit dichten Brocken und schnellen Geröllwechseln.
   - **Formate & Proben:** Zeitrennen (mit Schrittmacher und Spur), Feldrennen der Rennmeisterschaft in Woche 11 (8 Starter ohne Schrittmacher/Spur, ADR 0042) und Abenteuer-Rennproben für Bodenläufer nutzen dieselbe Grundmechanik; die Gegner-Piloten und Bezugsläufe im Kern simulieren das Ausweichen um Brocken und die Linienwahl deterministisch („was man sieht, wird gewertet“).
   - **Auswertung:** Zeigt statt verpasster Tore passende Boden-Werte (z. B. gestreifte Brocken / saubere Linie, Zeit auf Felsplatten).

2. **Zulassung: Vierbeiner und flugunfähige Drachen (Auftraggeber 2026-12-06):**
   - Im Bodenrennen starten alle **Vierbeiner** sowie alle **flugunfähigen Drachen** – also **Lindwurm**, **Glutdrache**, **Funkendrache** und flugunfähige Hybriden.
   - **Wyvern** (Zweibeiner mit Flügelarmen, zudem bereits Spitze im Flugrennen) und **Himmelsdrachen** (schwebend) starten weiterhin nicht im Bodenrennen.
   - Die Prüfung erfolgt über den Bauplan/das Aussehen (`darfInRennklasse`), nicht hart über den Artnamen, sodass Hybriden logisch eingeordnet werden.
   - **Meistertechniken:** Vierbeiner, die in beiden Rennklassen starten dürfen, können künftig sowohl *Sogflug* (Flug) als auch *Langer Atem* (Boden) erlernen.

3. **Gegnerfelder mit Rivalen (Auftraggeber 2026-12-06):**
   - Im Bodenrennen treten ab der **Dorfliga** auch die Rivalen-Gestüte mit Glut- und Funkendrachen an (statt ausschließlich Lindwurm-Gastgestüten).
   - In der **Regionalliga** und **Königlichen Liga** mischen die Lindwurm-Gastgestüte stark im Feld mit und setzen insbesondere am Bergpass den Maßstab.

4. **Optik: direkt voll gemalt (Auftraggeber 2026-12-06):**
   - Das Bodenrennen erhält eine eigene gemalte Parallax-Kulisse für den Geröllhang (analog den kachelbaren Ebenen des Flugrennens) sowie gemalte, freigestellte Gelände-Sprites für Felsbrocken, Geröllfelder, feste Felsplatten und Sonnensteine (Erzeugung über eine Bildserver-Runde).

## Konsequenzen

- Das Bodenrennen erhält ein eigenständiges, geerdetes Spielgefühl, das Stärke, Panzerung, Ausdauer und Linienlesen spürbar macht, ohne neue Tasten zu verlangen.
- Spieler erleben das Bodenrennen bereits ab der ersten Saison mit Glut- oder Funkendrachen; Glutdrachen bekommen eine Rennklasse, in der ihre Stärke, Panzerung und hohe Masse-Schwelle zum Tragen kommen.
- Die Trennung `rennklasseVon` (genau eine Klasse je Drache) wird dort, wo Zulassung und Techniken geprüft werden, durch `darfInRennklasse` abgelöst; Abenteuer-Rennproben wählen weiterhin eindeutig nach Flugfähigkeit (oder Gelände).
- Für die Umsetzung ist eine Bildserver-Runde (Hang-Parallaxe + 4 Gelände-Sprites) sowie ein anschließender Balancing-Check (Langzeit-Probe) für die neuen Boden-Gegnerfelder einzuplanen.
