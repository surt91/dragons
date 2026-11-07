# Vision

## Pitch

> Du führst ein kleines Drachengestüt. Eine Handvoll Drachen lebt bei dir, jeder mit eigenem Namen, eigenem Wesen und eigener Geschichte. Du ziehst sie auf, pflegst und trainierst sie, gehst mit ihnen auf Ausflüge und in die Arena, auf Schauen und zu Rennen. Ab und zu legt eines deiner Weibchen ein Ei. Was daraus schlüpft, entscheiden die Gene der Eltern und deine Wahl. So formst du über die Jahre eine **Zuchtlinie** und am Ende vielleicht eine eigene Rasse.

Das Spiel ist eine moderne, eigenständige Interpretation des Genres „Tierzucht-Simulation mit Wettbewerben“. Welt, Arten, Namen und Optik sind eigene Schöpfungen. Präsentiert wird es wie ein Management-Spiel der 90er: Man geht durch ein **gemaltes, begehbares Gestüt**, dessen Räume genau zeigen, was man besitzt ([ADR 0008](entscheidungen/0008-begehbares-gestuet-raumansichten.md)).

## Design-Säulen

1. **Wenige Drachen, echte Bindung** – Im Mittelpunkt stehen wenige Drachen, die den Spieler viele Jahre begleiten. Persönlichkeit, Bindung, Erfahrung und Erinnerungen machen jeden unersetzlich ([ADR 0007](entscheidungen/0007-wenige-drachen-tiefe-bindung.md), [Drachenleben](systeme/drachenleben.md)).
2. **Ein Gestüt zum Anfassen** – Jede Ansicht ist ein gemalter Raum. Alles, was der Spieler besitzt, ist darin zu sehen: Drachen, Futter, Geräte, Personal, Pokale. Ausgebaute Gebäude sehen prächtiger aus ([Raumansichten](oberflaeche/raumansichten.md)).
3. **Genetik als Puzzle** – Die Vererbung ist tief, folgt aber erlernbaren Regeln. Weil jedes Ei zählt, wird jede Verpaarung zu einer überlegten Entscheidung. Der Spieler wird selbst zum Genetiker und schaltet nach und nach Werkzeuge frei, die ihm Gene und Wahrscheinlichkeiten zeigen ([Forschung und Wissen](systeme/forschung-und-wissen.md)).
4. **Anlage × Aufzucht × Laufbahn** – Gene setzen das Potenzial. Futter, Training und Pflege bestimmen, wie viel davon ausgeprägt wird. Erfahrung und erlernte Techniken machen einen alten Drachen wertvoll, auch wenn sein Nachwuchs die besseren Gene hat.
5. **Entdeckung** – Eigenheiten und Vorlieben der eigenen Drachen, Hybride, seltene Mutationen, uralte Merkmale und am Ende eine eigene, anerkannte Rasse.
6. **Zucht entscheidet, Können verfeinert** – Minispiele machen Wettbewerbe erlebbar, das Ergebnis wird aber im Kern durch den Drachen bestimmt ([ADR 0002](entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md)).

## Core Loop

### Die Woche

```
  Post im Kontor ──► Woche planen ──────────────────► Wochenende ──► Wochenbericht
  (Briefe, Einladungen,   (Wochenprogramm je Drache,    (Wettbewerb,     (Briefe, Ereignisse,
   Aufträge, Rivalen)      persönliche Zuwendung:        Markttag oder    Entwicklung der
                           Training, Pflege, Spiel,      Ausflug)         Drachen)
                           Ausflug; Brut und Labor)
```

### Das Drachenleben (über viele Spieljahre)

```
  Ei ──► Schlupf & Namensgebung ──► Aufzucht (Bindung entsteht) ──► Laufbahn (Wettbewerbe,
  Ausflüge, Titel, Erfahrung) ──► gelegentlich Zucht ──► Veteran ──► Ruhestand und Mentor
  ──► Abschied, Porträt in der Ahnengalerie, Vermächtnis für die Linie
```

### Meta-Loop

Preisgelder, Verkäufe und Ruf → Gebäude ausbauen (sichtbar prächtiger: Stall, Bruthaus, Labor, Trainingsplatz) → Personal einstellen (Wissenschaftler, Coaches, Pfleger) → mehr Wissen und bessere Zuchtentscheidungen → höhere Ligen → eigene Rasse etablieren.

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
