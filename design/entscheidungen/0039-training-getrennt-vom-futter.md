# 0039 – Training getrennt vom Futter

- Status: angenommen (Entscheidung des Auftraggebers am 2026-12-04, Nachtrag am selben Tag: kein Vorgabe-Training, Anlage als Voraussetzung); die Namen der Futterpläne sind abzunehmen
- Datum: 2026-12-04
- Ändert: [ADR 0022](0022-trainingsplatz-und-meistertechniken.md) (Training nach Plan), `systeme/aufzucht.md`
- Grundlage: [Taskliste Notizen 10](../taskliste-notes-10/b-texte.md), Tasks B2 und B5

## Kontext

Bisher stand die Disziplin, in der ein Drache trainiert, im Futterplan (`Plan.training`). Gewählt wurde sie am Trog im
Stall, im Fenster „Futterplan“. Die Standardpläne „Aufzucht“ und „Erhaltung“ trainierten nicht. Wer den Plan am Trog
nie umstellte, trainierte keinen Drachen, auch mit Coach und Anlage nicht. Im Spieltest 10 (Punkt 7) war Training
deshalb unverständlich. Das Fenster „Training“ aus B2 hat das sichtbar gemacht. Der Auftraggeber will Futter und
Training getrennt: Das Futter wird im Stall festgelegt, das Training am Trainingsplatz.

## Entscheidung

1. **Das Training steht am Drachen** (`Drache.training: TrainingsWahl`): eine Disziplin oder `keins`. Der Futterplan
   (`Plan`) regelt nur noch das Futter. Nach ADR 0038 braucht das keine Migration.
2. **Ab Werk kein Training; erst die Anlage schaltet es frei** (Auftraggeber, Nachtrag 2026-12-04): Jeder neue Drache hat
   `keins`. Eine Disziplin lässt sich erst trainieren, wenn ihre Anlage auf dem Trainingsplatz steht (`anlagenGrund`:
   „Erst mit Flugparcours.“). Der Wochenlauf trainiert ohne Anlage auch dann nicht, wenn eine Wahl vorliegt. Eine
   frühere Vorgabe „Disziplin mit dem größten Potenzial“ ist verworfen. Schlüpflinge trainieren nicht, Jungdrachen und
   alte Drachen halb so schnell (wie bisher).
3. **Gewählt wird im Fenster „Training“.** Es ist über die Trainingstafel am Trainingsplatz, die Pinnwand im Kontor,
   die Anlagen, das Menü und die Seite „Laufbahn“ im Steckbrief erreichbar. Dort steht je Drache eine Auswahl: „Kein
   Training“ oder eine Disziplin; Disziplinen ohne Anlage sind gesperrt und nennen den Grund (`waehleTraining`,
   `pruefeTrainingswahl`: nur eigene Drachen im Stall, Anlage der Disziplin gebaut).
4. **Futterpläne ohne Training:** Aus den Trainingsplänen werden reine Kostpläne: „Kraftfutter“ und „Feuerfutter“
   (Auftraggeber 2026-12-04; „Glanzfutter“ und „Schwerkost“ entfallen, weil ein Nährstoff nur bis zur vollen Deckung
   wirkt und sie nur dick machten bzw. keinen Glanz brachten; der Standardplan heißt „Ausgewogen“). Die Kostpläne
   decken den Mehrbedarf im Training und bleiben unter Überschuss- und Elementgrenze. Die Versorgung rechnet den Mehrbedarf eines trainierenden Drachen
   (`AUFZUCHT.trainingsBedarf`) aus seiner Wahl. Die Übersicht der Pläne rechnet mit Training, sobald die Lebensphase
   trainiert.
5. **Beschleunigt** wird das Training durch Coach, Ausbaustufe der Anlage, Eigenheiten, Mentoren und Talentspäherin; ein Coach ist nicht nötig.
   Ruhewochen vor zu großer Erschöpfung legt das Personal von selbst ein (`istRuhewoche`).
6. **Kein eigener Trainingsplatz-Bau** (Auftraggeber 2026-12-04): Der Platz erscheint weiter erst mit der ersten Anlage
   und hat allein keinen Nutzen; Vorschläge wie Auslauf, Grundtraining oder ein Probelauf auf dem leeren Platz sind
   verworfen. Die Zugänge zum Training (Menü, Pinnwand, Futterplan) erscheinen mit ihm.

## Konsequenzen

- Training ist ein Schritt der Progression: Erst die erste Anlage (Baupläne im Kontor) bringt Drachen über 70 % ihres
  Potenzials. Wie früh der simulierte Spieler sie baut und wie sich das auf Siegquoten und Ligen auswirkt, prüft eine
  Langzeit-Probe.
- Der Spieler entscheidet am Futterplan nur noch über Futter. Ein Drache im Training braucht mehr Eiweiß und Fett.
  Der Standardplan „Ausgewogen“ deckt das nicht ganz, das Fenster zeigt die Versorgung.
- Der simulierte Spieler und die Balancing-Probe wählen Training und Kost getrennt und trainieren erst mit der Anlage.
