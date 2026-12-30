# 0070 – Spielstand und Porträts liegen in IndexedDB, der `localStorage` ist nur Nachtrag

- Status: angenommen (vom Auftraggeber am 2026-12-30 nach der Architekturdurchsicht beauftragt)
- Datum: 2026-12-30
- Betrifft: Speichern in der App (`packages/app/src/lib/stand-schreiber.ts`, `plaetze.ts`, `offener-platz.ts`, `portraetspeicher.ts`), ändert [ADR 0050](0050-mehrere-gestuete.md)

## Kontext

Das offene Gestüt lag samt gemalter Porträts im `localStorage`, der etwa 5 MB fasst. Ein später Stand braucht davon fast 2 MB, ein einziges Porträt bis über 1 MB. Wenige Bilder genügten, und das Spiel ließ sich nicht mehr speichern. ADR 0050 hatte IndexedDB für den offenen Stand verworfen, weil der Start synchron las und beim Schließen der Seite nur der `localStorage` sicher beschreibbar ist.

## Entscheidung

1. **Alle Stände liegen in der Ablage (IndexedDB)**, das offene Gestüt ebenso wie die ruhenden, im selben Fach. Bericht, Einstieg und Lehrjahr des offenen Gestüts bleiben im `localStorage` und gehen bei jedem Speichern mit in die Ablage.
2. **Der `localStorage` ist Nachtrag und Ersatz.** Verschwindet die Seite, während eine Änderung noch nicht sicher in der Ablage steht, kommt der Stand sofort dorthin. Ebenso, wenn die Ablage einen Fehler meldet oder nicht antwortet; dann gilt sie bis zum Neuladen als ausgefallen.
3. **Die Regel aus ADR 0050 bleibt: Liegt ein Stand im `localStorage`, gilt er, denn er ist nie älter.** Weggeräumt wird er erst, wenn ein mindestens so neuer in der Ablage steht. Deshalb braucht es keinen Umzug: Ein alter Stand ist einfach ein Nachtrag und wandert beim ersten Speichern hinüber.
4. **Gibt die Ablage ein vorhandenes Gestüt nicht heraus, beginnt kein neues Spiel.** Die Notfallanzeige bietet an, neu zu laden.
5. **Porträts liegen in einer eigenen Datenbank je Gestüt** und beim Spielen im Arbeitsspeicher. Alte ziehen beim Start um. Lässt sich ein Porträt nicht speichern, sagt das Spiel es.

## Verworfen

- *Nur die Porträts verlegen:* Das nimmt den größten Druck weg, aber der Stand wächst weiter auf eine feste Grenze zu.
- *Den Stand in beiden Speichern halten:* Dann gälte die Grenze des `localStorage` wie bisher.
- *Stand komprimieren:* Verschiebt die Grenze, hebt sie nicht auf.

## Folgen

- Der Start wartet kurz auf die Datenbank, bevor es einen Stand gibt (`spiel.vorbereiten`).
- Beim Schließen genügt der Platz im `localStorage` für einen Stand. Wächst ein Stand über etwa 5 MB, gingen bei abgewürgter Seite die letzten Änderungen verloren, nicht das Gestüt.
- Eine ältere Fassung des Spiels findet das offene Gestüt über ihre Suche in der Ablage, Porträts nicht.
