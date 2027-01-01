# Entscheidungen (ADRs)

Verbindliche Designentscheidungen im Format *Architecture Decision Record*: kurz, mit Kontext, Entscheidung und Konsequenzen. Eine Entscheidung wird nicht gelöscht, sondern bei Bedarf durch eine neue ersetzt („ersetzt durch ADR NNNN“).

| Nr. | Titel | Status | Datum |
|---|---|---|---|
| [0001](0001-genetik-sichtbar-durch-geraete-und-wissenschaftler.md) | Genetik wird durch Geräte und Wissenschaftler sichtbar (ergänzt: ein Gerät pro Detail bleibt, automatische Untersuchung) | angenommen · geändert durch 0037 | 2026-11-06 |
| [0002](0002-minispiele-leistungskorridor-und-coaches.md) | Minispiele im Leistungskorridor, Coaches als Alternative (ergänzt: Stallbursche, Nennungslimit, Assistenzmodus) | angenommen; für Rennen und Zielschießen ersetzt durch 0021 · geändert durch 0021, 0046 | 2026-11-06 |
| [0003](0003-zeitmodell.md) | Zeitmodell: 24-Wochen-Jahr, ganzjährige Verpaarung (ergänzt: Zuchtreife, Legepause, Lebensdauer) | angenommen | 2026-11-06 |
| [0004](0004-technik-web-typescript.md) | Technik: Web mit TypeScript (npm-Workspace, Vite, Vitest) | angenommen | 2026-11-06 |
| [0005](0005-grafik-bemalte-teile.md) | Grafik: bemalte Teile mit prozeduraler Verformung | angenommen | 2026-11-06 |
| [0006](0006-ui-svelte.md) | UI-Framework: Svelte 5 | angenommen | 2026-11-07 |
| [0007](0007-wenige-drachen-tiefe-bindung.md) | Wenige Drachen, tiefe Bindung (ergänzt 0003) | angenommen | 2026-11-07 |
| [0008](0008-begehbares-gestuet-raumansichten.md) | Präsentation: begehbares Gestüt in Raumansichten (90er-Stil) | angenommen | 2026-11-07 |
| [0009](0009-technik-nach-neuausrichtung.md) | Technik nach der Neuausrichtung: Stack bleibt, Räume als Bühne im DOM | angenommen | 2026-11-07 |
| [0010](0010-kuenstler-bilder-zur-laufzeit.md) | Optionaler Künstler: Bilder zur Laufzeit über einen eigenen ComfyUI-Server (ergänzt 0005) | angenommen | 2026-11-07 |
| [0011](0011-zucht-mit-ertrag.md) | Zucht mit Ertrag: Idealstandard, Liga-Leiter, Anerkennung in Stufen | angenommen | 2026-11-11 |
| [0012](0012-jedes-ei-erzaehlt.md) | Jedes Ei erzählt: Schlupfbriefe, Auswahl am Ei, Rückdeckung, Kinderstube (ergänzt 0007 und 0001) | angenommen | 2026-11-11 |
| [0013](0013-zeit-im-fluss-saisonkalender-und-halte.md) | Zeit im Fluss: Saisonkalender, Halte statt Wochenritual (ergänzt 0003 und 0007) | angenommen · geändert durch 0037, 0041, 0060, 0062 | 2026-11-11 |
| [0014](0014-ein-selbst-gefuehrter-start-je-veranstaltung.md) | Ein selbst geführter Start je Veranstaltung (ergänzt 0002 und 0001) | angenommen · geändert durch 0033, 0068 | 2026-11-11 |
| [0015](0015-optik-papiertheater-in-kolorierter-federzeichnung.md) | Optik: Papiertheater in kolorierter Federzeichnung, Drachen als Gliederfiguren (ergänzt 0005 und 0008) | angenommen | 2026-11-11 |
| [0016](0016-kurze-texte-erklaerungen-bei-bedarf.md) | Kurze Texte, Erklärungen bei Bedarf über ein Info-Zeichen, Handbuch, Tutorial für 1.0 (ergänzt 0008) | angenommen | 2026-11-11 |
| [0017](0017-lindwurm-als-vierte-art.md) | Der Lindwurm als vierte Art: eine Liste der Arten, Idealstandard, seltene Art ab Ruf 25, verdeckte Flügel; Rennen als Bodenrennen in eigener Klasse (ergänzt 0011 und 0012) | angenommen · geändert durch 0037, 0044 | 2026-11-15 |
| [0018](0018-zielschiessen.md) | Zielschießen als dritte Disziplin: Zielbahnen, keine Klassen, Schießmeister, Minispiel-Abfrage im Kern (ergänzt 0002, 0013 und 0017; Wertung ergänzt durch 0021) | angenommen | 2026-11-15 |
| [0019](0019-kiefergelenk.md) | Kiefergelenk der Drachenköpfe: Teilung als Maske, Maulinneres per Inpainting, Unterkiefer als Glied der Gliederfigur (ergänzt 0015) | angenommen | 2026-11-15 |
| [0020](0020-vorladen-in-zwei-stufen.md) | Vorladen in zwei Stufen mit Ladebildschirm: aus den Katalogen abgeleitet, Scherenschnitt-Drache; Nachtrag: Teile nach Bedarf (Stufe 1 nur die des Stands) und als verlustfreies WebP | angenommen | 2026-11-15 |
| [0021](0021-anschauliche-wertung.md) | Anschauliche Wertung: Rennzeit und Schießpunkte direkt aus dem Minispiel, Richterpunkte in der Schau (ersetzt 0002 für Rennen und Zielschießen) | angenommen (Einzelheiten vorgeschlagen) · geändert durch 0044 | 2026-11-15 |
| [0022](0022-trainingsplatz-und-meistertechniken.md) | Trainingsplatz und Meistertechniken: Anlagen als Ort, Übungsläufe ohne Lohn, Meistertechniken vom Coach, Mentor (ergänzt 0013, 0014 und 0021) | angenommen als 1.0-Stand (Auftraggeber 2026-11-28; Einzelheiten vorläufig, Feinjustierung nach Spieltest offen) · geändert durch 0037, 0039, 0044, 0060 | 2026-11-15 |
| [0023](0023-trophaeenzimmer-im-kern.md) | Trophäenzimmer im Kern: Verweise statt Kopien, abgeleitetes Lager, Raster für Pokalschrank und Vitrine, kein Versionssprung (ergänzt 0007 und 0013) | angenommen (Wahlen abgenommen 2026-12-07) · geändert durch 0026, 0030, 0037, 0072 | 2026-11-16 |
| [0024](0024-schatzsuchen-proben-abenteuerbuch.md) | Schatzsuchen, Proben und Abenteuerbuch im Kern: Ketten aus Daten, Schwelle aus einem Bezugsdrachen, nichts Neues im Spielstand außer dem Gelesenen (ergänzt 0013, 0021, 0023) | angenommen (Wahlen abgenommen 2026-12-07) · geändert durch 0045 · geändert durch 0046 | 2026-11-16 |
| [0025](0025-werkbank-und-expeditionen.md) | Werkbank und Expeditionen: Rezepte als Einzelstücke, Expeditionen als Tabelleneinträge, Abwesenheit über eine Abfrage, Labor als Panorama (ergänzt 0023, 0024) | angenommen (Wahlen abgenommen 2026-12-07) · geändert durch 0037 | 2026-11-16 |
| [0026](0026-trophaeenzimmer-abschnitte-ehrenplaetze.md) | Trophäenzimmer überarbeitet: Raum aus Abschnitten, Plätze nur beim Zeigen, Ziehen im Raum mit Zeigerereignissen, Ehrenplätze, hohes oberstes Fach, Größe gehört zum Stück (ergänzt 0023) | angenommen (Wahlen abgenommen 2026-12-07) · geändert durch 0030 | 2026-11-17 |
| [0027](0027-rivalen-mit-gesichtern.md) | Rivalen mit Gesichtern: fünf Züchter, Aushängeschilder abgeleitet aus Weltsamen, Gestüt und Jahr, Bilanz abgeleitet, Briefe mit eigenem Strom; kein Ergebnis ändert sich, kein Versionssprung (ergänzt 0013, 0014) | angenommen (Wahlen abgenommen 2026-12-07) · geändert durch 0030 | 2026-11-17 |
| [0028](0028-kampf-baenderkampf.md) | Kampf: Bänderkampf mit Ansage und Kraftvorrat, Tafel der Auflösung als Kreis, Einzelkampf gegen einen Losgegner je Festtag (je Gestüt ein Kämpfer), Wertung Sieg vor Punkten in einer Zahl, leichte Blessur über `schonungsGrund`; kein Versionssprung (ergänzt 0014, 0021, 0022, 0027) | angenommen (Wahlen abgenommen 2026-12-07) · geändert durch 0033, 0037 | 2026-11-17 |
| [0029](0029-himmelsdrache-als-fuenfte-art.md) | Der Himmelsdrache als fünfte Art: selten ab Ruf 40, Idealstandard mit dem Merkmal Schillern, Artklasse mit Gastgestüten von der Wolkenterrasse, Flugrennen ohne Flügel, Zwinger Kaltfurt züchtet ihn; Kreuzungen nur per Ritual (ergänzt 0011, 0017, 0027) | angenommen (Wahlen abgenommen 2026-12-07; Spieltest Regionalliga steht aus) | 2026-11-17 |
| [0030](0030-kontor-arbeitswand-pinnwand-aktenschrank.md) | Arbeitswand im Kontor: Trophäen nur im Trophäenzimmer (keine kleine Fassung), Pinnwand als reine Abfrage mit Zetteln im Raum und Übersicht, Zeitungsausschnitte zu Rivalen, Aktenschrank mit Dossiers statt Reiter im Bücherregal (ändert 0023, 0026, 0027) | angenommen (Wahlen abgenommen 2026-12-07) | 2026-11-17 |
| [0031](0031-spielstart-gruendung-werkstatt-markt.md) | Spielstart: Gründungsurkunde mit Wappen, Gründerwerkstatt mit berechneten Punkten, Gründungsmarkt, Voreinstellungen Normal und Sandbox als eine Aufzählung mit `Schwierigkeit` („Schwer“ gestrichen, Nachtrag 2026-12-07) (ergänzt 0011, 0012, 0017, 0023, 0029) | angenommen (Wahlen abgenommen 2026-12-07) | 2026-11-17 |
| [0032](0032-abenteuer-fuer-1-0-horn-bannstuecke-szenenbilder.md) | Abenteuer für 1.0: Horn-Abenteuer über zwei Tage mit geöffneten Wahlen und Beinamen, Skelettdrache als Wächter mit sieben Bannstücken (zwei bis drei in 1.0) in einer Nische des Trophäenzimmers, ein Bild je Szene mit dem Drachen davor (ergänzt 0013, 0024, 0025, 0026, 0028) | angenommen (Namen und Aufbau abgenommen 2026-12-07; Texte 2026-12-26) · geändert durch 0045, 0065 | 2026-11-17 |
| [0033](0033-kampfliga.md) | Kampfliga: fester Spielplan je Liga und Jahr, Sieg/Unentschieden/Niederlage nach Bändern mit 2/1/0 Punkten, Tabelle je Gestüt abgeleitet, Siegprämie, Ligapokal am Jahresende, Ligakampf zusätzlich selbst führbar, Woche 11 frei für das Turnier (ändert 0014, 0028) | angenommen (Wahlen abgenommen 2026-12-07) · geändert durch 0034, 0037, 0068, 0072 | 2026-11-17 |
| [0034](0034-kampfturnier.md) | Kampfturnier in Woche 11: 8er-K.-o.-Baum, Verlängerungsgang und drei Turnierpokale (ergänzt 0028, 0033) | angenommen (Wahlen abgenommen 2026-12-07) · geändert durch 0041, 0068 | 2026-11-24 |
| [0035](0035-lieferauftraege-und-deckanfragen.md) | Lieferaufträge und Deckanfragen per Brief: Merkmals-Wünsche, Lohn mit Gold/Ruf/Dreingaben (Andenken, Ei, Deckrecht, Gegenstand), 1 Woche Abwesenheit über `unterwegs.ts`, Pinnwand-Quelle `auftrag`; kein Versionssprung (ergänzt 0012, 0023, 0030) | angenommen (Wahlen abgenommen 2026-12-07) · geändert durch 0037 | 2026-11-27 |
| [0036](0036-ko-kampf-lebenspunkte.md) | K.-o.-Kampfmodus mit Lebenspunkten (LP) und variablem Schaden für das Kampfturnier in Woche 11 sowie die Abenteuer-Kampfproben (Grauschwinge, Steinkreis); Kampfliga bleibt Bänderkampf; kein Versionssprung (ergänzt 0028, 0032, 0034) | umgesetzt · geändert durch 0037, 0061 | 2026-12-01 |
| [0037](0037-mechanik-entschlackung-vor-1-0.md) | Mechanik-Entschlackung vor 1.0 in fünf Paketen: 3 Bugs (Deckgebühr, Lieferaufträge, Lampenfieber), 2-Stufen-Bruttemperatur, Brief-Schubladenschrank, Ringregeln & 12 Basiswert-Übungstechniken/Schauvorbereitung/Brutpflege weg, eine Schau je Liga, „Selbst trainieren“ weg & Anlagen Stufe 2 aufwerten, Schonung & Routine-Halte, ehrliche Zustandswerte, günstigere Wissenschaftler mit Dauer-Boni, Glücksbringer-Formel weg & Merle/Werkbank-Esse glätten | angenommen (geplant in 5 Paketen) · geändert durch 0038 | 2026-12-01 |
| [0038](0038-kompatibilitaets-schnitt-vor-1-0.md) | Kompatibilitäts-Schnitt vor 1.0: Spielstände dürfen bis 1.0 kaputtgehen, Version 7 ohne Migrationen und Altstand-Sonderfälle, Titel und Hort-Stücke als Kennung, Regel für Unbekanntes beim Laden; mit 1.0 wird der Stand als Anker eingefroren (ändert Kern-Regel 5 bis 1.0) | angenommen | 2026-12-04 |
| [0039](0039-training-getrennt-vom-futter.md) | Training getrennt vom Futter: Disziplin am Drachen statt im Futterplan, ab Werk kein Training, jede Disziplin erst mit ihrer Anlage, Wahl im Fenster „Training“ am Trainingsplatz, Futterpläne als reine Kost (ändert ADR 0022) | angenommen | 2026-12-04 |
| [0040](0040-erfahrungsstufen-und-laufbahn.md) | Erfahrungsstufen und Laufbahn: benannte Stufen je Disziplin bei stetiger Wirkung, Lebensbuch-Eintrag beim Aufstieg, Laufbahn oben im Lebensbuch, Höchstwert erst nach Langzeit-Probe | angenommen | 2026-12-04 |
| [0041](0041-meisterschaften-ueber-das-jahr.md) | Meisterschaften über das Jahr verteilt: je Disziplin eine Meisterschaft am zweiten Festtag einer Jahreszeit (Schau Frühling, Rennen Sommer, Zielschießen Herbst, Kampf Winter mit dem Kampfturnier nach allen Spieltagen); `FesttagDef.meisterschaft` wird zur Disziplin, Meistertitel je Disziplin ein Jahr (ändert ADR 0013, 0034 und den Termin aus C8) | angenommen | 2026-12-05 |
| [0042](0042-echtes-rennen-im-feld.md) | Echtes Rennen im Feld zur Rennmeisterschaft (Woche 11, Flug- und Bodenrennen): alle Starter gleichzeitig als animierte Papierfiguren in Tiefenebenen, ohne Schrittmacher/Windschatten, deterministische Gegnerläufe („was man sieht, wird gewertet“), eigener `rennpokal` je Liga (ergänzt ADR 0017, 0021, 0023, 0041) | angenommen · geändert durch 0044 | 2026-12-06 |
| [0043](0043-meisterschaftsformate-schau-und-zielschiessen.md) | Meisterschaftsformate für Schau und Zielschießen: Schau (W5) mit Dreier-Richtergremium + Finalring der Top 3 (Vorrunde + Kür zusammen) und `ehrenrosette`; Zielschießen (W17) als 3-Etappen-Ausscheidung (2 Weitziele 8→5, 2 Tonkrüge 5→2) + abwechselndes Scheibenduell gegen sichtbaren Gegner rechts im Bild samt Stechen und `schuetzenpokal` (ergänzt ADR 0018, 0021, 0023, 0041, 0042) | angenommen | 2026-12-06 |
| [0044](0044-bodenrennen-ohne-tore.md) | Bodenrennen ohne Tore: stufenlose Linienwahl am Geröllhang mit Felsbrocken (kurzer Stolperer), Geröll (Panzerung), festen Felsplatten (Tempo+) und Sonnensteinen statt Felstoren/Strafzeit; geöffnet für Vierbeiner + flugunfähige Drachen (Lindwurm, Glutdrache, Funkendrache; ohne Wyvern & Himmelsdrache) samt Rivalen-Feldern ab Dorfliga; direkt voll gemalte Hang-Parallaxe und Gelände-Sprites (ändert/ergänzt ADR 0017, 0021, 0022, 0042) | angenommen | 2026-12-06 |
| [0045](0045-proben-alle-ziele.md) | Zielschieß-Proben „alle Ziele“ (Ranken, Laternen): alle Ziele müssen fallen, ein Treffer ab dem Mindest-Ring (aus der Schwierigkeit) fällt eins, vier Schüsse; Schussbrett zeigt die übrigen Versuche wie im Zielschießen (ändert 0024, 0032) | angenommen (Stellwerte vorläufig) | 2026-12-07 |
| [0046](0046-kein-zweiter-versuch.md) | Ein begonnenes Minispiel zählt: Abbruch und Neuladen gelten als aufgegeben, ausgenommen Übungslauf und „Karte lesen“ (ändert 0002, 0024) | angenommen (Wertung beim Aufgeben abgenommen 2026-12-24) | 2026-12-23 |
| [0047](0047-ehrengast-der-koeniglichen-liga.md) | Ehrengast: Einladung in die Königliche Liga für einen Drachen mit Seelenband, Hortstücken, langer Laufbahn und Erfolgen ab der Regionalliga (ergänzt 0011) | angenommen | 2026-12-24 |
| [0048](0048-eigene-zuchtziele.md) | Eigene Zuchtziele: je Merkmal ein Wunsch, das Spiel zeigt passende Drachen und Eier (am Ei nur, was die Geräte zeigen) | angenommen | 2026-12-24 |
| [0049](0049-eigener-festtag.md) | Eigener Festtag: einmal im Jahr lädt das Gestüt Rivalen zum Hoffest; Gold wird zu Ruf und Verhältnis (ergänzt 0013 und 0027) | angenommen; Einzelheiten abgenommen 2026-12-28 | 2026-12-24 |
| [0050](0050-mehrere-gestuete.md) | Mehrere Gestüte nebeneinander: Plätze in der App, Wechseln und Rettung; „Neues Spiel“ überschreibt nichts mehr (ergänzt 0031) | angenommen; Speicherort geändert durch 0070 | 2026-12-24 |
| [0051](0051-wiederholbare-wildfang-reisen.md) | Wiederholbare Wildfang-Reisen: je Art eine Region, teuer, mit Pause und trainiertem Begleiter; Höchsterlös statt Gewinn (ergänzt 0025) | angenommen (Regionen, Zahlen und Texte abgenommen 2026-12-28) | 2026-12-24 |
| [0052](0052-gestuetschronik.md) | Gestütschronik: je Jahr eine Doppelseite, berechnet; festgehalten werden nur wenige Zahlen je Jahr, schon ab 1.0 | angenommen (Auswahl, Ort und Texte abgenommen 2026-12-28) | 2026-12-24 |
| [0053](0053-zuchttausch-mit-rivalen.md) | Zuchttausch mit Rivalen: ein Ei gegen ein Ei aus der Linie eines Züchters, je nach Verhältnis (ergänzt 0027, baut auf 0049 auf) | angenommen; Einzelheiten abgenommen 2026-12-28 | 2026-12-24 |
| [0054](0054-besuch-auf-dem-gestuet.md) | Besuch auf dem Gestüt: Rivalen oder Dorfkinder wollen einen bestimmten Drachen sehen; Bindung, Verhältnis und ein Eintrag im Lebensbuch (ergänzt 0027, 0030 und 0049) | angenommen | 2026-12-24 |
| [0055](0055-verkauf-beim-kraemer.md) | Verkauf beim Krämer: Kaspar sucht je Jahreszeit eine einfache Ware, die Ausflüge nebenbei bringen; alles Einmalige bleibt unverkäuflich (ergänzt 0024) | angenommen; Einzelheiten abgenommen 2026-12-28 | 2026-12-25 |
| [0056](0056-szenario-modus.md) | Szenario-Modus: vorgegebenes Gestüt mit Ziel und Frist als vierter Startweg, sechs Szenarien, Lösbarkeit gemessen (ergänzt 0031, baut auf 0050 auf) | angenommen; Auswahl, Fristen und Texte abgenommen 2026-12-28 | 2026-12-25 |
| [0057](0057-zweige-und-releases-ab-1-0.md) | Zweige und Releases ab 1.0: Alltag auf `develop`, jeder Merge auf `main` ist ein Release | angenommen (gilt ab 1.0) | 2026-12-26 |
| [0058](0058-spielbuehne-fuellt-den-bildschirm.md) | Die Spielbühne füllt im Lauf den Bildschirm: Anzeigen und Steuerung als Bänder, Titel und Leiste ruhen | angenommen (Ringvorführung abgenommen mit Änderungen: kein Rahmen, flacheres unteres Band; Rennen, Zielschießen und Kampf gebaut) | 2026-12-27 |
| [0059](0059-sprachausgabe-stimmen.md) | Sprachausgabe: feste Aufnahmen mit Qwen3-TTS, eine Stimme je Figur, wörtliche Rede wie im Hörspiel, Vorlesen von selbst mit dauerhafter Stummschaltung | angenommen |
| [0060](0060-techniken-ohne-grenze.md) | Beliebig viele Techniken je Drache, kein Vergessen (ändert 0013 und 0022) | angenommen | 2026-12-27 |
| [0061](0061-echtzeit-kampf.md) | Echtzeit-Kampf mit Lebensleiste: Anlauf und sofortige Abwehr, abgeleitete Reflexe, ersetzt den rundenweisen K.-o.-Kampf (ändert 0036) | umgesetzt, Spieltest abgenommen | 2026-12-27 |
| [0062](0062-vorhaben-der-jahreszeit.md) | Ein Vorhaben je Jahreszeit statt fünf Schwerpunkten (ändert 0013 und 0037) | angenommen | 2026-12-27 |
| [0063](0063-fotomodus-und-album.md) | Fotomodus und Album: ein Foto ist ein Rezept, Orte nur, wo man war | angenommen | 2026-12-27 |
| [0064](0064-tablets-im-querformat.md) | Tablets im Querformat ab 1024 × 680: Antippen und Wischen, einzeilige Leiste, Hinweise für den Finger | angenommen | 2026-12-28 |
| [0065](0065-erzaehlwissen-und-graph.md) | Erzählwissen und Graph der Abenteuer: Kein Text nennt, was der Spieler noch nicht wissen kann; zwei Wege zu Odila, Wegweiser | angenommen | 2026-12-28 |
| [0066](0066-smartphones-im-querformat.md) | Smartphones im Querformat ab 667 × 331: Leiste als zwei Spalten, Fenster über die volle Höhe, Steuerung neben dem Minispielbild | angenommen | 2026-12-28 |
| [0067](0067-dem-coach-zuschauen.md) | Dem Coach beim Führen zuschauen: Das Personal führt in jeder Disziplin einen simulierten Lauf, der gewertet und gezeigt wird; „Zum Ergebnis“ kürzt ab | angenommen (Umsetzung abgenommen 2026-12-29) | 2026-12-29 |
| [0068](0068-jeden-start-selbst-fuehren.md) | Jeden Start selbst führen dürfen; Vorschlag nur beim ersten je Festtag (ändert 0014, 0033, 0034) | angenommen (Vorauswahl abgenommen 2026-12-29) | 2026-12-29 |
| [0069](0069-spielen-ohne-netz.md) | Spielen ohne Netz: Service Worker, Herunterladen für unterwegs, neue Fassung erst beim nächsten Start (ergänzt 0057, 0066) | angenommen (auf Handys zu erproben) | 2026-12-29 |
| [0070](0070-stand-in-der-datenbank.md) | Spielstand und Porträts in IndexedDB, der `localStorage` nur als Nachtrag beim Schließen und als Ersatz (ändert 0050) | angenommen | 2026-12-30 |
| [0071](0071-merles-frage-von-unterwegs.md) | Merle fragt zur Halbzeit einer Expedition: eine Woche mehr oder ein Wagnis, ohne Antwort bleibt es beim Plan (ergänzt 0025, 0051) | angenommen | 2027-01-01 |
| [0072](0072-champion-nach-drei-meisterschaften.md) | Champion wird ein Drache nach drei gewonnenen Meisterschaften, gleich welchen; ein Titel je Drache, mit eigener Preisverleihung (ändert 0023, 0033) | angenommen | 2027-01-01 |

