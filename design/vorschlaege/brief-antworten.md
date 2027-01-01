# Antworten auf Briefe: Merle fragt von unterwegs

Status: **zur Entscheidung** · Stand: 2027-01-01 · Anlass: Der Brief von unterwegs sollte eine Entscheidung enthalten ([Abenteuer](../systeme/abenteuer.md), vom Auftraggeber am 2026-12-06 für 1.0 vorgesehen), kommt aber ohne ([ADR 0025](../entscheidungen/0025-werkbank-und-expeditionen.md))

## Ausgangslage

- **Briefe mit Antwort gibt es schon:** Lieferauftrag, Deckanfrage und Besuch. Die Antwort steht nie im Brief selbst, sondern an der Sache, um die es geht (Auftrag, Anfrage); das Brieffenster zeigt dazu Knöpfe. Ein neues Briefsystem ist also nicht nötig.
- **Der Brief von unterwegs** kommt zur Halbzeit und erzählt nur. Er hält „Weiter“ nicht an, viele Spieler sehen ihn erst nach der Rückkehr.
- **Nach dem Aufbruch entscheidet der Spieler nichts mehr.** Ob es gelingt, steht mit Drache und Dauer fest; der Rest ist Zufall bei der Rückkehr.

## Vorschlag

Merle stellt zur Halbzeit eine Frage mit zwei Antworten. Wer nicht antwortet, bekommt die Reise wie geplant.

| Antwort | Was sie tut | Startwert | Für wen |
|---|---|---|---|
| **Lasst euch Zeit** | Rückkehr eine Woche später, gelingt eher | 1 Woche, +4 Punkte (Chance +10 %) | Drachen, für die es schwer wird |
| **Wagt es** | gelingt seltener, glänzt aber öfter | −4 Punkte, Anteil „glänzend“ 0,6 statt 0,35 | starke Drachen, Wildfang-Reisen |
| *keine Antwort* | bleibt beim Plan, wie heute | – | alle, die nicht gestört werden wollen |

Gerechnet mit der heutigen Formel (`EXPEDITION`), jeweils „gelingt / davon glänzend“ als Chance der ganzen Reise:

| Chance beim Aufbruch | wie geplant | Zeit lassen | wagen |
|---|---|---|---|
| 40 % | 40 / 14 % | 50 / 18 % | 30 / 18 % |
| 60 % | 60 / 21 % | 70 / 25 % | 50 / 30 % |
| 80 % | 80 / 28 % | 90 / 32 % | 70 / 42 % |
| 95 % | 95 / 33 % | 95 / 33 % | 85 / 51 % |

- Die zusätzliche Woche zählt halb so viel wie eine von Anfang an geplante (`jeWocheMehr`). Sonst wäre es immer klüger, kurz zu planen und später zu verlängern.
- „Wagt es“ lohnt sich vor allem auf Wildfang-Reisen: Ein glänzender Ausgang bringt dort ein seltenes Allel mehr. Misslingt sie, sind Reisekosten und Wochen verloren. Das ist die eigentliche Abwägung.
- Kein Gold, keine neue Währung, kein Minispiel.

## Ablauf für den Spieler

1. Zur Halbzeit hält „Weiter“ an: „Merle fragt, wie es weitergehen soll.“ Der Halt führt zum Brief.
2. Unter dem Brief stehen zwei gleichwertige Knöpfe mit den Worten der Reise (Tabelle unten) und darunter je eine Folgenzeile: „Eine Woche länger, gelingt eher.“ / „Gelingt seltener, glänzt öfter.“ Prozentzahlen stehen nirgends.
3. Nach der Antwort zeigt der Brief, was gewählt ist; ändern geht nicht mehr. Ohne Antwort bleibt die Frage bis zur Rückkehr offen, der Zettel „Unterwegs“ an der Pinnwand erinnert daran.
4. Der Brief zur Rückkehr nimmt die Antwort mit einem Satz auf.

**Zahl der Halte:** vier einmalige Expeditionen und danach die Wildfang-Reisen mit ihrer Pause je Region. Wer nur gelegentlich reist, merkt ein bis drei Halte im Jahr mehr; wer alle fünf Regionen zugleich bereist, deutlich mehr.

## Texte (Entwurf, abzunehmen)

Merle schreibt trocken und ohne Dramatik ([Steckbrief](../figuren/merle.json)). Die Frage kommt als eigener Absatz hinter den heutigen Brief und passt zu jeder Jahreszeit; die Winter- und Herbstfassungen der Briefe bleiben unberührt.

