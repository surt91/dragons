# Bild-Pipeline

Werkzeuge unter `werkzeuge/raeume/` und `werkzeuge/teile/`, die die Bilder des Spiels erzeugen: Umzeichnen, Neuaufbau, In-situ, Kennzahlen, Lieferung, Rohbilder, Lizenz des Bildmodells. Was im Spiel an einem Raum auffällt, steht in [Räume und Bilder](raeume-und-bilder.md). Regeln und Status: [README](README.md).

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Pipeline-Modell der Stadt zeigt noch die alten gemalten Zettel (Flicken erst bei der Lieferung) | Optik-Bericht | offen | Flicken in das Modell übernehmen |
| Übersicht, Bodenkontakt: Grasbüschel stehen je Jahreszeit an leicht anderer Stelle; die Winterfassungen sitzen ein paar Pixel anders als die übrigen | Sitzungsleitung 2026-11-14 | beobachten | je Jahreszeit eigenes Bild aus `bodenkontakt.py`; beim Wechsel der Jahreszeit prüfen, ob es stört |
| Übersicht, Bodenkontakt: Labor 1 und 2 nehmen am Kamin etwas Baumgrün in die Matte mit | Sitzungsleitung 2026-11-14 | offen | Matte oben am Dach enger fassen oder Seed wechseln (`bodenkontakt.py`) |
| Kontor: Die In-situ-Aufträge `kontor-post-*`, `kontor-zuchtbuch`, `kontor-abreisskalender` und `kontor-handbuch` nennen ihre Rahmen in Koordinaten des alten 1600-px-Bilds; seit Seitenreserve und Panorama läge ihr Fenster daneben (Bautisch umgestellt; die Trophäen-Aufträge des Kontors sind seit ADR 0030 entfernt) | Kontor-Panorama 2026-11-15 | offen | vor einem neuen Lauf auf Bildpixel umrechnen (+ 344) |
| `werkzeuge/raeume/raeume.py` rechnet noch mit 200 Einheiten je Meter; zwei Bruthaus-Fassungen im Export | Pipeline-Bericht | offen | aufräumen |
| Qwen-Image 2.1 ist nur nicht-kommerziell lizenziert | ADR 0005 | beobachten | vor einer kommerziellen Veröffentlichung neu erzeugen. Kandidaten laut Recherche vom 11.11.2026: FLUX 3 Image Klein (Kommunity-Lizenz, kommerziell frei unter 5 Mio. $ Umsatz, LICENSE.md noch prüfen), HiDream-O1-Image (MIT), Z-Image Turbo (Apache 2.0, ohne Bearbeitung) |
| Manifest: `raumbilder.py` (über `app_liefern.py`) und `insitu._manifest_eintraege` ordnen die Felder `schatten` und `schattenVersatz` verschieden; jeder Lauf des einen ordnet die Einträge des anderen um (Rauschen im Diff fremder Schlüssel) | Auftrag „Zimmer- und Abenteuer-Bilder“ 2026-11-16 | offen | eine Reihenfolge festlegen (beide über `raumbilder.eintrag` plus dieselbe Liste der behaltenen Felder) |
| Werkbank-Sprite liegt in `schaustuecke.py` (gleiches Verfahren B), obwohl sie kein Schaustück ist; die Raumdaten (`WERKBANK` in `daten/labor.ts`) und `layout.LABOR_WERKECKE` gleicht kein Test ab | Auftrag „Trophäenzimmer-Bilder“ 2026-11-17 | offen | Abgleich-Test wie beim Trophäenzimmer, wenn die Werkecke wieder angefasst wird |
