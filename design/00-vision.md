# Vision

## Pitch

> Du führst ein kleines Drachengestüt. Eine Handvoll Drachen lebt bei dir, jeder mit eigenem Namen, eigenem Wesen und eigener Geschichte. Du ziehst sie auf, pflegst und trainierst sie, gehst mit ihnen auf Ausflüge und in die Arena, auf Schauen und zu Rennen. Legt eines deiner Weibchen Eier, wählst du am Ei, welches du selbst ausbrütest; die anderen schlüpfen bei Haltern, die dir davon schreiben. Über die Jahre züchtest du dem Ideal deiner Art entgegen, steigst von der Dorfliga bis in die Königliche Liga auf und formst eine **Zuchtlinie**, die in der ganzen Gegend lebt – und am Ende vielleicht eine eigene Rasse.

Das Spiel ist eine moderne, eigenständige Interpretation des Genres „Tierzucht-Simulation mit Wettbewerben“. Welt, Arten, Namen und Optik sind eigene Schöpfungen. Präsentiert wird es wie ein Management-Spiel der 90er: Man geht durch ein **gemaltes, begehbares Gestüt**, dessen Räume genau zeigen, was man besitzt ([ADR 0008](entscheidungen/0008-begehbares-gestuet-raumansichten.md)).

## Design-Säulen

1. **Wenige Drachen, echte Bindung** – Im Mittelpunkt stehen wenige Drachen, die den Spieler viele Jahre begleiten. Persönlichkeit, Bindung, Erfahrung und Erinnerungen machen jeden unersetzlich ([ADR 0007](entscheidungen/0007-wenige-drachen-tiefe-bindung.md), [Drachenleben](systeme/drachenleben.md)).
2. **Ein Gestüt zum Anfassen** – Jede Ansicht ist ein gemalter Raum. Alles, was der Spieler besitzt, ist darin zu sehen: Drachen, Futter, Geräte, Personal, Pokale. Ausgebaute Gebäude sehen prächtiger aus ([Raumansichten](oberflaeche/raumansichten.md)).
3. **Genetik als Puzzle** – Die Vererbung ist tief, folgt aber erlernbaren Regeln. Jedes Ei zählt und erzählt: Die Geräte zeigen schon im Ei, was es trägt, und auch die Eier, die bei Haltern schlüpfen, kommen als Brief mit Bild zurück. So wird jede Verpaarung zu einer überlegten Entscheidung, deren Ergebnis man sieht ([ADR 0012](entscheidungen/0012-jedes-ei-erzaehlt.md)). Der Spieler wird selbst zum Genetiker und schaltet nach und nach Werkzeuge frei, die ihm Gene und Wahrscheinlichkeiten zeigen ([Forschung und Wissen](systeme/forschung-und-wissen.md)).
4. **Anlage × Aufzucht × Laufbahn** – Gene setzen das Potenzial. Futter, Training und Pflege bestimmen, wie viel davon ausgeprägt wird. Erfahrung und erlernte Techniken machen einen alten Drachen wertvoll, auch wenn sein Nachwuchs die besseren Gene hat.
5. **Entdeckung** – Eigenheiten und Vorlieben der eigenen Drachen, Hybride, seltene Mutationen, uralte Merkmale und am Ende eine eigene, anerkannte Rasse.
6. **Zucht entscheidet, Können verfeinert** – Der Rassestandard beschreibt ein Ideal, von dem Wildtiere weit entfernt sind. Erst gezielte Zucht bringt eine Linie die Liga-Leiter hinauf ([ADR 0011](entscheidungen/0011-zucht-mit-ertrag.md)). Minispiele machen Wettbewerbe erlebbar, das Ergebnis wird aber im Kern durch den Drachen bestimmt ([ADR 0002](entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md); für Rennen und Zielschießen ersetzt durch [ADR 0021](entscheidungen/0021-anschauliche-wertung.md): dort zählt das Ergebnis des Minispiels direkt). Je Festtag führt der Züchter höchstens einen Drachen selbst ([ADR 0014](entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md)).

## Core Loop

### Die Jahreszeit

Die Woche ist die Recheneinheit, aber nicht mehr die Zugeinheit ([ADR 0013](entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md)). Der Spieler plant eine Jahreszeit, drückt „Weiter“, und die Zeit läuft bis zum nächsten Halt.

