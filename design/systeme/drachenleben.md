# Drachenleben: Persönlichkeit, Bindung, Laufbahn

Status: Entwurf · Grundsatzentscheidung: [ADR 0007](../entscheidungen/0007-wenige-drachen-tiefe-bindung.md) · Verwandte Dokumente: [Aufzucht](aufzucht.md), [Attribute](attribute.md), [Wettbewerbe](wettbewerbe.md), [Raumansichten](../oberflaeche/raumansichten.md)

Das Spiel dreht sich um wenige Drachen, die den Spieler lange begleiten. Dieses Dokument beschreibt alles, was einen Drachen abseits seiner Gene zum Individuum macht. Wo nicht anders angegeben, sind alle Zahlen Startwerte.

## Leitgedanken

- **Kein Drache ist austauschbar.** Erfahrung, Techniken, Bindung, Titel und Erinnerungen wachsen nur mit der Zeit. Ein Nachkomme mit besseren Genen ersetzt einen erfahrenen Champion nicht sofort.
- **Zuwendung ist eine Entscheidung, keine Pflicht.** Es gibt keinen Echtzeit-Verfall und keine Strafen für Abwesenheit. Die Grundversorgung läuft über Pläne und Personal; persönliche Zuwendung bringt Boni.
- **Kennenlernen ist Entdeckung.** Eigenheiten und Vorlieben sind zu Beginn verborgen, ähnlich wie Gene. Man erfährt sie durch gemeinsame Zeit oder mit Hilfe der Verhaltensforscherin.

## Persönlichkeit

### Wesen (genetisch)

