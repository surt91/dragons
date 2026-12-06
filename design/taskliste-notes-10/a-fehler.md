# A · Fehler und kleine Korrekturen

Teil der [Taskliste Notizen 10](README.md).

- [x] **A1 · Lebensbuch wechselt zu „Tabs“ (Punkt 14).** Die Griffmulden hängen in `packages/app/src/stil/spiel.css`
  (ab Z. ~976/1144) an `.fenster-inhalt > .reiter:first-child`. Vermutung: Sobald vor dem Register ein anderes Element
  steht (Hinweis, Erinnerungsleiste, Meldung …), greift `:first-child` nicht mehr und das Fenster fällt auf die
  normalen Reiter zurück. Ursache im Lebensbuch (`SteckbriefFenster.svelte`) nachstellen, die Bindung der Griffmulden
  robust machen (eigene Klasse/Eigenschaft am Register statt Positionsselektor) und alle Buch-Fenster prüfen.
  Bildschirmfoto: Lebensbuch vor und nach dem auslösenden Ereignis.
  *Erledigt 2026-12-04:* Ursache war der Ehrentitel vor dem Register; die Griffmulden hängen jetzt an der Klasse `daumenregister` (`Register.svelte`).
- [x] **A2 · Reiter springen beim Klick (Punkt 20).** In allen Fenstern mit Reitern (`Register.svelte` und die Fenster,
  die `.reiter` nutzen: Menü, Händler, Kinderstube, Anschlagbrett, Pläne, Standardtafel, Jahreswertung, Farbschlag,
  Werkstatt) stehen die Reiter an fester Stelle: Fenster behalten ihre Oberkante (keine vertikale Zentrierung nach
  Inhaltshöhe), die Reiterleiste scrollt nicht mit, nur der Inhalt darunter. Gemeinsam mit A1 lösen (selbe CSS-Stelle).
  Bildschirmfotos: zwei Reiter desselben Fensters, Reiterleiste deckungsgleich.
  *Erledigt 2026-12-04:* Fenster mit Reitern hängen oben an der Fensterschicht, die Reiterleiste bleibt beim Scrollen stehen (`spiel.css`).
- [x] **A3 · Steckbrief-Balken ausrichten (Punkt 5).** Alle Wertbalken im Steckbrief (`SteckbriefFenster.svelte`,
  Vergleich mit Art/Potenzial aus Commit 93a0e0b) beginnen und enden auf derselben Linie: Bezeichnungen in einer Spalte
  fester Breite (CSS-Grid über alle Zeilen statt je Zeile), Zahlen rechts in eigener Spalte. Bildschirmfoto.
  *Erledigt 2026-12-04:* Werte, Wesen und Zucht in einem Raster (`wertraster`, WertZeile als subgrid), Zahlen rechtsbündig.
- [x] **A4 · Schau: Fokus von Leertaste und Zahlentasten (Punkt 9, Teil 2).** `minispiele/schau/SchauSpiel.svelte`:
  Tasten wirken manchmal nicht. Prüfen, wo die Tastatur gehört wird (Element mit `tabindex="-1"` vs. `window`), was nach
  Klick auf Knöpfe/Info den Fokus stiehlt, und auf einen Fensterweiten Tastenhörer umstellen, der nur bei offenem Spiel
  und ohne fokussiertes Eingabefeld greift. Leertaste darf keinen fokussierten Knopf doppelt auslösen. Test im Browser
  mit Maus-Klick zwischendurch.
  *Erledigt 2026-12-04:* Die Spielbühne hört Tasten fensterweit in der Einfangphase (alle Minispiele), außer bei Eingabefeldern und einem anderen Fenster darüber.
- [x] **A5 · Verband und Kräuter bei geschonten Drachen entfernen (Punkt 8).** Anhänger `stall/verband` an der Stalltür
  und in der Box (`raeume/hilfen.ts` `verband()`, Aufrufe in `raeume/stall.ts` und `raeume/box.ts`) entfernen; Bild aus
  Manifest/Pipeline nehmen, wenn nichts mehr darauf verweist. Die Schonung bleibt erkennbar über Hotspot-Text,
  Steckbrief und Pinnwand (prüfen, dass sie dort steht). Bildschirmfotos Stall und Box.
  *Erledigt 2026-12-04:* Verband an Stalltür und Box entfernt; das Bild bleibt für den Steckbrief. Die Schonung steht neu als Pinnwand-Zettel (`schonung`).
- [x] **A6 · Box: Porträt überlappt den Bilderrahmen links (Punkt 3, Teil 1).** Lichte Weite des Rahmens für das
  Drachenporträt in der Box nachmessen (wie `RAHMEN.innen` im Trophäenzimmer) und das Porträt in die lichte Weite
  setzen; Test wie im Trophäenzimmer („Bild bleibt in der lichten Weite“). Bildschirmfoto bei allen drei Box-Stufen.
  *Erledigt 2026-12-04:* Gemeinsamer Helfer `bilderrahmen()` für Box und Erinnerungswand; Test über alle drei Box-Varianten.
- [x] **A7 · Doppelte Gerüchte (Punkt 18).** Der Kern vergibt ein Gerücht nur einmal (`ausflug.ts` Z. ~342/523), aber
  einige Szenentexte erzählen ein Gerücht, auch wenn es schon bekannt ist (z. B. `glocke` aus der Ruinen-Szene
  `ausfluege.ts` ~551 *und* aus `horn-geschenk`), oder das Gerücht gehört zu einem bereits abgeschlossenen Abenteuer.
  Aufgaben: (1) alle Quellen je Gerücht auflisten (Szenen, Expeditionen, Briefe); (2) Ursache der Meldung „neues
  Gerücht“ ohne nachgehbares Ziel finden (bekannt, abgeschlossen oder gesperrt durch fehlende Gegenstände?);
  (3) Szenen mit bereits bekanntem/erledigtem Gerücht nicht mehr ziehen bzw. eine Textvariante ohne Gerücht nutzen;
  (4) die Meldung nur zeigen, wenn wirklich ein neues Gerücht dazukam *und* „Gerücht nachgehen“ dafür möglich ist,
  sonst den Grund nennen (z. B. „dafür fehlt noch ein Seil“). Test über mehrere Seeds: keine Meldung ohne Neuzugang.
  *Erledigt 2026-12-04:* Quellen je Gerücht und offene Punkte in `beobachtungen/drachenleben-und-abenteuer.md`; freie Szenen mit bekanntem Gerücht kommen nicht mehr (Rückfall, wenn am Ziel sonst nichts bliebe); die Meldung nennt „nachgehen“ oder den Grund (`geruecht-folge.ts`); Tests in `geruechte.test.ts`.
