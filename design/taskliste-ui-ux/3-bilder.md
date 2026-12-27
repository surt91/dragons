# Block 3 – Bilder

Verfahren: Skill `bilder-erzeugen`. **Erster Schritt jeder Bildaufgabe:** Prompts als Einträge in die [Bilderliste](../grafik/bilder-offen.md) schreiben, damit das Werkzeug sie abarbeiten kann. Je Serie zuerst ein Bild erzeugen und ansehen. Fehlt der Bildserver, dem Auftraggeber Bescheid geben.

## Ohne neue Bilder

- [x] **A2 · Lesbare Schilder im Stall** (`packages/app/src/raeume/stall.ts`). Auf dem Namensschild steht nur der Name. Zustände und Ehrentitel, die heute in der zweiten Zeile stehen („geschont · ab W. 16“, „unterwegs“), hängen als eigenes Fähnchen darunter. Die Art entfällt.
  - Text im Raum ist mindestens 12 px hoch, auch bei 1280 × 720 und auf der Plantafel. Dabei die Schilder der übrigen Räume messen.
- [x] **A3 · Weiße Ränder in der Klamm.** `klamm-decke`, `klamm-grund-nah` und die übrigen vorderen Ebenen nachbearbeiten; zuerst prüfen, ob `werkzeuge/raeume/papierreste.py` dafür passt. Danach alle Ebenen der Rennen durchsehen.
- [x] **A8 · Schiebepfeile** als kleine Papier- oder Holzschilder statt grauer Dreiecke (`.buehne-pfeil` in `stil/spiel.css`) **(abzunehmen)**.

## Mit neuen Bildern

- [x] **A1 · Kulissen nach Jahreszeit.** Schau, Kampf, Schießbahnen (`minispiele/festkulisse.ts`) und Rennen im Winter (`rennen/ebenen.ts`). Die Tonkrüge im Winter stehen zur Nachbesserung auf der Bilderliste.
- [x] **A4 · Flache Formen malen:** Laternen, Schießstand und Richterpult sind erledigt (Bildserver). Die Thermik besteht aus wenigen dünnen Linien, die sich langsam nach oben schlängeln, statt eines Kastens (Auftraggeber 2026-12-27: schlicht, prozedural bewegt).
- [x] **A8 · Boxen im Stall** 🖥️. Dunkles Inneres mit angedeuteten Balken und Stroh, ein Bild je Stallstufe für alle Boxen. Zuerst klären, ob die schwarze Fläche im Raumbild steckt (dann in situ) oder dahinterliegt. Die Köpfe müssen sich weiter klar abheben; auch dunkle Drachen ansehen.
- [x] **A8 · Kacheln für „Karte lesen“** 🖥️. Im Stil der Wandkarte: je Gelände (6) zwei bis drei Varianten. Die zwölf Landmarken werden einzeln freigestellt und ersetzen die Kombi-Kacheln `karte-<gelände>-<landmarke>`; `kachelFuer` in `minispiele/kartelesen/KartenSpiel.svelte` wird einfacher. Alte Kacheln löschen.
- [x] **U13 · Sonnenwiese als Ort erkennbar:** entfällt. Sie bleibt ohne eigenes Bild auf der Übersicht; ein gebautes Gatter wirkte als einzelnes Zaunstück unlogisch (Auftraggeber 2026-12-27).