Mut, Aggression, Gelassenheit, Ehrgeiz und Intelligenz kommen aus den Genen ([Attribute](attribute.md#wesen)). Sie wirken in Wettbewerben und bestimmen mit, welche Eigenheiten ein Drache entwickeln kann.

### Eigenheiten

Jeder Drache hat 2–3 Eigenheiten aus einem Katalog von etwa 30. Sie entstehen teils aus dem Wesen, teils aus der Aufzucht und teils aus dem Zufall (Seed). Jede hat eine kleine spielerische Wirkung und viel Charme.

| Eigenheit | Wirkung (Beispiel) | Entsteht eher bei |
|---|---|---|
| Angeber | Schau: Korridor nach oben +2 % vor großem Publikum | hohem Ehrgeiz |
| Naschkatze | Leckerbissen wirken doppelt auf die Bindung | Aufzucht mit viel Abwechslung |
| Wasserratte | Ausflüge an Küste und See bringen mehr | – |
| Hasst Regen | Tagesform −1 Stufe bei Regenwetter | geringer Gelassenheit |
| Frühaufsteher | Training am Wochenanfang wirkt stärker | – |
| Beschützer | Bindung zu Jungdrachen im Stall wächst schneller; Mentor-Bonus | hohem Mut |
| Schmetterlingsjäger | kein spielerischer Effekt, nur Szenen | – |
| Sammler | Hort wächst schneller | ausgeprägtem Hort-Instinkt |
| Lampenfieber | erste Starts einer Saison mit enger Korridor-Obergrenze | geringem Mut |

Eigenheiten sind **nicht direkt erblich**. Das Wesen, aus dem sie entstehen, ist es aber – deshalb sind sie „teilweise erblich“.

### Vorlieben

- **Lieblingsfutter und Abneigung:** teilweise erblich, prägbar in der Aufzucht.
  - Das Lieblingsfutter steht wie die Eigenheiten erst beim Halbstarken fest. Mit etwa 50 % wird es dann eines der Futter, die der Drache als Jungtier bekam, gewichtet nach Portionen; sonst bleibt das geerbte. Die Abneigung wird nie zum Lieblingsfutter.
  - Bis dahin lässt sich das Lieblingsfutter nicht aufdecken. Wer einem Jungtier viel Fisch gibt, hat also gute Aussichten auf einen Drachen, der Fisch liebt.
- **Lieblingsbeschäftigung:** Spielen, Fliegen, Schwimmen, Graben oder Sonnenbaden.
- **Hortvorliebe:** Gold, Edelsteine, Muscheln, Federn, Schriftrollen oder Glas (siehe [Hort](#hort)).

### Stimmung

- Vier Stufen: missmutig, ruhig, zufrieden, übermütig.
- Sie ergibt sich aus Futter (Lieblingsfutter), Zuwendung, Hort, Gesundheit, Gesellschaft und Wetter.
- Sie wirkt auf die Tagesform im Wettbewerb und ist **im Raum sichtbar**: an Pose, Animation und kleinen Symbolen wie einer Rauchwolke beim missmutigen Glutdrachen.

## Bindung

Die Bindung ist ein Wert von 0 bis 100. Sie wächst durch Zuwendung, gemeinsame Ausflüge und Wettbewerbe. Schnell wächst sie in der Aufzucht, langsam bei Erwachsenen.

| Stufe | Bereich | Wirkung |
|---|---|---|
| Scheu | 0–19 | Kommandos werden unzuverlässig umgesetzt (Kampf, Ringlauf), im Kern: Korridor-Obergrenze −2 %; Wildfänge starten hier |
| Vertraut | 20–49 | normal |
| Verbunden | 50–79 | Korridor-Obergrenze im Wettbewerb +2 %; Ausflüge mit Reiten (weitere Ziele) |
| Seelenband | 80–100 | Korridor-Obergrenze +4 %; der Drache begleitet den Spieler in der Gestütsübersicht; eigene Ereigniskette |

- Die Korridor-Wirkung erweitert nur die Obergrenze. Die Garantie aus [ADR 0002](../entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md) bleibt bestehen: Bei einem Basiswert-Abstand größer als die Korridorbreite entscheidet weiter der Drache.
- **Vernachlässigung:** Ohne persönliche Zuwendung sinkt die Bindung langsam, aber nie unter „Vertraut“. Pfleger halten diesen Sockel.
- Coaches trainieren wirksam, bauen aber keine Bindung zum Spieler auf. Das ist ein bewusster Zielkonflikt: selbst trainieren bringt Bindung, der Coach bringt Fortschritt.

## Die Woche des Züchters: Tagewerke

Der Spieler hat **5 Tagewerke pro Woche** für persönliche Zuwendung. Die Grundversorgung (Futterplan, Wochenprogramm durch Personal) braucht keine Tagewerke.

| Tätigkeit | Tagewerke | Wirkung |
|---|---|---|
| Selbst trainieren | 1 | Trainingsfortschritt (etwas weniger als mit einem guten Coach) + Bindung |
| Pflegen (Schuppen polieren, Krallen) | 1 | Glanz ↑, Stimmung ↑, Bindung ↑ |
| Spielen / Lieblingsbeschäftigung | 1 | Bindung ↑↑, Stimmung ↑; deckt Eigenheiten und Vorlieben auf |
| Technik üben | 1 | Fortschritt bei einer Technik (siehe [Laufbahn](#laufbahn-und-erfahrung)) |
| Ausflug | 2 | siehe [Ausflüge](#ausflüge) |
| Brutpflege (Ei wenden, Schlüpfling füttern) | 1 | Schlupfrate und Startwerte ↑; frühe Bindung ↑↑ |

- Die Tagewerke werden **im Raum vergeben**: Man klickt im Stall auf den Drachen und wählt eine Tätigkeit in der Boxansicht.
- Eine Woche mit 3–8 Drachen und 5 Tagewerken erzwingt kleine, angenehme Entscheidungen. Wem gebe ich diese Woche Zeit?
- „Wie letzte Woche“ übernimmt die Verteilung der Vorwoche.
- Personal erweitert die Kapazität nicht, macht die Tagewerke aber freier, weil es die Routine übernimmt.

## Laufbahn und Erfahrung

- **Erfahrung je Disziplin** (0–100) wächst mit Starts und, etwas langsamer, mit Training. Sie erhöht den Basiswert B um bis zu +8 % ([Wettbewerbe](wettbewerbe.md#grundprinzip-der-leistungskorridor)). Die Gene bleiben bestimmend, aber ein erfahrener Drache schlägt einen gleich begabten Neuling.
- **Techniken:** Kampfmanöver, Flugfiguren, Schaugesten und Schusstechniken.
  - Ein Drache beherrscht dauerhaft bis zu 4 aktive Techniken.
  - Er lernt sie vom Coach, von einem Mentor (alter Drache im Gestüt) oder durch Üben.
  - Manche Techniken setzen Gene voraus (Stachel, Odem-Typ).
- **Leistungskurve über das Alter:**
  - Die körperlichen Ausprägungen steigen bis etwa zum 3. Lebensjahr und bleiben bis etwa zum 7. auf dem Plateau.
  - Danach bauen sie langsam ab (etwa 1–2 % pro Jahr), ab „Alt“ deutlich.
  - Die Erfahrung gleicht das lange aus.
- **Veteranenklassen** für Drachen ab 8 Jahren; dazu Jugendklassen für Halbstarke.
- **Lebensbuch:** eine Chronik je Drache mit Schlupf, Namensgebung, ersten Siegen, Titeln, Ausflugsfunden, Verletzungen, Nachkommen und besonderen Ereignissen. Es wird automatisch geführt und bildet die Grundlage für die Ahnengalerie.

## Hort

- Jeder Drache sammelt nach seiner Hortvorliebe. Die Schätze stammen von Ausflügen, aus Aufträgen oder gelegentlich vom Drachen selbst („Funkel hat eine Glasscherbe gefunden“).
- Der Hort ist in der Box sichtbar und wächst in drei Größen.
- Ein großer Hort hebt die Stimmung.
- **Konflikt:** Hortschätze lassen sich verkaufen, der Drache nimmt das aber übel (Bindung und Stimmung sinken). Geschenkte Schätze passend zur Vorliebe heben die Bindung.

## Ausflüge

- Mit 2 Tagewerken geht der Spieler mit einem Drachen zu einem Ziel auf der Reisekarte. Ziele sind zum Beispiel Wald, Küste, Vulkanhang, Bergsee oder Ruinen. Weitere Ziele schalten sich über Ruf, Jahreszeit und Bindungsstufe frei.
- Ablauf: eine kurze, bebilderte Szene mit 1–2 Entscheidungen, als kleines Text-Abenteuer im Stil der 90er.
- Mögliche Ergebnisse:
  - Hortschätze, seltenes Futter, Kräuter
  - Erfahrung und Training in Ausdauer bzw. Wendigkeit
  - Bindung
  - selten: Begegnung mit Wilddrachen oder ein Wildei
  - kleines Verletzungsrisiko
- Ausflüge ergänzen die **Expeditionen** (Wildfänge über einen Expeditionsleiter bzw. Händler, [Arten und Hybride](arten-und-hybride.md#wildfänge)), ersetzen sie aber nicht.

## Gesundheit

- Krankheiten, Parasiten, Verletzungen (aus Kampf und Ausflug), Erschöpfung durch Übertraining.
- Die Tierärztin heilt und beugt vor. Ein verletzter Drache trägt im Stall einen sichtbaren Verband.
- **Kein Tod durch Krankheit oder Verletzung.** Schwere Fälle kosten Zeit (Wochen der Schonung) und können bleibende kleine Abzüge hinterlassen, etwa eine Narbe in der Schau.
- Inzuchtdepression wirkt weiterhin über Konstitution und Symmetrie ([Genetik](genetik.md#inzucht)).

## Abgeben und Vermitteln

- Weil der Stall klein ist, muss man sich gelegentlich von Drachen trennen. Abgegeben werden kann ein Ei, ein Jungtier oder ein Erwachsener.
- **Vermittlung statt anonymem Verkauf:** Interessenten haben Namen und Profile, zum Beispiel die Postgilde, eine Bauernfamilie, die Gräfin oder ein Rivale.
  - Der Preis hängt vom Interessenten ab.
  - Gut passende Vermittlungen steigern den Ruf.
- **Briefe von früher:** Abgegebene Drachen schreiben bzw. werden in Briefen erwähnt: „Glimmer hat das Herbstrennen in Kaltfurt gewonnen!“ Ihre Erfolge zahlen auf den Zwingernamen ein. Registrierte Tiere aus eigener Zucht zählen für die [Rasse-Anerkennung](arten-und-hybride.md#von-der-kreuzung-zur-rasse).

## Alter, Abschied und Vermächtnis

| Abschnitt | Alter (Startwerte) | Schwerpunkt |
|---|---|---|
| Blüte | 1–7 Jahre | Höhepunkt der Leistung, Zucht ab einem Jahr |
| Veteran | ab etwa 8 Jahren | körperlich langsam schwächer, Erfahrung hoch, Veteranenklassen |
| Alt | ab 10–16 Jahren (Gen `LIFE`) | Ruhestand auf der Sonnenwiese (keine Box nötig), Mentor für Techniken |
| Abschied | etwa 14–22 Jahre | würdevolles Lebensende |

- **Ruhestand:** Alte Drachen liegen auf der Sonnenwiese der Gestütsübersicht. Als Mentoren geben sie Techniken weiter und heben die Bindung der Jungdrachen.
- **Abschied:** Am Ende eines langen Lebens fliegt der Drache ein letztes Mal zur Drachenruh, den Bergen der Legenden. Das ist eine ruhige Szene ohne Drama.
- **Ahnengalerie:**
  - ein Porträt mit Rahmen nach Titeln (Holz, Silber, Gold) und Plakette
  - das Lebensbuch zum Nachlesen
- **Vermächtnis:**
  - Champions geben dauerhaft Ruf und einen Mentor-Bonus an ihre Linie weiter.
  - Die Titel-Ahnenreihe erscheint im Namen („Glutherz, Enkel der Ch. Aschenflamme“).
- Ein Spielmodus ohne Abschied (Drachen bleiben im Ruhestand) ist als Option denkbar ([offene Fragen](../offene-fragen.md)).

## Rivalen mit Gesichtern

- 4–6 benannte Rivalen-Züchter mit Porträt und Persönlichkeit, jeder mit 1–3 Aushängeschild-Drachen.
- Deren Drachen altern ebenfalls und haben eigene Laufbahnen.
- Man trifft sie auf Festplätzen wieder, sie schreiben Briefe (Glückwünsche, Sticheleien, Angebote für Deckdienste) und reagieren auf die Erfolge des Spielers.
- Die Simulation der Rivalen bleibt im Kern-1.0 einfach: Ihre Linien „driften“ über Tabellenwerte ([Wirtschaft](wirtschaft-und-progression.md#rivalen)). Ihre Aushängeschilder sind aber echte, vollständig erzeugte Drachen.

## Was im Kern neu gebraucht wird

Für die Umsetzung in `packages/kern/src/spiel`:

- je Drache: Bindung, Stimmung, Eigenheiten (mit Aufgedeckt-Status), Vorlieben, Erfahrung je Disziplin, Techniken, Hort, Lebensbuch, Verletzungen
- je Woche: Tagewerke und deren Verteilung, Ausflüge
- je Gestüt: Sonnenwiese, Ahnengalerie, Vermittlungen, Briefe
