# 0010 – Optionaler Künstler: Bilder zur Laufzeit über einen eigenen ComfyUI-Server

- Status: angenommen
- Datum: 2026-11-07
- Ausgearbeitet in: [Der Künstler](../systeme/kuenstler.md) · Ergänzt: [ADR 0005](0005-grafik-bemalte-teile.md) (KI-Porträts als optionale Ebene)

## Kontext

[ADR 0005](0005-grafik-bemalte-teile.md) sieht KI-Porträts einzelner Drachen als optionale, spätere Ebene vor. Die Gründe dagegen waren Kosten pro Bild, die nötige Online-Verbindung und Hunderte Drachen je Partie. Mit [ADR 0007](0007-wenige-drachen-tiefe-bindung.md) gibt es nur noch wenige, langlebige Drachen. Der Auftraggeber betreibt einen eigenen ComfyUI-Server. Er wünscht sich eine optionale Anbindung: Ist ein Server eingetragen und erreichbar, erscheint ein Künstler im Gestüt. Bei ihm lassen sich zur Laufzeit Bilder erzeugen: schönere Drachen, Porträts und neu dekorierte Räume und Gebäude nach eigener Beschreibung.

## Entscheidung

- **Optionales Modul** „Künstler“. Ohne Server bleibt das Spiel vollständig und unverändert.
- **Der Server wird in den Einstellungen eingetragen**, nicht im Spielstand. Das Spiel erkennt Erreichbarkeit und Fähigkeiten des Servers selbst. Nur dann zieht eine Malerin mit Atelier ins Gestüt ein.
- **Rein kosmetisch:** Jede Spielwirkung gibt es auch ohne Künstler. Aufträge kosten nur Spielgold.
- **Aufträge statt Knopfdruck:**
  - Bilder werden sofort erzeugt, aber mit der Post der nächsten Woche geliefert.
  - Bei Gestaltungsaufträgen legt die Malerin mehrere Entwürfe zur Auswahl vor.
- **Treue und Struktur** sind technisch abgesichert:
  - Bilder eigener Drachen entstehen mit dem Render als Referenz, dazu prüft das Spiel die Silhouette.
  - Umdekorierte Räume entstehen als Bearbeitung des Originals. Das Spiel prüft, ob Struktur und Ankerzonen erhalten geblieben sind.
  - Das Original lässt sich jederzeit wiederherstellen.
- **Grundumfang für das Kern-1.0:** Porträts, veredelte Ansichten erwachsener Drachen und Umdekorieren von Räumen und Gebäuden. Weitere Aufträge folgen nach 1.0.
- **Technik:**
  - eigenes Paket `@drachen/kuenstler` mit ComfyUI-Client, Workflow-Vorlagen als Daten (zuerst Qwen-Image 2.1) und Prüfungen
  - Bilder als WebP in IndexedDB, getrennt vom Spielstand

## Konsequenzen

