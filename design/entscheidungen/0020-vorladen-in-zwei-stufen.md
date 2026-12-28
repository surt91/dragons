# 0020 – Vorladen in zwei Stufen mit Ladebildschirm

- Status: angenommen (Inhalt vom Auftraggeber am 2026-11-15 als plausibel angenommen)
- Datum: 2026-11-15
- Betrifft: `packages/app` (`src/lib/vorladen/`, `index.html`, `stil/ladebildschirm.css`, `vite.config.ts`), `packages/darstellung` (`TEIL_DATEIEN`), Prüfwerkzeuge (`werkzeuge/cdp.mjs`)

## Kontext

Das Spiel soll statisch ausgeliefert werden (GitHub Pages, Unterpfad). Bisher lud die App Schriften, Texturen, Raumbilder und Teile erst, wenn sie gebraucht wurden: Räume erschienen leer und füllten sich, Text stand kurz in Ersatzschrift (auch auf der Leinwand der Minispiele), Drachen erschienen erst, wenn der Renderer alle Teile hatte. Der Auftraggeber wünscht ein Vorladen mit einem Ladebalken, auf dem ein Drache fliegt.

Der Renderer der Darstellung lädt beim Erzeugen alle Dateien der Teile auf einmal und zeichnet vorher keinen Drachen. Die Teile sind der größte Brocken der ersten Szene, die Raumbilder zusammen der größte des ganzen Spiels.

## Entscheidung

1. **Zwei Stufen, aus den Katalogen abgeleitet.** Stufe 1 hält den Start auf: Schriften (`document.fonts`), Oberflächen-Texturen und Zeiger (Dateien in `stil/`), die Bilder der Szene, die die Adresse zeigt (`szeneFuer` mit dem Spielstand), alle Dateien der Teile (`TEIL_DATEIEN`) und zuletzt der Renderer. Stufe 2 läuft nach dem Start im Hintergrund mit niedriger Priorität: zuerst die übrigen Räume mit dem jetzigen Stand, dann dieselben Räume in der nächsten Jahreszeit, dann der Rest des Raum-Manifests. Keine Liste wird von Hand gepflegt; ein Test sichert, dass jedes Raumbild und jede Datei der Teile in genau einer Stufe steht.
2. *Abgelöst durch den Nachtrag „Laden nach Bedarf und WebP“.* **Alle Teile in Stufe 1.** Weil der Renderer sie alle braucht, gibt es keine Teilmenge, die „fast überall“ reicht. Die Grenze kostet auf einer mittleren Leitung einige Sekunden; der Hebel dagegen liegt bei den Teilen selbst ([Beobachtungen, Archiv](../beobachtungen/archiv/2026-11.md)).
3. **Laden über dieselben Wege wie später.** Bilder lädt ein `Image` mit derselben CORS-Art wie ihr späterer Nutzer, Bilder der ersten Szene und der nächsten Räume werden dekodiert. Vites Dateinamen mit Hash und der HTTP-Cache verhindern doppeltes Laden.
4. **Ladebalken nach Bytes.** Der Build schreibt die Größe jeder ausgelieferten Datei in `index.html`; in der Entwicklung zählt jede Datei gleich.
5. **Ladebildschirm im Dokument.** Er steht in `index.html` als Papierstreifen mit einem Scherenschnitt-Drachen aus Inline-SVG und braucht keine Bilddatei, damit er vor jedem Asset da ist. Er erscheint erst nach kurzer Verzögerung (kein Aufblitzen aus dem Cache), bleibt dann eine Mindestdauer und blendet weich aus. Bei wenig Bewegung zeigt nur die Lage den Fortschritt.
6. **Fehler.** Scheitert etwas aus Stufe 1, bleibt eine Meldung mit „Erneut versuchen“ stehen; der neue Versuch lädt nur, was fehlte. Fehler in Stufe 2 meldet nur die Konsole, der Raum lädt dann wie bisher bei Bedarf.
7. **Haken für Prüfwerkzeuge:** `data-vorladen` an `<html>`; `cdp.mjs` wartet beim Öffnen einer Seite darauf.

## Konsequenzen

