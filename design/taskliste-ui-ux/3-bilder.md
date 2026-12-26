# Block 3 – Bilder

Verfahren: Skill `bilder-erzeugen`. **Erster Schritt jeder Bildaufgabe:** Prompts als Einträge in die [Bilderliste](../grafik/bilder-offen.md) schreiben, damit das Werkzeug sie abarbeiten kann. Je Serie zuerst ein Bild erzeugen und ansehen. Fehlt der Bildserver, dem Auftraggeber Bescheid geben.

## Ohne neue Bilder

- [ ] **A2 · Lesbare Schilder im Stall** (`packages/app/src/raeume/stall.ts`). Auf dem Namensschild steht nur der Name. Zustände und Ehrentitel, die heute in der zweiten Zeile stehen („geschont · ab W. 16“, „unterwegs“), hängen als eigenes Fähnchen darunter. Die Art entfällt.
  - Text im Raum ist mindestens 12 px hoch, auch bei 1280 × 720 und auf der Plantafel. Dabei die Schilder der übrigen Räume messen.
- [ ] **A3 · Weiße Ränder in der Klamm.** `klamm-decke`, `klamm-grund-nah` und die übrigen vorderen Ebenen nachbearbeiten; zuerst prüfen, ob `werkzeuge/raeume/papierreste.py` dafür passt. Danach alle Ebenen der Rennen durchsehen.
- [ ] **A8 · Schiebepfeile** als kleine Papier- oder Holzschilder statt grauer Dreiecke (`.buehne-pfeil` in `stil/spiel.css`) **(abzunehmen)**.

## Mit neuen Bildern

- [ ] **A1 · Kulissen nach Jahreszeit** 🍌
  - Herbst- und Winterfassung für `kulisse-schau`, `kulisse-kampf` und die drei `kulisse-zielschiessen-…` (10 Bilder), dazu eine Sommerfassung der Schau ohne Blüten (1 Bild). Je 1920 × 1080, Bildaufbau unverändert, damit Ring, Zäune und Anker passen.
  - Winterfassung für Flug- und Bodenrennen am Festtag (`FESTTAG_FLUG`, `FESTTAG_BODEN` in `rennen/ebenen.ts`), etwa 5 bis 8 Bilder 🖥️. Die Ebenen müssen nahtlos weiterlaufen. Im Herbst bleiben die Rennen grün (Auftraggeber 2026-12-26).
  - Code: Die Kulisse folgt der Jahreszeit des Festtags über eine vollständige Tabelle (`satisfies Record<…>`). Ein noch fehlendes Bild steht darin ausdrücklich als offen und zeigt das heutige Bild; keine Farbanpassung. Diesen Teil zuerst bauen, dann erscheint jedes gelieferte Bild von selbst.
- [ ] **A4 · Flache Formen malen** 🍌, freigestellt: Laterne kalt, Laterne brennend, Schießstand, Richterpult (für Schau und Kampf gemeinsam). Die Thermik wird im Code zu aufsteigenden Luftschlieren, ohne Kasten; ihr Rand muss erkennbar bleiben.
- [ ] **A8 · Boxen im Stall** 🖥️. Dunkles Inneres mit angedeuteten Balken und Stroh, ein Bild je Stallstufe für alle Boxen. Zuerst klären, ob die schwarze Fläche im Raumbild steckt (dann in situ) oder dahinterliegt. Die Köpfe müssen sich weiter klar abheben; auch dunkle Drachen ansehen.
- [ ] **A8 · Kacheln für „Karte lesen“** 🖥️. Im Stil der Wandkarte: je Gelände (6) zwei bis drei Varianten. Die zwölf Landmarken werden einzeln freigestellt und ersetzen die Kombi-Kacheln `karte-<gelände>-<landmarke>`; `kachelFuer` in `minispiele/kartelesen/KartenSpiel.svelte` wird einfacher. Alte Kacheln löschen.
- [ ] **U13 · Sonnenwiese als Ort erkennbar** 🍌: ein Gatter auf der Übersicht ab Beginn **(abzunehmen)**. Zuerst prüfen, ob eine vorhandene Requisite passt.
