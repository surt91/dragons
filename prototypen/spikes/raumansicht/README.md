# Spike: Raumansichten im Stil der 90er

**Frage:** Trägt unsere Bild-Pipeline (Qwen-Image 2.1 lokal über ComfyUI, Drachen aus dem WebGL-Renderer) ein Präsentationskonzept wie in Management- und Adventure-Spielen der 90er: In jeder Ansicht ein gemaltes Bild des Raums, das sich **dynamisch** an den Spielzustand anpasst – in einheitlichem Look?

**Kurzantwort:** Ja, mit Einschränkungen. Gestütsübersicht, Labor und Stall lassen sich aus Hintergrund + Sprites + Drachen überzeugend zusammensetzen, und das Bild folgt dem Zustand sofort (Geräte, Wissenschaftler, Ausbaustufen, Drachen, Futter, Jahreszeit). Tragend sind die Perspektiv-Bausteine im Prompt, das echte Alpha von Qwen und die **Bearbeitung mit Referenzbild** für Jahreszeiten und Ausbaustufen. Riskant sind die Handarbeit je Raum (Ankerpunkte, Masken, Maßstab), die schwankende Trefferquote der Bearbeitung und dass sich Proportionen (etwa breite, niedrige Boxen für lange Drachen) kaum per Prompt steuern lassen.

| Übersicht, Anfang | Übersicht, ausgebaut (Hover auf dem Stall) |
|---|---|
| ![](bilder/hof-anfang.jpg) | ![](bilder/hof-ausgebaut.jpg) |
| **Labor leer** (nur Messstand gekauft, Hover auf freiem Platz) | **Labor voll** (Stufe 2, alle Geräte, beide Wissenschaftler) |
| ![](bilder/labor-anfang.jpg) | ![](bilder/labor-voll.jpg) |
| **Stall Stufe 1** (zwei Drachen, Hover auf Aschherz) | **Stall Stufe 3** (Panorama, scrollt; fünf Boxen) |
| ![](bilder/stall-stufe1.jpg) | ![](bilder/stall-stufe3-links.jpg) |

Weitere Aufnahmen in [`bilder/`](bilder/): `hof-herbst`, `hof-winter`, `labor-leer` (ganz ohne Geräte), `labor-voll-stufe1`, `labor-dialog` (Holz-/Pergamentfenster), `stall-stufe2`, `stall-stufe3-rechts`, `stall-masken` (Prioritätsmasken violett, Hotspots gestrichelt), `stall-ohne-angleichung` (ohne Licht, Schatten, Farbangleichung), `debug-panel`. Rohbilder: [`kontaktbogen.jpg`](bilder/kontaktbogen.jpg) (Auswahl) und [`kontaktbogen-alle.jpg`](bilder/kontaktbogen-alle.jpg) (alle 123 Generierungen, verworfene rot markiert).

## Ausprobieren

ES-Module und der Alpha-Treffertest brauchen HTTP (unter `file://` lädt Chrome keine Module):

```bash
cd prototypen/spikes/raumansicht && python3 -m http.server 8000   # dann http://127.0.0.1:8000/
```

- Hotspots leuchten beim Überfahren auf (Umriss entlang des Alphakanals bzw. „Ameisenstraße“ bei Flächen); die Statuszeile unten sagt, was ein Klick tut („Labor betreten“). Klick auf ein Gebäude betritt es, „Zum Hof“ oder der untere Bildrand führt zurück.
- Im Labor öffnet ein Gerät oder ein freier Stellplatz das Fenster mit Kauf/Verkauf, das Regal den Stellenaushang. Im Stall: Drache, Trog (Futterwahl) oder freie Box (Drachen einstallen). Das Bild passt sich sofort an.
- **Taste D** bzw. „Zustand“: Debug-Panel (Raum, Jahreszeit, Vorgaben, Ausbaustufen, Geräte, Wissenschaftler, Drachen und Futter je Box, Gold; dazu Schalter für Hotspots, Prioritätsmasken, Kontaktschatten, Licht, Farbangleichung). **H** zeigt alle Hotspots, **Esc** schließt ein Fenster bzw. geht zum Hof.
- Stall Stufe 3 ist breiter als die Bühne: Maus an den linken oder rechten Rand scrollt.
- URL-Parameter für Aufnahmen: `raum`, `vorgabe=anfang|ausgebaut`, `jahreszeit`, `stall`, `labor`, `bruthaus`, `geraete=alle|keine`, `debug=1`, `dialog=geraet:messstand`, `hover=<objekt-id>`, `blick=0..1`, `ohne=licht,schatten,angleichen`, `masken=1`, `hotspots=1`, `selbsttest=1`.

