# 0065 – Was der Spieler schon weiß: Erzählwissen und Graph der Abenteuer

- Status: angenommen (Auftraggeber 2026-12-28; Texte und Aufnahmen der Wege zu Odila am 2026-12-31 abgenommen)
- Datum: 2026-12-28
- Betrifft: [Grauschwinge-Questlinie](../systeme/grauschwinge-questlinie.md), [Abenteuer](../systeme/abenteuer.md), ergänzt [ADR 0032](0032-abenteuer-fuer-1-0-horn-bannstuecke-szenenbilder.md)

## Kontext

Im Spieltest erkannte das Gestüt am Zeichen der stummen Glocke sofort die Glockengießerin vom Bergsee und hatte damit das Gerücht zu Odila. Dem Auftraggeber war das zu sehr auf Schienen: Das Zeichen soll nur erkennen, wer Odila schon zufällig getroffen hat; sonst sieht man es später in ihrer Stube und erinnert sich an die Glocke. Beide Wege sollen bleiben und alle Abenteuer in sich stimmen.

Von Hand ist das nicht zu halten: Etwa 200 Verbindungen zwischen Szenen, Gerüchten, Gegenständen, Rezepten und Expeditionen ergeben viele Reihenfolgen. Eine Szene liest sich für sich richtig und nennt doch jemanden, den man auf einem anderen Weg noch nicht kennt.

## Entscheidung

1. **Der Graph wird gelesen, nicht gepflegt.** Voraussetzungen und Ergebnisse der Szenen sind schon ein Graph. `abenteuer-graph.ts` im Kern wertet dieselben Tabellen aus; es gibt keine zweite Beschreibung daneben.
2. **Was man erst entdeckt, steht im Erzählwissen** (`daten/erzaehlwissen.ts`): Name, woran ein Text zu erkennen ist, der es voraussetzt, und die Szenen oder Wahlen, die es einführen. Der Test rechnet je Eintrag aus, was ohne diese Stellen erreichbar ist. Nennt einer der dann lesbaren Texte es trotzdem, schlägt er mit Ort und Text fehl. Geprüft werden Szenen samt Fassungen, Wahlen, Briefe, Gerüchte, Gegenstände, Fundstücke, Hortstücke, Rezepte, Expeditionen und Hinweise.
3. **Wissen ändert die Fassung einer Szene, nicht ihr Ergebnis.** Was sich unterscheidet, steht in `textJe`; die Ergebnisse der Wahlen sind so geschrieben, dass sie auf jedem Weg stimmen. Eine eigene Mechanik für Ergebnisse je Wissen ist nicht nötig.
4. **Hinweise sind Vermutungen.** Wartet eine Kette auf eine andere, nennt `WARTET_AUF` nur, was das Gestüt schon weiß, in Fassungen je Kenntnis. Kennt es das Ziel nicht, bleibt es bei einer Vermutung ohne Ortsnamen („Ob das Zeichen von jemandem am Wasser stammt?“).
5. **Wegweiser statt Festhängen.** Wer einer Vermutung folgt, wird sicher fündig: `WEGWEISER_SZENEN` haben Vorrang, solange das Gerücht fehlt, und kommen sonst nie.
6. **Eine Szene, die ein schon abgeschlossenes Abenteuer ankündigt, kommt nicht mehr,** auch nicht zum ersten Mal (`freieSzeneZurueckgestellt`). Sonst hinge die Glocke noch in der Kapelle, wenn sie längst im Gestüt steht. Ein Hortstück dieser Szene kann dadurch entgehen.

### Odilas zwei Wege

| | Erst Odila | Erst die Glocke |
|---|---|---|
| Einstieg | `bergsee-einsiedelei` → `odila-pfad` → `odila-zeichen`: Sie zeigt ihre Skizzen mit der Dohle über der Welle, mehr nicht | `ruinen-dohlen` oder `horn-geschenk` → `glocke-kapelle` → `glocke-sichtung`: Das Zeichen geht einem nicht aus dem Kopf |
| Hinweis | „Ob in alten Mauern noch eine ihrer Glocken hängt?“ | „Ob das Zeichen von jemandem am Wasser stammt?“ |
| Wegweiser | `ruinen-glockenstuhl` | `bergsee-dohle` |
| Erkennen | in der Kapelle (Fassung von `glocke-kapelle`) | in Odilas Stube (Fassung von `odila-zeichen`) |
| Danach | beim nächsten Besuch `odila-stube` → `odila-chronik` | am selben Tag `odila-stube` → `odila-chronik` |

## Verworfen

- **Szenen als JSON mit Schema** wie das Figurenregister: Die Tabellen in TypeScript prüft der Compiler genauer (Verweise auf Szenen, Gerüchte, Gegenstände). Zum Durchlesen gibt es das Drehbuch.
- **Ein eigener, gepflegter Graph:** eine zweite Wahrheit, die veraltet.
- **Wissen als Feld im Spielstand:** Es ergibt sich aus den erlebten Szenen und Gerüchten.

## Konsequenzen

- **Neuer Name oder neues Geheimnis in einem Abenteuer:** Eintrag in `ERZAEHLWISSEN`. Leute aus den Orten (Wiebke, Bode, Gerda) stehen nicht darin; jeder Text nennt sie mit Beruf und Ort.
- **Grenzen der Prüfung:** Sie findet Wörter, keinen Sinn. Eine Umschreibung, die kein Merkmal trifft, fällt nicht auf. Neue Texte liest weiterhin jemand gegen.
- Behoben wurden neben Odilas Wegen: das Ergebnis der Windharfe und ihr Gerücht, der Hinweis der wartenden Ketten und der Text der Werkbank (alle nannten Odila, bevor man sie kennt) sowie zwei Beschriftungen in Trophäenzimmer und Halle, die den Namen Grauschwinge verrieten.
- Die Fassung der Sichtung nach Grauschwinges Ruhe samt Bild ist entfallen: Die Gruft setzt jetzt die Sichtung voraus.
- **Häufigkeit** (simulierter Spieler, der Hinweise nicht liest; 48 Partien zu 6 Jahren): Odilas Geschichte erreichen 25 statt 32, die geborgene Glocke 14 statt 16. Ohne den Wegweiser in den Ruinen waren es deutlich weniger.
- Überblick: [Wege durch die Abenteuer](../systeme/abenteuer-wege.md) (Diagramm, ein Test hält es aktuell) und `npm run abenteuer:drehbuch` (alle Szenen zum Durchlesen).
