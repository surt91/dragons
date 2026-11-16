# 0025 – Werkbank und Expeditionen: Rezepte als Einzelstücke, Expeditionen als Tabelleneinträge, Abwesenheit über eine Abfrage

- Status: vorgeschlagen (Kern und App umgesetzt; die Richtung hat der Auftraggeber am 2026-11-15 im [Entwurf](../systeme/abenteuer.md) und im Gespräch vom 2026-11-16 entschieden, die Einzelheiten unter „Vorläufig, abzunehmen“ warten auf ihn)
- Datum: 2026-11-16
- Ergänzt: [ADR 0023](0023-trophaeenzimmer-im-kern.md) (besondere Fundstücke), [ADR 0024](0024-schatzsuchen-proben-abenteuerbuch.md) (Voraussetzungen, Abenteuerbuch, Karte)
- Betrifft: [Abenteuer](../systeme/abenteuer.md#werkbank), [Raumansichten](../oberflaeche/raumansichten.md) (Labor), [Roadmap](../roadmap.md) Phase 5 „Abenteuer im vollen Umfang“, Teil 3

## Kontext

Teil 3 verlangt eine Werkbank mit Esse im Labor und Expeditionen. Entschieden waren: Rezepte sind Einzelstücke ohne Rohstoff-Schleifen; Gegenstände sind Schlüssel, nie Leistungsboni; Expeditionen haben kein Minispiel, sondern Planung und einen Brief von unterwegs; der Drache ist in der Zeit weg; Scheitern ist möglich, aber nie endgültig; keine Verletzungen, keine Geldquelle. Offen war, wie ein Rezept und eine Expedition ohne neue Fallunterscheidung beschrieben werden, wie ein abwesender Drache an allen Stellen fehlt, die einen anwesenden annehmen, und wie Erfolg nachvollziehbar und deterministisch entschieden wird.

## Entscheidung

1. **Die Werkbank ist ein Gebäude** (`werkbank`, eine Stufe, beginnt ungebaut) mit der Voraussetzung „Werkstatt“ im Labor (`GebaeudeDef.braucht`). Gebaut wird sie am Bautisch wie die Anlagen.
2. **Ein Rezept ist ein Eintrag in `REZEPTE`:** Zutaten (der erste ist der Ausgangsgegenstand), Gold, Zeit (sofort oder bis zur nächsten Woche), Esse (ab welcher Odem-Kraft ein Drache sie heizt) und ein Ergebnis: ein Gegenstand des Gestüts oder ein Andenken im Hort des Drachen an der Esse (der Typ verlangt dafür die Esse). Jedes Rezept gibt es einmal; sichtbar ist es, sobald sein Ausgangsgegenstand da ist. Die Zutaten werden umgearbeitet und verschwinden aus der Ausrüstung; das ist die einzige Stelle, an der Gegenstände vergehen.
3. **Eine Expedition ist ein Eintrag in `EXPEDITIONEN`:** Region (Seite im Buch, Ort auf der Karte), Kette (`bekannt`, über die vorhandenen Voraussetzungen), Ausrüstung, Reiten, wählbare Dauer, Kosten, zählende Werte und Wesenszüge, Schwierigkeit, Briefe und Ergebnis. Erfolg bringt Gegenstände, ein Gerücht oder ein besonderes Fundstück; jede Rückkehr Bindung, Erschöpfung und einen Eintrag im Lebensbuch. Gelungen ist eine Expedition abgeschlossen.
4. **Abwesenheit ist eine Abfrage** (`unterwegs.ts`: `abwesenheitsGrund`, `istUnterwegs`, `unterwegs`). Der Drache bleibt in seinem Stall gemeldet (seine Box bleibt frei), aber Start, Verpaarung, Ausflug, Schwerpunkt, Technik, Übungslauf, Verkauf (`pruefeVerkauf`, neu), Vermittlung und Ruhestand fragen sie; der Wochenlauf trainiert ihn nicht und zählt ihn nicht als Gesellschaft oder Beschützer der anderen, er frisst aber weiter (Futterkosten, Stimmung aus dem Futterplan); seine Schwerpunkte werden beim Aufbruch frei. Je Expedition höchstens ein Drache, mehrere Expeditionen dürfen zugleich laufen.
5. **Erfolg wird bei der Rückkehr entschieden,** aus einem eigenen festen Zufallsstrom je Expedition und Versuch (Kern-Regel 7), mit einer Chance aus dem Mittel der zählenden Ausprägungen, passenden Wesenszügen, der gewählten Dauer und den früheren Versuchen (`EXPEDITION`). Vorher sieht der Spieler je Drache eine Einschätzung (leicht, machbar, schwer) und was hilft; die Zahlen bleiben verborgen wie bei den Proben.
6. **Briefe und Halt:** Zur Halbzeit schreibt die Kundschafterin einen Brief von unterwegs (`BriefArt` `unterwegs`), bei der Rückkehr einen mit dem Ergebnis in den Folgen (`rueckkehr`); die Rückkehr hält das Spiel an (`HaltArt` `rueckkehr`, Ort Post).
7. **Kein Versionssprung:** `stand.werkbank` und `stand.expeditionen` sind optional (fehlt = nichts gefertigt, niemand unterwegs); Gebäude, Gegenstände, Gerüchte, Fundstück, Brief-, Halt-, Ereignis- und Lebensbuch-Arten sind neue Aufzählungswerte; das neue Gebäude füllt das Laden auf.
8. **Das Labor wird ein Panorama:** Im gemalten Raum ist kein Platz; rechts schließt eine Werkecke an (Welt-x 1600 … 2300), in der die Werkbank als eigenes Bild steht.

## Vorläufig, abzunehmen

| Frage | Wahl | Begründung |
|---|---|---|
| Voraussetzung der Werkbank | Labor-Stufe „Werkstatt“, 400 Gold | die Werkstatt hieß schon „mit Werkbank“; zurückhaltend, kein neuer Zwang am Spielbeginn |
| Inhalte | drei Rezepte, drei Expeditionen, eine Szene hinter dem Schlüssel, sechs Gegenstände, zwei Gerüchte, ein Fundstück | Entwurf nennt zwei bis drei Rezepte und nur die Mechanik |
| Esse | Odem-Kraft 30 bzw. 20 | Gründer liegen ungefähr bei 5–30; Zucht und Training zählen |
| Erfolg | Mittel der Werte, +8 je passendem Wesenszug, +8 je Woche mehr, +10 je früherem Versuch, Chance 15–95 % | gute Drachen schaffen es meist sofort, schwache nach wenigen Versuchen |
| Erschöpfung | ab 0,5 kein Aufbruch; Rückkehr +0,15, umgekehrt +0,35 | „ein neuer Versuch später“ ohne Sperre in Wochen |
| Begleitung | Kundschafterin Merle schreibt die Briefe, ohne eigenes Personal-System | der Entwurf nennt einen Expeditionsleiter, der Auftraggeber den Drachen, der geht |
| Brief von unterwegs | ohne Entscheidung | das Briefsystem kennt keine Wahl im Brief |
| Mehrere zugleich | ja, je Expedition ein Drache | der Spieler entscheidet, wie viele er entbehrt |
| Ergebnis eines Andenkens | Hort des Drachen an der Esse | Entwurf: der Ring ist ein Andenken für den Hort |

## Konsequenzen

- Neue Rezepte und Expeditionen sind Daten. Tests prüfen Erreichbarkeit ohne Sackgasse aus jedem Stand, dass Gefertigtes immer etwas öffnet, dass Rezepte und Expeditionen keine Werte ändern und dass die Wettbewerbsaussicht mit und ohne alle Gegenstände gleich ist.
- Wer eine neue Stelle baut, an der ein Drache handelt, muss `abwesenheitsGrund` fragen; der Test „überall abwesend“ zählt die heutigen Stellen.
- Die Werkecke und die Werkbank sind Platzhalter, bis sie gemalt sind ([Räume und Bilder](../beobachtungen/raeume-und-bilder.md)).
- Das Horn eines uralten Wilddrachen bleibt dem langen Abenteuer vorbehalten (Trophäenzimmer-Entwurf); die Expedition zum Himmelsgletscher bringt ein eigenes Stück.
