# 0029 – Der Himmelsdrache als fünfte Art

- Status: angenommen (vorläufige Wahlen vom Auftraggeber am 2026-12-07 abgenommen; im Spieltest der Regionalliga ansehen. Vorher: vorgezogen auf Entscheidung des Auftraggebers vom 2026-11-17; Zahlen, Namen und die Wahlen unter „Vorläufig, abzunehmen“ warten auf ihn)
- Datum: 2026-11-17
- Ergänzt: [ADR 0017](0017-lindwurm-als-vierte-art.md) (Muster: eine Liste, vollständige Tabellen, seltene Art, Gastgestüte), [ADR 0011](0011-zucht-mit-ertrag.md) (Idealstandard), [ADR 0027](0027-rivalen-mit-gesichtern.md) (Rivalen; Nachtrag dort)
- Betrifft: [Arten und Hybride](../systeme/arten-und-hybride.md), [Wettbewerbe](../systeme/wettbewerbe.md), [Roadmap](../roadmap.md)

## Kontext

Der Himmelsdrache stand im Genetik-Katalog (Gen-Cluster, Referenz-Aussehen, Kopf, Gelege, Grundpreis, Eiform) und in der Darstellung, aber nicht im Spiel; laut Roadmap kam er nach 1.0. Der Auftraggeber wünschte, einen der Wyvern-Züchter durch einen Himmelsdrachen-Züchter zu ersetzen, und entschied am 2026-11-17, die Art dafür jetzt spielbar zu machen („1a“). Welcher Rivale ihn züchtet (Ricarda Kaltfurt), hat die Hauptsitzung gewählt.

## Entscheidung

1. **`SPIEL_ARTEN` um den Himmelsdrachen erweitert**, hinten angehängt (die Reihenfolge der verbreiteten Arten bleibt). Jede Tabelle je Art hat einen bewusst gefüllten Eintrag; seither sind alle Arten des Genetik-Katalogs im Spiel.
2. **Seltene Art der höheren Ligen:** Händler und Deckkatalog führen ihn zusätzlich ab Ruf 40, mitten in der Regionalliga (der Lindwurm ab 25). Eigener Zufallsstrom je Art beim Händler wie beim Lindwurm. Preis über den vorhandenen Grundwert der Art (360 statt 300 beim Lindwurm) und `stellwerte`. Die Gründer bleiben Funkendrachen.
3. **Idealstandard** mit sieben Zuchtzielen: Grundton Flieder, Netzmuster (rezessiv), riesiges Muster, mittlerer Kontrast, feine Schnauze, kleiner Kopfkamm und **Opalschimmer**. Mähne, Quaste und Geweih bleiben Kennzeichen der Art (Körperbau, Hörner). Dafür gibt es ein neues Standardmerkmal **„Schillern“** (`IRI`, Z-gebunden: Weibchen zeigen ihr einziges Allel, Männchen den Mittelwert). Ein siebtes Ziel ohne neues Merkmal hätte einen glatten Rücken oder eine spitze Schwanzspitze verlangt, also gerade das genommen, was die Art schön macht. Im Wildbestand ist Opal jetzt 15 % statt 5 % häufig (Perlschimmer 80 %), damit die Spanne stimmt: Wildtiere erreichen 50 / 57 / 67 % Standardtreue (5 % / Median / 95 %), im Test ± 3 Punkte um 50 / 56 / 64 wie bei den anderen Arten.
4. **Rennen:** Er fliegt ohne Flügel (Bauplan `himmel`, `kannFliegen`) und startet im Flugrennen. Seine Werte stammen aus erzeugten Wildtieren (`NPC_ARTWERTE`): Ausdauer 51 (höchste aller Arten), Geschwindigkeit 37, Wendigkeit 33, Stärke 18 und Panzerung 22 (die schwächsten), Odem-Reichweite 47. Im Flugrennen liegt er auf der Langstrecke zwischen Funkendrache und Wyvern, auf Sprint und Bergpass etwa gleichauf mit dem Funkendrachen, immer hinter dem Wyvern. Im Zielschießen liegen ihm die Weitziele; sein Odem ist wie bei allen Arten ein Feuerball.
5. **Artklasse Himmelsdrache** an jedem Artklassen-Festtag; das Feld stellen acht **Gastgestüte von der Wolkenterrasse**. `teilnehmendeGestuete` nimmt je Klasse nur die Gastgestüte, deren Lieblingsart dort antritt; für Lindwurm und Bodenrennen ändert sich nichts (Langzeit-Probe byte-gleich). Aus ihnen kommen auch die Deckrüden der Art.
6. **Rivalin:** Zwinger Kaltfurt hat den Himmelsdrachen als Lieblingsart; Ricarda Kaltfurts Aushängeschild ist ein Himmelsdrache und fliegt in ihrer Disziplin, dem Rennen (Heimatliga Regional). Sie schickt ihn wie jede Lieblingsart mit `RIVALE_SCHWERPUNKT` in offene Klasse, Flugrennen und Zielschießen, auch in der Dorfliga.
7. **Felder:** In Flugrennen der Regional- und Königlichen Liga fliegen auch Himmelsdrachen anderer Rivalen (Gewicht 1 bzw. 1,5 neben Wyvern 3 bzw. 4); im Dorf nur Kaltfurts. Im Zielschießen und in der offenen Klasse schickt ihn nur Kaltfurt.
8. **Zucht:** Ohne Ritual kreuzt er sich mit keiner spielbaren Art: Wyvern (Distanz 5), Glut- und Funkendrache (6) sind zu fern; der Lindwurm ist nah (3), aber Erde und Wind sind ein Element-Gegensatz. Der Polarlichtdrache (× Funkendrache) bleibt bis zum Ritual gesperrt, der Sturmdrache bis zum Gezeitendrachen. Gelege meist ein Ei, wie beim Lindwurm (vorhandene Daten). Erbkrankheiten und Farbschläge nach Bestand.
9. **Spielstand:** Neue Aufzählungswerte, kein Versionssprung. Gespeicherte Ranglisten mit Kaltfurts Wyvern laden; sie zählen für die abgeleitete Bilanz als gewöhnliche Starter. Kaltfurts Aushängeschilder sind abgeleitet und heißen in laufenden Spielen ab sofort wie Himmelsdrachen (einer der Namen ändert sich: „Klingenschwinge“ wird „Wolkenklinge“); alte Briefe behalten ihren Text.

