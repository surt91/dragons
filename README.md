# Drachengestüt *(Arbeitstitel)*

[![CI](https://github.com/surt91/dragons/actions/workflows/ci.yml/badge.svg)](https://github.com/surt91/dragons/actions/workflows/ci.yml)

Ein Zucht- und Wettbewerbsspiel: Drachen verpaaren, Eier ausbrüten, Jungdrachen füttern und trainieren und mit ihnen in der Arena, auf Schauen, bei Rennen und beim Zielschießen antreten. Im Zentrum steht ein tiefes, aber erlernbares Vererbungssystem mit Arten, Hybriden und Mutationen.

Weitere Titelideen: *Hortmeister*, *Schuppen & Stammbaum*

## Stand

Spielbarer Langzeit-Slice (siehe [Roadmap](design/roadmap.md)): Simulationskern, Darstellung und App sind umgesetzt, der Spieltest steht aus.

```sh
npm install
npm run -w packages/app dev   # danach http://localhost:5180 öffnen
npm test                      # Tests aller Pakete
```

Anleitung und Fragen für den Spieltest: [design/spieltest-langzeit-slice.md](design/spieltest-langzeit-slice.md).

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
