# Raumansichten: das begehbare Gestüt

Status: Entwurf · Grundsatzentscheidung: [ADR 0008](../entscheidungen/0008-begehbares-gestuet-raumansichten.md) · Technik: [ADR 0009](../entscheidungen/0009-technik-nach-neuausrichtung.md) · Grafik: [ADR 0005](../entscheidungen/0005-grafik-bemalte-teile.md) · Spike: `prototypen/spikes/raumansicht/`

## Leitbild

Das Spiel präsentiert sich wie ein Management-Spiel der 90er. Man sieht keine Tabellen, sondern gemalte Orte. Man klickt auf Dinge, nicht auf Menüpunkte. Und man sieht, was man aufgebaut hat. Zwei Regeln gelten für jeden Raum:

1. **Was man besitzt, sieht man.**
   - Jedes Gerät, jede Person, jedes Futter, jeder Pokal, jede Ausbaustufe und jeder Drache hat eine sichtbare Darstellung.
   - Ein Feature ist erst fertig, wenn es im passenden Raum zu sehen ist.
2. **Jede Funktion hat einen Ort.**
   - Den Futterplan öffnet man am Trog, die Bruttemperatur am Thermometer, die Woche beendet man am Wandkalender.
   - Jede Funktion ist zusätzlich über die Leiste, die Tastatur und das Menü erreichbar.

## Bildschirmaufbau

```
╔══════════════════════════════════════════════════════════════════╗
║                                                                  ║
║                    gemaltes Raumbild (Bühne)                     ║
║        Hintergrund · Requisiten · Figuren · Drachen · Hotspots   ║
║                                                                  ║
║            ┌─────────────── Fenster ───────────────┐             ║
║            │ Holz-/Pergamentrahmen, Inhalte wie     │             ║
║            │ Steckbrief, Futterplan, Stammbaum …    │             ║
║            └────────────────────────────────────────┘             ║
╠══════════════════════════════════════════════════════════════════╣
║ ◄ Übersicht │ „Futtertrog von Funkel – Futterplan ändern“ │ 1 240 G │ ║
║ ⌂ Stall  ✦ Brut  ⚗ Labor  ✉ Kontor  ⚑ Reisen │ Frühling, Woche 3, Jahr 2 ║
╚══════════════════════════════════════════════════════════════════╝
```

- **Bühne:**
  - logische Fläche 1600 × 900 (16:9), die als Ganzes in das Fenster skaliert wird
  - am Rand ein ornamentaler Rahmen bzw. Letterbox
  - alle Positionen sind Bühnenkoordinaten
- **Leiste unten:**
  - Zurück und Schnellnavigation zu den Gebäuden
  - **Statuszeile**, die beim Überfahren benennt, was ein Klick tut
  - Gold, Datum und Jahreszeit
  - Postsymbol mit Zahl der ungelesenen Briefe
  - Knopf „Woche beenden“ (dieselbe Funktion wie der Wandkalender)
- **Fenster** öffnen sich über der Bühne. Der Raum bleibt abgedunkelt sichtbar. Je nach Inhalt gibt es verschiedene Rahmen:
  - Pergament für Dokumente
  - Holz für Werkzeuge
  - Buch für Zuchtbuch und Codex
  - Brief für Ereignisse
- **Dialoge** mit Figuren zeigen links ein Porträt (Händler, Rivale, Richterin, Personal) und rechts den Text mit Antwortmöglichkeiten.
- **Mauszeiger** je nach Ziel: Hand (benutzen), Lupe (ansehen), Pfeil bzw. Tür (Raum wechseln), Sanduhr (Woche läuft).

## Navigation

```
                       Gestütsübersicht (Hub)
        ┌──────────┬──────────┬────┴─────┬──────────┬──────────┐
      Stall     Bruthaus    Labor     Kontor   Trainings-   Ahnen-
        │                                       platz      galerie
   Boxansicht                                      
   (je Drache)                    Tor ──► Reisekarte
                                  ┌──────────┼──────────┐
                              Stadt/Markt  Festplätze  Ausflugsziele
                                  │       (je Liga)
                       Händler, Gesindebörse,
                       Anschlagbrett, Verbandshaus
```

## Gestütsübersicht

Ein gemaltes Bild des Anwesens in erhöhter Dreiviertel-Vogelperspektive.

| Element | Dynamik |
|---|---|
| Gebäude: Stall, Bruthaus, Labor, Kontor, Trainingsplatz, Ahnengalerie, Personalhaus | je in Ausbaustufe 1–3; nicht gebaute als **Bauplatz** mit Schild („Hier könnte ein Labor stehen – 800 Gold“) |
| Banner und Wappen | ab Stufe 3 Banner mit dem **Gestütswappen**; Farben und Symbol wählt der Spieler zu Beginn, umgesetzt wie bei den Drachen als eingefärbte Graustufen-Sprites |
| Sonnenwiese | Ruheständler liegen dort in der Sonne |
| Lieblingsdrache | Ein Drache mit Seelenband streift über das Gelände |
| Jahreszeit und Wetter | vier Varianten des Hintergrunds (Blüte, Sommer, Laub, Schnee); Regen und Schnee als Partikel |
| Besucher | Postbote bei neuer Post, Händlerkarren am Markttag, Rivale zu Besuch |
| Personal | Figuren bei der Arbeit (Pfleger mit Schubkarre, Wissenschaftlerin am Laborfenster) |

