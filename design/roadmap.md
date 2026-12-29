# Roadmap

Status: Entwurf

Abgeschlossene Phasen (0–5, Langzeit-Slice) und die erledigten Punkte von Phase 6 stehen im [Roadmap-Archiv](roadmap-archiv.md). Hier bleibt nur, was noch offen ist.

## Phase 6 – Feinschliff und Veröffentlichung

Erledigt: siehe [Roadmap-Archiv, Phase 6](roadmap-archiv.md#phase-6--feinschliff-und-veröffentlichung-erledigte-punkte).

- [ ] **Offene Bilder vor 1.0 abarbeiten** *(Auftraggeber 2026-12-26)*: alles in der [Bilderliste](grafik/bilder-offen.md) neu machen und einbauen, mit Nano Banana 3 (freigestellt mit Transparenz) oder dem Bildserver. Dazu gehören die Funde der Bildprüfung aller Räume vom 2026-12-26 (Aufsätze ohne Anschluss, uneinheitliche Raumteile, weiße Ränder). Erledigt ist der Punkt, wenn die Liste leer ist und jedes Bild im Spiel angesehen wurde.
- [ ] **Vorgezogene Features abnehmen** *(Auftraggeber 2026-12-27: die Wartezeit auf die Bilder nutzen)*: Hoffest, Gestütschronik, Wildfang-Reisen, Zuchttausch, Besuch, Verkauf beim Krämer, Szenarien, Vorhaben der Jahreszeit und Fotomodus sind eingebaut ([ADR 0049](entscheidungen/0049-eigener-festtag.md), [0051](entscheidungen/0051-wiederholbare-wildfang-reisen.md) bis [0056](entscheidungen/0056-szenario-modus.md), [0062](entscheidungen/0062-vorhaben-der-jahreszeit.md), [0063](entscheidungen/0063-fotomodus-und-album.md)); abgenommen ist alles außer dem Besuch (G5); offen ist außerdem ein Spieltest des Spätspiels (G8) ([Abnahme](abnahme-1-0-devserver.md))
- [ ] **Performance-Flaschenhälse finden, vor 1.0** *(Auftraggeber 2026-12-28)*: Laden, Räume mit vielen Drachen, Fenster und Minispiele messen, am Rechner wie auf Handy und Tablet, vor allem in Firefox unter Android (träger als Chrome). Verfahren: [`werkzeuge/leistung/`](../werkzeuge/leistung/README.md); Bekanntes steht in den Beobachtungen ([Leistung](beobachtungen/technik-und-pflege.md#leistung), [Smartphone](beobachtungen/oberflaeche-und-texte.md#smartphone)). Was spürbar bremst, vor 1.0 beheben, den Rest als Beobachtung festhalten
- [ ] **Umstellung auf Releases mit 1.0:** Schritte in [ADR 0057](entscheidungen/0057-zweige-und-releases-ab-1-0.md#umstellung-mit-10) *(Ablauf vom Auftraggeber 2026-12-26)*; die GitHub Action ist vorbereitet und veröffentlicht unter 1.0.0 nichts
- Veröffentlichung: Das Spiel heißt „Drachengestüt“ und bleibt vorerst privat, bis Spieltest und Abnahme durch sind (Auftraggeber 2026-12-24); der Spieltest ist am 2026-12-26 abgenommen
  - Stand 2026-11-15: Vorladen in zwei Stufen mit Ladebildschirm für die statische Auslieferung ([ADR 0020](entscheidungen/0020-vorladen-in-zwei-stufen.md)); Nachtrag: Teile nach Bedarf und als verlustfreies WebP, Stufe 1 lädt nur die Teile des Stands (Start auf langsamer Leitung etwa halb so lang)

## Nach 1.0

- **Zuchtschau im Herbst** mit eigenem Ideal je anerkanntem Farbschlag, dazu Kundenbriefe, die nach den eigenen Farbschlägen fragen (Auftraggeber 2026-12-26; G1 und G2 im [Game-Design-Review](reviews/2026-12-26-game-design-review.md)); ein jährliches Motto später
- **Ausflüge im Spätspiel** (Auftraggeber 2026-12-26; G6): zuerst bei der Ortswahl andeuten, wo noch etwas zu entdecken ist, danach Rückblicke in bekannten Szenen
- Gestütschronik: auch vermittelte und pensionierte Drachen würdigen (Auftraggeber 2026-12-26; [ADR 0052](entscheidungen/0052-gestuetschronik.md))
- Telefon und Tablet: „cool, aber keine Priorität“ (Auftraggeber 2026-12-23). Tablets im Querformat ab 1024 × 680 sind eingebaut ([ADR 0064](entscheidungen/0064-tablets-im-querformat.md)); Smartphones im Querformat ab 667 × 331 ebenso ([ADR 0066](entscheidungen/0066-smartphones-im-querformat.md)); offen ist der Rest des Tests auf echten Geräten ([Beobachtungen](beobachtungen/oberflaeche-und-texte.md#smartphone)); das Querformat reicht (Auftraggeber 2026-12-28)
- Königliche Aufträge, mit ihnen das Wandstück „Dankschreiben des Königs“ (Auftraggeber 2026-12-10)
- weitere Arten (Frost-, Gezeitendrache), Rituale für Fernhybride; der Himmelsdrache ist vorgezogen und spielbar ([ADR 0029](entscheidungen/0029-himmelsdrache-als-fuenfte-art.md))
- Futterproduktion, Habitate als eigene Ausbaustufe, Auktionen, Atavismen
- Ausrüstung (Geschirr, Schauschmuck) sichtbar am Drachen; Ausflugsgegenstände (Laterne, Seil, Sattel …) wirken nur als Schlüssel für Szenen und Wahlen, nie als Leistungsbonus ([Abenteuer](systeme/abenteuer.md))
- Abenteuer, Schatzsuchen, Rezepte der Werkbank und Wandstücke in der Breite; freies Anordnen der Erinnerungswand ([Abenteuer](systeme/abenteuer.md), [Trophäenzimmer](systeme/trophaeenzimmer.md))
- Idee des Auftraggebers (2026-11-17): epische Abenteuer, etwa ein langer Weg gegen einen Skelettdrachen mit sieben Phylakterien und einem Weisen, der es erklärt; als Belohnung ein neuer Abschnitt des Trophäenzimmers ([Abenteuer](systeme/abenteuer.md#ideen-für-später), [Trophäenzimmer](systeme/trophaeenzimmer.md#ideen-für-später); der Raum ist dafür schon aus Abschnitten gebaut, [ADR 0026](entscheidungen/0026-trophaeenzimmer-abschnitte-ehrenplaetze.md))
- weitere Aufträge an den Künstler (Siegerbild, Familienbild, Rassetafel, Postkarten, Drachenkurier …)
- Geldsenken des Spätspiels (Habitate, weitere Künstleraufträge); *Auftraggeber 2026-12-10: keine Senke vor 1.0*
- **Dem Coach beim Führen zuschauen** (Auftraggeber 2026-12-27; [Ideen-Pool](ideen-pool.md#vom-auftraggeber-2026-12-27)): Führt ein Coach, gibt es in allen Wettbewerben zwei Schaltflächen, zuschauen oder gleich das Ergebnis. Beim Zuschauen fehlen die Kommandoknöpfe, der Coach ist im Bild, eine Zeile sagt „Bruno führt“, und „Zum Ergebnis“ kürzt ab
  1. Kämpfe (Bänderkampf und K.-o.-Kampf): Der Kern rechnet den Kampf des Coaches schon Schritt für Schritt
  2. Schau, Rennen und Zielschießen: brauchen einen Lauf, der zum Ergebnis des Coaches passt
- Schnee- und Regenpartikel, Postbote als Figur (*Auftraggeber 2026-12-10: nach 1.0*)
- New Game+ und weitere Ideen aus dem [Ideen-Pool](ideen-pool.md)