## Aufbau der Seite

- **Gehäuse** = ornamentaler Rahmen + **Bühne** (logisch 1600 × 900) + Leiste unten (Gold, Woche/Jahreszeit/Jahr, Statuszeile, Knöpfe); das Ganze wird ins Fenster skaliert. Eigener Mauszeiger (SVG, goldener Pfeil, über Hotspots mit Glanz). Fenster im Stil Holz/Pergament.
- **Ebenen** in der Bühne: Hintergrund → Requisiten und Drachen (nach Fußpunkt-y gestaffelt, jeweils mit weichem Kontaktschatten als `radial-gradient`) → **Prioritätsmasken** → Flächen-Hotspots (SVG) → Namensschilder (HTML) → Licht/Vignette → Raumtitel, Scrollpfeile, Fenster.
- **Datenbeschreibung je Raum** in [`raeume.js`](raeume.js): `aufbauen(zustand)` liefert Hintergrund, Objekte an Ankerplätzen, Flächen und Schilder. Ein Objekt steht mit seinem **Fußpunkt** (unterster Punkt der Silhouette, automatisch aus dem Alphakanal, siehe `assets/sprites.js`) auf dem Anker; angegeben wird nur Breite oder Höhe. Die Engine in [`spiel.js`](spiel.js) baut bei jeder Zustandsänderung neu auf.
- **Treffertest** über den Alphakanal der Sprites (halbe Auflösung aus einem Canvas), damit transparente Ränder nicht klicken; Flächen per Punkt-in-Polygon.
- **Prioritätsmasken** (Technik der Sierra-Adventures): Polygone, in denen der Hintergrund noch einmal *über* die Figuren gelegt wird (`clip-path`). So verschwindet der Schwanz eines Drachen korrekt hinter dem Boxenpfosten, obwohl der Hintergrund ein einziges flaches Bild ist.
- **Farbangleichung**: Sprites bekommen einen leichten CSS-Filter (etwas Sepia, weniger Sättigung), darüber liegt ein gemeinsames Licht von oben links und eine Vignette. Vergleich: [`stall-stufe2`](bilder/stall-stufe2.jpg) und [`stall-ohne-angleichung`](bilder/stall-ohne-angleichung.jpg) – ohne Schatten und Angleichung wirken die Drachen ausgeschnitten, mit ihnen stehen sie im Stroh.
- **Selbsttest** ([`selbsttest.js`](selbsttest.js), `./aufnehmen.sh --selbsttest`): echte Pointer-Events prüfen Hover über dem Alphakanal, Raumwechsel, Kauf eines Geräts (es erscheint auf dem Tisch), Futterwechsel (Trog zeigt Fisch) und Rand-Scrollen. Läuft grün.

## Vorgehen und Werkzeuge

