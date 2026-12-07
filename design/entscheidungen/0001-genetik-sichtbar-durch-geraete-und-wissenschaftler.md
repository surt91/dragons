# 0001 – Genetik wird durch Geräte und Wissenschaftler sichtbar

- Status: angenommen
- Datum: 2026-11-06
- Geändert durch: [ADR 0037](0037-mechanik-entschlackung-vor-1-0.md) – was dort entschieden ist, gilt vor diesem ADR

## Kontext

Das Vererbungssystem ist das Herzstück des Spiels. Es soll für Tüftler tief und nachvollziehbar sein, ohne Einsteiger mit Genomtabellen zu erschlagen. Offen war, ob Gene und Wahrscheinlichkeiten im Spiel überhaupt angezeigt werden – und wenn ja, ab wann.

## Entscheidung

- Gene, exakte Werte und Wahrscheinlichkeiten werden **im Spiel tatsächlich angezeigt**.
- Sie werden **schrittweise freigeschaltet**: durch den Kauf eines **Geräts** (je eines pro Informationsbereich) oder das Einstellen eines **Wissenschaftlers** mit passendem Fachgebiet.
- Ohne Werkzeuge sieht der Spieler nur Aussehen, grobe Beschreibungen und Abstammung.
- Prognosen berücksichtigen nur Gene, die der Spieler bereits sehen kann.

Details: [Forschung und Wissen](../systeme/forschung-und-wissen.md)

## Konsequenzen

- Positiv: Der Ausbau des Labors ist selbst ein Fortschrittssystem; das Spiel wird mit der Zeit analytischer; Einsteiger werden nicht überfordert.
- Positiv: Gerät oder Wissenschaftler ist eine echte Entscheidung (Investition vs. laufende Kosten, Präzision vs. Interpretation).
- Aufwand: Jede Ansicht muss mit teilweise unbekannten Informationen umgehen können („?“-Zustände, Spannen statt Werte).
- Balancing: Preise und Reihenfolge der Freischaltungen bestimmen maßgeblich die Lernkurve.

## Ergänzung 2026-11-06 (nach dem Konzept-Review)

- **Es bleibt bei einem Gerät pro Informationsbereich.** Der Vorschlag aus dem [Konzept-Review](../reviews/2026-11-06-konzept-review.md), die Geräte zu Laborstufen zu bündeln, wird nicht umgesetzt.
- Gegen Fleißarbeit untersuchen Geräte jedes neue Tier **automatisch beim Zugang**; Kosten pro Untersuchung entfallen.
- Damit das Genetik-Puzzle schon ohne Geräte funktioniert, gibt es ein Lehrgen, Attribute in fünf Stufen und Testverpaarungen mit automatischer Schlussfolgerung ([Forschung und Wissen](../systeme/forschung-und-wissen.md)).

## Ergänzung 2026-11-11 (nach der Konzept-Überarbeitung)

Ergänzt durch [ADR 0012](0012-jedes-ei-erzaehlt.md) und [ADR 0014](0014-ein-selbst-gefuehrter-start-je-veranstaltung.md):

- **Geräte wirken schon am Ei:** Mit der Schierlampe zeigt jedes vorhandene Gerät seinen Bereich schon im Ei, damit der Spieler wählen kann, welches Ei er ausbrütet (ADR 0012).
- **Die Startaussicht folgt dieser Entscheidung:** Zahlen zum eigenen Drachen erst mit dem Messstand, Zahlen zu Gegnern nur aus früheren Begegnungen, die Tagesform der Gegner bleibt verborgen (ADR 0014).
- **Lehrgen und Vorschau** (Vorschlag 5 der [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md#zu-5--lehrgen-und-sichtbarkeit)): Das erste Lehrgen ist intermediär, Albino die zweite Lektion. Der Erbfolge-Abakus zeigt mögliche Kinder auch als Bild; die Vorschau gehört zum Gerät.
- **Unverändert:** ein Gerät je Informationsbereich, automatische Untersuchung ohne Kosten je Untersuchung, Prognosen nur aus Genen, die der Spieler sehen kann.