- Der erste Raum erscheint vollständig, mit Schrift und Drachen; Raumwechsel nach Stufe 2 brauchen kein Netz mehr.
- Der Start wartet auf die Teile, auch wenn die erste Szene keinen Drachen zeigt.
- Ein neuer Raum, eine neue Jahreszeit oder ein neues Teil kommt ohne Eingriff ins Vorladen; ein neuer Weg, Bilder zu zeigen, der nicht über das Raum-Manifest läuft, muss in `quellen.ts` nachgetragen werden.
- Die Papierfigur des Renderers ersetzt den Scherenschnitt nicht: Sie steht erst ganz am Ende bereit, ein Wechsel dort wäre ein Sprung.

## Nachtrag 2026-11-15: Laden nach Bedarf und WebP

Messung vorher (Build, frischer Profilordner, Chromium mit Netzdrosselung): Stufe 1 überträgt 11,1 MB, davon 7,6 MB Teile; bis zum Start vergehen bei 4 Mbit/s 23 s.

1. **Der Renderer lädt Teile nach Bedarf.** `DrachenRenderer.erzeugen()` lädt weiter alle Teile (Demos, Werkzeuge), der gemeinsame Renderer (`standardRenderer()`) keine. Wer zeichnet, lädt vorher `laden(teilDateienFuer(aussehen))` bzw. `teilDateienFuerEi`; jede Datei kommt einmal, auch bei gleichzeitigen Anfragen. Fehlt beim Zeichnen eine Textur, wirft der Renderer, statt ein halbes Bild zu liefern.
2. **Gruppen aus dem Teile-Verzeichnis.** Ein Kopf ist eine Ladegruppe mit geschlossenem Auge und allen Bildern seines Kiefergelenks, jedes andere Teil eine Datei (`TEIL_GRUPPEN`, abgeleitet aus dem Manifest). Welche Teile ein Drache braucht, steht in seinem Zeichenplan; die Texturwahl ist eine reine Funktion, die Renderer und Bedarf teilen. Ein Eigenschaftstest prüft über alle Arten, Gründer, Mischlinge, Posen, Boxtür, offenes Maul und Papierfigur, dass nichts fehlt.
3. **Stufe 1 nimmt die Teile des Stands**: aller Drachen und Eier im Spielstand und aller Figuren der ersten Szene. Die übrigen Teile laden in Stufe 2 gleich nach den Räumen des jetzigen Stands, die Drachen des Händlers zuerst. Das Vorladen holt Teile über den Renderer; eine Datei, die ein Bild schon während Stufe 2 braucht, lädt so nicht doppelt.
4. **Fehlende Teile: kurz warten, dann ganz.** Jedes Drachen- und Eibild der App (Raumfigur, Bewegung, Porträt, Boxtür, Bilder in Fenstern, Minispiele) wartet vor dem Zeichnen auf seine Teile. Bis dahin gilt, was ohnehin gilt, während der Renderer arbeitet: Fenster zeigen ihren Platzhalter („wird gemalt …“, leeres Medaillon), auf der Bühne erscheint der Drache, sobald er fertig ist. Kein halber Drache, kein Fehler.
5. **Teile als verlustfreies WebP.** `werkzeuge/teile/teile_webp.py` legt neben jede PNG eine bitgleiche WebP (`exact=True`: der Grauwert unter durchsichtigen Pixeln bleibt); ausgeliefert wird nur sie. Die PNG bleibt Quelle, weil alle Werkzeuge sie lesen und schreiben. Ein Test vergleicht den Hash jeder PNG mit dem, aus dem ihre WebP entstand.

Messung nachher (gleiches Verfahren; Rohwerte lokal unter `packages/app/screenshots/abnahme/2026-11-15-laden-nach-bedarf/`):

| Stand | Leitung | Stufe 1 vorher / nachher | Start vorher / nachher | Stufe 2 fertig vorher / nachher |
|---|---|---|---|---|
| frischer Start (Funkendrachen) | ungedrosselt | 11,1 / 5,8 MB | 0,6 / 0,5 s | 1,0 / 1,1 s |
| | 16 Mbit/s | | 6,1 / 3,3 s | 15,6 / 15,1 s |
| | 4 Mbit/s | | 22,7 / 12,0 s | 50,0 / 47,2 s |
| Vorführstand `lindwurm` (vier Kopfformen) | ungedrosselt | 11,1 / 8,6 MB | 2,3 / 2,4 s | 3,4 / 3,5 s |
| | 16 Mbit/s | | 7,8 / 6,4 s | 17,2 / 16,3 s |
| | 4 Mbit/s | | 24,6 / 19,3 s | 51,8 / 48,8 s |

