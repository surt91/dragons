# Taskliste: Leibhaut statt Gliederkette (2026-12-08)

Quelle: Entscheidung des Auftraggebers am 2026-12-08 – Variante B des [Vorschlags Animationssystem](vorschlaege/animationssystem.md) als Plan vor 1.0, mit Option auf C ([Roadmap](roadmap.md), Phase 6). Regeln wie bei den bisherigen Tasklisten: je Task ein Commit, abhaken, Offenes nach `design/beobachtungen/drachen-darstellung.md`, Datei löschen, wenn alles erledigt ist. Prototyp: `packages/darstellung/demo/haut.html`.

**Ziel:** Hals, Rumpf und Schwanz der Gliederfigur werden eine weich verformte Haut statt starr gedrehter Teile. Stellungen, Bewegungen, `loese`, Kampf und Bänder bleiben; nur das Zeichnen des Leibes ändert sich. Der Stil (gemalte Teile, Papierschatten, ADR 0015) bleibt.

**Stand vor Beginn (abgenommen 2026-12-08):** Köpfe ohne Halsstummel, wo der Hals von hinten kommt (`teile/kopf-schnitt.ts`); Halsende folgt der Kopfrichtung und bleibt im Kopfumriss (`halsendeAmKopf`, `test/halsende.test.ts`); Skelett mit kurzen Laschen (`LASCHE_ANTEIL`). Diese Regeln muss die Haut halten.

---

- [x] **L1 · Haut des Leibes.** Leibebene einmal in Ruhelage rendern, nicht zerschneiden; als Dreiecksstreifen mit zwei Gewichten je Ecke (benachbarte Leibglieder, Überblendung über etwa einen halben Leibdurchmesser) in `zeichneFigur`; etwa 50 Scheiben statt 241 wie im Prototyp. Eigenschaftstests: Gewichte summieren zu 1, benachbarte Scheiben stoßen ohne Lücke an. Abnahme mit Bogen aller Arten liegend, schlafend und im Kampf.
- [x] **L2 · Kamm, Bänder, Kampfzeichen und Halsende an der Haut.** Rückenkamm, Bänder und feine Zeichen des Kampfs richten sich an der Hautlage aus statt an den Leibgliedern. Das Halsende und der Kopf schließen an das Hautende an; danach prüfen, ob der Kopf des schlafenden Lindwurms wieder am Hals sitzt (Beobachtung „Lindwurm schlafend in der Papierfigur“) und die Choreografie nach dem Drehen am Halsgelenk neu abstimmen.
- [x] **L3 · Kopf mit Halsstumpf neu bewerten.** Entschieden (Auftraggeber 2026-12-09): Variante D – geschnittene Köpfe bleiben, Hals im Liegen und Schlafen flacher (`Haltungsprofil.liegeHals`); Halsstumpf und Vergleichsbogen entfernt. Begründung im [Vorschlag](vorschlaege/animationssystem.md), Abschnitt „L3 Vergleich“.
- [x] **L4 · Beine mit Knie-Gewichten.** Beine als Haut mit Gewichten an Knie und Fußgelenk statt drei starrer Teile; Skelettbeine (Einzelknochen, Becken, Schulterblatt) bleiben starre Knochen.
- [x] **L5 · Leistungsprobe.** Rennen mit acht Startern in Firefox und Chromium, auch ohne GPU; Ziel: kein spürbarer Einbruch der Bildrate gegenüber heute (0,3 ms je Figur). Ergebnis als Messwert in `beobachtungen/technik-hinweise.md`. *Erledigt 2026-12-09: Sammelleinwand je Figur, Scheiben nach Maßstab; Firefox sichtbar wieder 60 /s (technik-hinweise, Leistung).*
- [x] **L6 · Nachtrag zu ADR 0015.** Punkt „Leib als verformte Haut“; Doku-Abgleich (`design/systeme/`, Paket-README, AGENTS.md der Darstellung).
- [ ] **L7 · Entscheidung über C.** Mit Bogen „Standbild ↔ Stellung der Figur“ je Pose vorlegen: Werden die festen Posenbilder zur Stellung der Gliederfigur (eine Wahrheit für Posen)? Offen: Kauen an der Boxtür, Auflösung großer Porträts. *Vergleich liegt vor (2026-12-09, `vorschlaege/animationssystem.md`, Abschnitt „L7 Vergleich“; Empfehlung: C in zwei Stufen, Ganzbild/Porträt nach L3, Boxtür später), Entscheidung beim Auftraggeber.*
