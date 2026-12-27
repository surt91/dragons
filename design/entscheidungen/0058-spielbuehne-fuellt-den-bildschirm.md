# 0058 – Die Spielbühne füllt im Lauf den Bildschirm

- Status: angenommen (Auftraggeber am 2026-12-26); Ringvorführung am 2026-12-27 abgenommen mit zwei Änderungen (kein Rahmen um die ganze Bühne, flacheres unteres Band); Rennen, Zielschießen und Kampf gebaut am 2026-12-27
- Datum: 2026-12-27
- Betrifft: [Wettbewerbe](../systeme/wettbewerbe.md), [ADR 0046](0046-kein-zweiter-versuch.md) (Aufgeben mit Rückfrage bleibt)

## Kontext

In der Ringvorführung nahm das Bild 16 % des Bildschirms ein (1280 × 720), bei 1920 × 1080 35 %. Den Rest belegten Fensterrand, Titel, leeres Papier und die Leiste, die im Lauf nichts nützt.

## Entscheidung

1. **Im Lauf füllt die Bühne den ganzen Bildschirm.** Einführung und Ergebnis behalten das gewohnte Fenster. Ein Vollbildmodus des Browsers kommt nicht.
2. **Aufteilung:** oben ein Band mit den Anzeigen, Pause, „Aufgeben“ und ×, unten ein Band mit der Steuerung, dazwischen das Bild in seinem Seitenverhältnis, so groß es geht. Das untere Band ist eine Zeile Knöpfe hoch (`--spielbuehne-zeile`). Alles, was sich dort im Lauf abwechselt, passt in diese Zeile, damit das Bild groß bleibt und nicht springt: Beschriftung, Wahlknöpfe und Tasten stehen nebeneinander. Nur auf schmalen Fenstern kommt eine Zeile für die Beschriftung dazu.
3. **Die Bänder dürfen einen Streifen des Bildes bedecken**, in dem nichts zu sehen ist, was man zum Spielen braucht. Wie viel, sagt das Spiel in Einheiten seiner Leinwand.
4. **Neben dem Bild liegt das Rankenornament**, das auch neben den Räumen liegt (`--buehnenfuellung`).
5. **Kein Rahmen um den ganzen Bildschirm.** Die füllende Bühne hat den Fokus, zeigt ihn aber nicht: Das Spiel hört die Tasten fensterweit, der Rahmen sagte also nichts. Knöpfe in den Bändern behalten ihren Fokusring, ebenso die Bühne im gewöhnlichen Fenster.
6. **Der Knopf im unteren Band hat normale Breite.** Den Blick führt das Bild (in der Ringvorführung die Taktleiste); ein Klick ins Bild löst dasselbe aus.
7. **Wer was ausblendet:**
   - Das Spiel verlangt es mit `fuellend` an der `Spielbuehne`; der `Ausstieg` reicht es an das Fenster weiter.
   - `Fenster.svelte` zeigt den Titel nur noch Bildschirmlesern, das × bleibt. Es meldet sich bei der Oberfläche an (`meldeFuellend`).
   - Solange `oberflaeche.buehneFuellt` gilt, ruhen Leiste (mit Statuszeile) und Tutorial-Karte. Die Leiste behält ihren Platz, damit der Raum dahinter nicht springt.
   - Meldungen und der Grafikhinweis warten bis nach dem Lauf und stehen dann ihre volle Zeit. Auf der Bühne gäbe es keine Ecke, in der sie nichts verdecken.

## Rennen (Flug, Boden, Feldrennen, Proben, Übungslauf)

- **Oben eine Zeile:** Ausdauer, Uhr, Tempo, Platz, Tore bzw. Gelände, Pause, „Aufgeben“. Was im Lauf dazukommt (verpasste Tore), steht zuletzt vor dem freien Platz, damit nichts rückt. Auf schmaler Fläche oder mit großer Schrift entfallen erst die Strafzeit in Klammern (die Uhr zählt sie mit), dann das Tempo.
- **Die Streckenleiste liegt am oberen Bildrand**, die Wimpel der Gegner hängen an ihr. Im Band hätte sie eine zweite Zeile gebraucht. Tore, Brocken und Thermik beginnen darunter.
- **Zustände stehen nur da, wenn sie gelten**, links oben im Bild, hinter dem eigenen Drachen, wo nichts mehr kommt. Jeder hat seine feste Zeile und steht mindestens so lange, dass man ihn lesen kann.
- **Bedeckt** wird nur unten ein Streifen Boden (`BEDECKBAR` in `RennSpiel.svelte`).

