# 0051 – Wiederholbare Wildfang-Reisen: frisches Blut suchen

- Status: angenommen (Auftraggeber am 2026-12-01 und 2026-12-24, ursprünglich nach 1.0, am 2026-12-27 vorgezogen); Regionen, Zahlen und Texte abgenommen am 2026-12-28
- Datum: 2026-12-24
- Ergänzt: [ADR 0025](0025-werkbank-und-expeditionen.md) (Expeditionen), [ADR 0037](0037-mechanik-entschlackung-vor-1-0.md) (Aussicht)
- Betrifft: [Arten und Hybride](../systeme/arten-und-hybride.md#wildfänge), [Abenteuer](../systeme/abenteuer.md)

## Kontext

Wer lange züchtet, sammelt Verwandtschaft an, und im Spätspiel fehlt eine lohnende Ausgabe. „Die wilden Weiden“ zeigen einen Wildfang, aber nur einmal. Vorgabe des Auftraggebers: gezielt nach Region, wiederholbar, teuer, nicht mit Gewinn weiterzuverkaufen, nur mit gut trainiertem Begleitdrachen, ohne wachsenden Bonus durch Fehlversuche. Scheitert die Reise, ist das Gold weg; nach einer Pause geht ein neuer Versuch.

## Entscheidung

1. **Eine Wildfang-Reise ist eine Expedition** mit dem Merkmal `wiederholbar`, kein neues System. Planung, Abwesenheit, Briefe, freie Box und Rückkehr sind dieselben.
2. **Je Art des Spiels eine Region.** Wer eine Region wählt, wählt die Art. Seltene Arten verlangen denselben Ruf wie bei der Händlerin (`SPIEL_ART`).
3. **Bekannt werden alle Reisen, sobald „Die wilden Weiden“ gelungen sind.** Ein eigenes Gerücht braucht es nicht. Die Pinnwand wirbt nicht für sie, sie sind ein Angebot und keine Aufgabe.
4. **Der Begleiter muss trainiert sein:** Jeder zählende Wert braucht einen Trainingsstand über dem, was Reifen allein bringt (`WILDFANGREISE.mindestTraining`). Der Sperrgrund nennt die fehlenden Werte.
5. **Frühere Versuche zählen nicht** in der Aussicht.
6. **Nach jeder Rückkehr ruht die Region** (`pauseWochen`), gelungen oder nicht. Andere Regionen bleiben offen.
7. **Jedes Tier ist anders und mit niemandem verwandt.** Es kommt aus einem Zufallsstrom je Region und Versuch und trägt verdeckt ein bis drei seltene Allele für sichtbare Merkmale, je besser die Reise ausgeht, desto mehr. Es beginnt „Scheu“ und ohne Zertifikat; seine Gene muss das Gestüt selbst erforschen.
8. **Kein Gewinn beim Verkauf:** Der Wildfang trägt dauerhaft einen Höchsterlös, die Hälfte der Reisekosten. Er gilt überall, wo der Händlerpreis gilt, auch bei der Vermittlung. Die Reisekosten liegen außerdem über dem höchsten Goldlohn eines Lieferauftrags; ein Test hält das fest.

## Zahlen (abgenommen)

| Reise | Region | Art | Kosten (Gold) |
|---|---|---|---|
| Die Funkenlichtung | Wald | Funkendrache | 800 |
| Die Glutklüfte | Ruinen | Glutdrache | 800 |
| Die fernen Weiden | Nebelinseln, nur im Flug | Wyvern | 800 |
| Das Steinmoor | Bergsee | Lindwurm | 1000 |
| Die Wolkenterrassen | Wolkenkamm, nur im Flug | Himmelsdrache | 1200 |

Dazu Dauer (vier bis fünf Wochen), Pause (acht Wochen), nötiger Trainingsstand (80 %), Zahl der seltenen Allele, Höchsterlös (50 %) und alle Brieftexte.

## Verworfen

- *Verkaufsverbot:* nähme dem Spieler einen Ausweg, wenn der Stall voll ist.
- *Sperrfrist wie beim Kauf (`gekauft`):* Nach zwölf Wochen Training wäre der Verkauf doch ein Gewinn.
- *Art frei wählbar in jeder Region:* Dann wären die Regionen nur Kulisse.
- *Freischaltung über ein weiteres Gerücht:* ein Umweg ohne eigene Szene.

## Folgen

- Neue optionale Felder: `ErlebteExpedition.zuletzt` (Woche der letzten Rückkehr; fehlt = keine Pause) und `Drache.hoechsterloes` (fehlt = keine Grenze). Ältere Stände laden weiter, die Version bleibt gleich.
- Die einmaligen Expeditionen ändern sich nicht. Der Wildfang der „wilden Weiden“ hat keine Verkaufsgrenze.
- Nachwuchs eines Wildfangs ist gewöhnliche Zucht und verkauft sich normal; ebenso bleiben Deckgebühren und Preisgelder dem Gestüt.
- Regionsbilder: siehe Nachtrag.

## Nachtrag 2026-12-31: Texte und Bilder je Jahreszeit

Vorgabe des Auftraggebers: Für die Reisen gilt dieselbe Regel wie für die Abenteuer ([ADR 0032](0032-abenteuer-fuer-1-0-horn-bannstuecke-szenenbilder.md), Nachtrag vom selben Tag). Weil der Spieler sie selbst startet, gibt es statt einer Sperre Fassungen.

- **Texte:** `ExpeditionDef.jeJahreszeit` ersetzt einzelne Texte (Beschreibung, Brief von unterwegs, Rückkehr) dort, wo der Grundtext nicht passt; auch bei den „wilden Weiden“. Es gilt die Woche, in der der Text erscheint, nicht die des Aufbruchs. Ein Test prüft jeden Text gegen jede Jahreszeit.
- **Bilder:** je Region alle vier Jahreszeiten (`raeume/reisebilder.ts`), geliefert am 2027-01-01. Das Grundbild ist der Sommer; die anderen Fassungen zeichnen es mit gleichem Ausschnitt und denselben Tieren um. „Die wilden Weiden“ teilen sich das Bild mit den „fernen Weiden“. Die Prompts stehen in den Herkunftsdateien der Bilder.
