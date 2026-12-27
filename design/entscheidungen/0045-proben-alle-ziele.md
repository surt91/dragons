# 0045 – Zielschieß-Proben „alle Ziele“: Mindest-Ring und begrenzte Schüsse statt Punktzahl

- Status: angenommen (Entscheidung des Auftraggebers am 2026-12-07); Stellwerte am 2026-12-26 abgenommen (Abnahmeliste, Block C)
- Datum: 2026-12-07
- Ändert: [ADR 0024](0024-schatzsuchen-proben-abenteuerbuch.md) (Schwelle aus einem Bezugsdrachen – gilt nicht mehr für Ranken und Laternen), [ADR 0032](0032-abenteuer-fuer-1-0-horn-bannstuecke-szenenbilder.md) (Laterne mit kaltem Licht: Probe Zielschießen)
- Betrifft: Ranken, Laternen und (Nachtrag) Firn; [Abenteuer](../systeme/abenteuer.md#proben), [Beobachtungen](../beobachtungen/wettbewerbe.md)

## Kontext

Die Zielschieß-Proben mit stehenden Zielen (Ranken im Burgkeller, Laternen im Leuchtturm) maßen sich bisher an einer Punktzahl: drei Ziele, je ein Schuss, Ringe 1–10 als Punkte, „Zu schlagen: N Punkte“ aus einem Bezugslauf (ADR 0024). Ein Treffer setzte die Ranke in Brand, egal mit welchem Ring – das Bild sagte „alles brennt“, die Wertung „zu wenig Punkte“. Am Ende stand zudem eine Sekunde lang „Geschafft!“, auch wenn die Probe misslang.

## Entscheidung

Auftraggeber am 2026-12-07: „es sollte keine punktzahl als ziel geben, sondern das ziel muss sein alle ranken zu verbrennen/laternen anzuzünden. das sollte ab bspw 5 punkte bei einem treffer passieren und der drache hat eine gewisse anzahl versuche. vielleicht 4. die anzahl der übrigen versuche muss irgendwie visualisiert werden. am besten sollte es beim zielschießen genauso dargestellt werden“

1. **Ziel ist, dass alle Ziele fallen.** Ein Ziel fällt bei einem Treffer ab dem **Mindest-Ring**; ein schwächerer Treffer sengt es nur an („zu schwach“), es bleibt stehen. Die Probe gelingt, wenn alle Ziele gefallen sind (Schwelle = Zahl der Ziele, Ergebnis = gefallene Ziele).
2. **Begrenzte Versuche:** vier Schüsse auf drei Ziele (`PROBEN_KULISSEN`, Wertung `ziele`). Die gemeinsame Zeit bleibt, je Schuss die Zeit eines Ziels (50 s): Ohne Uhr könnte man beliebig lange auf den ruhigen Moment warten, und die Probe bliebe im Fluss; die Schüsse sind die eigentliche Grenze.
3. **Die Schwierigkeit wirkt über den Mindest-Ring:** Ring 5 bei Schwierigkeit 40, je 15 Punkte ein Ring mehr oder weniger (`PROBE.ring`), dazu der Zuschlag der Probe – die Ranken behalten ihren Zuschlag als +1 Ring (bei Schwierigkeit 40 also Ring 6), die Laternen keinen. Der Nachlass früherer Versuche senkt die Schwierigkeit wie bisher.
4. **Allein** schießt ein simulierter Schütze mit der Führungsgüte des Assistenzmodus auf derselben Aufgabe; Einschätzung und Ausgang kommen aus demselben Lauf: „schwer“, wenn ein Ziel stehen bleibt, „leicht“, wenn ein Schuss übrig bleibt, sonst „machbar“.
5. **Anzeige wie im Zielschießen:** Das Schussbrett unten rechts hat so viele Plättchen wie Schüsse; leere Plättchen sind die übrigen Versuche, zu schwache Treffer sind orange. Oben steht, wie viele Ziele noch stehen. Die Einführung nennt den Auftrag statt „Zu schlagen“, die Schlussmeldung folgt dem Ausgang.

Die Firn-Probe (Tonkrüge, nacheinander) blieb zunächst bei Punkten; siehe Nachtrag.

## Folgen

- Messung 2026-12-07 (40 Seeds, Drache gleich stark wie die Schwierigkeit, Ranken mit Zuschlag): „mittel“ besteht bei Schwierigkeit 25/40/55 zu 73/60/65 %, „gut“ zu 95–98 %, „schwach“ zu 5–18 % (Test in `zielschiessen.test.ts`). Laternen (Schwierigkeit 36, Ring 5) etwa 75–80 % für „mittel“.
- Ein halbwüchsiger Drache (Entwicklung 0,3) schafft die Ranken allein nach einigen Versuchen (`abenteuer.test.ts`).
- Das Minispiel meldet `{ gefallen }`; ein Start lehnt diese Ausführung ab.

## Nachtrag 2026-12-07: Firn-Probe

Auftraggeber am 2026-12-07: „ok, dort geht es offenbar darum eis zu brechen. daher verstehe ich die krüge nicht. vermutlich sollte man besser auf die eisstücke schießen, die statisch und frei wählbar sind, ähnlich zu den anderen proben“

- „Den Firn schmelzen“ (Krater des gefallenen Sterns, vereistes Nest des steinernen Eis) folgt demselben Muster: drei Eisstücke liegen von Anfang an auf dem Firn, frei wählbar, vier Schüsse, alle müssen brechen. Stehende Ziele haben dafür eine **Stellung** (`STEHENDE_ZIELE`: `haengend` für Ranken und Laternen, `liegend` für den Firn); Proben stellen ihre Ziele immer stehend auf, die Tonkrüge bleiben dem Zielschießen der Festtage.
- **Windstill:** Der Odem fliegt nur kurz in die geschützte Kratermulde; Wind käme als zweite Schwierigkeit neben dem Mindest-Ring hinzu. Weder Wimpel noch Brüstung.
- **Zuschlag +1 Ring wie die Ranken:** Ohne Zuschlag bestünde „mittel“ bei Schwierigkeit 40 zu 85 % (so leicht sind auch die Laternen bei 40; bei ihrer Schwierigkeit 36 etwa 80 %). Messung (80 Seeds, Drache gleich stark): „mittel“ 71/63/69 % bei Schwierigkeit 25/40/55, bei 42 (steinernes Ei) 74 %; „gut“ 94–98 %, „schwach“ 5–28 %. Die Lage der Stücke ändert die Quote nicht.
- Bild: kantige Eisstücke mit blauem Kern füllen den Trefferkreis; ein Treffer ab dem Mindest-Ring lässt sie aufblitzen und bersten (Splitter, Dampf, Schmelzpfütze), ein zu schwacher hinterlässt einen Schmelzfleck mit Rissen (`eis.ts`, Prüfbilder `59m5`–`59m7`).

## Nachtrag 2026-12-07: Renn-Proben ohne Tore, Glocke als Bodenrennen (Taskliste Proben-Orte, P1)

Auftraggeber am 2026-12-07: „Fahnen weg“, „Glocke als Bodenrennen“.

- **Ohne Tore:** Renn-Proben (Schlucht, Brandung, Nebelschlucht) haben keine Tore und keine Torstrafe mehr, auch im Flug (Muster des Bodenrennens, [ADR 0044](0044-bodenrennen-ohne-tore.md)). Es zählt nur, ob der Drache in der Zeit durchkommt; die Ideallinie bleibt für Thermik und die Bezugsläufe. Schwelle und Lauf allein ändern sich dadurch nicht (die Bezugsläufe verpassten nie ein Tor); nur der selbst gespielte Lauf verliert keine Strafzeit mehr. Wettbewerbe behalten ihre Tore.
- **Rennklasse je Aufgabe:** Die Aufgabe einer Renn-Probe nennt ihre Rennklasse – `nachDrache` (Flieger fliegen, die anderen laufen) oder fest. „Durch die Nebelschlucht“ (`stumme-glocke`) ist ein Bodenrennen für jeden Drachen, auch für Wyvern und Himmelsdrachen: Die Glocke wird zu Fuß getragen. Das ist kein Wettbewerb, die Zulassung (`darfInRennklasse`) gilt hier nicht.
- **Langstrecke statt Bergpass:** Am Boden wiegt der Bergpass Stärke und Panzerung schwer; mit ihm schaffte bei Schwierigkeit 38 nur ein ausgewachsener Glutdrache die Probe allein, ausgewachsene Wyvern, Himmels- und Funkendrachen nicht einmal gut gespielt. Auf der Langstrecke (Ausdauer, Stärke, Tempo) gelingt sie ausgewachsenen Wyvern, Himmels- und Glutdrachen allein (vorher im Flug: Wyvern, Himmels- und Funkendrache); der Funkendrache braucht gute Führung.
- **Messung (80 Seeds, Drache gleich stark wie die Schwierigkeit, ohne Schrittmacher):** Die Testpiloten „gut“ und „mittel“ bestehen jede Renn-Probe zu 100 %, vorher mit Toren wie nachher ohne; „schwach“ im Flug 93–99 % (mit Toren) bzw. 100 % (ohne), am Boden Bergpass 60–70 %, Sprint 38–43 %. Renn-Proben sind damit deutlich leichter als die Schießproben („mittel“ 60–70 %); die Schwelle liegt beim sauberen Lauf ohne Sprint (`P_SAUBER`). Ein Schwellen-Zuschlag wie beim Zielschießen (P_SAUBER + 0,25) brächte „mittel“ auf 60–80 %, ließe aber einen gleich starken Drachen allein immer scheitern – offen, siehe [Beobachtungen](../beobachtungen/wettbewerbe.md).

## Nachtrag 2026-12-08: Renn-Proben etwas schwerer (Taskliste Proben-Orte, P7)

Auftraggeber am 2026-12-07: „Etwas schwerer“.

- **Schwellen-Zuschlag je Renn-Aufgabe** (`schwellenZuschlag` in `ProbenAufgabeDef`, `PROBEN_KULISSEN`): Die Schwelle ist der Bezugslauf bei `P_SAUBER` + Zuschlag, wie beim Zielschießen mit Mass `ergebnis`. Schlucht-Aufgabe (Schlucht, Kristallspalte, Windscharte; Bergpass) 0,19, Brandung und Hafenausfahrt (Sprint) 0,18, Nebelschlucht (Langstrecke am Boden) 0,18. Der Zuschlag bleibt unter `ASSISTENZ_P − P_SAUBER` (0,2): Ein Drache so stark wie die Schwierigkeit besteht allein noch, knapp („machbar“). Einschätzung und Ausgang allein rechnen mit derselben Schwelle.
- **Messung (160 Seeds, Drache gleich stark, Pilot „mittel“, ohne Schrittmacher; Test in `abenteuer.test.ts`):** vorher 100 % in jeder Renn-Probe. Nachher bei Schwierigkeit 38/40: Bergpass Flug 91/91 %, Boden 91/92 %; Sprint Flug 88/90 %, Boden 84/88 %; Langstrecke Boden 89/91 %. Bei 36 (nach einem Fehlversuch): Bergpass 93 %, Sprint 81–82 %, Langstrecke 89 %. „Schwach“ besteht kaum noch (0–5 %), „gut“ weiter 100 %. Bei 0,2 fiele der Sprint auf 68–77 %.
- **Horn-Abenteuer:** Funkel (Vorführstand `horn`) bestand die Windscharte bei 40 allein im zweiten Versuch (Schwierigkeit 36) mit 0,13 s Luft; mit Zuschlag besteht er allein erst bei 34, und weil der Nachlass auf 4 Punkte gedeckelt ist, nie bei 40. Die Windscharte hat deshalb Schwierigkeit 36 (erster Versuch misslingt, zweiter bei 32 gelingt). Offen, ob die Renn-Proben für etwas schwächere Drachen nun zu streng sind: [Beobachtungen](../beobachtungen/wettbewerbe.md).

## Nachtrag 2026-12-08: Flugproben nur mit einem Drachen, der fliegt (Taskliste Proben-Feinschliff, Q1)

Auftraggeber am 2026-12-08: Mit einem flugunfähigen Drachen sind fliegende Proben nicht startbar.

- **Feste Rennklasse statt `nachDrache`:** Schlucht-Aufgabe (Klamm, Kristallspalte, Windscharte) und Brandung (Brandung, Hafenausfahrt) haben `rennklasse: 'flug'`; Läufer laufen dort nicht mehr. Ob eine Probe Flug verlangt, folgt aus `RENNKLASSEN[rennklasse].flugfaehig`. Die Nebelschlucht bleibt ein Bodenrennen für jeden Drachen.
- **Sperre an der Wahl:** Kann der Drache des Ausflugs nicht fliegen (`kannFliegen`), ist die Wahl gesperrt und nennt den Grund (`probenSperre`, Feld `gesperrt` der Wahl, `pruefeAusflugswahl`). Die anderen Wahlen bleiben; die Kette wartet, bis man mit einem Flieger wiederkommt. Ein Test über alle Szenen mit Flugprobe prüft, dass jede eine andere, immer offene Wahl hat und die Flugwahl mit einem Flieger offen bleibt.

## Nachtrag 2026-12-08: Nebelschlucht ohne Sonnensteine (Taskliste Proben-Feinschliff, Q2)

Auftraggeber am 2026-12-08: „Es ist schließlich nebelig.“ Die Hilfe entfällt ersatzlos.

- **Hilfen als Daten je Strecke:** `Streckenhilfen` (`'mit' | 'ohne'`, Tabelle `STRECKENHILFEN`): Feld `hilfen` der Renn-Aufgabe (`ProbenAufgabeDef`) und des Rennformats (`RENNFORMAT`, Wettbewerbe immer `mit`), Argument von `erzeugeStrecke`, Feld `Strecke.hilfen`. Ohne Hilfen legt die Strecke keine Thermik bzw. Sonnensteine; Ideallinie und Gasse bleiben gleich, die Brocken dürfen dorthin, wo sonst der Sonnenstein frei bliebe. Spiel, Bezugsläufe (Schwelle), Einschätzung und Zeichnung lesen dieselbe Strecke; die App blendet die Anzeige „Sonnenstein“ ohne Hilfen aus. Nur die Nebelschlucht hat `hilfen: 'ohne'`.
- **Schwelle nachgestellt:** Zuschlag der Nebelschlucht 0,18 → 0,16. Messung (400 Seeds, Drache gleich stark wie die Schwierigkeit, Pilot „mittel“): mit Sonnensteinen und 0,18 bei 30/34/36/38/40 = 72/84/87/89/91 %; ohne bei 0,18 (200 Seeds) bei 30/34/38/42 = 21/61/95/99 % (bei 30 und 34 deutlich schwerer), bei 0,16 = 65/92/96/98/99 %. 0,15 hielte 30 bei 84 %, aber 40 läge über der Obergrenze des P7-Tests (98 %, Test mit 40 Seeds: 100 %). Allein bleibt es gleich: Ein gleich starker Drache besteht immer, einer mit einem Punkt weniger nie.
- **Folge:** Ohne Sonnensteine streut der Lauf weniger. Die Stufe ist steiler: Ein Drache einen Punkt unter der Schwierigkeit besteht selbst gespielt („mittel“) nur noch zu 1–4 % statt 15–65 %, bei 30 gleich stark etwas seltener (65 statt 72 %). Offen in den [Beobachtungen](../beobachtungen/wettbewerbe.md).