Die Entscheidungen 0011–0014 stammen aus der [Konzept-Überarbeitung vom 2026-11-11](../reviews/2026-11-11-konzept-ueberarbeitung.md). Der Auftraggeber hat sie am selben Tag angenommen; jede enthält einen Abschnitt mit den Startwerten für die Umsetzung.

## ADRs sind Geschichte

Ein ADR hält fest, was zu einem Zeitpunkt warum entschieden wurde. Es wird später nicht umgeschrieben und nicht verschoben (viele Stellen verlinken es). Was heute gilt, steht im Code und in den Konzeptdokumenten (`design/systeme/`, `design/oberflaeche/`).

Ändert ein neues ADR ein älteres, steht das an beiden Stellen:

- im neuen ADR im Kopf `- Ändert: [ADR NNNN](…) (was)`,
- im alten ADR im Kopf `- Geändert durch: [ADR MMMM](…)` und in der Übersicht oben in der Statusspalte („geändert durch MMMM“). Ersetzt es das ältere ganz, wird dessen Status „ersetzt durch MMMM“.

So sieht jeder, der ein altes ADR liest, sofort, dass Teile davon nicht mehr gelten.

## Vorlage

~~~markdown
# NNNN – Titel

- Status: vorgeschlagen | angenommen | ersetzt durch NNNN
- Datum: JJJJ-MM-TT
- Ändert: [ADR NNNN](…) (was) – im alten ADR dazu „Geändert durch“

## Kontext
Welches Problem, welche Rahmenbedingungen?

## Entscheidung
Was wurde entschieden?

## Konsequenzen
Was folgt daraus – positiv wie negativ?
~~~