## Messung (Langzeit-Probe, 6 Seeds, 10 Jahre, sechs Profile)

- **Nur die Art in den Tabellen** (Händlerschwelle in der Messung unerreichbar): byte-gleich zu `main`, mit Funkendrachen und mit dem Lindwurm-Gestüt.
- **Mit Händler ab Ruf 40** (ohne Kaltfurt): die ersten Jahre gleich, danach Zufallsabweichungen durch verschobene Tiernummern, keine gerichtete Änderung.
- **Mit Kaltfurt und Feldern:** Die Spiele weichen ab dem ersten Jahr ab. Dorf-Siegquote der Jahre 1–2 je Profil höchstens 3 Punkte anders, Preisgeld und Ehrung je Jahr −5 bis +10 %, Ruf 60 und Regional-Podest im selben Bereich. Flugrennen der höheren Ligen werden etwas leichter (der Dritte im Regionalrennen im Mittel 2 %, im Königlichen 3 % langsamer, Sieger 1 %), weil Himmelsdrachen langsamer sind als die Wyvern, die sie teils ersetzen; Schau und Zielschießen bleiben gleich stark. Der simulierte Spieler startet deshalb öfter im Regionalrennen und gewinnt dort mehr Preisgeld. Nichts kippt. Einzelheiten in [balancing.md](../balancing.md#himmelsdrache-als-fünfte-art-2026-11-17).
- **Himmelsdrachen-Gestüt** (`--art himmelsdrache`, 8 Seeds): in der Mitte der Arten – Preisgeld und Ehrung 4401 Gold je Jahr (Glutdrache 3534, Funkendrache 4331, Lindwurm 5302, Wyvern 6475), Dorf-Siegquote der ersten zwei Jahre 41 %, Podest im Flugrennen Dorf / Regional / Königlich 96 / 87 / 75 %. Er verdient vor allem in der Schau und im Rennen; die Zucht kommt langsam voran (ein Ei je Gelege, keine Kreuzung ohne Ritual). Weder nutzlos noch übermächtig.

## Vorläufig, abzunehmen

| Frage | Wahl | Begründung |
|---|---|---|
| Rufschwelle | 40 | höher als der Lindwurm (25), noch vor der Königlichen Liga (60): eine Art der höheren Ligen, die man vorher schon bei Kaltfurt sieht |
| Idealstandard | Flieder, Netz, riesiges Muster, mittlerer Kontrast, feine Schnauze, kleiner Kamm, Opalschimmer | Schönheit als Stärke der Art; neues Merkmal „Schillern“ statt eines Ziels gegen Mähne oder Quaste |
| Opal im Wildbestand | 15 % (vorher 5 %) | damit das Zuchtziel in der Spanne von ADR 0011 liegt |
| Gastgestüte | acht von der Wolkenterrasse (Namen in `GAST_GESTUETE`) | wie beim Lindwurm; ihre Namen sind Vorschläge |
| Felder | Flugrennen Regional 1, Königlich 1,5; Dorf 0; Zielschießen 0 | „selten im Dorf“, Rennen der höheren Ligen |
| Rivalin | Ricarda Kaltfurt (Rennen, Regional) | von der Hauptsitzung gewählt; ihr Gestüt war Wyvern-Züchter mit Rennen als Disziplin |
| Beschreibung und Namensreihe Kaltfurt | „Als Einzige im Land züchtet sie Himmelsdrachen …“; „Wolkenklinge“ statt „Klingenschwinge“ | ein flügelloser Drache heißt nicht „Schwinge“ |

## Konsequenzen

- Eine sechste Art ist wieder eine Zeile in `SPIEL_ARTEN` und ein Eintrag je Tabelle. Arten des Verwandtschaftsbaums ohne Gen-Cluster (Frost-, Gezeitendrache) brauchen zuerst einen.
- Für den Kampf (Zweige `kampf-*`) verlangt der Compiler beim Zusammenführen: Kampfwerte des Himmelsdrachen in `NPC_ARTWERTE` (gemessen an Wildtieren: Konstitution 35, Mut 40, Aggression 25) und `kampfArten` je Liga. Der Bauplan `himmel` ist in den Kampfbewegungen schon vorgesehen.
- Habitat Wolkenterrasse und eigene Bilder der Art kommen mit den Habitaten nach 1.0.
