# Papiertheater: Umsetzung des neuen Stils

- Status: Arbeitspakete 1–7 abgeschlossen; die Rückfrage „alte Fassung“ ist am 2026-11-15 entschieden und umgesetzt ([Stand der Pakete](#stand-der-pakete), [Abschnitt 7](#7-offen-und-rückfragen)); Bildschirmfotos aller Räume und Fenster: [Übersicht](../../packages/app/screenshots/index.html) (lokal, entsteht mit `aufnehmen.sh`; Fotos werden nicht versioniert)
- Zusätzliche Abnahmekriterien aus dem Spieltest des Auftraggebers: [Spieltest-Befunde, „Wartet auf den neuen Stil“](../reviews/2026-11-13-spieltest-befunde.md#wartet-auf-den-neuen-stil); sie sind unten eingearbeitet
- Entscheidung: [ADR 0015](../entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md)
- Zweck: Einstieg für den Agenten, der den Stil im Spiel umsetzt. Dieses Dokument gilt; die [Stil-Kandidaten](stil-kandidaten.md) erzählen nur, wie es dazu kam.

Bei Zweifeln: den Auftraggeber fragen. Was offen ist, steht in [Abschnitt 7](#7-offen-und-rückfragen).

## 1. Der Stil auf einer Seite

| Punkt | Festlegung |
|---|---|
| Bühnenform | Papiertheater: Räume sind flache Bögen (Prospekt hinten, wenige flache Kulissen davor). Figuren, Drachen und bewegliche Dinge sind ausgeschnittene Papierteile. |
| Druckbild | Kolorierte Federzeichnung (Kandidat 5c): Linie in brauner Tinte mit Schraffur, darüber Aquarell-Lasuren. Räume zart getönt, Drachen und Figuren kräftiger. Prompt-Bausteine: `STILE["papier-federaquarell"]` in `werkzeuge/stile/stile.py` (`GEWAEHLT`). |
| Schnittkante | Keine, weder weiß noch als Tuschelinie. |
| Schatten | Leicht. Die Bühne zeichnet ihn, nicht das Bildmodell: `SCHATTEN_LEICHT` in `packages/darstellung/src/figur/papierfigur.ts` (Farbe `rgba(50, 32, 10, 0.28)`, weich 5 px, Versatz 1,5 / 2,5 px). |
| Musterklammern | Aus. Sie gehören nicht zu den Bildern; die Bühne kann sie jederzeit zuschalten (`klammern: true` in `zeichneFigur`). |
| Drachen | Gliederfiguren aus Papier. Teile einmal je Drache zeichnen, Bewegung in 2D an den Gelenken. Einfärbung `papier`: Gen-Farbe als Lasur über der Zeichnung. |
| Blasse Farbschläge | Bleiben zart (Funkendrache, Himmelsdrache). Keine kräftigere Lasur. |
| Teile der Drachen | Der zarte Satz mit dünner Linie (`federaquarell`). Das Ei kommt aus dem Satz `federzeichnung` (Kontur und Schraffur). |
| Maßstab | Liste der neu aufzubauenden Räume freigegeben (Arbeitspaket 4). Bruthaus in Drachenmaß (Mensch ≈ 260 px). Jeder Gegenstand passt zum Menschen im selben Bild (Mensch 1,75 m, Tür 2 m, Strohballen kniehoch bis hüfthoch); Tore, Gatter und Wege passen für den größten Drachen, der hindurch muss. Räume mit Maßstabsfehlern werden neu aufgebaut, nicht umgezeichnet. |
| Gegenstände | Jedes Requisit wird für seinen Platz gezeichnet: in Perspektive, Licht und Größe des Raums. |
| Fliegen | Muss funktionieren. Gelöst als zweite Figur desselben Drachen aus der Flugpose. |
| Arten | Himmelsdrache schlank in drei Bögen, Lindwurm lang in zwei Bögen (Formen stehen im Kern). |
| Oberfläche | Vollständig im Stil, Richtung „Zuchtbuch“: liniertes Papier, Etiketten als Knöpfe, Griffregister, Federschraffur, Stempel und Abzeichen. Kein Bühnenrahmen. Fensterarten je nach Inhalt (Buch, Blatt, Pergament, Zettel), siehe [Abschnitt 5.3](#53-oberfläche). |
| Bildmodell | Zweigleisig (Entscheidung des Auftraggebers 2026-11-22, präzisiert 2026-11-24): Bilder entstehen künftig wieder direkt über den Agenten (kein halbautomatischer Weg über die Gemini-App), je nach Aufgabe mit **Qwen-Image 2.1 Turbo** (lokaler ComfyUI-Server, nicht-kommerzielle Lizenz akzeptiert) für Panoramen, Kachel-Abschnitte, In-situ-Umbauten und Batch-Serien oder mit **Nano Banana** (Antigravity `image-generator`) für Abenteuer-Szenenbilder im Standardformat, Porträts und einzelne Schaustücke/Fundstücke – bei unklaren Fällen gern nach kleinem Direktvergleich/Experiment. **Wichtig:** Wenn für eine Aufgabe Qwen-Image gebraucht wird und der Rechenserver aus ist, dem Auftraggeber Bescheid geben, statt still auf Nano Banana auszuweichen. Keine anderen externen Bild-APIs (z. B. OpenAI) ohne Rückfrage. |
| Zwischenstände | `main` darf während der Umsetzung alte und neue Bilder mischen. Am Ende muss alles einheitlich sein ([Arbeitspaket 7](#arbeitspaket-7-abschluss)). |

Vorbilder zum Ansehen:

- Raum: `prototypen/spikes/papierdrache/grund/box-federaquarell.webp`
- Drache im Raum, alle Bewegungen: [Aufnahmen des Spikes](../../prototypen/spikes/papierdrache/aufnahmen.html)
- Zielanmutung der Drachen (vom Bildmodell frei gemalt, keine Spielgrafik): `prototypen/spikes/papierdrache/leitbilder/`
- Alle Kandidaten im Vergleich: [Galerie](../../prototypen/stilproben/index.html)

## 2. Was schon da ist

| Baustein | Ort | Stand |
|---|---|---|
| Prompt-Bausteine des Stils | `werkzeuge/stile/stile.py`, [README](../../werkzeuge/stile/README.md) | fertig; noch nicht in die Raum- und Teile-Pipeline eingehängt |
| Papier-Einfärbung | `packages/darstellung/src/webgl/shader.ts` (`lasur`) | fertig; seit 2026-11-15 die einzige Einfärbung des Renderers (die frühere Option `einfaerbung` mit `gemalt` ist entfernt) |
| Gliederfigur | `packages/darstellung/src/figur/` | fertig mit Tests: Zerlegen, Zeichnen, Stellungen, Bewegungen (Ruhe, Gehen, Flügelschlag, Fressen, Schlafen, Fliegen, Gleiten), Standbild für Räume |
| Bühne zum Ausprobieren | `prototypen/spikes/papierdrache/` ([README](../../prototypen/spikes/papierdrache/README.md)) | `npx vite prototypen/spikes/papierdrache` |
| Teilesätze in 5c | `prototypen/spikes/papierdrache/teile/` ([README](../../prototypen/spikes/papierdrache/teile/README.md)) | gewählt: Drachen aus `federaquarell`, Ei aus `federzeichnung`; noch nichts in `packages/darstellung/src/teile/` |
| Umgezeichnete Räume | `prototypen/spikes/papierdrache/grund/` (Box), `prototypen/stilproben/raeume-umzeichnen/` (Labor, Übersicht, Stadt, Händlerhof, zwei Sprites, mit Werkzeug und Messwerten) | Proben; die App zeigt die alten Bilder |
| Proben der Oberfläche | `prototypen/stilproben/oberflaeche/` | Proben; die App hat die alte Oberfläche |

Die Tabelle zeigt den Ausgangspunkt vom 2026-11-13. Was seither umgesetzt ist, steht im [Stand der Pakete](#stand-der-pakete).

### Die Gliederfigur in Kürze

```ts
import { gliederfigur, papierfigur, stellung, loese, zeichneFigur, figurBild, haltungVon } from '@drachen/darstellung';

const figur = papierfigur(renderer, aussehen, { haltung: haltungVon('gehen'), aufloesung: massstab * dichte, einfaerbung: 'papier' });
const l = loese(figur.glieder, stellung(figur.glieder, 'gehen', sekunden));
zeichneFigur(ctx, figur, l, { abbildung });           // laufende Bewegung: je Bild, ohne Renderdurchgang
const bild = figurBild(figur, l, { massstab, dichte }); // Standbild mit Bodenpunkt, Auflage, Anker, Auge
```

- **Zwei Figuren je Drache:** Standfigur für alles am Boden, Flugfigur (`haltung: 'fliegend'`) für Fliegen und Gleiten. `haltungVon(bewegung)` sagt, welche eine Bewegung braucht.
- **„Stellung“ statt „Pose“:** `Pose` heißt im Kern die Haltung (stehend, liegend …). Die Gelenkwinkel der Figur heißen Stellung.
- **Kosten:** Das einmalige Zeichnen der Teile kostet auf einer Grafikkarte rund 0,1 s je Figur (gemessen: AMD Radeon 780M, 2,5 Pixel je Welt-Einheit). Dazu kommt wie bisher einmal je Muster rund 0,3 s für die Musterberechnung. Figuren deshalb zwischenspeichern wie heute die Bilder (`packages/app/src/lib/drachenbilder.ts`).
- **Ansehen und Formwerte ausprobieren:** URL-Parameter stehen im Kopf von `prototypen/spikes/papierdrache/main.ts`. `?standbild=1` zeigt das Standbild mit Bodenpunkt, Auflage und Auge.

## 3. Arbeitspakete

Reihenfolge wie nummeriert. Jedes Paket endet mit seiner Abnahme; die allgemeinen Kriterien stehen in [Abschnitt 4](#4-abnahmekriterien). Nach jedem Paket: `npx vitest run`, `npm run typecheck`, Beobachtungen nachziehen, in thematisch getrennten Commits auf `main` committen, nicht pushen.

### Stand der Pakete

Stand 2026-11-14. Einzelheiten und offene Punkte stehen in den [Beobachtungen](../beobachtungen/README.md).

| Paket | Stand | Belege |
|---|---|---|
| 1 Stil-Satz in den Pipelines | erledigt | `c1849a9`, `2e43b3f`, `ebcb8d3` |
| 2 Teile und Ei | erledigt; Auflagen (kräftigere Muster, hellere Ei-Kontur, Kopf mit geschlossenem Auge) umgesetzt, Musterstufe 0,6 und Ei-Kontur 30 % am 2026-11-14 abgenommen | `81852a9`, `4244484`, `46f9fc2`, `22be3f1` |
| 3 Papierfiguren in der App | erledigt | `6dd795e`, `98edc9a`, `48e1384`, `76e90d8`, Nacharbeit `dfa4775` bis `bf7e9d2` |
| 4 Räume | erledigt: Stall, Labor, Kontor, Boxansicht und Übersicht umgezeichnet, Händlerhof, Bruthaus-Panorama und Drachenhändler der Stadt neu aufgebaut | `27dceb7`, `cd770fe`, `4ec31de`, `861c3f5`, `c3d9fa6`, `ec9428c`, `8c15988`, `c96226d` |
| 5 Sprites, Figuren, Porträts | erledigt: Requisiten in situ, Figuren und Porträts, Gebäude der Übersicht samt Winter, Briefkasten | `b3bd192`, `96b1b50`, `bf01e9f`, `1430e49`, `d7e2fa7`, `016f1de` u. a. |
| 6 Oberfläche | erledigt, mit den Nachträgen vom 2026-11-14: Bühne ohne Beschnitt mit Seitenreserve und Füllung „Ornament“, Daumenregister, Buchfalz, Buchseiten mit eigenem Scrollbereich, Fenster enden an ganzen Zeilen | `cfb1097`, `43188c2`, `c8ca996`, `87755d9`, `98207b1`, `050cc42`, `6bb6d9b` |
| 7 Abschluss | erledigt: Bestand geprüft, unbenutzte alte Bilder entfernt, Raumtitel bei langem Gestütsnamen, Demo in Papier-Einfärbung, Auflagen Daumenregister mit Symbolen und gepflegter Rasen umgesetzt, Abschlussfotos aller Räume, Fenster und der Demo auf `6481209` (lokal, nicht im Repository); alte Fassung entfernt (2026-11-15: Einfärbung `gemalt`, Sepia-Angleichung, Sprite-Blatt und Komfort-Exporte des Renderers) | `113cea6`, `f4ea90f`, `6f304b4`, `68080eb`, `a1af395`, `2043177`, `ae225c6`, `b9835ec`, `fa4b354`, `d07dde8` |

### Arbeitspaket 1: Stil-Satz in die Pipelines einhängen

Die Raum- und Teile-Werkzeuge tragen noch den alten Malstil als feste Konstanten.

- `werkzeuge/raeume/bausteine.py`: `STIL` → `szene` bzw. `objekt` aus `stile.py`; `KAMERA` → `darstellung`, wo der Stil eine eigene braucht; „Same painting style“ in den Vorlagen für Bearbeitungen → `verweis`.
- `werkzeuge/raeume/katalog.py`: `_STIL_SKIZZE` und die zwölf Einträge mit festem Stilverweis.
- `werkzeuge/teile/teile_generieren.py`: `STIL` → `teile`.
- Abnahme: Ein Probelauf je Baustein (`erzeugen.py` mit einem Raum, einem Sprite, einer Variante) liefert Bilder im Stil; die Prompts in den JSON-Dateien neben den Rohbildern enthalten keinen alten Stil-Satz mehr.

### Arbeitspaket 2: Teilebibliothek und Ei

Siehe [Abschnitt 5.1](#51-teile). Ergebnis sind 20 Teile in `packages/darstellung/src/teile/`, deckungsgleich mit den heutigen (Maße, Alpha und Metadaten bleiben gültig).

- Abnahme: Kriterien „Drachen“ in Abschnitt 4 an allen fünf Arten, einem Mischling und einem Schlüpfling, im Stand und in Bewegung; Eier in drei Mustern. `packages/darstellung/test/` läuft durch.

### Arbeitspaket 3: Die App zeichnet Papierfiguren

Heute holt die Bühne je Drache ein gerendertes Bild (`drachenRaumBild`) oder eine Bildfolge (`drachenAnimation`) aus `packages/app/src/lib/drachenbilder.ts`; `packages/app/src/buehne/Figur.svelte` setzt es über Bodenpunkt und Anker.

1. **Einfärbung umstellen:** alle Aufrufe des Renderers in der App mit `einfaerbung: 'papier'` (Drachen, Porträts, Eier, Boxtür). Das geht, sobald Arbeitspaket 2 geliefert ist.
2. **Standbilder aus der Figur:** In `drachenbilder.ts` einen Cache für Papierfiguren anlegen (Schlüssel wie bisher aus Aussehen, Maßstab, Dichte, dazu die Haltung). `drachenRaumBild` liefert für die Posen stehend, liegend, schlafend, fressend, laufend und fliegend ein `figurBild` in einer festen Stellung statt eines gerenderten Bildes. Die Platzierungsdaten sind dieselben (Bodenpunkt, Auflage, Auge), also bleiben Anker, Masken und Klickflächen der Räume gültig. Zuordnung:

   | Pose der App | Figur | Stellung |
   |---|---|---|
   | stehend | Stand | `stellung(f, 'ruhe', t)` |
   | fressend | Stand | `stellung(f, 'fressen', 3)` (Kopf am Boden) |
   | liegend, schlafend | Stand | `stellung(f, 'schlafen', 5)`; liegend mit offenen Augen (`augenZu = 0`) |
   | laufend | Stand | `stellung(f, 'gehen', t)` |
   | fliegend | Flug | `stellung(f, 'fliegen', t)` bzw. `'gleiten'` |

3. **Laufende Bewegung:** `Figur.svelte` bekommt statt des `<img>` ein `<canvas>` in der Größe von `figurGrenzen` über die ganze Bewegung und zeichnet je Bild mit `zeichneFigur`. Das CSS-Atmen entfällt (die Figur atmet selbst). Die Alphamaske für den Treffertest kommt aus dem Standbild. Bewegung abschalten, wenn der Spieler reduzierte Bewegung eingestellt hat (dann das Standbild).
4. **Minispiele:** Rennen und Ringvorführung nutzen heute `drachenAnimation` (Sprite-Blatt). Umstellen auf die Flug- bzw. Standfigur mit `zeichneFigur`; Anker und Bodenpunkt aus `figurBild`.
5. **Boxtür:** (überholt: seit E5/E6 eine Haltung der Figur, `figur/boxtuer.ts`) bleibt vorerst ein gerendertes Standbild der Pose `boxtuer` mit `einfaerbung: 'papier'`. Die Halbtür verdeckt den Schnitt; die Figur aus Hals und Kopf hinter der Tür ist eine spätere Verbesserung. **Futterpose:** Der Kopf kommt über die Halbtür, die Schnauze liegt vor der Tür im Trog; nur der vordere Trogrand darf die Schnauzenspitze verdecken. Der Trog braucht dafür eine eigene vordere Ebene (Sprite vor dem Drachen; entsteht mit dem Stall in Arbeitspaket 4).
6. **Schlaf:** Das geschlossene Lid ist deckend und sitzt genau auf dem Auge; vom offenen Auge ist nichts zu sehen. Das gilt für das Kopfbild mit geschlossenen Augen der Figur (`kopfZu`) wie für gerenderte Standbilder.
7. **Porträts:** (überholt: seit E6 Schnappschuss der Figur, `figur/schnappschuss.ts`; der Renderer zeichnet keine ganzen Drachen mehr) Ausschnitt `portraet` des Renderers mit `einfaerbung: 'papier'` (kein Gelenk sichtbar, deshalb keine Figur nötig).

- Abnahme: Kriterien „Drachen“ und „Bewegung“; `packages/app/test/` läuft durch; `packages/app/werkzeuge/aufnehmen.sh` liefert Bildschirmfotos aller Räume, in denen jeder Drache auf seinem Anker steht wie vorher (Vergleich mit den alten Bildschirmfotos); ein Raum mit acht Drachen baut sich auf, ohne dass die Oberfläche spürbar hängt; Bildschirmfotos für jede Art und für Jungtiere: Stall mit fressendem und mit dösendem Drachen an der Boxtür, Box mit schlafendem Drachen ([Spieltest-Befunde 8 und 9](../reviews/2026-11-13-spieltest-befunde.md#drachen-an-der-boxtür-und-im-schlaf)).

### Arbeitspaket 4: Räume

Siehe [Abschnitt 5.2](#52-räume-und-sprites). Rund 130 Bilder in `packages/app/src/raeume/bilder/` (ohne Schatten-Ebenen).

1. **Zuerst die Maßstabs-Durchsicht** ([Spieltest-Befund 7](../reviews/2026-11-13-spieltest-befunde.md#maßstab-der-räume)). Deckungsgleiches Umzeichnen behält Maßstabsfehler. Deshalb vor dem Umzeichnen jeden Raum in jeder Ausbaustufe am Menschen im Bild messen (Mensch 1,75 m, Tür 2 m, Strohballen kniehoch bis hüfthoch; Tore, Gatter, Boxtüren und Wege gegen den größten Drachen, der hindurch muss; Weltmaßstab und Drachenmaß stehen in `packages/app/src/raeume/README.md` und `werkzeuge/raeume/layout.py`). Ergebnis ist eine Liste: je Raum und Stufe „umzeichnen“ oder „neu aufbauen“, mit Messwert und Begründung. **Die Liste geht an den Auftraggeber und an die Sitzung der Spieltest-Befunde, bevor ein Raum erzeugt wird.**

   **Durchsicht vom 2026-11-13, vom Auftraggeber am selben Tag freigegeben** ([Messwerte, Verfahren und Belege](../../prototypen/stilproben/massstab/README.md), Werkzeug `werkzeuge/raeume/massstab.py`). Gemessen wird gegen einen Menschen *in der Tiefe des Gegenstands*; Dinge an der Rückwand sind perspektivisch kleiner als die Menschen vorn.

   | Urteil | Räume | Was zu tun ist |
   |---|---|---|
   | neu aufbauen | **Händlerhof** | Koppel, Gatter, Tränke und Heu sind in Menschenmaß (Zaun 1,2–1,8 m), die Drachen stehen davor und überragen sie doppelt; Scheunentor ≈ 3,2 m. Neu: Koppel mit Gatter in Drachenmaß (Öffnung ≈ 4,5 m), Scheunentor ≥ 4,5 m; Anker und Flächen neu. |
   | neu aufbauen | **Bruthaus 1–3** | ohnehin neu (Panorama mit Kinderstube). Pult und Feuerstelle passen heute weder zum Drachen- noch zum Menschenmaß. **Entschieden:** Drachenmaß wie Stall und Box (1 E ≈ 1 cm, Weltmaßstab 1,5), ein Mensch ist ≈ 260 px hoch. |
   | Teilneubau | **Stadt**, Abschnitt Drachenhändler (x 0–735) | Scheunenöffnung 1,7–2,9 m, Gehegezaun ≈ 1 m – zu klein für Drachen. Diesen Abschnitt in Drachenmaß neu, den Rest umzeichnen; Flächen `drachenhaendler` und `gehege` neu. |
   | umzeichnen mit Korrektur | **Stall 1–3** | Die Wand ist wie geplant gemalt (Halbtür 1,6 m, Tür 4,3 m), aber für Menschen an der Wand; die Menschen stehen jedoch im Gang davor und wirken daneben zu klein. Korrektur: Personen-Anker an den Fuß der Stirnwand (y ≈ 742, Höhe 244 px). In Stall 1 die Strohballen auf eine Lage kürzen (heute je ≈ 1 m, gestapelt ≈ 2,3 m). |
   | umzeichnen mit Korrektur | **Labor 3** | Die Figuren sind mit 243/254 px zu klein (Kopf auf Tischhöhe); richtig sind ≈ 340/350 px. Ein Datenfehler in `LABOR_3`, das Bild stimmt. |
   | umzeichnen | **Labor 1–2, Kontor 1–3, Boxansicht (Box, Nest, Wiese), Übersicht** | ohne Befund. In der Box sind die Gegenstände an der Rückwand groß (Porträt ≈ 3,5 m, Pergament ≈ 2 m): Größen beim Zeichnen für ihren Platz festlegen (Arbeitspaket 5). |
   | Sprite neu (Arbeitspaket 5) | **Stallgebäude der Übersicht, Stufe 1–3** | Die Stalltore (≈ 50–80 px) sind kleiner als die Drachen, die die Übersicht 2,2-fach vergrößert zeigt (Glutdrache ≈ 105 px). **Entschieden:** Tore vergrößern (≥ 110 px auf der Übersicht); `HOF_FIGUREN` bleibt. |

2. **Räume ohne Maßstabsfehler umzeichnen** (Abschnitt 5.2); ihre Raumdaten bleiben.
3. **Räume mit Maßstabsfehlern neu aufbauen:** Blockout-Skizze im richtigen Maßstab (`werkzeuge/raeume/skizzen.py`, `layout.py`), neu erzeugen im Stil, Anker, Masken, Flächen und Türmessung neu setzen (`anker.py`, `raeume.py`), `pruefen.py`. Der einheitliche Drachenmaßstab ([raumansichten.md](../oberflaeche/raumansichten.md)) bleibt.
4. **Neue Bilder aus den Konzepten des Spieltests** entstehen im selben Zug:
   - Bruthaus als Panorama mit eingerichteter Kinderstube rechts ([Konzept](../reviews/2026-11-13-spieltest-befunde.md#kinderstube-als-eigener-bereich)).
   - Briefkasten am Weg vor dem Kontor auf der Übersicht, mit Fahne oben und unten ([Konzept](../reviews/2026-11-13-spieltest-befunde.md#briefkasten-statt-briefsymbol)).
   - Die Bauschilder mit Hammer entfallen, im Kontor steht ein Bautisch. Leere Bauplätze werden auf der Übersicht nicht gezeichnet; wo die Vorlage welche zeigt, werden sie vor dem Umzeichnen zu Wiese geflickt (Entscheidung vom 2026-11-13, [Konzept](../reviews/2026-11-13-spieltest-befunde.md#bauen-ohne-hammerschilder)).
   - Der Trog an der Boxtür bekommt eine vordere Ebene (Arbeitspaket 3, Futterpose).

- Abnahme: Kriterien „Räume“ und „Maßstab“; `packages/app/test/raeume.test.ts` und `buehne.test.ts` laufen durch; Bildschirmfotos aller Räume in allen Ausbaustufen und Jahreszeiten gesichtet.

### Arbeitspaket 5: Sprites, Figuren, Porträts

Gebäude, Requisiten, Personen und ihre Porträts, samt Varianten (Ausbau, Winter, Inhalt). Verfahren in [Abschnitt 5.2](#52-räume-und-sprites). Schatten-Ebenen der Sprites danach neu rechnen (`werkzeuge/raeume/ebenen.py` über `raeume.py`).

- **Requisiten für ihren Platz zeichnen** ([Spieltest-Befunde 10 bis 12](../reviews/2026-11-13-spieltest-befunde.md#gegenstände-im-raum)): Die Gegenstände in der Stallbox, die Schierlampe in der Brutkammer sowie Zuchtbuch und Briefe im Kontor wirken heute eingeklebt und haben eine andere Perspektive als der Raum. Ein deckungsgleich umgezeichnetes Sprite behielte das. Für alle Requisiten gilt deshalb das Verfahren „in situ“ (`werkzeuge/raeume/insitu.py`): den Gegenstand direkt in den leeren Raum zeichnen, dann freistellen. Umzeichnen auf Unterlage (Abschnitt 5.2) bleibt für Gebäude der Übersicht und für Dinge, die schon stimmig im Raum stehen.
- **Platzhalter ersetzen:** neue Laborgeräte, Zuchtbuch, Handbuch, Schreiber des Verbands ([Beobachtungen](../beobachtungen/raeume-und-bilder.md#platzhalter-und-fehlende-bilder)) entstehen im selben Zug.
- **Trophäen** bekommen eigene Formen je Disziplin und Liga ([Konzept](../reviews/2026-11-13-spieltest-befunde.md#trophäen-und-hort)).

- Abnahme: Kriterien „Räume“ sinngemäß, dazu „Maßstab“ und „Gegenstände“; kein Sprite mit weißem Rand oder gemaltem Schatten; Personen stehen wie die Drachen als Papierteile mit leichtem Schatten im Raum.

### Arbeitspaket 6: Oberfläche

Siehe [Abschnitt 5.3](#53-oberfläche). Umfang: alle Fenster, Leiste, Knöpfe, Reiter, Tabellen, Anzeigen, Tooltips, Info-Zeichen, Porträtrahmen, Schrift, Mauszeiger, Symbole (`packages/app/src/stil/`, `fenster/`, `buehne/Leiste.svelte`, `lib/komponenten/`).

- Abnahme: Kriterien „Oberfläche“; die Textregeln aus [texte-und-hilfen.md](../oberflaeche/texte-und-hilfen.md) bleiben eingehalten; Bildschirmfotos aller Fenster gesichtet.

### Arbeitspaket 7: Abschluss

- Kein Bild im alten Stil mehr in der App: Bestand in `packages/app/src/raeume/bilder/manifest.json` gegen die Liste der neu gelieferten Bilder prüfen.
- Option `einfaerbung: 'gemalt'` und die alten Teile entfernen oder als bewusste Darstellungsoption dokumentieren (Rückfrage an den Auftraggeber). **Entschieden und umgesetzt am 2026-11-15:** `gemalt` und die Sepia-Angleichung sind entfernt, die alten Teile bleiben als Vorlage der Werkzeuge (`packages/darstellung/assets/teile-gemalt/README.md`).
- Bildschirmfotos der App und der Demo erneuern. **Fotos liegen nur lokal, nicht im Repository** (Entscheidung des Auftraggebers nach dem Code-Review vom 2026-11-14, J1; Regel 7 in `AGENTS.md`). Erzeugt werden sie mit `packages/app/werkzeuge/aufnehmen.sh --fenster --demo` (Arbeitskopie aus `git archive HEAD`, Aufnahme in Echtzeit mit Grafikkarte): alle Räume in allen Stufen und Jahreszeiten nach `packages/app/screenshots/raeume/`, alle Fenster normal und groß mit Prüfung nach `screenshots/fenster/`, die Demo nach `screenshots/demo/`, die Übersicht `screenshots/index.html`.
- Dokumente nachziehen: ADR 0015 (Status der Umsetzung), [Roadmap](../roadmap.md), [raumansichten.md](../oberflaeche/raumansichten.md), [Beobachtungen](../beobachtungen/README.md), READMEs der Werkzeuge.

## 4. Abnahmekriterien

Ein Bild oder ein Stand ist abgenommen, wenn alle Punkte seiner Gruppe zutreffen. Geprüft wird am Bild selbst (ansehen, nicht nur erzeugen) und im Zusammenhang: Drache im Raum, Raum mit Oberfläche.

**Räume**

1. Helles Papier, zart getönt; die Linie ist braune Tinte mit Schraffur in den Schatten. Keine deckenden Farbflächen, keine weichen Verläufe, kein Glanz.
2. Keine weißen Ränder, Aufkleberkanten oder Tuschelinien um Gebäude und Gegenstände.
3. Keine gemalten Schatten von Figuren oder Drachen und keine Figuren im Hintergrund, wo die Bühne welche setzt.
4. Wenn umgezeichnet wurde: deckungsgleich mit dem Vorgänger, nach dem Richten im Median höchstens 2 Pixel daneben, mindestens 70 % der Ausschnitte höchstens 3 Pixel. Anker, Masken und Klickflächen passen ohne Nacharbeit.
5. Kein Text, keine Schriftzeichen, keine Signatur im Bild.
6. Der Raum passt zur umgezeichneten Box: gleiche Helligkeit, gleiche Linienstärke. Die Farbigkeit richtet sich nach Kriterium 8 (die Box ist seit 2026-11-15 ebenso farbig neu gezeichnet).
7. Varianten eines Raums (Ausbaustufe, Jahreszeit) unterscheiden sich nur im Gewollten.
8. Farbigkeit (Auftraggeber 2026-11-14: „Das Labor scheint viel weniger Farbe zu haben … Wir sollten das konsistent machen.“): Die Innenräume liegen in einer gemeinsamen Spanne der mittleren Sättigung, gemessen mit `python3 -I werkzeuge/raeume/pruefen.py --farbigkeit` (Spanne und Ausnahmen dort). Holz ist warm koloriert, nicht grau; Bücher, Teppich, Messing und Glas tragen Farbe. Weiterhin Lasur, keine deckenden Flächen.

**Maßstab** (aus dem Spieltest)

1. Jeder Gegenstand passt zum Menschen im selben Bild. Richtwerte: Mensch 1,75 m, Tür 2 m, Strohballen kniehoch bis hüfthoch.
2. Tore, Gatter, Boxtüren und Wege sind groß genug für den größten Drachen, der hindurch muss.
3. Der einheitliche Drachenmaßstab bleibt erhalten.

**Gegenstände** (aus dem Spieltest)

1. Im Bildschirmfoto des Raums fällt kein Gegenstand durch Perspektive, Lichtrichtung, Linienstärke oder Größe heraus.
2. Liegende Dinge (Buch, Briefe) liegen auf der Fläche, nicht davor.
3. Gebäude und stehende Dinge haben Bodenkontakt: Gras oder Schnee am Sockel, leichter Kontaktschatten, getretene Erde vor Türen; keine harte Unterkante, kein mitgebrachter Bodenfleck (Auftraggeber 2026-11-14).
4. Kein Gebäude und kein Gegenstand ist am Bühnenrand angeschnitten oder vom Raumtitel überdeckt.

**Drachen**

1. Der Drache wirkt wie eine kolorierte Zeichnung auf Papier: flach, harte Kanten, keine weiche Schattierung, kein Glanz. Er steht im gezeichneten Raum, ohne aufgeklebt zu wirken.
2. Keine Schnittkante, keine Tuschelinie um die Teile, keine Klammern. Nur der leichte Schatten trennt die Teile.
3. In Ruhe ist die Figur nahtlos: keine Lücken, keine doppelten Bildteile, keine Splitter an den Gelenken.
4. Der Kopf hat kein Halsstück, das beim Drehen als Rest absteht (prüfen in der Fresspose des Funkendrachen).
5. Schwanzenden sind sauber: runde Spitze ohne Schwanzspitze, kein Stummel vor Quaste oder Spaten (prüfen an Lindwurm und Himmelsdrache).
6. Der Flügel endet über dem Rumpf in einem Bogen, nicht in einer geraden Linie.
7. Der Himmelsdrache ist grazil und geschwungen (drei Bögen), der Lindwurm lang in zwei Bögen mit zwei Vorderbeinen.
8. Gen-Farben und Muster bleiben unterscheidbar; blasse Farbschläge dürfen zart sein.
9. Jungtiere und Mischlinge sehen so aus wie erwachsene Reinrassige (keine eigene Fehlerklasse).
10. Schlaf: Das geschlossene Lid ist deckend und sitzt genau auf dem Auge.
11. Futterpose an der Boxtür: Die Schnauze liegt vor der Tür im Trog; nur der vordere Trogrand verdeckt die Schnauzenspitze.

**Bewegung**

1. Glieder bleiben am Gelenk verbunden, Füße sinken beim Gehen nicht ein, Übergänge springen nicht (das prüfen die Tests in `packages/darstellung/test/figur.test.ts`; neue Bewegungen bekommen dieselben Prüfungen).
2. Jede Bewegung ist als das lesbar, was sie sein soll, auch beim Wyvern, bei den langen Drachen und beim Schlüpfling.
3. Fliegen: Der Flügelschlag geht über und unter den Rumpf, der Rumpf wippt mit; Drachen ohne Flügel schlängeln.
4. Drachen stehen auf ihrem Anker wie vorher; der Bodenpunkt wandert in einer Bewegung nicht.

**Oberfläche**

1. Fließtext und Tabellen sind auf dem Papiergrund gut lesbar (Kontrast mindestens 4,5 : 1), auch in kleinen Größen.
2. Knöpfe sind als Knöpfe erkennbar, auch gesperrte und gedrückte.
3. Die Oberfläche gehört sichtbar zur selben Welt wie Räume und Drachen, drängt sich aber nicht vor das Geschehen.
4. Text ist echter Text (HTML), nie Teil eines generierten Bildes.
5. Keine Linie einer Lineatur läuft durch Schrift, in keinem Fenster und keiner Schriftgröße (im Bildschirmfoto jedes Fensters prüfen).
6. Jeder Zustand des Mauszeigers ist im Stil; nirgends erscheint ein Systemzeiger (gesperrte Knöpfe, Textfelder, Warten, Ziehen).
7. Buchfalz (Auftraggeber, 2026-11-14): In jedem Buch-Fenster steht jede Spalte vollständig auf ihrer Seite, mit Bundsteg; nichts läuft über den Falz, und der Falz ist als Naht sichtbar. Geprüft wird automatisch in der Oberflächenprüfung (`packages/app/pruefung/oberflaeche.pw.ts`).
8. Das Raumbild ist immer in voller Höhe zu sehen (kein Beschnitt der Bühne, 2026-11-14).

**Technik**

1. `npx vitest run` und `npm run typecheck` laufen durch.
2. Jedes gelieferte Bild hat seine Herkunft neben sich (Prompt, Seed, Vorlage, Modell als JSON).
3. Rohbilder des Modells liegen nicht im Repo.
4. Offene Punkte stehen in den [Beobachtungen](../beobachtungen/README.md), nicht nur im Bericht.

**Eine Niete ist:** das Original mit Flecken (Seed 1), ein Bild mit weißen Rändern, ein neu komponierter Raum, wo umgezeichnet werden sollte, zusätzliche Gliedmaßen oder Gegenstände, Text im Bild. Nieten aussortieren und mit anderem Seed neu erzeugen; nicht nachbessern.

## 5. Verfahren

### 5.1 Teile

Die 20 Teile werden umgezeichnet, nicht neu erzeugt: Maße, Alpha und Metadaten bleiben gültig. Werkzeug: `prototypen/spikes/papierdrache/teile_umzeichnen.py`; Verfahren, Prompts und Befunde im [README der Teilesätze](../../prototypen/spikes/papierdrache/teile/README.md).

**Entschieden am 2026-11-13:** Die 19 Drachen-Teile kommen aus dem zarten Satz `teile/federaquarell/`, das Ei aus `teile/federzeichnung/`.

| Satz | Aufruf | Verwendung | Warum |
|---|---|---|---|
| `teile/federaquarell/` (19 Teile, ohne Ei) | `teile_umzeichnen.py papier-federaquarell federaquarell` | alle Drachen-Teile | hell und zart; blasse Farbschläge bleiben blass. Linien sind dünn, Schraffur gibt es kaum – das ist so gewollt. |
| `teile/federzeichnung/` (20 Teile, mit Ei) | `teile_umzeichnen.py federzeichnung federzeichnung` | nur `ei.png` | Das gemalte Ei wird in der Papier-Einfärbung fast ganz tintenbraun; das gezeichnete zeigt Schalenfarbe und Muster klar. Für Drachen verworfen: In Raumgröße verschmilzt die Schraffur zu Ton, Köpfe, Mähne und der Himmelsdrache werden dunkel. |

Vergleichsbilder: `prototypen/spikes/papierdrache/teile/vergleich/` (je links `federaquarell`, rechts `federzeichnung`; `ei.webp` oben das bisherige Ei, unten das neue).

Fest steht außerdem:

- **Die Lasur im Shader bleibt, wie sie ist.** Späterer Tinteneinsatz oder ein anderer Exponent nahmen den verkleinerten Schuppenlinien ihr Braun. **Ausnahme (Auftraggeber, 2026-11-13):** Die Muster werden prominenter; nur der Kontrast der Turing-Muster steigt, die Grundlasur und blasse Farbschläge bleiben zart. Die Tintenkontur des Eis wird aufgehellt. Das geschlossene Auge muss das offene ganz decken; ein eigener Kopf mit geschlossenem Auge je Kopfform ist erlaubt.
- **Alpha kommt immer unverändert vom Original.** Das Ei braucht einen leichten Grundton (`GRUNDTON["ei"]`), sonst trägt die Lasur zu dünn auf.

Arbeitsschritte für Arbeitspaket 2:

1. Die 19 Teile aus `federaquarell` und `ei.png` aus `federzeichnung` nach `packages/darstellung/src/teile/` liefern (dort liegen die Bilder des Manifests; die alten Teile bis Arbeitspaket 7 aufheben, solange `gemalt` noch gebraucht wird).
2. An allen fünf Arten, einem Mischling und einem Schlüpfling in der Bühne des Spikes ansehen, im Stand, in Bewegung und im Flug; Eier in allen vier Mustern, auch klein. Das Ei hat eine Tintenkontur, die Drachen-Teile nicht: prüfen, ob Ei und Schlüpfling nebeneinander zusammenpassen.
3. Demo und Tests der Darstellung laufen lassen.

Was beim Umzeichnen der Teile versagt hat (falls ein Teil neu entstehen muss): feine Schraffur im Prompt (läuft verkleinert zu Flecken zu), „sepia“ im Prompt (das Modell tönt das Papier und schattiert wieder weich), Linien nachträglich verbreitern oder abdunkeln (macht die Teile schmutzig), ein kleineres Arbeitsbild (nur Unschärfe), Nähte durch Spiegeln (Doppelbilder).

### 5.2 Räume und Sprites

**Umzeichnen, nicht neu generieren – für Innenräume, Außenräume, Übersicht und Gebäude-Sprites, sofern ihr Maßstab stimmt.** Räume mit Maßstabsfehlern werden neu aufgebaut, Requisiten für ihren Platz gezeichnet (Arbeitspakete 4 und 5). Beleg: [Probe „Räume umzeichnen“](../../prototypen/stilproben/raeume-umzeichnen/README.md) mit 76 Bildern, Messwerten und Vergleichsbögen. Umgezeichnete Hintergründe liegen nach einem affinen Ausgleich („Richten“) im Median 0 bis 2 Pixel neben der Vorlage; Anker, Flächen und Schatten-Ebenen der App passen weiter. Neu generierte Bilder treffen den Stil nicht besser, zeigen aber anderen Inhalt (vier statt sechs Bauplätze, andere Möbel), und über 130 Anker, die Flächen, der Weltmaßstab, die Türmessung der Ställe und die In-situ-Paare wären neu zu setzen.

Die Stichprobe ist klein: ein Motiv je Bildart, vier bis sieben Seeds. Die Ausbeuten sind Anhaltswerte.

| Bildart | Prompt-Fassung | Ausbeute in der Probe |
|---|---|---|
| Innenraum | `a`: `UMZEICHNEN` mit `Stil.szene`, wie bei der Box | 6 von 6 |
| Übersicht | `c`: nur das Druckbild, Farben benannt, ohne Bühne | 5 von 6 |
| Stadt (Panorama) | `c` | 5 von 6 |
| Außenraum (Händlerhof, Panorama) | `c`; mehr Seeds einplanen | 3 von 6 |
| Sprite | `objekt`: `Stil.objekt`, Sprite vergrößert auf einfarbiger Unterlage, Alpha der Vorlage übernehmen | 2 von 4 |

Ablauf je Bild (Werkzeug: `prototypen/stilproben/raeume-umzeichnen/umzeichnen.py`, Befehle `erzeugen`, `richten`, `messen`, `boegen`; die Prompts stehen im README der Probe):

1. **Vorlage:** Bild der App in Arbeitsgröße (1664 × 928, Panorama 2688 × 928). Sprites doppelt so groß mittig auf einfarbiger Unterlage (1024 × 1024).
2. **Umzeichnen** mit vier bis sechs Seeds ab Seed 3. Seed 1 und bei Außenbildern auch Seed 2 gaben das Original zurück.
3. **Nieten aussortieren:** Anteil dunkler Pixel ab 20 % (Original mit Flecken; es ist deckungsgleich und fällt sonst nicht auf); Maßstab des Ausgleichs mehr als 3 % von 1 (Bühne verkleinert gezeichnet); bei Sprites Deckung der Silhouette unter 0,96. Den Rest ansehen: Papierrand, Kulissenschatten, fremde Inhalte, Farbdrift.
4. **Richten:** Ausgleich anwenden, Rest prüfen (Median höchstens 2 Pixel, mindestens 70 % der Ausschnitte höchstens 3 Pixel), das Anker-Bild ansehen. Ohne Richten lägen Anker in Panoramen 5 bis 13 Pixel daneben: Das Modell staucht sie um 1 bis 2 %.
5. **Sprites:** Alpha der Vorlage übernehmen; Manifest-Werte und Schatten-Ebenen bleiben.
6. **Liefern** unter demselben Schlüssel (`app_liefern.py --nur=…`); die Raumdaten bleiben unverändert. `pruefen.py` und die Tests laufen lassen.

Vor dem Serienlauf in den Werkzeugen nachziehen (in der Probe nur vorgeschlagen, nicht umgesetzt):

- `werkzeuge/stile/stile.py`: einen Satz ohne Bühne für Übersicht, Straße und Außenräume (Fassung `c`). `Stil.szene` beschreibt die Papierbühne und taugt nur für Innenräume: Bei Außenbildern zeichnet das Modell sie wörtlich (Papierbogen mit Rand, verkleinerte Bühne).
- `werkzeuge/stile/proben.py`, `UMZEICHNEN`: „room“ durch „scene“ ersetzen („same room“ machte aus Bauplätzen Zimmer mit Möbeln); für Sprites „object, outline, silhouette“.
- `werkzeuge/raeume/`: Richten und die beiden Nieten-Kennzahlen als Schritt zwischen Erzeugen und Aufbereiten.

Was die Probe nicht geprüft hat, also am Anfang von Arbeitspaket 4 je einmal probieren und ansehen:

- Stall von vorn (Türöffnungen, Boxtür-Pose), Bruthaus, Kontor, Boxansichten, die übrigen Laborstufen und Jahreszeiten.
- Jahreszeiten und Ausbaustufen: einzeln umzeichnen und jede auf ihre eigene Vorlage richten; dass sie dann untereinander deckungsgleich bleiben, ist abgeleitet, nicht erprobt.
- Figuren, Porträts, In-situ-Ausschnitte, Flammen, Aushänge.
- Ob die Farbstärke der Räume zueinander passt: Das Labor (Fassung `a`) ist bräunlicher als die Außenbilder (Fassung `c`).
- Gemalte Schlagschatten fester Dinge (Zaun, Bäume, Anschlagbrett) bleiben als Schraffur im Bild. Das ist in Ordnung, solange es keine Schatten von Figuren sind.

### 5.3 Oberfläche

**Entschieden am 2026-11-13: Richtung B „Zuchtbuch“, ohne Bühnenrahmen.** Proben: [Übersicht](../../prototypen/stilproben/oberflaeche/index.html), [Probe B](../../prototypen/stilproben/oberflaeche/b-zuchtbuch.html), [README mit Inventar aller Oberflächen-Elemente](../../prototypen/stilproben/oberflaeche/README.md).

| Punkt | Festlegung |
|---|---|
| Grundton | Kontor und Zuchtbuch: liniertes Papier, Tintenschrift, Etiketten, Stempel. Stylesheet der Probe: `prototypen/stilproben/oberflaeche/b.css`. |
| Bühnenrahmen | Keiner. Das Raumbild reicht bis zum Rand; Räume werden ohne Rücksicht auf einen Rahmen umgezeichnet. |
| Bedienelemente | Wie in Probe B: Knöpfe als Etiketten (rot für die Hauptaktion), Reiter als Griffregister am Seitenrand, Balken und Stufen in Federschraffur, Leiste auf Marmorpapier. |
| Stempel und Abzeichen | Ja. Zustände wie „Zuchtreif“ werden gestempelt; Siegel und Abzeichen sind erwünscht (Ränge, Auszeichnungen, Rassen). |
| Fensterarten | Dürfen je nach Inhalt verschieden aussehen, bleiben aber in derselben Welt aus Papier, Tinte und Stempel. Zuordnung unten. |
| Schrift | Wie in Probe B: Titel in IM Fell English, Lesetext in EB Garamond (beide SIL OFL, Dateien in `prototypen/stilproben/oberflaeche/schriften/`). EB Garamond braucht rund 16,5 px statt 15 px; Fenstermaße danach prüfen. Kapitälchen mit „ß“ nicht aus IM Fell English SC setzen (wird „SS“). |

Fensterarten (Vorschlag für die Zuordnung; Abweichungen im Einzelfall sind erlaubt):

| Fensterart | Aussehen | Wofür |
|---|---|---|
| Buch | aufgeschlagenes Buch, zwei Seiten, Griffregister | breite, zweispaltige Inhalte: Steckbrief, Lebensbuch, Zuchtbuch, Handbuch, Ahnentafel |
| Blatt | einzelnes liniertes Geschäftspapier oder Karteikarte, gleiche Lineatur und Etiketten wie das Buch | schmale Fenster, Listen, Formulare, Einstellungen, Rückfragen |
| Pergament | Pergamentblatt mit Siegel oder Stempel | Urkunden (Gründung, Anerkennung, Siege), Briefe und Einladungen |
| Zettel | kleiner Notizzettel | Tooltips, Erklärungen am Info-Zeichen, kurze Hinweise |

**Entschieden am 2026-11-13** (nach den [Proben je Fensterart](../../prototypen/stilproben/oberflaeche/fensterarten.html)): Die Fensterarten sind freigegeben, mit zwei Auflagen.

- **Mauszeiger:** dunkle Feder als Grundzeiger, über Klickbarem die zeigende Hand mit Tintenkontur. **Jeder Zustand hat einen Zeiger im Stil** (gesperrt, Text, warten, ziehen, Größe ändern …); kein Systemzeiger darf durchscheinen.
- **Abdunkeln:** Der Raum hinter einem offenen Fenster wird leicht abgedunkelt (warmes Dunkelbraun, 32 % Deckung; die Leiste bleibt hell).
- **Lineatur:** Linien einer Lineatur laufen nie durch Schrift. Die Lineatur richtet sich am Zeilenraster aus, wird hinter Text ausgespart oder entfällt (Befund an der Händlerin und den Bauplänen).
- Karteikarte ohne Randlinie für schmale Fenster, grünes Etikett für bestätigende Aktionen, goldenes Wachssiegel für Ehrungen.

**Entschieden am 2026-11-14** (nach den Bildschirmfotos von Arbeitspaket 6):

- **Bühne:** Kein Beschnitt mehr; das Raumbild ist immer in voller Höhe zu sehen. Breite Formate zeigen mehr vom Raum zur Seite: Panoramen zeigen mehr Breite, Räume ohne Panorama bekommen nach Möglichkeit seitlich erweiterte Bilder. Die einfarbige Füllung entfällt überall und wird durch eine gezeichnete Füllung im Stil ersetzt; **gewählt (2026-11-14): Rankenornament** (`--buehnenfuellung` in `stil/spiel.css`). Kein Bühnenrahmen bleibt entschieden.
- **Griffregister im Buch als echtes Daumenregister:** halbrunde Ausschnitte im Seitenrand des Papierblocks, in denen das Papier der darunterliegenden Seiten mit der Beschriftung des Abschnitts zu sehen ist (nicht der Einband), wenn machbar unterschiedlich tief gestaffelt. Der gewählte Abschnitt hat keine Mulde: Dort ist der Seitenrand unversehrt, weil diese Seite obenauf liegt. Erkennbar bleibt er über Beschriftung, Tastaturfokus und `aria-selected`; Kontrast mindestens 4,5 : 1, auch mit großer Schrift. Die Karteireiter oben im Blatt (Jahreswertung) bleiben.
- **Kein abgeschnittenes Zeilenende:** In Buch- und Blattfenstern endet der sichtbare Bereich nie mitten in einer Zeile oder einem Bild, ohne dass erkennbar ist, dass es weitergeht (unterer Innenabstand, Scroll-Hinweis im Stil oder Blättern); automatisch geprüft.
- **Buchfalz:** neues Abnahmekriterium „Oberfläche“ 7 (Abschnitt 4).
- **Kontor:** Die Farbigkeit bleibt („Es ist nichts gegen Farbe einzuwenden.“).
- **Nachtrag (2026-11-14, nach den Abschlussfotos, umgesetzt 2026-11-15):** Das Kontor ist nach rechts ein Panorama mit Bauwinkel, der Bautisch steht dort groß an der Wand (`0557bfe`, Verfahren `umzeichnen.py anbauen` im [README der Raum-Pipeline](../../werkzeuge/raeume/README.md)); das Labor ist so farbig wie Kontor und Stall (`2f8b368`), neues Kriterium „Räume“ 8.
- **Nachtrag (2026-11-14, nach den ersten Abschlussfotos, in Arbeit):** Daumenregister kürzer, mit Symbolen statt Text; der Graskranz der Gebäude auf der Übersicht gepflegter. Die Abschlussfotos entstehen danach.
- **Briefpapier nach dem Ton des Briefs** (Auftraggeber: „Ja, passendes Briefpapier gefällt mir.“): Der Kern gibt Briefen ein optionales Feld `ton` (`amtlich`: Sie, Verband, Bescheide; `alltag`: du, Einladungen, Halter, Stallbursche, Geschäftspost; ohne Feld gilt `alltag`). Amtliche Briefe stehen auf förmlichem Briefpapier mit Briefkopf des Absenders (Wappen oder Siegel, gesetzte Kopfzeile), Alltagspost auf schlichtem Papier ohne Kopf; Urkunden und Ehrungen bleiben das Urkundenblatt. Die Regel zur Lineatur gilt auch hier.

Regeln für die Umsetzung:

- Text ist echtes HTML. Generiert werden nur Papier, Einband, Etiketten, Stempel, Siegel und Mauszeiger (`texturen_erzeugen.py` mit Prompts und Seeds). Die Texturen der Probe sind Arbeitsgröße; für die App entstehen sie in höherer Auflösung neu.
- Kontrast messen, nicht schätzen (Tabelle im README der Proben). Lesbarkeit geht vor Thema: Wo die Lineatur des Buchs den Text stört, weicht die Lineatur.
- Geprobt ist nur der Steckbrief. Vor dem Umbau der ganzen Oberfläche je Fensterart eine Probe bauen und dem Auftraggeber zeigen: Blatt (Liste, Formular, schmales Fenster), Pergament (Urkunde, Brief), Dialog mit Porträt, lange Tabelle, die Übersicht; dazu die Zustände Schweben, Fokus, gesperrt und die Einstellung „große Schrift“.
- Die Textregeln aus [texte-und-hilfen.md](../oberflaeche/texte-und-hilfen.md) (kurze Texte, Info-Zeichen) bleiben unverändert.

## 6. Bekannte Fallen

- **Seed 1 ist beim Umzeichnen eine Niete** (Original mit Flecken), bei Außenbildern auch Seed 2. Seeds ab 3 nehmen, immer mehrere erzeugen. Diese Nieten sind deckungsgleich und fallen nur am Anteil dunkler Pixel auf.
- **Der Stil-Satz der Papierbühne taugt nur für Innenräume.** Bei Außenbildern, Übersicht und Sprites zeichnet das Modell die Bühne wörtlich (Papierbogen mit Rand, weißer Schnittrand, gemalter Schatten). Dort nur das Druckbild mit benannten Farben verwenden.
- **Benannte Farben ziehen im Innenraum Inhalte:** Im Labor erschienen Bäume in den Fenstern, „the rug in deep red“ legte rote Läufer unter die Tische. „pale washes“ allein gibt dagegen fast farblose Zeichnungen (so wurden Labor und Box mit Fassung `a` grau). Farben der Dinge benennen, nicht die der Fenster (Fassung `farbig`), und `pruefen.py --farbigkeit` laufen lassen.
- **`--hell` entsättigt die Vorlage** zur Hälfte; das Modell übernimmt die halbe Farbe. Für Innenräume `--licht` (nur Papierweiß).
- **Wörter ziehen Inhalte.** „two arches“ gab dem Lindwurm vier Beine, „about the size of a pony“ machte aus dem Drachen ein Pferd, „view through a window“ malt einen Fensterrahmen. Form beschreiben, nicht vergleichen („undulating in two humps like a sea serpent“ gelang).
- **Weiße Schnittkanten** verschwinden nur, wenn der Satz sie ausdrücklich ausschließt („without any white border, white outline or sticker edge“). In der Übersicht zeichnet das Modell sie trotzdem um Gebäude.
- **Das Modell behält die weiche Schattierung** der Vorlage. Für Teile muss sie herausgerechnet werden (`teile_umzeichnen.py`, `--flach`), sonst bleibt die Lasur flau.
- **Turbo genügt.** Das Basismodell brauchte dreimal so lang und traf den Stil nicht besser.
- **Strecken, nicht zuschneiden:** Umgezeichnete Bilder auf die Größe der Vorlage strecken, sonst passen die Anker nicht.
- **`app_liefern.py` nur mit `--nur=…`** aufrufen; ohne kodiert es alle App-Bilder neu.
- **Text im Bild** schreibt das Modell unzuverlässig. Schilder und Beschriftungen leer lassen und in der App setzen.
- **Der Lindwurm fliegt nicht:** Auch in der Flugpose kriecht er am Boden. Das ist so gewollt.
- **Andere Agenten arbeiten im selben Arbeitsbaum.** Nur eigene Dateien committen; fremde offene Änderungen nicht anfassen.

## 7. Offen und Rückfragen

Rückfragen an den Auftraggeber, in der Reihenfolge, in der sie die Arbeit aufhalten:

1. ~~Mauszeiger und Abdunkeln~~ und ~~Proben je Fensterart~~: entschieden am 2026-11-13 (Abschnitt 5.3).
2. ~~**Alte Fassung**~~: entschieden am 2026-11-15 („die gemalte Fassung kann weg“) und umgesetzt. Die Einfärbung `gemalt` ist aus Shader, Renderer, Papierfigur, App und Demo entfernt, ebenso die Sepia-Angleichung der Sprites (`packages/app/src/stil/spiel.css`) und das ungenutzte Sprite-Blatt des Renderers. Die Bilder im Spiel sind dieselben wie vorher (Pixelvergleich). `packages/darstellung/assets/teile-gemalt/` bleibt als Vorlage für `teile_umzeichnen.py` und gelangt nicht ins Bundle.
3. ~~Musterstufe, Ei-Kontur, Durchgang zur Kinderstube, Farbigkeit des Kontors, Beschnitt der Bühne, Griffregister~~: entschieden am 2026-11-14. Musterstufe 0,6 und Ei-Kontur 30 % bleiben; die Kinderstube erreicht man durch Scrollen, ohne klickbaren Durchgang; das Kontor bleibt farbig; Bühne und Griffmulden siehe Abschnitt 5.3.

Wo die Werte stehen, falls sie sich doch ändern:

| Punkt | Ort | Bedeutung |
|---|---|---|
| Musterstufe | `packages/darstellung/src/webgl/renderer.ts:128`, `MUSTER_PAPIER = 0.6` | Stärke der zweiten Lasur auf den Turing-Mustern (0 = ohne, 1 = kräftig) |
| Ei-Kontur | `prototypen/spikes/papierdrache/ei_kontur.py:53`, Vorgabe von `--anteil` (0,3) | Anteil der Dunkelheit, auf den die Tintenkontur des Eis gesenkt wird; ändern heißt neu rechnen: `python3 -I prototypen/spikes/papierdrache/ei_kontur.py --anteil=0.2 --liefern` |
| Passung der Bühne | `packages/app/src/lib/komponenten/buehnenpassung.ts` (`buehnePassen`), Raumdaten `seitenreserve` | kein Beschnitt mehr (umgesetzt); breite Formate zeigen die Seitenreserve |
| Füllung neben der Bühne | `packages/app/src/stil/spiel.css`, `--buehnenfuellung` | Rankenornament (gewählt, `src/stil/papier/fuellung-ornament.webp`) |
| Raumtitel der Übersicht | `packages/app/src/raeume/daten/hof.ts`, `titelBreite: 290`, `titelMitte: 788` | längere Gestütsnamen brechen um, statt Gebäude zu überdecken |

Offen, ohne dass es eine Entscheidung braucht (steht auch in den [Beobachtungen](../beobachtungen/README.md)):

- Zwischen Stand- und Flugfigur gibt es keinen Übergang (Abheben, Landen); die Bühne wechselt die Figur.
- ~~Die Boxtür-Pose bleibt vorerst ein gerendertes Standbild.~~ Erledigt mit „Einheitliche Drachen“ (E5/E6): Boxtür, Porträt und alle festen Bilder sind Schnappschüsse der Figur ([ADR 0015](../entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md), Punkt 8).
- Beim Fressen knickt der kurze Hals des Schlüpflings stark; im Liegen überkreuzen sich Beine; der schlängelnde Lindwurm taucht leicht in den Boden.
- Die Maßstabs-Durchsicht stützt sich auf einen gemessenen Horizont nur im Stall 3; in Kontor, Händlerhof, Stadt und Bruthaus stehen Spannen. Beim Neuaufbau mit `werkzeuge/raeume/massstab.py` nachmessen.
- Wunsch des Auftraggebers vom 2026-11-14: ein Kiefergelenk an den Drachenköpfen, damit Drachen beim Fressen und Feuerspucken den Mund öffnen. Nach dem [Spike](../../prototypen/spikes/kiefergelenk/README.md) am 2026-11-15 für alle Kopfformen umgesetzt ([Werkzeuge](../../werkzeuge/teile/README.md), [Roadmap](../roadmap.md)).

## 8. Wo was steht

| Thema | Ort |
|---|---|
| Entscheidung | [ADR 0015](../entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md) |
| Wie es dazu kam (Runden, verworfene Kandidaten) | [stil-kandidaten.md](stil-kandidaten.md) |
| Prompt-Bausteine, Probebilder erzeugen | [werkzeuge/stile/README.md](../../werkzeuge/stile/README.md) |
| Bildmodell und Server | [werkzeuge/comfyui/README.md](../../werkzeuge/comfyui/README.md) |
| Raum-Pipeline | [werkzeuge/raeume/README.md](../../werkzeuge/raeume/README.md) |
| Räume in der App (Manifest, Anker, Masken, Prüfen) | [packages/app/src/raeume/README.md](../../packages/app/src/raeume/README.md) |
| Gliederfigur, Bühne, Aufnahmen | [Spike Papierdrache](../../prototypen/spikes/papierdrache/README.md) |
| Offene Punkte | [Beobachtungen](../beobachtungen/README.md) |
