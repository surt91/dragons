# 0011 – Zucht mit Ertrag: Idealstandard, Liga-Leiter, Anerkennung in Stufen

- Status: angenommen (vom Auftraggeber am 2026-11-11 bestätigt; Zahlen sind Startwerte für das Balancing)
- Datum: 2026-11-11
- Betrifft: [Säule 6](../00-vision.md#design-säulen) „Zucht entscheidet“, [Wettbewerbe](../systeme/wettbewerbe.md), [Arten und Hybride](../systeme/arten-und-hybride.md#von-der-kreuzung-zur-rasse)
- Belege: [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md), [Langzeit-Probe mit Variante D](../../prototypen/experimente/2026-11-konzept/langzeit/ERGEBNISSE.md), [Zuchtprogramm-Modell](../../prototypen/experimente/2026-11-konzept/zuchtprogramm/ERGEBNISSE.md)

## Kontext

Die Vision sagt: Zucht entscheidet. Die Langzeit-Probe über 15 Spieljahre zeigt, dass Zucht nach den heutigen Regeln nichts entscheidet:

- Gründer, F1, F2 und F3 haben alle ein Schau-Potenzial von 92–93. Der beste Nachkomme liegt 2 Punkte über dem besseren Gründer, bei harter Auslese mit 31 Schlüpfen 4 Punkte.
- Die Siegquote liegt ab dem zweiten Jahr flach bei etwa 29 %, egal wie gezüchtet wird.
- Ruf 100 ist im dritten Jahr erreicht. Die Regionalliga ist die höchste Liga und nur sechs Wochen im Jahr offen. Die NPC-Felder werden nie stärker.
- Eine eigene Rasse gelingt im Zuchtprogramm-Modell in 98 % der Läufe auch nach 20 Jahren nicht.

Die Ursache liegt im Standard. Er beschreibt den Durchschnitt der Art, deshalb erreichen schon Wildtiere eine Standardtreue von 85–99 %. Es gibt nichts zu erzüchten und nichts, wohin man aufsteigen könnte.

Eine Machbarkeitsprobe (Variante D) hat einen Idealstandard für den Funkendrachen und drei Ligen eingesetzt:

| | Standardtreue der Wildtiere (5 % / Median / 95 %) | Schau-Potenzial |
|---|---|---|
| heute | 85 / 93 / 99 | 86 / 93 / 97 |
| Idealstandard | 50 / 56 / 64 | 71 / 75 / 79, Maximum 96–100 |

Mit starker Auslese steigt der beste Nachkomme in 15 Jahren um 7–10 Punkte, das erste Podest in der Königlichen Liga fällt in das neunte Jahr, der erste Sieg in das zehnte bis zwölfte. Der bindungsorientierte Spieler mit 9 Schlüpfen kommt dagegen nur 2 Punkte voran. Der Idealstandard gibt der Zucht also ein Ziel, braucht aber den Durchsatz aus [ADR 0012](0012-jedes-ei-erzaehlt.md).

## Entscheidung

1. **Der Rassestandard beschreibt ein Ideal, nicht den Durchschnitt.**
   - Je Art verlangt der Standard bei 6–8 Merkmalen Ausprägungen, deren Allele in der Wildpopulation nur mäßig häufig sind (grob 10–30 %).
   - Ein typischer Gründer erreicht damit 55–65 % Standardtreue, eine durchgezüchtete Linie nahe 100 %.
   - Die meisten dieser Merkmale sind bei Mischerbigen sichtbar. Zwei bis drei sind rezessiv; dafür braucht man das Labor.
   - Ein Gründerpaar trägt nie alle Ideal-Allele. Markt, Deckdienste und Wildfänge bekommen dadurch eine Aufgabe, und Zertifikate („trägt Quaste“) einen Wert.
   - Das Ideal ist im Spiel zu sehen: als gemalte **Standardtafel** mit dem gezeichneten Idealdrachen im Verbandshaus und im Kontor.
2. **Drei Ligen bilden eine Leiter, die auf den Standard abgestimmt ist.**
   - Dorf: das Niveau guter Wildtiere. Die Gründer sind dort von Anfang an Podestkandidaten.
   - Regional: ein bis zwei Generationen gezielter Zucht voraus.
   - Königlich: eine fast durchgezüchtete Linie.
   - Alle Ligen haben das ganze Jahr über Veranstaltungen. Die Stärke der NPC-Felder wird aus dem Standard abgeleitet statt als feste Zahl gepflegt.
3. **Das Preisgeld wächst mit der Liga.** Zuchtfortschritt trägt so die Wirtschaft. Die Geldsenken wachsen mit, denn in der Probe häuft sich sonst Gold an.
4. **Anerkennung in Stufen.** Vor der eigenen Rasse stehen der **Farbschlag** (wenige Tiere über zwei Generationen, reinerbig in einem Merkmal) und der **Schlag** als Zwischenziele. Jede Stufe bringt eine eigene Schauklasse und einen Eintrag auf der Standardtafel.
5. **Die Schau altert.** Glanz und Kondition lassen im Alter nach wie die Rennleistung. Erfahrung gleicht das eine Weile aus. Erst damit gibt es einen Grund für den Generationswechsel.
6. **„Zuchtfortschritt je Generation“ wird eine feste Messgröße der Balancing-Probe.** Zielwerte zum Einstellen:
   - ein gezielter Generationsschritt bringt 3–5 Punkte Schau-Potenzial
   - das erste Regional-Podest fällt in das dritte bis fünfte Jahr
   - das erste Podest in der Königlichen Liga fällt in das achte bis zwölfte Jahr

## Erwogene Alternativen

- **NPC-Felder werden mit den Jahren stärker, der Standard bleibt:** Der Spieler fällt zurück, ohne besser züchten zu können.
- **Gründer mit Makeln, Standard bleibt der Durchschnitt:** Das ist eine einmalige Reparatur. Nach ein bis zwei Generationen steht der Bestand wieder an der Decke.
- **Fortschritt nur über das Rennen:** Die Startdisziplin der Funkendrachen bliebe ohne Zuchtertrag.

## Konsequenzen

- Positiv: Labor, Markt, Zucht und Wettbewerb bekommen ein gemeinsames Ziel. Der Einstieg wird leichter, weil die Gründer in der Dorfliga mithalten, und das Spätspiel bekommt eine Richtung.
- Positiv: Die geliebten Gründer sind keine Champions, ihre Enkel können es werden. Diese Spannung gehört zu einem Zuchtspiel.
- **Abhängigkeit:** Ohne den Durchsatz aus ADR 0012 kommt ein Spieler, der seine Drachen behält, kaum voran.
- **Datenarbeit:** Idealstandards für alle Arten des Kern-1.0, abgeleitete NPC-Felder, die Liga „Königlich“ als Typ, mehrere Ligen in derselben Woche. Die Probe brauchte dafür nur zwei Stellen in `spiel/wettbewerb.ts`.
- **Neu einstellen:** die Stufen der Leiter und die Wirtschaft. In der Probe war Regional mit +12 % zu schwach; erst etwa +25 % trennt gezüchtete von wilden Tieren. Zusätzliche Schauen haben das Preisgeld von etwa 2600 auf 7000–8700 Gold im Jahr gehoben.
- **Risiko:** Ein Ideal je Art kann alle Spieler zum selben Drachen führen. Dagegen wirken Farbschläge als eigene Klassen, wechselnde Moden, Richtervorlieben und am Ende die eigene Rasse mit eigenem Standard.

## Umsetzung im Langzeit-Slice (Startwerte, 2026-11-11)

- **Idealstandard** für Funkendrache, Glutdrache und Wyvern mit je sieben Merkmalen. Ausgangspunkt für den Funkendrachen sind die Werte der Machbarkeitsprobe (`prototypen/experimente/2026-11-konzept/langzeit/d/overrides.ts`). Zielverteilung der Wildtiere: Standardtreue 50 / 56 / 64 % (5 % / Median / 95 %); ein Test prüft das je Art.
- **Ruf nach Liga gedeckelt** (ergänzt nach der Zahlen-Abstimmung). Wer bekannter werden will, muss aufsteigen:
  - Platzierungen und Jahres-Ehrungen der Dorfliga bringen nur Ruf, solange er unter 25 liegt, die der Regionalliga, solange er unter 60 liegt.
  - Zucht und Handel (Halterbriefe, Vermittlung, Verkauf, Farbschlag) bringen Ruf nur bis zum Deckel der höchsten Liga, in der das Gestüt schon auf dem Podest stand, höchstens bis 60.
  - Je Festtag gibt es nur einmal Ruf, für den besten eigenen Platz.
  - Zielwerte: Ruf 25 im zweiten bis dritten Jahr, Ruf 60 im sechsten bis achten, Ruf 100 nicht vor dem zwölften.
- **Ligen:** Dorf (Ruf 0), Regional (Ruf 25), Königlich (Ruf 60). Die Schau-Stärke der NPCs ist ein Anteil am Ideal je Liga und wird aus dem Standard berechnet. Startwerte aus der Probe: Dorf etwa auf dem Niveau guter Wildtiere, Königlich etwa 25 % darüber, Regional dazwischen, aber so hoch, dass trainierte Gründer dort nicht sofort aufs Podest kommen.
- **Preisgeld (Platz 1–3):** Dorf 190 / 110 / 70, Regional 320 / 190 / 110, Königlich 520 / 310 / 180; Meisterschaft mal 1,5.
- **Farbschlag** als erste Stufe der Anerkennung:
  - mindestens 3 lebende Tiere aus eigener Zucht (im Stall oder im Zuchtbuch) aus mindestens 2 Generationen
  - alle reinerbig für dieselbe Ausprägung eines sichtbaren Mendel-Merkmals, die vom Standard der Art abweicht (zum Beispiel Albino)
  - Inzuchtkoeffizient jedes Tiers unter 0,25
  - Anmeldung beim Verband für 100 Gold; der Spieler benennt den Farbschlag. Lohn: Urkunde, Ruf +10, Eintrag auf der Standardtafel.
  - Schlag, Rasse und eigene Schauklassen folgen in Phase 5.
- **Schau altert:** Der Altersfaktor wirkt auch auf den Schau-Basiswert.
- **Balancing-Ziele** wie oben unter Punkt 6; die Langzeit-Probe misst sie.

## Nachtrag 2026-11-17: Gründerwerkstatt

„Ein Gründerpaar trägt nie alle Ideal-Allele“ gilt für **erzeugte** Gründer (klassischer Start, Gründungsmarkt, Deckrüden, Händler), nicht für die Gründerwerkstatt. Dort dürfen Ideal-Allele eingebaut werden, wenn die Gründungspunkte reichen (Entscheidung des Auftraggebers vom 2026-11-17); eine eigene Grenze gibt es nicht. Ein Paar mit allen Ideal-Allelen reinerbig kostet etwa 380 Punkte und ist damit nur in der Sandbox zu haben. Siehe [ADR 0031](0031-spielstart-gruendung-werkstatt-markt.md).
