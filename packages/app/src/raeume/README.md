# Raumansichten: Bilder, Manifest und Raumbeschreibung

Grundlage: [ADR 0008](../../../../design/entscheidungen/0008-begehbares-gestuet-raumansichten.md), [ADR 0009](../../../../design/entscheidungen/0009-technik-nach-neuausrichtung.md), [Raumansichten](../../../../design/oberflaeche/raumansichten.md). Vorlage war der Spike `prototypen/spikes/raumansicht/`.

Jeder Raum ist **Daten**: Hintergrund je Ausbaustufe und Jahreszeit, Weltmaßstab, Anker, Prioritätsmasken und Hotspot-Flächen. Eine reine Funktion `aufbauen(spielstand, variante)` macht daraus die **Szene**, die die Bühne zeigt. Was man besitzt, sieht man: Die Szene enthält genau die Drachen, Eier, Geräte, Personen, Pokale und Briefe aus dem Spielstand.

| Datei | Inhalt |
|---|---|
| `bilder/` | alle Raumbilder (WebP, PNG, SVG), Unterordner je Raum: `hof/`, `stall/`, `labor/`, `bruthaus/`, `kontor/`, `stadt/`, `haendlerhof/`, `trainingsplatz/`, `box/`, `requisiten/`, `figuren/`, `portraets/`, `ui/`; `platzhalter/` mit den Skizzen |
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
- **Seitenreserve** (`seitenreserve`): gezeichneter Rand links und rechts über den Kern hinaus (eine Zahl für beide Seiten oder `{ links, rechts }`); breite Formate zeigen davon so viel, wie hineinpasst, Panoramen scrollen auch hinein. **Anfangsausschnitt** eines Panoramas: `blickStart` (Welt-x der Mitte), sonst mittig.
- **Anker** sind Fußpunkte: Requisiten stehen mit dem untersten Punkt ihrer Silhouette (`fuss` im Manifest) auf dem Anker, Drachen mit dem Bodenpunkt aus dem Renderer, gezeichnete Requisiten mit der Mitte ihrer Unterkante.
- **Zeichenreihenfolge** nach der Standlinie: normalerweise der Fußpunkt y (weiter unten = weiter vorn). Ein Anker kann sie mit `z` ausdrücklich setzen (z. B. ein Gerät an der Wand); die Raumlogik setzt Versätze (Nest hinten/vorn um das Ei), die erhalten bleiben. Jedes Objekt hat zwei Stufen – Schatten `2·z`, Objekt `2·z + 1` –, Prioritätsmasken liegen bei `2·(unterster Punkt) + 1` und damit über allem, was weiter oben steht.
- **Weltmaßstab** (`weltmassstab`) = Bühnenpixel je Welteinheit des Drachen-Renderers an der Bodenlinie der Anker. Drachen und Eier werden in genau diesem Maßstab gerendert – deshalb muss **jeder Hintergrund in seinem Maßstab gemalt** sein, damit Drachen überall gleich groß wirken.
  - Bezug: 1 Welteinheit ≈ 3,2 mm. Ein ausgewachsener Funkendrache ist ≈ 395 Welteinheiten lang (≈ 1,3 m), ein Glutdrache ≈ 530, ein Wyvern ≈ 515; Jungtiere 35–100 % davon. Eine Tischhöhe von 0,9 m sind ≈ 282 Welteinheiten.
  - Innenräume: **0,78** (Labor, Kontor; Tischhöhe ≈ 220 px). Bruthaus **1,5** (näher, damit Eier gut zu sehen sind), Boxansicht **1,3**, Stadt **0,42**, Übersicht **0,15**.
  - **Drachenräume** (Stall, Händlerhof; Weltbild „Drachen sind größer als Menschen“, 2026-11-08): **1,36** – hier gilt 1 E ≈ 1 cm (Funkendrache ≈ 4 m), ein Mensch (1,8 m) ist ≈ 244 px hoch (`MENSCH_IN_DRACHENRAEUMEN`), die Architektur hat Drachenmaß. Die Drachen selbst folgen ohnehin der Raumklasse (unten).
- **Belegte Bereiche** (`belegt`): gemalte Requisiten, Bäume und Gebäude des Hintergrunds, die Drachen, Personenfiguren und frei auf den Boden gestellte Bildteile (Nester, Gebäude, Anlagen) nicht unplausibel überdecken dürfen. Maßstab ist, ob es physikalisch plausibel aussieht (Auftraggeber 2026-12-11): Die Unterkante eines Bereichs ist seine Fußlinie; liegt sie mindestens 60 px hinter dem Fuß einer Figur, darf die Figur das Stück verdecken (ein Drache läuft vor den Strohballen), sonst nicht (Nest im Pult). Drachenrahmen sind aus der Gliederfigur in ihrer Pose geschätzt und eher zu groß; am Bild geprüfte Grenzfälle stehen mit Datum in `AM_BILD_GEPRUEFT`. Geprüft für alle Vorführstände, Varianten und Räume in `test/raum-belegt.test.ts`; wer einen Anker verschiebt oder ein Raumbild neu malt, pflegt die Bereiche mit.
- `tiefe` am Anker skaliert den Weltmaßstab für Drachen und Eier, die weiter hinten stehen (z. B. 0,95).

### Darstellungsmaßstab der Drachen (`drachenmassstab.ts`)

