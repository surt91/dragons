# 0015 – Optik: Papiertheater in kolorierter Federzeichnung

- Status: angenommen (vom Auftraggeber am 2026-11-11 gewählt)
- Datum: 2026-11-11
- Ergänzt: [ADR 0005](0005-grafik-bemalte-teile.md) (bemalte Teile bleiben, ihr Druckbild und die Einfärbung ändern sich), [ADR 0008](0008-begehbares-gestuet-raumansichten.md) (Raumansichten bleiben, sie werden zur Papierbühne)
- Umsetzung: [Papiertheater: Umsetzung des neuen Stils](../grafik/papiertheater-umsetzung.md) (Arbeitspakete, Abnahmekriterien). Stand 2026-11-15: Alle Bilder der App sind im Stil, die Arbeitspakete 1–7 sind abgeschlossen (Abschlussfotos lokal mit `packages/app/werkzeuge/aufnehmen.sh --fenster --demo`, Übersicht `packages/app/screenshots/index.html`; Fotos liegen nicht im Repository). Die Rückfrage „alte Fassung“ hat der Auftraggeber am 2026-11-15 entschieden („die gemalte Fassung kann weg“): Der Renderer kennt nur noch die Papier-Lasur, die frühere Einfärbung `gemalt` und die Sepia-Angleichung der Sprites sind entfernt; die alten gemalten Teile bleiben als Vorlage der Bild-Werkzeuge in `packages/darstellung/assets/teile-gemalt/`
- Belege: [Stil-Kandidaten](../grafik/stil-kandidaten.md), [Galerie der Probebilder](../../prototypen/stilproben/index.html), [Spike „Papierdrache“](../../prototypen/spikes/papierdrache/README.md)

## Kontext

