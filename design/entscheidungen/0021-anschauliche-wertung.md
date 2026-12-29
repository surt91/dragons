# 0021 – Anschauliche Wertung: Rennzeit und Schießpunkte direkt aus dem Minispiel, Richterpunkte in der Schau

- Status: angenommen (Richtung vom Auftraggeber entschieden am 2026-11-15); die Einzelheiten – Modelle, Stellwerte, Korridorbreite der Schau – sind ein Vorschlag und warten auf seine Spieltests
- Datum: 2026-11-15
- Geändert durch: [ADR 0044](0044-bodenrennen-ohne-tore.md), [ADR 0067](0067-dem-coach-zuschauen.md) (Ergebnis von Personal und Assistenzmodus) – was dort entschieden ist, gilt vor diesem ADR
- Ersetzt: [ADR 0002](0002-minispiele-leistungskorridor-und-coaches.md) für Rennen und Zielschießen (Leistungskorridor, „Minispiele liefern nur p“). Für die Schau gilt ADR 0002 weiter, mit breiterem Korridor.
- Ergänzt: [ADR 0014](0014-ein-selbst-gefuehrter-start-je-veranstaltung.md) (Startaussicht), [ADR 0018](0018-zielschiessen.md) (Wertung des Zielschießens)
- Betrifft: [Wettbewerbe](../systeme/wettbewerbe.md), [Texte und Hilfen](../oberflaeche/texte-und-hilfen.md), [Balancing](../balancing.md)

## Kontext

Spieltest des Auftraggebers am 2026-11-15: Die Auswertung aller Minispiele „wirkt sehr mathematisch“. Man sah Basiswert, Korridor, „Leistung 0,85“ und eine Rangliste mit abstrakten Zahlen („39,7 / 36,7“). Was der Spieler im Minispiel zählte (Zeit, Ringe, Takt), war nicht das, was verglichen wurde. Er fragte: Wie gewinnt man? Gewinnt der Drache mit den meisten Punkten? Kann man vor dem Rennen sehen, welche Zeit man schlagen muss? Hält der Richter nach jeder Runde eine Note hoch?

Der erste Entwurf wollte den Korridor als einzige Wahrheit behalten und nur anschaulich abbilden. Das geht in Rennen und Zielschießen nicht ehrlich: Das Ergebnis im Korridor ist an beiden Enden begrenzt und hat ein kleines Rauschen, die Uhr des Minispiels kann ihm also nicht entsprechen; Punkte je Schuss, die sich zum Endwert summieren, brauchten einen „Grundwert“ von rund 90 %, der nichts mit dem Schießen zu tun hat. Der Auftraggeber hat daraufhin den direkten Weg gewählt. Seine Begründung: Die Werte des Drachen wirken im Minispiel selbst. Ein langsamer Drache fliegt sichtbar langsamer, ein unruhiger Schütze wackelt mehr, als der beste Spieler ausgleichen kann. Den Korridor als sichtbaren Rechenschritt nennt er rückblickend eine Fehlentscheidung.

## Entscheidung

### 1. Eine Wertung je Disziplin, in ihrer eigenen Einheit

| Disziplin | Einheit | Besser ist | Woher |
|---|---|---|---|
| Rennen (Flug und Boden) | Zeit in Sekunden, auf Hundertstel | weniger | direkt aus dem Minispiel |
| Zielschießen | Punkte, ganze Zahlen | mehr | direkt aus dem Minispiel |
| Schau | Richterpunkte, eine Nachkommastelle | mehr | Leistungskorridor (ADR 0002) |

Die Tabelle steht an einer Stelle (`WERTUNG` in `packages/kern/src/spiel/daten/wettbewerb.ts`, `satisfies Record<Disziplin, …>`). Der Kampf muss dort eine Wertung bekommen, sobald es ihn gibt; er soll von Anfang an direkt gewertet werden. Der Kern rundet jedes Ergebnis auf genau die Stellen der Anzeige. Was gleich aussieht, ist deshalb gleich, und Gleichstand teilt sich den Platz (`platzUnter`). Das gilt für Preisgeld, Ruf, Ranglisten, Archiv und Jahreswertung; ein geteilter Platz bringt dort jedem die Punkte dieses Platzes.

### 2. Rennen: Die Zeit ist die Wertung

