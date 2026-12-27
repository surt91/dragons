# Fotomodus: Ergebnis des Posier-Spikes

Stand 2026-12-25, Zweig `post-1.0/fotomodus`. Auftrag: „zuerst als kleiner Spike zum Posieren“ ([Ideen-Pool](../ideen-pool.md)). Kein fertiges Feature.

**Ansehen:** Entwicklerseite `#/fotomodus` (in keinem Menü, ändert den Spielstand nicht). Alle Einstellungen gehen auch über die Adresse, siehe Kopf von `packages/app/src/seiten/Fotomodus.svelte`. Die Pose rechnet `packages/darstellung/src/figur/fotopose.ts`.

## Urteil

Freies Posieren trägt. Die Figur hält auch an den Anschlägen der Regler zusammen; an den angesehenen Bildern aller fünf Arten waren keine Risse an Gelenken zu sehen. Eine vorhandene Pose plus wenige Regler genügt für deutlich verschiedene, lebendige Bilder. Ob es Spaß macht, kann nur ein Mensch beim Ausprobieren sagen.

## Was geht

- Ausgangspose aus den vorhandenen Bewegungen (samt Augenblick darin), darauf Regler für Rumpf, Hals, Kopf, Maul, Schweif, Schweifende, Flügel und Flügelspitzen; Augen auf oder zu, Blick nach links oder rechts.
- Die Regler halten von selbst an, bevor etwas in den Boden sinkt, der Flügel das Gesicht verdeckt oder der Kopf sich überdreht. Ohne diese Grenzen waren genau das die kaputten Bilder.
- Szenenbilder der Ausflüge passen als Hintergrund am besten: gleicher Strich, freier Boden, richtiges Format.
- Ein Bild ist schnell genug neu gemalt, um beim Ziehen mitzulaufen (gemessen auf dem Entwicklungsrechner mit Grafikkarte, nur der Halsregler).

## Was nicht gut aussieht

- **Wyvern im Triumph:** Die gehobenen Flügelarme stehen schon in der vorhandenen Pose dicht vor dem Kopf. Man muss Hals und Flügel senken, um das Gesicht zu sehen. Im Spiel nutzt der Jubel im Kampf dieselbe Haltung.
- **Fliegen:** Zwischen „Flügel oben“ und „Flügel unten“ stünde ein Flügel auf der Kante. Der Regler überspringt das; über „Augenblick“ kommt man noch hinein. Der ferne Flügel wirkt bei tiefem Schlag losgelöst.
- **Lindwurm in der Luft** sieht aus wie ein stehender Lindwurm ohne Boden.
- **Himmelsdrache** schwebt auch im Stand ohne Schatten; vor hellem Fels wirkt er aufgeklebt.
- **Nahaufnahmen:** Der Drache bleibt scharf, der Hintergrund wird weich und seine Striche werden dick.
- **Kein Blick:** Die Pupille ist Teil des gemalten Kopfs. „Blick“ heißt nur Kopfhaltung und Spiegeln.
- **Beine** haben keinen Regler; sie kommen aus der Ausgangspose.

## Vorschlag für den richtigen Fotomodus

1. **Griffe statt Regler:** Kopf, Schweifspitze und Flügel direkt am Drachen ziehen; Regler bleiben für Tastatur und Feinheiten. Das ist der größte offene Teil, der Spike hat es nicht erprobt.
2. **Weniger auf einmal:** erst Drache, Ort und Pose, dann Feinheiten, dann Ausschnitt.
3. **Hintergründe als Daten:** freigespielte Orte, mit Bodenhöhe je Bild; für Nahaufnahmen größere Fassungen.
4. **Speichern als Rezept** (Drache, Aussehen zum Zeitpunkt, Pose, Ort, Ausschnitt) statt als Bilddatei: klein im Spielstand und jederzeit neu zu malen. Das berührt das Speicherformat und braucht ein ADR.
5. Vorher Triumph des Wyvern und die Flügel im Flug nachbessern.

## Entschieden (Auftraggeber 2026-12-27)

1. **Pose:** Eine Pose wählen und anpassen reicht erst einmal; die Beine bleiben ohne Regler.
2. **Ablage:** ein Album im Spiel, dazu jedes Bild als Datei zum Herunterladen.
3. **Orte:** nur besuchte, gegebenenfalls nur erfolgreich abgeschlossene. Beispiel: die Gruft erst, wenn der Skelettdrache besiegt ist. Der Spielstand kennt beides schon (`ErlebteSzene.abgeschlossen`).

## Noch offen

1. Bestimmt der Drache mit, was er mitmacht (Bindung, Gelassenheit, erschöpft), oder ist der Fotomodus frei von Spielregeln? Vorschlag: frei.
2. Soll derselbe Baukasten später die Gesten der Schau ersetzen? Dann braucht er Zielposen und eine Wertung. Für die erste Fassung nicht nötig.
