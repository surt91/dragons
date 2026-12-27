# Block 2 – Minispiele

Pfade ab `packages/app/src/minispiele/`. Angesehen wird mit den Vorführständen (`?fenster=minispiel:…&test=gut&halt=<s>`).

- [x] **M1 · Startknopf des Kampfes sofort sichtbar.** „Kampf beginnen“ in die feste Fußzeile neben „Später antreten“. Der Spickzettel ist eingeklappt (im Kampf auf Taste H), die beiden Drachen stehen oben neben den Regeln.
  - *Fertig, wenn* der Knopf in allen drei Größen und mit großer Schrift ohne Scrollen zu sehen ist.
- [ ] **M2 · Die Bühne füllt das Fenster.** Im Lauf verschwinden Fenstertitel und Spielleiste. Anzeigen und Steuerung liegen als schmale Bänder auf der Bühne. Gilt für alle Minispiele und Proben (`Minispielrahmen.svelte`, `Spielbuehne.svelte`).
  - ×, „Aufgeben“ und Esc bleiben so sicher wie heute (Rückfrage mit Folge, Esc pausiert). Alle Tastenhinweise bleiben sichtbar.
  - Die Einführung vor dem Lauf und das Ergebnis danach behalten den gewohnten Rahmen.
  - Aufteilung: [ADR 0058](../entscheidungen/0058-spielbuehne-fuellt-den-bildschirm.md). Alle Spiele folgen, ohne Rahmen um die ganze Bühne und mit flacherem unteren Band (Auftraggeber 2026-12-27).
  - [x] Ringvorführung gebaut
  - [x] Ringvorführung: Rahmen weg, unteres Band flacher (dabei M4 „Takt“)
  - [x] Rennen samt Schlucht-Proben (dabei M3, Zustände nur, wenn sie gelten)
  - [x] Zielschießen samt Proben
  - [ ] Schaumeisterschaft: Esc bei der Zwischenwertung lässt die Schau hinter der Tafel weiterlaufen (im Zielschießen behoben)
  - [ ] Kampf
  - [ ] „Karte lesen“ (DOM-Raster ohne Leinwand); die Kampf-Proben erben die Bühne
  - Den Punkt in den [Beobachtungen](../beobachtungen/wettbewerbe.md) schließen.
- [x] **M3 · Rennen besser lesbar**. Der eigene Drache bekommt keinen Umriss (Auftraggeber 2026-12-26: gut genug zu erkennen). Thermik, Sonnenstein, Schrittmacher und Tore tragen kein Schild mehr, an durchflogenen Toren steht nur ✓ oder ✗ (Auftraggeber 2026-12-26, erledigt). Zustände wie „Spur“ oder „Erschöpft“ erscheinen erst, wenn sie gelten.
- [ ] **M4 · Kleinigkeiten** (nach M2)
  - [ ] Kampf: Rahmen um das gewählte Kommando nicht mehr abgeschnitten.
  - [ ] Proben: Statuszeile kürzen, „Erst den Ausflug beenden“.
  - [x] Ringvorführung: Knopf „Takt“ in normaler Breite, sodass die Taktleiste den Blick führt.
- [ ] **A5 · Schriften der Oberfläche auf der Leinwand** (nach M2). Eine gemeinsame Tabelle mit IM Fell English und EB Garamond ersetzt die einzelnen `ctx.font`-Angaben mit Atkinson, Fraunces und Georgia. Unter 14 px bleibt Atkinson. Erst zeichnen, wenn die Schriften geladen sind.
- [ ] **A7 · Drachenschwanz im Bild** (nach M2). In Zielschießen, Ranken, Laternen und Firn den Drachen nach seiner Breite ausrichten statt nach einem festen Punkt **(abzunehmen)**. Mit der längsten Art prüfen.
- [ ] **A8 · Kampfrichter wie in der Schau** (nach M2).
  - Der Schaurichter mit den hochgehaltenen Tafeln ist das Vorbild und bleibt. Der Kampfrichter verhält sich genauso: gleiches Pult, gleiche Größe, und nach jedem Gang hält er eine Tafel hoch statt der Fahne.
  - Die Tafel sagt mit Zeichen und Name, wer den Punkt bekommt, nicht nur mit der Farbe (Regel 7). „Beide halten stand“ braucht eine eigene Tafel.
  - Gemeinsames Modul aus `zeichneRichter` (`schau/zeichnen.ts`) und `richterpult` (`kampf/zeichnen.ts`), auch für das Dreier-Gremium.
  - **Versuch:** Richter außerhalb des Bildes, je ein Foto von Kampf und Schau neben der heutigen Lage. Der Auftraggeber wählt; er rechnet in der Schau mit Platzmangel. Ohne seine Wahl bleibt der Richter im Bild.
  - Das gemalte Pult steht in [Block 3](3-bilder.md) (A4).