- Positiv: Mit wenigen, langlebigen Drachen lohnt sich ein eigenes Gemälde pro Drache. Das stärkt die Bindung ([Säule 1](../00-vision.md#design-säulen)).
- Positiv: Der Spieler kann sein Gestüt persönlich gestalten, ohne dass die Spiellogik oder die Konsistenz der Räume leidet.
- Der Spielstand bleibt deterministisch. Die Bilder sind ein Anhang, kein Teil der Simulation.
- Browser-Hürden (CORS, Zugriff auf private Netze) sprechen für das lokal gestartete Spiel oder die Desktop-Version (Tauri) als empfohlene Nutzung des Künstlers.
- Die Qualität hängt vom Modell auf dem Server ab. Die Prüfungen fangen grobe Fehler ab, keine Geschmacksfragen. Deshalb gibt es Entwürfe zur Auswahl und die Möglichkeit, ein Bild abzulehnen.
- Lizenz: Das Spiel liefert keine Modellgewichte aus. Für die Modelle auf dem eigenen Server ist dessen Betreiber verantwortlich.

## Nachtrag 2026-11-29: Umdekorieren der Haupträume in 1.0

Entschieden vom Auftraggeber (2026-11-29): Das Umdekorieren von Räumen im Atelier der Malerin wird vollständig Teil von **1.0**:

- **Umfang:** Alle sieben begehbaren Haupträume (`kontor`, `stall`, `bruthaus`, `labor`, `box`, `trainingsplatz`, `trophaeenzimmer`-Abschnitte) – ohne Einzelgebäude-Sprites auf der Übersicht.
- **Ablauf & Kosten:** Direkte Entwurfs-Auswahl (3 Entwürfe je Auftrag über Qwen-Image 2.1 `edit` am eigenen ComfyUI-Server) gegen Spielgold (`KOSTEN.umdekorieren`); Fehlschläge werden erstattet. Original und Musterbuch (bis zu 12 gespeicherte Fassungen je Bild in IndexedDB) sind jederzeit wieder wählbar.
- **Ausbau-Kosten entschieden:** Nach einem Gebäude-Ausbau ist das einmalige Neumalen des ausgebauten Raums auf der neuen Stufe **kostenlos** (im Ausbaupreis enthalten; `istUmdekorierenKostenlosNachAusbau` im Kern).
- **Technik:** Vollständiger Qwen-Image-2.1-Workflow (`comfyui.ts`), automatische Nieten- und Strukturprüfung (`deko-pruefung.ts`; seit 2026-12-11 auf grobem Helligkeitsraster statt Sobel-Kanten), IndexedDB-Speicher (`atelier-speicher.ts`) und Live-Einbindung im Raumhintergrund (`Hintergrund.svelte`). Kein Versionssprung des Spielstands (`atelier` optional).

## Nachtrag 2026-12-27: Weggehen, während sie malt

Wunsch des Auftraggebers (2026-12-27): Nach dem Auftrag kann man gehen und bekommt einen Brief, sobald es fertig gemalt ist; eine Lupe vergrößert die Bilder im Atelier.

- **Auftrag im Spielstand:** `atelier.auftrag` (optional, höchstens einer) hält Raum, Ansicht, Wunsch, Preis und Vorzustand. Gemalt wird in der App unabhängig vom Fenster (`lib/atelier.svelte.ts`). Nach einem Neuladen beginnt der offene Auftrag von vorn; ohne Bildserver wartet er. Zurückziehen erstattet das Gold.
- **Lieferung sofort statt mit der Post der nächsten Woche** (ändert „Aufträge statt Knopfdruck“ oben): Die Malerin schreibt (`BriefArt` `atelier`), wenn die Entwürfe oder ein Porträt fertig sind oder kein Entwurf gelungen ist, dann mit Erstattung. Ist das Atelier gerade offen, genügt die Meldung.
- **Entwürfe warten** in IndexedDB beim Datensatz des Bilds, bis einer gewählt ist oder alle verworfen sind. In die Datei des Gestüts (Vollpaket) kommen sie nicht.
- Ein Porträt kostet nichts und steht nicht im Spielstand: Wird die Seite währenddessen neu geladen, ist es neu zu bestellen.
- **Volle Auflösung:** Umdekorierte Räume malt sie in der Größe des Raumbilds (`UMDEKORIEREN.maxKante`), abgelegt als WebP. Das dauert je Entwurf ein bis drei Minuten statt 20 Sekunden; weil niemand mehr davor wartet, geht Schärfe vor (Auftraggeber 2026-12-27: „deutlich verbessern“). Gemessen: etwa 167 s im Steinstall, 91 s im Kontor, 55 s in der Box. Eine doppelte Fassung (`@2x`) wie bei den mitgelieferten Räumen gibt es nicht; auf 4K-Bildschirmen sind die Entwürfe weicher. Direkt groß gemalt war sauberer als klein gemalt und in Kacheln nachgezeichnet.
