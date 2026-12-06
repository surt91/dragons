# Bildlisten Trophäenzimmer und Kontor

Malvorgaben mit Maßen für die gemalten Räume (aus den Beobachtungen übernommen, 2026-12-06). Beide sind gemalt und abgenommen; die Listen bleiben als Nachschlagewerk für ein späteres Neumalen.

## Bildliste Trophäenzimmer (ADR 0026)

Für den zweiten Schritt (Malen über den lokalen Bildserver). Geometrie: `werkzeuge/raeume/layout.py` `TROPHAEENZIMMER` = `packages/app/src/raeume/daten/trophaeenzimmer.ts` (Test gleicht ab); Vorlagen: `skizzen.py` `trophaeenzimmer-<abschnitt>-<stufe>`; gemalt mit `werkzeuge/raeume/abschnitte.py` (2026-11-17). Alle Angaben in Bühnenpixeln, x relativ zum linken Rand des Abschnitts, Höhe immer 900.

**Für alle zwölf Bilder gilt:**
- **Schlüssel** `trophaeenzimmer/<abschnitt>-<stufe>`, Abschnitte `eingang` (1000 × 900), `ehrenhalle` (1000 × 900), `vitrine` (800 × 900), `erinnerungen` (1000 × 900), Stufe 1–3 (Kontor-Stufe). Frontale Ansicht wie eine Theaterbühne, Menschenmaß (Weltmaßstab 1,0), warmes Kerzenlicht.
- **Anschluss an jeder Abschnittsgrenze** (links und rechts, auch am Raumende – dort wird später angebaut): Unterkante der Deckenleiste bei y 46 (Goldkranz bis 56), Oberkante der Täfelung bei y 520 (vergoldete Leiste 516–528), Fußleiste (Übergang Wand – Dielen) bei y 790, Dielen bis 900, Dielenfugen waagrecht. Je Rand **60 px neutrale Wand**: nur Tapete, Täfelung, Dielen, kein Möbel, kein Leuchter, kein Lichtkegel, kein Schatten, kein Pilaster. Tapetenmuster und Täfelungsfelder so, dass zwei Abschnitte derselben Stufe ohne sichtbare Kante nebeneinander stehen (Muster gleichmäßig, Licht an den Rändern gleich hell).
- **Ausdrücklich nicht im Bild:** keine leeren Rahmen, keine Haken, keine hellen oder verblassten Stellen an der Tapete, keine Sockel- oder Feldmarken, keine Trophäen, Pokale, Fundstücke, Bilder, Urkunden, Bücher, Kerzenhalter auf Möbeln, keine Menschen, Tiere, Schrift oder Zahlen. Wand, Schrank, Vitrine und Podeste sehen leer einfach leer aus.
- **Ebenen, die die App darübersetzt:** Trophäen und Fundstücke (`stueckMass`), Rahmen der Erinnerungswand (gemalter Rahmen `requisiten/bilderrahmen`, 120 × 148), Wandstücke (Meisterurkunde), Zieh- und Zeige-Indikatoren.
- **Stimmung je Stufe** (Rot ist der Ausgangston; das tiefe Rot gefällt dem Auftraggeber; jede Stufe darf anders aussehen, auch mit anderer Tapete, und wird epischer – schon Stufe 1 hat „Grund-Epicness“): **Stufe 1** weinrote Damasttapete, Nussbaumtäfelung, vergoldete Leisten, ein Kronleuchter bzw. Wandleuchter je Abschnitt, Dielen honigfarben; **Stufe 2** tieferes Rot, vergoldete Pilaster je 70–90 px innerhalb der neutralen Ränder, ein Fries unter der Decke (y 76–82), reichere Leuchter, Teppichläufer in der Ehrenhalle; **Stufe 3** sehr tiefes Rot bis Purpur mit Goldmuster, Kassettendecke (y 0–46) mit Gold, Pilaster mit Kapitellen, große Kronleuchter, Marmorsockel unter den Podesten. Die Linien des Anschlusses bleiben in allen Stufen gleich.
- **Licht:** Leuchter nur innerhalb der Abschnitte, nicht in den Rändern; Lichtkegel enden vor den Rändern.

