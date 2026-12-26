# 0048 – Eigene Zuchtziele: wählen, was das Spiel anzeigt

- Status: angenommen (Auftraggeber am 2026-12-24: „Wunschmerkmale wählen, das Spiel zeigt passende Drachen und Eier“, vor 1.0); Einzelheiten am 2026-12-26 abgenommen
- Datum: 2026-12-24
- Betrifft: [Genetik](../systeme/genetik.md), [Forschung und Wissen](../systeme/forschung-und-wissen.md)

## Kontext

Der Standard des Verbands gibt je Art Zuchtziele vor. Wer auf etwas anderes züchtet, etwa einen blauen Drachen mit Geweih, musste sich das merken und jedes Tier selbst danach absuchen.

## Entscheidung

1. **Je Merkmal höchstens ein Ziel:** Farbe, Muster, Hörner, Rücken, Schwanz, Schillern. Es sind dieselben Wünsche wie bei den Lieferaufträgen (`AussehensWunsch`), damit Spiel und Spieler dieselben Worte benutzen.
2. **Die Ziele ändern keine Regel.** Kein Gold, kein Ruf, keine Wertung; in der Schau zählt weiter nur der Standard.
3. **Gewählt wird im Regal im Kontor** (Reiter „Eigene Zuchtziele“ neben dem Zuchtnotizbuch). Dort stehen auch die eigenen Drachen und Eier, die besten zuerst.
4. **Angezeigt wird es, wo man über Tiere entscheidet:** Steckbrief, Vergleich, Kinderstube, Paarungsbuch, Händlerin, Deckkatalog und Gelege. Ohne gewählte Ziele erscheint nirgends etwas.
5. **Am Ei zeigt es nur, was die Geräte zeigen.** Fehlt das nötige Gerät, steht dort „noch unbekannt“ (`WUNSCHZIEL_GERAETE`). Ein Test hält fest, dass die genannten Geräte alle Gene zeigen, von denen das Merkmal abhängt; sonst verriete das Ziel mehr als das Labor.

## Verworfen

- *Ziele auf Gene oder Werte:* Das Zuchtnotizbuch und die Prognose decken das ab; Merkmale versteht man ohne Genetik.
- *Belohnung für erreichte Ziele:* Dann wählte man leichte Ziele statt eigener.
- *Beim Ei „vielleicht“ mit Wahrscheinlichkeit:* wäre ein Labor zum Nulltarif.

## Folgen

- Neues optionales Feld `Spielstand.wunschziele`; ältere Stände laden weiter.
