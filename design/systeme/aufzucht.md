# Aufzucht: Brut, Futter, Training, Pflege

Status: Entwurf · Überarbeitet nach dem [Konzept-Review](../reviews/2026-11-06-konzept-review.md) und der Neuausrichtung auf wenige Drachen ([ADR 0007](../entscheidungen/0007-wenige-drachen-tiefe-bindung.md)) · Verwandte Dokumente: [Genetik](genetik.md), [Attribute](attribute.md), [Drachenleben](drachenleben.md)

## Brut

- **Gelegegröße 1–3 Eier** ([ADR 0007](../entscheidungen/0007-wenige-drachen-tiefe-bindung.md)): Art-Basis Funkendrache 2, Wyvern 2, Glutdrache 1–2, Lindwurm 1; das Gen `CLUTCH` verschiebt um höchstens ±1. Jedes Ei ist ein Ereignis.
- **Zuchtreife ab einem Jahr** (24 Wochen), **Legepause 12 Wochen** nach jedem Gelege (höchstens zwei Gelege pro Jahr und Weibchen). Eine Verpaarung gelingt je nach Fruchtbarkeit nicht immer.
- **Auswählen statt alles ausbrüten:** Eier müssen nicht ausgebrütet werden. Wer eine Schierlampe hat, sieht vorher hinein und entscheidet. Übrige Eier lassen sich verkaufen oder dem Verband überlassen. Gelagert werden können sie höchstens zwei Wochen.
- **Bruttemperatur** (geregelt über die Brutkammer):
  - bestimmt die Brutdauer,
  - kann bei hohen Werten genetische Männchen zu Weibchen umkehren ([Genetik](genetik.md#geschlecht)),
  - verschiebt zusammen mit dem Brutort die Elementausprägung leicht.
- **Feuchtigkeit und Nistmaterial** beeinflussen die Schlupfrate.
- **Brutort**: Habitate (Vulkanhöhle, Eisgrotte …) prägen das Ei.
- **Eier lesen**: Farbe und Muster der Schale sind eine feste, lernbare Funktion weniger Gene (Element, Melanin, Mustertyp). Erfahrene Spieler lesen Schalen wie echte Züchter; dieses Wissen ersetzt kein Gerät. Mit der **Schierlampe** sieht man ins Ei: Geschlecht, Vitalität und Elementanlage ([Forschung und Wissen](forschung-und-wissen.md)).
- **Brutpflege**: Mütter mit hohem Brutpflege-Instinkt verbessern Schlupfrate und Startwerte. Der Spieler kann selbst Brutpflege leisten (1 Tagewerk, [Drachenleben](drachenleben.md#die-woche-des-züchters-tagewerke)); das stärkt die frühe Bindung.
- **Schlupf und Namensgebung**: Jeder Schlupf ist eine kleine Szene im Bruthaus, danach benennt der Spieler den Drachen. Das Lebensbuch beginnt.

## Lebensphasen

| Phase | Dauer (Entwurf) | Schwerpunkt |
|---|---|---|
| Ei | 2 Wochen | Brutbedingungen, Brutpflege |
| Schlüpfling | 2 Wochen | Ernährung legt den Grundstein für die Endgröße; Bindung wächst am schnellsten |
| Jungdrache | 4 Wochen | kritisches Wachstumsfenster, erstes Training, Eigenheiten bilden sich |
| Halbstarker | 6 Wochen | Hauptphase des Trainings, Jugendwettbewerbe |
| Adult: Blüte | bis etwa 7 Jahre | Wettbewerbe, Ausflüge, Zucht ab einem Jahr |
| Adult: Veteran | ab etwa 8 Jahren | körperlich langsam schwächer, Erfahrung hoch, Veteranenklassen |
| Alt | ab 10–16 Jahren (`LIFE`) | Ruhestand auf der Sonnenwiese, Mentor; Abschied mit etwa 14–22 Jahren |

Zeiteinheit ist die Spielwoche, ein Spieljahr hat 24 Wochen ([Kalender](wirtschaft-und-progression.md#zeit-und-kalender)). Ein Drache ist nach etwa 14 Wochen erwachsen und nach einem Jahr zuchtreif. Die Jugend bleibt kurz und dicht, das Erwachsenenleben ist lang ([ADR 0007](../entscheidungen/0007-wenige-drachen-tiefe-bindung.md)).

- **Ziel:** Ein Drache begleitet den Spieler über viele Spielstunden; die Gründer gehen etwa zur Mitte einer Partie in den Ruhestand.
- Eine Generation dauert etwa ein Spieljahr (geschätzt 45–75 Minuten echte Spielzeit). Den frühen Puzzle-Einstieg trägt das Lehrgen: Schon das erste Ei der Gründer kann ein Albino sein.
- Ereignisse in fast jeder Woche kommen nicht mehr aus versetzten Gelegen, sondern aus dem Drachenleben: Briefe, Ausflüge, Wettbewerbe, Eigenheiten, Besuch.
- Die genauen Werte werden im Prototyp ausbalanciert.

## Futter

### Modell

Jedes Futter liefert einen **Nährstoffvektor**: Protein, Fett, Mineralien, Vitamine/Pigmente, Elementarstoff. Jede Art hat je Lebensphase einen **Bedarfsvektor**. Die Abweichung entscheidet:

- **Bedarf gedeckt** → volles Wachstum, die Ausprägung kann ihr Potenzial erreichen.
- **Mangel** → Wachstum gebremst; im kritischen Fenster bleibt die Endgröße dauerhaft kleiner.
- **Überschuss** → Gewicht ↑ (Masse ↑, Geschwindigkeit ↓); zu viel Elementarstoff führt zu Verdauungsproblemen.

### Futtersorten (Entwurf)

| Futter | Wirkung | Besonderheit |
|---|---|---|
| Hammel, Wild | Protein → Muskeln, Stärke | Standardfutter, saisonal günstig |
| Fisch | Fett → Ausdauer, Schuppenglanz | Leibspeise der Gezeitendrachen |
| Kohle, Schwefel | Elementarstoff Feuer → Odem | anderen Arten liegt es schwer im Magen |
| Eisblüten | Elementarstoff Eis | nur im Winter frisch |
| Erze, Kristalle | Mineralien → Schuppenhärte | färben leicht ein (Kupfer → Grünschimmer) |
| Beeren, Blüten | Pigmente → Farbintensität | wie Karotinoide beim Flamingo |
| Kräuter | Konstitution, Gemüt | Beruhigungskraut vor der Schau |
| Raritäten (Mondmoos, Sternenstaub) | Spezialeffekte | teuer, selten, evtl. leicht erhöhte Mutationsrate |

### Vorlieben

Jeder Drache hat ein Lieblingsfutter und Abneigungen. Das Lieblingsfutter hebt Stimmung und Bindung. Vorlieben sind teilweise erblich.

### Eigene Futterproduktion (später)

Schafweide, Fischteich, Kräutergarten, Kristallmine – als Nebenökonomie im [Gestüt-Ausbau](wirtschaft-und-progression.md#gestüt-ausbau).

## Training

- Trainingsanlagen pro Disziplin: Kampfring, Flugparcours, Schießstand, Präsentationsring, Schwimmbecken.
- Training hebt die Ausprägung **bis zum Potenzial**; je näher am Potenzial, desto langsamer.
- Intelligenz bestimmt die Lernrate.
- **Übertraining** → Erschöpfung, Verletzungsrisiko, Stimmung ↓.
- Techniken (Kampfmanöver, Flugfiguren, Posen) lernt ein Drache von seinem **Coach** oder von **Mentoren** (ältere Drachen im Gestüt), bis zu 4 aktive ([Laufbahn](drachenleben.md#laufbahn-und-erfahrung)).
- **Selbst trainieren oder Coach:** Der Coach bringt mehr Fortschritt, das eigene Training (1 Tagewerk) bringt Bindung.

## Pläne und persönliche Zuwendung

- **Futterplan und Wochenprogramm** je Drache laufen automatisch weiter: Das Personal (bzw. am Anfang der Stallbursche) führt sie aus. Im Stall sieht man den Futterplan im Trog ([Raumansichten](../oberflaeche/raumansichten.md#raumkatalog)).
- **Persönliche Zuwendung** über 5 Tagewerke pro Woche kommt obendrauf: selbst trainieren, pflegen, spielen, Technik üben, Ausflug, Brutpflege ([Drachenleben](drachenleben.md#die-woche-des-züchters-tagewerke)).
- Ein **Wochenbericht** in Briefform fasst zusammen, was passiert ist: Schlupf, Phasenwechsel, Krankheit, Richterwechsel, Unwetter, Marktbewegungen und kleine Geschichten der Drachen.

## Pflege

- **Bindung** wächst durch Füttern, Pflege und gemeinsame Zeit. Sie ist nicht genetisch, hat Stufen und wirkt im Wettbewerb ([Drachenleben](drachenleben.md#bindung)).
- **Stimmung**: Futter, Hort, Zuwendung, Gesellschaft, Wetter; sichtbar an Pose und Animation im Stall.
- **Gesundheit**: Krankheiten, Parasiten, Verletzungen; die Tierärztin heilt und beugt vor. Kein Tod durch Krankheit ([Drachenleben](drachenleben.md#gesundheit)).
- **Schauvorbereitung**: Schuppen polieren, Krallen pflegen (Tagewerk „Pflegen“).

## Alter und Ruhestand

Siehe [Drachenleben](drachenleben.md#alter-abschied-und-vermächtnis): Veteranen bleiben durch Erfahrung konkurrenzfähig. Alte Drachen gehen auf die Sonnenwiese und werden Mentoren. Am Ende eines langen Lebens nehmen sie würdevoll Abschied und bekommen ein Porträt in der Ahnengalerie.
