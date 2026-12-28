# 0049 – Eigener Festtag: das Gestüt lädt zum Hoffest

- Status: angenommen (Auftraggeber am 2026-12-24, ursprünglich nach 1.0, am 2026-12-27 vorgezogen); Einzelheiten abgenommen am 2026-12-28
- Datum: 2026-12-24
- Betrifft: [Wettbewerbe](../systeme/wettbewerbe.md), [Wirtschaft](../systeme/wirtschaft-und-progression.md); ergänzt 0013 (Saisonkalender) und 0027 (Rivalen mit Gesichtern)

## Kontext

Im späten Spiel sammelt sich Gold, für das es kein Ziel mehr gibt. Die Rivalen kennt man aus Briefen und Ranglisten, kann ihnen aber selbst nichts Gutes tun.

## Entscheidung

Vom Auftraggeber (2026-12-24):

1. **Einmal im Jahr lädt das Gestüt zu einem eigenen Fest ein.** Gewählt werden Disziplin, Stufe des Preisgelds und Gäste unter den bekannten Rivalen mit Gesicht. Ausgetragen wird mit den vorhandenen Wettbewerben und Minispielen.
2. **Eigene Drachen dürfen antreten** und können das Preisgeld gewinnen, wie bei jedem Wettbewerb.
3. **Das Gold bringt vor allem Ruf und ein besseres Verhältnis zu den Gästen.** Es gibt kein Eintrittsgeld.
4. **Es bleibt eine Ausgabe.** Bewirtung und Gäste kosten so viel, dass auch beim besten eigenen Ergebnis spürbar Gold fehlt. Ein Test sichert das für alle Stufen, Gästezahlen und Schwierigkeitsgrade.

Festgelegt beim Bau, abgenommen am 2026-12-28 (Zahlen in `daten/eigenes-fest.ts` und `daten/rivalen.ts`):

5. **Drei Stufen, je Liga eine.** Die Stufe bestimmt Preisgeld, Bewirtung, Zahl der Gäste und die Klasse der Ausschreibung (Dorf, Regional, Königlich). Damit steht die Gegnerstärke fest, ohne eigene Regeln.
6. **Termin:** zwei Wochen nach der Einladung; fällt das auf einen Festtag, eine Woche später. Je Spieljahr ein Fest. Bezahlt wird mit der Einladung, abgesagt wird nicht.
7. **Fünf Ausschreibungen:** Schau, Flugrennen, Bodenrennen, Zielschießen, Kampf (als K.-o.-Turnier). Es gibt nur diesen einen Wettbewerb, ohne Meisterschaft und ohne Startgebühr. Er zählt nicht in Jahreswertung und Kampfliga.
8. **Gäste treten sicher an** und bringen ihre Lieblingsart mit, wo die Klasse es zulässt. Die übrigen Plätze füllt das Land wie sonst.
9. **Ruf nach dem Fest** höchstens bis zum Deckel der Stufe (`rufBis`). Beim Großen Hoffest und beim Prunkfest ist das der Deckel der Liga, sonst höbe Gold ein Gestüt an der Leiter der Ligen vorbei. Das Kleine Hoffest wirkt weiter als die Dorfliga: Deren Deckel ist nach etwa zwei Jahren erreicht. Höhe des Rufs und dieser Deckel: vom Auftraggeber am 2026-12-25 entschieden.
10. **Verhältnis:** Punkte je Rivale mit den Stufen „bekannt“, „geschätzt“ und „befreundet“, zu sehen im Dossier. Bisher bringt nur das Fest Punkte. Abgefragt wird es über `rivalenVerhaeltnis` und `verhaeltnisMindestens`; Zuchttausch und Besuche bauen darauf auf.
11. **Nach dem Fest schreibt ein Gast** einen Dankesbrief; darunter stehen Ruf und Verhältnis.

## Verworfen

- *Preisgeld und Klasse getrennt wählen:* Hohes Preisgeld gegen schwache Gegner wäre immer die beste Wahl.
- *Flug- und Bodenrennen zugleich:* Dann gäbe es das Preisgeld zweimal.
- *Verhältnis aus der Bilanz ableiten:* Die Bilanz sagt, wer besser ist, nicht wer sich mag.
- *Gäste nur im Spielstand nachschlagen:* Bilanz, Ranglisten und Pokale brauchen das Feld eines Fests noch nach Jahren. Stände im Spielstand nur das letzte Fest, gingen ältere verloren; alle aufzuheben hieße eine wachsende Liste.

## Folgen

- Die Kennung des Fests enthält den Schlüssel der Ausschreibung (Stufe, Art, Gäste). Er wird in einer festen Tabelle aller möglichen Ausschreibungen gesucht, nicht zerlegt. So bleibt `veranstaltung(id)` eine reine Funktion. Die Schlüssel gehören zur gespeicherten Form.
- Neue optionale Felder `Spielstand.eigenesFest` (fehlt = noch nie eingeladen) und `RivalenStand.verhaeltnis` (fehlt = 0 Punkte); ältere Stände laden weiter, die Version bleibt.
- Neuer Siegertitel „Sieger Hoffest: …“ (`festtag: 'eigen'`).
- Der simulierte Spieler lädt nur mit dem Profil `hoffest` ein; die übrigen Proben bleiben vergleichbar.

## Nachtrag 2026-12-28: Bild des Hoffests

Das Fenster „Hoffest“ zeigt den geschmückten Hof. Die Drachen darauf sind nicht gemalt, sondern eigene (Wunsch des Auftraggebers): die zwei mit der engsten Bindung, die gerade daheim und keine Schlüpflinge mehr sind. Die Auswahl nach Bindung ist abzunehmen. Plätze und Auswahl: `packages/app/src/raeume/hoffest.ts`.
