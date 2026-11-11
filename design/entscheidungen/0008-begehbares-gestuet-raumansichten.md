# 0008 – Präsentation: begehbares Gestüt in Raumansichten (90er-Stil)

- Status: angenommen
- Datum: 2026-11-07
- Ausgearbeitet in: [Raumansichten](../oberflaeche/raumansichten.md) · Technik: [ADR 0009](0009-technik-nach-neuausrichtung.md)

## Kontext

Die Oberfläche des Vertical Slice wirkt laut Auftraggeber „eher wie eine Tabellenkalkulation als ein Spiel“. Er wünscht sich eine Präsentation im Stil der Spiele aus den 90ern: In jeder Ansicht ist ein Bild des Raums zu sehen, das sich dynamisch an den Spielstand anpasst. Im Labor stehen genau die gekauften Geräte und arbeiten die angestellten Wissenschaftler. Im Stall stehen die eigenen Drachen, und im Trog liegt ihr Futter. Die Gebäude betritt man von einer Übersicht über das Gestüt aus. Ausgebaute Gebäude sehen eindrucksvoller aus.

## Entscheidung

- **Gestütsübersicht als Startbildschirm:** ein gemaltes Bild des Anwesens. Jedes Gebäude wird in seiner Ausbaustufe gezeigt, leere Bauplätze sind markiert, die Jahreszeit ist sichtbar. Ein Klick auf ein Gebäude betritt es. Über das Tor geht es zur Reisekarte (Stadt, Festplätze, Ausflugsziele).
- **Jede Ansicht ist ein gemalter Raum:** eine Bühne mit festem Seitenverhältnis 16:9 (logisch 1600 × 900). Sie besteht aus Hintergrund, Requisiten an festen Ankerplätzen, Drachen und Figuren. Darüber liegen Hotspots, die Funktionen öffnen.
- **Grundregel: Was man besitzt, sieht man.**
  - Jede kaufbare oder erspielbare Sache hat eine sichtbare Darstellung in einem Raum: Geräte, Personal, Futter, Ausbaustufen, Pokale, Hortschätze.
  - Jeder Drache ist sichtbar: im Stall, auf der Sonnenwiese, auf dem Trainingsplatz oder in der Ahnengalerie.
  - Diese Regel gehört zur Definition of Done jedes Features.
- **Ausbau ist sichtbar:** Jedes Gebäude hat drei Stufen – einfach (Holz, Stroh), solide (Fachwerk, Ziegel), prächtig (Stein, Türmchen, Banner mit dem Gestütswappen). Das gilt außen auf der Übersicht und innen in der Raumansicht.
- **Rahmen im Stil der 90er:**
  - ornamentaler Rahmen und eine Leiste mit Gold, Datum, Jahreszeit und Schnellnavigation
  - eine Statuszeile, die beim Überfahren benennt, was man anklicken kann
  - kontextabhängiger Mauszeiger
  - Fenster mit Holz- und Pergamentrahmen
  - Figuren mit Porträts in Dialogen, Briefe als zentrales Medium für Ereignisse
- **Moderne Bedienbarkeit statt 90er-Schwächen:**
  - eine Taste hebt alle Hotspots hervor, damit niemand Pixel suchen muss
  - Schnellnavigation über die Leiste und die Tastatur
  - alle Funktionen sind auch per Tastatur und Menü erreichbar
  - gut lesbare Schrift
- **Die bisherigen Seiten werden Fenster in Räumen:**
  - Stammbaum, Prognose und Genom öffnen sich als Bücher bzw. Tafeln im Labor oder Kontor.
  - Steckbrief und Zuwendung öffnen sich in der Boxansicht des Stalls.
- **Grafik nach ADR 0005:**
  - Räume, Gebäude, Requisiten und Figuren werden lokal mit Qwen-Image 2.1 im selben warmen, gemalten Bilderbuchstil erzeugt.
  - Die Drachen kommen weiterhin aus dem Renderer für bemalte Teile.

## Konsequenzen

- Positiv: Das Gestüt wird zu einem Ort, an dem man gerne ist. Fortschritt ist sichtbar, und Entdecken macht Spaß.
- Positiv: Die Regel „Was man besitzt, sieht man“ zwingt zu greifbaren Spielinhalten statt abstrakter Zahlen.
- **Asset-Bedarf** von grob 250–350 Bildern (Gebäude in 3 Stufen, Räume, Requisiten, Figuren, Porträts, Jahreszeiten). Das ist mit der lokalen Pipeline in GPU-Stunden machbar. Die Auswahl und die Konsistenz von Perspektive, Licht und Maßstab kosten Zeit. Der Spike `prototypen/spikes/raumansicht/` prüft das.
- **Neue Anforderungen an die Darstellung:**
  - Drachen in Posen (stehend, liegend, schlafend, fressend)
  - kleine Animationen (Atmen, Blinzeln, Schwanz)
  - gerenderte Eier mit Schalenfarbe aus den Genen
  - Porträts für die Ahnengalerie
- Die App wird umgebaut (Räume statt Seiten). Kern und Darstellung bleiben unberührt ([ADR 0009](0009-technik-nach-neuausrichtung.md)).
- Bei kommerzieller Nutzung gilt dieselbe Lizenzeinschränkung wie in [ADR 0005](0005-grafik-bemalte-teile.md).

## Ergänzung 2026-11-11 (nach der Konzept-Überarbeitung)

Ergänzt durch die Entscheidung des Auftraggebers zu den Bildern nach der [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md#hinterfragte-grundsatzentscheidungen) sowie durch [ADR 0011](0011-zucht-mit-ertrag.md)–[0013](0013-zeit-im-fluss-saisonkalender-und-halte.md):

- **Platzhalter im ersten Durchgang:** „Was man besitzt, sieht man“ gilt im ersten Durchgang auch mit Platzhalterbild als erfüllt. Der Feinschliff der Optik ruht, bis der Langzeit-Slice spielbar ist.
- **Stil vor weiteren Bildern:** Der endgültige Grafikstil wird entschieden, bevor weitere Raumbilder entstehen.
- **Neue Fenster an festen Orten:** Standardtafel (Verbandshaus und Kontor), Zuchtbuch (Kontor), Deckkatalog (Verbandshaus), Kinderstube (Bruthaus), Schlupfbriefe (Post); „Weiter“ statt „Woche beenden“ am Wandkalender ([Raumansichten](../oberflaeche/raumansichten.md#neue-fenster-aus-der-konzept-überarbeitung)).
- **Unverändert:** Gestütsübersicht als Startbildschirm, gemalte Räume, sichtbarer Ausbau, Rahmen im Stil der 90er und moderne Bedienbarkeit.
