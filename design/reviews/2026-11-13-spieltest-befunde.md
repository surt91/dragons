# Spieltest 2026-11-13: Befunde und Folgen

Status: Befunde aufgenommen · behebbare Fehler behoben · Konzepte am 2026-11-13 entschieden · Verwandte Dokumente: [Beobachtungen](../beobachtungen/README.md), [Papiertheater: Umsetzung](../grafik/papiertheater-umsetzung.md), [Raumansichten](../oberflaeche/raumansichten.md), [Roadmap](../roadmap.md)

Der Auftraggeber hat den Langzeit-Slice gespielt, noch mit den alten Grafiken. Dieses Dokument hält jeden Befund fest, damit bis 1.0 keiner verloren geht.

- **Behoben** ist, was sich ohne neue Bilder beheben ließ.
- **Wartet auf den neuen Stil** ist, was an Bildern oder am Drachen-Renderer hängt. Diese Punkte werden mit dem [Papiertheater](../entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md) umgesetzt und sind dort Abnahmekriterien.
- **Konzept** ist, was eine neue Idee braucht. Die Vorschläge stehen unten; der Auftraggeber hat sie am 2026-11-13 [entschieden](#entscheidungen-vom-2026-11-13).

## Übersicht

| Nr. | Befund | Einordnung | Stand |
|---|---|---|---|
| 1 | Urkunden sehen nicht nach Urkunde aus | Oberfläche | behoben (`9de3701`); Feinschliff im neuen Stil |
| 2 | Papiertextur im Zuchtbuch kachelt mit sichtbarer Naht | Darstellungsfehler | behoben (`9de3701`) |
| 3 | Dasselbe in der Tabelle des Messstands | Darstellungsfehler | behoben (`9de3701`) |
| 4 | Meldung „übertrainiert“, obwohl nur gepflegt und gespielt wird | Fehler im Kern | behoben (`c71b91a`) |
| 5 | Jahreswertung unübersichtlich und schmucklos | Oberfläche | behoben (`9de3701`); Feinschliff im neuen Stil |
| 6 | Drachen mit Seelenband sind auf der Übersicht zu klein | Darstellung | behoben (`9de3701`) |
| 7 | Maßstab: Strohballen im Stall riesig, Gatter der Händlerin zu klein | Raumbilder | wartet auf den neuen Stil, [Maßstab](#maßstab-der-räume) |
| 8 | Futterpose im Stall: Schnauze hinter Tür und Trog | Drachen-Renderer | wartet auf den neuen Stil, [Drachen](#drachen-an-der-boxtür-und-im-schlaf) |
| 9 | Schlafende Drachen: geschlossene Augen halb durchsichtig und verrutscht | Drachen-Renderer | wartet auf den neuen Stil, [Drachen](#drachen-an-der-boxtür-und-im-schlaf) |
| 10 | Gegenstände in der Stallbox wirken eingeklebt, Perspektive falsch | Requisiten | wartet auf den neuen Stil, [Gegenstände](#gegenstände-im-raum) |
| 11 | Dasselbe für die Schierlampe in der Brutkammer | Requisiten | wartet auf den neuen Stil, [Gegenstände](#gegenstände-im-raum) |
| 12 | Dasselbe für Zuchtbuch und Briefe im Kontor | Requisiten | wartet auf den neuen Stil, [Gegenstände](#gegenstände-im-raum) |
| 13 | Trophäen sollen einzigartiger wirken; Stapel, eigene Auswahl, vielleicht ein Trophäenraum | Konzept | Stapel, Auswahl und Formen gebaut (Platzhalter-Grafik); Trophäenzimmer in Phase 5, [Trophäen und Hort](#trophäen-und-hort) |
| 14 | Kinderstube ist nur ein Stück Wand im Bruthaus | Konzept, Raumbild | [Kinderstube](#kinderstube-als-eigener-bereich) |
| 15 | Schilder mit Hammersymbol zum Bauen gefallen nicht | Konzept | gebaut (Platzhalter-Grafik), [Bauen](#bauen-ohne-hammerschilder) |
| 16 | Briefsymbol auf der Übersicht passt nicht | Konzept, Requisit | [Briefkasten](#briefkasten-statt-briefsymbol) |

**Gefällt und bleibt:** das Trophäenregal im Kontor, die Abzeichen an den Stalltüren, die Größe von Drachen und Menschen im Allgemeinen.

## Behoben

- **Urkunden (1):** Urkunden und Ehrungen in der Post sind jetzt ein Urkundenblatt mit Zierrahmen, großer Überschrift, mittig gesetztem Text und einem Wachssiegel mit Bändern. Die Urkunde eines Farbschlags nutzt dasselbe Blatt (`Urkunde.svelte`, `Siegel.svelte`). Rahmen und Siegel sind gezeichnet (SVG), kein Bild. Im neuen Stil bekommt das Blatt die Federzeichnung des Papiertheaters.
- **Papiertextur (2, 3):** Die Textur war ein 600 Pixel großes Bild, das gekachelt wurde. Sie füllt jetzt jede Fläche einmal und ohne Naht. Das gilt für alle Fenster, Buchseiten, Tabellen, die Statuszeile und die Erklärzettel.
- **Übertraining (4):** Der Wochenplan eines Drachen trainiert jede Woche, auch wenn der Spieler nur pflegt oder spielt. Bisher lief das bis ins Übertraining. Jetzt legt das Personal von selbst eine Ruhewoche ein, bevor ein Drache erschöpft wäre. Überanstrengen kann ihn nur noch der Spieler selbst: durch eigenes Training, Technik-Tage und Ausflüge. Die Meldung heißt dann „… ist überanstrengt und ruht diese Woche.“ Die Langzeit-Probe zeigt keine Verschiebung, weil der simulierte Spieler schon vorher so pausiert hat.
- **Jahreswertung (5):** Oben steht je Liga und Disziplin eine Karte mit dem eigenen Rang und den Punkten. Ein Klick wählt die Wertung. Darunter steht nur noch eine Rangliste statt bis zu sechs: Medaillen für die ersten drei, ein Punktebalken, die Plätze 1 bis 4 in eigenen Spalten und der Abstand zum Platz davor.
- **Seelenband auf der Übersicht (6):** Der Drache mit Seelenband und die Ruheständler stehen auf der Übersicht jetzt 2,2-mal so groß. Maßstabsgetreu neben den Häusern waren sie kaum zu erkennen.

## Wartet auf den neuen Stil

Die Stil-Sitzung zeichnet Räume und Requisiten um und ersetzt den Drachen-Renderer durch Papierfiguren ([Arbeitspakete](../grafik/papiertheater-umsetzung.md#3-arbeitspakete)). Die folgenden Punkte gehören in deren Abnahme. Im alten Stil werden sie nicht mehr repariert.

### Maßstab der Räume

Befund 7. Zuordnung: Arbeitspaket 4 (Räume) und 5 (Sprites).

- **Achtung, Zielkonflikt:** Das Verfahren der Stil-Sitzung zeichnet Räume deckungsgleich um, damit Anker und Masken weiter passen. Ein deckungsgleich umgezeichneter Raum behält seine Maßstabsfehler. Räume mit Maßstabsfehlern müssen deshalb neu aufgebaut werden; danach werden ihre Anker neu gesetzt.
- **Bekannte Fehler:**
  - Stall: Die Strohballen neben den Menschen sind viel zu groß.
  - Händlerhof: Das Gatter der Händlerin ist viel zu klein für Drachen.
- **Durchsicht aller Räume:** Vor dem Umzeichnen jeden Raum in jeder Ausbaustufe am Menschen messen und eine Liste der Räume anlegen, die neu aufgebaut werden. Der Auftraggeber rechnet damit, dass es viele sind.
- **Abnahmekriterium:**
  1. Jeder Gegenstand passt zum Menschen im selben Bild. Richtwerte: Mensch 1,75 m, Tür 2 m, Strohballen kniehoch bis hüfthoch.
  2. Tore, Gatter, Boxtüren und Wege sind groß genug für den größten Drachen, der hindurch muss.
  3. Der [einheitliche Drachenmaßstab](../oberflaeche/raumansichten.md) bleibt erhalten.

### Drachen an der Boxtür und im Schlaf

Befunde 8 und 9. Zuordnung: Arbeitspaket 3 (Papierfiguren in der App).

- **Futterpose:** Der Kopf kommt über die Halbtür, die Schnauze liegt vor der Tür im Trog. Nur der vordere Trogrand darf die Schnauzenspitze verdecken. Dafür braucht der Trog eine eigene vordere Ebene.
- **Schlaf:** Das geschlossene Lid ist deckend und sitzt genau auf dem Auge. Vom offenen Auge ist nichts zu sehen.
- **Abnahmekriterium:** Beide Fälle für jede Art und für Jungtiere im Bildschirmfoto prüfen (Stall mit fressendem und mit dösendem Drachen, Box mit schlafendem Drachen).

### Gegenstände im Raum

Befunde 10 bis 12. Zuordnung: Arbeitspaket 5 (Sprites).

- **Betroffen:** die Gegenstände in der Stallbox, die Schierlampe in der Brutkammer, Zuchtbuch und Briefe im Kontor. Sie haben eine andere Perspektive als der Raum und wirken eingeklebt.
- **Regel:** Ein Gegenstand wird für seinen Platz gezeichnet: in der Perspektive, im Licht und in der Größe des Raums, in dem er steht. Das Verfahren „in situ gemalt“ aus den [Raumansichten](../oberflaeche/raumansichten.md) (Gerät direkt in den leeren Raum zeichnen, dann freistellen) gilt für alle Requisiten.
- **Abnahmekriterium:** Im Bildschirmfoto des Raums fällt kein Gegenstand durch Perspektive, Lichtrichtung, Linienstärke oder Größe heraus. Liegende Dinge (Buch, Briefe) liegen auf der Fläche, nicht davor.
- Die Platzhalter aus den [Beobachtungen](../beobachtungen/raeume-und-bilder.md#platzhalter-und-fehlende-bilder) (neue Laborgeräte, Zuchtbuch, Handbuch, Schreiber des Verbands) entstehen im selben Zug.

## Konzepte

### Bauen ohne Hammerschilder

Befund 15. Heute steht neben jedem Gebäude ein Schild mit Hammer; ein Klick öffnet den Ausbau.

**Vorschlag: der Bautisch im Kontor.**

- Im Kontor steht ein Zeichentisch mit Bauplänen, Zirkel und Lineal. Er öffnet die Baupläne: alle Gebäude mit ihrer Stufe, dem Bild der nächsten Stufe, Kosten und Nutzen.
- Gebaut wird nur dort. Das Bauen bekommt so einen festen Ort, wie Post und Finanzen.
- Auf der Übersicht verschwinden alle Schilder. Ein freier Bauplatz ist mit Pflöcken und Schnur abgesteckt; ein Klick darauf öffnet denselben Bauplan.
- Ist ein Ausbau bezahlbar, liegt auf dem Bautisch ein aufgerollter Plan mit Band. Das ist das einzige Signal, und es steht im Raum statt in der Landschaft.
- Nach einem Ausbau steht eine Woche lang ein Gerüst am Gebäude.

**Alternative: die Baumeisterin.** Eine Person in der Stadt nimmt Aufträge an, wie die Händlerin. Das gibt dem Bauen ein Gesicht, kostet aber einen Weg in die Stadt für jede Entscheidung und ein weiteres Porträt. Als Zwischenweg kann sie nach einem Auftrag eine Woche lang auf der Baustelle stehen.

**Empfehlung:** Bautisch und abgesteckte Bauplätze. Die Baumeisterin als Figur auf der Baustelle ist eine spätere Zugabe.

**Umgesetzt (2026-11-13):** Die Bauschilder sind weg. Im Kontor steht der Bautisch; ein aufgerollter Plan mit Band zeigt, dass ein Ausbau bezahlbar ist. Er öffnet das Fenster „Baupläne“ mit allen Gebäuden. Bautisch und Plan sind gezeichnete Platzhalter und warten auf den neuen Stil. Offen: Gerüst nach dem Ausbau, Baumeisterin.

**Nachtrag (2026-11-13, Auftraggeber):** „Bei der Übersicht sind die vorgezeichneten Bauplätze nicht nötig, da nun über den bautisch gebaut wird.“ Die abgesteckten Bauplätze sind entfernt (`3ccfa91`), ebenso der Abschnitt „Freie Bauplätze“ im Fenster Baupläne. Die umgezeichnete Übersicht zeigt keine leeren Bauplätze.

### Trophäen und Hort

Befund 13. Heute stehen alle Pokale (Platz 1) und Rosetten (Platz 2 und 3) im Regal, alle in einer Form.

**Vorschlag in drei Schritten.**

1. **Eigene Formen.** Die Disziplin bestimmt die Form, die Liga das Material, der Platz die Stufe.

   | Merkmal | Ausprägung |
   |---|---|
   | Disziplin | Schau: Kelch mit Schleife · Rennen: geflügelte Figur · später Arena: Schild · Zielschießen: Scheibe mit Pfeil |
   | Liga | Dorf: Zinn auf Holzsockel · Regional: Messing mit Wappenband · Königlich: vergoldet mit Krone |
   | Platz | Platz 1: Pokal · Platz 2 und 3: Rosette in Silber und Bronze, wie bisher |
   | Einzelstücke | Meisterschaft, Gestüt des Jahres und Farbschlag bekommen je ein eigenes Stück (Wanderpokal, Ehrenteller, gerahmte Urkunde) |

2. **Stapel und Auswahl.** Gleiche Trophäen bilden ein Stück mit einer kleinen Plakette für die Anzahl. Das Regal zeigt wenige Plätze, etwa acht, dafür größer. Der Spieler wählt im Trophäenfenster, was ausgestellt ist; ohne Wahl stehen die wertvollsten Stücke dort. Der Rest liegt im Schrank darunter.
3. **Der Hort.** Ein eigener Raum hinter dem Kontor, als dritte Ausbaustufe oder als eigenes Gebäude: Trophäen, Urkunden, Fundstücke von Ausflügen, später Beute aus Jagd oder Schatzsuche. Er ist der Hort des Drachenzüchters und passt zum geplanten Hort der Drachen in Phase 5.

**Umgesetzt (2026-11-13):** Schritt 1 und 2 mit gezeichneten Platzhaltern. Gleiche Trophäen (Liga, Disziplin, Platz) bilden einen Stapel mit Plakette. Meisterschaft, Ehrung der Jahreswertung und Farbschlag sind Einzelstücke. Das Regal hat acht Plätze; im Trophäenfenster wählt der Spieler die Stücke, „Automatisch“ stellt die wertvollsten hinein. Die Wahl steht im Spielstand (optionales Feld, Version bleibt 5). Offen: der Schrank für nicht ausgestellte Stücke, die echten Bilder.

**Empfehlung:** Schritt 1 und 2 bis 1.0, zusammen mit den neuen Requisiten des Papiertheaters. Schritt 3 kommt in Phase 5 in die Planung, sobald feststeht, was außer Trophäen hineingehört; bis dahin steht er im [Ideen-Pool](../ideen-pool.md).

### Kinderstube als eigener Bereich

Befund 14. Heute ist die Kinderstube ein Stück Wand im Bruthaus.

**Vorschlag:** Das Bruthaus wird ein Panorama wie der Stall. Rechts neben den Nestern liegt die Kinderstube als eingerichteter Bereich: Strohlager, niedriger Zaun, Kletterbalken, Spielzeug, eine warme Lampe. Man scrollt hinüber oder klickt auf einen Durchgang.

- Die Technik gibt es schon: Der Stall ist ein Panorama.
- Die Plätze bleiben wie entschieden (einer, ab Bruthaus-Stufe 3 zwei). Jede Ausbaustufe des Bruthauses richtet die Kinderstube etwas reicher ein.
- Das Bild ist ein neuer Aufbau und entsteht mit den Räumen des Papiertheaters (Arbeitspaket 4).

### Briefkasten statt Briefsymbol

Befund 16. Heute schwebt ein Briefumschlag mit Zahl über dem Kontor, aber nur bei ungelesener Post.

**Vorschlag:** Am Weg vor dem Kontor steht immer ein Briefkasten. Die Fahne ist oben, wenn neue Briefe da sind, sonst unten. Ein Klick öffnet die Post. Die Zahl der Briefe steht weiter in der Leiste und in der Statuszeile, nicht mehr im Bild.

- Das Requisit braucht zwei Zustände (Fahne oben, Fahne unten) und entsteht mit den Sprites des Papiertheaters (Arbeitspaket 5).

## Entscheidungen vom 2026-11-13

1. **Bauen:** Bautisch im Kontor. Angenommen. Die abgesteckten Bauplätze entfallen nach dem Nachtrag des Auftraggebers; gebaut wird nur am Bautisch.
2. **Trophäen:** Formen nach Disziplin und Liga, Stapel und eigene Auswahl bis 1.0. Angenommen. Der Trophäenraum bleibt für Phase 5 im Ideen-Pool.
3. **Kinderstube:** Bruthaus als Panorama mit eingerichteter Kinderstube. Angenommen; das Bild entsteht mit dem neuen Stil.
4. **Briefkasten** mit Fahne am Weg vor dem Kontor. Angenommen; das Requisit entsteht mit dem neuen Stil.
5. **Lebensdauer:** Ein Spieljahr dauert beim Auftraggeber etwa zehn Minuten. Ein Drache begleitet den Spieler heute also zweieinhalb bis gut drei Stunden. Die Lebensdauer wird nicht gekürzt; der Auftraggeber findet ein sehr langes Drachenleben passend, weil man eine Bindung aufbaut. Ob und wie sie verlängert wird, steht in den [Beobachtungen](../beobachtungen/drachenleben-und-abenteuer.md).

### Zwei Horte

Frage des Auftraggebers: Wohin kommen die Dinge, die man mit dem Drachen auf Ausflügen findet?

- **Der Hort des Drachen** liegt in seiner Box ([Drachenleben](../systeme/drachenleben.md#hort)). Dorthin kommt, was der Drache findet oder geschenkt bekommt. Er gehört dem Drachen und hebt seine Stimmung.
- **Der Raum des Züchters** zeigt, was dem Gestüt gehört: Trophäen, Urkunden, später Beute aus Jagd oder Schatzsuche.
- **Die Verbindung:** Beim Abschied eines Drachen wandert das schönste Stück seines Horts als Andenken in den Raum des Züchters.
- **Name (entschieden 2026-11-13):** Der Hort bleibt beim Drachen, der Raum des Züchters heißt „Trophäenzimmer“.