- **Alle Starter fliegen dieselbe Strecke.** Sie folgt aus dem Seed des Spiels, dem Festtag, der Liga und dem Streckenprofil. Flug- und Bodenrennen teilen sie. Länge, Torabstand und Höhensprünge stehen je Profil in `RENNSTRECKEN`: Der Sprint ist kurz, die Langstrecke lang, der Bergpass hat enge Tore mit großen Sprüngen.
- **Der Drache bestimmt das Tempo im Spiel.** Das Reisetempo folgt aus dem Rennwert: dem bisherigen Renn-Basiswert mit Attributen nach Strecke, Tagesform, Erfahrung, Alter und Techniken. Es ist `Bezugstempo · (Rennwert / Bezugswert) ^ Exponent`, Startwert für den Exponenten 0,6. Wendigkeit trägt das Steigen, Ausdauer (am Boden mit Panzerung) die Energie. Bindung und Eigenheiten verschieben das Tempo um denselben Anteil, um den sie früher die Korridor-Obergrenze verschoben.
- **Gegner, Personal und Assistenzmodus** bekommen ihre Zeit aus denselben Regeln. Für ihren Drachen laufen zwei kurze Simulationen auf der Strecke: ein sauberer Lauf ohne Taktik und ein bestmöglicher. Ihre Führungsgüte p legt die Zeit dazwischen. Das ist dieselbe Stückelung wie früher beim p der Minispiele: p = 0,3 ist der saubere Lauf, p = 1 der beste, p = 0 liegt 12 % über dem sauberen. p kommt wie bisher aus dem Skill des Coaches bzw. ist 0,5 im Assistenzmodus. Die verborgene Tagesform der Gegner (± 3 %) wirkt auf ihre Zeit.
- **Der selbst geführte Start** liefert die Rennzeit des Minispiels (Ankunft plus Strafzeit). Der Kern prüft sie: Sie muss eine Zahl sein und darf nicht deutlich unter dem besten Lauf dieses Drachen liegen. Am Bezug misst er auch die Führungsgüte p, für die Worte im Ergebnis.
- **Zucht bleibt das Wichtigste** (Eigenschaftstest): Mit mittlerer Führung schlägt ein gleich gebauter Drache mit 35 % mehr Rennwert jeden schwächeren mit bester Führung. Hat der schwächere die viel bessere Ausdauer und Wendigkeit (90 gegen 10), braucht es 45 %. Zum Vergleich: Im alten Korridor (± 15 %) waren es 15 %. Die Zeit hängt aber nicht linear am Rennwert, und der Rennwert enthält Ausdauer und Wendigkeit schon zum Teil. Ob das Rennen damit zu sehr vom Können abhängt, zeigt die Langzeit-Probe (unten); den Exponenten kann man ohne Umbau anheben.

### 3. Zielschießen: Die Punkte sind die Wertung

- **Zehn gleich breite Ringe zählen 10 bis 1** wie auf einer echten Scheibe. Ein zersprungener Krug zählt 10, einer mit Sprung 3, ein Fehlschuss 0 (`SCHUSS_PUNKTE`). Was das Banner nach dem Schuss zeigt, kommt in die Summe; die Summe ist die Wertung.
- **Ziele und Wind sind für alle gleich**, wie bisher. Der Drache macht das Zielen leichter oder schwerer: ruhige Hand, kräftiger Odem, Reichweite, Schwenk. Erfahrung, Tagesform, Techniken, Bindung und Eigenheiten heben bzw. senken seine Zielwerte um ihren Anteil.
- **Gegner und Personal** bekommen Punkte aus zwei simulierten Schützen mit ihrem Drachen, wie im Rennen: einem bestmöglichen und einem sauberen ohne Gespür. Ihre Führungsgüte legt die Punkte dazwischen. **Gegner bleiben unter der Höchstpunktzahl:** Ihre Güte ist auf 0,92 begrenzt (`FUEHRUNG.gegnerHoechstens`). Damit lassen auch Spitzengegner Punkte liegen; ein Test verlangt, dass weniger als 2 % aller Gegner die volle Punktzahl erreichen. Der beste Schütze mit einem guten Drachen kann sie erreichen.
- Das Zielschießen ist damit die Disziplin, in der das Können am meisten ausgleicht. So hat es der Auftraggeber gewollt; die Feinabstimmung kommt aus seinen Spieltests. Die Stellwerte stehen in `daten/minispiele.ts` (Schießstand) und `daten/wettbewerb.ts` (NPC-Felder).

