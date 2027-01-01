# Drachengestüt

**Züchte Drachen, zieh sie groß und führ dein Gestüt von der Dorfliga bis in die Königliche Liga.**

### [▶ Jetzt im Browser spielen](https://surt91.github.io/dragons/)

Kostenlos, ohne Anmeldung und ohne Installation, am Rechner und auf dem Smartphone. Dein Spielstand bleibt in deinem Browser.

[![Das Gestüt Aschenhorst im Sommer: vier Gebäude auf einer Lichtung im Wald](design/bilder/uebersicht.webp)](https://surt91.github.io/dragons/)

Eine Handvoll Drachen lebt bei dir, jeder mit eigenem Namen, eigenem Wesen und eigener Geschichte. Du begleitest sie über viele Jahre, und aus ihren Nachkommen wird mit der Zeit deine eigene Zuchtlinie.

- **Züchten:** Verpaare Drachen verschiedener Arten, entdecke Hybride und seltene Mutationen und lies schon am Ei, was darin steckt. Die Vererbung ist tief, folgt aber Regeln, die du nach und nach durchschaust.
- **Aufziehen:** Füttere, pflege und trainiere deine Drachen und lerne ihre Eigenheiten kennen.
- **Antreten:** Führe sie selbst durch Schauen, Rennen, Zielschießen und Kämpfe.
- **Erkunden:** Geh mit ihnen auf Ausflüge, folge Gerüchten und bring Schätze mit nach Hause.

| | |
|---|---|
| ![Ein Himmelsdrache in seiner Box](design/bilder/box.webp) | ![Vier Drachen fressen im Steinstall](design/bilder/stall.webp) |
| ![Das Paarungsbuch zeigt die möglichen Kinder zweier Drachen](design/bilder/paarungsbuch.webp) | ![Eine Richterin bewertet einen Drachen auf der Schau](design/bilder/schau.webp) |
| ![Zielschießen auf einer verschneiten Wiese](design/bilder/zielschiessen.webp) | ![Auf einem Ausflug steht ein Drache vor einem alten Wachturm](design/bilder/ausflug.webp) |

## Womit es entstanden ist

Bilder, Stimmen, Geräusche und Musik sind mit KI-Modellen erzeugt, Programm und Texte mit Hilfe von KI-Werkzeugen entstanden. Welche es sind, steht im Spiel unter Menü → „Über das Spiel“ und in [mitwirkung.ts](packages/app/src/lib/mitwirkung.ts).

## Für Entwickler

[![CI](https://github.com/surt91/dragons/actions/workflows/ci.yml/badge.svg)](https://github.com/surt91/dragons/actions/workflows/ci.yml)

Zum Starten braucht es [Node.js](https://nodejs.org/) 24:

```sh
npm install
npm run -w packages/app dev   # danach http://localhost:5180 öffnen
npm test                      # Tests aller Pakete
```

Konzept, Entscheidungen und [Roadmap](design/roadmap.md) liegen in [`design/`](design/README.md).

## Lizenz

Der Code steht unter der [GNU AGPL, Version 3](LICENSE). Bilder, Stimmen, Geräusche und Musik sind davon ausgenommen und nicht zur Weiterverwendung freigegeben: [Lizenzen im Überblick](LIZENZEN.md).