## Raumkatalog

| Raum | Ausbau | Dynamisch sichtbar | Hotspots → Funktion |
|---|---|---|---|
| **Stall** | Holzstall 3 Boxen → Fachwerkstall 5 → Steinstall 8 | jede Box mit ihrem Drachen in einer Pose nach Zustand (steht, frisst, schläft, verletzt mit Verband); Namensschild; **Trog mit dem Futter laut Plan**; Hort-Haufen; Rosetten der Titel an der Boxtür; Pfleger; Futtersäcke im Hintergrund | Drache → Boxansicht; Trog → Futterplan; Tafel → Wochenprogramm; leere Box → Drachen einstellen |
| **Boxansicht** | – | der Drache groß, sein Hort, seine Stimmung; Bürste, Spielzeug, Leckerbissen, Sattel als Gegenstände | Gegenstände → Zuwendung (Tagewerke); Namensschild → umbenennen; Pergament → Steckbrief und Lebensbuch |
| **Bruthaus** | 2 → 4 → 6 Nester | Nester mit **Eiern in ihrer Schalenfarbe** (aus den Genen); Feuerbecken bzw. Ofen, dessen Flammen der eingestellten Temperatur folgen; Thermometer; Schierlampe, falls gekauft; Schlüpflinge im Nest | Ei → Ei-Fenster (Schierlampe, ausbrüten, verkaufen); Thermometer → Temperatur; Paarungsbuch → Verpaarung planen |
| **Labor** | Kammer (6 Stellplätze) → Werkstatt (10) → Turmlabor (14) | **genau die gekauften Geräte** an ihren Stellplätzen; freie Plätze mit Staubumriss; **angestellte Wissenschaftler** an ihren Arbeitsplätzen; Kreidetafel mit der aktuellen Prognose | Gerät → seine Ansicht (z. B. Pigmentprisma → Farbgene); Wissenschaftler → Gespräch, Erklärung; Archivregal → Stammbaum; Tafel → Prognose |
| **Kontor** (Wohnhaus) | Stube → Arbeitszimmer → Bibliothek | Schreibtisch mit Poststapel (Höhe = ungelesene Briefe); **Pokalschrank mit jedem gewonnenen Pokal**; Rosettenwand; Wandkarte; Bücherregal, das mit dem Codex wächst; Fenster mit Jahreszeit | Kalender → Woche beenden, Termine; Post → Briefe; Truhe → Finanzen; Wandkarte → Reisekarte; Regal → Codex, Zuchtnotizbuch |
| **Trainingsplatz** | je Disziplin eine Anlage, je 2 Stufen | **gebaute Anlagen** (Präsentationsring, Flugparcours-Masten, Schießstand, Kampfring); Coaches; Drachen beim Training laut Wochenprogramm | Anlage → Training dieser Disziplin; Coach → Gespräch, Starts betreuen |
| **Ahnengalerie** | Kapelle → Halle | Porträts aller verabschiedeten Drachen, Rahmen nach Titeln | Porträt → Lebensbuch |
| **Personalhaus** | Kammer → Gesindehaus | Betten bzw. Plätze je angestellter Person | Person → Vertrag, Gehalt |
| **Stadt / Markt** | – (wächst mit dem Ruf) | Drachenhändler mit **den angebotenen Drachen im Gehege**; Futterstand mit Waren der Saison; Feinmechaniker mit Geräten im Schaufenster; Gesindebörse mit wartenden Bewerbern; Anschlagbrett mit Aufträgen und Turnierplakaten; Verbandshaus | Stand → Handel; Bewerber → Gespräch, einstellen; Anschlagbrett → Aufträge, Nennungen; Verbandshaus → Register, Rasse-Anerkennung |
| **Festplatz** (je Liga) | Dorfwiese → Regionalarena → Königliche Arena | Tribünen, Fahnen, Plakate; Rivalen mit ihren Drachen | Meldestelle → Start; Tribüne → Ergebnisse |
| **Reisekarte** | – | gemalte Landkarte; erreichbare Ziele markiert; Jahreszeit | Ziel → Reise bzw. Ausflug |

## Darstellung der Drachen im Raum

- Die Drachen zeichnet der Renderer für bemalte Teile. Für Räume braucht er zusätzlich:
  - **Posen:** stehend (bisher), liegend, schlafend (eingerollt), fressend (Kopf gesenkt)
  - **Maßstab nach Tiefe:** Drachen weiter hinten im Raum erscheinen kleiner
