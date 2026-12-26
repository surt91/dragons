# 0052 – Gestütschronik: je Jahr eine Doppelseite

- Status: angenommen (Auftraggeber am 2026-12-24: Feature und Doppelseite, nach 1.0); Auswahl der Momente, Ort und Texte sind abzunehmen
- Datum: 2026-12-24
- Stand: Das Festhalten der Zahlen (Entscheidung 2 und 3) ist vor 1.0 auf `main` (Auftraggeber 2026-12-26), die Seite selbst kommt nach 1.0
- Betrifft: [Drachenleben](../systeme/drachenleben.md), [Wettbewerbe](../systeme/wettbewerbe.md)

## Kontext

Was ein Jahr ausgemacht hat, steht verstreut: in den Lebensbüchern, in der Ahnengalerie, bei den Pokalen. Die Chronik fasst es zum Jahresende auf einer Doppelseite zusammen; frühere Jahre lassen sich nachblättern.

Die Frage dahinter: Was weiß der Spielstand nach vielen Jahren noch?

| Was | Nach vielen Jahren noch da? |
|---|---|
| Starts und erste Plätze | ja: Ergebnisse bleiben, nur ihre Ranglisten werden gekürzt; ihre Drachen bleiben im Stand |
| Abschiede am eigenen Hof | ja: Ahnengalerie |
| Farbschläge, besondere Fundstücke, erste Male auf Ausflügen, gelungene Expeditionen | ja, mit Woche und Drache |
| Seelenband und Verbunden | ja: am Drachen, den der Brief im Stand hält |
| Einträge `sieg` und `nachkommen` im Lebensbuch | **nein**: werden gekappt (`LEBENSBUCH_ARCHIV`) |
| Geburten und Abgaben | **nein**: Verkaufte Tiere und bei Haltern verstorbene Tiere verlassen nach einer Schonfrist den Stand (`archiviereDrachen`) |
| Ruf und Gold am Jahresende | **nein**: Es gibt nur die heutigen |

## Entscheidung

1. **Die Seite ist eine reine Abfrage** (`chronik(stand, jahr)`) und wird jedes Mal neu berechnet. Erste Plätze zählt sie aus den Ergebnissen, nie aus den Lebensbüchern.
2. **Festgehalten werden je Jahr nur Zahlen** (`Spielstand.chronik`): Geburten am Hof, Geburten bei Haltern, abgegebene Drachen, Ruf und Gold (Gold ergänzt 2026-12-26). Der Wochenlauf schreibt sie beim Jahreswechsel **vor** dem Archivieren. Da die Schonfrist ein Jahr dauert, ist dann noch jedes Tier des Jahres da; ein Test hält das fest.
3. **Kappen:** Es bleiben die jüngsten `CHRONIK.jahreMax` Einträge.
4. **Alte Stände:** Fehlt der Eintrag eines Jahres, zeigt die Seite, was noch bekannt ist, und sagt, dass Zahlen fehlen können.
5. **Momente** kommen nur aus dem, was dauerhaft im Stand bleibt; so ändert sich eine alte Seite nicht. Jede Art hat ein Gewicht (`CHRONIK_MOMENT`). Gezeigt werden höchstens `CHRONIK.momente`, zuerst je Art einer. Dazu kommt das **Bild des Jahres**: ein erstes Mal auf einem Ausflug mit seinem Szenenbild, bevorzugt ein Abschluss.
6. **Aufteilung:** Links Zahlen des Jahres, Geburten, Abschiede. Rechts Bild des Jahres, Momente, erste Plätze. Punkte, Ränge und Ehrungen der Gestüte bleiben in der Jahreswertung; die Chronik verlinkt sie nur.
7. **Ort:** Menü (Kontor), Knopf in der Jahreswertung und am Jahresanfang ein Zettel an der Pinnwand. Die Chronik hält das Spiel nicht an und sperrt nichts.

## Verworfen

- *Fertige Texte oder ganze Seiten speichern:* wächst mit jedem Jahr und friert alte Formulierungen ein.
- *Verkaufte Tiere für die Chronik im Stand halten:* Ein Drache braucht weit mehr Platz als die Zahl, die von ihm bleibt. Seinen Namen verliert die Geburtenliste, gezählt bleibt er.
- *Die Chronik öffnet sich von selbst:* Zum Jahreswechsel melden sich schon Ehrung, Beitrag und neue Jahreszeit.
- *Ein Blatt für das laufende Jahr:* Es stünde halb leer da und nähme den Rückblick vorweg.

## Folgen

- Neues optionales Feld `Spielstand.chronik`; ältere Stände laden weiter, die Version bleibt.
- Eine neue Art von Lebensbuch-Eintrag verlangt in `CHRONIK_LEBENSBUCH` die Antwort, ob sie ein Moment ist.
- Verkürzt jemand die Schonfrist des Archivs unter ein Jahr, schlägt der Test an.
