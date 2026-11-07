# Raumansichten: Bilder, Manifest und Raumbeschreibung

Grundlage: [ADR 0008](../../../../design/entscheidungen/0008-begehbares-gestuet-raumansichten.md), [ADR 0009](../../../../design/entscheidungen/0009-technik-nach-neuausrichtung.md), [Raumansichten](../../../../design/oberflaeche/raumansichten.md). Vorlage war der Spike `prototypen/spikes/raumansicht/`.

Jeder Raum ist **Daten**: Hintergrund je Ausbaustufe und Jahreszeit, Weltmaßstab, Anker, Prioritätsmasken und Hotspot-Flächen. Eine reine Funktion `aufbauen(spielstand, variante)` macht daraus die **Szene**, die die Bühne zeigt. Was man besitzt, sieht man: Die Szene enthält genau die Drachen, Eier, Geräte, Personen, Pokale und Briefe aus dem Spielstand.

| Datei | Inhalt |
|---|---|
| `bilder/` | alle Raumbilder (WebP, PNG, SVG), Unterordner je Raum: `hof/`, `stall/`, `labor/`, `bruthaus/`, `kontor/`, `stadt/`, `haendlerhof/`, `box/`, `requisiten/`, `figuren/`, `portraets/`, `ui/`; `platzhalter/` mit den Skizzen |
| `bilder/manifest.json` | Manifest, **erzeugt** von `packages/app/werkzeuge/raumbilder.py` |
| `daten/<raum>.ts` | Raumbeschreibung: die Varianten mit Ankern, Masken, Flächen – **hier arbeitet der Asset-Agent** |
| `<raum>.ts` | `aufbauen`: Spielstand → Szene (Logik; welche Requisite an welchem Anker) |
| `typen.ts` | alle Typen (`Variante`, `Anker`, `Szene`, `Objekt`, `Requisit` …) |
| `bilder.ts`, `bildquellen.ts` | Manifest lesen (rein) bzw. URLs (Vite) |
| `geometrie.ts`, `ebenen.ts`, `posen.ts` | Treffertest, Skalierung, Panorama; Schatten-Ebenen und Zeichenreihenfolge; Posenwahl der Drachen |
| `drachenmassstab.ts` | **Darstellungsmaßstab der Drachen** je Raumklasse und Art – an genau dieser Stelle (siehe unten) |
| `editorausgabe.ts` | Ausgabe des Editors als TS bzw. JSON |

## Koordinaten und Maßstab

- **Bühnenpixel:** logisch 1600 × 900, Ursprung oben links, y nach unten. Ein Hintergrund ist genau 900 hoch; breitere Räume (Panorama) scrollen seitlich. Die Bühne wird als Ganzes skaliert (Letterbox).
- **Anker** sind Fußpunkte: Requisiten stehen mit dem untersten Punkt ihrer Silhouette (`fuss` im Manifest) auf dem Anker, Drachen mit dem Bodenpunkt aus dem Renderer, gezeichnete Requisiten mit der Mitte ihrer Unterkante.
- **Zeichenreihenfolge** nach der Standlinie: normalerweise der Fußpunkt y (weiter unten = weiter vorn). Ein Anker kann sie mit `z` ausdrücklich setzen (z. B. ein Gerät an der Wand); die Raumlogik setzt Versätze (Nest hinten/vorn um das Ei), die erhalten bleiben. Jedes Objekt hat zwei Stufen – Schatten `2·z`, Objekt `2·z + 1` –, Prioritätsmasken liegen bei `2·(unterster Punkt) + 1` und damit über allem, was weiter oben steht.
- **Weltmaßstab** (`weltmassstab`) = Bühnenpixel je Welteinheit des Drachen-Renderers an der Bodenlinie der Anker. Drachen und Eier werden in genau diesem Maßstab gerendert – deshalb muss **jeder Hintergrund in seinem Maßstab gemalt** sein, damit Drachen überall gleich groß wirken.
  - Bezug: 1 Welteinheit ≈ 3,2 mm. Ein ausgewachsener Funkendrache ist ≈ 395 Welteinheiten lang (≈ 1,3 m), ein Glutdrache ≈ 530, ein Wyvern ≈ 515; Jungtiere 35–100 % davon. Eine Tischhöhe von 0,9 m sind ≈ 282 Welteinheiten.
  - Innenräume: **0,78** (Stall, Labor, Kontor; Tischhöhe ≈ 220 px). Bruthaus **1,5** (näher, damit Eier gut zu sehen sind), Boxansicht **1,3**, Stadt **0,42**, Übersicht **0,15**.
  - Ausnahme mit Befund: Das Spike-Bild des Steinstalls malt kleiner (0,56) – der neue Steinstall soll 0,78 einhalten.