- **Leichte Animation:** Zuerst atmen und wiegen per CSS auf der Bitmap, später Blinzeln, Schwanzschlag und Kopfdrehung über das Skelett.
- **Eier:** eine eigene kleine Darstellung mit Grundform, Schalenfarbe und Muster aus den Genen. So lassen sich „Eier lesen“ ([Aufzucht](../systeme/aufzucht.md#brut)) und Schierlampe auch zeigen.
- **Porträts** für die Ahnengalerie und die Boxansicht: Kopf und Hals vergrößert, im Rahmen.

## Stilmittel der 90er und was wir besser machen

| Übernehmen | Vermeiden |
|---|---|
| gemalte, detailreiche Räume mit kleinen Animationsschleifen (Feuer, Kerzen, Staub, Blubbern) | Pixelsuche → eine Taste (und ein Knopf) hebt alle Hotspots hervor |
| Statuszeile, die beim Überfahren benennt, was ein Klick tut | lange Laufwege → Schnellnavigation in der Leiste, Tastenkürzel |
| Figuren mit Porträts, Briefe und Zeitungsmeldungen | unlesbare Schrift → moderne Schrift in Fenstern, skalierbar |
| Raumklang und Klickgeräusche je Raum | Hotspots nur für die Maus → per Tab erreichbar, Hotspot-Liste für Screenreader |
| ornamentaler Rahmen, Knöpfe mit Relief, Wachssiegel | Bewegungsüberladung → Einstellung „Bewegung reduzieren“ |

Optionaler Spaß: ein **Retro-Filter** (reduzierte Palette, leichtes Dithering), standardmäßig aus ([Ideen-Pool](../ideen-pool.md)).

## Technischer Aufbau (Kurzfassung)

Siehe [ADR 0009](../entscheidungen/0009-technik-nach-neuausrichtung.md).

- **Raumbeschreibung als Daten**, etwa so:

  ```ts
  const LABOR: Raum = {
    hintergrund: { 1: 'labor-1', 2: 'labor-2', 3: 'labor-3' },     // je Ausbaustufe
    fenster: 'jahreszeit',                                          // Ausblick folgt der Jahreszeit
    anker: [
      { id: 'messstand', x: 412, y: 610, massstab: 1, ebene: 3, stufeAb: 1 },
      { id: 'pigmentprisma', x: 780, y: 540, massstab: 0.9, ebene: 2, stufeAb: 1 },
      // …
    ],
    hotspots: [{ id: 'tafel', polygon: [[1180, 140], [1460, 150], [1450, 360], [1175, 350]], aktion: 'prognose' }],
  };
  ```

- Svelte rendert die Ebenen reaktiv aus dem Spielstand. Requisiten haben weiche Kontaktschatten. Der Hit-Test nutzt die Alphamaske des Sprites bzw. ein Polygon.
- **Asset-Werkzeug** `werkzeuge/raeume/`:
  - Prompts als Daten, Seeds, Kontaktbogen
  - Varianten (Ausbaustufe, Jahreszeit) per Bildbearbeitung mit Referenz, damit die Komposition erhalten bleibt

## Asset-Bedarf (Schätzung für das Kern-1.0)

| Gruppe | Anzahl (grob) |
|---|---|
| Übersicht: Hintergrund × 4 Jahreszeiten, Gebäude 7 × 3 Stufen, Bauplätze, Banner | 30–40 |
| Innenräume: 9 Räume × 2–3 Stufen, Fensterausblicke × 4 Jahreszeiten | 30–40 |
| Requisiten: 14 Geräte, Tröge × 5 Futtersorten, Hort 6 Arten × 3 Größen, Pokale, Rosetten, Anlagen | 70–90 |
| Figuren: Wissenschaftler, Coaches, Pfleger, Händler, Rivalen, Richter (Figur + Porträt) | 50–70 |
| Fenster und Rahmen, Symbole der Leiste, Mauszeiger | 30–40 |
| Ausflugs- und Abschiedsszenen | 15–25 |
| **Summe** | **etwa 250–350** |

Bei etwa 10 s je Bild und 2–3 Varianten sind das wenige GPU-Stunden. Den Aufwand machen Auswahl, Freistellen und das Abstimmen von Perspektive und Maßstab. Genau das prüft der Spike.

## Umbau der bestehenden App

| Bisherige Seite | Wird zu |
|---|---|
| Gestüt (Drachenliste) | Gestütsübersicht + Stall |
| Drache (Steckbrief) | Boxansicht mit Steckbrief- und Lebensbuch-Fenster |
| Zucht (Verpaarung, Brut) | Bruthaus (Paarungsbuch, Nester, Thermometer) |
| Pläne | Fenster am Trog (Futterplan) und an der Stalltafel (Wochenprogramm) |
| Wettbewerbe | Anschlagbrett in der Stadt bzw. Festplatz; Minispiele bleiben eigene Szenen |
| Markt | Stadt mit Ständen |
| Labor | Laborraum mit Geräten; Geräte-Fenster |
| Einstellungen | Menü (Zahnrad in der Leiste) |