**Eingang** (`eingang-<stufe>`):
- Tür zurück ins Kontor, Rechteck x 60–240, y 230–800 (Rahmen 22 px darum), links an der Wand. Die linke neutrale Randzone (0–60) bleibt frei; der Türrahmen darf bis 38 reichen – zur Abnahme, sonst Tür um 25 px nach rechts.
- **Pokalschrank** (offen, ohne Türen, Rückwand dunkel), Raster mittig bei x 620, Unterkante des untersten Fachs y 740; Zelle 100 px breit, Fach 130 px hoch, **oberstes Fach 260 px hoch** (doppelt). Stufe 1: Raster x 420–820, y 350–740 (Fächer 350–610 hoch, 610–740); Stufe 2: x 420–820, y 220–740 (220–480, 480–610, 610–740); Stufe 3: x 370–870, y 90–740 (90–350, 350–480, 480–610, 610–740). **Fachböden mit der Oberkante 8 px über der Unterkante jedes Fachs** (dort stehen die Pokale: y 602, 732 … je Fach), Böden über die ganze Breite, keine Zwischenwände. Korpus 22 px um das Raster, Gesims darüber (in Stufe 3 reicht es bis an die Deckenleiste), Sockel bis zur Fußleiste, Füße auf den Dielen bei y ≈ 794.

**Ehrenhalle** (`ehrenhalle-<stufe>`):
- **Podeste** (Säulenstümpfe oder Postamente, dunkles Holz oder Marmor), Breite 170, Oberkante (Standfläche) y 580, Fuß auf den Dielen y 820 (vor der Wand stehend). Mitten je Stufe: Stufe 1 x 500; Stufe 2 x 400 und 600; Stufe 3 x 400, 600, 170, 830. Die Standfläche ist eben und leer; ein Stück bis 244 px hoch und 184 px breit steht darauf.
- **Wandstück** (Meisterurkunde, als Ebene): Platz mittig x 500, Unterkante y 330, 170 hoch – die Wand dort ist leer, ohne Haken und helle Stelle.

**Vitrine** (`vitrine-<stufe>`):
- Glasvitrine auf einem Untergestell, Raster mittig x 400, Unterkante y 700, Feld 80 × 80: Stufe 1 x 240–560, y 540–700; Stufe 2 x 200–600, y 460–700; Stufe 3 x 160–640, y 380–700. Innen **eine leicht geneigte Ablage mit Samt** (tiefblau), auf der die Stücke liegen (Fußpunkt jedes Stücks 8 px über der Unterkante seiner Felder); keine Fächer, keine Halter, keine Glasböden. Rahmen 20 px um das Raster, Gestell mit Beinen bis auf die Dielen (y ≈ 810).

**Erinnerungen** (`erinnerungen-<stufe>`):
- **Erinnerungswand:** freie Tapete; die Rahmen hängen als Ebene in zwei Reihen mittig bei x 340, Unterkanten y 265 (obere Reihe) und 440 (untere), Abstand 140; Stufe 1 vier, Stufe 2 sechs, Stufe 3 acht Plätze (x 70–610 in Stufe 3). **Keine** Rahmen, Haken oder Stellen malen.
- **Schubladenschrank** flach, dunkles Holz, x 80–580, Platte y 600, Füße y 800, Platte leer.
- **Truhe an der Wand** (gewölbter Deckel, Messingbänder), x 660–880, y 690–810, Rückseite an der Täfelung, auf den Dielen stehend, nicht frei im Raum.
- Rechte Randzone 940–1000 frei (dort schließt ein späterer Anbau an).

## Bildliste Kontor mit Arbeitswand (ADR 0030)

Für den zweiten Schritt (Malen über den lokalen Bildserver). Geometrie: `werkzeuge/raeume/layout.py` `KONTOR_ARBEITSWAND` = `ARBEITSWAND`, `ZETTEL` in `packages/app/src/raeume/daten/kontor.ts` (Test `test/raeume.test.ts`). Bühnen-x im Kern; im Bild liegt der Kern um die Seitenreserve **+344** nach rechts (Bild 2844 × 900, `seitenreserve: { links: 344, rechts: 0 }`). Je Stufe ist alles um den Versatz des früheren Schranks verschoben: Stufe 1 ±0, Stufe 2 −3, Stufe 3 +2.

