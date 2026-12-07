# Taskliste aus der Abnahme von Block K/H (2026-12-07)

Quelle: Abnahme-Bogen `packages/app/screenshots/abnahme-block-k/README.md` (lokal, Punkte A1–A13), Antworten des Auftraggebers vom 2026-12-07. Regeln wie bei den bisherigen Tasklisten: je Task ein Commit, abhaken, Offenes nach `design/beobachtungen/`, Datei löschen, wenn alles erledigt ist. Kennzeichen: 🖥️ Bildserver · 🍌 Nano Banana (macht später Antigravity).

**Abgenommen (Auftraggeber 2026-12-07):**
- A4: Abschnitt 9 der Bildliste (Kampf, Kampfliga, Turnier) samt Pokalen und Schonungs-Piktogramm
- A6: Statuszeile und Fähnchen; die entfallenen Raumhinweise kommen nicht zurück
- A7: Halter-Texte mit Name und Ort
- A12: Stände mit „Schwer“ laden als Normal; „Neu würfeln“ bleibt unbegrenzt
- A13: Artmaß im Steckbrief bleibt beim voll ausgebildeten Vertreter

---

- [x] **L1 · Ranken-Probe: Ranken versperren den Durchgang, Brand sichtbar, schwerer (A1).**
  - *Erledigt 2026-12-07:* Ranken als Vorhang vom Gewölbe bis zum Boden (`RANKEN_VORHANG`), rote Dornenknospe statt Stern, Brand läuft an der Ranke hinauf mit hohen Flammen, Glut und Rauch (Prüfbild `59m4-probe-ranken-brand`). `schwellenZuschlag` 0,15 nur für die Ranken: Schwelle im Vorführstand 22 statt 20; „mittel“ besteht in 53–78 % (Schwierigkeit 40/25/55, Mittel 66 %), „schwach“ 5–15 %. Jungtier-Test auf Entwicklung 0,3 gelockert. Offenes: Beobachtungen/wettbewerbe.md (zur Abnahme).
- [x] **L2 · Laternen-Probe: Laternen kleiner, eigene Kulisse 🖥️ (A2).** Kulisse „verglaste Laternen-Galerie im Leuchtturm“, 1920 × 1080 WebP über den Bildserver; Hinweis „vorläufig“ und Platzhalter-Eintrag entfernen.
  - *Erledigt 2026-12-07:* Laternen auf 0,65 der bisherigen Größe gezeichnet (`LATERNE_GROESSE` in `zielschiessen/laternen.ts`), Trefferkreis und Kern unverändert, die Schwierigkeit bleibt damit gleich; Ketten mit Messingglanz, auch vor dunklen Balken sichtbar. Kulisse „verglaste Wachstube oben im Leuchtturm in der Dämmerung“ über den Bildserver (`werkzeuge/raeume/katalog.py`, `kulisse-probe-laterne-v2-s2`, 8 Kandidaten), 1920 × 1080 WebP (320 KB); die Ketten hängen von der Holzdecke. Vermerk „vorläufig“ und Platzhalter-Eintrag entfernt (Prüfbilder `59m2-probe-laterne`, `59m3-probe-laterne-8s`).
- [x] **L3 · Kampf: breitere Minispielfenster auf großen Bildschirmen (A3).** Auftraggeber 2026-12-07: bei 1920 × 1080 soll das Kampfbild wachsen; dafür werden die Minispielfenster breiter (betrifft alle Minispiele, alle prüfen). *Erledigt 2026-12-07:* zentral über `--minispiel-fenster-breite` (`grundlagen.css`: mindestens 90rem, sonst ein 16:9-Streifen der Bildschirmhöhe, höchstens der Platz bis zum Rand) für alle Fenster mit Minispiel (`spiel.css`). Fenster bei 1920 × 1080 1843 statt 1440 px, bei 2560 × 1080 1920 px, bei 1280 × 720 unverändert; Kampfbild bei 1920 × 1080 etwa 1330 statt 920 px breit. Geprüft: Kampf, Zielschießen, Boden- und Flugrennen, Schau, Ranken- und Laternen-Probe, Karte lesen bei 1280 × 720, 1920 × 1080, 2560 × 1080; neu `68b-kampf-wahl-2560x1080`. Karte lesen: Karte bleibt gleich groß, nur die Hinweisspalte wird breiter.
- [x] **L4 · Porträt Odila: Dohle ganz im Rahmen (A9).** Kopf-/Ausschnittdaten in `raeume/portraets.ts`. *Erledigt 2026-12-07:* neues optionales Feld `begleiterRechts` in `PORTRAET_KOPF` (rechtester Punkt eines Begleiters); das Bild rückt dann so weit nach links, dass er mit `PORTRAET_RAHMEN.rand` Abstand im Rahmen bleibt. Odila: Dohle in großem und kleinem Rahmen ganz zu sehen, Kopf gleich groß, Kopfmitte etwas links der Mitte.
- [ ] **L5 · Szenenbilder: drei Grenzfälle umsetzen (A10).** `glocke-kapelle`, `schlitten-hang`, `wald-pilze`: Drache nah am Rand oder rechts.
- [ ] **L6 · Grauschwinge ruht: Erinnerung je Fassung, `glocke-mittag` prüfen (A11).** Die Erinnerung zeigt das Bild der gesehenen Fassung; in `glocke-mittag` nach dem Fahlen suchen und, falls er dort sitzt, das Bild als 🍌-Auftrag aufnehmen.
- [ ] **L7 · Nano-Banana-Aufträge 🍌 vorbereiten (A5, A8, A11).** Je Bild ein Auftrag mit Prompt, Format, Schlüssel, Nachbearbeitung und Ablage in [Bildaufträge Nano Banana](bildauftraege-nano-banana.md): Figuren Bruno und Konrad (Porträt als Vorlage), eigene Szenenbilder der drei Ausklänge, `glocke-sichtung-ruhe`.
