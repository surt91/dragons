# E · Vorab: Kompatibilitäts-Schnitt vor 1.0

Teil der [Taskliste Notizen 10](README.md).

- [x] **E1 · Spielstände bis 1.0 ohne Kompatibilität, sauberer Anker zu 1.0 (Auftraggeber 2026-12-03).** *Entscheidung:
  Vor 1.0 dürfen Spielstände kaputtgehen.* **Als erstes erledigen**, vor allen Tasks, die die gespeicherte Form ändern
  (C1, C4, C8, C9, D1) – die brauchen dann keine Migration.
  1. **ADR:** Bis zur Veröffentlichung von 1.0 gilt Kern-Regel 5 nur eingeschränkt: Änderungen an der gespeicherten
     Form brauchen keine Migration und keinen eingefrorenen Stand; die Version bleibt bis 1.0 bei 7, ältere Stände
     laden mit dem vorhandenen Hinweis „Bitte beginne ein neues Spiel“. Mit 1.0 wird der Stand als Anker eingefroren,
     danach gilt Regel 5 wieder voll. Ausnahme in `packages/kern/AGENTS.md`/`CLAUDE.md` vermerken.
  2. **Schnitt:** `SPIELSTAND_VERSION` → 7, `AELTESTE_LADBARE_VERSION` → 7. In `speichern.ts` die Migrationen 2→6
     samt Hilfsfunktionen (`v4…`, `vonVersion2…5`, `mitArtklassenIds`, `leereZucht` …), `pruefeOhneSchema`, das
     Nachholen von `starteZeit` und die Altlasten in `ergaenzeAufzaehlungen` (Titel-Umschreibung, Artklassen-IDs,
     `trainieren`-Schwerpunkte, Kundschafterin, Granatring, Bruttemperatur-Normalisierung) entfernen. Den Mechanismus
     selbst (`migriere`, `MIGRATIONEN`, Hülle mit Genschema, Auffüllen wachsender Aufzählungen) behalten. Teststände
     `version-2…6*.json` löschen, einen frischen `version-7.json` anlegen.
  3. **Sonderfälle für alte Stände entfernen:** rund 60 Stellen in Kern und App („ältere Stände“, „fehlt bei älteren …“,
     z. B. `Ergebnis.direkt`/alte Leistungszahl in `wettbewerb-einheit.ts`, Rivalen-Rückfall in `rivalen.ts`, Brief-Ton,
     Gründung/Wappen-Vorgaben, Abenteuerbuch-Güte). Optionale Felder im `Spielstand` (rund 100 in `typen.ts`) einzeln
     prüfen: nur-wegen-Altständen-optional → Pflichtfeld; Felder, deren Fehlen eine Bedeutung hat (z. B. keine Blessur
     = gesund), bleiben.
  4. **Bedeutung statt Text speichern:** Meistertitel (heute Texte, daher `bereinigeTitel`) und Lebensbuch-Einträge
     (Texte, die `hortInfo` zerlegt – Kern-Regel 8) als Kennung mit Angaben speichern, Text beim Anzeigen ableiten.
     Die Fundstück-IDs dafür gemeinsam mit D1 festlegen (D1 baut dann nur noch die Hort-Seite und Bilder). Weitere
     gespeicherte Texte suchen (Briefe, Ergebnisse, Erinnerungen) und je entscheiden: Kennung oder bewusst
     eingefrorener Text (Briefe dürfen als „geschrieben“ bleiben).
  5. **Vorsorge für nach 1.0:** (a) Test, dass jede gespeicherte ID im Anker-Stand (Szenen, Stationen, Gegenstände,
     Gebäude, Gerüchte, Trophäen …) im heutigen Katalog existiert – Umbenennen fällt so sofort auf; (b) festgelegte
     Regel für Unbekanntes beim Laden (Fehler bei Genen/Wappen/Schwierigkeit, stilles Weglassen etwa bei gestrichenen
     Szenen im Abenteuerbuch) und an einer Stelle umgesetzt; (c) vor einer Migration legt die App eine Sicherung des
     alten Stands an (Speicherplatz bzw. Export). Teil (c) darf bis kurz vor 1.0 warten.
  6. **Prüfen:** `npm test`, `npm run typecheck`, Spielstand-Export/-Import als Vollpaket, alle Demo-Stände
     (`?demo=…`) laden, simulierter Spieler und Langzeit-Probe laufen. Im Stand vermerken: eigene Spielstände des
     Auftraggebers laden danach nicht mehr.
  *Erledigt 2026-12-04* (ADR 0038, Commits `0b30741`, `4c2221e`, `cac2090`, `d8fe290`): Version 7 ohne Migrationen, Bereiche
  als Pflichtfelder, Titel als `DrachenTitel` (Siegertitel ohne Jahr), Andenken-Katalog `HORTSTUECKE` (20 IDs, für D1)
  und `LebensbuchEintrag.hort`, `ohneUnbekannteIds`, ID-Test gegen die Kataloge. Langzeit-Probe identisch mit dem
  Stand davor. Teil 5c (Sicherung vor Migration) wartet bis kurz vor 1.0 (`beobachtungen/technik-und-pflege.md`).