| Datei | Zweck |
|---|---|
| [`bilder_generieren.py`](bilder_generieren.py) | alle Prompts als Daten (`BILDER`), je Seed `roh/<name>-s<seed>.png` + JSON (Prompt, Seed, Größe, Referenzen); Einträge mit `referenzen` sind Bearbeitungen |
| [`bilder_aufbereiten.py`](bilder_aufbereiten.py) | Auswahl als Daten (`AUSWAHL`): Hintergründe auf 1600 × 900 (Panorama: Höhe 900), Sprites auf den Umriss zuschneiden, Fußpunkt/Standfläche/Schwerpunkt bestimmen → `assets/` + `assets/sprites.js`; `--aufraeumen` behält die Auswahl als WebP in `roh/` und verschiebt den Rest nach `roh/verworfen/` (nicht versioniert) |
| [`drachen_exportieren.py`](drachen_exportieren.py) + [`drachen/`](drachen/) | Vite-Seite mit dem echten Renderer aus `packages/darstellung`: fünf Referenzarten und sieben gezüchtete Individuen (Gründer aus den Allelfrequenzen via `erzeugeGruender`/`berechneAussehen`, zwei Mischlinge als echte Nachkommen via `erzeugeNachkomme`), gemeinsamer Maßstab, ohne Bodenschatten, transparenter Hintergrund; ausgelesen per `chromium --dump-dom` |
| [`uebersicht.py`](uebersicht.py) | Kontaktbogen (`--verworfen`, `--nur=…`, `--zelle=…`) |
| [`aufnehmen.sh`](aufnehmen.sh) | lokaler HTTP-Server + headless Chromium: alle Aufnahmen nach `bilder/`, `--selbsttest` |

Reihenfolge: `bilder_generieren.py` → Kontaktbogen sichten → `AUSWAHL` pflegen → `bilder_aufbereiten.py` → Anker in `raeume.js` (für den Hof per Farbsegmentierung der Bauplätze, für Innenräume per Rasterbild abgelesen) → `aufnehmen.sh`.

Aufwand: 123 Generierungen in rund 14 Minuten GPU-Zeit (Turbo, 8 Schritte): 4 s für ein 1024²-Sprite, 6 s für 1664 × 928, 8–15 s für eine Bearbeitung (inklusive Hochladen der Referenz), 8–11 s für das Panorama 2688 × 928. Die eigentliche Zeit kostet das Sichten, das Ablesen der Anker und das Abstimmen der Maßstäbe.

### Prompts

Gemeinsamer Stil-Satz (vor jedem Neu-Prompt, nicht vor Bearbeitungen und Texturen):

> Hand-painted 2D game art in a warm storybook illustration style with soft painterly shading and crisp detail, lit from the top-left by warm afternoon sunlight, rich but gentle colours, like a painted scene from a 1990s fantasy management game.

Perspektiv-Bausteine (vollständig in `bilder_generieren.py`):

- **Hof:** „Seen from an elevated three-quarter bird's-eye view, about 45 degrees from above, looking straight ahead across the land, like the painted overview map of a 1990s building strategy game.“ + „… six empty building plots: flat, cleared patches of bare light-brown earth, each bordered by a few stones … No buildings at all …“
- **Gebäude:** derselbe Blick + „front facade facing the viewer … Only this single building with its base, isolated …“, Ausgabe mit der RGBA-Hülle `qwen.transparent()`.
- **Innenraum:** „Frontal view like a theatre stage: the back wall runs parallel to the image plane, the floor is visible in the lower third, the camera is slightly elevated …“ + „two long sturdy wooden workbenches whose tabletops are completely empty and clear“ bzw. „open-fronted stalls … completely empty: no animals, no troughs“.
- **Objekt/Figur:** „Seen from the front and slightly from above (camera about 20 degrees above the object), matching a frontal stage-like interior view. Only this single object, isolated …“
- **Bearbeitungen** (ohne Stil-Satz, Referenzbild auf Hellgrau geflacht, weil `LoadImage` den Alphakanal verwirft): „Upgrade this building to the next level: the same dragon stable from the same viewpoint, with the same lighting and painting style, but larger and better built: …“, „Turn this scene into deep winter: the same landscape with exactly the same composition, viewpoint, paths and empty building plots, but everything covered in snow …“, „Winter version of this building: a thick white layer of snow covers the roof … Keep the building, viewpoint and painting style exactly the same.“, „Replace the contents: the same wooden trough from the same viewpoint, now filled with fresh silvery fish instead of meat.“

## Befunde

### Was gut funktioniert

