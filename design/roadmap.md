# Roadmap

Status: Entwurf

Abgeschlossene Phasen (0–5, Langzeit-Slice) und die erledigten Punkte von Phase 6 stehen im [Roadmap-Archiv](roadmap-archiv.md). Hier bleibt nur, was noch offen ist.

## Phase 6 – Feinschliff und Veröffentlichung

Erledigt: siehe [Roadmap-Archiv, Phase 6](roadmap-archiv.md#phase-6--feinschliff-und-veröffentlichung-erledigte-punkte).

- [ ] **Offene Bilder vor 1.0 abarbeiten** *(Auftraggeber 2026-12-26)*: alles in der [Bilderliste](grafik/bilder-offen.md) neu machen und einbauen, mit Nano Banana 3 (freigestellt mit Transparenz) oder dem Bildserver. Dazu gehören die Funde der Bildprüfung aller Räume vom 2026-12-26 (Aufsätze ohne Anschluss, uneinheitliche Raumteile, weiße Ränder). Erledigt ist der Punkt, wenn die Liste leer ist und jedes Bild im Spiel angesehen wurde.
- [ ] **Umstellung auf Releases mit 1.0:** Schritte in [ADR 0057](entscheidungen/0057-zweige-und-releases-ab-1-0.md#umstellung-mit-10) *(Ablauf vom Auftraggeber 2026-12-26)*; die GitHub Action ist vorbereitet und veröffentlicht unter 1.0.0 nichts
- Veröffentlichung: Das Spiel heißt „Drachengestüt“ und bleibt vorerst privat, bis Spieltest und Abnahme durch sind (Auftraggeber 2026-12-24); der Spieltest ist am 2026-12-26 abgenommen
  - Stand 2026-11-15: Vorladen in zwei Stufen mit Ladebildschirm für die statische Auslieferung ([ADR 0020](entscheidungen/0020-vorladen-in-zwei-stufen.md)); Nachtrag: Teile nach Bedarf und als verlustfreies WebP, Stufe 1 lädt nur die Teile des Stands (Start auf langsamer Leitung etwa halb so lang)

## Nach 1.0

- **Spätspiel zuerst** (Vorschlag 2026-12-23, abgenommen 2026-12-24): eigener Festtag auf dem Gestüt; er gibt Gold und Ruf im späten Spiel wieder einen Zweck ([Ideen-Pool](ideen-pool.md#aus-dem-spiel-review-2026-12-23)). Der Bindungsweg zur Königlichen Liga ist umgesetzt ([ADR 0047](entscheidungen/0047-ehrengast-der-koeniglichen-liga.md))
- **Zusammen mit dem Festtag: Vorhaben der Jahreszeit** statt der fünf Plätze im Plan der Jahreszeit; Pflegen und Spielen entfallen (Auftraggeber 2026-12-26; G7; Entwurf im [Ideen-Pool](ideen-pool.md#vorhaben-der-jahreszeit-2026-12-26))
- **Direkt nach dem Festtag: Zuchtschau im Herbst** mit eigenem Ideal je anerkanntem Farbschlag, dazu Kundenbriefe, die nach den eigenen Farbschlägen fragen (Auftraggeber 2026-12-26; G1 und G2 im [Game-Design-Review](reviews/2026-12-26-game-design-review.md)); ein jährliches Motto später
- **Ausflüge im Spätspiel** (Auftraggeber 2026-12-26; G6): zuerst bei der Ortswahl andeuten, wo noch etwas zu entdecken ist, danach Rückblicke in bekannten Szenen
- **Aus dem Ideen-Pool, in dieser Reihenfolge** (Auftraggeber 2026-12-24):
  1. Gestütschronik: Jahresrückblick als Doppelseite, der auch vermittelte und pensionierte Drachen würdigt; die Zahlen je Jahr hält das Spiel schon ab 1.0 fest ([ADR 0052](entscheidungen/0052-gestuetschronik.md), Auftraggeber 2026-12-26; [Ideen-Pool](ideen-pool.md#aus-dem-spiel-review-2026-12-23))
  2. Wiederholbare Wildfang-Expeditionen als Geldsenke ([Ideen-Pool](ideen-pool.md#vom-auftraggeber-2026-12-01))
  3. Zuchttausch mit Rivalen: Ei gegen Ei ([Ideen-Pool](ideen-pool.md#aus-dem-spiel-review-2026-12-23))
  4. Besuch auf dem Gestüt, passend zum eigenen Festtag ([Ideen-Pool](ideen-pool.md#zur-neuausrichtung-2026-11-07))
  5. Verkauf beim Krämer, erst nach den Geldsenken ([Ideen-Pool](ideen-pool.md#vom-auftraggeber-2026-11-25))
  6. Fotomodus, zuerst als kleiner Spike zum Posieren ([Ideen-Pool](ideen-pool.md#vom-auftraggeber-2026-11-11))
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
- **Echtzeit-Kampf mit Lebensleiste** (Auftraggeber 2026-12-27: nach 1.0; [Konzept](vorschlaege/echtzeit-kampf.md)): Turnier, Kampfproben und Übungskampf in Echtzeit statt in Gängen; die Liga bleibt rundenweise. Zweig `post-1.0/echtzeit-kampf`
  1. Spielbarer Prototyp auf der Entwicklerseite (in Arbeit); der Auftraggeber spielt Probe, erst danach geht es weiter
  2. Kern fertig: Abstimmung der Arten (Finten, Ruhiges Auge und Mut sind im Prototyp; Kontern darf stark bleiben)
  3. Oberfläche: Töne, Berührung, Zweispieler, Kampftempo in den Einstellungen
  4. Einbau in Turnier, beide Proben und Übungskampf; der rundenweise K.-o.-Zweig entfällt
- **Sprachausgabe mit eigener Stimme je Figur** (Auftraggeber 2026-12-26: nach 1.0; [Konzept](vorschlaege/sprachausgabe.md)): Figuren sprechen beim Anklicken, Abenteuer und Briefe werden vorgelesen. Texte ohne Namen kommen immer aus mitgelieferten Aufnahmen; Texte mit Namen spricht der eigene ComfyUI-Server, ohne ihn die Aufnahme mit „dein Drache“
  1. ~~Modell-Evaluation~~ (erledigt 2026-12-27: Qwen3-TTS, sechs Stimmen gewählt, [ADR 0059](entscheidungen/0059-sprachausgabe-stimmen.md)); offen: Stimmen der übrigen Figuren
  2. Sprüche beim Anklicken
  3. Erzähler für die Abenteuer, wörtliche Rede mit der Stimme der Figur
  4. Briefe als Aufnahmen
  5. Texte mit Namen über den Server
- Schnee- und Regenpartikel, Postbote als Figur (*Auftraggeber 2026-12-10: nach 1.0*)
- New Game+ und weitere Ideen aus dem [Ideen-Pool](ideen-pool.md)
