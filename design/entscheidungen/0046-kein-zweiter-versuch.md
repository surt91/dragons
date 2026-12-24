# 0046 – Ein begonnenes Minispiel zählt: kein zweiter Versuch

- Status: angenommen (Auftraggeber am 2026-12-23: „Minispiele sollten nicht wiederholbar sein“; die Einzelheiten hat er dem Agenten überlassen; dass Aufgeben wie schwaches Spiel zählt, am 2026-12-24 abgenommen)
- Datum: 2026-12-23
- Ändert: [ADR 0002](0002-minispiele-leistungskorridor-und-coaches.md) (Führungsgüte beim Abbruch), [ADR 0024](0024-schatzsuchen-proben-abenteuerbuch.md) (Ausstieg aus einer Probe)
- Betrifft: [Wettbewerbe](../systeme/wettbewerbe.md), [Abenteuer](../systeme/abenteuer.md#proben)

## Kontext

„Später antreten“ und „Zurück zur Wahl“ führten auch mitten im Lauf ohne Folgen hinaus, ebenso ein Neuladen der Seite. Danach begann derselbe Lauf mit demselben Zufall von vorn. Wer wollte, übte so lange, bis das Ergebnis passte ([Spiel-Review](../reviews/2026-12-23-spiel-review.md) F4).

## Entscheidung

1. **Der Lauf zählt, sobald die Spielbühne erscheint.** Der Kern merkt sich das im Spielstand (`treteAn` am Start, `beginneProbe` am Ausflug), deshalb hilft auch Neuladen nicht. Einführung und Vorbereitung davor bleiben folgenlos.
2. **Abbruch heißt „aufgegeben“.** Am Festtag zählt er wie schwaches Spiel (`AUFGEGEBEN_P`) und stärkt die Bindung nicht. Eine Probe ist misslungen; beim nächsten Ausflug darf man es wieder versuchen. Im Kampfturnier gilt das nur für die laufende Runde. Im K.-o.-Kampf eines Abenteuers schlägt sich der Drache wie im Turnier allein durch; sonst wäre Aufgeben der sichere Weg an der Blessur vorbei (Nachtrag 2026-12-24, [Prüfung](../reviews/2026-12-24-abenteuer-und-bilder.md) A1).
3. **Nach dem Antreten übernimmt das Personal nicht mehr.** Sonst wäre die Übergabe der neue Ausweg.
4. **Der Knopf im Lauf heißt „Aufgeben“** und fragt nach; das Spiel hält dafür an. Pause geht jederzeit.
5. **Ausgenommen:** der Übungslauf (dafür ist er da) und „Karte lesen“ (ohne Zeitdruck, vor dem Graben zeigt sich nichts).

## Verworfen

- *Wiederholung erlauben und es dazusagen:* nimmt dem Festtag die Spannung.
- *Abbruch als Lauf des Coachs werten:* mit einem guten Coach wäre der Abbruch bei schlechtem Verlauf die beste Wahl.

## Folgen

- Stürzt der Browser mitten im Lauf ab, zählt der Lauf als aufgegeben. Das ist hingenommen; schwaches Spiel ist kein letzter Platz.
- Neue Felder im Spielstand sind optional, ältere Stände laden weiter.
