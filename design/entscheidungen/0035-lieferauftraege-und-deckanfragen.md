# 0035 – Lieferaufträge und Deckanfragen per Brief

- Status: angenommen (alle Wahlen unter „Vorläufig, abzunehmen“ vom Auftraggeber am 2026-12-07 abgenommen; was spätere ADRs ändern, gilt dort. Vorher: Richtung vom Auftraggeber am 2026-11-17 entschieden; Zahlen und Texte unter „Vorläufig, abzunehmen“ warten auf ihn)
- Datum: 2026-11-27
- Geändert durch: [ADR 0037](0037-mechanik-entschlackung-vor-1-0.md) – was dort entschieden ist, gilt vor diesem ADR
- Betrifft: [Wirtschaft und Progression](../systeme/wirtschaft-und-progression.md), [ADR 0030 (Pinnwand)](0030-kontor-arbeitswand-pinnwand-aktenschrank.md), Block „Markt und Aufträge“ der [Roadmap](../roadmap.md)

## Kontext

In der Richtung für Kern-1.0 (Entscheidung des Auftraggebers vom 2026-11-17) entfällt ein eigener Markt-Raum in der Stadt. Stattdessen kommen **Lieferaufträge** (Kunden wünschen einen Drachen mit bestimmten Merkmalen bis zu einer Frist; keine Leistungsaufträge) und **Deckanfragen** (eigene Männchen decken auswärts gegen Gebühr und sind dafür eine Woche weg) persönlich per Brief ins Kontor. Der Umfang bleibt klein: höchstens ein bis zwei offene Aufträge zugleich, kein neuer Raum, alles über Post und Pinnwand.

## Entscheidung

1. **Keine neue Spielstand-Version:** Der neue Stand liegt im optionalen Feld `Spielstand.auftraege` (`KEINE_AUFTRAEGE` als Bedeutung des Fehlens, Kern-Regel 5). Neue Aufzählungswerte sind `BriefArt` (`'auftrag' | 'deckanfrage'`) und `EreignisArt` (`'auftrag' | 'deckdienst'`). Briefe tragen optionale Bezugsfelder `auftragId` bzw. `deckanfrageId`. Abgeschlossene Einträge werden auf je `archivMax` (12) gekappt; offene/angenommene Aufträge und offene/laufende Deckanfragen werden im Poststapel vor dem Kappen geschützt.
2. **Lieferaufträge (`packages/kern/src/spiel/auftraege.ts`, `daten/auftraege.ts`):**
   - Kommen ab Woche 7 (Sommer Jahr 1, damit das erste Vierteljahr ruhig bleibt) über einen eigenen benannten Zufallsstrom (`lieferauftrag:W<n>`). Höchstens zwei aktive Aufträge zugleich, Mindestabstand 6 Wochen, Angebotsfrist 6 Wochen, Lieferfrist 18–24 Wochen (genug Zeit zum Nachzüchten).
   - Verlangen optional eine zugängliche Art sowie 1–2 sichtbare Merkmale (`farbe`, `muster`, `horn`, `ruecken`, `schwanz`, `schillern`, `geschlecht`), geprüft rein über `aussehenVon` bzw. `geschlecht`. Keine Leistungsaufträge.
   - Lohn: mäßiges Gold (`preisNachGrad`), +2 bis +3 Ruf sowie mit 75 % Chance eine besondere Dreingabe: ein Andenken fürs Trophäenzimmer (`porzellandrache`, `silberglocke`, `dankesschild` in `BESONDERE_FUNDSTUECKE`), ein seltenes Ei (mit Ideal-Allelen aus fremder Auftragszucht direkt im Bruthaus), ein kostenloses **Deckrecht** im Deckkatalog (`deckrechteVon`), oder ein noch fehlender Händler-Gegenstand.
   - Angenommene Aufträge füllen die in ADR 0030 vorbereitete Pinnwand-Quelle `QUELLEN.auftrag` (Gruppe „Aufträge“), zeigen Frist, Wünsche und ob ein passender Drache im Stall bereitsteht, und führen direkt zum Brief.
