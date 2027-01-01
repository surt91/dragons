# 0056 – Szenario-Modus: vorgegebenes Gestüt, ein Ziel, eine Frist

- Status: angenommen (Feature aus dem Ideen-Pool, ursprünglich nach 1.0, am 2026-12-27 vorgezogen); Auswahl, Fristen, Belohnung und Texte abgenommen am 2026-12-28
- Datum: 2026-12-25
- Betrifft: Spielstart ([ADR 0031](0031-spielstart-gruendung-werkstatt-markt.md)), Pinnwand ([ADR 0030](0030-kontor-arbeitswand-pinnwand-aktenschrank.md)), mehrere Gestüte ([ADR 0050](0050-mehrere-gestuete.md)), Halte ([ADR 0013](0013-zeit-im-fluss-saisonkalender-und-halte.md))

## Kontext

Das freie Spiel gibt kein Ziel vor. Der Ideen-Pool wünscht vorgegebene Gestüte mit einem Ziel in N Jahren, als Einstieg und als Aufgabe für Fortgeschrittene. Seit ADR 0050 stehen Gestüte nebeneinander: Ein Szenario kann ein gewöhnliches Gestüt auf eigenem Platz sein.

## Entscheidung

1. **Ein Szenario ist ein Startweg** (`Gruendungsweg` `szenario`). Weltsamen, Gründer, Gold, Ruf und Gebäude stehen im Katalog, die Voreinstellung ist immer Normal. Name, Wappen, Kennzeichen und „Ohne Abschied“ wählt der Spieler wie sonst.
2. **Szenarien sind Daten** (`SZENARIEN` in `daten/szenarien.ts`). Ein neues mit einer vorhandenen Zielart ist ein Tabelleneintrag.
3. **Drei Zielarten**, alle allein aus dem Spielstand entscheidbar:
   - `zucht`: ein ausgewachsener Drache einer Art mit bestimmtem Aussehen (dieselben Merkmale wie bei Lieferaufträgen), auf dem Gestüt geschlüpft und noch dort. Gekaufte Drachen und Gründer zählen nicht. Ein Drache aus einem getauschten Ei zählt.
   - `bindung`: ein eigener Drache mit mindestens dieser Bindungsstufe.
   - `wettbewerb`: ein Platz in einer Liga und Disziplin.
4. **Entschieden wird am Ende jeder Woche**, ohne Zufall. Was in der letzten Woche der Frist gelingt, zählt noch. Der Ausgang ist endgültig, das Spiel hält einmal an und läuft dann als gewöhnliches Gestüt weiter.
5. **Belohnung ist nur ein Stern** mit dem Namen des Szenarios in der Liste „Deine Gestüte“. Kein Gold, kein Ruf.
6. **Nichts über Gene:** Ziel und Lage nennen nur Sichtbares. Dass die Gründer etwas verdeckt tragen, folgt schon daraus, dass das Ziel erreichbar ist; wer was trägt, muss man erforschen.
7. **Spielstand:** optionales Feld `szenario` mit Kennung und Ausgang; fehlt es, ist es ein gewöhnliches Spiel. Ziel und Frist kommen aus dem Katalog. Die Version bleibt 7. Ein Stand mit unbekanntem Szenario lädt nicht, deshalb bleiben Kennungen bestehen. Wer Ziel oder Frist im Katalog ändert, ändert auch laufende Szenarien.

## Lösbarkeit

`packages/kern/werkzeuge/szenarien.ts` spielt jedes Szenario mit dem simulierten Spieler nach allen Regeln (Futter, Geld, Boxen, Nester). Er züchtet gezielt, nutzt aber nur Aussehen, Zuchtnotizbuch, Geräte und Stammbaum. Gemessen über die Weltsamen 1–40 bei mittlerer Führung (p = 0,55), dazu mit dem festen Weltsamen des Szenarios:

