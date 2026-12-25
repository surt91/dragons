# Roadmap

Status: Entwurf

Abgeschlossene Phasen (0–5, Langzeit-Slice) und die erledigten Punkte von Phase 6 stehen im [Roadmap-Archiv](roadmap-archiv.md). Hier bleibt nur, was noch offen ist.

## Offen aus früheren Phasen

- [ ] **Spieltest durch den Auftraggeber** (erste Runde am 2026-11-13, [Befunde](reviews/2026-11-13-spieltest-befunde.md); offen bleiben die Zeit je Spieljahr und die Fragen zu Texten und Ruf; [Anleitung und Fragen](spieltest-langzeit-slice.md); vorbereitete Spielstände für Jahr 3, Jahr 8 und kurz vor einem Abschied liegen bereit): die ersten zwei Stunden, dazu ein vorbereiteter Spielstand im achten Jahr, damit Ruhestand und Abschied spielbar werden. Dabei messen, wie viele echte Stunden ein Drachenleben dauert (entschieden am 2026-11-13: [lange Drachenleben](balancing.md#lange-drachenleben-2026-11-13)).

## Phase 6 – Feinschliff und Veröffentlichung

Erledigt: siehe [Roadmap-Archiv, Phase 6](roadmap-archiv.md#phase-6--feinschliff-und-veröffentlichung-erledigte-punkte).

- Veröffentlichung: Das Spiel heißt „Drachengestüt“ und bleibt vorerst privat, bis Spieltest und Abnahme durch sind (Auftraggeber 2026-12-24)
  - Stand 2026-11-15: Vorladen in zwei Stufen mit Ladebildschirm für die statische Auslieferung ([ADR 0020](entscheidungen/0020-vorladen-in-zwei-stufen.md)); Nachtrag: Teile nach Bedarf und als verlustfreies WebP, Stufe 1 lädt nur die Teile des Stands (Start auf langsamer Leitung etwa halb so lang)

## Nach 1.0

- **Spätspiel zuerst** (Vorschlag 2026-12-23, abgenommen 2026-12-24): eigener Festtag auf dem Gestüt; er gibt Gold und Ruf im späten Spiel wieder einen Zweck ([Ideen-Pool](ideen-pool.md#aus-dem-spiel-review-2026-12-23)). Der Bindungsweg zur Königlichen Liga ist umgesetzt ([ADR 0047](entscheidungen/0047-ehrengast-der-koeniglichen-liga.md))
- **Umgesetzt auf dem Probe-Branch `post-1.0/integration`, Einzelheiten abzunehmen** (2026-12-25): Festtag und die Punkte 1–6 der folgenden Liste ([ADR 0049](entscheidungen/0049-eigener-festtag.md) bis [0055](entscheidungen/0055-verkauf-beim-kraemer.md)) und der Szenario-Modus ([ADR 0056](entscheidungen/0056-szenario-modus.md)). Punkt 7 liegt als Spike auf `post-1.0/fotomodus`
- **Aus dem Ideen-Pool, in dieser Reihenfolge** (Auftraggeber 2026-12-24):
  1. Mehrere Gestüte nebeneinander: benannte Plätze für Spielstände ([Ideen-Pool](ideen-pool.md#aus-dem-spiel-review-2026-12-23))
  2. Gestütschronik: Jahresrückblick als Doppelseite ([Ideen-Pool](ideen-pool.md#aus-dem-spiel-review-2026-12-23))
  3. Wiederholbare Wildfang-Expeditionen als Geldsenke ([Ideen-Pool](ideen-pool.md#vom-auftraggeber-2026-12-01))
  4. Zuchttausch mit Rivalen: Ei gegen Ei ([Ideen-Pool](ideen-pool.md#aus-dem-spiel-review-2026-12-23))
  5. Besuch auf dem Gestüt, passend zum eigenen Festtag ([Ideen-Pool](ideen-pool.md#zur-neuausrichtung-2026-11-07))
  6. Verkauf beim Krämer, erst nach den Geldsenken ([Ideen-Pool](ideen-pool.md#vom-auftraggeber-2026-11-25))
  7. Fotomodus, zuerst als kleiner Spike zum Posieren ([Ideen-Pool](ideen-pool.md#vom-auftraggeber-2026-11-11))
- Szenario-Modus, der auch als Einstieg taugt ([Ideen-Pool](ideen-pool.md#aus-dem-konzept-review-2026-11-06))
- Telefon und Tablet: „cool, aber keine Priorität“ (Auftraggeber 2026-12-23). Heute passt das Spiel ab etwa 1280 × 720; darunter erscheint beim Start ein Hinweis
- Königliche Aufträge, mit ihnen das Wandstück „Dankschreiben des Königs“ (Auftraggeber 2026-12-10)
- weitere Arten (Frost-, Gezeitendrache), Rituale für Fernhybride; der Himmelsdrache ist vorgezogen und spielbar ([ADR 0029](entscheidungen/0029-himmelsdrache-als-fuenfte-art.md))
- Futterproduktion, Habitate als eigene Ausbaustufe, Auktionen, Atavismen
- Ausrüstung (Geschirr, Schauschmuck) sichtbar am Drachen; Ausflugsgegenstände (Laterne, Seil, Sattel …) wirken nur als Schlüssel für Szenen und Wahlen, nie als Leistungsbonus ([Abenteuer](systeme/abenteuer.md))
- Abenteuer, Schatzsuchen, Rezepte der Werkbank und Wandstücke in der Breite; freies Anordnen der Erinnerungswand ([Abenteuer](systeme/abenteuer.md), [Trophäenzimmer](systeme/trophaeenzimmer.md))
- Idee des Auftraggebers (2026-11-17): epische Abenteuer, etwa ein langer Weg gegen einen Skelettdrachen mit sieben Phylakterien und einem Weisen, der es erklärt; als Belohnung ein neuer Abschnitt des Trophäenzimmers ([Abenteuer](systeme/abenteuer.md#ideen-für-später), [Trophäenzimmer](systeme/trophaeenzimmer.md#ideen-für-später); der Raum ist dafür schon aus Abschnitten gebaut, [ADR 0026](entscheidungen/0026-trophaeenzimmer-abschnitte-ehrenplaetze.md))
- weitere Aufträge an den Künstler (Siegerbild, Familienbild, Rassetafel, Postkarten, Drachenkurier …)
- Geldsenken des Spätspiels (Habitate, weitere Künstleraufträge); *Auftraggeber 2026-12-10: keine Senke vor 1.0*
- Schnee- und Regenpartikel, Postbote als Figur (*Auftraggeber 2026-12-10: nach 1.0*)
- New Game+ und weitere Ideen aus dem [Ideen-Pool](ideen-pool.md)