### 4. Schau: Korridor mit Richterpunkten nach jeder Runde

- Die Schau behält den Leistungskorridor. Absolute Punkte für eine Vorführung gibt es nicht; das Aussehen entscheidet.
- **Der Korridor wird breiter: ± 12 % statt ± 8 %** (Vorschlag). Zwischen der schwächsten und der besten Vorführung liegen dann 24 % des Basiswerts statt 16 %, bei einem Basiswert von 70 also rund 17 Punkte statt 11. Eine gute Runde bringt sichtbar mehr als eine misslungene. Folge für die Garantie: Ein Drache mit perfekter Vorführung schlägt einen überlegenen mit mäßiger Vorführung (p = 0,4), solange dessen Basiswert weniger als 15 % höher ist. Bisher lag diese Grenze bei 10 %. Ist der Basiswert mehr als 27 % höher, entscheidet die Vorführung gar nicht mehr; bisher waren es 17 %.
- **Was der Spieler sieht:** Zu Beginn steht die Erscheinung fest, das ist das Ergebnis bei der schwächsten Vorführung. Nach jeder Runde hält der Richter eine Papptafel mit den Punkten dieser Runde hoch. Die Runden zählen so viel, wie die Vorführung bis dahin das Ergebnis gehoben hat. Erscheinung plus alle Runden ergibt genau das Ergebnis in der Rangliste; das kleine Rauschen gehört zur Erscheinung. Diese Aufteilung macht die App aus der Kern-Abfrage des Ergebnisses bei einem p; sie rechnet nichts Eigenes.

### 5. Was der Spieler vor, im und nach dem Start sieht

- **Vor dem Start (Anschlagbrett):** In der Einheit der Disziplin, was zu schlagen ist: die beste erwartete Zeit bzw. Punktzahl im Feld und was fürs Podest reicht. Erwartet heißt ohne die verborgene Tagesform. Die Einschätzung (Favorit, Podestkandidat, Außenseiter, chancenlos) bleibt. Mit Messstand kommen die eigenen erwarteten Ergebnisse bei schwachem, mittlerem und geübtem Spiel dazu, statt Basiswert und Korridor.
- **Beim Auftakt des Minispiels:** Die anderen sind schon angetreten. Ihre Ergebnisse stehen fest und werden gezeigt: Bestzeit bzw. Höchstpunktzahl und Podest. Dazu kommt der Anteil des eigenen Drachen: im Rennen das Tempo, beim Schießen die Ruhe der Hand, in der Schau die Erscheinung.
- **Im Minispiel:** Im Rennen ist die Uhr die Rennzeit. Marken auf einer Leiste zeigen, wie weit die Gegner bei gleicher Zeit wären. Beim Schießen zählt jeder Schuss sichtbar Punkte, eine Tafel zeigt die Summe und den Platz im Feld. In der Schau hält der Richter nach jeder Runde eine Tafel hoch.
- **Nach dem Start (Abschluss und Ergebnisfenster):** Die Rangliste aller Starter in der Einheit, mit Abständen zum Besten („+2,31 s“, „−4“). Ein kurzer Satz sagt, was den Ausschlag gab: der Drache stark, ebenbürtig oder unterlegen im Feld (Platz bei mittlerer Führung) und die Führung hervorragend, gut, ordentlich oder schwach (Führungsgüte p). Die Kennzahlen p, Basiswert, Korridor und Bezugsläufe stehen nicht mehr in der ersten Ebene. Wer sie sehen will, klappt die Aufschlüsselung auf; was sie bedeuten, steht im Katalog.
- **Überall sonst** (Begegnungen, Urkunde, Lebensbuch): das Ergebnis in der Einheit, z. B. „Erster Start: Dorfrennen, Platz 3 von 8 mit 52,41 s.“ Die Jahreswertung zählt weiter Plätze.

### 6. Schnittstelle Kern – Minispiel

