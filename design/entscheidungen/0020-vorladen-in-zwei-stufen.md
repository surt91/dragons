# 0020 – Vorladen in zwei Stufen mit Ladebildschirm

- Status: angenommen (Inhalt vom Auftraggeber am 2026-11-15 als plausibel angenommen)
- Datum: 2026-11-15
- Betrifft: `packages/app` (`src/lib/vorladen/`, `index.html`, `stil/ladebildschirm.css`, `vite.config.ts`), `packages/darstellung` (`TEIL_DATEIEN`), Prüfwerkzeuge (`werkzeuge/cdp.mjs`)

## Kontext

Das Spiel soll statisch ausgeliefert werden (GitHub Pages, Unterpfad). Bisher lud die App Schriften, Texturen, Raumbilder und Teile erst, wenn sie gebraucht wurden: Räume erschienen leer und füllten sich, Text stand kurz in Ersatzschrift (auch auf der Leinwand der Minispiele), Drachen erschienen erst, wenn der Renderer alle Teile hatte. Der Auftraggeber wünscht ein Vorladen mit einem Ladebalken, auf dem ein Drache fliegt.

Der Renderer der Darstellung lädt beim Erzeugen alle Dateien der Teile auf einmal und zeichnet vorher keinen Drachen. Die Teile sind der größte Brocken der ersten Szene, die Raumbilder zusammen der größte des ganzen Spiels.

## Entscheidung

1. **Zwei Stufen, aus den Katalogen abgeleitet.** Stufe 1 hält den Start auf: Schriften (`document.fonts`), Oberflächen-Texturen und Zeiger (Dateien in `stil/`), die Bilder der Szene, die die Adresse zeigt (`szeneFuer` mit dem Spielstand), alle Dateien der Teile (`TEIL_DATEIEN`) und zuletzt der Renderer. Stufe 2 läuft nach dem Start im Hintergrund mit niedriger Priorität: zuerst die übrigen Räume mit dem jetzigen Stand, dann dieselben Räume in der nächsten Jahreszeit, dann der Rest des Raum-Manifests. Keine Liste wird von Hand gepflegt; ein Test sichert, dass jedes Raumbild und jede Datei der Teile in genau einer Stufe steht.
2. **Alle Teile in Stufe 1.** Weil der Renderer sie alle braucht, gibt es keine Teilmenge, die „fast überall“ reicht. Die Grenze kostet auf einer mittleren Leitung einige Sekunden; der Hebel dagegen liegt bei den Teilen selbst (Beobachtungsliste).
3. **Laden über dieselben Wege wie später.** Bilder lädt ein `Image` mit derselben CORS-Art wie ihr späterer Nutzer, Bilder der ersten Szene und der nächsten Räume werden dekodiert. Vites Dateinamen mit Hash und der HTTP-Cache verhindern doppeltes Laden.
4. **Ladebalken nach Bytes.** Der Build schreibt die Größe jeder ausgelieferten Datei in `index.html`; in der Entwicklung zählt jede Datei gleich.
5. **Ladebildschirm im Dokument.** Er steht in `index.html` als Papierstreifen mit einem Scherenschnitt-Drachen aus Inline-SVG und braucht keine Bilddatei, damit er vor jedem Asset da ist. Er erscheint erst nach kurzer Verzögerung (kein Aufblitzen aus dem Cache), bleibt dann eine Mindestdauer und blendet weich aus. Bei wenig Bewegung zeigt nur die Lage den Fortschritt.
6. **Fehler.** Scheitert etwas aus Stufe 1, bleibt eine Meldung mit „Erneut versuchen“ stehen; der neue Versuch lädt nur, was fehlte. Fehler in Stufe 2 meldet nur die Konsole, der Raum lädt dann wie bisher bei Bedarf.
7. **Haken für Prüfwerkzeuge:** `data-vorladen` an `<html>`; `cdp.mjs` wartet beim Öffnen einer Seite darauf.

## Konsequenzen

- Der erste Raum erscheint vollständig, mit Schrift und Drachen; Raumwechsel nach Stufe 2 brauchen kein Netz mehr.
- Der Start wartet auf die Teile, auch wenn die erste Szene keinen Drachen zeigt.
- Ein neuer Raum, eine neue Jahreszeit oder ein neues Teil kommt ohne Eingriff ins Vorladen; ein neuer Weg, Bilder zu zeigen, der nicht über das Raum-Manifest läuft, muss in `quellen.ts` nachgetragen werden.
- Die Papierfigur des Renderers ersetzt den Scherenschnitt nicht: Sie steht erst ganz am Ende bereit, ein Wechsel dort wäre ein Sprung.