Der Grafikstil des Slice wirkte generisch und „KI-generiert“; für 1.0 braucht das Spiel einen eigenen Stil ([Roadmap, Phase 6](../roadmap.md#phase-6--feinschliff-und-veröffentlichung)). Die Entscheidung muss fallen, bevor weitere Raumbilder entstehen, sonst wird jedes Bild zweimal erzeugt.

In drei Runden lagen Probebilder zu acht Stilen vor, alle mit denselben Motiven. Der Auftraggeber wählte das Papiertheater (Stil 5) als Richtung. Ihm gefielen dazu die Federzeichnung (Stil 2) und das Aquarell (Stil 8); die weißen Schnittkanten der ersten Papier-Proben störten ihn. Die dritte Runde zeigte das Papiertheater deshalb in drei Druckbildern ohne weiße Kanten und einen Spieldrachen als bewegte Gliederfigur aus Papier.

## Entscheidung

1. **Die Welt ist ein Papiertheater.** Räume sind flache Bögen: ein Prospekt hinten, wenige flache Kulissen davor. Figuren, Drachen und bewegliche Dinge sind ausgeschnittene Papierteile.
2. **Das Druckbild der Bögen ist die kolorierte Federzeichnung** (Kandidat 5c, `papier-federaquarell` in `werkzeuge/stile/stile.py`): Linie in brauner Tinte mit Schraffur, darüber Aquarell-Lasuren. Räume sind zart getönt, Drachen und Figuren kräftiger.
3. **Papierteile haben keine gezeichnete Schnittkante**, weder weiß noch als Tuschelinie. Die Ebenen trennt allein ein leichter Schatten. Kante und Schatten zeichnet die Bühne, nicht das Bildmodell; sie sind damit überall gleich. **Musterklammern an den Gelenken werden nicht gezeigt** (Nachtrag 2026-11-13); auch sie zeichnete die Bühne, sie lassen sich später zuschalten.
4. **Drachen sind Gliederfiguren aus Papier.** Die Teile eines Drachen entstehen einmal aus Genen und Teilebibliothek, bewegt wird in 2D an den Gelenken, ergänzt um Morphs (Atmen, Stauchen des Flügels, Blinzeln). Der Spike belegt das für alle fünf Arten. Seit dem 2026-11-13 liegt die Gliederfigur in `packages/darstellung/src/figur/`; die App zeichnet damit alle Drachen in Räumen und Minispielen. Für den Flug gibt es eine zweite Figur desselben Drachen, geschnitten aus der Flugpose.
5. **Die Oberfläche wird vollständig in den Stil überführt** (Nachtrag 2026-11-13): Rahmen, Fenster, Knöpfe, Schrift, Mauszeiger, Symbole. Gewählt ist die Richtung „Zuchtbuch“ aus den [Proben der Oberfläche](../../prototypen/stilproben/oberflaeche/index.html): liniertes Papier, Etiketten, Griffregister, Federschraffur, Stempel und Abzeichen; kein Bühnenrahmen um den Raum. Fensterarten dürfen sich nach Inhalt unterscheiden (Buch, Blatt, Pergament für Urkunden und Briefe).
6. **Blasse Farbschläge bleiben zart** (Nachtrag 2026-11-13); die Lasur wird für sie nicht kräftiger.
7. **Der Leib der Gliederfigur ist eine verformte Haut** (Nachtrag 2026-12-09; vom Auftraggeber am 2026-12-08 gewählt, Variante B im [Vorschlag Animationssystem](../vorschlaege/animationssystem.md)). Hals, Rumpf und Schwanz werden nicht mehr in starre Teile zerschnitten: Die Leibebene wird einmal in Ruhelage gezeichnet und als Folge schmaler Scheiben ausgegeben, deren Ecken einer Mischung der Lagen benachbarter Leibglieder folgen; so biegt sich der Leib ohne Fugen. Am Kopfgelenk dreht die Haut anteilig mit; Rückenkamm, Bänder und Kampfzeichen sitzen an der Haut. Ober- und Unterschenkel sind ebenso Haut, Füße und Krallen bleiben starr darüber. Starr bleiben auch die Flügel (flache Flughaut) und die Knochen der Skelett-Drachen. Zur Laufzeit genügt Canvas2D. Umsetzung: `packages/darstellung/src/figur/haut.ts` und `beinhaut.ts` (Zahlen dort), Leistungsmessung in [technik-hinweise.md](../beobachtungen/technik-hinweise.md). Kopf mit Halsstumpf (L3): entschieden 2026-12-09 – die Köpfe bleiben geschnitten, im Liegen und Schlafen biegt sich der Hals vorn auf (`Haltungsprofil.liegeHals`, Variante D). Feste Posenbilder als Stellung der Figur (L7, Variante C): vom Auftraggeber am 2026-12-09 für 1.0 beschlossen, Ansatz offen (Roadmap „Einheitliche Drachen“, Vorschlag Abschnitt L7).

## Erwogene Alternativen

- **5a, Federzeichnung ohne Farbe im Raum:** stärkster Gegensatz zwischen Welt und Lebendigem, aber karge Räume.
- **5b, Bleistift und Aquarell:** weich und farbig, aber dem bisherigen Look am nächsten; ohne Tintenlinie fehlt der Halt zwischen Raum und Figur.
- **Feine Tuschelinie um jedes Papierteil:** zeichnet am Drachen jedes Glied nach und macht die Figur unruhig.
- **Die übrigen Kandidaten** (90er-Raster, Buchmalerei, Kupferstich, Zeichentrick-Folie, Farbholzschnitt) stehen mit Stärken und Risiken in den [Stil-Kandidaten](../grafik/stil-kandidaten.md). Ihre Prompt-Bausteine bleiben erhalten.

## Konsequenzen

- **Alle Bilder entstehen neu im Stil:** rund 130 Bilder der App, die Teilebibliothek, Figuren, Porträts und die Oberfläche (Rahmen, Fenster, Schrift). Wo der Aufbau bleiben darf, werden Bilder umgezeichnet statt neu komponiert; Maße, Anker und Metadaten bleiben dann gültig. Der Ablauf steht in den Stil-Kandidaten unter „Nach der Entscheidung“.
- **Der Renderer braucht eine Einfärbung für Papier.** Heute schattiert er weich und färbt über einen Farbverlauf ein. Umgezeichnete Teile allein ändern am fertigen Drachen deshalb wenig: Er passt noch nicht in den gezeichneten Raum. Nötig ist eine Lasur über der Zeichnung, ohne Rundung und Schillern, mit harter Kante an der Flügelhaut.
- **Positiv:** Posen werden Daten statt eigener Geometrien. Nach dem einmaligen Zeichnen der Teile braucht eine Bewegung keinen Renderdurchgang mehr, und Übergänge zwischen Bewegungen entstehen durch Überblenden.
- **Positiv:** Die Linie nimmt den KI-Eindruck; die Farbe hält Gen-Farben und Jahreszeiten lesbar.
- **Risiko:** In der Übersicht zeichnet das Bildmodell bei 5c weiße Ränder um die Gebäude. Gebäude entstehen deshalb als eigene Sprites ohne Kante.
- **Zwischenstände:** Während der Umsetzung darf `main` alte und neue Bilder mischen (Entwicklungsstand); am Ende muss alles einheitlich sein.
- **Offen:** Das 90er-Raster (Kandidat 1) bleibt eine mögliche Darstellungsoption, die Buchmalerei (Kandidat 3) ein Stil für Schmuckstücke wie Urkunden. Beides ist nicht entschieden.
- **Lizenz:** unverändert wie in ADR 0005. Qwen-Image 2.1 ist nicht-kommerziell lizenziert; der Auftraggeber hat das am 2026-11-13 für die Umsetzung des Stils ausdrücklich akzeptiert.
