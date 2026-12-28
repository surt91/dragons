---
name: bilder-pruefen
description: Gelieferte Bilder des Spiels auf Fehler prüfen – Einzelbild vergrößert, Kachelnähte am Nahtbogen, Räume und Rennstrecken als Kontaktbogen im Spiel, Vorher-Nachher-Vergleich nach dem Ausbessern. Lesen, wenn Bildfehler gemeldet werden, Raum- oder Minispielbilder neu geliefert oder ausgebessert wurden oder alle Bilder durchgesehen werden sollen.
---

# Bilder prüfen

Jede Stufe findet Fehler, die die anderen nicht zeigen. Nach einer Lieferung oder Ausbesserung reicht, was die Änderung trifft; bei einer Durchsicht alle Stufen über alle Bilder. **Ansehen heißt ansehen:** Messwerte sortieren nur vor.

## 1. Einzelbild, vergrößert

Ausschnitte in Originalgröße oder doppelt ansehen, nicht das verkleinerte Ganze, und zwar **1× und 2× getrennt** (sie entstehen auf verschiedenen Wegen). Wo die Fehler sitzen:

- **Ränder:** gespiegelte Streifen, in denen Fugen, Leisten und Dielen knicken.
- **Unter und neben Möbeln:** Beinstummel, doppelte Beine, Schattenblöcke, versetzte Leisten.
- **Schatten:** gerade oder verwischte Kanten, Schatten auf Himmel und Bäumen.
- **Himmel, Schnee, leere Wand:** Schleier, verwischte Flecken, Flächen ohne Striche, Rechtecke mit leicht anderem Ton.
- **Balken, Seile, Leuchter:** enden im Leeren oder sind abgeschnitten.
- **Freigestelltes:** Säume in der Farbe des alten Hintergrunds. Immer auf hellem und dunklem Grund ansehen.

Verdacht auf einen Tonsprung: Kontrast im Ausschnitt stark anheben. Ist auch dann keine Kante da, ist es ein Fehlalarm.

## 2. Kachelbilder am Nahtbogen

```bash
python3 -I werkzeuge/raeume/nahtbogen.py                       # alle
python3 -I werkzeuge/raeume/nahtbogen.py 'minispiele/scharte-*'
```

Der Stoß liegt genau unter der roten Marke. Am Einzelbild ist eine offene Naht nicht zu erkennen. Alle Bögen ansehen, auch die hinteren.

## 3. Im Spiel

Kontaktbögen aller Räume je Stufe und Jahreszeit und der Rennstrecken (Gruppen: `GRUPPEN` in der Datei):

```bash
cd packages/app
RAUMANSICHTEN=1 npx playwright test raumansichten -g hof       # eine Gruppe; ohne -g alles
SZENENBILDER=1 npx playwright test szenenbilder                # Ausflugsszenen mit Drachen
```

Ergebnis in `packages/app/screenshots/` (nicht versioniert): je Gruppe ein Bogen, daneben die Aufnahmen einzeln. Erst den Bogen ansehen, Auffälliges in der Einzelaufnahme vergrößern.

- Erst hier sieht man Requisiten in der falschen Jahreszeit, Figuren vor kaputten Stellen und Ebenen, die nicht zueinander passen.
- Bögen nur auf Auftrag oder für die geänderten Räume (App-Regel 11). Sie prüfen nichts von selbst: Grün heißt nur, dass die Aufnahmen entstanden sind.
- Eine fehlende Ansicht wird ein Eintrag in `GRUPPEN`, kein eigenes Skript.
- Zeigt kein Vorführstand ein Bild (etwa eine Szene, die einen weit fortgeschrittenen Stand braucht), das im Bericht sagen, statt es als gesehen zu zählen.

## 4. Beheben und vergleichen

- Verfahren und Fallen: `werkzeuge/raeume/README.md`, Abschnitt „Ausbessern“ (`ausbessern.py`); offene Kachelnähte: `luecke` in `boden_parallax.py`.
- **Himmel, Schnee, glatte Flächen und gerade Leisten rechnen** (spiegeln, klonen, Ton angleichen); das Bildmodell macht sie meist schlechter. Neu malen lassen, wo ein Motiv fehlt, mit mehreren Seeds.
- Vorher und nachher nebeneinander ansehen, in 1× und 2×, dann noch einmal im Spiel. Schlechter als vorher heißt verwerfen.
- Denselben Fehler in den anderen Stufen, Jahreszeiten und verwandten Bildern suchen: Er kommt selten allein.
- Was nicht gleich behoben wird, kommt nach `design/beobachtungen/raeume-und-bilder.md`.
