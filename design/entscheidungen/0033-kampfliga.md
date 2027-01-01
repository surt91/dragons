# 0033 – Kampfliga: fester Spielplan, Punkte je Kampf, Tabelle je Liga, Ligapokal am Jahresende

- Status: angenommen (alle Wahlen unter „Vorläufig, abzunehmen“ vom Auftraggeber am 2026-12-07 abgenommen; was spätere ADRs ändern, gilt dort. Vorher: Richtung vom Auftraggeber am 2026-11-17 entschieden; Punkte 2/1/0 mit Unentschieden, „nicht angetreten“ ohne Wertung und die Ehrung am Jahresende vom Auftraggeber am 2026-11-17 entschieden; die übrigen Wahlen unter „Vorläufig, abzunehmen“)
- Datum: 2026-11-17
- Geändert durch: [ADR 0034](0034-kampfturnier.md), [ADR 0037](0037-mechanik-entschlackung-vor-1-0.md), [ADR 0068](0068-jeden-start-selbst-fuehren.md) (jeder Start selbst führbar), [ADR 0072](0072-champion-nach-drei-meisterschaften.md) (Ligapokal zählt nicht für den Championtitel) – was dort entschieden ist, gilt vor diesem ADR
- Ändert: [ADR 0028](0028-kampf-baenderkampf.md) (Wertung als eine Zahl im Feld von acht, Los, Kampf an allen acht Festtagen), [ADR 0014](0014-ein-selbst-gefuehrter-start-je-veranstaltung.md) (Ausnahme: der Ligakampf)
- Ergänzt: [ADR 0013](0013-zeit-im-fluss-saisonkalender-und-halte.md) (Festtage, Jahreswertung), [ADR 0021](0021-anschauliche-wertung.md), [ADR 0023](0023-trophaeenzimmer-im-kern.md) (Ligapokal), [ADR 0027](0027-rivalen-mit-gesichtern.md)
- Betrifft: [Wettbewerbe](../systeme/wettbewerbe.md#kampf-arena), [Balancing](../balancing.md#kampfliga-2026-11-17), [Beobachtungen](../beobachtungen/wettbewerbe.md)

## Kontext

Der Kampf wertete jeden Kampf als **eine Zahl** (Sieg +100, dazu Feinpunkte für Bänder, Deutlichkeit der Gänge und eigene Bänder), nach der acht Starter in eine Rangliste gereiht wurden; Preisgeld, Ruf, Erfahrung, Titel und Pokale hingen am Platz. Der Auftraggeber am 2026-11-17, wörtlich:

> „Ich verstehe die Kampfwertung nicht. Warum bekomme ich für einen Sieg 15 Punkte und nicht 18? Das sollte irgendwie klarer sein. ist ein Ligasystem denkbar, wo es für jeden Sieg gleich viele Punkte gibt? Und am Ende des Jahres gibt es den Pokal für den ersten. Das Turnier mit einem anderen Pokal kann dann in der Mitte des Jahres stattfinden.“

Auf vier Rückfragen: „1: Ja genauso 2: ja, je Gestüt 4. Ja fester Spielplan klingt sehr gut.“ – (1) Preisgeld als Siegprämie je Kampf und ein größerer Betrag mit dem Pokal am Jahresende; (2) die Liga kämpft je Gestüt, an jedem Spieltag stellt das Gestüt einen Kämpfer; (4) fester Spielplan, den man am Anschlagbrett sieht, statt Los. Zu (3), wie der Kampf in die Jahreswertung der Gestüte eingeht, hat er nichts gesagt.

Später am selben Tag, wörtlich: „Vielleicht sollte man erlauben den Kampf immer zusätzlich zu anderen Wettbewerben selbst auszutragen (oder von einem Coach).“

Und zu den vorläufigen Wahlen, wörtlich: „1,2, 3, ist ok 4: es sollte ein Pokal sein, der anders aussieht als der Ligapokal und nicht für ein weiteres Event verwendet werden. Wenn das für den Meisterpokal gegeben ist und er aktuell ungenutzt ist, ist das ok. Sonst muss ein neuer designt werden. 5. Keine Erschöpfung ist ok, denke ich.“ Die Nummern beziehen sich auf die Liste, die ihm vorgelegt wurde: (1) Punkte 2/1/0 mit Unentschieden bei gleich vielen Bändern, Richterspruch erst bei mehr als einem Viertel Unentschieden; (2) nicht angetreten: kein Kampf gewertet; (3) Jahresende: der Erste bekommt den Ligapokal, Zweiter und Dritter Geld wie in den anderen Disziplinen; (4) der Pokal des späteren Turniers; (5) keine Erschöpfung nach einem Kampf.

Dies ist **Schritt 1**: die Liga. Das Turnier zur Jahresmitte (Schritt 2) ist nicht gebaut; was es braucht, steht unten.

## Entscheidung

1. **Modus „Liga“** (`DisziplinDef.modus: 'feld' | 'liga'`, vollständig mit `never` geprüft; Kampf: `liga`). Ein Ligakampf endet mit **Sieg, Unentschieden oder Niederlage** nach den Bändern am Ende des letzten Gangs (`ligaausgangAus`) und hat **keinen Platz**. Das Minispiel selbst (Ablauf, Tafel, Ansagen, Abstimmung) ist unverändert; die feine Wertung des Kerns bleibt intern für die Führungsgüte (`kampfFuehrung`) und wird nirgends mehr gezeigt.
2. **Punkte 2 / 1 / 0** (`KAMPFLIGA.punkte`; entschieden). Gleich viele Bänder sind ein Unentschieden. Gemessen kommt das in **4,7 %** der Kämpfe vor (`kampf-abstimmung.ts --liga --kreuz`: 18 000 Kämpfe über alle Paarungen und Piloten, Gegnerführung 0,6; Spiegelkämpfe 6,2 % bei Führung 0,3, 0,6 und 0,9; je Paarung und Pilot 0 bis 16 %, einzeln bis 31 % beim bestmöglichen Piloten im Himmelsdrachen gegen Lindwurm). Das liegt weit unter einem Viertel; „Sieg nach Richterspruch“ ist deshalb nicht gebaut.
3. **Tabelle je Ligastufe und Jahr, je Gestüt** (`ligatabelle`): Kämpfe, Siege, Unentschieden, Niederlagen, Bänder (abgerissen : verloren), Punkte. Abgeleitet aus dem Spielplan, den nachgerechneten Kämpfen der Rivalen (je Spieltag über das Gegnerfeld, das sich jeden Spieltag merkt) und den eigenen gespeicherten Ergebnissen – nicht gespeichert (Kern-Regel 6); je Ergebnisliste, Woche, Grad und Liga einmal gerechnet. Ein Spieltag zählt, wenn seine Woche vorbei ist oder der eigene Kampf dieser Liga ausgetragen ist (dann steht die neue Tabelle schon im Ergebnis).
4. **Fester Spielplan** (`kampfliga-plan.ts`, eigener Strom `kampfliga:<jahr>:<liga>`, Kern-Regel 7): je Liga und Jahr sieben der acht Rivalen, der achte Platz gehört dem eigenen Gestüt (kämpft es nicht, tritt sein Gegner gegen einen Gastkämpfer an, der nicht in der Tabelle steht). Einfache Runde nach dem Kreisverfahren über die **sieben gewöhnlichen Festtage** (`FesttagDef.kampf: 'spieltag'`); das eigene Gestüt trifft jeden Rivalen genau einmal, die übrigen Paarungen jedes Spieltags stehen ebenfalls im Plan. Jeder Rivale schickt je Liga und Jahr **einen Kämpfer der Saison** (Art, Niveau, Erfahrung, Bindung, Führung und Name aus `kampfliga-kaempfer:<jahr>:<liga>:<id>`; nur die Tagesform je Spieltag). Ein Gestüt mit Kampf-Aushängeschild (Glutgrund) steht in dessen Liga sicher in der Liga und schickt dort das Aushängeschild.
5. **Woche 11 ist frei** (`FesttagDef.kampf: 'frei'`): Dort gibt es vorerst keinen Kampf. Begründung der Wahl: Die Meisterschaft als Einzelkampf hätte die alte Wertung mit Feinpunkten und Rangliste am Leben gehalten – genau das, was unverständlich war – und neben der Liga einen zweiten Modus derselben Disziplin gebraucht. Alte Ergebnisse der Meisterschaft im Kampf bleiben lesbar (Meistertitel und Pokale aus ihnen bleiben); Abfragen, die eine Veranstaltung über ihre ID suchen, fangen die entfallene ab. In Schritt 2 kommt hier das Turnier.
6. **Aufstellen:** Der Ligakampf ist eine normale Nennung, je Gestüt und Spieltag ein Kämpfer (`EINER_JE_GESTUET_TEXT`), frei gewählt. Er **belegt keine der drei Nennungen** und darf **zusätzlich** zum selbst geführten Start im Feld selbst gekämpft werden (`SELBST_GEFUEHRT_JE_FESTTAG = { feld: 1, liga: 1 }`); sonst führt ihn das Personal bzw. der Assistenzmodus. Je Drache bleibt ein Start je Festtag.
7. **Preisgeld:** eine **Siegprämie** je Kampf (`KAMPFLIGA.siegpraemie`: Dorf 70, Regional 120, Königlich 180 Gold; Unentschieden die Hälfte, Niederlage nichts), die Startgebühr bleibt. Am Jahresende die bestehende **Ehrung der Jahreswertung** (`JAHRESWERTUNG.ehrung`) für die besten drei der Tabelle; der Erste bekommt den **Ligapokal** statt des Ehrentellers (entschieden). Preisgelder laufen wie alle nicht über die Stellwerte.
8. **Ruf** nur über die Ehrung am Jahresende (wie bisher), nicht je Ligasieg. **Erfahrung** je Kampf wie ein Start (`ERFAHRUNG.jeStart`) mit Zuschlag nach Ausgang (`KAMPFLIGA.erfahrung`: Sieg 2, Unentschieden 1).
9. **Kein Leser von `platz` vergibt etwas für einen Ligakampf.** `StartErgebnis.platz` ist optional und fehlt beim Ligakampf; gelesen wird es für Pokal, Rosette, Titel, Urkunde, Ruf-Deckel, Ahnengalerie, Bilanz und Rivalenbriefe nur über `ehrenplatz` (in TypeScript meldet der Compiler jeden anderen Leser; in Svelte-Vorlagen nicht – dort zeigt `startAusgangText` den Ausgang, gefunden in der Wartbarkeitsprüfung). Ein einzelner Ligasieg gibt keinen Titel, keine Urkunde, keinen Pokal. Der **Ligapokal zählt wie ein erster Platz**: für den Ruf-Deckel der Zucht (das Podest der Ligatabelle am Jahresende zählt wie ein Podestplatz) und für den Championtitel des **Stammkämpfers** (der eigene Drache mit den meisten Ligasiegen der Saison, `stammkaempfer`, `ehrenSiege`). Ein Test (`kampfliga.test.ts`) prüft das über alle Leser.
10. **Jahreswertung:** Die Kampftabelle der Jahreswertung ist die Ligatabelle (`Wertungstabelle.modus: 'liga'`); die übrigen Disziplinen sind unverändert (5/3/2/1).
11. **Rivalen und Pinnwand:** nach dem direkten Ligakampf ein Brief (`ligasieg` nach einem eigenen Sieg gegen sein Gestüt, `liganiederlage` nach einer Niederlage gegen sein Aushängeschild; Texte je Charakterzug), ein Zeitungsausschnitt, wenn ein Rivale mit Züchter die Liga nach dem letzten Spieltag anführt (`ligapokal`); an der Pinnwand der nächste Ligagegner und der Tabellenstand der Liga, in der das Gestüt zuletzt gekämpft hat (`eigeneLiga`). Den Tagessieger-Ausschnitt gibt es im Kampf nicht mehr.
12. **Spielstand:** kein Versionssprung. Neu sind nur optionale Felder mit festgelegter Bedeutung: `StartErgebnis.ligakampf` (Gegner wie angezeigt, Ausgang; fehlt bei Kämpfen aus der Zeit der Rangliste), `StartErgebnis.platz` darf fehlen (Ligakampf), neue Aufzählungswerte (`RivalenAnlass` `ligasieg`, `liganiederlage`; `TrophaeenArt` `ligapokal`; Zeitungsausschnitt `ligapokal`). Die gespeicherte Zahl mit dem Aufschlag 100 bleibt die gespeicherte Form. **Alte Kampf-Ergebnisse** zählen in der Tabelle als Sieg oder Niederlage des eigenen Gestüts gegen den Gegner laut Plan, mit ihren gespeicherten Bändern; ihre Pokale, Rosetten und Titel bleiben. Eingefroren: `test/spiel/staende/version-6-kampfrangliste.json`.
13. **Anzeige:** Plakat „Kampf“ mit Spieltag, Siegprämie, Ringregel, Gegner laut Spielplan (Aushängeschild mit Kopf, sonst Züchter) und Einschätzung (Siegquote nach Bändern); darunter Tabelle und Spielplan der gewählten Liga (Woche 11 als Ruhetag – dort steht später der Hinweis auf das Turnier). Nach dem Kampf „Sieg 3 : 0 Bänder · 2 Punkte · jetzt Zweiter der Dorfliga“ mit Siegprämie. Katalog „Kampfliga“, „Spielplan“, „Ligapokal“ statt „Kampfwertung“. Jahreswertung mit der Ligatabelle. Der Ligapokal ist der gemalte Kampf-Pokal seiner Liga (Zinn, Messing, Gold).

## Vorläufig, abzunehmen

| Frage | Wahl | Begründung |
|---|---|---|
| Ligakampf zusätzlich selbst führen, ohne Nennungsplatz | ja; je Festtag einer im Feld und einer in der Liga selbst; Bindung wie jeder selbst geführte Start | „Vielleicht …“ des Auftraggebers; Auslegung: ein fester Termin des Gestüts. Nichts wird doppelt belohnt: Je Drache bleibt ein Start je Festtag, also stärkt jeder selbst geführte Start einen anderen Drachen; Ruf gibt es im Ligakampf nicht, die Ruf-Regel „je Festtag nur der beste Platz“ bleibt unberührt |
| Minispiele je Jahr | bis zu 15 statt 8–10 (ADR 0014); gemessen 13–15 beim simulierten Spieler (vorher 8) | bewusste Folge des Wunsches; Nachtrag in ADR 0014 |
| Siegprämie | Dorf 70, Regional 120, Königlich 180; Unentschieden die Hälfte | Mittel über die drei Gestütsarten wie vorher (Messung unten) |
| Gleichstand in der Tabelle | Punkte, Bänderdifferenz, Siege, direkter Vergleich (Punkte unter den Gleichstehenden), sonst geteilt; wer nicht gekämpft hat, steht hinten | wie im Sport üblich |
| Auf- und Abstieg | keiner; eine Tabelle je Liga, Zugang über den Ruf, ein Gestüt darf in mehreren Ligen stehen | Auf- und Abstieg hätte im Bestand keinen Träger |
| Ruf und Erfahrung | Ruf nur über die Ehrung am Jahresende; Erfahrung je Kampf mit Zuschlag Sieg 2 / Unentschieden 1 | sonst bis zu sieben Rufpunkte im Jahr |
| Championtitel | Ligapokal zählt als Sieg für den Stammkämpfer (meiste Ligasiege, dann meiste Kämpfe, dann jüngster Kampf) | der Pokal gehört dem Gestüt, der Titel einem Drachen |
| Größe des Ligapokals | normal, Königlicher Ligapokal groß (wie alles Königliche) | Regel des Trophäenzimmers |
| Kämpfer der Saison | jeder Rivale schickt je Liga und Jahr denselben Drachen | eine Liga mit wechselnden Gesichtern wäre schwer zu lesen |
| Woche 11 | kein Kampf bis Schritt 2 | siehe Entscheidung 5 |
| Rivalen-Texte, Zeitungsausschnitt, Pinnwandzeilen | `RIVALEN_BRIEFE` (`ligasieg`, `liganiederlage`), `AUSSCHNITT_TEXTE.ligapokal`, `PINNWAND_TEXTE.liga…` | Vorschläge |

## Messung (2026-11-17, lokal)

- **Minispiel unverändert:** `kampf-abstimmung.ts` ohne Schalter ist byte-gleich zu `main`. Mit `--liga` die Siegquoten nach Bändern als Sieg / Unentschieden / Niederlage in %, Spiegelkämpfe (Zufall · sauber · aufmerksam · bestmöglich): 18/10/72 · 35/6/59 · 67/8/25 · 98/1/1; vollständige Tabelle mit `--kreuz` in [Balancing](../balancing.md#kampfliga-2026-11-17).
- **Langzeit-Probe `--ohne-kampf`** byte-gleich zu `main` (neue Ströme sind eigene, die anderen Disziplinen ändern sich nicht).
- **Ertrag des Kampfs je Jahr** (Siegprämien bzw. Preisgeld der Kämpfe plus Ehrung der Kampftabelle; in Klammern abzüglich Startgebühren). Ausgangswert auf `main` selbst gemessen mit denselben Läufen (Funkendrachen 12 Seeds × 15 Jahre, Glutdrachen und Lindwurm je 6 × 10; bindungsorientiert, p ≈ 0,55):

| Gestüt | vorher | nachher | Kämpfe je Jahr vorher → nachher | Minispiele je Jahr |
|---|---|---|---|---|
| Funkendrachen | 160 (132) | 384 (251) | 0,9 → 6,1 | 8 → 13,1 |
| Glutdrachen | 1358 (1158) | 866 (639) | 6,5 → 9,7 | 8 → 14,8 |
| Lindwurm | 639 (505) | 844 (598) | 3,5 → 10,2 | 8 → 14,9 |
| Mittel | 719 | 698 | | |

  Je Gestütsart lässt sich der alte Ertrag mit Prämien allein nicht treffen: Glut- und Lindwurm-Gestüte gewinnen in der Liga fast gleich viele Kämpfe in denselben Ligen, hatten vorher aber sehr verschiedene Erträge (der Lindwurm kämpfte seltener). Die Prämien sind so gewählt, dass der Kampf im Mittel so viel bringt wie vorher. Gesamt (Preisgeld und Ehrung je Jahr, Jahre 3–15): Funkendrachen 4420 → 4911, Glutdrachen 3488 → 3951, Lindwurm 4667 → 4375 (der Spieler stellt Ligakämpfer jetzt vor den Starts im Feld auf, das kostet den Lindwurm-Gestüten Bodenrennen).
- **Tabelle:** bester Tabellenplatz am Jahresende im Median 4 (Funkendrachen) bzw. 2 (Glutdrachen, Lindwurm); Ligapokale je Lauf 1 / 3,5 / 4. Siege in % der Ligakämpfe 65 / 83 / 75. Blessuren je Jahr 0,21 / 0,12 / 0,25 (vorher 0,03 / 0,07 / 0,02 – mehr Kämpfe).
- **Stände:** Versionen 2–6 und der neue Stand mit Kampf-Ergebnissen aus der Zeit der Rangliste laden und spielen weiter (`eingefrorene-staende.test.ts`, `kampfliga.test.ts`).

## Schritt 2: Turnier in Woche 11 (Skizze, nicht gebaut)

- **Was der Auftraggeber entschieden hat:** Das Turnier findet zur Jahresmitte statt, mit einem eigenen Pokal. Dieser **Turnierpokal muss anders aussehen als der Ligapokal und darf für kein anderes Ereignis verwendet werden.** Der Meisterpokal wird für die Meisterschaft aller Disziplinen in Woche 11 verwendet und scheidet damit aus; **es wird ein neuer Turnierpokal entworfen** (Bild folgt über den Bilder-Schritt).
- **Was der jetzige Bau dafür vorhält:** `FesttagDef.kampf` bekommt einen dritten Wert `turnier` (der Compiler meldet jede Stelle); `DisziplinDef.modus` bzw. die Veranstaltung braucht einen Turniermodus neben `feld` und `liga` (die Kampfliga liest den Modus über `wertetAlsLiga`, das Feld über `belegtNennung`, Nennung und Selbstführen über `SELBST_GEFUEHRT_JE_FESTTAG`); `ehrenplatz` ist die eine Stelle, an der ein Turnierplatz Pokal und Titel bekommt.
- **Was neu zu bauen ist:** acht Starter, gesetzt nach der Tabelle (Ligatabelle der Liga zur Jahresmitte nach drei Spieltagen; das eigene Gestüt nach seinem Platz, ohne Kampf als Achter oder durch einen Gast ersetzt); bis zu drei Kämpfe als ein Start (Viertelfinale, Halbfinale, Finale) mit gespeichertem Zwischenstand des laufenden Baums und der Frage, ob Kraft und Blessur in die nächste Runde mitgehen; im Unentschieden entscheidet im Turnier etwas anderes als die Tabelle (Richterspruch nach der feinen Wertung bietet sich an, sie bleibt dafür intern erhalten); Platz nach erreichter Runde (1, 2, 3–4, 5–8) für Preisgeld, Pokal, Meistertitel; eigene Trophäenart `turnierpokal` mit eigenem Bild; ein Turnier-Hinweis im Ruhetag des Spielplans.

## Konsequenzen

- Positiv: Ein Kampf ist lesbar – Ausgang, Bänder, Punkte, Tabellenplatz. Die feinen Punkte zeigt nichts mehr; alte Ranglisten zeigen nur „Sieg“.
- Positiv: Die Saison erzählt sich am Anschlagbrett: wann gegen wen, wer vorn liegt, wer den Pokal holt.
- Der Kampf ist kein Feld mehr: Begegnungen (`Begegnung`) merkt sich der Ligakampf nicht, die Bilanz gegen einen Rivalen zählt den direkten Kampf; „begegnet“ ist man allen Rivalen der Liga.
- Bis zu 15 Minispiele im Jahr (Nachtrag in ADR 0014); der Spieltest zeigt, ob das zu viel ist.
- Je Gestütsart verschiebt sich der Ertrag des Kampfs (Tabelle oben); Stellschrauben `KAMPFLIGA.siegpraemie`, `JAHRESWERTUNG.ehrung`.
- Der simulierte Spieler (`werkzeuge/spieler.ts`) nennt einen Favoriten oder Podestkandidaten zuerst für den Ligakampf, dann die Starts im Feld, dann übrige Ligen; den ersten Ligakampf führt er selbst.