| Szenario | Stufe | Ziel | Frist | Quote | Median | eigener Weltsamen |
|---|---|---|---|---|---|---|
| Erstes Vertrauen | leicht | Bindung „Verbunden“ | 1 Jahr | 40/40 | Woche 7 von 24 | Woche 8 |
| Die erste Schleife | leicht | Sieg in der Dorfschau | 1 Jahr | 40/40 | Woche 4 von 24 | Woche 5 |
| Das Schneekleid | leicht | Funkendrache, helles Kleid | 3 Jahre | 39/40 | Woche 12 von 72 | Woche 13 |
| Das Märchengeweih | mittel | Funkendrache, Geweih, glatter Rücken | 4 Jahre | 34/40 | Woche 61 von 96 | Woche 49 |
| Das Netz in der Glut | mittel | Glutdrache, Netzmuster, Keulenschwanz | 6 Jahre | 40/40 | Woche 61 von 144 | Woche 38 |
| Der Weiße Hirsch | schwer | Funkendrache, helles Kleid, Geweih, glatter Rücken | 8 Jahre | 28/40 | Woche 123 von 192 | Woche 62 |

Stand 2026-12-27, nach den Vorhaben der Jahreszeit ([ADR 0062](0062-vorhaben-der-jahreszeit.md)). Vorher lagen „Das Märchengeweih“ bei 39/40 und „Der Weiße Hirsch“ bei 35/40; dessen Weltsamen ist seither ein anderer.

**Nachmessung 2027-01-01** mit einer Brutdauer von einer Jahreszeit ([ADR 0012](0012-jedes-ei-erzaehlt.md)), kleine Stichprobe: Märchengeweih 11/12, Der Weiße Hirsch 9/12, Netz in der Glut 6/6, Schneekleid 6/6. Die Fristen bleiben. Der Weiße Hirsch hat wieder einen neuen Weltsamen (Erfolg in Woche 102); mit dem alten fand der simulierte Spieler in elf Jahren keine Lösung. Die Tabelle oben gilt für die alte Brutdauer.

Die Quoten sind keine Vorhersage für Menschen: Der simulierte Spieler weiß, dass die gesuchten Merkmale verdeckt vererbt werden, macht aber auch Fehler, die ein Mensch vermeidet. Die Tests prüfen für jedes Szenario, dass das Ziel am Anfang offen ist, dass jedes gesuchte Merkmal bei Nachkommen der Gründer auftritt und dass der simulierte Spieler es mit dem festen Weltsamen schafft.

Erste Entwürfe mit weniger Boxen, kleineren Gelegen und kürzerer Frist lagen bei den mittleren und schweren Zuchtzielen deutlich niedriger (zum Teil, weil auch der simulierte Spieler noch schlechter züchtete). Deshalb beginnen die mittleren und schweren Szenarien mit ausgebautem Stall und Gründern mit großen Gelegen.

## Abgenommen

- Die sechs Szenarien, ihre Stufen, Fristen, Namen und Texte.
- Der Stern als einzige Belohnung.
- „Die erste Schleife“ kann schon am ersten Festtag gelingen, „Erstes Vertrauen“ in der ersten Jahreszeit: gewollt leicht.
- Das Szenario ist beim Gründen der vierte Startweg, nicht der empfohlene.

## Verworfen

- *Szenario als Schalter über dem laufenden Gestüt:* Der feste Start wäre weg und mit ihm die geprüfte Lösbarkeit.
- *Ziel und Frist im Spielstand:* zwei Wahrheiten; der Katalog genügt.
- *Gold oder Ruf als Lohn:* Szenarien wären dann der beste Weg zu Geld.
- *Spielende bei verpasster Frist:* Das Gestüt bleibt spielbar, niemand verliert seine Drachen.

## Folgen

- Eine neue Zielart braucht einen Zweig in `zielErreicht` und `szenarioZielText` sowie eine Strategie in `werkzeuge/szenario-spieler.ts`; der Compiler nennt die Stellen.
- Ein neues Zuchtziel ist erst fertig, wenn seine Quote gemessen ist und in der Tabelle steht.
- Ein Szenario belegt einen der acht Plätze.