```
  Jahreszeit planen ──────► „Weiter“ ──────────► Halt ──────────────────► gebündelter Brief
  (Zuwendung: fünf          (die Wochen laufen,    (Festtag: melden, einen    (was seit dem letzten
   Schwerpunkte verteilen;   Personal und Pläne    Drachen selbst führen;     Halt geschah)
   drei besondere Tage;      arbeiten)             Gelege: Ei wählen;
   Brut, Labor)                                    Schlupf, Erwachsenwerden,
                                                   Brief mit Entscheidung)
```

- **Halte** sind Festtage, legebereite Weibchen, Gelege, Schlupf, Erwachsenwerden und Zuchtreife, Briefe mit Entscheidung, der Beginn einer Jahreszeit und Warnungen. Ein Einzelschritt um eine Woche bleibt jederzeit möglich.
- **Besondere Tage** setzt der Spieler einzeln ein: Ausflug, Technik üben, Schauvorbereitung, Brutpflege. Jeder ist ein Halt mit eigener Szene.
- **Festtage** geben dem Jahr einen Bogen: Dorffeste im Frühling, die Meisterschaft jeder Liga im Sommer, Markt und Zuchtplanung im Herbst, Hallenschau und Ausbau im Winter ([Kalender](systeme/wirtschaft-und-progression.md#zeit-und-kalender)).

### Zucht mit Ziel (über Generationen)

```
  Ideal auf der Standardtafel ──► Verpaarung (eigene Tiere, Rückdeckung, Deckkatalog)
  ──► Gelege: Auswahl am Ei (die Geräte sehen ins Ei)
        ├──► eigenes Ei ──► Kinderstube ──► behalten, vermitteln oder verkaufen
        │                                   ──► Laufbahn auf der Liga-Leiter: Dorf → Regional → Königlich
        └──► übrige Eier ──► Halter ──► Schlupfbrief ──► Zuchtbuch (zwölf Plätze)
                                                         ──► Farbschlag → Schlag → Rasse
```

- **Das Ziel** steht auf der Standardtafel: der gezeichnete Idealdrache der Art. Ein Gründerpaar trägt nie alle Ideal-Allele ([ADR 0011](entscheidungen/0011-zucht-mit-ertrag.md)).
- **Die Leiter** führt über drei Ligen. Die Gründer halten in der Dorfliga mit; für die höheren Ligen braucht es Nachwuchs aus gezielter Zucht.
- **Die Linie lebt in der Welt:** Nachwuchs bei Haltern schreibt Schlupfbriefe; wer ins Zuchtbuch eingetragen ist, zählt für Farbschlag und Rasse, und eingetragene Männchen können ein Weibchen im eigenen Stall decken ([ADR 0012](entscheidungen/0012-jedes-ei-erzaehlt.md)).

### Das Drachenleben (über viele Spieljahre)

```
  Ei ──► Schlupf & Namensgebung ──► Aufzucht (Bindung entsteht) ──► Laufbahn (Wettbewerbe,
  Ausflüge, Titel, Erfahrung) ──► gelegentlich Zucht ──► Veteran ──► Ruhestand und Mentor
  ──► Abschied, Porträt in der Ahnengalerie (Erinnerungswand), Vermächtnis für die Linie
```

### Meta-Loop

Preisgelder (je höher die Liga, desto mehr), Verkäufe und Ruf → Gebäude ausbauen (sichtbar prächtiger: Stall, Bruthaus, Labor, Trainingsplatz) → Personal einstellen (Wissenschaftler, Coaches, Pfleger) → mehr Wissen und bessere Zuchtentscheidungen → höhere Ligen (Dorf → Regional → Königlich) → Anerkennung in Stufen: Farbschlag, Schlag und am Ende eine eigene Rasse.

## Tonalität

- Gemütlich-strategisch, mit Raum für Tüftelei; kein Zeitdruck im Kern.
- Warm und persönlich: Die Drachen haben Namen, Launen und Lieblingsdinge; Ereignisse kommen als Briefe und kleine Szenen.
- Familienfreundlich: In Kämpfen gelten Turnierregeln – man gibt auf, man stirbt nicht. Verletzungen heilen mit der Zeit. Am Ende eines langen Lebens nimmt ein Drache würdevoll Abschied.
- Nostalgisch: gemalte Räume, ornamentale Rahmen und Klick-Entdeckungen wie in den Management-Spielen der 90er, aber mit moderner Bedienbarkeit.

## Zielgruppe

- Fans von Aufbau- und Managementspielen sowie Tierzucht- und Haustier-Simulationen
- Spieler, die gerne optimieren und Systeme durchschauen
- Spieler, die eine Beziehung zu ihren Tieren aufbauen wollen
- Durch schrittweise freigeschaltete Analysewerkzeuge auch für Einsteiger zugänglich
