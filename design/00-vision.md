# Vision

## Pitch

> Du führst ein Drachengestüt. Du verpaarst, brütest aus, fütterst, trainierst – und schickst deine Drachen in Arenen, auf Schauen und zu Rennen. Erfolg hat nicht, wer *einen* guten Drachen besitzt, sondern wer über Generationen eine **Zuchtlinie** formt.

Das Spiel ist eine moderne, eigenständige Interpretation des Genres „Tierzucht-Simulation mit Wettbewerben“. Welt, Arten, Namen und Optik sind eigene Schöpfungen.

## Design-Säulen

1. **Genetik als Puzzle** – Die Vererbung ist tief, folgt aber erlernbaren Regeln. Der Spieler wird selbst zum Genetiker und schaltet nach und nach Werkzeuge frei, die ihm Gene und Wahrscheinlichkeiten zeigen ([Forschung und Wissen](systeme/forschung-und-wissen.md)).
2. **Anlage × Aufzucht** – Gene setzen das Potenzial; Futter, Training und Pflege bestimmen, wie viel davon ausgeprägt wird.
3. **Kein perfekter Drache** – Echte Zielkonflikte (Masse vs. Wendigkeit, Prachtflossen vs. Aerodynamik) zwingen zur Spezialisierung.
4. **Entdeckung** – Hybride, seltene Mutationen, uralte Merkmale und am Ende eine eigene, anerkannte Rasse.
5. **Lebendiger Markt** – Moden, rivalisierende Züchter und der Ruf deines Stammbaums bestimmen die Preise.
6. **Zucht entscheidet, Können verfeinert** – Minispiele machen Wettbewerbe erlebbar, das Ergebnis wird aber im Kern durch den Drachen bestimmt ([ADR 0002](entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md)).

## Core Loop

```
        ┌─────────► Verpaaren ─────────┐
        │                               ▼
  Geld, Ruf, Wissen               Brüten (Temperatur, Nest)
        ▲                               │
        │                               ▼
   Wettbewerbe ◄── Training ◄── Aufzucht & Fütterung
        │
        └──► Markt: Kaufen · Verkaufen · Deckdienste · Aufträge
```

### Meta-Loop (über viele Generationen)

Geld und Ruf → Gestüt ausbauen (Habitate, Labor, Trainingsanlagen) → Personal einstellen (Wissenschaftler, Coaches) → mehr Wissen und bessere Zuchtentscheidungen → höhere Ligen → eigene Rasse etablieren.

## Tonalität

- Gemütlich-strategisch, mit Raum für Tüftelei; kein Zeitdruck im Kern.
- Familienfreundlich: In Kämpfen gelten Turnierregeln – man gibt auf, man stirbt nicht. Verletzungen heilen mit der Zeit.
- Liebe zum Detail: Namen, Stammbäume, Titel, kleine Eigenheiten der Drachen (Lieblingsfutter, Hort-Vorlieben).

## Zielgruppe

- Fans von Aufbau- und Managementspielen sowie Tierzucht-Simulationen
- Spieler, die gerne optimieren und Systeme durchschauen
- Durch schrittweise freigeschaltete Analysewerkzeuge auch für Einsteiger zugänglich
