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
