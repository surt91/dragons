# Roadmap

Status: Entwurf

Abgeschlossene Phasen (0–5, Langzeit-Slice) und die erledigten Punkte von Phase 6 stehen im [Roadmap-Archiv](roadmap-archiv.md). Hier bleibt nur, was noch offen ist.

## Offen aus früheren Phasen

- [ ] **Spieltest durch den Auftraggeber** (erste Runde am 2026-11-13, [Befunde](reviews/2026-11-13-spieltest-befunde.md); offen bleiben die Zeit je Spieljahr und die Fragen zu Texten und Ruf; [Anleitung und Fragen](spieltest-langzeit-slice.md); vorbereitete Spielstände für Jahr 3, Jahr 8 und kurz vor einem Abschied liegen bereit): die ersten zwei Stunden, dazu ein vorbereiteter Spielstand im achten Jahr, damit Ruhestand und Abschied spielbar werden. Dabei messen, wie viele echte Stunden ein Drachenleben dauert (entschieden am 2026-11-13: [lange Drachenleben](balancing.md#lange-drachenleben-2026-11-13)).

## Phase 6 – Feinschliff und Veröffentlichung

Erledigt: siehe [Roadmap-Archiv, Phase 6](roadmap-archiv.md#phase-6--feinschliff-und-veröffentlichung-erledigte-punkte).

- **Eigener Grafikstil für 1.0:** Der jetzige Stil wirkt generisch und vermittelt den „KI-generiert“-Eindruck. Vor 1.0 einen unverwechselbaren Stil finden, Kandidaten:
  - „voll in den 90ern“ (passend zu den Fenstern im 90er-Stil)
  - Pergament-Skizzen wie aus alten Büchern, kunstvoll gezeichnet – Renaissance-Stil (Bestiarien, Studienblätter) oder mittelalterlich (Buchmalerei)
  - Prüfen, ob mehrere Stile gleichzeitig wählbar ausgeliefert werden können (Teilebibliothek und Raumbilder je Stil)
  - Stand 2026-11-11: Probebilder und Konzepte zu acht Kandidaten liegen vor ([Stil-Kandidaten](grafik/stil-kandidaten.md), [Galerie](../prototypen/stilproben/index.html)); der Auftraggeber hat das **Papiertheater in kolorierter Federzeichnung** gewählt, ohne Schnittkante und mit leichtem Schatten ([ADR 0015](entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md)); ein Spike zeigt den Drachen als bewegte Gliederfigur ([Papierdrache](../prototypen/spikes/papierdrache/README.md)). Die Papier-Einfärbung des Renderers liegt als Option vor (Lasur über der Federzeichnung). Stand 2026-11-13: Die Gliederfigur liegt als Modul in der Darstellung (`packages/darstellung/src/figur/`), die App nutzt sie noch nicht. Fliegen ist als zweite Figur aus der Flugpose gelöst. Nächste Schritte stehen als Arbeitspakete mit Abnahmekriterien in der [Umsetzung](grafik/papiertheater-umsetzung.md)
  - Stand 2026-11-14: Die Umsetzung steht kurz vor dem Abschluss ([Umsetzung](grafik/papiertheater-umsetzung.md)): Teile im Papierstil, alle Drachen als Papierfiguren, alle Räume, Gebäude, Requisiten, Figuren und Porträts im Stil, die Oberfläche „Zuchtbuch“ mit Bühne ohne Beschnitt. Offen sind zwei Auflagen (Daumenregister mit Symbolen, gepflegter Graskranz), die Abschlussfotos (lokal mit `aufnehmen.sh`, nicht im Repository) und die Rückfrage zur alten Fassung (`gemalt`); als eigenes Paket danach folgt das Kiefergelenk der Drachenköpfe
  - Die Stilentscheidung fällt, bevor weitere Raumbilder entstehen, also schon vor den Bildern für Phase 5. Sonst wird jedes Bild zweimal bezahlt ([Konzept-Überarbeitung](reviews/2026-11-11-konzept-ueberarbeitung.md#hinterfragte-grundsatzentscheidungen)).
- [ ] **Technische Punkte vor 1.0** *(Auftraggeber 2026-12-06)*: alle Zeilen mit „vor 1.0“ in [Technik und Pflege](beobachtungen/technik-und-pflege.md) – zuerst die Speicherform (danach bräuchte jede Änderung eine Migration, ADR 0038), dann Stellwerte der Minispiele vor der Feinabstimmung, kleine Fehler und Wartbarkeit.
- [ ] **Offene Beobachtungen vor 1.0 durchgehen** *(Auftraggeber 2026-12-06)*: alle offenen Zeilen in [beobachtungen/](beobachtungen/README.md) auf Relevanz prüfen. Zeilen mit „vor 1.0“ (geplant) werden umgesetzt bzw. entschieden. Ist das Problem klar, direkt beheben; betrifft es Optik, dem Auftraggeber Bildschirmfotos vorlegen; was nicht mehr zutrifft, ins Archiv.
- [ ] **Leibhaut statt Gliederkette** *(Auftraggeber 2026-12-08, vor 1.0)*: Variante B des [Vorschlags Animationssystem](vorschlaege/animationssystem.md) – Hals, Rumpf und Schwanz der animierten Figur als eine weich verformte Haut (2D-Skinning) statt starr gedrehter Teile; danach Kopf mit Halsstumpf, Beine, Leistungsprobe (Rennen mit acht Startern, Firefox), Nachtrag zu ADR 0015. Mit der Option, danach auf Variante C zu erweitern (feste Posenbilder, Porträt und Boxtür als Stellungen derselben Figur). Prototyp `packages/darstellung/demo/haut.html`. [Taskliste](taskliste-leibhaut.md).
- [ ] **Leistungsoptimierung vor 1.0** *(Auftraggeber 2026-12-08)*: nach der Leibhaut ein eigener Schritt, der allgemein die Flaschenhälse des ganzen Spiels beseitigt (die Kosten der Leibhaut selbst optimiert schon L5 der [Taskliste](taskliste-leibhaut.md)). Mit `werkzeuge/leistung/` messen (Kaltstart, Raumwechsel, Rennen mit acht Startern, Kampf; Chromium und Firefox, GPU und Software-Rendering, mit belegtem Renderer und Zeit je Bild statt nur Bildrate), die größten Kostenpunkte beheben, ohne dass sich das Bild ändert, und Vorher/Nachher in [Technik-Hinweisen](beobachtungen/technik-hinweise.md) festhalten.
- Veröffentlichung (je nach Projektziel)
  - Stand 2026-11-15: Vorladen in zwei Stufen mit Ladebildschirm für die statische Auslieferung ([ADR 0020](entscheidungen/0020-vorladen-in-zwei-stufen.md)); Nachtrag: Teile nach Bedarf und als verlustfreies WebP, Stufe 1 lädt nur die Teile des Stands (Start auf langsamer Leitung etwa halb so lang)

## Nach 1.0

- weitere Arten (Frost-, Gezeitendrache), Rituale für Fernhybride; der Himmelsdrache ist vorgezogen und spielbar ([ADR 0029](entscheidungen/0029-himmelsdrache-als-fuenfte-art.md))
- Futterproduktion, Habitate als eigene Ausbaustufe, Auktionen, Atavismen
- Ausrüstung (Geschirr, Schauschmuck) sichtbar am Drachen; Ausflugsgegenstände (Laterne, Seil, Sattel …) wirken nur als Schlüssel für Szenen und Wahlen, nie als Leistungsbonus ([Abenteuer](systeme/abenteuer.md))
- Abenteuer, Schatzsuchen, Rezepte der Werkbank und Wandstücke in der Breite; freies Anordnen der Erinnerungswand ([Abenteuer](systeme/abenteuer.md), [Trophäenzimmer](systeme/trophaeenzimmer.md))
- Idee des Auftraggebers (2026-11-17): epische Abenteuer, etwa ein langer Weg gegen einen Skelettdrachen mit sieben Phylakterien und einem Weisen, der es erklärt; als Belohnung ein neuer Abschnitt des Trophäenzimmers ([Abenteuer](systeme/abenteuer.md#ideen-für-später), [Trophäenzimmer](systeme/trophaeenzimmer.md#ideen-für-später); der Raum ist dafür schon aus Abschnitten gebaut, [ADR 0026](entscheidungen/0026-trophaeenzimmer-abschnitte-ehrenplaetze.md))
- weitere Aufträge an den Künstler (Siegerbild, Familienbild, Rassetafel, Postkarten, Drachenkurier …)
- Idee des Auftraggebers (2026-11-17): Die Malerin bietet einen Dienst an, das Symbol des Wappens zu ändern ([Spielstart](systeme/spielstart.md#ideen-für-später))
- Szenario-Modus, New Game+ und weitere Ideen aus dem [Ideen-Pool](ideen-pool.md)
