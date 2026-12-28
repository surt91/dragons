# 0053 – Zuchttausch mit Rivalen: ein Ei gegen ein Ei

- Status: angenommen (Auftraggeber am 2026-12-24, ursprünglich nach 1.0, am 2026-12-27 vorgezogen); Einzelheiten abgenommen am 2026-12-28
- Datum: 2026-12-24
- Betrifft: [Aufzucht](../systeme/aufzucht.md), [Wirtschaft](../systeme/wirtschaft-und-progression.md); ergänzt 0027 (Rivalen mit Gesichtern) und baut auf 0049 (Verhältnis) auf

## Kontext

Frisches Blut kommt bisher vom Händler und aus dem Deckkatalog: Tiere ohne Vorgeschichte. Die Rivalen führen eigene Linien, deren Aushängeschilder man aus dem Ring kennt. Und das Verhältnis zu ihnen (ADR 0049) öffnet noch nichts.

## Entscheidung

Vom Auftraggeber (2026-12-24):

1. **Mit einem Rivalen lässt sich ein Ei gegen ein Ei tauschen**, abhängig vom Verhältnis.
2. **Das Ei stammt erkennbar aus seiner Linie:** frisches Blut mit Geschichte statt aus dem Katalog.

Festgelegt beim Bau, abgenommen am 2026-12-28 (Zahlen in `daten/zuchttausch.ts`):

3. **Verhältnis:** Ab „geschätzt“ bietet ein Züchter ein Ei an, ab „befreundet“ zwei Geschwister zur Wahl.
4. **Häufigkeit:** je Züchter ein Tausch im Spieljahr, im ganzen Gestüt höchstens zwei.
5. **Herkunft:** Ein Elternteil ist das Aushängeschild des laufenden Jahres, der andere ein Tier desselben Gestüts. Beide kommen als fremde Tiere in den Stand, dazu der Vorgänger des Aushängeschilds als Großelter.
6. **Verwandtschaft:** Die ganze Linie der Aushängeschilder steht im Stammbaum. Eier desselben Züchters gelten deshalb als verwandt, auch über mehrere Jahre und Generationen.
7. **Gegengabe:** ein ungebrütetes Ei aus eigener Zucht, für das ein Halter mindestens so viel zahlt wie für das angebotene. Ein eingetauschtes oder geschenktes Ei nimmt kein Züchter. Der Vergleich nutzt nur Art und Titel der Eltern, nie die Gene.
8. **Festes Angebot:** Es folgt aus Weltsamen, Züchter und Spieljahr und wechselt nur zum Jahreswechsel. Neu laden oder erneut öffnen ändert nichts.
9. **Was man sieht:** Schale, Art und Eltern, wie bei jedem Ei ohne Gerät. Die eigenen Geräte schauen erst hinein, wenn das Ei in der Eierkiste liegt. Der Züchter gibt kein Ei mit einer ausgebrochenen Erbkrankheit her; ob es Träger ist, sagt er nicht.
10. **Seltene Arten** tauscht ein Züchter erst ab dem Ruf, ab dem auch Händler und Deckkatalog sie zeigen.
11. **Ort:** im Dossier des Züchters, wo auch das Verhältnis steht. Der Tausch hebt das Verhältnis um einen Punkt; dazu kommt ein Brief.

## Kein Goldgewinn

- **Eintauschen und abgeben:** Weil die Gegengabe mindestens gleich viel wert ist, bringt das nie Gold. Ein Test sichert es über Seeds, Züchter und Rufstufen.
- **Aufziehen und verkaufen:** Das bleibt erlaubt wie bei jedem Drachen. Ein ausgewachsener Drache aus dem Tausch ist im Mittel nur wenige Prozent mehr wert als einer aus zwei gewöhnlichen Tieren derselben Art oder nach einem Deckrüden; auch das hält ein Test fest. Mehr bringt nur der Sprung zu einer teureren Art (bis etwa 150 Gold, Himmels- statt Funkendrache), und dafür braucht die Gegengabe Eltern mit Titeln. Dieser Weg lohnt höchstens zweimal im Jahr und kostet die Aufzucht. Eine eigene Grenze für den Verkaufserlös ist deshalb nicht nötig.

## Verworfen

- *Der Rivale verlangt bestimmte Merkmale im Ei:* Seine Zusage würde verraten, was erst ein Gerät zeigt.
- *Aufpreis in Gold:* Dann wäre es ein Kauf, und der Deckkatalog bietet das schon.
- *Tausch nur bei freiem Nest:* Ein Nest kann in der nächsten Woche frei werden. Das Fenster zeigt die freien Nester; das Ei wartet wie jedes andere in der Eierkiste.

## Folgen

- Neues optionales Feld `RivalenStand.tausch`: je Rivale die Woche des letzten Tauschs (fehlt = noch nie). Es wächst nicht über die Zahl der Rivalen hinaus; ältere Stände laden weiter, die Version bleibt.
- Je Tausch kommen höchstens drei fremde Tiere in den Stand, im Mittel weniger, weil das Aushängeschild mehrere Jahre bleibt.
- Der Tausch sperrt nichts. Der simulierte Spieler tauscht nicht; die Proben bleiben vergleichbar.