| Reise | Frage | Lasst euch Zeit | Wagt es |
|---|---|---|---|
| Nordklippen | „Es gibt einen langen Weg außen herum und einen kurzen durch die Wand. Welchen nehmen wir?“ | Geht außen herum | Nehmt die Wand |
| Kristallhöhlen | „Hier teilt sich der Gang. Links ist es breit, rechts zieht es kalt aus der Tiefe. Was meinst du?“ | Bleibt im breiten Gang | Folgt dem Luftzug |
| Himmelsgletscher | „Wir können auf ruhigen Wind warten oder gleich über den Grat fliegen. Wie eilig hast du es?“ | Wartet auf ruhigen Wind | Fliegt über den Grat |
| Wilde Weiden | „Das Junge traut sich noch nicht ganz heran. Warten wir, oder gehe ich ihm entgegen?“ | Lasst es kommen | Geh ihm entgegen |
| Funkenlichtung | „Ein Tier hält sich abseits, das schönste von allen. Bleibe ich bei der Gruppe, oder versuche ich es dort?“ | Bleib bei der Gruppe | Versuch es abseits |
| Glutklüfte | „Weiter unten schlafen noch andere. Ich kann hier oben warten oder hinabsteigen.“ | Warte oben | Steigt hinab |
| Ferne Weiden | „Auf der Nachbarinsel kreist eine zweite Herde. Bleiben wir hier, oder setzen wir über?“ | Bleibt bei dieser Herde | Setzt über |
| Steinmoor | „Die großen Gänge liegen mitten im Moor. Am Rand ist es trockener. Du kennst meine Stiefel.“ | Bleibt am Rand | Geht ins Moor |
| Wolkenterrassen | „Über uns liegt noch eine Terrasse. Ich weiß nicht, wer dort wohnt. Wollen wir nachsehen?“ | Bleibt auf dieser Terrasse | Seht oben nach |

Dazu vier Sätze für die Rückkehr (je Antwort gelungen und misslungen), etwa: „Die Woche mehr hat sich gelohnt.“

**Aufnahmen:** 9 Fragen und 4 Sätze mit Merles Stimme. Die vorhandenen Aufnahmen bleiben, weil ein Brief mehrere Aufnahmen nacheinander abspielt.

## Umsetzung

| Stelle | Änderung |
|---|---|
| `daten/expeditionen.ts` | Tabelle der beiden Antworten (Wochen, Punkte, Anteil „glänzend“); je Expedition `frage` mit den zwei Knopftexten als Pflichtfeld |
| `typen.ts`, `spielstand-form.ts` | `LaufendeExpedition.antwort`, darf fehlen |
| `expedition.ts` | `briefFrage(stand, briefId)` (Frage, Antworten, Grund) und `beantworte(stand, briefId, antwort)`; die Rückkehr rechnet die Antwort ein |
| `zeit.ts` | Halt mit Entscheidung für den Brief von unterwegs, wie bei Auftrag und Deckanfrage |
| `BriefFenster.svelte`, Pinnwand | Kasten mit zwei Knöpfen; Zettel „Unterwegs“ nennt die offene Frage |

Der Brief braucht kein neues Feld: Ein Drache ist auf höchstens einer Reise, die Woche des Briefs ist deren Halbzeit.

**Spielstand:** Das neue Feld darf fehlen, alte Stände laden unverändert. Die Änderung geht deshalb **vor oder nach** dem Einfrieren des Formats für 1.0 gleich gut.

**Prüfen:** Langzeit-Probe, ob „wagen“ auf Wildfang-Reisen zur Pflicht wird (dann den Anteil senken); Probe, dass sich ohne Antwort kein Ergebnis ändert.

## Verworfen

- **Allgemeine Antworten für alle Briefe** (ein Feld „Wahl“ an jedem Brief): Außer Merle hat heute niemand eine Frage, die etwas bewirkt. Es entstünde ein zweiter Weg neben Aufträgen, Anfragen und Besuch.
- **Antworten auf Briefe der Rivalen und Halter:** reizvoll, braucht aber eine Wirkung auf das Verhältnis. Nach 1.0 eigens entwerfen.
- **Vor dem Aufbruch wählen statt im Brief:** Die Planung hat schon Drache und Dauer; eine dritte Einstellung macht sie nur voller.
- **Antwort kostet Gold** (mehr Vorräte): ein Nachkauf ohne Abwägung; wer reich ist, drückt immer.

## Zu entscheiden

1. Bauen wie vorgeschlagen, und wann: vor 1.0 oder als erstes danach?
2. Soll die Frage „Weiter“ anhalten? Vorschlag: ja, sonst übersieht man sie.