**Drei Bilder** `kontor/kontor-1` (Stube), `kontor/kontor-2` (Arbeitszimmer), `kontor/kontor-3` (Bibliothek), je 2844 × 900, Weltmaßstab 0,78 (Täfelung 0,9 m = 225 px an der Rückwand):
- **Was verschwindet:** der offene Schrank mit Fächern und Unterschrank, Kern x ≈ 1306–1572, y ≈ 96–722 (Bild x ≈ 1650–1916). Sonst bleibt das Bild unverändert – am besten als Bearbeitung nur dieses Fensters (Bild x ≈ 1630–1930, y 90–735) im gelieferten Bild.
- **Pinnwand** (leer): Korkfläche im schlichten Holzrahmen an der Wand, Rahmen außen Kern x 1318–1554, y 112–410 (≈ 0,95 × 1,2 m), Kork innen etwa 12 px vom Rahmen. **Ohne eingemalte Zettel, Nadeln, Bilder oder Schrift** – die Zettel setzt die App an sieben Plätzen (Fuß unten Mitte): (1376, 190), (1440, 196), (1502, 186), (1366, 288), (1432, 294), (1498, 284), (1440, 386). Der Kork soll dort ruhig und gleichmäßig sein (keine Löcher oder Flecken, die wie Zettel wirken).
- **Aktenschrank** darunter: Holz, drei oder vier Schubladen mit Messinggriffen und leeren Schildchen (ohne Schrift), Korpus Kern x 1336–1536, Oberkante y ≈ 432, Füße auf dem Boden bei y ≈ 722 (vor der Fußleiste, wie der frühere Schrank). Je Stufe darf er reicher werden (Stufe 3 dunkles Holz mit Profil, passend zu den Bibliotheksregalen).
- **Wand dahinter** wie neben dem Schrank: Putz bis zur Täfelung (Oberkante y ≈ 465), Täfelung bis zur Fußleiste (y ≈ 655–695), Dielen davor. Der Balken über dem Schrank (Kern x ≈ 1506–1536, oben) bleibt.
- **Anschluss:** Das Kontor ist ein Panorama; der Bauwinkel rechts wurde als Anbau gemalt (`umzeichnen.py` `ANBAU`, Schnitt bei Kern x 1600 = Bild x 1944, weiche Naht 40 px links davon, also Kern x 1560–1600). Die Arbeitswand bleibt links dieser Naht (bis 1554); was rechts von Kern x 1560 liegt (Bauwinkel, Pläne, Lampe), bleibt Pixel für Pixel. Linker Rand der Bearbeitung (Kern x ≈ 1286, zwischen grüner Tafel und Schrank) und die Linien der Täfelung, Fußleiste und Dielen laufen waagrecht und auf derselben Höhe durch. Prüfen: Differenz des neuen Bilds gegen das gelieferte außerhalb des Fensters ≈ 0; am Bild die Ränder des Fensters ansehen (die Prüfung „Nähte der Hintergrundkacheln“ und `pruefen.py --naehte` gelten für Räume aus Kacheln, das Kontor ist ein Bild je Stufe). Stufe 2 und 3 sind Bearbeitungen von Stufe 1 mit eigenen Möbeln (Anker je Stufe um wenige Pixel verschoben) – die Arbeitswand je Stufe an ihrem Versatz.
- **Erledigt (2026-11-17):** gemalt mit `werkzeuge/raeume/umbau.py`, Skizze und Zettel-Skizzen gelöscht. Die alten In-situ-Aufträge des Kontors in `insitu.py` (Post, Zuchtbuch, Abreißkalender, Handbuch) gelten für die neuen Bilder nicht ohne Prüfung; die Plakette ist ein Schaustück. Die alte Raumbeschreibung `RAEUME["kontor"]` in `raeume.py` (Pokalschrank, Rosettenwand, Weltmaßstab 1,27) ist überholt und kein Vorbild.

**Zettel** als kleine gemalte Teile (Sprites mit Alpha, Fuß unten Mitte, ohne Schatten-Ebene; doppelt so groß liefern), ohne lesbaren Text – nur Linien bzw. Spalten als Andeutung:
- `kontor/zettel-zettel` **40 × 52**: Notizzettel, leicht gewellt, mit Messing-Reißzwecke oben in der Mitte (gemalt bei 7 % der Bildhöhe).
- `kontor/zettel-ausschnitt` **56 × 38**: Zeitungsausschnitt, grauliches Papier, unregelmäßig ausgeschnitten, eine dunkle Schlagzeilen-Zeile und Spalten, Reißzwecke bei 12 % der Höhe.
- `kontor/zettel-brief` **46 × 60**: aufgefalteter Brief bzw. Auftrag mit rotem Siegel unten, Reißzwecke bei 3 % der Höhe (am oberen Rand).
- `kontor/nadel-neu` **10 × 10**: rote Reißzwecke (Kopf), die die App über die Messingnadel eines neuen Zettels setzt. Die Höhe der Nadel je Form steht in `ZETTEL.<form>.nadel`; ändert sie sich beim Malen, dort nachtragen.
