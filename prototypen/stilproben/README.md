# Stilproben

Probebilder der Stil-Kandidaten für die Überarbeitung der Optik (2026-11-11). Gewählt wurde 5c, das Papiertheater in kolorierter Federzeichnung ([ADR 0015](../../design/entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md)). Einstieg: **[index.html](index.html)** im Browser öffnen (funktioniert direkt per Datei, ohne Server).

- Konzepte und Bewertung: [design/grafik/stil-kandidaten.md](../../design/grafik/stil-kandidaten.md)
- Stile als Daten, Erzeugung und Galerie: [werkzeuge/stile/](../../werkzeuge/stile/README.md)

| Ordner | Inhalt |
|---|---|
| `bilder/` | gewählte Probebilder als WebP, gerasterte 90er-Fassungen als PNG, je Bild ein JSON mit Prompt und Seed |
| `roh/` | alle erzeugten Seeds als PNG, nicht versioniert |

Neu bauen: `python3 -I werkzeuge/stile/proben.py` und danach `python3 -I werkzeuge/stile/galerie.py` (aus dem Projektwurzelverzeichnis).
