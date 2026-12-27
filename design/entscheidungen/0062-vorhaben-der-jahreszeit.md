# 0062 – Ein Vorhaben je Jahreszeit statt fünf Schwerpunkten

- Status: angenommen (Auftraggeber: Entwurf am 2026-12-26 abgenommen, Bau vor 1.0 am 2026-12-27); Zahlen und Texte abzunehmen
- Datum: 2026-12-27
- Ändert: [ADR 0013](0013-zeit-im-fluss-saisonkalender-und-halte.md) (Schwerpunkte der Zuwendung), [ADR 0037](0037-mechanik-entschlackung-vor-1-0.md) (Schwerpunkte Pflegen und Spielen)
- Betrifft: [Drachenleben](../systeme/drachenleben.md), [Aufzucht](../systeme/aufzucht.md), [Raumansichten](../oberflaeche/raumansichten.md)

## Kontext

Der Plan der Jahreszeit bestand aus fünf Plätzen für Pflegen und Spielen. Die beste Verteilung änderte sich selten, der Halt zu Beginn der Jahreszeit war deshalb nur eine Bestätigung (G7 im [Game-Design-Review](../reviews/2026-12-26-game-design-review.md)).

## Entscheidung

1. Zu Beginn jeder Jahreszeit wählt der Spieler **ein Vorhaben** aus vieren: zwei feste und zwei der Jahreszeit, meist mit einem Drachen. Bis zum Ende der Woche lässt es sich noch ändern. Ohne Wahl geht es auch weiter, „Weiter“ fragt nur nach.
2. Es wirkt jede Woche. Am Ende schreibt der Stallbursche einen Brief darüber. Welche Vorhaben es gibt, steht als Daten in `VORHABEN` (`daten/vorhaben.ts`).
3. **Pflegen und Spielen entfallen.** Glanz, Präsentation, Grundstimmung und die Grundprägung der Jungen besorgt das Personal (`ZUWENDUNG`), auch die eine oder andere Entdeckung.
4. **Die Bindung sinkt nicht mehr** durch fehlende Zuwendung. Sie wächst durch gemeinsam Erlebtes: Vorhaben, eigene Starts, Ausflüge, Techniken.
5. Bürste und Ball in der Box bleiben als kleine Geste ohne Wert (`lib/gesten.ts`). Der Drache selbst führt zur Zuwendung.
6. Verlässt der gewählte Drache das Gestüt oder geht er auf eine Expedition, entfällt das Vorhaben, und der Spieler darf neu wählen.
7. **Hochglanz** *(Auftraggeber 2026-12-27)*: „Frühjahrsputz“ und „Große Schau“ heben den Glanz über das Maximum, das Futter und Pflege erreichen (`jeWoche.glanz.bis`). Danach klingt er in wenigen Wochen ab; der Steckbrief zeigt ihn an. In der Schau bringt die „Große Schau“ damit ein bis zwei Punkte mehr auf den Schauwert.

Abweichungen vom Entwurf:

- „Kinderstube“ heißt **„Zeit für die Jungen“**, weil die Kinderstube schon ein Ort im Bruthaus ist.
- **„Festvorbereitung“ ist nicht gebaut.** Ein Hoffest wird erst wenige Wochen vorher angesetzt (`FEST_VORLAUF`), eine Vorbereitung in der Jahreszeit davor passt dazu nicht.

## Messung

Langzeit-Probe über sechs Jahre mit zwölf Seeds, alte gegen neue Regeln:

| Haltung | Gründer „Verbunden“ (Woche) | Gründer Seelenband (Woche) |
|---|---|---|
| Bindung | 11 → 10 | 55 → 56 |
| Zucht | 12 → 13 | 61 → 52 |

Die mittlere Bindung (77 → 78), Gold, Ruf und Siege bleiben vergleichbar. Gibt ein Spieler immer demselben Vorhaben den Vorrang (fünf Jahre, acht Seeds), liegen alle dicht beieinander. Nur der Winterbesuch bringt mehr Ruf; nach dem Halbieren sind es im Mittel 42 statt 46, gegen 37 bei „Kennenlernen“.

## Folgen

- Weniger Handgriffe, dafür eine Wahl mit Gesicht. Wer viele Drachen zugleich binden will, nimmt sie auf Ausflüge mit oder führt sie selbst.
- Frühere Spielstände laden weiter; ihre Schwerpunkte verfallen, und der Spieler wählt ein Vorhaben.
- Ein neues Vorhaben ist ein Tabelleneintrag mit Texten.
