# 0024 – Schatzsuchen, Proben und Abenteuerbuch im Kern: Ketten aus Daten, Schwelle aus einem Bezugsdrachen, nichts Neues im Spielstand außer dem Gelesenen

- Status: angenommen (alle Wahlen unter „Vorläufig, abzunehmen“ vom Auftraggeber am 2026-12-07 abgenommen; was spätere ADRs ändern, gilt dort. Vorher: Kern umgesetzt; die Richtung hat der Auftraggeber am 2026-11-15 im [Entwurf](../systeme/abenteuer.md) entschieden, die Einzelheiten unter „Vorläufig, abzunehmen“ warten auf ihn)
- Datum: 2026-11-16
- Geändert durch: [ADR 0045](0045-proben-alle-ziele.md) (Ranken und Laternen: alle Ziele statt Schwelle), [ADR 0046](0046-kein-zweiter-versuch.md)
- Ergänzt: [ADR 0013](0013-zeit-im-fluss-saisonkalender-und-halte.md) (Ausflüge an besonderen Tagen), [ADR 0021](0021-anschauliche-wertung.md) (Bezugsläufe, Führungsgüte), [ADR 0023](0023-trophaeenzimmer-im-kern.md) (besondere Fundstücke)
- Betrifft: [Abenteuer](../systeme/abenteuer.md), [Trophäenzimmer](../systeme/trophaeenzimmer.md#vitrine), [Roadmap](../roadmap.md) Phase 5 „Abenteuer im vollen Umfang“, Teil 2

## Kontext

Der Entwurf verlangt Schatzsuchen über mehrere Ausflüge, Proben als kurze Minispiele, das neue Minispiel „Karte lesen“, ein Abenteuerbuch und die Karte im Kontor – ausdrücklich als „eine Form statt drei Systeme“: Alles bleibt ein Ausflug. Vorbereitet waren erlebte Szenen, Voraussetzungen und leere Listen für Gerüchte und Gegenstände. Offen war, wie eine Schatzsuche ohne neue Fallunterscheidung beschrieben wird, wie eine Probe die Werte des Drachen zählen lässt, obwohl die Minispiele die Führung am eigenen Drachen messen, und wie Scheitern wiederholbar bleibt, ohne dass ein Spieler stecken bleibt.

## Entscheidung

1. **Eine Schatzsuche ist ein Eintrag in `SCHATZSUCHEN`.** Gerücht, Schritte, Karte und Schatz stehen dort; die Szenen und ihre Kette von Voraussetzungen erzeugt der Kern daraus (`schatzsucheSzenen`). Der Ausflug kennt keinen Sonderfall außer dem Vorrang: Ein möglicher Schritt kommt am Ziel vor allen anderen Szenen.
2. **Proben sind Wahlen mit `probe` und einem zweiten Ergebnis `misslungen`,** das nie abschließt. Die Schwelle ist das Ergebnis eines Bezugsdrachen mit allen Werten gleich der Schwierigkeit bei einem sauberen Lauf auf derselben kurzen Aufgabe. Abgewählt läuft der Drache mit der Führungsgüte des Assistenzmodus. So zählen Werte und Führung, und die Wertungs-Stellwerte bleiben unberührt.
3. **Scheitern wird mit jedem Versuch leichter, ohne Speicher:** Der Versuch ist die Zahl der Male, die die Szene erlebt wurde. Proben senken die Schwierigkeit je Versuch bis zu einem Boden, „Karte lesen“ streicht je Versuch eine falsche Stelle. Ein Test prüft über die Daten, dass jede Schatzsuche aus jedem erreichbaren Stand abschließbar bleibt.
4. **„Karte lesen“ ist ein Rätsel ohne Zeitdruck** (Gelände, Landmarken, Hinweise in Worten), fest je Spiel und Schatzsuche; die Aufgabe für die App enthält den Schatz nicht.
5. **Abenteuerbuch und Karte sind Abfragen** auf denselben Stand (`zielLage`). Gespeichert wird nur, was der Spieler gesehen hat (`ausfluege.gelesen`), damit „neu“ stimmt.
6. **Kein Versionssprung:** Gerüchte und Gegenstände sind neue Aufzählungswerte, `gelesen` ist optional (Kern-Regel 5, Ausnahme).

## Vorläufig, abzunehmen

| Frage | Wahl | Begründung |
|---|---|---|
| Inhalte | vier Schatzsuchen, je ein Schatz jeder Seltenheit, acht Gerüchte, vier Händlerwaren, vier Kartenstücke | Entwurf nennt nur die Mechanik; die Vitrine soll alle Größen zeigen |
| Preise | 25–40 Gold je Gegenstand | Schlüssel, kein Geldgrab; zusammen 130 Gold |
| Vorrang der Schritte | absolut, auch wenn zuletzt erlebt | keine Würfelei für den, der vorbereitet kommt; wer nicht will, wählt „rasten“ |
| Grenze „eine Probe je Abenteuer“ | je Schatzsuche höchstens eine Probe in einer Disziplin, die Grabung zählt nicht | „Karte lesen“ ist der Kern der Schatzsuche |
| Schwierigkeit, Erleichterung | 40, −6 je Versuch, Boden 10 | ein durchschnittlicher erwachsener Drache schafft es allein nach ein bis zwei Versuchen, gut geführt sofort |
| Kurze Fassungen | Rennen: 14 s Bergpass; Zielschießen: drei Weitziele | Scheiben unterscheiden die Drachen in der kurzen Form kaum |
| Spürnase | Intelligenz ab 50: eine, ab 70: zwei Stellen | „ein kluger Drache findet …“ (Entwurf) |
| „Allein“ beim Karte lesen | Graben unter den passenden Stellen nach Zufall | so gut wie richtiges Lesen; das Spiel bleibt Rätsel, kein Vorteil durch Fleiß |
| Wohin ein Schatz kommt | ins Trophäenzimmer (Szene legt fest) | wie ADR 0023 |
| Neu im Buch | bis die Seite gelesen ist | wie die Post |

## Konsequenzen

- Neue Schatzsuchen sind Daten; Tests prüfen Erreichbarkeit, Kreisfreiheit, Texte und Seltenheiten.
- Die App braucht: viertes Buch, Karte im Kontor, Minispiel „Karte lesen“, Kulissen der Proben, Händlerware, Anzeige gesperrter Wahlen und fehlender Gegenstände (Arbeitsliste im Bericht und in den [Beobachtungen](../beobachtungen/drachenleben-und-abenteuer.md)).
- Ohne App-Teil entscheidet jede Probe „allein“ (`waehleImAusflug` ohne Ausführung); das Spiel bleibt spielbar.
- Wer ein Minispiel ändert, ändert die Schwellen der Proben mit; die Tests der Proben fangen grobe Verschiebungen.