3. **Deckanfragen per Brief:**
   - Nachbargestüte fragen ab Woche 8 über einen eigenen benannten Zufallsstrom (`deckanfrage:W<n>`) nach einem zuchtreifen, anwesenden Männchen im Stall (Titelträger werden bevorzugt und erzielen höhere Gebühren: 60–240 Gold). Höchstens eine offene Anfrage zugleich, Abklingzeit 7 Wochen, Drachenpause 8 Wochen, Angebotsfrist 3 Wochen.
   - Annehmen schreibt die Deckgebühr sofort gut; der Drache ist **1 Woche abwesend**. Die Abwesenheit läuft über `unterwegs.ts` (`deckdienstDes`, `istUnterwegs`, `abwesenheitsGrund`, `unterwegs`), sodass alle Prüfungen im Spiel (Start, Verpaarung, Ausflug, Training, Verkauf …) und die Pinnwand-Gruppe „Unterwegs“ automatisch greifen (Kern-Regel 12). Nach einer Woche kehrt er mit +1 Ruf und Lebensbuch-Eintrag zurück.
4. **Freie Deckrechte im Deckkatalog (`deckdienst.ts`, `verpaarung.ts`):** Solange `deckrechteVon(stand) > 0`, beträgt die Deckgebühr für Deckrüden des Verbands 0 Gold; das Deckrecht wird erst bei erfolgreichem Gelege verbraucht.
5. **Oberfläche:** Alles bleibt im bestehenden `BriefFenster` (Auftrags- und Deckanfrage-Kasten unter dem Brieftext mit Annehmen/Ablehnen/Liefern/Aufgeben), in `PostFenster`, `PinnwandFenster`, `HaltFenster` und `DeckkatalogFenster`. Ein neuer Vorführstand `?demo=auftraege` zeigt alle Zustände im Kontor.

## Vorläufig, abzunehmen

| Frage | Wahl | Begründung |
|---|---|---|
| Beginn | ab Woche 7 (Lieferaufträge) bzw. Woche 8 (Deckanfragen) | Lässt den allerersten Frühling ruhig zum Ankommen |
| Häufigkeit & Limits | max. 2 aktive Aufträge (6 W. Pause, 28 %/W.), max. 1 offene Deckanfrage (7 W. Pause, 18 % bzw. 30 % mit Titel) | Spürbar (etwa 2–3 je Jahr), aber keine Postflut |
| Lieferfrist | 18–24 Wochen | Reicht für Verpaarung, Brut und Aufzucht bis zum Jungdrachen |
| Lohn & Deckgebühr | 120–265 Gold, +2–3 Ruf, 75 % Dreingabe; Deckgebühr 60–240 Gold + 1 Ruf | Mäßiges Gold neben Wettbewerben, hoher Zuchtnutzen durch Ei/Deckrecht/Andenken |
| Andenken | `porzellandrache`, `silberglocke`, `dankesschild` | Drei neue Stücke in `BESONDERE_FUNDSTUECKE` (`herkunft: 'brief'`); Bilder nach Nano-Banana-Quota-Reset vorgemerkt |

## Konsequenzen

- Die Anschlussstelle `QUELLEN.auftrag` aus ADR 0030 ist nun aktiv.
- Bestehende Spielstände laden ohne Migration (`stand.auftraege === undefined` → `KEINE_AUFTRAEGE`).
- Die drei Andenken-Bilder stehen in [Räume und Bilder](../beobachtungen/raeume-und-bilder.md) als offene Nano-Banana-Einzelstücke; bis dahin zeigt das Trophäenzimmer einen erkennbaren Platzhalter.

## Nachtrag 2026-12-23: Ruf unter dem Deckel

Der Ruf aus Lieferaufträgen und Deckdiensten lief am Deckel für Zucht und Handel vorbei ([Spiel-Review](../reviews/2026-12-23-spiel-review.md) F5). Der Auftraggeber hat die Frage dem Agenten überlassen und das Ergebnis am 2026-12-24 abgenommen: Beide zählen jetzt wie jeder andere Ruf aus Zucht und Handel (`zuchtRuf`). Über den Deckel hinaus führen nur Wettbewerbe, bis zur Obergrenze 100 über die Königliche Liga. Gold und Dreingabe bleiben unverändert; der Auftrag zeigt nur den Ruf, den er wirklich bringt.
