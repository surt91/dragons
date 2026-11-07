# Technik: Optionen

Status: entschieden → [ADR 0004](../entscheidungen/0004-technik-web-typescript.md), nach der Neuausrichtung auf Raumansichten neu bewertet und bestätigt in [ADR 0009](../entscheidungen/0009-technik-nach-neuausrichtung.md) · Hängt ab von: [Grafikstil](../grafik/stil-optionen.md)

## Anforderungen

| Anforderung | Bedeutung für die Technik |
|---|---|
| **Viel Benutzeroberfläche** | Stammbäume, Tabellen, Markt, Genom- und Prognose-Ansichten, Labor – das Spiel ist zu großen Teilen UI. |
| **Prozedurale 2D-Grafik** | Kurven, Shader (Muster, Aquarell), Animation (bei Grafikoption A/B). |
| **Minispiele** | Echtzeit-Eingabe, einfache Bewegung/Physik, Partikel (Feuer!), Sound. |
| **Simulation** | Deterministisch und testbar; Rivalen-Gestüte simulieren Hunderte Drachen im Hintergrund. |
| **Speichern/Laden** | Spielstände mit vollständigen Genomen und Stammbäumen. |
| **Plattform** | noch offen: Browser, Desktop (z. B. Steam), Mobil? |

## Grafikstil → passende Technik

| Grafikoption | Gut geeignet |
|---|---|
| A/B prozedurales 2D | Web (TypeScript) oder Godot |
| C modulare gezeichnete Teile | Godot oder Unity (Skelettanimation eingebaut); Web mit Spine-Runtime |
| D Pixelart | Godot oder Web |
| E 3D | Godot oder Unity; Web mit three.js/Babylon.js |

## Optionen

### 1 – Web: TypeScript + PixiJS + UI-Framework

Aufbau: **TypeScript**, Build mit **Vite**, Benutzeroberfläche mit **Svelte** oder **React**, Drachen und Minispiele mit **PixiJS** (WebGL/WebGPU-Renderer für 2D, eigene Shader möglich). Für eine Desktop- bzw. Steam-Version **Tauri** oder Electron, für Mobilgeräte Capacitor.

- **Pro**
  - HTML/CSS ist für datenreiche Oberflächen (Tabellen, Stammbäume, Tooltips, Diagramme) kaum zu schlagen – ideal für ein so menülastiges Spiel.
  - Sehr schnelle Iteration (Hot Reload), läuft überall, teilen per Link.
  - Rein codebasiert, kein Editor nötig – ideal für die Zusammenarbeit mit Claude, das in TypeScript sehr produktiv ist.
  - Exzellente Testwerkzeuge (Vitest, Playwright, eigenschaftsbasierte Tests mit fast-check – z. B. um Mendel-Verhältnisse statistisch zu prüfen).
  - Riesiges Ökosystem (Diagramme, Audio, Speicherformate).
- **Contra**
  - Keine Engine: Szenenverwaltung, Animationswerkzeuge, Partikel und „Game Feel“ für Minispiele müssen selbst gebaut oder aus Bibliotheken zusammengesetzt werden.
  - Kein visueller Editor für Feintuning (Layouts, Animationskurven).
  - Steam-Veröffentlichung über Tauri/Electron ist gut machbar, aber ein weniger ausgetretener Pfad als mit einer Engine.
- **Werkzeuge**: Node.js, Vite, TypeScript, Svelte oder React, PixiJS, Vitest, Playwright, ein aktueller Browser.

### 2 – Godot 4 (GDScript)

Freie Open-Source-Engine (MIT-Lizenz) mit Editor.

- **Pro**
  - Echte Spiel-Engine: Szenen, AnimationPlayer, Skeleton2D, Partikel, Audio, Eingaben – **Minispiele und Game Feel sind deutlich einfacher**.
  - Eigene Shader-Sprache, gut geeignet für Turing-Muster und Stil-Shader.
  - Export für Windows, Linux, macOS, Android, iOS und Web aus einer Hand.
  - Kostenlos, ohne Lizenzrisiken, aktive Community.