- `tiefe` am Anker skaliert den Weltmaßstab für Drachen und Eier, die weiter hinten stehen (z. B. 0,95).

### Darstellungsmaßstab der Drachen (`drachenmassstab.ts`)

Die Drachen sind die Hauptdarsteller ([Raumansichten](../../../../design/oberflaeche/raumansichten.md#darstellung-der-drachen-im-raum)).
Menschen, Möbel und Architektur folgen dem Weltmaßstab des Hintergrunds, **Drachen in Räumen mit Raumklasse**
(`Variante.drachen`) dagegen einem eigenen, zentralen Maßstab:

| Raumklasse | Räume | erwachsener Funkendrache | Obergrenze des Referenztiers |
|---|---|---|---|
| `nah` | Stall, Händlerhof | 500 px | 800 px (halbe Bühnenbreite) |
| `box` | Boxansicht | 720 px | 1000 px |
| `brut` | Bruthaus (Schlüpflinge) | 640 px | 900 px |
| – | Übersicht, Stadt | Weltmaßstab (klein, keine Drachen in der Stadt) | – |

`massstab = min(ziel / L_Funke · (L_ref / L_Funke)^(0,6 − 1), max / L_ref) · tiefe`, mit der Länge `L_ref` des stehenden
Referenztiers der Art (`REFERENZ_LAENGE`, bei Mischlingen nach Artanteilen gewichtet; Funkendrache 392 E, Lindwurm 482,
Wyvern 514, Glutdrache 546, Himmelsdrache 613). Ergebnis im Nahraum: Funkendrache 500 px, Lindwurm 566, Wyvern 588,
Glutdrache 610, Himmelsdrache 654 px. Der Maßstab hängt nur von der Art ab, nicht vom Individuum: Jungtiere und große
bzw. kleine Einzeltiere bleiben im richtigen Verhältnis sichtbar. Hilfe in `aufbauen`: `massstabFuer(variante, drache,
anker)`. Ein Anker mit Breite `b` (Boxen) begrenzt den Drachen waagrecht (`DrachenObjekt.grenzen`): Er bleibt in seiner
Box; ist er breiter, steht er mittig und Kopf bzw. Schwanz verschwinden hinter den Pfosten (Masken).

## Manifest `bilder/manifest.json`

Schlüssel = Pfad ohne Endung relativ zu `bilder/` (z. B. `stall/stall-1`). Felder:

```json
{
  "stall/trog-fisch": {
    "datei": "stall/trog-fisch.webp",
    "art": "sprite",
    "breite": 340, "hoehe": 208,
    "fuss": [0.47, 0.995],
    "stand": [0.06, 0.94],
    "schwerpunkt": [0.5, 0.55],
    "quelle": "Spike raumansicht: trog-fisch-ref-s1"
  },
  "bruthaus/bruthaus-1": {
    "datei": "platzhalter/bruthaus/bruthaus-1.svg",
    "art": "hintergrund", "breite": 1600, "hoehe": 900,
    "platzhalter": true
  }
}
```

| Feld | Bedeutung |
|---|---|
| `datei` | Datei relativ zu `bilder/` |
| `art` | `hintergrund` (ohne Alpha bzw. SVG ab 1600 px), `sprite` (mit Alpha), `ui` (Texturen) |
| `breite`, `hoehe` | Pixel der Datei |
| `fuss` | Sprites: unterster Punkt der Silhouette (u, v ∈ 0…1) – steht auf dem Anker |
| `stand` | Sprites: waagrechte Ausdehnung der Standfläche (u0, u1) – für den Kontaktschatten |
| `schwerpunkt` | Sprites: Schwerpunkt der Silhouette (u, v) |
| `schatten` | Schlüssel der Schatten-Ebene eines Ebenenpaars (setzt das Skript, siehe unten) |
| `schattenVersatz` | Lage der Schatten-Ebene im Objektbild (Pixel), nur wenn der Bildausschnitt abweicht |
| `platzhalter` | `true` für Skizzen aus `platzhalter/` |
| `quelle`, `hinweis` | frei, bleiben beim Neuschreiben erhalten (Prompt, Seed, Herkunft) |

**Arbeitsablauf:** Bild nach `bilder/<raum>/<name>.webp` legen (Sprites mit echtem Alpha, auf den Umriss zugeschnitten; Hintergründe 1600 × 900 bzw. Panorama × 900) und `python3 -I packages/app/werkzeuge/raumbilder.py` aufrufen. Das Skript misst Größe, Fußpunkt, Standfläche und Schwerpunkt. **Platzhalter werden automatisch ersetzt**: Liegt ein echtes Bild unter demselben Schlüssel wie eine Skizze (`platzhalter/bruthaus/bruthaus-1.svg` ↔ `bruthaus/bruthaus-1.webp`), gewinnt das echte Bild – ohne Codeänderung. Die Skizzen selbst schreibt `werkzeuge/platzhalter.py`; sie zeigen Wand, Bodenlinie, Möbel und freie Stellflächen und taugen als Blockout-Referenz für die Bildbearbeitung.

**Ebenenpaare (Objekt + Schatten):** Requisiten, Figuren und Gebäude kommen als zwei Dateien – `<name>.webp` mit **nur den Objektpixeln** (RGBA, keine Hintergrundpixel, sonst übermalt ein vorderes Gerät das dahinter) und `<name>-schatten.webp` mit dem **Abdunklungsfaktor** (weiß = unverändert, dunkler = dunkler; Graustufen oder RGBA). Am einfachsten haben beide denselben Bildausschnitt, dann steht der Schatten von selbst richtig; sonst `schattenVersatz` eintragen. Die Bühne legt die Schatten-Ebene per `mix-blend-mode: multiply` **unter das eigene Objekt und über alles dahinter**. Ohne Ebenenpaar zeichnet sie dasselbe Modell aus den Raumdaten: weichen Kontaktschatten unter der Standfläche (`schatten: { breite, hoehe, deckung, dx, dy }`) und optional den projizierten Schlagschatten der Silhouette (`schlag: { stauchung, scher, weich, deckung }`, Licht von oben links) – wie im Spike, Verfahren B. Ein geliefertes Schattenbild ersetzt beide.

**Austauschbare Requisiten:** Gezeichnete Platzhalter-Requisiten werden zum Bild, sobald unter dem vereinbarten Schlüssel ein Sprite liegt (Hilfe `requisite()` in `hilfen.ts`): `requisiten/<name>`, `figuren/<personal-id>`, `portraets/<id>`, `kontor/ausblick-<jahreszeit>`, `labor/blutprobenkasten`, `labor/talentspaeher`. Das Bild bekommt die Höhe `h` des Ankers.

**Alles auf der Bühne ist gemalt.** Auch Requisiten, die Werte zeigen, sind gemalte Bilder; die App setzt nur noch Text auf gemalte Träger oder wählt gemalte Varianten (gezeichnete SVG-Requisiten bleiben bloß als Platzhalter, falls ein Bild fehlt):

| Requisite | Bilder | Dynamik (Felder von `BildObjekt`) |
|---|---|---|
| Schiefertafel im Stall (Wochenprogramm) | `stall/schiefertafel` | `beschriftung` in Kreide (`schrift: 'kreide'`) auf der leeren Tafel |
| Aushänge am Anschlagbrett | `stadt/aushang-schau`, `stadt/aushang-rennen` | `beschriftung` im Holzschnitt-Druck (`'druck'`), leicht gedreht; das Brett ist im Hintergrund leer gemalt |
| Abreißkalender im Kontor | `kontor/abreisskalender` | `beschriftung` (Woche, Jahr) auf dem leeren Blatt; deckt den gemalten Monatskalender ab |
| Poststapel | `kontor/post-wenig`, `-mittel`, `-viel` | Variante nach ungelesenen Briefen (1–2, 3–5, ab 6; ohne Post kein Stapel) |
| Feuer im Bruthaus | `bruthaus/flammen-<schwach\|mittel\|stark>` (+ `-2`, `-3`) | Stärke nach dem Temperaturdrittel; `flackern`: weitere Einzelbilder blenden weich darüber (bei „wenig Bewegung“ ruhig) |
| Thermometer | `bruthaus/thermometer-leer` + `-voll` (deckungsgleich) | `fuellung`: die gemalte Säule ist bis zur Temperatur sichtbar |

`Beschriftung`: Fläche in Bildanteilen (`flaeche: [u0, v0, u1, v1]`), Zeilen (`gross`, `groesse`), Schrift (`kreide`, `tinte`, `druck` – alle aus Fraunces) und Drehung. Die Schriftgröße folgt der Fläche.

## Raumbeschreibung: `Variante`

Eine Variante je Hintergrund (Ausbaustufe bzw. Ort); **Jahreszeiten teilen die Anker** (Bearbeitungen sind deckungsgleich), Ausbaustufen nicht (Bearbeitungen verschieben Tische bis ≈ 20 px).

```ts
export const LABOR_2: Variante = {
  id: 'labor-2',
  hintergrund: { standard: 'labor/labor-2', winter: 'labor/labor-2-winter' }, // je Jahreszeit, sonst `standard`
  breite: 1600,                        // Weltbreite (Panorama > 1600)
  weltmassstab: 0.78,                  // px je Welteinheit an der Bodenlinie
  licht: { art: 'warm', x: 0.5, y: 0 },// Licht-Overlay: warm | tag | kuehl | dunkel, Lichtquelle in Bühnenanteilen
  anker: {
    pigmentprisma: { x: 570, y: 510, h: 160 },     // Fußpunkt, Höhe (oder Breite `b`) des Bildes; optional `z` (Standlinie)
    tieraerztin: { x: 801, y: 845, h: 515 },
  },
  masken: [                                        // Prioritätsmasken: Hintergrund über die Figuren legen
    [[42, 100], [102, 100], [102, 708], [42, 708]],
  ],
  flaechen: {                                      // Hotspot-Flächen im Bild; Bedeutung legt `aufbauen` fest
    regal: [[110, 95], [330, 95], [330, 470], [110, 470]],
    ausgang: [[0, 872], [1600, 872], [1600, 900], [0, 900]],
  },
  platzhalter: 'Text für das Schild „Platzhalter“ (nur solange das Bild fehlt)',
};
```

- **Hintergrund aus Kacheln** (Panorama oder Nahansicht aus einem vorhandenen Bild): `standard: [{ bild, ausschnitt: [x0, y0, x1, y1], x?, breite?, filter? }, …]`. Kacheln reihen sich lückenlos aneinander; ohne `breite` füllt ein Ausschnitt die Bühnenhöhe. So entstehen die Platzhalter-Panoramen von Fachwerk- und Steinstall und die Boxansicht.
- **Anker** heißen nach ihrer Rolle; nummerierte Plätze `name-1`, `name-2`, … werden der Reihe nach belegt (z. B. Boxen, Nester, Pokalplätze). Pflichtanker je Raum stehen im Kopf der jeweiligen `daten/<raum>.ts` und in der Liste unten; Tests prüfen Anzahl und Lage.
- **Masken** liegen in der Zeichenreihenfolge auf Höhe ihres untersten Punkts: Alles, was weiter oben steht, verschwindet dahinter (Boxenpfosten vor den Drachen).
- **Flächen** sind Polygone; Hotspots von Bild-Requisiten und Drachen nutzen dagegen die Alphamaske.

## Editor

`npm run -w packages/app dev`, dann z. B. `http://localhost:5180/#/stall?editor` (nur im Entwicklungsmodus; `?demo=ausgebaut` vorne an die Adresse für einen vollen Stall):

- **Auswählen:** Anker und Polygonpunkte ziehen, Fläche oder Maske anklicken, Entf löscht; Felder z (Standlinie), x, y, b, h und Weltmaßstab direkt ändern.
- **Begrenzungen:** je Objekt der Rahmen (gelb gestrichelt) und der Umfang samt Schatten-Ebene (grau gepunktet); Überlappungen zwischen Objekten sind rot gefüllt, beteiligte Objekte orange, das Objekt am gewählten Anker weiß. Die Liste im Panel nennt die Paare.
- **Anker setzen:** Klick setzt einen neuen Anker (Name wird abgefragt) bzw. den gewählten neu.
- **Maske / Fläche:** Klicks setzen Punkte, Enter oder Doppelklick schließt, Esc bricht ab.
- Pfeiltasten und Mausrad scrollen im Panorama. Die Szene folgt jeder Änderung sofort.
- Ausgabe als **TS** (direkt in `daten/<raum>.ts` einfügen) oder **JSON**, Knopf „Kopieren“.

## Szene und Bühne (für Entwickler)

- `szeneFuer(raum, stand, parameter?, variante?)` (index.ts) → `Szene` mit `objekte` (`bild`, `drache`, `ei`, `requisit`), `flaechen`, `schilder` (HTML-Namensschilder mit Rosetten), `masken`, `licht`, `platzhalter`. Jeder Hotspot hat `text` (Statuszeile), `aktion` (Raum betreten oder Fenster öffnen, `lib/fenster.ts`) und `zeiger` (`benutzen`, `ansehen`, `gehen`, `sprechen`).
- Posen (`posen.ts`): erschöpft → schläft, missmutig → liegt, alt → liegt meist, Schlüpfling → schläft oft, sonst steht er; gelegentlich frisst er am Trog (Auge über dem Trog, Anker `fressen-i`; der Trog steht vorn in der Box, der Drache dahinter) – deterministisch je Drache und Woche.
- Die Bühne (`src/buehne/`) zeichnet die Ebenen, macht den Treffertest (Alphamaske bzw. Polygon), setzt Statuszeile und Mauszeiger, legt für Tastatur und Bildschirmleser eine Liste unsichtbarer Knöpfe über die Hotspots und scrollt Panoramen (Rand, Pfeiltasten, Mausrad).

## Was der Asset-Agent liefern soll (Platzhalter)

Stand 2026-11-07. Format jeweils wie oben; Anker nach der Platzhalter-Skizze bzw. den heutigen Werten in `daten/`, danach im Editor nachziehen.

| Bild (Schlüssel) | Größe, Weltmaßstab | Anker und Flächen, die passen müssen |
|---|---|---|
| `stall/stall-1…3` Holz-, Fachwerk-, Steinstall (3, 5, 8 Boxen) | Panorama, Boxöffnung ≥ 600 px, 0,78 (Drachen `nah`) | `box-1…n` (mit `b` = nutzbare Öffnung), `fressen-1…n`, `trog-1…n` (vorn rechts in der Box), `schild-1…n` (am Balken, y ≥ 90), `not-1…3`, `tafel`, `person-1…2`; Masken: Pfosten samt Halbtüren; Fläche `ausgang` – geliefert |
| `haendlerhof/haendlerhof` Gehege der Drachenhändlerin | Panorama 2483 × 900, 0,78 (Drachen `nah`) | `platz-1…4` (1, 3 vorn; 2, 4 hinten mit Tiefe 0,9), `haendlerin`; Flächen `scheune`, `ausgang` – geliefert |
| `bruthaus/bruthaus-1…3` Brutschuppen, Bruthaus, Brutgewölbe | 1600 × 900, 1,5 | `nest-1…2/4/6`, `lager-1…4` (Eierkiste), `feuer`, `thermometer`, `schierlampe` (Wandbord); Flächen `paarungsbuch`, `eierkiste`, `feuerbecken`, `ausgang` |
| `kontor/kontor-1…3` Stube, Arbeitszimmer, Bibliothek | 1600 × 900, 0,78 | `post`, `kalender`, `ausblick` (Fenster), `pokal-1…12` (Pokalschrank, 3 Fächer); Flächen `schreibtisch`, `kalender`, `pokalschrank`, `truhe`, `regal`, `wandkarte`, `ausgang` |
| `kontor/ausblick-fruehling/sommer/herbst/winter` | Ausschnitt ≈ 236 × 306 | Fensterausblick je Jahreszeit (oder als Jahreszeit-Varianten des Kontors) |
| `stadt/stadt` Markt | Panorama 2607 × 900, 0,33 | `haendler`, `schaufenster-1…4`, `bewerber-1…5`, `plakat-1…3` (gemalte Aushänge auf dem leeren Brett); Flächen `drachenhaendler`, `gehege` (→ Händlerhof), `feinmechaniker`, `gesindeboerse`, `anschlagbrett`, `weg` |
| `box/box-stall`, `box/box-nest`, `box/box-wiese` Boxansicht (Box, Nest, Sonnenwiese) | 1600 × 900, 1,3 | `drache`, `schild`, `trog` (Stall), `nest` (Nest), `portraet`, `pergament`, `lebensbuch`, `buerste`, `ball`, `sattel`; Fläche `ausgang`. Heute vergrößerte Ausschnitte; ein geliefertes Bild wird automatisch verwendet |
| `labor/labor-3` Turmlabor | 1600 × 900, 0,78 | wie `labor-2`: `tafel`, `messstand`, `pigmentprisma`, `blutprobenkasten`, `erbfolgeAbakus`, `tieraerztin`, `talentspaeher`; Fläche `regal`, `ausgang`; wird automatisch verwendet, Anker im Editor prüfen |
| `hof/hof-fruehling` Übersicht in Blüte | 1600 × 900, 0,15 | deckungsgleich mit `hof-sommer`; wird automatisch verwendet |
| `hof/labor-3`, `hof/bruthaus-2`, `hof/bruthaus-3`, `hof/kontor-2`, `hof/kontor-3` (+ `-winter`) | Sprites wie Stufe 1 | Anker `<gebaeude>-<stufe>` in `daten/hof.ts` (Breite je Stufe) |
| `labor/blutprobenkasten` | Sprite, Höhe ≈ 120 px | Anker `blutprobenkasten` (Tisch) |
| `labor/talentspaeher` | Figur, Höhe ≈ 495 px | Anker `talentspaeher` (heute steht der Farbkundler stellvertretend) |
| `figuren/stallbursche`, `figuren/flugjockey-wendel`, `figuren/flugjockey-ilka`, `figuren/handlerin-ammerland`, `figuren/haendlerin`, Bewerber `figuren/<kandidat-id>` | Figuren mit Alpha | Stall `person-1…2`, Stadt `haendler`, `bewerber-1…5` |
| `portraets/<personal-id>`, `portraets/haendlerin`, `portraets/vermittlerin`, `portraets/feinmechaniker` | Kopf und Schultern, ≈ 5 : 6 | Dialogfenster (links) |
| `requisiten/nest-hinten`, `requisiten/nest-vorn` | Nest in zwei Ebenen (Ei liegt dazwischen) | Anker `nest-i` |
| `requisiten/bauschild`, `strohlager`, `buerste`, `ball`, `sattel`, `pergament`, `lebensbuch`, `bilderrahmen`, `pokal-gold`, `rosette-silber`, `rosette-bronze` | Sprites | jeweilige Anker (Übersicht, Stall `not-i`, Boxansicht, Kontor `pokal-i`) |
| Feuer im Bruthaus | Flammen je Stärke + Einzelbilder (`bruthaus/flammen-<stärke>[-2,-3]`) | Anker `feuer` (Fuß der Flammen in der gemalten Feuerstelle) – geliefert |

Alle Requisiten und Figuren bitte als **Ebenenpaar** (Objekt + `-schatten`, siehe oben).

**Nachbesserung nach dem Feedback (2026-11-07):** Ställe 1–3 neu als Panoramen mit Boxen für den größten Drachen
(Holzstall 2933 px, Fachwerkstall 4516 px, Steinstall 6888 px aus zweimal derselben Hälfte mit vier offenen Bögen),
Händlerhof (`haendlerhof/haendlerhof`, 2483 px) als Nahraum der Drachenhändlerin – auf der Stadt bleibt das Gehege leer,
Gehege, Scheune und Händlerin führen dorthin; Stadt mit leer geflicktem Anschlagbrett; gemalte Wert-Requisiten (Tabelle
oben); die Labortafel ist entfernt (Belegung im Raumtitel, Geräteübersicht über die Fläche `geraete`: Wandbord bzw.
Anatomietafel).

**Geliefert (2026-11-07, Pipeline [`werkzeuge/raeume/`](../../../../werkzeuge/raeume/README.md), `app_liefern.py`):**
Übersicht im Frühling; Gebäude Stall, Labor, Bruthaus, Kontor je Stufe 1–3 mit Winter (Bruthaus 1 ist jetzt der kleine
Brutschuppen, der Kuppelbau Stufe 2); Fachwerkstall (5 Boxen) und Steinstall (8 Boxen) als Panoramen in 0,78; Bruthaus 1–3
nach den Platzhalter-Skizzen; Kontor 1–3 mit Fensterausblick je Jahreszeit (Sprossen und Vorhänge als Masken); Stadt als
Panorama (2607 px, 0,33); Boxansicht im Stall; Turmlabor; Blutprobenkasten, Talentspäher; Figuren und Porträts aller
Kandidaten, Stallbursche, Händlerin Rieke, Vermittlerin, Feinmechaniker; Requisiten Nest hinten/vorn, Bauschild, Strohlager,
Bürste, Ball, Sattel, Pergament, Lebensbuch, Bilderrahmen, Pokal (Gold), Rosetten (Silber, Bronze). Alle Sprites als
Ebenenpaar; im Labor zusätzlich in situ gemalte Geräte (`labor/insitu/<variante>-<gerät>`, Anker `<gerät>-insitu`,
Rückfall auf das Sprite, wo der Ausschnitt nicht sauber war). Offen: `box/box-nest`, `box/box-wiese`, Feuer als
Sprite-Blatt, Bewerberinnen-Porträt `portraets/vermittlerin` ohne Figur.

Gemalt vorhanden (aus dem Spike): Übersicht Sommer/Herbst/Winter, Gebäude Stall 1–3, Labor 1–2, Bruthaus 1, Kontor 1 (jeweils mit Winter), Bauplatz; Stall 1–3 (innen), Tröge mit fünf Futtersorten; Labor 1–2, Messstand, Pigmentprisma, Erbfolge-Abakus, Schierlampe, Tierärztin, Farbkundler (Sprites nach Verfahren B, ohne Hintergrundpixel; Schatten gezeichnet); Rahmen-Texturen (Holz, Pergament, Ecke). Die Laborgeräte werden gerade neu erzeugt (Perspektive, Schatten) – die Ebenenpaare einfach unter denselben Schlüsseln ablegen (`labor/messstand.webp` + `labor/messstand-schatten.webp`) und das Manifest neu schreiben.

## Prüfen

- `npx vitest run` – u. a. `test/raeume.test.ts` (Bilder vorhanden, Anker auf der Bühne, Boxen und Nester je Stufe, Szenen aus dem Spielstand), `test/buehne.test.ts` (Treffertest, Skalierung, Panorama, Posen, Schatten-Ebenen, Standlinien, Überlappungen)
- `packages/app/werkzeuge/aufnehmen.sh` – Bildschirmfotos aller Räume nach `packages/app/screenshots/`
- `node packages/app/werkzeuge/durchspielen.mjs` – Durchspiel-Test im Browser (Hover, Klick, Fenster, Woche, Namensgebung, Tastatur)
