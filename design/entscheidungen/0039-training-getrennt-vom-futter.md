# 0039 – Training getrennt vom Futter

- Status: angenommen (Entscheidung des Auftraggebers am 2026-12-04); die Vorgabe „größtes Potenzial“ und die Namen der Futterpläne sind abzunehmen
- Datum: 2026-12-04
- Ändert: [ADR 0022](0022-trainingsplatz-und-meistertechniken.md) (Training nach Plan), `systeme/aufzucht.md`
- Grundlage: [Taskliste Notizen 10](../taskliste-notes-10.md), Tasks B2 und B5

## Kontext

Bisher stand die Disziplin, in der ein Drache trainiert, im Futterplan (`Plan.training`). Gewählt wurde sie am Trog im
Stall, im Fenster „Futterplan“. Die Standardpläne „Aufzucht“ und „Erhaltung“ trainierten nicht. Wer den Plan am Trog
nie umstellte, trainierte keinen Drachen, auch mit Coach und Anlage nicht. Im Spieltest 10 (Punkt 7) war Training
deshalb unverständlich. Das Fenster „Training“ aus B2 hat das sichtbar gemacht. Der Auftraggeber will Futter und
Training getrennt: Das Futter wird im Stall festgelegt, das Training am Trainingsplatz.

## Entscheidung

1. **Das Training steht am Drachen** (`Drache.training: TrainingsWahl`): eine Disziplin, `keins` oder `vorgabe`. Der
   Futterplan (`Plan`) regelt nur noch das Futter. Nach ADR 0038 braucht das keine Migration.
2. **Vorgabe:** Jeder neue Drache hat `vorgabe`. Er trainiert die Disziplin, in der die Attribute, die ihr Training
   hebt (`TRAINING`), im gewichteten Mittel das größte Potenzial haben (`vorgabeDisziplin`). Bei Gleichstand gilt die
   Reihenfolge in `DISZIPLINEN`. Schlüpflinge trainieren nicht, Jungdrachen und alte Drachen halb so schnell (wie bisher).
3. **Gewählt wird im Fenster „Training“.** Es ist über die Trainingstafel am Trainingsplatz, die Pinnwand im Kontor,
   die Anlagen und das Menü erreichbar. Dort steht je Drache eine Auswahl: Vorgabe mit ihrer Disziplin, jede Disziplin
   oder „Kein Training“ (`waehleTraining`, `pruefeTrainingswahl`: nur eigene Drachen im Stall).
4. **Futterpläne ohne Training:** Aus den Trainingsplänen werden reine Kostpläne: „Kraftfutter“, „Glanzfutter“,
   „Feuerfutter“, „Schwerkost“. Die Versorgung rechnet den Mehrbedarf eines trainierenden Drachen
   (`AUFZUCHT.trainingsBedarf`) aus seiner Wahl. Die Übersicht der Pläne rechnet mit Training, sobald die Lebensphase
   trainiert.
5. **Unverändert:** Coach, Anlage, Eigenheiten, Mentoren und Talentspäherin beschleunigen das Training; nötig ist keines.
   Ruhewochen vor zu großer Erschöpfung legt das Personal von selbst ein (`istRuhewoche`).

## Konsequenzen

- Ab Werk trainiert fast jeder Drache. Erwachsene liegen dadurch näher an ihrem Potenzial als bisher ohne Zutun des
  Spielers. Das prüft eine Langzeit-Probe (Siegquoten, Ligen, Futterkosten).
- Der Spieler entscheidet am Futterplan nur noch über Futter. Ein Drache im Training braucht mehr Eiweiß und Fett.
  Der Standardplan „Erhaltung“ deckt das nicht ganz, das Fenster zeigt die Versorgung.
- Der simulierte Spieler und die Balancing-Probe wählen Training und Kost getrennt.
