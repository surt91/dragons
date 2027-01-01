# Drachengestüt

[![CI](https://github.com/surt91/dragons/actions/workflows/ci.yml/badge.svg)](https://github.com/surt91/dragons/actions/workflows/ci.yml)

Ein Zucht- und Wettbewerbsspiel: Drachen verpaaren, Eier ausbrüten, Jungdrachen füttern und trainieren und mit ihnen in der Arena, auf Schauen, bei Rennen und beim Zielschießen antreten. Im Zentrum steht ein tiefes, aber erlernbares Vererbungssystem mit Arten, Hybriden und Mutationen.

## Stand

Das Spiel ist von Anfang bis Ende spielbar, der Spieltest ist abgenommen. Was bis 1.0 noch fehlt, steht in der [Roadmap](design/roadmap.md). Bis dahin können Änderungen alte Spielstände ungültig machen.

Zum Starten braucht es [Node.js](https://nodejs.org/) 24:

```sh
npm install
npm run -w packages/app dev   # danach http://localhost:5180 öffnen
npm test                      # Tests aller Pakete
```

## Womit es entstanden ist

Bilder, Stimmen, Geräusche und Musik sind mit KI-Modellen erzeugt, Programm und Texte mit Hilfe von KI-Werkzeugen entstanden. Welche es sind und welche Lizenzen für Schriften und Bibliotheken gelten, steht im Spiel unter Menü → „Über das Spiel“ und im Code in [mitwirkung.ts](packages/app/src/lib/mitwirkung.ts).

## Lizenz

Der Code steht unter der [GNU AGPL, Version 3](LICENSE). Bilder, Stimmen, Geräusche und Musik sind davon ausgenommen und nicht zur Weiterverwendung freigegeben: [Lizenzen im Überblick](LIZENZEN.md).

## Bilder

| | |
|---|---|
| ![Übersicht des Gestüts im Herbst](design/bilder/uebersicht.jpg) | ![Stall mit fressenden Drachen](design/bilder/stall.jpg) |
| ![Kinderstube im Bruthaus](design/bilder/kinderstube.jpg) | ![Kontor mit Bautisch und Trophäen](design/bilder/kontor.jpg) |
| ![Steckbrief eines Drachen](design/bilder/steckbrief.jpg) | ![Paarungsbuch](design/bilder/paarungsbuch.jpg) |

Bildschirmfotos aller Räume und Fenster entstehen lokal mit `packages/app/werkzeuge/aufnehmen.sh` und liegen nicht im Repository.

## Dokumentation

Die gesamte Design- und Konzeptdokumentation liegt in [`design/`](design/README.md).

Prototypen und Proben liegen in [`prototypen/`](prototypen/), z. B. die [Grafikproben](prototypen/grafikproben/index.html) aller Stile.