- Das Minispiel übergibt im Rennen `{ zeit }` und im Zielschießen `{ punkte }` an `werteStartAus`, in der Schau weiter p. Zahl (p) und `'coach'` bleiben für Personal, Assistenzmodus, Proben und Vorführstände.
- Die Logik von Rennen und Zielschießen (Strecke, Physik, Piloten, Schießstand, Schützen) liegt jetzt im Kern (`minispiele/rennlauf.ts`, `minispiele/schiessstand.ts`, Stellwerte in `daten/minispiele.ts`). Nur so kann der Kern Gegner und Personal nach denselben Regeln rechnen. Die App zeichnet und nimmt Eingaben an. Die Bezugsläufe sind kurze Simulationen (rund 2 ms je Gegnerfeld) und werden zwischengespeichert.
- `startvorbereitung` liefert die Aufgabe des Minispiels mit dem Bezug des Drachen und das Feld mit den Ergebnissen der anderen.

### 7. Alte Spielstände

Kein Versionssprung. Neue Ergebnisse und Begegnungen in Rennen und Zielschießen tragen `direkt: true`. Fehlt das Feld, ist `ergebnis` die alte Leistungszahl (größer war besser). Alte Ranglisten bleiben lesbar und zeigen „Wertung 39,7“ statt einer Einheit. Neue optionale Felder am Ergebnis (`basiswert`, `korridor` nur Schau, `platzMittel`) und `Start.korridor` (nur noch Schau) haben eine festgelegte Bedeutung, wenn sie fehlen (Regel 5 des Kerns). Ein Festtag, der beim Laden halb ausgetragen ist, reiht frühere eigene Starts alter Wertung nicht mehr ein. Dasselbe gilt für die Jahreswertung, auch die des laufenden Jahres: Wird ein alter Stand mitten im Jahr geladen, zählen dessen frühere Rennen und Schießen dort nicht mehr.

## Verworfen

- **Korridor als Wahrheit, anschaulich abgebildet** (erster Entwurf): Die Uhr des Rennens und die Summe der Schüsse ließen sich nicht ehrlich mit dem begrenzten und verrauschten Korridor-Ergebnis in Deckung bringen. Es hätte einen versteckten zweiten Rechenschritt gebraucht.
- **Gegnerzeiten aus einer Formel** statt aus simulierten Bezugsläufen: Eine Formel hätte zur Mechanik des Minispiels nur ungefähr gepasst. Die Simulation ist dieselbe Regel und schnell genug.
- **Eine Strecke je Drache** (bisher passte sich die Strecke dem Tempo des Drachen an, damit jedes Rennen gleich lang dauerte): Für eine gemeinsame Rangliste müssen alle dieselbe Strecke fliegen. Ein langsamer Drache braucht dafür nun sichtbar länger.
- **Drei Richter mit getrennten Noten** in der Schau: Das wäre schön, verlangt aber eine zweite Aufteilung ohne eigene Bedeutung. Ein Richter mit einer Tafel je Runde reicht für die Nachvollziehbarkeit.

## Konsequenzen

- Positiv: Der Spieler sieht, wie man gewinnt. Er kennt die Zeit bzw. Punktzahl, die er schlagen muss, und die Rangliste nennt die Werte der Gegner. Zwischenstände ergeben genau den Endwert.
- Positiv: Personal, Assistenzmodus und Gegner stehen in derselben Einheit wie der Spieler, aus denselben Regeln.
- Die Balance ist neu eingestellt. Die Langzeit-Probe vergleicht vorher und nachher ([Balancing](../balancing.md)). Die Feinabstimmung des Zielschießens macht der Auftraggeber mit Spieltests.
- Eine Änderung an der Mechanik eines Minispiels ändert jetzt auch die Ergebnisse der Gegner. Das ist gewollt, denn es gibt nur eine Wahrheit. Wer die Mechanik ändert, muss aber die Probe neu laufen lassen.
- Der Kampf soll von Anfang an direkt gewertet werden: Sein Ergebnis kommt aus dem Duell, Gegner und Personal rechnen mit derselben Kampflogik.

## Nachtrag 2026-12-10: Was ein Start speichert

Vor 1.0 aufgeräumt: Ein offener Start speichert nur, was seine Disziplin braucht. Die Schau legt bei der Nennung Basiswert, Korridor und das Rauschen der Richter fest (`Start.schau`); so ergeben die Zwischenstände des Minispiels genau den Endwert, auch wenn sich der Spielstand bis zur Auswertung ändert. In Rennen und Zielschießen ist der Basiswert nur Auskunft und wird berechnet, nicht gespeichert.
