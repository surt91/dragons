# 0054 – Besuch auf dem Gestüt: Gäste wollen einen bestimmten Drachen sehen

- Status: angenommen (Auftraggeber am 2026-12-24, ursprünglich nach 1.0, am 2026-12-27 vorgezogen); Einzelheiten abgenommen am 2026-12-29
- Datum: 2026-12-24
- Betrifft: [Drachenleben](../systeme/drachenleben.md), [Wirtschaft](../systeme/wirtschaft-und-progression.md); ergänzt 0027 (Rivalen mit Gesichtern), 0030 (Pinnwand) und 0049 (Verhältnis)

## Kontext

Auf dem Hof ist man meist allein. Rivalen begegnen einem nur auf Festen und in Briefen, das Dorf kommt kaum vor. Es fehlt ein kleiner Anlass, einen Drachen einfach nur herzuzeigen.

## Entscheidung

Vom Auftraggeber (2026-12-24, Ideen-Pool):

1. **Ab und zu besucht jemand das Gestüt und möchte einen bestimmten Drachen sehen.** Es kommen Rivalen, darunter die Gräfin, oder Kinder aus dem Dorf.
2. **Es ist ein warmer Moment, kein Auftrag.** Er stärkt Bindung oder Verhältnis und steht danach im Lebensbuch. Es gibt kein Gold, und Absagen oder Verpassen kostet nichts.

Festgelegt beim Bau, abgenommen am 2026-12-29 (Zahlen und Texte in `daten/besuch.ts`):

3. **Häufigkeit:** frühestens ab Woche 12, danach mindestens 14 Wochen Abstand, dann jede Woche eine Chance von einem Fünftel. Das sind ein bis zwei Besuche im Spieljahr. Es gibt nie zwei zugleich, und in einer Festwoche kündigt sich keiner an.
4. **Keine Unterbrechung:** Der Besuch hält „Weiter“ nicht an. Er kommt als Brief und hängt vier Wochen an der Pinnwand.
5. **Gäste:** die Dorfkinder und die fünf Züchter, sobald man ihnen begegnet ist. Wer dem Gestüt nähersteht, kommt öfter; ein Hoffest zahlt sich so auch hier aus. Derselbe Gast kommt nicht zweimal hintereinander, wenn auch andere infrage kommen.
6. **Wünsche:** eine Farbe, ein Muster, ein schillerndes Kleid, eine Art, ein Wesenszug, ein Jungtier oder ein Sieger. Jeder Gast hat eigene Vorlieben. Farbe, Muster und Schillern prüft dieselbe Regel wie bei den Lieferaufträgen.
7. **Nur Erfüllbares:** Gewünscht wird nur, was ein anwesender Drache jetzt erfüllt und am Ende der Frist noch erfüllen würde. Danach kann er trotzdem verkauft sein oder verreisen.
8. **Zeigen:** ein Klick, einmal je Besuch. Auch Ruheständler, Schlüpflinge und geschonte Drachen dürfen sich zeigen, abwesende nicht. Es kostet keinen besonderen Tag.
9. **Folgen:** Der Drache gewinnt etwas Bindung, bei den Dorfkindern etwas mehr. Bei einem Züchter steigt das Verhältnis um 1. Ruf gibt es keinen.
10. **Man weiß, wer kommt** (Auftraggeber zu G5, 2026-12-28): Das Besuchsfenster sagt vor dem Zeigen, wer da ist und warum. Anlass und Schlussszene gehören zum Brief, der den Besuch angekündigt hat; `Besuch.brief` merkt sich, welcher es war.

## Verworfen

- *Wunsch als Lieferauftrag ohne Lohn:* Aufträge werden angenommen, haben eine Frist und können platzen. Das wäre die Pflicht, die ein Besuch nicht sein soll.
- *Halt bei „Weiter“:* noch eine Unterbrechung für etwas, das man ohne Schaden verpassen darf.
- *Kleiner Ruf:* Er bräuchte einen Deckel je Liga und machte aus dem Besuch wieder eine Lohnfrage.
- *Liste vergangener Besuche:* Das Lebensbuch des Drachen erinnert schon daran.

## Folgen

- Neues optionales Feld `Spielstand.besuch` mit dem letzten Besuch (fehlt = noch nie einer). Ob er vorbei ist, folgt aus der Woche. Ältere Stände laden weiter, die Version bleibt.
- Neue Werte: Briefart `besuch` mit eigenem kleinem Stapel, Lebensbuchart `besuch` (wird bei langen Leben gekappt), Pinnwandart `besuch`.
- Eigener Zufallsstrom; bestehende Ströme und Briefkennungen bleiben gleich.
- Der simulierte Spieler zeigt nur mit dem Profil `besuche` Drachen; die übrigen Proben bleiben vergleichbar. Ein Besuch sperrt nichts.
