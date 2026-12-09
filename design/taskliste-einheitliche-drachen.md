# Taskliste: Einheitliche Drachen (2026-12-09)

Quelle: Entscheidung des Auftraggebers am 2026-12-09 – Ansatz (a) mit (b) als Mechanismus des [Vorschlags Einheitliche Drachen](vorschlaege/einheitliche-drachen.md) ([Roadmap](roadmap.md), Phase 6, vor 1.0). Die Figur wird die einzige Wahrheit; Ganzbild, Porträt, Boxtür und Ersatzbild im Rennen sind Schnappschüsse der Figur. Feste Bilder mit Gesamtschatten, ruhende Raumbilder aus der Ruhestellung. Maßstab: die Güte der heutigen Standbilder. Je Task ein Agentenauftrag und ein Commit, abhaken, Offenes nach `design/beobachtungen/drachen-darstellung.md`, Datei löschen, wenn alles erledigt ist. Prüfungen, Aufwand und Belege je Task: Tabelle „Entwurf der Taskliste“ im Vorschlag. Vergleichsbogen `packages/darstellung/demo/einheit.html`.

---

- [x] **E1 · Kopf und Hals der Figur in Standbild-Güte.** Kopf und Hals der Figur sehen in Ruhe, im Porträtausschnitt und in Bewegung so gut aus wie die heutigen Standbilder: natürliche Proportionen (Hals nicht gestaucht, Kopf nicht zu tief oder zu weit hinten), sauberer Übergang ohne Kehlflecken, Bänder, Kanten; Naht beim Drehen (Fressen, Liegen, Kiefer) bleibt verdeckt. Deckungsgleich mit dem Standbild muss der Kopf nicht sein (Auftraggeber 2026-12-09); der Augenversatz im Bogen ist nur ein Hinweis.
- [x] **E2 · Auflösungsstufen.** Teile je Anzeigegröße in 1–2-facher Zielauflösung, ruhende Bilder 2-fach mit Halbierungsschritten; Rennen weiter 60 Bilder/s in Firefox und Chromium (sichtbar).
- [x] **E3 · Ruhebild und Schatten.** Ruhende Raumbilder aus der Ruhestellung; feste Bilder mit Gesamtschatten.
- [x] **E4 · Ganzbild, Porträt und Ersatzbild aus der Figur.** `DrachenBild`, Porträt (Box, Trophäenzimmer, `DrachenKopf`), Ersatzbild im Rennen; Porträtausschnitt ohne ferne Glieder; Cache je Drache.
- [x] **E5 · Boxtür.** Drei Stellungen (wach, dösen, fressen) samt Kauen; Türkante, Halsbreite, Schnauzenpunkt aus der Lösung.
- [ ] **E6 · Rückbau.** Feste Posen und Boxtür aus `bauen`/`zeichenplan`, Posen-Demos und Vergleichsseiten (`posen-c`, `einheit`) entfernen. *Teil 1 erledigt:* Boxtür, Bodenschatten und Porträt aus Zeichenplan und `bauen`, `zeichne`/`bild` des Renderers, Platzhalter der App, Demos `posen`, `posen-c`, `einheit`, `hals`. *Offen (E6b):* Ruheposen `liegend`, `schlafend`, `fressend`, `laufend` samt Phase/Gleiten aus `bauen`, Haltungsprofilen und Tests.
- [ ] **E7 · Abschluss.** Vergleichsbogen, Leistung, ADR-Nachtrag (ADR 0015), Firefox-Lauf.