Die Teile in Stufe 1 schrumpfen beim frischen Start von 7,6 auf 2,3 MB; über beide Stufen spart WebP 1,4 MB. Keine Datei kam doppelt. Mit WebP zeichnet der Renderer pixelgleich (26 Bilder: alle Arten in vier Posen und mit offenem Maul, dazu ein Ei; die Ruhe-Messung von `demo/kiefer.html?nur=ruhe` liefert dieselben Werte). Ein Wechsel zum Händlerhof gleich nach dem Start (4 Mbit/s, Stufe 2 noch nicht begonnen) zeigt die vier Drachen fremder Arten nach knapp 5 s, vorher nach gut 4 s; die Zeit geht in beiden Fällen vor allem ans Zeichnen.

Konsequenzen: Der Start hängt nur noch an den Teilen, die der Stand zeigt; ein Stand mit allen Arten gewinnt vor allem durch WebP. Kommt ein Drache einer neuen Art, bevor Stufe 2 seine Teile hatte, erscheint er einige Sekunden später ([Beobachtungen](../beobachtungen/drachen-darstellung.md#laden-und-liefern-der-teile)). Die Teile liegen als PNG und als WebP im Repository.

## Nachtrag 2026-11-16: ohne WebGL und bei Verlust des Kontexts

Fehlt WebGL, endet das Vorladen wie sonst (`data-vorladen`: `bereit`, dann `fertig`), nicht mit `fehler`: Ohne Grafik ist das Spiel bedienbar, nur Drachen und Eier fehlen. Der Posten des Renderers meldet den Fehler in der Konsole, Teile laden dann nur in den Cache des Browsers. Was der Spieler sieht, sagt die App selbst (Grafikhinweis mit „Erneut versuchen“, `lib/grafik.ts`). Ist der Kontext beim Start gerade verloren, wartet der Posten höchstens die Frist der Darstellung (`KONTEXT_FRIST_MS`). Geprüft in `pruefung/grafik-ohne-webgl.pw.ts`.


## Nachtrag 2026-11-17: Texturen der Briefe in Stufe 2

Entscheidung des Auftraggebers vom 2026-11-17 nach der Leistungsmessung vom 2026-11-16: Oberflächen-Texturen, die der erste Bildschirm nicht zeigt, halten den Start nicht mehr auf. Das ändert Entscheidung 1 („Oberflächen-Texturen in Stufe 1“) für diese Dateien.

1. **Was verschoben ist:** die Papiertexturen in `PAPIER_SPAETER` (`lib/vorladen/quellen.ts`): Siegel rot und gold (nur auf Briefen und Urkunden: `Siegel.svelte`, Fuß der Alltagspost), Stempel und Buch (nennt derzeit kein Stilblatt). Zusammen 0,57 MB. Sie laden als Erstes in Stufe 2 und werden dekodiert.
2. **Was bleibt:** alles, was Ladebildschirm, Einstieg, Plan der Jahreszeit, Räume und Leiste zeigen – Marmor und Leinen (Leiste, Buch-Fenster), Ornament (Bühnenfüllung), Pergament und Blatt (Fenster), die Etiketten (Knöpfe, Schilder) und alle Zeiger. Der Ladebildschirm selbst braucht keine Datei.
3. **Abwägung:** Ein Brief, der in der ersten Sekunde nach dem Start aufgeht, bevor Stufe 2 die Siegel hat, zeigt sein Siegel einen Augenblick später. Im Spiel kommt der erste Brief erst nach Einstieg, Plan und „Weiter“. Ein Test sichert, dass jeder Name der Liste eine Datei ist, keine davon in Stufe 1 steht und Stufe 2 mit ihnen beginnt.
4. Die in der Messung genannte Textur „Spaten“ gibt es in `stil/` nicht; im Netzprotokoll des Starts steht keine.

Messung (Profil-Build, Szene `kaltstart` mit `--leitung 4`, je 5 Läufe abwechselnd, lokal bei Last 12–17 auf 16 Kernen, Grafikkarte):

| | vorher | nachher |
|---|---|---|
| Stufe 1 | 5,9 MB | 5,3 MB |
| bedienbar (`data-vorladen=bereit`), 4 Mbit/s | 12,5 s (12,2–12,8) | 11,5 s (11,1–11,8) |
| Stufe 2 fertig, 4 Mbit/s | 54,1 s | 54,6 s |

## Nachtrag 2026-12-10: Teile des Stands in Stufe 2

Stufe 1 nimmt nur noch die Teile, die die Figuren der ersten Szene brauchen (was sie zeigt, folgt aus dem Spielstand); die Teile der übrigen Drachen und Eier des Stands laden zu Beginn von Stufe 2 gleich nach den späten Texturen, vor den Räumen. Das ändert Punkt 3 des Nachtrags „Laden nach Bedarf und WebP“. Beim frischen Start zeigt der erste Bildschirm (Hof, Einstieg, Plan der Jahreszeit) keinen Drachen: Stufe 1 schrumpft um gut 2 MB, bedienbar bei 4 Mbit/s gut 40 % früher, der Hof sieht gleich aus. Ein Fenster mit Drachen, das gleich nach dem Start aufgeht, wartet wie unter Punkt 4 beschrieben kurz auf seine Teile. Zahlen: [Technik-Hinweise](../beobachtungen/technik-hinweise.md). Ein Test sichert, dass die Teile des Stands Stufe 2 nach den späten Texturen eröffnen.

## Nachtrag 2026-12-28: nur, was die Bühne zeigt

Auf scharfen Bildschirmen (`scharfeBildUrl`) lädt Stufe 2 für die Räume des jetzigen Stands und der nächsten Jahreszeit die 2×-Hintergründe, die die Bühne dort zeigt. Einfache Hintergründe mit einer 2×-Fassung lädt sie dort gar nicht, die übrigen 2×-Fassungen erst beim Betreten. Bedarfsbilder (`vorladen: 'bedarf'`) bleiben auch dann draußen, wenn sie zur Szene eines Raums gehören. Tests sichern beides und begrenzen die Menge beider Stufen.

## Nachtrag 2026-12-28: Vorladen nach dem Spielstand statt auf Vorrat

Die Punkte 1 bis 3 hat der Auftraggeber am 2026-12-28 entschieden, 4 und 5 folgen aus der Umsetzung. Der Nachtrag ersetzt in Entscheidung 1 „dann der Rest des Raum-Manifests“ und den zweiten Satz des Nachtrags „nur, was die Bühne zeigt“.

1. **Stufe 2 lädt, was der Stand zeigt:** die Räume, die es schon gibt, und die Drachenteile. Andere Baustufen, Trophäen und Bilder der Fenster lädt sie nicht mehr.
2. **Die nächste Jahreszeit** kommt dazu, sobald sie höchstens `VORLAUF_WOCHEN` entfernt ist.
3. **Nach dem Start folgt der Bildvorrat dem Stand** (`lib/vorladen/bildvorrat.svelte.ts`): Neue Geräte, Pokale und Stufen laden, sobald der Stand sie hat. Der Bauplan lädt die Räume der nächsten Stufe schon beim Lesen, weil ein Ausbau sofort steht.
4. **Die Sonderregel für sparsame Leitungen entfällt.** Alle Browser laden jetzt so wenig wie vorher nur Chromium auf langsamer Leitung.
5. **Keine Platzhalterbilder.** Fehlt der Hintergrund eines Raums, hält die Raumblende mit ihrem Ladehinweis, wie sie es für die Drachen tut; vorher stand so lange der vorige Raum da. Fenster behalten Rahmen und Platz ihrer Bilder, das Bild erscheint darin.

| Stufe 2, neues Spiel | vorher | nachher |
|---|---|---|
| gewöhnlicher Bildschirm | 36 MB | 11 MB |
| scharfer Bildschirm | 40 MB | 20 MB |

Der Preis: Ein Fenster zeigt seine Bilder beim ersten Öffnen einen Augenblick später, und wer die Verbindung verliert, sieht noch nicht geladene Bilder nicht.
