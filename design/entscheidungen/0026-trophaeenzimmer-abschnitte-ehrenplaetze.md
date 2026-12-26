# 0026 – Trophäenzimmer überarbeitet: Raum aus Abschnitten, Plätze nur beim Zeigen, Ziehen im Raum, Ehrenplätze, hohes oberstes Fach

- Status: angenommen (alle Wahlen unter „Vorläufig, abzunehmen“ vom Auftraggeber am 2026-12-07 abgenommen; was spätere ADRs ändern, gilt dort. Vorher: umgesetzt in Kern und App mit Platzhalter-Skizzen; was der Auftraggeber am 2026-11-17 entschieden hat, steht so da, alles andere unter „Vorläufig, abzunehmen“)
- Datum: 2026-11-17
- Geändert durch: [ADR 0030](0030-kontor-arbeitswand-pinnwand-aktenschrank.md) – was dort entschieden ist, gilt vor diesem ADR
- Ergänzt und ändert: [ADR 0023](0023-trophaeenzimmer-im-kern.md) in den Punkten Ehrenplatz (jetzt mehrere), Größe großer Pokale (Darstellung), Erscheinen leerer Plätze, Raumbild und Bedienung; die Grundsätze von 0023 (Verweise statt Kopien, abgeleitetes Lager, Raster) gelten weiter
- Betrifft: [Trophäenzimmer](../systeme/trophaeenzimmer.md), [Raumansichten](../oberflaeche/raumansichten.md), [Räume und Bilder](../beobachtungen/raeume-und-bilder.md#platzhalter-und-fehlende-bilder) (Bildliste)

## Kontext

Rückmeldung des Auftraggebers vom 2026-11-17 zum gemalten Trophäenzimmer: Die leeren Plätze an den Wänden sollen nicht sichtbar sein („Es reicht, wenn beim Hovern ein Indikator erscheint“); Vitrine und Pokalschrank ließen sich „anscheinend nicht per Drag and Drop“ sortieren; der große Pokal brauche „anscheinend 4 Plätze“, optisch nur 2, und sei nicht größer als die anderen; in der Demo passe nichts in die Vitrine; die Truhe stehe im Raum statt an der Wand; Bildnisse überdeckten einen Teil des Rahmens; am Regal schließe der Hintergrund nicht sauber an; das Zimmer dürfe mit jedem Ausbau epischer werden (andere Tapete erlaubt, das tiefe Rot gefällt), schon die erste Stufe mit „Grund-Epicness“; später könnten epische Abenteuer einen Abschnitt anbauen (Skelett eines besiegten Skelettdrachen), dafür müsse der Hintergrund „kachelbar“ sein.

Zu den großen Pokalen hat er nachgelegt: „Ich hätte gerne, dass das oberste Regal im Schrank Pokale der Höhe 2 aufnehmen kann. Zusätzlich dürfen aber auch Ehrenplätze existieren. Vielleicht auch mehr bei höheren Stufen“ und „Pokale sollen ihre eigene inhärente Größe haben: Wenn ein kleiner Pokal oben steht, bleibt er klein. Ein großer Pokal passt nur oben.“

Befund vor der Änderung:
- **Ziehen:** Im Einräumen-Fenster ging HTML-Drag-and-Drop mit der Maus (in Chromium und Firefox nachgeprüft), auf Berührung nicht. Im Raum selbst ließ sich gar nichts ziehen: Ein Klick auf ein Stück öffnete das Fenster. Der Durchspieltest war grün, weil er nur im Fenster zog (`page.dragAndDrop` von Liste zu Raster) – das, was der Auftraggeber im Raum versucht hat, prüfte er nicht.
- **Großer Pokal:** Im Kern zwei Plätze breit im obersten Fach (`TROPHAEEN_GROESSE.gross`). In Stufe 2 hat das oberste Fach vier Plätze; zwei große Stücke (Meistertitel und ein Stück der Königlichen Liga) füllten es ganz – die „4 Plätze“. Gezeichnet wurde jedes Stück nach der Höhe seines Bilds, also nicht größer als ein Pokal.
- **Anschluss am Regal:** Stufe 2 und 3 waren das Bild der Stufe 1 mit eingesetzten, neu gemalten Möbeln (weiche Naht, Farbversatz); dort sah man die Kante.
- **Rahmen:** Das Bildnis stand in 0,70 × 0,72 der Rahmengröße, die lichte Weite des gemalten Rahmens ist nur 0,61 × 0,69 und sitzt nicht mittig.
- **Vitrine im Vorführstand:** Das Horn lag in der Truhe, war aber nur im Fenster aufstellbar; im Raum war die Vitrine leer und nicht bedienbar.

## Entscheidung

1. **Plätze sind unsichtbar** (Auftraggeber): Raumbild und Szene zeigen keine leeren Rahmen, Haken, hellen Stellen oder Felder. Freie Plätze erscheinen als Indikator beim Zeigen (auf einen freien Platz oder auf das Möbel, auch mit dem Tastaturfokus über die Liste „Dinge im Raum“) und während man zieht oder ein Stück gewählt hat (dann alle möglichen Plätze aus dem Kern). Die gemalten Bilder dürfen keine Plätze tragen.
2. **Ziehen im Raum mit Zeigerereignissen** (pointerdown/move/up mit eigener Ziehdarstellung, `lib/ziehen.ts`) für Maus, Finger und Stift – im Raum und im Einräumen-Fenster; HTML-Drag-and-Drop entfällt. Die Bühne bekommt dafür „Einlagen“ je Raum (`buehne/einlagen.ts`, vollständig über alle Räume); die des Trophäenzimmers hält Plätze, Griffe und die Leisten von Truhe und Schubladenschrank. Was möglich ist und warum nicht, sagt der Kern (`moeglicheLagen`, `moeglicheEhrenplaetze`, `pruefe…`); die App ordnet nur Ziel und Aktion zu (`lib/trophaeenzimmer.ts`). Antippen–Antippen und die Tastatur (über die Fenster) bleiben vollwertig.
3. **Das oberste Fach des Pokalschranks ist doppelt so hoch** und nimmt große Pokale auf; große Pokale passen im Schrank nur dort (Entscheidung des Auftraggebers vom 2026-11-17). Normale Pokale dürfen dort ebenfalls stehen.
4. **Die Größe gehört zum Stück** (Auftraggeber): Jedes Stück wird überall gleich groß gezeichnet – im Schrank, auf dem Ehrenplatz, in der Vitrine, in der Ziehdarstellung; die Leiste der Truhe zeigt es in einem festen Bruchteil davon. Die Angabe steht an einer Stelle (`stueckMass` in `raeume/trophaeen.ts`): kleiner Pokal ein Platz, großer Pokal zwei Plätze breit und so hoch wie das oberste Fach, Fundstück nach den Feldern seiner Seltenheit, jeweils ins Bild eingepasst. Ein Test prüft es.
5. **Ehrenplätze** (Auftraggeber: „Zusätzlich dürfen aber auch Ehrenplätze existieren“): Podeste frei im Raum, Zahl wächst mit der Kontor-Stufe; auf jedem darf jede Trophäe und jedes Fundstück stehen. Der Ehrenplatz auf dem Schubladenschrank geht darin auf. Im Kern ist es das optionale Feld `ehrenplaetze` (Platz und Stück); fehlt es, gilt das alte `ehrenplatz` als Platz 0 – kein Versionssprung (Kern-Regel 5, Ausnahme). Solange der Pokalschrank automatisch ist, stellt die Automatik die wertvollsten großen Trophäen auf die freien Ehrenplätze; von ihr belegte Plätze darf der Spieler überstellen.
6. **Raum aus Abschnitten** (Auftraggeber: „kachelbar“): Ein Abschnitt ist Daten – Kennung, Breite, Bildschlüssel, Möbel und Plätze, Bedingung, unter der es ihn gibt (`ABSCHNITTE` in `raeume/daten/trophaeenzimmer.ts`). Der Raum reiht die vorhandenen Abschnitte aneinander, die Breite folgt daraus; Kacheln des Hintergrunds, Anker und Flächen verschieben sich mit. An jeder Grenze laufen Decke, Täfelung und Fußleiste auf festen Höhen durch, und ein Rand bleibt neutrale Wand (`ANSCHLUSS`). Ein Anbau ist ein neuer Eintrag; eine neue Möbelart verlangt der Compiler in `moebelEintragen`. Gebaut ist nur das Grundzimmer (Eingang, Ehrenhalle, Vitrine, Erinnerungen); ein Test baut einen Abschnitt nur zum Prüfen an.
7. **Aussehen je Stufe frei** (Auftraggeber): Jeder Abschnitt hat je Kontor-Stufe ein eigenes Bild (`<abschnitt>-<stufe>`), die Möbel sind darin leer gemalt. Die Stufen müssen außerhalb der Möbel nicht gleich sein und dürfen mit dem Ausbau epischer werden; Rot ist der Ausgangston. Rahmen, Stücke und Wandstücke bleiben eigene Ebenen. Begründung: Ein Bild je Abschnitt und Stufe schließt nur an festen, neutralen Linien an statt an einer Naht mitten im Bild (der Fehler am Regal); die Plätze bleiben im Raster, weil die Skizze jedes Bilds aus derselben Geometrie entsteht (`layout.TROPHAEENZIMMER`, im Test abgeglichen). Verworfen: Möbel als eigene Ebenen über einer gemeinsamen Wand – die Möbel müssten in situ mit Schatten und Licht gemalt und freigestellt werden, ohne Gewinn, solange sich die Möbel nur mit der Stufe ändern.
8. **Die Truhe steht an der Wand**; das Bildnis bleibt in der lichten Weite des Rahmens (`RAHMEN.innen`, am Bild gemessen, Test).
9. **Leisten statt Fenster beim Ziehen:** Ein Klick auf Truhe oder Schubladenschrank öffnet ihre Leiste am rechten Rand der Bühne (sie verdeckt den Raum nicht; der Blick lässt sich daneben schieben). Ein Klick auf einen freien Platz öffnet die passende Leiste; ein Stück darin antippen stellt es dorthin. Die Fenster (Einräumen, Truhe, Schubladenschrank) bleiben für Liste und Tastatur und sind über „Liste“ und die Liste „Dinge im Raum“ erreichbar.

### Vorläufig, abzunehmen

- Zahl der Ehrenplätze je Stufe 1 / 2 / 4 (`TROPHAEENZIMMER_STUFEN.ehrenplaetze`).
- Rahmen der Stufe 3: 8 statt 9 (zwei Reihen zu vier passen in den Abschnitt); ein Bild im neunten Rahmen eines alten Stands liegt danach im Schubladenschrank.
- Großer Pokal zwei Plätze breit (so breit wird er doppelt so hoch gezeichnet).
- Abschnitte des Grundzimmers, ihre Breiten (1000, 1000, 800, 1000 px) und die Lage der Möbel; Podeste je Stufe an wechselnden Stellen (Stufe 1 mittig).
- Bedienung: Antippen eines Stücks wählt es und öffnet die Truhe; Antippen einer hängenden Erinnerung öffnet ihre große Ansicht (umhängen durch Ziehen oder über das Fenster).
- Stimmung je Stufe in der Bildliste (Grundzimmer mit Rot und Gold, dann Pilaster und Fries, dann Kassettendecke).
- Alternative zum Ehrenplatz-Modell (nicht gebaut): nur ein höheres Fach im Schrank für große Pokale, keine Podeste. Der Auftraggeber hat beides gewünscht.

## Konsequenzen

- Die gemalten Panoramen nach 0023 und ihr Verfahren (`werkzeuge/raeume/trophaeenzimmer.py`, Ausbau-Aufträge) sind entfernt; bis die Abschnitte gemalt sind, zeigt der Raum Platzhalter-Skizzen. Die genaue Bildliste steht in [Räume und Bilder](../beobachtungen/raeume-und-bilder.md).
- Alte Spielstände laden unverändert: Der eine Ehrenplatz wird Platz 0; große Pokale im obersten Fach bleiben dort; was nicht mehr passt, liegt in der Truhe (Grundsatz von 0023).
- Der Raumtitel bleibt beim Umstellen gleich (ein neuer Titel hieße für die Bühne „neuer Raum“ und stellte den Blick zurück); die Zahl der ausgestellten Stücke steht in der Statuszeile.
- Weitere Räume können eine Einlage bekommen, wenn sie mehr als Hotspots brauchen.

## Nachtrag 2026-11-17 (ADR 0030)

Im Kontor gibt es keinen Blick mehr auf den Pokalschrank und keine kleine Bildfassung der Trophäen: Die Trophäen stehen nur im Trophäenzimmer ([ADR 0030](0030-kontor-arbeitswand-pinnwand-aktenschrank.md)).

## Nachtrag 2026-11-17 (Spieltest 2, Nr. 24–26)

- **Meisterpokal nach Liga** (Auftraggeber): In der Dorfliga ist er klein und je Disziplin eigen, groß und prächtiger erst ab der Regionalliga. Der Kern sagt je Trophäenart, ab welcher Liga sie groß ist (`TROPHAEEN_FORM.grossAb`; `GROSS_IN_LIGA` entfällt). Bilder: kleiner silberner Pokal je Disziplin mit ihrem Zeichen auf dem Deckel, Regionalliga der große silberne, Königliche Liga ein großer goldener mit Krone (`MEISTERPOKAL_BILD` in `raeume/trophaeen.ts`). Alte Stände: Ein Dorf-Meisterpokal im obersten Fach bleibt stehen, jetzt einen Platz breit.
- **Ansehen ist die Vorgabe, Umräumen ein Modus** (Auftraggeber: „Umordnen in einem eigenen Bearbeiten-Modus, sonst Klick für Infos“). Ein Klick auf ein Stück öffnet das Fenster `stueck` mit seiner Herkunft aus dem Kern (`trophaeenHerkunft`: je Gewinn Woche, Veranstaltung, Drache, Platz; beim Fundstück Fund, Herkunft und Drache). Plätze, Leisten und Ziehen gibt es nur nach dem Schalter „Umräumen“ in der Einlage; die Tastaturwege über die Fenster bleiben. Punkt 9 oben („Antippen eines Stücks wählt es“) gilt nur noch im Modus.
- **Preisverleihung** (Auftraggeber: „genau den Pokal, der später im Trophäenzimmer steht“): Nach den Siegen eines Festtags liegt das Fenster `preisverleihung` unter dem Ergebnisfenster und erscheint beim Schließen; nach der Ehrung der Jahreswertung bietet der Brief es an. Die Stücke kommen aus `preiseAmFesttag` bzw. `preiseDerEhrung` – dieselben Schlüssel und dasselbe Bild wie im Zimmer, 1,5-fach gezeigt, damit der Größenunterschied bleibt.

### Vorläufig, abzunehmen

- Gestalt der kleinen Dorf-Meisterpokale (Silber wie der große, nicht Zinn wie die Dorfpokale) und des goldenen Königlichen.
- Preisverleihung nur für Siege (Platz 1) und Ehrungen; Rosetten für Platz 2 und 3 bekommen keine. Siege, die das Wochenende vom Personal austragen lässt (ohne „Starts austragen“), zeigen keine Preisverleihung.
- Schalter „Umräumen“ oben links im Raum; der Modus endet beim Verlassen des Zimmers.

## Nachtrag 2026-11-25 (Entscheidungen des Auftraggebers: Horn & Wand-Trophäen)

1. **Wilddrachenhorn flexibel ausstellbar:** Das Horn des uralten Wilddrachen darf sowohl an der **Wand** (Wandstück) als auch auf einem **Podest** (Ehrenplatz) oder in der **Vitrine** ausgestellt werden (noch umzusetzen).
2. **Passende Trophäen an die Wand:** Passende Trophäen und Schaustücke sollen ebenfalls an der Wand hängen können – je nach Stück wahlweise (wie das Horn) oder ausschließlich (noch umzusetzen).
3. **Farbschlag-Urkunde:** Bleibt bestätigt als Erinnerung „Zuchterfolg“ an der Erinnerungswand.

## Nachtrag 2026-12-26: Fundstücke stellen sich von selbst aus

Entscheidung des Auftraggebers: „Trophäen für die Vitrine sollen automatisch ausgestellt werden so wie die Pokale, solange noch Plätze frei sind.“ Ersetzt für Fundstücke den Satz „Neue Trophäen und Fundstücke liegen so von selbst im Lager“ ([ADR 0023](0023-trophaeenzimmer-im-kern.md), Punkt 3).

- Ein neues Fundstück kommt beim Fund auf die erste freie Stelle der Vitrine (`nimmFundstueckAuf`), sonst in die Truhe. Anders als beim Pokalschrank gibt es keinen Zustand „automatisch“: Die Stelle wird gespeichert wie eine selbst gewählte. So rückt nie etwas, die Regel gilt auch nach eigenem Umräumen, und das Spielstandsformat bleibt gleich.
- Was der Spieler in die Truhe legt, bleibt dort. Stücke, die vor dieser Änderung in der Truhe lagen, stellt das Spiel nicht nachträglich auf.
- Bannstücke sind ausgenommen: Sie stehen von selbst auf ihren Sockeln in der Halle des Wächters.
