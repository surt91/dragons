# 0022 – Trainingsplatz und Meistertechniken: Anlagen als Ort, Übungsläufe ohne Lohn, Meistertechniken vom Coach

- Status: angenommen (Richtung vom Auftraggeber am 2026-11-15 entschieden, „wie empfohlen“ zur Vorlage „Trainingsplatz und weitere Techniken“, Zuschnitt „Mittel“); im Kern umgesetzt. Die Einzelheiten unter „Vorläufig, abzunehmen“ hat er am 2026-12-26 abgenommen (Abnahmeliste, Block C).
- Datum: 2026-11-15
- Geändert durch: [ADR 0037](0037-mechanik-entschlackung-vor-1-0.md), [ADR 0039](0039-training-getrennt-vom-futter.md), [ADR 0044](0044-bodenrennen-ohne-tore.md) – was dort entschieden ist, gilt vor diesem ADR, [ADR 0060](0060-techniken-ohne-grenze.md) (keine Technikplätze mehr)
- Ergänzt: [ADR 0013](0013-zeit-im-fluss-saisonkalender-und-halte.md) (Techniken an besonderen Tagen), [ADR 0014](0014-ein-selbst-gefuehrter-start-je-veranstaltung.md) (Minispiele als seltene Höhepunkte), [ADR 0021](0021-anschauliche-wertung.md) (Wertung aus dem Minispiel, Bezugsläufe)
- Betrifft: [Wirtschaft und Progression](../systeme/wirtschaft-und-progression.md#gestüt-ausbau), [Aufzucht](../systeme/aufzucht.md#training), [Drachenleben](../systeme/drachenleben.md#laufbahn-und-erfahrung), [Wettbewerbe](../systeme/wettbewerbe.md#coaches), [Raumansichten](../oberflaeche/raumansichten.md), [Roadmap](../roadmap.md) Phase 5 „Trainingsplatz mit Anlagen; weitere Techniken“

## Kontext

Phase 5 verlangt einen Trainingsplatz mit Anlagen und weitere Techniken. Bis jetzt trainiert ein Drache nach Plan überall gleich gut, und es gibt zwölf Techniken, die an besonderen Tagen geübt werden und den Basiswert in ihrem Anwendungsfall pauschal heben. Die Anlagen standen im Konzept nur als Zeile „Training pro Disziplin“. Offen war, was eine Anlage spielerisch bringt, ohne das Gleichgewicht der Zucht zu stören: Die Gene setzen das Potenzial, und daran soll kein Gebäude rütteln.

Seit ADR 0021 entscheidet das Minispiel in Rennen und Zielschießen direkt über das Ergebnis, und Gegner, Personal und Assistenzmodus rechnen mit simulierten Bezugsläufen desselben Minispiels. Damit kann eine Technik etwas an der Handhabung im Minispiel ändern statt eines unsichtbaren Prozentsatzes, und alle Wege zum Ergebnis sehen die Änderung gleich.

## Entscheidung

### 1. Die Anlage ist ein Ort

- Je Disziplin eine Anlage in zwei Stufen: **Präsentationsring** (Schau), **Flugparcours** (Rennen), **Schießstand** (Zielschießen). Sie beginnen ungebaut (Stufe 0) und werden wie die anderen Gebäude am Bautisch gebaut.
- Die Zuordnung Disziplin → Anlage ist eine vollständige Tabelle (`ANLAGE_DER_DISZIPLIN`). Flug- und Bodenrennen sind eine Disziplin und teilen sich den Flugparcours. Der **Kampfring** kommt mit dem Kampf: Sobald der Kampf als Disziplin dazukommt, verlangt der Compiler seine Anlage.
- **Stufe 1** beschleunigt das Plantraining dieser Disziplin mäßig (`TRAININGSANLAGE`). **Stufe 2** erlaubt dazu, dass ein Coach der Disziplin ihre Meistertechnik lehrt. Training ohne Anlage bleibt möglich wie bisher.
- **Keine Obergrenze wird angehoben.** Die Anlage macht schneller, nicht besser als die Gene erlauben.
- An einer gebauten Anlage macht der Spieler **Übungsläufe** des Minispiels mit dem eigenen Drachen auf wählbarer Strecke bzw. Bahn. Ein Übungslauf zeigt das eigene Ergebnis, aber kein Gegnerfeld und keine Einordnung, und er bringt nichts: keine Erfahrung, keine Bindung, kein verbrauchter Tag, keine Änderung am Spielstand. Der Kern liefert ihn als reine Abfrage (`uebungslauf`, `uebungsErgebnis`).

### 2. Vier Meistertechniken

- Je eine für **Schau, Flugrennen, Bodenrennen und Zielschießen**. Sie gelten auf jeder Strecke bzw. Bahn ihrer Disziplin (in Rennen nur in ihrer Rennklasse).
- Sie ändern einen **sichtbaren Stellwert der Handhabung im Minispiel** statt pauschaler Prozente auf den Basiswert (`Handhabung`, Werte in `MEISTERTECHNIK`). Die Bezugsläufe, das Personal, der Assistenzmodus, die Startaussicht und der Übungslauf rechnen mit denselben Werten.
- **Lernen ohne Grind:** Voraussetzung sind die Anlage der Stufe 2 und ein Coach der Disziplin (nicht der Stallbursche). Der Coach lehrt die Technik nebenher über eine Jahreszeit (**Lehrauftrag**), ohne besondere Tage. Er lehrt einen Drachen zur Zeit; der Auftrag belegt beim Drachen einen seiner vier Technikplätze.
- Der Lehrauftrag endet ohne Technik, wenn der Coach entlassen wird oder der Drache den Stall verlässt (Verkauf, Vermittlung, Ruhestand, Abschied). Der Spieler kann ihn abbrechen. Ist er durch, beherrscht der Drache die Technik dauerhaft.
- Die zwölf vorhandenen Techniken bleiben, wie sie sind (besondere Tage, Basiswert). Die Grenze von vier Techniken je Drache bleibt.
- **Mentor:** Ein Ruheständler des Gestüts, der eine Technik beherrscht, verkürzt sie für Jüngere von drei auf zwei Übungstage (`TECHNIK.tageMitMentor`). Für Meistertechniken gilt das nicht, sie lehrt der Coach.

### 3. Raum

Ein **Trainingsplatz** als Panorama im Freien; die Anlagen sind eingesetzte Bildteile je Stufe. Er erscheint auf der Übersicht erst mit der ersten Anlage (`trainingsplatz(stand).sichtbar`). Die Coaches stehen künftig an ihrer Anlage und lehren dort.

### 4. Zurückgestellt

- Steigendes Können und Eigenheiten der Coaches: nicht jetzt.
- **Personalhaus:** zurückgestellt.
- **Jugend- und Veteranenklassen:** nicht in diesem Abschnitt. Vorher neu durchdenken: Die Jugendphase dauert nur sechs Wochen, Veteran ist ein Drache erst ab 16 Jahren.

### 5. Gegner

Gegnerfelder haben keine Techniken, weder Übungs- noch Meistertechniken. Die Techniken sind ein Vorteil des Spielers wie seine Bindung und sein Coach. Darum darf keine Meistertechnik die Wertung kippen: Sie soll spürbar sein, aber kein Muss. Die Gegner erreichen im Zielschießen weiter fast nie die volle Punktzahl, denn ihre Führungsgüte und ihre Handhabung bleiben, wie sie waren. Messung: [Balancing](../balancing.md#trainingsplatz-und-meistertechniken-2026-11-15).

### 6. Spielstand

Kein Versionssprung. Neu sind Aufzählungswerte der Gebäude, die das Laden mit Stufe 0 ergänzt (`ergaenzeAufzaehlungen`), neue Technik-Schlüssel und das optionale Feld `Personal.lehrauftrag`, dessen Fehlen „lehrt nichts“ heißt (Kern-Regel 5, Ausnahme).

## Vorläufig, abzunehmen

Die Vorlage ließ diese Fragen offen, die das Spielgefühl betreffen. Gewählt wurde so; die Werte stehen im Code, nicht hier.

| Frage | Wahl | Begründung |
|---|---|---|
| Schau: Großer Auftritt | hebt die **Obergrenze des Korridors**, wie Bindung und Eigenheiten. Im Minispiel sieht man es an den Tafeln des Richters: Eine gelungene Runde bringt mehr Punkte, die Erscheinung (die schwächste Vorführung) bleibt gleich. | Die Schau ist die einzige Disziplin im Korridor; dort ist die Obergrenze der Spielraum der Vorführung. So belohnt die Technik gute Führung, und Personal und Assistenz bekommen sie nach ihrer Führungsgüte anteilig. **Am unsichersten.** Erwogen: längere Entscheidungszeit in den Präsentationsmomenten. Die hätte nur das Spielen leichter gemacht, ohne Wirkung für Personal und Assistenz. |
| Flugrennen: Sogflug | Der **Windschatten zieht stärker**: Der Drache rückt im Windschatten dicht an den Schrittmacher heran (`Fahrwerte.sog`). | Ein breiterer Windschatten hätte geschadet: Der beste Lauf bleibt an dessen hinterem Ende und kommt später an. Mehr Energie im Windschatten bringt nichts, weil im Flug selten die Energie fehlt. |
| Bodenrennen: Langer Atem | Ein **Schnellstoß kostet weniger Energie** (`Fahrwerte.sprintKosten`); man sieht es an der Kraftleiste. | Am Boden ist die Energie knapp; ein billigerer Sprint verlängert den Endspurt. |
| Zielschießen: Lange Glut | Die **volle Ladung hält länger** (`Zielfuehrung.haltezeit`), und die Hand wird dabei langsamer unruhig; man sieht es am Ring der Ladung. | Mehr Zeit, den ruhigen Moment abzuwarten. Wer sofort loslässt, merkt nichts; die Technik belohnt Gespür. |
| Stärke der Meistertechniken | etwa so viel wie eine gelernte Übungstechnik, aber auf jeder Strecke und Bahn; spürbar vor allem in Regional- und Königsliga | „Spürbar, aber kein Muss“; Messung im Balancing |
| Dauer des Lehrauftrags | eine Jahreszeit (`LEHRAUFTRAG.wochen`) | wie entschieden „über eine Jahreszeit“; als feste Wochenzahl, damit ein Auftrag nicht am Ende einer Jahreszeit schrumpft |
| Mehrere Drachen zugleich? | nein, ein Drache je Coach | Der Coach wird zur Entscheidung („wen zuerst?“), und ein zweiter Coach der Disziplin lohnt etwas mehr |
| Trainingsfaktor der Anlage | mäßig, etwa wie ein Coach der Stufe 3; Stufe 2 bringt nicht mehr als Stufe 1 | „mäßig“; Stufe 2 ist die Meistertechnik |
| Preise | an Kontor und Bruthaus orientiert, je Anlage gleich (`TRAININGSANLAGE.preise`) | ein Stellwert-Block, leicht nachzustellen |
| Mentor | muss vor dem Drachen geschlüpft sein, wirkt nur auf Übungstechniken | „für Jüngere“; Meistertechniken lehrt der Coach |
| Ende des Lehrauftrags | Entlassung, Verkauf, Vermittlung, Ruhestand, Abschied: endet ohne Technik, der Fortschritt verfällt | einfach und ohne gespeicherten Rest |

## Verworfen

- **Anlage nur als Beschleuniger:** Ein Gebäude, das nur eine Zahl im Wochenlauf ändert, ist kein Ort. Mit Übungsläufen und Lehraufträgen hat der Platz etwas zu tun.
- **Höhere Obergrenze durch die Anlage:** Das Potenzial setzen die Gene (Kern der Zucht, ADR 0011). Eine Anlage, die es anhebt, entwertete die Zucht.
- **Zwölf neue Techniken** (je Strecke, Bahn und Klasse eine Meistertechnik): zu viel Katalog für wenig Unterschied; die vier Meistertechniken gelten überall in ihrer Disziplin.
- **Je Anlage ein eigener Raum:** drei bis vier Panoramen für ähnliche Inhalte; ein Trainingsplatz mit eingesetzten Anlagen reicht und wächst sichtbar mit.

## Verhältnis zu ADR 0014

ADR 0014 macht die Minispiele zu seltenen Höhepunkten: ein selbst geführter Start je Festtag. Übungsläufe weichen das bewusst auf, denn wer gern spielt, kann jetzt öfter spielen. Damit die Höhepunkte Höhepunkte bleiben, bringt ein Übungslauf **keinen Lohn** (keine Erfahrung, keine Bindung, kein Ruf, kein Geld) und zeigt **kein Gegnerfeld**. Wer nur im Wettbewerb spielt, verpasst nichts.

## Konsequenzen

- Positiv: Der Ausbau hat einen sichtbaren Zweck jenseits der Kapazität, und Coaches bekommen eine zweite Aufgabe.
- Positiv: Die Meistertechniken spürt man im Minispiel, und Gegner, Personal und Assistenz sehen dieselbe Änderung (eine Wahrheit, ADR 0021).
- Die App braucht: den Raum „Trainingsplatz“ mit Anlagen je Stufe, ein Fenster für Übungsläufe, die Lehraufträge am Coach, die Meistertechniken in Technik- und Steckbrief-Fenster und Texte nach [Texte und Hilfen](../oberflaeche/texte-und-hilfen.md).
- Eine Änderung an der Mechanik eines Minispiels kann die Wirkung einer Meistertechnik ändern. Wer sie ändert, lässt die Langzeit-Probe und die Messung der Meistertechniken neu laufen.
- Die Abstimmung (Stärke der Techniken, Preise, Trainingsfaktor) macht der Auftraggeber im Spieltest; offene Punkte in [Spielgefühl und Balancing](../beobachtungen/spielgefuehl-und-balancing.md).
