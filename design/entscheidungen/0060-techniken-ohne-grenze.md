# 0060 – Beliebig viele Techniken je Drache, kein Vergessen

- Status: angenommen (Auftraggeber am 2026-12-27)
- Datum: 2026-12-27
- Ändert: [ADR 0013](0013-zeit-im-fluss-saisonkalender-und-halte.md) (höchstens vier aktive Techniken), [ADR 0022](0022-trainingsplatz-und-meistertechniken.md) (Lehrauftrag belegt einen Technikplatz)
- Betrifft: [Drachenleben](../systeme/drachenleben.md), [Attribute](../systeme/attribute.md)

## Kontext

Die Grenze von vier Techniken stammt aus der Zeit, als zwölf Übungstechniken den Basiswert hoben und ein Drache sie nicht sammeln sollte. Seit [ADR 0037](0037-mechanik-entschlackung-vor-1-0.md) gibt es drei Kampftechniken und fünf Meistertechniken, und jede wirkt nur in ihrer Disziplin. Nur im Kampf kommen mehrere zusammen, und zwar genau die vier, die schon bisher zusammen auf einen Drachen passten. Für die Grenze gab es den Knopf „Vergessen“, der auch ohne Platznot da stand und eine teuer gelernte Meistertechnik löschen konnte.

## Entscheidung

1. Ein Drache kann beliebig viele Techniken lernen.
2. „Vergessen“ entfällt. Was ein Drache gelernt hat, behält er.
3. Während eines Lehrauftrags lernt er weiterhin nichts anderes.

## Folgen

- In keiner einzelnen Disziplin wird ein Drache stärker, als er es vorher werden konnte. Ein alter Drache kann aber in allen Disziplinen geschult sein.
- Die Bremse ist die Zeit: Übungstage sind knapp (`TECHNIK.tage`), ein Coach lehrt einen Drachen zur Zeit (`LEHRAUFTRAG.wochen`), und Meistertechniken brauchen die ausgebaute Anlage.
- Spielstände bleiben gültig, das Format ändert sich nicht.
