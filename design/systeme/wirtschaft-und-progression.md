# Wirtschaft und Progression

Status: Entwurf · Überarbeitet nach dem [Konzept-Review](../reviews/2026-11-06-konzept-review.md)

## Einnahmen

- **Verkauf** von Eiern, Jungdrachen und ausgebildeten Drachen (Wertschöpfungskette: je mehr Aufzucht, desto höher Preis und Risiko).
- **Preisgelder** aus Wettbewerben.
- **Deckdienste**: Eigene Champions decken gegen Gebühr.
- **Aufträge** von NPCs.
- Später: Verkauf von Hortfunden und Überschüssen der Futterproduktion.

## Ausgaben

Futter, Stallplätze und Habitate, Personal (Pfleger, Coaches, Wissenschaftler), Geräte, Zertifikate, Startgebühren, Tierarzt, Expeditionen.

## Kapazität und Geldsenken

Ohne Grenzen und Senken explodieren Drachenzahl und Kontostand, und es gäbe keinen Grund, sich von Tieren zu trennen. Zahlen sind Startwerte fürs Balancing.

- **Stallplätze** sind die wichtigste Kapazitätsgrenze (Start: 6 Plätze, Eier und Schlüpflinge in der Brutkammer zählen nicht). Neue Stallungen sind der zentrale Ausbaupfad.
- **Laufender Unterhalt** pro Drache und Woche (Futter nach Plan, Grundpflege), dazu eine **Verbandsgebühr** pro eingetragenem Zuchttier und Jahr.
- **Marktsättigung**: Wer viele Tiere derselben Art oder mit denselben Merkmalen verkauft, drückt den Preis; der Markt erholt sich über die Jahreszeiten.
- **Ruf als „Vermehrer“**: Massenverkauf mittelmäßiger Tiere senkt den Ruf. Wenige, gute Tiere steigern ihn.
- **Weiche Insolvenz**: Gerät das Gestüt in die roten Zahlen, übernimmt ein Gönner die Schulden gegen Deckrechte oder einen Drachen. Das ist ärgerlich, aber kein Spielende.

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

- NPC-Gestüte mit eigenen Linien, Vorlieben und Zielen.
- Sie züchten im Hintergrund weiter (vereinfachte Simulation), treten in Wettbewerben an und bieten auf dem Markt an.
- Rivalen reagieren auf Moden und auf die Erfolge des Spielers (kaufen z. B. seine Nachzucht).
- **Beziehungswert**: Rivalen tauschen Deckdienste, werben Coaches ab oder verweigern Geschäfte, je nachdem, wie man mit ihnen umgeht.
- Für das Kern-1.0 reicht eine einfache Simulation: Die Linien der Rivalen „driften“ über Tabellenwerte, statt wirklich gezüchtet zu werden ([Roadmap](../roadmap.md)).

## Ruf

- Wächst durch Titel, gute Verkäufe und erfüllte Aufträge.
- Schaltet höhere Ligen, bessere Händler, seltene Aufträge und Personal frei.
- Sinkt durch Massenverkauf mittelmäßiger Tiere („Vermehrer“).
- **Zwingername**: Das Gestüt hat einen Namen, der Teil des Namens aller eigenen Zuchttiere wird („… vom Aschenhorst“).

## Gestüt-Ausbau

| Bereich | Beispiele | Wirkung |
|---|---|---|
| Habitate | Vulkanhöhle, Eisgrotte, Lagune, Klippenhorst, Felsengrund, Wolkenterrasse, Blütenhain | Arten brauchen ein passendes Habitat; prägt Eier |
| Brutkammer | Temperatur- und Feuchtigkeitsregelung mit Thermometer | exakte Bruttemperatur, Geschlechtsprognose, Kontrolle über Schlupfrate |
| Stallungen | zusätzliche Stallplätze | wichtigste Kapazitätsgrenze |
| Labor | Geräte ([Forschung und Wissen](forschung-und-wissen.md)) | Informationen |
| Trainingsanlagen | Kampfring, Flugparcours, Schießstand, Präsentationsring, Becken | Training pro Disziplin |
| Futterproduktion | Weide, Fischteich, Kräutergarten, Kristallmine | günstigeres, eigenes Futter |
| Unterkünfte | Personalhaus | mehr Personal |

## Personal

| Rolle | Aufgabe |
|---|---|
| Pfleger | führen Futter- und Pflegepläne aus; jeder Pfleger versorgt eine begrenzte Zahl Drachen |
| Coaches | trainieren in ihrer Disziplin und betreuen Starts; ein günstiger Stallbursche ist von Anfang an da ([Wettbewerbe](wettbewerbe.md)) |
| Wissenschaftler | Informationen und Analysen ([Forschung und Wissen](forschung-und-wissen.md)) |
| Expeditionsleiter | Wildfänge |

## Zeit und Kalender

Entschieden in [ADR 0003](../entscheidungen/0003-zeitmodell.md); Feinschliff im Prototyp.

- Zeit vergeht in **Spielwochen** (Vorschlag: rundenbasiert, der Spieler beendet eine Woche aktiv). Ein **Wochenbericht** fasst die Ereignisse zusammen.
- **Ein Jahr hat 24 Wochen**: vier Jahreszeiten zu je sechs Wochen. Zusammen mit den Lebensphasen ([Aufzucht](aufzucht.md#lebensphasen)) dauert eine Generation gut ein halbes Spieljahr.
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
