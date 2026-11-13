# 0007 – Wenige Drachen, tiefe Bindung

- Status: angenommen (Zahlen sind Startwerte für das Balancing)
- Datum: 2026-11-07
- Ergänzt: [ADR 0003](0003-zeitmodell.md) (Zuchtreife, Legepause, Lebensdauer)

## Kontext

Nach dem ersten Anspielen des Vertical Slice hält der Auftraggeber fest: Es sind zu viele Drachen und zu viele Eier. Fünf Gründer, Gelege mit 3–5 Eiern und Zuchtreife nach 14 Wochen machen das Spiel zur Verwaltung eines Bestands. Der einzelne Drache wird zur Nummer, die bald durch besseren Nachwuchs ersetzt wird. Auch die [Balancing-Befunde](../balancing.md) zeigten, dass schon das erste Gelege den Stall überfüllt.

Gewünscht ist das Gegenteil: wenige Drachen, mit denen sich der Spieler verbunden fühlt, und dafür mehr Spiel abseits der Zucht.

## Entscheidung

### Weniger Drachen

- **Stall:** Start mit **3 Boxen**, Ausbau auf 5 und 8 Boxen. Der normale Bestand liegt bei 3–8 Drachen.
- **Start:** ein Paar Funkendrachen (beide verdeckte Träger des Lehrgens Albino) und ihr erstes Ei in der Brutkammer. Der erste eigene Drache schlüpft also gleich zu Beginn, wird benannt und aufgezogen.
- **Ruheständler** brauchen keine Box. Sie leben auf der Sonnenwiese (Start: 2 Plätze, ausbaubar).

### Weniger Eier, jedes zählt

- **Gelegegröße 1–3 Eier.** Die Art gibt eine Basis vor (Funkendrache 2, Wyvern 2, Glutdrache 1–2, Lindwurm 1), das Gen `CLUTCH` verschiebt sie um höchstens ±1.
- **Legepause:** Nach einem Gelege legt ein Weibchen 12 Wochen lang nicht, also höchstens zweimal im Jahr.
- **Zuchtreife ab einem Jahr** (24 Wochen) statt mit dem Erwachsenwerden. Junge Erwachsene starten erst in Wettbewerben, bevor sie Eltern werden.
- **Eier müssen nicht ausgebrütet werden.** Mit der Schierlampe wählt man aus, welches Ei man ausbrütet. Die übrigen kann man verkaufen oder dem Verband überlassen.

### Länger leben

- Jugend wie bisher kurz (erwachsen nach etwa 14 Wochen), damit die Aufzucht eine dichte Bindungsphase bleibt.
- **Erwachsenenleben deutlich länger:**
  - Leistungshöhepunkt etwa im 2. bis 7. Lebensjahr.
  - „Alt“ beginnt erst mit **10–16 Jahren** (Gen `LIFE`); bisher waren es 4–8.
  - Das Lebensende liegt bei etwa 14–22 Jahren.
  - **Nachtrag 2026-11-13:** Alle Altersgrenzen sind verdoppelt (Höhepunkt bis zum 14. Lebensjahr, „Alt“ ab 20–32 Jahren, Lebensende etwa 28–44 Jahre). Begründung und Messung: [Balancing](../balancing.md#lange-drachenleben-2026-11-13).
- Bei geschätzt 45–75 Minuten echter Spielzeit pro Spieljahr begleitet ein Drache den Spieler über viele Spielstunden. Die Gründer gehen etwa zur Mitte einer Partie in den Ruhestand.

### Mehr Spiel abseits der Zucht

Ausgearbeitet in [Drachenleben](../systeme/drachenleben.md):

- **Persönlichkeit:** Eigenheiten und Vorlieben, die man nach und nach kennenlernt.
- **Bindung in Stufen** mit spürbarer Wirkung.
- **Persönliche Zuwendung** über Tagewerke des Züchters.
- **Laufbahn:** Erfahrung, Techniken, Titel und Lebensbuch.
- **Weiteres Drachenleben:** Hort, Ausflüge und Gesundheit.
- **Lebensende:** Alter, Abschied und Ahnengalerie.
- **Vermittlung:** Verkaufte Drachen leben weiter und schreiben Briefe.

## Konsequenzen

- Positiv: Jeder Drache ist ein Individuum mit Geschichte; Entscheidungen über Verpaarung, Ausbrüten und Abgabe wiegen schwerer.
- Positiv: weniger Verwaltung, kürzere Wochen trotz mehr Zuwendung pro Drache.
- Die Genetik bleibt in voller Tiefe erhalten. Weil die eigenen Stichproben klein sind, werden die Prognose-Werkzeuge wichtiger. Die Welt zeigt zusätzlich viele fremde Drachen: auf dem Markt, bei Rivalen, im Verbandsregister.
- Eine Generation dauert länger (etwa ein Spieljahr statt eines halben). Den Puzzle-Einstieg trägt weiterhin das Lehrgen: Schon das erste Ei kann ein Albino sein.
- **Seltene Ereignisse an die Nachkommenzahl anpassen.** Über eine Partie entstehen eher Dutzende als Hunderte Eier. Mutationsrate und Fixierungsrate der Hybrid-Elemente steigen deshalb ([Genetik](../systeme/genetik.md#mutationen-und-atavismen)).
- **Rasse-Anerkennung:** Registrierte Tiere aus der eigenen Zucht bei anderen Haltern zählen mit ([Arten und Hybride](../systeme/arten-und-hybride.md#von-der-kreuzung-zur-rasse)).
- **Wirtschaft:** Einnahmen kommen aus Leistung statt aus Masse – Preisgelder, Deckdienste, Aufträge, wenige gute Verkäufe ([Wirtschaft](../systeme/wirtschaft-und-progression.md)).
- **Umbau im Kern:** Die Zahlen und Regeln im Kern (`packages/kern/src/spiel`) müssen angepasst werden; dazu kommen neue Zustände für Bindung, Eigenheiten, Erfahrung und Hort ([Roadmap](../roadmap.md)).

## Ergänzung 2026-11-11 (nach der Konzept-Überarbeitung)

Ergänzt durch [ADR 0012](0012-jedes-ei-erzaehlt.md) und [ADR 0013](0013-zeit-im-fluss-saisonkalender-und-halte.md):

- **„Jedes Ei zählt“ wird eingelöst (ADR 0012):** Übrige Eier werden nicht mehr verkauft oder dem Verband überlassen, sondern gehen an benannte Halter und kommen als Schlupfbrief zurück. Die Auswahl am Ei nutzt alle Geräte. Dazu kommen ein Zuchtbuch mit zwölf Plätzen, Rückdeckung, fremde Deckdienste ab dem ersten Jahr und eine Kinderstube, die keine Box belegt.
- **Tagewerke werden zur Zuwendung je Jahreszeit (ADR 0013):** fünf Schwerpunkte, die jede Woche wirken, und drei besondere Tage je Jahreszeit.
- **Seltene Ereignisse** (Vorschlag 6 der [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md#zu-6--seltene-ereignisse-und-fehler-im-kern)): Die Anhebung kommt als Mutations-Ereignis je Ei; die Rate je Locus bleibt. Das erste Lehrgen ist intermediär, Albino die zweite Lektion.
- **Unverändert:** wenige Drachen zu Hause, 3, 5 und 8 Boxen, Gelege mit 1–3 Eiern, Legepause von zwölf Wochen, Zuchtreife nach einem Jahr. Die Lebensdauer bleibt vorerst und wird nach dem Umbau in echten Spielstunden gemessen.