1. **Perspektive Hof ↔ Gebäude.** Mit demselben Blick-Baustein malt Qwen die Bauplätze als Rauten und die Gebäude mit rautenförmiger Grundfläche; beides passt ohne Entzerrung aufeinander (Probekomposit nach den ersten fünf Bildern). Die Bauplätze ließen sich per Farbsegmentierung (Erde gegen Gras) automatisch finden, inklusive Mittelpunkt und vorderster Ecke – daraus kommen die Anker.
2. **Echtes Alpha.** Alle Sprites kamen mit sauberem Alphakanal; Freistellen entfällt. Unter transparenten Pixeln steht purpurner Farbmüll, den die Aufbereitung auf null setzt.
3. **Jahreszeiten per Bearbeitung.** Herbst und Winter des Hofs sind **deckungsgleich** mit dem Sommerbild (eine Kantenüberlagerung zeigt bei Bauplätzen, Weg und Brücke keine Doppelkonturen, Abweichung höchstens wenige Pixel); dieselben Anker gelten für alle Jahreszeiten. Herbst ist sehr schön, Winter etwas überbelichtet und kalt, aber stimmig.
4. **Ausbaustufen per Bearbeitung.** Die Bearbeitung erhält die Identität des Gebäudes: Das Labor-Häuschen bekommt in Stufe 2 einen Turm mit Sternwarten-Kuppel, der Stall wird von Stufe 1 über 2 (Fachwerk, Schindeln, Wetterfahne) zu 3 (Stein, Türmchen, Banner) **gestuft** weiterentwickelt. Freie Neuerzeugung liefert prächtigere, aber fremde Gebäude und driftet in der Perspektive (frontaler, breiter). Ebenso die Innenräume: Labor Stufe 2 (Bücherwände, Kronleuchter, Skelett-Tafel, Teppich) und Stall Stufe 2 (Messingpfosten, Laternen, Steinboden) behalten die Raumaufteilung.
5. **Gleicher Seed = ähnliche Form.** Bei Prompt-Varianten mit demselben Seed entstand fast derselbe Trog – eine Alternative zur Bearbeitung, wenn es nur um den Inhalt geht. Verwendet wurde trotzdem die Bearbeitungsreihe, weil sie die Form exakt hält.
6. **Leere Stellflächen.** „Tabletops completely empty“ und „stalls completely empty“ wurden zuverlässig befolgt. Die Geräte und Figuren passen in Licht (oben links, warm) und Blickwinkel auf Anhieb zu den Innenräumen.
7. **Drachen im Raum.** Die Drachen aus dem Renderer (gemeinsamer Maßstab, also richtige Größenverhältnisse zwischen den Arten) fügen sich mit Kontaktschatten und leichter Farbangleichung gut ein. Der Renderer ist deterministisch; jeder gezüchtete Drache bekommt sein eigenes Bild.
8. **Prioritätsmasken** lösen Verdeckungen mit ein paar Polygonen je Raum – billig und sehr wirksam für die Tiefenwirkung.
9. **Rahmen und UI aus derselben Quelle:** Eckornament, Holz- und Pergamenttextur kamen ebenfalls aus Qwen und tragen den Look.

### Was nicht oder nur halb funktioniert

1. **Trefferquote der Bearbeitung etwa 50–70 %.** Ein Teil der Ergebnisse ist fast das Original (Trog unverändert, Schnee nur angedeutet, Dach plötzlich blau). Welcher Seed versagt, hängt vom Prompt ab („Upgrade …“: meist Seed 2, „Winter version …“: meist Seed 1, beim Stall Stufe 3 umgekehrt) – also nicht planbar. Abhilfe: 2–3 Seeds je Bearbeitung. Die mittlere Pixeldifferenz zur Referenz taugt als **Vorfilter** gegen Nieten, aber nicht zur Auswahl:

   | Bearbeitung | Seed | Differenz | Ergebnis |
   |---|---|---|---|
   | Kontor, Winter v2 | 1 / 3 | 14,9 / 26,0 | kaum Schnee / verschneit |
   | Labor 1, Winter v2 | 1 / 3 | 12,3 / 21,9 | kaum Schnee / verschneit |
   | Stall 1 → 2 | 1 / 2 | 18,8 / 2,3 | ausgebaut / unverändert |
   | Trog Hammel → Beeren | 1 / 2 | 8,2 / 1,7 | Beeren / unverändert |
   | Labor 1 → 2 | 1 / 2 | 10,0 / 29,8 | gleiches Haus mit Turm (gewählt) / neues Gebäude |

