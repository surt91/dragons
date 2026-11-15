# 0019 – Kiefergelenk der Drachenköpfe

- Status: angenommen (Auftraggeber am 2026-11-15 nach dem Spike; umgesetzt am selben Tag)
- Datum: 2026-11-15
- Ergänzt: [ADR 0015](0015-optik-papiertheater-in-kolorierter-federzeichnung.md) (Gliederfigur aus Papier)
- Betrifft: `packages/darstellung` (Renderer, Gliederfigur, Bewegungen), [`werkzeuge/teile/`](../../werkzeuge/teile/README.md), [Roadmap](../roadmap.md) Phase 5
- Grundlage: [Spike Kiefergelenk](../../prototypen/spikes/kiefergelenk/README.md); Code-Review F5, F6

## Kontext

Die Köpfe sind gemalte Bilder, das Maul ist darin geschlossen. Der Auftraggeber wünscht, dass Drachen beim Fressen und Feuerspucken das Maul öffnen; das Zielschießen braucht das Feuerspucken. Der Spike verglich ein Gelenk (Kopf in Stücke teilen, Maulinneres gemalt) mit einem zweiten ganzen Kopfbild „Maul offen“. Das ganze Bild zeichnet den Kopf neu (sichtbarer Sprung beim Umschalten) und kennt nur zwei Zustände.

## Entscheidung

1. **Gelenk statt zweitem Kopfbild.** Jeder Kopf ist entlang der Maullinie in Oberkopf, Unterkiefer und Kehle geteilt; der Unterkiefer dreht um einen Drehpunkt hinter dem Mundwinkel, höchstens bis zum Winkel, für den das Maulinnere gezeichnet ist.
2. **Teilung als Maske, nicht als eigene Stückbilder.** Eine Maske mit drei Kanälen je Kopf; der Renderer schneidet die Stücke aus dem Kopfbild und aus dem Kopf mit geschlossenem Auge. Die Malerei bleibt eine Datei, die Stücke ergeben in Ruhe das Original.
3. **Maulinneres per Inpainting** am lokalen Bildserver, nur im Spalt, in zwei Fassungen (mit Zähnen, zahnlos nach dem Gen `zaehne`). Gefärbt mit einer eigenen Schleimhaut-Lasur.
4. **Renderer:** Der Zeichenplan zeichnet den Kopf mit `kieferWinkel` in Stücken auf demselben Kopfnetz; ohne Winkel bleibt er ein Stück. **Gliederfigur:** Der Unterkiefer ist ein Glied am Kopf mit eigenem Winkel in der Stellung. In Ruhe zeichnet die Figur das ungeteilte Kopfbild, geöffnet setzt sie den Kopf aus Schichten zusammen.
5. **Anlässe:** Fressen öffnet das Maul (auch im Standbild und an der Boxtür), stehende Drachen gähnen im Raum gelegentlich, das Feuerspucken bringt eine Flamme aus ausgeschnittenen Papierzungen ohne eigenes Bild.
6. **Werkzeuge in `werkzeuge/teile/`**, Aufträge als Daten (`kiefer.json`), Kieferdaten erzeugt (`kiefer.generiert.ts`).

## Konsequenzen

- In Ruhe ändert sich am Bild nichts. Beim ersten Bildtakt des Öffnens ändern sich wenige Saumpixel (Messwert in der Demo `kiefer.html?nur=ruhe`).
- Eine neue Kopfform braucht Wegpunkte, einen Lauf beider Werkzeuge und eine Sichtprüfung; der Compiler meldet fehlende Kieferdaten.
- Neue Stücke kommen als Eintrag in die Stücktabelle (`STUECKE`, `webgl/kiefer.ts`).
- Köpfe ohne gemalten Wangenpanzer zeigen beim Öffnen die Schnittkante an der Wange; wo sie nicht hinter Stacheln oder Schuppen liegt, deckt sie eine prozedurale Falte ([Beobachtungsliste](../beobachtungsliste.md#drachen-darstellung)).
- Striche, die über den Kiefer hängen (Barthaar des Himmelsdrachen), bleiben ganz am Oberkopf; der Kiefer kommt dann aus einem eigenen, retuschierten Bild (`<kopf>-kiefer.png`), nicht aus dem Kopfbild.
- Mehr als der gezeichnete Winkel ist nicht möglich: Die Kehle müsste sich dehnen.
