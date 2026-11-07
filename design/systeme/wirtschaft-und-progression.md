# Wirtschaft und Progression

Status: Entwurf · Überarbeitet nach dem [Konzept-Review](../reviews/2026-11-06-konzept-review.md) und der Neuausrichtung auf wenige Drachen ([ADR 0007](../entscheidungen/0007-wenige-drachen-tiefe-bindung.md)) sowie das begehbare Gestüt ([ADR 0008](../entscheidungen/0008-begehbares-gestuet-raumansichten.md))

## Einnahmen

Grundsatz: **Leistung statt Masse.** Mit 3–8 Drachen verdient man sein Geld durch wenige, gute Tiere und ihre Erfolge.

- **Preisgelder** aus Wettbewerben – die wichtigste laufende Einnahme.
- **Deckdienste**: Eigene Champions decken gegen Gebühr; ihr Preis steigt mit Titeln.
- **Vermittlung** von Eiern, Jungdrachen und ausgebildeten Drachen an Interessenten mit Namen und Profil (Wertschöpfungskette: je mehr Aufzucht, desto höher Preis und Risiko). Gute Vermittlungen steigern den Ruf ([Drachenleben](drachenleben.md#abgeben-und-vermitteln)).
- **Aufträge** von NPCs.
- **Ausflugsfunde** (Kräuter, seltenes Futter; Hortschätze nur gegen den Willen des Drachen).
- Später: Überschüsse der Futterproduktion.

## Ausgaben

Futter, Stallplätze und Habitate, Personal (Pfleger, Coaches, Wissenschaftler), Geräte, Zertifikate, Startgebühren, Tierarzt, Expeditionen.

## Kapazität und Geldsenken

Ohne Grenzen und Senken explodieren Drachenzahl und Kontostand, und es gäbe keinen Grund, sich von Tieren zu trennen. Zahlen sind Startwerte fürs Balancing.

- **Boxen im Stall** sind die wichtigste Kapazitätsgrenze: **3 Boxen** zu Beginn, 5 im Fachwerkstall, 8 im Steinstall ([ADR 0007](../entscheidungen/0007-wenige-drachen-tiefe-bindung.md)). Eier und Schlüpflinge im Bruthaus zählen nicht, Ruheständler leben auf der Sonnenwiese (2 Plätze, ausbaubar auf 4). Weil der Platz knapp ist, sind Ausbrüten, Behalten und Abgeben echte Entscheidungen. Wer ab dem Jungdrachen keine Box hat, kommt gegen eine Gebühr in die Notunterbringung (und ist missmutiger).
- **Laufender Unterhalt** pro Drache und Woche (Futter nach Plan, Grundpflege), dazu eine **Verbandsgebühr** pro eingetragenem Zuchttier und Jahr.
- **Marktsättigung**: Wer viele Tiere derselben Art oder mit denselben Merkmalen verkauft, drückt den Preis; der Markt erholt sich über die Jahreszeiten. Bei wenigen Eiern spielt das eine kleinere Rolle als früher geplant, verhindert aber reine Eierproduktion.
- **Ruf als „Vermehrer“**: Massenverkauf mittelmäßiger Tiere senkt den Ruf. Wenige, gute Tiere steigern ihn.
- **Weiche Insolvenz**: Gerät das Gestüt in die roten Zahlen, übernimmt ein Gönner die Schulden gegen Deckrechte oder einen Drachen. Das ist ärgerlich, aber kein Spielende.
  - **Angeschriebenes Nenngeld (Entscheidung 2026-11-07):** Damit ein Gestüt mit leerer Truhe nicht festsitzt, schreibt das Festkomitee der Dorfliga die Startgebühr an und behält sie vom Preisgeld ein. Ohne Preisgeld bleibt sie als Schuld, die am Wochenende notfalls der Gönner übernimmt. So kann man sich über Leistung wieder herausarbeiten, ohne einen Drachen verkaufen zu müssen. Die Regionalliga schreibt nicht an.
  - Verworfen wurde ein Notgroschen vom Gönner: Er brächte bei jedem Einspringen Geld ohne Gegenleistung und würde die Notlage eher verlängern.

## Markt

- **Dynamische Preise** nach Angebot, Nachfrage, Mode und Marktsättigung (siehe oben).
- Preisfaktoren eines Drachen: Art bzw. Rasse, Attribute, Aussehen, Seltenheit, **Stammbaum und Titel**, Alter, Gesundheit.
- **Auktionen** für besondere Tiere.
- **Deckdienste kaufen**: Zugriff auf die Gene eines fremden Champions, ohne ihn zu besitzen. Die Zahl der Deckakte pro Champion und Saison ist begrenzt (Fruchtbarkeit), der Preis hängt an seinen Titeln, und Rivalen mit schlechter Beziehung lehnen ab.
- Ein Ankauf ist immer ein Risiko: Vor dem Kauf sieht man nur das Aussehen und die Zertifikate des Verkäufers; das eigene Labor untersucht das Tier erst danach ([Fremde Tiere](forschung-und-wissen.md#fremde-tiere)).

## Aufträge

Konkrete Zuchtziele mit Belohnung, z. B.:
- „Die Feuerwehr von Kaltfurt sucht einen Frostdrachen mit hoher Ausdauer.“
- „Die Gräfin wünscht einen weißen Drachen zur Hochzeit.“
- „Die Postgilde kauft drei Langstreckenflieger mit Ausdauer über 70.“

**Gebrauchskreuzungen**: Viele Aufträge verlangen Leistung, nicht Rassereinheit. Hier haben F1-Kreuzungen mit ihrem Vitalitätsbonus ihren legitimen Platz, neben der Reinzucht für Schauen und Rassen.

## Rivalen

- 4–6 NPC-Gestüte mit Gesichtern: Züchter mit Porträt und Persönlichkeit, eigene Linien, Vorlieben und Ziele sowie 1–3 Aushängeschild-Drachen, die man auf den Festplätzen wiedertrifft ([Drachenleben](drachenleben.md#rivalen-mit-gesichtern)).
- Sie züchten im Hintergrund weiter (vereinfachte Simulation), treten in Wettbewerben an und bieten auf dem Markt an.
- Rivalen reagieren auf Moden und auf die Erfolge des Spielers (kaufen z. B. seine Nachzucht).
- **Beziehungswert**: Rivalen tauschen Deckdienste, werben Coaches ab oder verweigern Geschäfte, je nachdem, wie man mit ihnen umgeht.
- Für das Kern-1.0 reicht eine einfache Simulation: Die Linien der Rivalen „driften“ über Tabellenwerte, statt wirklich gezüchtet zu werden ([Roadmap](../roadmap.md)).

## Ruf

- Wächst durch Titel, gute Verkäufe und erfüllte Aufträge.
- Schaltet höhere Ligen, bessere Händler, seltene Aufträge und Personal frei.
- Sinkt durch Massenverkauf mittelmäßiger Tiere („Vermehrer“).
- **Im zweiten Vertical Slice** (Startwerte, `RUF` im Kern): Ab Ruf 20 ist die Regionalliga offen. Darüber steigen die Verkaufserlöse für Drachen und Eier um 0,25 % je Rufpunkt (bis +20 % bei Ruf 100), und ab Ruf 50 bietet beim Händler zusätzlich eine namhafte Zucht ein gut ausgebildetes Tier mit zwei Zertifikaten an. Ligen, Aufträge und Personal nach Ruf folgen in Phase 5.
- **Zwingername**: Das Gestüt hat einen Namen, der Teil des Namens aller eigenen Zuchttiere wird („… vom Aschenhorst“).

## Gestüt-Ausbau

Jedes Gebäude hat bis zu drei Ausbaustufen. Jede Stufe ist **sichtbar** – außen in der Gestütsübersicht, innen in der Raumansicht ([Raumansichten](../oberflaeche/raumansichten.md)). Stufe 1 ist einfach (Holz, Stroh), Stufe 2 solide (Fachwerk, Ziegel), Stufe 3 prächtig (Stein, Türmchen, Banner mit dem Gestütswappen).

| Gebäude | Stufen (Entwurf) | Wirkung |
|---|---|---|
| Stall | Holzstall 3 Boxen → Fachwerkstall 5 → Steinstall 8 | wichtigste Kapazitätsgrenze; höhere Stufen heben die Stimmung leicht |
| Bruthaus | 2 → 4 → 6 Nester; Thermometer und Feuerbecken ab Stufe 1, Feuchteregler ab Stufe 2 | exakte Bruttemperatur, Geschlechtsprognose, Kontrolle über die Schlupfrate |
| Labor | Kammer 6 → Werkstatt 10 → Turmlabor 14 Stellplätze | Platz für Geräte ([Forschung und Wissen](forschung-und-wissen.md)) |
| Kontor | Stube → Arbeitszimmer → Bibliothek | Pokalschrank, Codex-Regal; Stufe 3 erlaubt mehr gleichzeitige Aufträge; im zweiten Vertical Slice vorerst: Verkäufe +5 % je Stufe |
| Trainingsplatz | je Disziplin eine Anlage (Präsentationsring, Flugparcours, Schießstand, Kampfring), je 2 Stufen | Training pro Disziplin |
| Sonnenwiese | 2 → 4 Plätze | Ruheständler und Mentoren |
| Ahnengalerie | Kapelle → Halle | Porträts verabschiedeter Drachen, Vermächtnis-Boni |
| Personalhaus | Kammer → Gesindehaus | mehr Personal |
| Habitate (nach 1.0) | Vulkanhöhle, Eisgrotte, Lagune, Klippenhorst, Felsengrund, Wolkenterrasse, Blütenhain | Arten fühlen sich wohl; prägt Eier |
| Futterproduktion (nach 1.0) | Weide, Fischteich, Kräutergarten, Kristallmine | günstigeres, eigenes Futter |

## Personal

| Rolle | Aufgabe |
|---|---|
| Pfleger | führen Futterplan und Wochenprogramm aus; nötig ab etwa 5 Drachen (bis dahin reicht der Stallbursche); halten die Bindung auf dem Sockel „Vertraut“ |
| Coaches | trainieren in ihrer Disziplin und betreuen Starts; ein günstiger Stallbursche ist von Anfang an da ([Wettbewerbe](wettbewerbe.md)) |
| Wissenschaftler | Informationen und Analysen ([Forschung und Wissen](forschung-und-wissen.md)) |
| Expeditionsleiter | Wildfänge |

## Zeit und Kalender

Entschieden in [ADR 0003](../entscheidungen/0003-zeitmodell.md); Feinschliff im Prototyp.

- Zeit vergeht in **Spielwochen** (Vorschlag: rundenbasiert, der Spieler beendet eine Woche aktiv). Ein **Wochenbericht** fasst die Ereignisse zusammen.
- **Ein Jahr hat 24 Wochen**: vier Jahreszeiten zu je sechs Wochen. Mit Zuchtreife nach einem Jahr ([ADR 0007](../entscheidungen/0007-wenige-drachen-tiefe-bindung.md)) dauert eine Generation etwa ein Spieljahr. Ein Drache lebt 14–22 Jahre.
- **Ablauf einer Woche:** Post im Kontor → Woche planen (Wochenprogramm, Tagewerke, Brut, Labor) → Wochenende mit Wettbewerb, Markttag oder Ausflug → Wochenbericht ([Vision](../00-vision.md#die-woche)).
- **Keine harte Saisonbindung**: Verpaaren und Starten geht das ganze Jahr. Die Jahreszeiten setzen Schwerpunkte:
  - Frühling: Fruchtbarkeitsbonus, Jungtiermärkte
  - Sommer: große Turniere und Meisterschaften
  - Herbst: Märkte und Auktionen
  - Winter: Hallenschauen, Planung, Expeditionen
- Futterpreise und -verfügbarkeit schwanken saisonal.

## Langzeitziele (Endgame)

- Eine eigene Rasse anerkennen lassen und benennen (den Standard leitet der Verband aus den eingereichten Tieren ab).
- Die Königliche Meisterschaft in allen Disziplinen gewinnen.
- Den Codex vervollständigen: alle Arten, Hybride, Mutationen, Atavismen.
- Ein Ur-Merkmal wiederbeleben.