2. **Geometrie verschiebt sich bei Innenraum-Bearbeitungen.** Im Labor Stufe 2 sitzen die Tische rund 20 px tiefer und sind schmaler; beim Stall Stufe 2 sind es nur etwa 10 px. Anker müssen deshalb **je Hintergrundvariante** gepflegt werden (`LABOR_PLAETZE`, `STALL`). Beim Hof (Jahreszeiten) gab es dagegen keine sichtbare Verschiebung.
3. **Proportionen lassen sich kaum vorgeben.** „Each stall about twice as wide as it is high“ wurde ignoriert; die Boxen werden immer pferdeboxartig hoch und schmal. Lange Drachen in strenger Seitenansicht passen kaum hinein: In Stufe 1/2 nehmen sie nur etwa 40 % der Boxhöhe ein, im Panorama der Stufe 3 sind die Boxen so schmal, dass der Drachen-Maßstab von 0,78 auf 0,56 sinken musste – **im Prachtstall wirken die Drachen kleiner**, das ist inkonsistent. Das Panorama (2688 × 928, scrollt) war die Notlösung für fünf Boxen.
4. **Maßstab ist Handarbeit.** Das Modell kennt keinen Maßstab zwischen Sprite und Raum; Figuren und Messstand waren im ersten Wurf viel zu groß. Größen stehen jetzt als Höhen in Pixeln in den Raumdaten (Tischhöhe ≈ 220 px ≈ 0,9 m als Bezug).
5. **Stil nicht ganz aus einem Guss.** Die Hintergründe sind eher realistische Malerei, die Gebäude-Sprites eher „Spiel-Asset“ mit Bodenplatte, die Drachen aus dem Renderer etwas glatter. Zusammen wirkt es stimmig, aber ein strenger gemeinsamer Pinselduktus fehlt. Farbangleichung und Licht-Overlay helfen spürbar, ersetzen das aber nicht.
6. **Winter für Sprites vervielfacht den Bedarf.** Jede Gebäudestufe braucht eine eigene Winterfassung (mit derselben Trefferquote wie oben). Der CSS-Filter als Ersatz sieht nicht nach Schnee aus. Das Bauplatz-Schild hat einen Grasfleck und wirkt im Winter falsch.
7. **„No ground“ wird teils ignoriert.** Manche Gebäude kamen mit Gras- oder Erdplatte, andere ohne – uneinheitlich. Auf den erdigen Bauplätzen fällt es kaum auf, auf Schnee schon.
8. **Prompt-Wörter ziehen Inhalte.** „Building sprite“ im Bauplatz-Prompt ergab ein Haus; der Stil-Satz („painted scene …“) machte aus der Pergamenttextur eine Landkarte mit Figuren. Texturen deshalb ohne Stil-Satz erzeugen, Objekt-Prompts ohne das Wort „building“.
9. **Lizenz:** Qwen-Image 2.1 ist nicht-kommerziell (`qwen-research`), siehe ADR 0005.

## Abschätzung des Asset-Bedarfs fürs ganze Spiel

| Bereich | Annahme | ausgewählte Bilder |
|---|---|---|
| Hof-Hintergrund | 1 Karte × 3 Fassungen (Frühling/Sommer, Herbst, Winter); evtl. größere Karte für mehr Bauplätze | 3–6 |
| Gebäude im Hof | ~15 Typen (Stall, Labor, Bruthaus/Brutkammer, Kontor, Personalhaus, 5 Trainingsanlagen, 7 Habitate, 4 Futterbetriebe) × Ø 2,5 Stufen × 2 Fassungen (ohne/mit Schnee) | 70–80 |
| Innenräume | Stall 3, Labor 2–3, Bruthaus 2, Kontor 1–2, 5 Trainingsanlagen × 2, 7 Habitate, Markt/Auktion 2, Verbandshaus/Wettbewerbsarena 2–3 | 30–35 |
| Requisiten | 14 Geräte, 8 Wissenschaftler (evtl. Anfänger/Experte), Pfleger und 5 Coaches, Tröge 6, Brutkammer (Nester, Eier, Thermometer) ~8, Trainingsgeräte ~15, Deko je Ausbaustufe ~15 | 80–100 |
| Rahmen/UI | Rahmen, Texturen, Symbole, Mauszeiger | 20–30 |
| **Summe** | | **≈ 200–250** |