Die Drachen sind die Hauptdarsteller ([Raumansichten](../../../../design/oberflaeche/raumansichten.md#darstellung-der-drachen-im-raum)).
Menschen, Möbel und Architektur folgen dem Weltmaßstab des Hintergrunds, **Drachen in Räumen mit Raumklasse**
(`Variante.drachen`) dagegen einem eigenen, zentralen Maßstab:

**Weltbild „Drachen sind größer als Menschen“** (2026-11-08, [Raumansichten](../../../../design/oberflaeche/raumansichten.md#darstellung-der-drachen-im-raum)):
In Drachenräumen (Stall, Boxansicht, Händlerhof, Sonnenwiese) hat die Architektur Drachenmaß und Menschen sind klein
(≈ 244 px). Ein Funkendrache überragt einen Menschen knapp (Kopf ≈ 2 m, Auge ≈ 260 px über dem Boden), ein Glutdrache
deutlich (Auge ≈ 370 px). In Räumen ohne Drachen (Labor, Kontor, Stadt) bleibt der Menschenmaßstab.

| Raumklasse | Räume | erwachsener Funkendrache | Obergrenze des Referenztiers (Länge, Höhe) |
|---|---|---|---|
| `nah` | Stall, Händlerhof | 560 px | 900 px, 600 px |
| `box` | Boxansicht (Box, Nest, Sonnenwiese) | 800 px | 1300 px, 660 px |
| `brut` | Bruthaus (Schlüpflinge) | 640 px | 900 px, 600 px |
| – | Übersicht, Stadt | Weltmaßstab (klein, keine Drachen in der Stadt) | – |

`massstab = min(ziel / L_Funke · (L_ref / L_Funke)^(0,85 − 1), max / L_ref, hoehe / H_ref) · tiefe`, mit Länge `L_ref`
und Höhe `H_ref` des stehenden Referenztiers der Art (`REFERENZ_LAENGE`, `REFERENZ_HOEHE`, bei Mischlingen nach
Artanteilen gewichtet; Stand der Haltungsprofile vom 2026-11-08: Funkendrache 343 × 212 E, Wyvern 418 × 329 (aufrecht),
Lindwurm 440 × 155, Glutdrache 516 × 318, Himmelsdrache 521 × 213). Die Dämpfung ist schwach (Exponent 0,85 statt
bisher 0,6), damit der Glutdrache sichtbar größer ist als der Funkendrache; die Höhengrenze hält den aufrechten Wyvern
unter der Decke der Boxansicht. Ergebnis im Nahraum: Funkendrache 560 px, Wyvern 663, Lindwurm 692, Glutdrache 792,
Himmelsdrache 799 px lang; in der Boxansicht 800, 839, 989, 1071, 1141 px. Der Maßstab hängt nur
von der Art ab, nicht vom Individuum: Jungtiere und große bzw. kleine Einzeltiere bleiben im richtigen Verhältnis
sichtbar. Hilfe in `aufbauen`: `massstabFuer(variante, drache, anker)`. Ein Anker mit Breite `b` begrenzt den Drachen
waagrecht (`DrachenObjekt.grenzen`, Boxansicht): Er bleibt darin; ist er breiter, steht er mittig.

### Stall von vorn und Boxtür-Pose

Der Stall zeigt die Boxen von vorn (Entscheidung 2026-11-08): hohe Türöffnung, Halbtür, darüber der Sturz mit dem
Namensschild. Jeder Drache schaut mit Hals und Kopf über seine Tür (`DrachenObjekt.boxtuer`, Varianten `wach`,
`doesen`, `fressen`); den ganzen Drachen zeigt die Boxansicht.

- **Zustand** (`boxtuerZustand` in `stall.ts`, deterministisch je Drache und Woche): erschöpft bzw. schlafend → döst,
  frisst laut Posenwahl (Futter im Trog) → frisst am Trog, sonst wach mit Blick nach links oder rechts (Spiegelung;
  beim Fressen immer zum Trog rechts an der Tür). Der Hals steht leicht zur Gegenseite des Blicks.
- **Lage:** Der Anker `tuer-i` liegt auf der Oberkante der Halbtür (Türkante). Dort sitzt der Punkt `tuerkante` der
  Darstellung (Hals kreuzt die Türkante); beim Fressen steht stattdessen das Auge über dem Trog (Anker `fressen-i`).
  Die Figur ist an der Türkante schon geschnitten; unter ihr hängt höchstens der Kopf vor der Tür. Keine
  Prioritätsmasken und kein Ausschnitt der Bühne.
- **Darstellung:** `drachenbilder.ts` holt das Bild aus der Papierfigur (`figurBoxtuerSchritte(figur, { variante,
  massstab, kauStufe, tuerHoehe })` → `BoxtuerBild` mit `tuerkante`, `halsBreite` und beim Fressen `schnauze`).
- **An der Tür** (alles gemalt): Namensschild `stall/namensschild` mit Gravur (nur der Name; ohne Namen „Namen
  geben“), darunter höchstens ein **Holzschild an zwei Ketten** (`Schild` mit `art: 'haengeschild'`, Bild `stil/papier/haengeschild.webp`, Auftraggeber 2026-12-27) mit Piktogramm und Text:
  unterwegs vor geschont vor Ehrentitel, sonst keines (Auftraggeber 2026-12-26); bis zu drei Rosetten der Titel (`requisiten/rosette-<gold|silber|bronze>`, ohne Bodenschatten),
  Trog außen an der Halbtür mit dem Futter laut Plan (`stall/tuertrog-<futter>`). Eine **freie Box** ist leer –
  kein Schild, kein Trog; die Tür nennt „Freie Box“.
- **Inneres der Boxen:** dunkle Bretterwand mit Balken und Stroh, je Stallstufe eines für alle Boxen, fest im Raumbild
  (`werkzeuge/raeume/boxinneres.py`); so malt es der Raumumbau der Künstlerin mit.
- **Notunterbringung:** Strohlager und Drache im Gang, gemaltes Warnschild `stall/warnschild` an der linken Stirnwand
  (Tinte: „n Tiere ohne Box“; „Notunterbringung“ nennt der Hinweistext), die Zahl steht auch im Raumtitel.
- **Klick:** Drache oder Tür → Boxansicht; Schild → Steckbrief bzw. Namen geben; Rosette → Steckbrief; Trog →
  Futterplan; Schiefertafel → Plan der Jahreszeit; Warnschild → Ausbau. Der Raumtitel öffnet in Stall, Bruthaus, Labor und Kontor den Ausbau des Gebäudes (`RaumDef.ausbau`).

### Orte der neuen Fenster (Langzeit-Slice, ohne neue Bilder)

Bis neue Raumbilder entstehen, sitzen die neuen Fenster an vorhandenen gemalten Dingen oder erscheinen als Platzhalter:

| Fenster | Ort |
|---|---|
| Plan der Jahreszeit | Schiefertafel im Stall (Kreide: Jahreszeit, ob ein Vorhaben gewählt ist, übrige besondere Tage), Wandkalender im Kontor, Leiste (Rauten der besonderen Tage) |
| Zuwendung | Boxansicht: Drache; Bürste und Ball sind kleine Gesten ohne Wirkung |
| Ausflug, Technik üben | Plan der Jahreszeit („Ausflug …“, „Technik …“ je Drache); Boxansicht: Drache (Ausflug, über die Zuwendung), Sattel (Technik üben) |
| Anschlagbrett, Startaussicht, Ergebnisse | Anschlagbrett in der Stadt (Aushänge: nächster und übernächster Festtag) |
| Standardtafel | grüne Tafel im Kontor (Fläche `standardtafel`), Verbandshaus in der Stadt (Gespräch, siehe unten) |
| Verbandshaus | Fläche `verbandshaus` in der Stadt → Gespräch mit der Schreiberin (gemaltes Porträt `portraets/verband`): Deckkatalog, Farbschläge, Standardtafel, Register des Zuchtbuchs |
| Deckkatalog | Verbandshaus, Knopf im Paarungsbuch (Pult im Bruthaus), Menü |
| Farbschläge | Verbandshaus, Knopf an der Standardtafel, Halt „Farbschlag anmeldbar“ |
| Zuchtbuch | Buch auf dem Schreibtisch im Kontor (Anker `zuchtbuch`, gemaltes Buch `requisiten/lebensbuch`, bis ein eigenes Bild kommt), Archivregal im Labor (ersetzt das Stammbaum-Fenster), Taste Z, Schlupfbrief, Steckbrief |
| Ei-Fenster (Vergleich des Geleges) | Eier in Nest und Eierkiste; nach einer Verpaarung öffnet es sich von selbst |
| Kinderstube | Schild an der rechten Wand des Bruthauses (Anker `kinderstube`) und die Jungtiere selbst rechts zwischen Thermometer, Nestern und Pult (Anker `kinderstube-1` an der Rückwand, im Brutgewölbe `kinderstube-2` davor; mit Tiefe, Raumklasse `brut`; das Pult ist Prioritätsmaske); Klick → Entscheidung. Vorführstand mit zwei Jungtieren: `?demo=jungtiere` |
| Codex | rechtes Bücherregal im Labor (Fläche `codex`; in Stufe 1 das obere Wandbord, das untere mit den Gerätebüchern öffnet die Labortafel), Knopf an der Labortafel, Menü |
| Knochenleuchte, Musterlinse, Skelettspiegel | Labor, gezeichnete Platzhalter auf den Tischen (Anker `knochenleuchte`, `musterlinse`, `skelettspiegel`; je Stufe geprüft: frei von Anatomietafel, Fenstern und den übrigen Geräten, siehe `test/raeume.test.ts`), bis `labor/<gerät>` im Manifest liegt |
| Halt, Jahreswertung, Bindungsmoment | nur als Fenster (Leiste, Menü, Tasten A und J) |
| Handbuch (ADR 0016) | oberes Drittel der Fläche `regal` im Kontor (`regalTeilen` in `kontor.ts`; darunter Zuchtnotizbuch und Ahnengalerie), Menü, Taste B |
| Abenteuerbuch (ADR 0024) | über die Wandkarte im Kontor (gemeinsamer Zugang mit Neu-Hinweis), Menü, Taste E |
| Wandkarte groß (ADR 0024) | Fläche `wandkarte` im Kontor (früher direkt in die Stadt; die Stadt ist jetzt auf der Karte), Menü; Kartenbild `kontor/karte` gemalt ohne Schrift (die App beschriftet die Ausflugsziele, auch noch nicht besuchte) |
| Probe im Ausflug (ADR 0024) | aus der Szene des Ausflugs („Selbst spielen“ bzw. „Selbst lesen“); `?ausflug=<Drache>:<Ziel>` beginnt für Aufnahmen einen Ausflug beim Laden |
| Pinnwand, Aktenschrank, Dossier (ADR 0030) | Arbeitswand im Kontor an der Stelle des früheren Schranks (Flächen `pinnwand`, `aktenschrank`; gemalte Zettel `kontor/zettel-<form>` an den Ankern `zettel-1…7`, rote Nadel `kontor/nadel-neu`), Menü; das Dossier auch aus Rangliste, Anschlagbrett, Brief und Jahreswertung; Vorführstand `?demo=kontor` |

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

**Ebenenpaare (Objekt + Schatten):** Requisiten, Figuren und Gebäude kommen als zwei Dateien – `<name>.webp` mit **nur den Objektpixeln** (RGBA, keine Hintergrundpixel, sonst übermalt ein vorderes Gerät das dahinter) und `<name>-schatten.webp` mit dem **Abdunklungsfaktor** (weiß = unverändert, dunkler = dunkler; Graustufen oder RGBA). Am einfachsten haben beide denselben Bildausschnitt, dann steht der Schatten von selbst richtig; sonst `schattenVersatz` eintragen. Die Bühne legt die Schatten-Ebene per `mix-blend-mode: multiply` **unter das eigene Objekt und über alles dahinter**. Ohne Ebenenpaar zeichnet sie dasselbe Modell aus den Raumdaten: weichen Kontaktschatten unter der Standfläche (`schatten: { breite, hoehe, deckung, dx, dy }`) und optional den projizierten Schlagschatten der Silhouette (`schlag: { richtung, stauchung, scher, weich, deckung }`; `richtung` `vorn` zum Betrachter hin oder `hinten` ins Bild hinein, dann verdeckt das Objekt ihn teilweise) – wie im Spike, Verfahren B. Ein geliefertes Schattenbild ersetzt beide.

**Austauschbare Requisiten:** Gezeichnete Platzhalter-Requisiten werden zum Bild, sobald unter dem vereinbarten Schlüssel ein Sprite liegt (Hilfe `requisite()` in `hilfen.ts`): `requisiten/<name>`, `figuren/<personal-id>`, `portraets/<id>`, `kontor/ausblick-<jahreszeit>`, `labor/blutprobenkasten`, `labor/talentspaeher`. Das Bild bekommt die Höhe `h` des Ankers.

**Alles auf der Bühne ist gemalt.** Auch Requisiten, die Werte zeigen, sind gemalte Bilder; die App setzt nur noch Text auf gemalte Träger oder wählt gemalte Varianten (gezeichnete SVG-Requisiten bleiben bloß als Platzhalter, falls ein Bild fehlt):

| Requisite | Bilder | Dynamik (Felder von `BildObjekt`) |
|---|---|---|
| Schiefertafel im Stall (Plan der Jahreszeit) | `stall/schiefertafel` | `beschriftung` in Kreide (`schrift: 'kreide'`) auf der leeren Tafel |
| Namensschild an der Box (Stall, Boxansicht) | `stall/namensschild` | `beschriftung` in Gravur (`'gravur'`) auf der leeren Messingplatte: im Stall nur der Name, in der Box Name und Bindung |
| Warnschild der Notunterbringung | `stall/warnschild` | `beschriftung` in Tinte; nur bei Tieren ohne Box |
| Trog an der Boxtür | `stall/tuertrog-<leer\|hammel\|fisch\|kohle\|erz\|beeren>` | Variante nach dem Futter laut Plan |
| Aushänge am Anschlagbrett | `stadt/aushang-schau`, `stadt/aushang-rennen` | `beschriftung` im Holzschnitt-Druck (`'druck'`), leicht gedreht; das Brett ist im Hintergrund leer gemalt |
| Abreißkalender im Kontor | `kontor/abreisskalender` | `beschriftung` (Woche, Jahr) auf dem leeren Blatt; deckt den gemalten Monatskalender ab; Klick → Wandkalender („Weiter“, Festtage, Plan der Jahreszeit) |
| Poststapel | `kontor/post-wenig`, `-mittel`, `-viel` | Variante nach ungelesenen Briefen (1–2, 3–5, ab 6; ohne Post kein Stapel) |
| Feuer im Bruthaus | `bruthaus/flammen-<schwach\|mittel\|stark>` (+ `-2`, `-3`) | Stärke nach dem Temperaturdrittel; `flackern`: weitere Einzelbilder blenden weich darüber (bei „wenig Bewegung“ ruhig) |
| Thermometer | `bruthaus/thermometer-leer` + `-voll` (deckungsgleich) | `fuellung`: die gemalte Säule ist bis zur Temperatur sichtbar |

`Beschriftung`: Fläche in Bildanteilen (`flaeche: [u0, v0, u1, v1]`), Zeilen (`gross`, `groesse`), Schrift (`kreide`, `tinte`, `druck`, `gravur` – alle aus Fraunces) und Drehung. Die Schriftgröße folgt der Fläche und der längsten Zeile, unterschreitet aber nie die **Lesegrenze** von 12 CSS-Pixeln (`LESEGRENZE`, `setzeBeschriftung` in `geometrie.ts`): Reicht der Platz nicht, wird umbrochen, gekürzt („…“) oder die letzte Zeile entfällt, ebenso eine Zeile, von der nur ein Stummel bliebe („Wo…“); der Hinweistext nennt alles. Eine Zeile mit `kurz` zeigt dann ihre Kurzform, und ein Träger mit `waechstBis` wird vorher größer (Namensschilder, `mitLesbarenTraegern`). HTML-Schilder halten dieselbe Grenze über `--schrift-mindestens` (`spiel.css`). Ausnahme nur mit `zierschrift: true` (Aushänge der Stadt, zu klein für lesbare Schrift). Bild-Objekte mit `schattenEbene: false` zeichnen die Schatten-Ebene ihres Ebenenpaars nicht (Rosetten an der Tür).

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
  belegt: {                                        // gemalte Stücke, die keine Figur überdecken darf
    tisch: [[400, 600], [700, 600], [700, 760], [400, 760]],
  },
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

- **Ein neuer Raum:** Id in `RAUM_IDS` (`lib/fenster.ts`); dann verlangt der Compiler eine `RaumDef` in `RAEUME` (index.ts). Die Definition (`<raum>.ts`, Daten in `daten/<raum>.ts`) trägt alles, was nur diesen Raum betrifft: Varianten, `aufbauen` (samt Titel), Kurzname der Leiste, `zurueck` (ein Raum hinter einer Tür nennt den Raum davor), `leistenEintrag` und `ausbau` (das Gebäude, dessen Ausbau das Titelschild öffnet, sonst `null`). Erreichbar wird er über einen Hotspot (`zumRaum`) in einem anderen Raum; in die Schnellnavigation (`NAVIGATION`) kommt er nur, wenn er eine eigene Taste bekommt.
- **Ein neues Fenster:** Auftrag in `FensterAuftrag` (`lib/fenster.ts`); dann verlangt der Compiler den Kurztext (`KURZTEXT`, dort auch Kurzformen wie `minispiel:erster`, die der Spielstand auflöst), ob es sich wegklicken lässt (`WEGKLICKBAR`; nicht wegklickbar sind Fenster mit laufendem Minispiel mit Folgen, mit `nurEsc` schließt nur der Klick daneben nicht) und die Komponente in `FENSTER` (`fenster/fensterarten.ts`). Die Komponente steckt in `Fenster.svelte`; was beim Schließen geschieht, steht in `onschliessen` und gilt damit für Schließkreuz, Esc und Klick daneben. Eigene Knöpfe zum Weglegen rufen dieselbe Funktion.
- **Ein neues Minispiel** (neue Disziplin): Im Kern verlangen `Disziplin` und `Minispielaufgabe` ihre Zweige, darunter `uebungsziele` (Trainingsplatz). In der App: Komponente `minispiele/<Spiel>.svelte` (Eigenschaften `MinispielProps` plus eigene, Rahmen `Minispielrahmen` und `Spielbuehne`), dann verlangt der Compiler ihren Eintrag in `Spiele` und `MINISPIELE` (`minispiele/laden.ts`, nachgeladen) und den `Einsatz` (mit `onergebnis`) aus der jeweiligen Aufgabe in `einsatz` von `fenster/MinispielFenster.svelte` (Start), `fenster/UebungslaufFenster.svelte` (Übungslauf) und `seiten/Minispiele.svelte` (Entwicklerseite, dazu `SpielartZusatz`/`SPIELE`), außerdem die Namen in `lib/trainingsplatz.ts`. Eingebettet wird immer über `minispiele/Minispiel.svelte`. Braucht es ein eigenes Fenster, siehe „Ein neues Fenster“. Ein Spiel ohne Echtzeit, das auf Entscheidungen wartet (der Kampf), läuft trotzdem auf der Spielbühne: Die Spielschleife treibt die Bewegungen zwischen den Entscheidungen, ein reiner Ablauf (`minispiele/kampf/ablauf.ts`) sagt, wann was zu sehen ist, und Tasten, die das Spiel behandelt, ruft es mit `preventDefault` ab (sonst wechseln Ziffern im Übungslauf den Raum). Die Bewegungen der Figur fordert es über eine schmale eigene Schicht an (`minispiele/kampf/figur.ts`), die allein die Darstellung kennt.
- **Ein Spiel der Abenteuer** (keine Disziplin, wie „Karte lesen“): Name in `AbenteuerSpiel` (`minispiele/laden.ts`), dann verlangt der Compiler Komponente und Ladefunktion dort und den Zweig auf der Entwicklerseite; der `Minispielrahmen` bekommt `disziplin={null}` und einen eigenen `abschluss`. Gespielt wird es aus dem Probe-Fenster (`fenster/ProbeFenster.svelte`, Zweig in `einsatz` je Art der Probe aus dem Kern).
- `szeneFuer(raum, stand, parameter?, variante?)` (index.ts) → `Szene` mit `objekte` (`bild`, `drache`, `ei`, `requisit`), `flaechen`, `schilder` (HTML-Namensschilder mit Rosetten; `nurMitHotspots`: Ortsschilder der Übersicht, nur mit Taste H), `masken`, `licht`, `platzhalter`. Jeder Hotspot hat `text` (Statuszeile), `aktion` (Raum betreten oder Fenster öffnen, `lib/fenster.ts`) und `zeiger` (`benutzen`, `ansehen`, `gehen`, `sprechen`).
- Posen (`posen.ts`): erschöpft → schläft, missmutig → liegt, alt → liegt meist, Schlüpfling → schläft oft, sonst steht er; gelegentlich frisst er am Trog – deterministisch je Drache und Woche. Im Stall wird daraus die Boxtür-Variante (`boxtuerZustand`, siehe oben).
- Die Bühne (`src/buehne/`) zeichnet die Ebenen, macht den Treffertest (Alphamaske bzw. Polygon), setzt Statuszeile und Mauszeiger, legt für Tastatur und Bildschirmleser eine Liste unsichtbarer Knöpfe über die Hotspots und scrollt Panoramen (Rand, Pfeiltasten, Mausrad).
- **Einlage** (`buehne/einlagen.ts`, je Raum eingetragen, `null` = keine): eine Svelte-Komponente über Szene und Licht für das, was Hotspots nicht können – im Trophäenzimmer freie Plätze, die erst beim Zeigen erscheinen, Ziehen und Ablegen mit Zeigerereignissen (`lib/ziehen.ts`) und die Leisten von Truhe und Schubladenschrank (ADR 0026). Sie bekommt Szene, Blick, Sicht und den Hotspot unter dem Zeiger; Regeln fragt sie beim Kern, Aktionen gehen über den Store. Ein Element mit `data-kein-rand` hält den Blick an (kein Rand-Scrollen, das Mausrad rollt das Element).
- **Raum aus Abschnitten** (Trophäenzimmer, `daten/trophaeenzimmer.ts`): Abschnitte als Daten mit Breite, Bild je Stufe, Möbeln und Bedingung; `zimmerVariante` reiht sie zu Kacheln und verschiebt Anker und Flächen. Der Raumtitel einer Szene sollte sich beim Spielen nicht ändern: Ein neuer Titel gilt der Bühne als Raumwechsel und stellt den Blick zurück.

## Was der Asset-Agent liefern soll (Platzhalter)

Stand 2026-11-07. Format jeweils wie oben; Anker nach der Platzhalter-Skizze bzw. den heutigen Werten in `daten/`, danach im Editor nachziehen.

| Bild (Schlüssel) | Größe, Weltmaßstab | Anker und Flächen, die passen müssen |
|---|---|---|
| `stall/stall-1…3` Holz-, Fachwerk-, Steinstall (3, 5, 8 Boxen) **von vorn** | 1598, 2498, 3802 × 900; Drachenmaß 1,36 (Drachen `nah`), Menschen 244 px | je Box `tuer-i` (Türkante, `b` = Türbreite), `fressen-i`, `trog-i` (an der Tür rechts), `schild-i` (am Sturz), `rosette-i` (Tür links); `not-1…3`, `tafel`, `warnschild`, `person-1…2`; Flächen `tuer-i`, `ausgang`; keine Masken – geliefert (2026-11-08) |
| `haendlerhof/haendlerhof` Gehege der Drachenhändlerin in Drachenmaß | Panorama 2607 × 900, 1,36 (Drachen `nah`), Rieke 244 px | `platz-1…4` (1, 3 vorn; 2, 4 hinten mit Tiefe 0,9), `haendlerin`; Flächen `scheune`, `ausgang` – geliefert (2026-11-08). Tiere seltener Arten (Lindwurm) kommen auf `platz-1`; mehr Angebote als Plätze warten in der Scheune (`imGehege`) |
| `bruthaus/bruthaus-1…3` Brutschuppen, Bruthaus, Brutgewölbe | 1600 × 900, 1,5 | `nest-1…2/4/6`, `lager-1…4` (Eierkiste), `feuer`, `thermometer`, `schierlampe` (Wandbord); Flächen `paarungsbuch`, `eierkiste`, `feuerbecken`, `ausgang` |
| `kontor/kontor-1…3` Stube, Arbeitszimmer, Bibliothek | Panorama 2500 × 900 (seit 2026-11-15; Bild 2844 breit mit 344 px Seitenreserve nur links), 0,78 | `post`, `kalender`, `ausblick` (Fenster), `zettel-1…7` (Zettel an der gemalten Pinnwand über dem Aktenschrank, ADR 0030; `werkzeuge/raeume/umbau.py`), `bautisch` (Zeichentisch im Bauwinkel rechts, x ≈ 1600–2090); Flächen `schreibtisch`, `kalender`, `pinnwand`, `aktenschrank`, `truhe`, `regal`, `wandkarte`, `ausgang`; Anfangsausschnitt auf dem alten Raum (`blickStart`) |
| `kontor/ausblick-fruehling/sommer/herbst/winter` | Ausschnitt ≈ 236 × 306 | Fensterausblick je Jahreszeit (oder als Jahreszeit-Varianten des Kontors) |
| `stadt/stadt` Markt | Panorama 2607 × 900, 0,33 | `haendler`, `schaufenster-1…4`, `bewerber-1…5`, `plakat-1…4` (gemalte Aushänge auf dem leeren Brett, einer je Disziplin), `kraemer`; Flächen `drachenhaendler`, `gehege` (→ Händlerhof), `feinmechaniker`, `gesindeboerse`, `anschlagbrett`, `verbandshaus`, `kraemer`, `weg` |
| `box/box-stall`, `box/box-nest`, `box/box-wiese` Boxansicht (Box, Nest, Sonnenwiese) | 1600 × 900, 1,3 | `drache`, `schild`, `trog` (Stall), `nest` (Nest), `portraet`, `pergament`, `lebensbuch`, `buerste`, `ball`, `sattel`; Fläche `ausgang`. Heute vergrößerte Ausschnitte; ein geliefertes Bild wird automatisch verwendet |
| `labor/labor-3` Turmlabor | 1600 × 900, 0,78 | wie `labor-2`: `tafel`, `messstand`, `pigmentprisma`, `blutprobenkasten`, `erbfolgeAbakus`, `tieraerztin`, `talentspaeher`; Flächen `regal`, `codex`, `geraete`, `ausgang`; wird automatisch verwendet, Anker im Editor prüfen |
| `hof/hof-fruehling` Übersicht in Blüte | 1600 × 900, 0,15 | deckungsgleich mit `hof-sommer`; wird automatisch verwendet |
| `hof/labor-3`, `hof/bruthaus-2`, `hof/bruthaus-3`, `hof/kontor-2`, `hof/kontor-3` (+ `-winter`) | Sprites wie Stufe 1 | Anker `<gebaeude>-<stufe>` in `daten/hof.ts` (Breite je Stufe) |
| `labor/blutprobenkasten` | Sprite, Höhe ≈ 120 px | Anker `blutprobenkasten` (Tisch) |
| `labor/talentspaeher` | Figur, Höhe ≈ 495 px | Anker `talentspaeher` (geliefert; `labor/farbkundler` im alten Stil bleibt nur als Rückfall) |
| `figuren/stallbursche`, `figuren/flugjockey-wendel`, `figuren/flugjockey-ilka`, `figuren/handlerin-ammerland`, `figuren/haendlerin`, `figuren/kraemer`, Bewerber `figuren/<kandidat-id>` | Figuren mit Alpha | Stall `person-1…2`, Stadt `haendler`, `bewerber-1…5`, `kraemer`; `figuren/richter`, `figuren/richterin` (ohne Schatten-Ebene) zeichnet die Ringvorführung hinter dem Richterpult |
| `portraets/<personal-id>`, `portraets/haendlerin`, `portraets/vermittlerin`, `portraets/feinmechaniker`, `portraets/verband` (Schreiberin), `portraets/kraemer`, `portraets/zuechter-<rivale>` | Kopf und Schultern, ≈ 5 : 6 | Dialogfenster (links), Dossier des Rivalen |
| `requisiten/nest-hinten`, `requisiten/nest-vorn` | Nest in zwei Ebenen (Ei liegt dazwischen) | Anker `nest-i` |
| `strohlager`, `buerste`, `ball`, `sattel`, `pergament`, `lebensbuch`, `bilderrahmen` | Sprites | jeweilige Anker (Stall `not-i`, Boxansicht) |
| Bautisch (zwei Zustände: mit und ohne aufgerollten Plan), Plakette mit Anzahl (Stapel im Trophäenzimmer) | in situ gezeichnet: `kontor/bautisch`, `kontor/bautisch-plan`; die Plakette ist ein Einzelbild (`trophaeenzimmer/plakette`, `schaustuecke.py`); die kleinen Trophäen `kontor/trophaee-*` sind mit ADR 0030 entfallen (die Trophäen stehen nur im Trophäenzimmer); die SVG-Requisiten in `Requisite.svelte` bleiben nur als Rückfall | Kontor `bautisch`. Bauplätze auf der Übersicht entfallen; die alten Sprites `requisiten/bauschild`, `hof/bauplatz` und `requisiten/pokal-gold` sind entfernt (`113cea6`) |
| Trainingsplatz (ADR 0022): Panorama, je Anlage zwei Stufen als Bildteile, Platz auf der Übersicht | Maße und Lage: [Räume und Bilder](../../../../design/beobachtungen/raeume-und-bilder.md#platzhalter-und-fehlende-bilder) | `daten/trainingsplatz.ts` (`stellplatz-1…4`, `coach-i-1…2`), Übersicht `trainingsplatz` |
| Feuer im Bruthaus | Flammen je Stärke + Einzelbilder (`bruthaus/flammen-<stärke>[-2,-3]`) | Anker `feuer` (Fuß der Flammen in der gemalten Feuerstelle) – geliefert |
| Labor als Panorama (ADR 0025): Werkecke je Stufe rechts vom gemalten Raum, Werkbank mit Esse und Schornstein als ein Bildteil | Maße und Lage: [Räume und Bilder](../../../../design/beobachtungen/raeume-und-bilder.md#platzhalter-und-fehlende-bilder) | `daten/labor.ts` (`LABOR_BREITE`, Anker `werkbank`, Fläche `werkbank`); Bilder und Anker aus `werkzeuge/raeume/werkecke.py`; `labor/werkbank` ist das Bild im Bauplanfenster |

Alle Requisiten und Figuren bitte als **Ebenenpaar** (Objekt + `-schatten`, siehe oben).

**Nachbesserung nach dem Feedback (2026-11-07):** Ställe 1–3 neu als Panoramen mit Boxen für den größten Drachen
(Holzstall 2933 px, Fachwerkstall 4516 px, Steinstall 6888 px aus zweimal derselben Hälfte mit vier offenen Bögen),
Händlerhof (`haendlerhof/haendlerhof`, 2483 px) als Nahraum der Drachenhändlerin – auf der Stadt bleibt das Gehege leer,
Gehege, Scheune und Händlerin führen dorthin; Stadt mit leer geflicktem Anschlagbrett; gemalte Wert-Requisiten (Tabelle
oben); die gezeichnete Labortafel im Raum ist entfernt (Belegung und Geräteübersicht im Fenster über die Fläche `geraete`: unteres Wandbord bzw.
Anatomietafel).

**Geliefert (2026-11-07, Pipeline [`werkzeuge/raeume/`](../../../../werkzeuge/raeume/README.md), `app_liefern.py`):**
Übersicht im Frühling; Gebäude Stall, Labor, Bruthaus, Kontor je Stufe 1–3 mit Winter (Bruthaus 1 ist jetzt der kleine
Brutschuppen, der Kuppelbau Stufe 2); Fachwerkstall (5 Boxen) und Steinstall (8 Boxen) als Panoramen in 0,78; Bruthaus 1–3
nach den Platzhalter-Skizzen; Kontor 1–3 mit Fensterausblick je Jahreszeit (Sprossen und Vorhänge als Masken); Stadt als
Panorama (2607 px, 0,33); Boxansicht im Stall; Turmlabor; Blutprobenkasten, Talentspäher; Figuren und Porträts aller
Kandidaten, Stallbursche, Händlerin Rieke, Vermittlerin, Feinmechaniker; Requisiten Nest hinten/vorn, Bauschild, Strohlager,
Bürste, Ball, Sattel, Pergament, Lebensbuch, Bilderrahmen, Pokal (Gold), Rosetten (Silber, Bronze). Alle Sprites als
Ebenenpaar; im Labor zusätzlich in situ gemalte Geräte (`labor/insitu/<variante>-<gerät>`, Anker `<gerät>-insitu`,
Rückfall auf das Sprite, wo der Ausschnitt nicht sauber war; seit `113cea6` entfernt, die Geräte sind im Papierstil selbst in situ gezeichnet). Offen: `box/box-nest`, `box/box-wiese`, Feuer als
Sprite-Blatt, Bewerberinnen-Porträt `portraets/vermittlerin` ohne Figur.

**Stall von vorn und Drachenmaß (2026-11-08, Pipeline `werkzeuge/raeume/`):** Ställe 1–3 neu als Boxfronten mit
Halbtür aus Blockout-Skizzen (`skizze-stall-front-<stufe>`, Stil der bisherigen Stufen; die breiten Seiten-Ställe vom
2026-11-07 samt doppelter Steinstall-Hälfte sind abgelöst), gemaltes Namensschild, Warnschild, Trog an der Tür in sechs
Futtervarianten, Rosette Gold; Händlerhof in Drachenmaß (Drachenscheune mit hohem Tor). Die Boxansichten behalten ihre
Bilder (die Drachen sind dort größer, die Gegenstände geben den Maßstab).

Gemalt vorhanden (aus dem Spike): Übersicht Sommer/Herbst/Winter, Gebäude Stall 1–3, Labor 1–2, Bruthaus 1, Kontor 1 (jeweils mit Winter), Bauplatz; Stall 1–3 (innen), Tröge mit fünf Futtersorten; Labor 1–2, Messstand, Pigmentprisma, Erbfolge-Abakus, Schierlampe, Tierärztin, Farbkundler (Sprites nach Verfahren B, ohne Hintergrundpixel; Schatten gezeichnet); Rahmen-Texturen (Holz, Pergament, Ecke). Die Laborgeräte werden gerade neu erzeugt (Perspektive, Schatten) – die Ebenenpaare einfach unter denselben Schlüsseln ablegen (`labor/messstand.webp` + `labor/messstand-schatten.webp`) und das Manifest neu schreiben.

**Papiertheater (ADR 0015, Stand 2026-11-14):** Alle Bilder des Manifests sind im neuen Stil umgezeichnet oder neu
aufgebaut (Herkunft je Bild in `<schlüssel>.herkunft.json`, Stil `papier-federaquarell`), bis auf den Rückfall
`labor/farbkundler` und die Texturen `ui/holz`,
`ui/pergament`, `ui/ecke` (setzt `main.ts` noch als CSS-Variablen, keine Regel nutzt sie).

## Prüfen

- `npx vitest run` – u. a. `test/raeume.test.ts` (Bilder vorhanden, Anker auf der Bühne, Boxen und Nester je Stufe, Szenen aus dem Spielstand), `test/buehne.test.ts` (Treffertest, Skalierung, Panorama, Posen, Schatten-Ebenen, Standlinien, Überlappungen)
- `packages/app/werkzeuge/aufnehmen.sh [--fenster] [--demo] [--nur <teil,…>] [--liste]` – Abschlussfotos: alle Räume in allen Ausbaustufen und Jahreszeiten nach `packages/app/screenshots/raeume/` (Stall mit fressenden und dösenden Drachen aller Arten, Box, Nest, Wiese, Bruthaus mit Kinderstube und Ei, Händlerhof mit allen Arten), mit `--fenster` alle Fenster normal und groß samt Prüfung nach `screenshots/fenster/` (Oberflächenprüfung, `pruefung/oberflaeche.pw.ts`), mit `--demo` die Demo der Darstellung nach `screenshots/demo/`; danach `fotos_ablegen.py` (WebP, Übersicht `screenshots/index.html`). Die Fotos liegen nur lokal und werden nicht versioniert. Arbeitskopie aus `git archive HEAD`, Aufnahme in Echtzeit mit der Grafikkarte über CDP, Spielstände zur Laufzeit aus `werkzeuge/staende.mts`; Einzelheiten im Kopf des Skripts
- `npx playwright test durchspiel` (im Paket `packages/app`) – Durchspieltest im Browser (`pruefung/durchspiel.pw.ts`): ein ganzes erstes Spieljahr über die Oberfläche (Plan der Jahreszeit, „Weiter“ über alle Halte, Festtage mit selbst geführtem und vom Personal geführtem Start, besondere Tage, Namensgebung, Tastatur), daneben als eigene Tests der Einstieg mit Info-Zeichen, die Zucht (Deckrüde, Eier vergleichen und entscheiden, Nachwuchs-Vorschau, Schlupfbrief ins Zuchtbuch), die Kinderstube, ein vorbereiteter Spielstand und das Zielschießen; mit `AUFNAHMEN=1` Aufnahmen nach `screenshots/durchspiel/` (`30-…`, `70-…`)
