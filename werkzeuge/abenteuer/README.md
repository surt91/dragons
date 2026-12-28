# Abenteuer im Überblick

Beide Ausgaben entstehen aus den Spieldaten (`verbindungen()` und die Szenentabellen im Kern), nichts wird abgeschrieben. Warum: [ADR 0065](../../design/entscheidungen/0065-erzaehlwissen-und-graph.md).

- `npm run abenteuer:wege` schreibt [`design/systeme/abenteuer-wege.md`](../../design/systeme/abenteuer-wege.md): welches Abenteuer wohin führt, als Mermaid-Diagramm. Nach jeder Änderung an Gerüchten, Voraussetzungen, Gegenständen oder Titeln neu erzeugen; `packages/app/test/abenteuer-wege.test.ts` schlägt sonst fehl.
- `npm run abenteuer:drehbuch` schreibt `input/drehbuch.md` (nicht einchecken): jede Szene mit Bedingungen, Fassungen, Wahlen und Folgen, je Abenteuer mit dem Davor und Danach. Der Drache heißt darin Funke. Ein anderer Ort: `npm run abenteuer:drehbuch -- <datei>`.

Fallen:

- **Das Diagramm fasst zusammen.** Ein Abenteuer ist ein Kasten; die Reihenfolge seiner Stationen steht im Drehbuch. Pfeile im Kreis (Odila und die Glocke) sind kein Fehler: Verschiedene Stationen warten aufeinander.
- **Prüfen tut der Kern-Test** (`packages/kern/test/spiel/abenteuer-graph.test.ts`), nicht das Bild.