Bei 2–3 Varianten je Bild sind das 500–750 Generierungen, also nur 1–2 Stunden GPU-Zeit. Der Engpass ist die Handarbeit: Sichten, Anker, Masken und Maßstab je Raum und Ausbaustufe. Hier lag das bei 20–40 Minuten je Raumvariante, für ~35 Innenräume plus Hof also grob 15–25 Stunden. Drachen kosten keine zusätzlichen Bilder (Renderer).

## Empfehlungen für die Pipeline

1. **Prompts als Daten beibehalten** (wie hier und in `werkzeuge/teile/`): Stil-Satz und je Ansichtstyp ein fester Kamera-Baustein (Hof-Iso, Innen-Bühne, Objekt, Figur, Textur ohne Stil). Modellversion und Seeds im JSON neben jedem Bild.
2. **Varianten immer per Bearbeitung der Basis**, gestuft (1 → 2 → 3, Sommer → Winter), mit 2–3 Seeds; Nieten automatisch über die Differenz zur Referenz aussortieren, den Rest im Kontaktbogen auswählen.
3. **Proportionen über ein Referenzbild erzwingen** statt über Worte: grobe Blockout-Skizze (z. B. breite Boxen als Rechtecke) als Referenz bearbeiten lassen. Nicht getestet, aber der naheliegende nächste Versuch; sonst Räume für lange Drachen als Panorama planen oder nur zwei Boxen je Bildschirm.
4. **Anker halbautomatisch:** Was beim Hof per Segmentierung ging (Bauplätze), lohnt sich auch für Tischflächen und Boxenböden. Dazu ein kleiner Editor-Modus (Anker per Klick, Masken als Polygone zeichnen); das Debug-Overlay für Hotspots und Masken gibt es schon.
5. **Einheitlichkeit billig nachhelfen:** gemeinsames Licht-Overlay je Raum, leichte Farbangleichung der Sprites, Kontaktschatten automatisch aus der Standfläche – alles schon hier umgesetzt und wirksam.
6. **Für die App:** Raumansicht als Svelte-Komponente, die `raeume.js`-Struktur aus dem echten Spielzustand des Kerns speist; Drachen direkt als Canvas aus dem Renderer einsetzen (kein PNG-Export nötig, Animation möglich). Die heutige Tabellenansicht bleibt als Detailfenster (z. B. Drachenakte) hinter den Hotspots.
7. **Risiken im Blick behalten:** lineare Handarbeit je Raum × Stufe, Geometrie-Drift bei Bearbeitungen (Anker je Variante prüfen), uneinheitliche Bodenplatten, nicht-kommerzielle Lizenz.

## Dateien

- `index.html`, `stil.css`, `spiel.js`, `raeume.js`, `selbsttest.js` – die Seite (reines HTML/CSS/ES-Module, kein Build)
- `assets/` – aufbereitete Hintergründe und Sprites (WebP), `assets/drachen/` (Renderer-Export), `assets/sprites.js` (Manifest, erzeugt)
- `roh/` – ausgewählte Rohbilder (WebP q 80) mit JSON (Prompt, Seed, Referenzen); `roh/verworfen/` ist nicht versioniert
- `bilder/` – Aufnahmen und Kontaktbögen
- Größe der versionierten Bilder: rund 16,3 MB (Rohbilder 8,3 MB, Assets 3,1 MB, Aufnahmen und Kontaktbögen 4,9 MB) – etwas über dem Ziel von 15 MB; am meisten sparen ließe sich, wenn man die Rohbilder der Hintergründe nicht zusätzlich zu den Assets behält.