## Zielschießen (Wettbewerb, Meisterschaft, Proben, Übungslauf)

- **Oben eine Zeile:** Sanduhr, Wind, Punkte und Platz bzw. Etappe, im Finale der Stand im Duell, in Proben „Ziele stehen noch“; rechts Pause, „Aufgeben“. Sanduhr und Wind stehen links und rücken nie. Ein sehr langer Name des Finalgegners wird gekürzt, ganz steht er auf dem Schild im Bild.
- **Unten eine Zeile:** „Halten zum Laden“ und die Tasten.
- **Die Zwischenwertung der Meisterschaft** liegt über dem Bild, ihr Knopf bekommt den Fokus. „Weiter“ im Band und Esc führen ebenso in die nächste Etappe.
- **Bedeckt** wird nur unten ein schmaler Streifen unter dem Schussbrett (`BEDECKBAR` in `ZielSpiel.svelte`). Oben bleibt alles frei: Gegen den Abfall hält die Hand weit über die hängenden Ziele.

## Kampf (Wettbewerb, Turnier, Proben, Übungskampf, Zweispieler)

- **Rechts eine schmale Spalte** (`neben`) auf eigenem Papier, in voller Höhe zwischen den Bändern: die Kommandos zweizeilig, darunter die Tasten, im Zweispieler-Kampf darüber „Am Zug“. Jeder Knopf hat schon Platz für „wirkt nur halb“, „Am Zug“ schon für „Wahl ändern“, damit nichts rückt.
- **Unten der Gangbericht** in zwei Spalten, in fester Höhe für den längsten Bericht (vier Zeilen). Das Band ist hier höher als eine Zeile Knöpfe, kostet aber auf 16:9 fast nichts: Weil die Spalte die Breite begrenzt, bliebe unter dem Bild ohnehin so viel frei. Neben den Kommandos bräuchte der Bericht eine breitere Spalte und passte mit großer Schrift trotzdem nicht ohne Scrollen.
- **Oben eine Zeile:** beide Parteien gleich breit, damit die Gangzahl nie rückt, dann Spickzettel, Pause, „Aufgeben“. Wird es eng, entfallen erst „höchstens“ und bei Lebenspunkten der Balken der Kraft (die Zahl bleibt), dann werden sehr lange Namen gekürzt.
- **Der Spickzettel (H) liegt links oben im Bild**, über dem eigenen Drachen und links vom Pult: Dort ist Himmel, und die Ansage steht rechts. Er steht nur, solange die Ansage zu deuten ist, und gibt das Bild frei, wenn die Drachen kämpfen. Auf schmalen Fenstern steht er unter den Kommandos.
- **Bedeckt** wird nichts: Der Hut des Richters reicht fast an den oberen Rand, gefallene Bänder liegen unten im Sand.

## Weitere Spiele

Ein Spiel folgt, indem es `fuellend` angibt und seine Anzeigen und Steuerung in schmale Bänder bringt. Proben und Übungsläufe folgen damit von selbst, denn ihre Fenster reichen die Angabe schon weiter. Ohne Fenster (Entwicklerseite) bleibt die Bühne, wie sie ist. „Karte lesen“ hat keine Spielbühne und bleibt im Fenster (Auftraggeber 2026-12-27).

## Verworfen

- *Steuerung frei über dem Bild:* In der Ringvorführung läge sie auf Taktleiste oder Drache.
- *Leiste im Lauf abbauen:* Der Raum dahinter würde zweimal neu eingepasst.

## Folgen

- Im Lauf ist nichts aus der Leiste zu sehen, auch Gold und Datum nicht. Räume, Post und Menü waren dort schon vorher gesperrt („Minispiel läuft noch“).
- Eine Fehlermeldung aus dem Lauf erscheint erst danach.
- `pruefung/oberflaeche-fuellend.pw.ts` hält Mindestanteil, Bänder und ihre Höhe, das Stehenbleiben von Bild und Anzeigen, den Fokus ohne Rahmen und die Rückkehr des Rahmens fest.