- **Contra**
  - **Datenlastige Oberflächen sind mühsamer** als im Web (Tabellen, verschachtelte Listen und Rich-Text-Tooltips gehen, aber mit mehr Aufwand).
  - Editor-zentrierter Arbeitsablauf: Szenendateien sind zwar Text, aber visuelles Feintuning passiert im Editor – also bei dir. Die Zusammenarbeit mit Claude ist dadurch etwas indirekter.
  - Web-Export möglich, aber mit größerem Download und Einschränkungen bei C# (aktuellen Stand prüfen).
  - Testen mit GUT oder gdUnit4 geht, ist aber weniger komfortabel als im Web-Ökosystem.
- **Werkzeuge**: Godot 4.x, GDScript (oder C#), GUT/gdUnit4.

### 3 – Rust + Bevy

- **Pro**: hohe Performance, starke Typsicherheit, ECS-Architektur, WebAssembly möglich.
- **Contra**: Bevy ist (Stand des letzten Wissens) noch vor Version 1.0, mit Breaking Changes in fast jedem Release; die UI ist die große Schwachstelle; lange Compile-Zeiten bremsen die Iteration. Für ein UI-lastiges Simulationsspiel klar überdimensioniert.
- **Werkzeuge**: Rust-Toolchain, Bevy, ggf. egui.

### 4 – Unity (C#)

- **Pro**: ausgereift, großer Asset Store, sehr gute 2D-Animation mit austauschbaren Körperteilen (Sprite Library) – stark bei Grafikoption C. Gute Unterstützung für Mobilgeräte und Konsolen.
- **Contra**: proprietär, mit wechselhafter Lizenzpolitik in der Vergangenheit; schwergewichtig und Editor-zentriert; für prozedurales 2D überdimensioniert.
- **Werkzeuge**: Unity Editor, C#, Rider oder Visual Studio.

## Vergleich (für Grafikoption A/B)

| Kriterium | Web/TS | Godot | Bevy | Unity |
|---|:-:|:-:|:-:|:-:|
| UI-lastige Spiele | +++ | + | − | ++ |
| Prozedurale 2D-Grafik/Shader | ++ | +++ | ++ | ++ |
| Minispiele / Game Feel | + | +++ | ++ | +++ |
| Iterationsgeschwindigkeit | +++ | ++ | − | + |
| Testbarkeit der Simulation | +++ | + | +++ | ++ |
| Zusammenarbeit mit Claude | +++ | ++ | ++ | + |
| Plattformen | Browser, Desktop, (Mobil) | alle gängigen | Desktop, Web | alle inkl. Konsolen |
| Kosten / Lizenz | frei | frei | frei | frei bis Umsatzgrenze |

## Empfehlung (vorläufig)

**Web/TypeScript**, sofern sich Grafikoption A/B bestätigt und Konsolen kein Ziel sind: Das Spiel ist überwiegend Simulation und Oberfläche, und genau dort ist das Web am stärksten. Die Minispiele sind bewusst klein gehalten (ihr Einfluss ist durch den [Leistungskorridor](../systeme/wettbewerbe.md#grundprinzip-der-leistungskorridor) begrenzt) – dafür reicht PixiJS gut aus.

**Godot** ist die bessere Wahl, wenn die Minispiele deutlich mehr Gewicht bekommen sollen, du selbst gern im Editor arbeitest oder Grafikoption C (gezeichnete Teile mit Skelettanimation) gewählt wird.

## Architekturgrundsätze (unabhängig von der Technik)

- **Simulationskern als eigenständige Bibliothek**: Genetik, Aufzucht, Wirtschaft und Wettbewerbsauflösung ohne Abhängigkeit von Darstellung oder UI.
- **Deterministisch mit seedbarem Zufallsgenerator**: reproduzierbare Tests und Fehlersuche, kein „Neuladen, bis das Ei passt“.
- **Daten getrennt vom Code**: Arten, Gene, Futter, Geräte und Disziplinen als Datendateien – Balancing ohne Codeänderung.
- **Schmale Schnittstelle zu Minispielen**: Ein Minispiel bekommt die Werte des Drachen und liefert nur eine Leistung `p ∈ [0, 1]` zurück ([ADR 0002](../entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md)). So lassen sich Minispiele unabhängig entwickeln, testen und durch den Coach ersetzen.
- **Versionierte Spielstände**, damit sich das Datenmodell weiterentwickeln kann.
