# 0018 – Zielschießen als dritte Disziplin

- Status: angenommen (Inhalt vom Auftraggeber am 2026-11-15 als plausibel angenommen; im Kern umgesetzt), für die Wertung ergänzt durch [ADR 0021](0021-anschauliche-wertung.md)
- Datum: 2026-11-15
- Ergänzt: [ADR 0002](0002-minispiele-leistungskorridor-und-coaches.md) (Leistungskorridor, Coaches), [ADR 0013](0013-zeit-im-fluss-saisonkalender-und-halte.md) (Festtage, Jahreswertung), [ADR 0017](0017-lindwurm-als-vierte-art.md) (Arten und Klassen)
- Betrifft: [Wettbewerbe](../systeme/wettbewerbe.md#zielschießen), [Attribute](../systeme/attribute.md#bedeutung-für-wettbewerbe), [Roadmap](../roadmap.md) Phase 5 „4 Disziplinen“
- Vorarbeit: [Code-Review](../reviews/2026-11-14-code-review.md) F1, F2

## Kontext

Phase 5 verlangt vier Disziplinen; nach Schau und Rennen kommt das Zielschießen. Das Konzept legt fest: Basiswert aus Präzision, Odem-Reichweite, Odem-Kraft und Gelassenheit, Korridor mittel, Minispiel mit wackelndem Fadenkreuz, Wind und Aufladen. Offen waren der Platz im Festkalender, die Klassen, wie sich die Arten schlagen, die Techniken und was der Kern der App fürs Minispiel liefert.

Alle Attribute liefert der Kern schon aus den Genen: Präzision (Hauptgen, Nervenbahnen, Gehirn), Odem-Kraft und Odem-Reichweite (Hauptgene, Lungenvolumen, breiter Brustkorb, Odem-Drüse), Gelassenheit (Wesen), Wendigkeit und Ausdauer. Es war nichts Genetisches zu ergänzen.

Vorher war die Disziplin als Zweierfall verdrahtet. Die Vorarbeit (F1) hat daraus vollständige Tabellen gemacht; das Laden füllt die Erfahrung je Disziplin auf (F2). Das Zielschießen ist der erste Nutzer davon.

## Entscheidung

1. **Je Festtag und Liga ein Zielschießen** (`J1-W2-dorf-zielschiessen`), wie Schau und Rennen mit Startgebühr, Preisgeld, Pokalen, Meistertitel, Champion, Ruf-Regeln, Begegnungen und eigener Jahreswertung je Liga. Die Veranstaltungen heißen „Dorfschießen“, „Regionalschießen“, „Königliches Schießen“.
2. **Drei Zielbahnen** wechseln von Festtag zu Festtag wie die Strecken des Rennens: Scheiben (Präzision, Gelassenheit, etwas Wendigkeit), Weitziele (Odem-Reichweite) und Tonkrüge (Odem-Kraft). Jede Bahn gewichtet die sechs Werte anders (`ZIELBAHNEN`). So ist keine Art überall vorn.
3. **Keine Klassen.** Alle Arten schießen gegeneinander, auch der Lindwurm. Die Gelassenheit ist Wesen (genetisches Potenzial) und altert nicht; die übrigen Werte sind Ausprägungen wie im Rennen.
   - *Annahme:* Der Lindwurm ist im Zielschießen Außenseiter. Präzision und Reichweite sind seine schwächsten Werte, die Gelassenheit hilft ihm. In der Dorfliga kann er mithalten, weiter oben nur mit Zucht auf Präzision und Odem. Seine Stärken bleiben Bodenrennen und Artklasse.
4. **NPC-Felder** wie im Rennen: Werte der Art (`NPC_ARTWERTE`, jetzt eine Tabelle für Rennen und Zielschießen) mal Niveau der Liga. Das Niveau liegt über dem des Rennens, sonst hebt die dritte Disziplin die Siegquote der Gründer deutlich ([Balancing](../balancing.md#zielschießen-im-kern-2026-11-15)). Die Rivalen schicken oft ihre Lieblingsart, sonst nach Liga mehr Glut- und Funkendrachen. Lindwürmer schickt kein Rivale; Gastgestüte gibt es im Zielschießen nicht.
5. **Coach** ist der Schießmeister (ein Kandidat der Stufe 3). **Training** am Schießstand hebt Präzision, Odem-Kraft und Odem-Reichweite; der Startplan „Schießtraining“ füttert Kohle für den Odem. **Je Zielbahn eine Technik**: Atemruhe (Scheiben), Hoher Bogen (Weitziele), Volle Ladung (Tonkrüge).
   - *Annahme:* Keine Eigenheit wirkt eigens im Zielschießen (wie der Angeber in der Schau). Eine passende kommt mit dem vollständigen Katalog der Eigenheiten.
   - *Annahme:* Familie Moosgrund schreibt von Erfolgen im Zielschießen; bisher hatte sie keine Vorliebe.
6. **Minispiel, Kern-Seite:** `zielschiessAufgabe(stand, startId)` liefert für einen offenen Start Zielbahn, Ziele, Wind und die Führung des Drachen (Zittern und Tempo des Fadenkreuzes, Aufladezeit, Haltezeit, Reichweite, Schwenkzeit, Abdrift). Ziele und Wind sind je Spiel und Veranstaltung fest und für alle Starter gleich; die Windstärke folgt der Jahreszeit. Wie bei Schau und Rennen misst das Minispiel p relativ zum eigenen Drachen (ADR 0002). Die Stellwerte stehen in `ZIELSCHIESSEN`.
7. **Kein Versionssprung des Spielstands.** Die Form ändert sich nur durch neue Werte bestehender Aufzählungen; die Erfahrung im Zielschießen füllt das Laden mit 0 auf (`ergaenzeAufzaehlungen`).

## Konsequenzen

- Ein Festtag bietet je Liga eine Veranstaltung mehr. Das Nennungslimit (drei Starts je Festtag) bleibt; das Zielschießen verteilt die Starts eines Gestüts, es vermehrt sie nicht. Die Jahreswertung hat je Liga eine Tabelle mehr. Die Langzeit-Probe zeigt kaum eine Verschiebung von Geld und Ruf (höchstens 6 % mehr Preisgeld, Dorf-Siegquote 2–4 Punkte höher; [Balancing](../balancing.md#zielschießen-im-kern-2026-11-15)). Der simulierte Spieler startet selten im Zielschießen, ein Lindwurm-Gestüt fast nie.
- Die App braucht ein drittes Plakat am Anschlagbrett, das Minispiel, Bilder für Aushang und Pokal und die Techniken im Technikfenster. Bis dahin zeigt sie das Zielschießen nicht an.
- Eine vierte Disziplin (Kampf) meldet sich an jeder betroffenen Stelle mit einem Typfehler.
- Nachtrag 2026-11-15: In der App umgesetzt (Plakat, Minispiel, Techniken, Wertung, Personal, Katalog; Minispiel beschrieben in [Wettbewerbe](../systeme/wettbewerbe.md#zielschießen)). Auch die App führt die Disziplin als vollständige Tabellen. Pokal und Aushang sind bis zum gemalten Bild gezeichnet ([Beobachtungsliste](../beobachtungsliste.md#aus-dem-zielschießen-in-der-app-2026-11-15)).
- Nachtrag 2026-11-15 (erster Spieltest des Auftraggebers): „Ich verstehe das Zielschießen nicht … es heißt immer ‚daneben‘, auch wenn es so aussieht, als ob ich treffe.“ Ursache war kein Rechenfehler, sondern ein Bild, das etwas anderes zeigte als die Wertung: Alle Ziele standen zugleich und überdeckten sich oft (je nach Bahn ein Fünftel bis zwei Fünftel der Zielpaare), gewertet wurde aber nur gegen das Ziel, über dem ein kleiner Pfeil stand. Das Fadenkreuz zeigte die Hand, nicht den Einschlag; Wind und Abfall versetzten den Odem erst nach dem Loslassen. Ein knapper Fehlschuss flammte orange und größer als das Ziel auf, der Rußfleck war kaum zu sehen. Der Krug wurde als Kreis gewertet, gezeichnet ist er schmaler. Daneben zählte der Mauszeiger den Rand der Leinwand mit (gut 2 Pixel). Entschieden: **Was man sieht, ist, was gewertet wird.** Es steht nur das Ziel, das dran ist; das Fadenkreuz steht am Einschlag (Hand, Wind, Abfall), Vorschau und Feuerball folgen derselben Flugbahn, getroffen ist, was im gezeichneten Umriss liegt; die Rückmeldung nennt den Grund. Die Hand wackelt im Atemtakt, damit der ruhige Moment lesbar ist; das erste Ziel ist ein ruhiger Auftakt. Der saubere Bezug (p = 0,30) zielt jetzt mit der Hand auf die Mitte, ohne dem Kreuz zu folgen. Der Kern ist unverändert; NPC und Coaches spielen kein Minispiel, eine Langzeit-Probe war nicht nötig. Beschreibung in [Wettbewerbe](../systeme/wettbewerbe.md#zielschießen).
