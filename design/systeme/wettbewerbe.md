# Wettbewerbe

Status: Entwurf · Überarbeitet nach dem [Konzept-Review](../reviews/2026-11-06-konzept-review.md) und der [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md) · Grundsatzentscheidungen: [ADR 0002](../entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md), [ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md) (Idealstandard, Liga-Leiter), [ADR 0013](../entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md) (Festtage), [ADR 0014](../entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md) (ein selbst geführter Start) · Verwandte Dokumente: [Attribute](attribute.md)

## Grundprinzip: Zucht entscheidet, Können verfeinert

**Seit [ADR 0021](../entscheidungen/0021-anschauliche-wertung.md) gilt:** Jede Disziplin wertet in ihrer eigenen Einheit (`WERTUNG` in `packages/kern/src/spiel/daten/wettbewerb.ts`). Im Rennen ist die Zeit des Minispiels die Wertung, im Zielschießen sind es die Punkte. Der Drache wirkt im Minispiel selbst: Er fliegt schneller oder langsamer, er zielt ruhiger oder unruhiger. Personal und Assistenzmodus führen den Drachen in einem ganz simulierten Lauf ihrer Güte, dem man zuschauen kann ([ADR 0067](../entscheidungen/0067-dem-coach-zuschauen.md)). Gegner bekommen ihr Ergebnis aus denselben Regeln, aus zwei simulierten Bezugsläufen ihres Drachen auf derselben Aufgabe (sauber ohne Taktik, bestmöglich). Ihre Führungsgüte p legt es dazwischen. Nur die **Schau** wertet weiter im Leistungskorridor, der hier beschrieben ist. Dort hält der Richter nach jeder Runde eine Tafel mit den Punkten hoch.

| Disziplin | Wertung | Woher |
|---|---|---|
| Rennen (Flug, Boden) | Zeit, weniger ist besser | direkt aus dem Minispiel; alle fliegen dieselbe Strecke |
| Zielschießen | Punkte, mehr ist besser | direkt aus dem Minispiel; alle schießen auf dieselben Ziele |
| Schau | Richterpunkte | Leistungskorridor; Erscheinung plus Punkte je Runde |
| Kampf | Sieg, dann Punkte | direkt aus dem Kampf gegen den Losgegner ([ADR 0028](../entscheidungen/0028-kampf-baenderkampf.md)) |

Der Rest dieses Abschnitts beschreibt den Korridor der Schau.

Aus den Attributen des Drachen, seiner Erfahrung in der Disziplin, seiner Tagesform und in der Schau dem [Idealstandard](#idealstandard-und-standardtafel) seiner Art berechnet sich ein **Basiswert B**. Um diesen Basiswert liegt ein schmaler **Leistungskorridor**. Das Minispiel (oder der Coach) bestimmt nur, **wo im Korridor** das Ergebnis landet.

```
Basiswert   B  = f(Attribute, Erfahrung, Tagesform, Standard)   // deterministisch
Korridor       = [ B · (1 − u),  B · (1 + o) ]
Leistung    p  ∈ [0, 1]                                  // aus Minispiel oder Coach
Ergebnis       = Korridor_min + p · (Korridor_max − Korridor_min) + kleines Rauschen
```

- Breite: `KORRIDOR` in `daten/wettbewerb.ts`; seit ADR 0021 breiter, damit eine gute Vorführung sichtbar mehr bringt.
- **Garantie (präzisiert)**: Unterscheiden sich zwei Drachen im Basiswert um mehr als die Korridorbreite, ist ihre Reihenfolge unabhängig von `p`. Ein hässlicher Drache schlägt also nie einen deutlich schöneren, und ein Spitzendrache landet auch bei `p = 0` nicht hinter klar schwächeren Gegnern.
- In den höheren Ligen sind die Felder ausgeglichen. Dort entscheidet `p` öfter, und das ist gewollt: Unter gleich guten Drachen zählt das Können.
- **Balancing-Richtwert**: In einem Feld von 8 Teilnehmern macht gutes Spiel typischerweise 1–3 Plätze aus.
- **Kalibrierung der Minispiele**: Ein durchschnittlicher Spieler soll etwa `p ≈ 0,5` erreichen, ein geübter `p ≈ 0,8`. Die Coach-Formel ist darauf abgestimmt.
- **In der Schau misst das Minispiel die Ausführungsqualität relativ zum eigenen Drachen**, nicht absolut. In Rennen und Zielschießen ist das Ergebnis des Minispiels seit ADR 0021 die Wertung; die Führungsgüte p misst der Kern dort nur noch für die Worte zum Ergebnis.

### NPC-Felder

Stand 2026-11-07, Zahlen in `packages/kern/src/spiel/daten/wettbewerb.ts`, Probe-Ergebnisse in [balancing.md](../balancing.md#fortschreibung-balancing-nach-der-probe-2026-11-07).

- **Die Gegner sind an ihre Art gekoppelt.** Jede Art hat die typischen Werte eines gut gehaltenen Vertreters: einen Schau-Basiswert im eigenen Standard und Rennattribute. Funkendrachen sind die besten Schautiere, Wyvern die schnellsten Flieger.
- **Schau:** Je Festtag und Liga eine Schau für alle Arten ([ADR 0037](../entscheidungen/0037-mechanik-entschlackung-vor-1-0.md)); die Rivalen schicken ihre Lieblingsart oder einen verbreiteten Schauvertreter.
- **Rennen:** Dorfrennen haben ein gemischtes Feld; Regionalrennen locken Rennspezialisten an, vor allem Wyvern.
- **Die Liga bestimmt die Stärke:** wie gut die Rivalen ihre Tiere halten, wie erfahren diese sind und wie gut ihre Coaches sind. In der Dorfliga gewinnt ein guter Drache oft, aber nicht immer; die Regionalliga ist stärker und ausgeglichener, die Königliche Liga noch einmal stärker.
- **NPCs haben wie eigene Drachen Erfahrung** (bis +15 % Basiswert, `ERFAHRUNG.bonus`) und eine Bindungsstufe. Bindungsboni sind bei ihnen aber nur gelegentlich (im Dorf etwa jeder vierte NPC, regional mehr als die Hälfte).
- Die Garantie gilt auch gegen NPCs: Ihre Bindung verschiebt ebenfalls nur die Obergrenze des Korridors.
- **Tagesform der Gegner:** verborgen, etwa ± 3 % ([ADR 0014](../entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md)). Die Startaussicht rechnet ohne sie.
- Die Rivalen-Simulation bleibt einfach: Die Werte stehen in einer Tabelle je Art, statt dass die Rivalen wirklich züchten ([Wirtschaft](wirtschaft-und-progression.md#rivalen)).

**Im Langzeit-Slice** ([ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md)) wird die Schau-Stärke der NPCs nicht mehr als feste Zahl gepflegt, sondern aus dem Idealstandard berechnet: als Anteil am Ideal je Liga. Startwerte aus der Machbarkeitsprobe:

| Liga | Schau-Stärke der NPCs |
|---|---|
| Dorf | etwa auf dem Niveau guter Wildtiere |
| Regional | zwischen Dorf und Königlich, aber so hoch, dass trainierte Gründer dort nicht sofort aufs Podest kommen |
| Königlich | klar über der Regionalliga; der Anteil am Ideal je Liga steht in `NPC_FELD[liga].schau` (`daten/wettbewerb.ts`) |

Wie stark die Rennfelder der Königlichen Liga sind, legen die Entscheidungen nicht fest; Startwerte stehen im Code (`NPC_FELD.koeniglich.rennen`) und warten auf den Spieltest.

### Startaussicht vor der Nennung

Vor jeder Nennung zeigt das Anschlagbrett, worauf sich der Spieler einlässt. Was es zeigt, folgt der Regel aus [ADR 0001](../entscheidungen/0001-genetik-sichtbar-durch-geraete-und-wissenschaftler.md): Zahlen gibt es nur mit dem passenden Gerät ([ADR 0014](../entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md)).

| Stand | Startaussicht |
|---|---|
| ohne Messstand | die Einschätzung in Worten und die Liste der Gegner (Gestüt und Art) |
| immer | was zu schlagen ist, in der Einheit der Disziplin: das beste erwartete Ergebnis im Feld und was fürs Podest reicht ([ADR 0021](../entscheidungen/0021-anschauliche-wertung.md)) |
| mit Messstand oder einem Talentspäher der Stufe 3 | zusätzlich das erwartete Ergebnis des eigenen Drachen bei schwachem, durchschnittlichem und geübtem Spiel und sein Platz |
| zu Gegnern | nur, was aus früheren Begegnungen bekannt ist: zu einem Gegner-Gestüt das letzte bekannte Ergebnis in dieser Liga und Disziplin („hat uns im Frühling geschlagen“) |

Die Einschätzung fasst zusammen, wo der eigene Drache bei welchem Spiel landen würde. Das Spiel rechnet sie ohne die verborgene Tagesform der Gegner:

| Einschätzung | Bedeutung |
|---|---|
| Favorit | schon mit durchschnittlichem Spiel auf Platz 1 |
| Podestkandidat | mit durchschnittlichem Spiel auf dem Podest |
| Außenseiter | aufs Podest nur mit gutem Spiel |
| chancenlos | selbst mit perfektem Spiel kein Preisgeld |

So zahlt niemand blind Startgebühren für aussichtslose Starts. Die Einschätzung hilft auch bei der Frage, wen man selbst führt: Am meisten lohnt das, wo das Spiel den Platz entscheidet.

### Erfahrung und Bindung

- **Erfahrung** in der Disziplin hebt den Basiswert um bis zu +15 % (`ERFAHRUNG.bonus`, ADR 0040). Ein erfahrener Veteran schlägt einen gleich begabten Neuling, aber keinen deutlich besser veranlagten ([Laufbahn](drachenleben.md#laufbahn-und-erfahrung)).
- **Techniken** der besonderen Tage heben den Basiswert in ihrem Anwendungsfall (`TECHNIK.bonus`, [ADR 0013](../entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md)). **Meistertechniken** ändern stattdessen einen sichtbaren Stellwert der Handhabung im Minispiel, auf jeder Strecke und Bahn ihrer Disziplin; Bezugsläufe, Personal und Assistenz rechnen mit denselben Werten ([ADR 0022](../entscheidungen/0022-trainingsplatz-und-meistertechniken.md)). Gegner haben keine Techniken.
- **Bindung erweitert den Korridor nach oben:** Ein Drache, der seinem Züchter vertraut, setzt Kommandos besser um. Ab der Stufe „Verbunden“ steigt `o` um 2 Prozentpunkte, bei „Seelenband“ um 4. Scheue Drachen setzen Kommandos unzuverlässig um ([Bindung](drachenleben.md#bindung)). Im Wettbewerb wächst die Bindung nur durch den selbst geführten Start.
- **Eigenheiten** verschieben einzelne Starts leicht (z. B. „Angeber“, „Lampenfieber“).

## Selbst führen oder Personal

Entschieden in [ADR 0014](../entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md); sie ersetzt „jeder Start ein Minispiel“ aus [ADR 0002](../entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md). Der Leistungskorridor und seine Garantie gelten unverändert.

| Start | Ablauf |
|---|---|
| **selbst geführt** (höchstens einer je Festtag; dazu der Ligakampf, [ADR 0033](../entscheidungen/0033-kampfliga.md), vorläufig) | Der Spieler spielt das Minispiel oder nutzt den Assistenzmodus. Nur so ein Start stärkt die Bindung. Ein begonnener Lauf zählt; wer abbricht, hat aufgegeben ([ADR 0046](../entscheidungen/0046-kein-zweiter-versuch.md)). |
| **alle weiteren gemeldeten Drachen** | Das Personal führt sie: der Coach der Disziplin, sonst der Stallbursche (automatische Auflösung). |

- „Wen führe ich heute selbst?“ ist bei jedem Festtag eine kleine Entscheidung über Bindung und Ertrag.
- Mit dem [Saisonkalender](#festtage-und-meisterschaft) bleiben etwa 8–10 Minispiele je Spieljahr. Jedes soll ein Höhepunkt sein, keine Fließbandarbeit. Mit dem Ligakampf zusätzlich werden es bis zu 15 (Nachtrag in ADR 0014, bewusste Folge des Wunsches des Auftraggebers vom 2026-11-17).
- Falls Spieler, die die Minispiele lieben, im Spieltest zu wenige davon haben, kann eine Hausregel „alle Starts selbst führen“ in den Einstellungen folgen. Sie ist bewusst nicht der Standard.

### Gegen Minispiel-Ermüdung

Entschieden in der [Ergänzung zu ADR 0002](../entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md#ergänzung-2026-11-06-nach-dem-konzept-review), angepasst durch [ADR 0014](../entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md).

- **Stallbursche ab Spielbeginn**: Ein günstiger Einsteiger-Coach (Skill 0, Startwert `p̄ ≈ 0,40`) ist von Anfang an im Gestüt und kann alle Disziplinen automatisch auflösen. So gilt [ADR 0002](../entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md) weiter (automatisch nur mit Personal). Echte Coaches heben den Erwartungswert.
- **Nennungslimit**: höchstens drei Starts je Festtag und Gestüt, je Drache ein Start. Das hält die Saison überschaubar und zwingt zur Auswahl der besten Drachen. Der Ligakampf belegt keine der drei Nennungen ([ADR 0033](../entscheidungen/0033-kampfliga.md), vorläufig).
- **Assistenzmodus** (Barrierefreiheit): In den Einstellungen lässt sich `p` auf einen festen Wert setzen (`ASSISTENZ_P`), ohne Coach-Kosten. Er ersetzt das Minispiel des selbst geführten Starts und behält dessen Bindungszuwachs, damit niemand wegen einer Einschränkung schlechter gestellt ist. Weil er nur für diesen einen Start gilt, verdrängt er das Personal nicht. Er ist neutral fürs Balancing, weil er dem durchschnittlichen Spieler entspricht, und hilft bei Rhythmus- oder Feinmotorik-Hürden.

### Coaches

- Ein Coach pro Disziplin: **Arenameister** (Kampf), **Schau-Handler** (Schau), **Flugjockey** (Rennen), **Schießmeister** (Zielschießen). Coaches trainieren die Drachen in ihrer Disziplin und führen ihre Starts.
- **Skill 1–10** bestimmt die Verteilung von `p`:
  - Erwartungswert `p̄ = 0,40 + 0,05 · Skill` (Startwert, [ADR 0014](../entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md): Stallbursche mit Skill 0 → 0,40; Skill 1 → 0,45; Skill 10 → 0,90).
  - Die Streuung sinkt mit steigendem Skill.
  - Ein sehr guter Spieler kann also mehr herausholen als ein Spitzencoach, aber der Spitzencoach ist verlässlich.
- **Personal lohnt sich ab dem zweiten Starter:** Die Gehälter werden so eingestellt, dass sich ein Coach der Stufe 3 mit zwei regelmäßigen Startern trägt.
- **Lehrauftrag** ([ADR 0022](../entscheidungen/0022-trainingsplatz-und-meistertechniken.md)): Steht die Anlage der Disziplin in Stufe 2, lehrt der Coach einem Drachen nebenher die Meistertechnik, eine Jahreszeit lang und ohne besondere Tage. Er lehrt einen Drachen zur Zeit. Der Stallbursche lehrt nicht. Die Coaches stehen an ihrer Anlage auf dem Trainingsplatz.
- Später, nicht in diesem Abschnitt ([ADR 0022](../entscheidungen/0022-trainingsplatz-und-meistertechniken.md)): Coaches sammeln Erfahrung und steigen im Skill; **Eigenheiten** (Beispiele): „Thermikflüsterer“ (Bonus auf Bergstrecken), „Liebling von Richterin Ammerland“ (Bonus bei einer bestimmten Richterin), „Hitzkopf“ (hohe Streuung).
- Kosten: Gehalt pro Saison, Spitzencoaches zusätzlich Prämien bei Siegen.
- Die automatische Auflösung wird als kurze Zusammenfassung oder optionale Wiederholung (Replay) gezeigt.

## Disziplinen

### Schau

- Bewertung gegen den **Idealstandard** der Art (z. B. „Hörner sichelförmig, Spannweite 2,1 × Körperlänge, Muster getigert“, siehe [unten](#idealstandard-und-standardtafel)).
- Basiswert aus Standardtreue, Farbe, Muster, Glanz, Symmetrie, Seltenheit und Zustand.
- **Die Schau altert** ([ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md)): Glanz und Kondition lassen im Alter nach wie die Rennleistung; der Altersfaktor wirkt auch auf den Schau-Basiswert. Erfahrung gleicht das eine Weile aus. Erst damit gibt es einen Grund für den Generationswechsel.
- **Eine Schau je Liga** ([ADR 0037](../entscheidungen/0037-mechanik-entschlackung-vor-1-0.md)): Je Festtag und Liga gibt es genau eine Schau für alle Arten. Reinrassige werden gegen den Standard ihrer Art gerichtet, Mischlinge gegen den bestpassenden Artstandard; niemand wird ausgesperrt. Eigene Klassen für Farbschlag, Schlag und Rasse folgen in Phase 5 ([Anerkennung in Stufen](arten-und-hybride.md#von-der-kreuzung-zur-rasse)).
- **Richter** haben persönliche Vorlieben; wer sie kennt, präsentiert gezielt.
- **Moden** wechseln jede Saison und verschieben Standards und Marktpreise.
- **Minispiel „Ringvorführung“**:
  - *Ringlauf*: Rhythmus halten, damit der Drache gleichmäßig läuft. Unruhige Drachen (wenig Gelassenheit) machen das schwerer.
  - *Präsentation*: In Schlüsselmomenten wählt der Spieler, welche Stärke er dem Richter zeigt (Hörner, Flügel, Muster …). Wer die Vorlieben des Richters kennt, ist im Vorteil.
- Korridor: eng, seit ADR 0021 etwas breiter als zuvor (`KORRIDOR`).
- **Richterpunkte (ADR 0021):** Vor der ersten Runde steht die Erscheinung fest, das Ergebnis bei der schwächsten Vorführung. Der Richter bewertet sie im Ring Teil für Teil (Standard, Glanz, Symmetrie, Seltenheit, Gelassenheit, Auftreten): Er sagt, worauf er schaut, hält je Teil ein Schild mit dessen Anteil hoch und steckt es dann vor dem Pult in den Boden; zuletzt zeigt er die Summe (`schauTeilpunkte` im Kern, Anteile wie im Schauwert). Nach jeder Runde (Laufabschnitt mit Präsentation) hält der Richter ein Schild mit den Punkten dieser Runde hoch. Erscheinung und Runden ergeben genau das Ergebnis in der Rangliste (`schauErgebnis` im Kern, `pNachRunde` im Minispiel).

### Idealstandard und Standardtafel

Entschieden in [ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md). Der Rassestandard beschreibt ein **Ideal, nicht den Durchschnitt der Art**. Bisher beschrieb er den Durchschnitt, deshalb standen schon Wildtiere an der Decke, und es gab nichts zu erzüchten.

- Je Art verlangt der Standard bei 6–8 Merkmalen Ausprägungen, deren Allele in der Wildpopulation nur mäßig häufig sind (grob 10–30 %).
- Ein typischer Gründer erreicht damit 55–65 % Standardtreue, eine durchgezüchtete Linie nahe 100 %.
- Die meisten dieser Merkmale sind bei Mischerbigen sichtbar. Zwei bis drei sind rezessiv; dafür braucht man das Labor.
- Ein Gründerpaar trägt nie alle Ideal-Allele. Markt, Deckdienste und Wildfänge bekommen dadurch eine Aufgabe, und Zertifikate („trägt Quaste“) einen Wert.
- Das Ideal ist im Spiel zu sehen: als gemalte **Standardtafel** mit dem gezeichneten Idealdrachen im Verbandshaus und im Kontor ([Raumansichten](../oberflaeche/raumansichten.md#neue-fenster-aus-der-konzept-überarbeitung)). Anerkannte Farbschläge bekommen dort einen Eintrag.
- **Im Langzeit-Slice** (Startwerte): ein Idealstandard für Funkendrache, Glutdrache und Wyvern mit je sieben Merkmalen. Zielverteilung der Wildtiere: Standardtreue 50 / 56 / 64 % (5 % / Median / 95 %); ein Test prüft das je Art.
- **Risiko:** Ein Ideal je Art kann alle Spieler zum selben Drachen führen. Dagegen wirken Farbschläge als eigene Klassen, wechselnde Moden, Richtervorlieben und am Ende die eigene Rasse mit eigenem Standard.

### Rennen

- Streckenprofile: Sprint, Langstrecke, Bergpass (viele Kurven), Thermikstrecke, Unwetter. Je Festtag wechselt das Profil.
- Varianten: Flugrennen, Bodenrennen (Lindwürmer und Vierbeiner, ADR 0017 und 0044), Schwimmrennen (Gezeitendrachen, später).
- Basiswert aus Geschwindigkeit, Wendigkeit, Ausdauer und Masse, gewichtet nach Streckenprofil.
- **Minispiel**: Steuerung durch den Parcours, Energiemanagement (Sprinten kostet Ausdauer), Thermik und Windschatten nutzen. Die Attribute bestimmen Höchsttempo, Kurvenradius und Energievorrat. Renn-Proben in Abenteuern fliegt der Drache allein, ohne Schrittmacher und Windschatten (`PROBE.schrittmacher`, Entscheidung Auftraggeber 2026-12-03).
- **Animation**: Der eigene Drache und der Schrittmacher fliegen sichtbar. Beim Sprinten und Steigen schlagen sie kräftig mit den Flügeln, beim Reisetempo ruhiger, in der Thermik gleiten sie. Himmelsdrachen bewegen sich mit einer Körperwelle, Lindwürmer im Bodenrennen schlängelnd.
- **Wertung (ADR 0021): die Rennzeit.** Alle Starter fliegen dieselbe Strecke (`rennstrecke`, Gestalt je Profil in `RENNSTRECKEN`). Das Reisetempo folgt aus dem Rennwert, dem bisherigen Basiswert mit Attributen nach Strecke, Tagesform, Erfahrung, Alter und Techniken. Ein langsamer Drache braucht sichtbar länger. Die Uhr des Minispiels ist die Rennzeit (Ankunft plus Strafzeit). Marken auf der Streckenleiste zeigen, wo die Gegner bei gleicher Zeit wären; im Feldrennen der Rennmeisterschaft fliegen sie sichtbar mit ([unten](#festtage-und-meisterschaft)). Die Logik steht im Kern (`minispiele/rennlauf.ts`).
- **Klassen (Entscheidung 2026-11-07): Rennen bleiben offen für alle Arten.** Es gibt keine Artklassen (auch die Schau hat seit ADR 0037 keine mehr: eine Schau je Liga).
  - Begründung: Im Rennen zählt Tempo. Einen schnellen Drachen zu züchten ist genau die Aufgabe, also soll eine langsame Art nicht durch eine eigene Klasse geschützt werden („Zucht entscheidet“).
  - Frust entsteht nicht durch langsame Arten, sondern durch blinde Nennungen. Dagegen hilft die [Startaussicht](#startaussicht-vor-der-nennung).
  - Dorfrennen haben gemischte Felder, in denen auch Funkendrachen aufs Podest kommen, besonders auf dem Bergpass. Regionalrennen gehören den Rennzüchtern.
  - Klassen nach Bauplan entstehen später als eigene Varianten (Flugrennen, Bodenrennen für Lindwürmer, Schwimmrennen für Gezeitendrachen), sobald es Arten gibt, die nicht fliegen. Im Vertical Slice fliegen alle drei Arten.
  - Neu prüfen, wenn Spieltests zeigen, dass Züchter mit langsamen Arten das Rennen ganz meiden.
- **Bodenrennen (entschieden 2026-11-15, [ADR 0017](../entscheidungen/0017-lindwurm-als-vierte-art.md#nachtrag-2026-11-15-das-bodenrennen)):** Je Festtag und Liga gibt es ein Flugrennen und ein Bodenrennen auf derselben Strecke. Wer fliegt, startet im Flugrennen; wer nicht fliegt (Lindwurm, Kriechwyvern), im Bodenrennen. Das entscheidet das Aussehen, nicht die Art. Seit [ADR 0044](../entscheidungen/0044-bodenrennen-ohne-tore.md) dürfen auch Vierbeiner am Boden laufen, Wyvern und Himmelsdrachen nicht (`BODENLAEUFER`, `darfInRennklasse`); wer in beiden Klassen starten darf, wählt am Anschlagbrett.
  - Am Boden zählen Kraft, Ausdauer und Panzer; es gibt keinen Flugabzug. Die Gewichte stehen in `RENNKLASSEN` (`packages/kern/src/spiel/daten/wettbewerb.ts`).
  - Die Felder: Rivalen schicken Vierbeiner (`NPC_FELD[liga].rennArten.boden`), ab der Regionalliga laufen Lindwürmer von Gastgestüten aus dem Felsengrund mit (`NPC_FELD[liga].rennGaeste`). Die Gäste stehen nicht in der Jahreswertung. Die Stärke folgt aus der Liga wie im Flugrennen.
  - Das Bodenrennen zählt wie das Rennen der Liga: Preisgeld, Pokale, Meistertitel, Ruf. In der Jahreswertung zählt je Festtag der bessere Platz aus beiden Rennklassen.
  - Je Rennklasse gibt es eigene Techniken, auch eine eigene Meistertechnik. Beide Rennklassen trainieren am Flugparcours.
  - **Minispiel am Boden (ADR 0044):** keine Tore. Der Drache läuft einen Geröllhang entlang (oben ist hangauf) und hält die brockenfreie Gasse um die Ideallinie. Felsbrocken lassen kurz stolpern (Wendigkeit verkürzt es), Geröll bremst (Panzerung dämpft es), Felsplatten beschleunigen; Sonnensteine füllen die Ausdauer wie die Thermik. Zahlen in `BODENLAUF` und `BODENSTRECKEN`, Kulisse und Benennung in `RENN_KULISSE` (`packages/app/src/minispiele/rennen/kulisse.ts`). Die Spur des Schrittmachers ersetzt den Windschatten, der Schnellstoß den Sprint.

### Zielschießen

Entschieden in [ADR 0018](../entscheidungen/0018-zielschiessen.md); in Kern und App umgesetzt. Stellwerte: `ZIELBAHNEN`, `ZIELSCHIESSEN` und `NPC_FELD` in `packages/kern/src/spiel/daten/wettbewerb.ts`.

- Basiswert aus Präzision, Odem-Reichweite, Odem-Kraft und Gelassenheit, dazu etwas Wendigkeit und Ausdauer.
- **Zielbahnen** wechseln von Festtag zu Festtag wie die Strecken des Rennens: **Scheiben** (klein und nah, Präzision und eine ruhige Hand), **Weitziele** (Odem-Reichweite), **Tonkrüge** (nur ein kräftiger Odem lässt sie zerspringen). Jede Bahn hat eine Technik.
- **Keine Klassen:** Alle Arten schießen gegeneinander, auch der Lindwurm. Funkendrachen zielen am genauesten, Glutdrachen speien am kräftigsten, Wyvern schwenken am schnellsten, Lindwürmer sind am gelassensten. Keine Art ist auf allen Bahnen vorn; der Abstand zwischen den Arten ist deutlich kleiner als im Flugrennen.
- **Coach:** der Schießmeister.
- **Minispiel**: Zielen mit wackelndem Fadenkreuz (je höher Präzision und Gelassenheit, desto ruhiger), Odem aufladen und im richtigen Moment loslassen. Die Werte des Drachen bestimmen Zittern, Aufladezeit, Haltezeit, Reichweite, Schwenk und Abdrift; Ziele und Wind sind je Veranstaltung für alle gleich (Kern-Abfrage `zielschiessAufgabe`). Umsetzung in der App (`packages/app/src/minispiele/zielschiessen/`, Stellwerte in `logik.ts`). Leitsatz nach dem ersten Spieltest des Auftraggebers (2026-11-15): **Was man sieht, ist, was gewertet wird.**
  - *Ablauf:* ruhig und konzentriert, wenige Schüsse, jeder zählt. Es steht immer nur das Ziel, das dran ist: Beim Schwenk des Drachen (Wendigkeit) klappt das vorige weg und das nächste hoch wie ein Papierteil, so überdeckt nie ein Ziel ein anderes. Je Ziel genau ein Schuss und eine feste Zeit; wer sie verstreichen lässt, verschenkt den Schuss. Das erste Ziel ist ein ruhiger Auftakt mit mehr Zeit und kurzen Hinweisen am Kreuz („halten lädt“, „loslassen schießt“).
  - *Fadenkreuz:* Es steht dort, wo der Odem einschlüge, ließe der Spieler jetzt los: Wackeln der Hand, Wind mit der Böe von jetzt und Abfall bei der Ladung von jetzt sind eingerechnet. Der Spieler hält also mit dem Kreuz aufs Ziel; Kopfrechnen braucht es nicht. Eine dünne Punktlinie zeigt die Flugbahn (beim ersten Ziel ganz, danach das letzte Stück) und erklärt, warum das Kreuz neben der Hand steht. Die Hand wackelt im Atemtakt: Sie wird regelmäßig ruhig, und wer dann loslässt, trifft die Mitte. Darin, im Zeitpunkt und in der Zeit liegt die Schwierigkeit.
  - *Ladung:* Ein Ring um das Kreuz füllt sich beim Halten; voll glüht er rot, und eine Lunte zeigt, wie lange die Ladung noch hält, bevor sie verpufft. Eine halbe Ladung trägt weniger weit; das Kreuz sinkt dann. Bei Krügen markiert ein Strich, ab wann ein Krug zerspringen kann.
  - *Wind und Reichweite:* Ein Wimpel am Mast und ziehende Wolken zeigen den Wind, die Anzeige nennt ihn in Worten. Er versetzt den Odem mit der Entfernung stärker und schwankt in Böen. Hinter der Reichweite fällt der Odem ab. Beides sieht der Spieler am Kreuz und an der Flugbahn, nicht an einer eigenen Linie.
  - *Einschlag und Rückmeldung:* Der Feuerball fliegt auf genau der Bahn der Vorschau zum Einschlag. Ein Treffer flammt im Ziel auf und brennt einen Fleck hinein, ein Fehlschuss qualmt grau und hinterlässt einen Rußfleck daneben. Getroffen ist, was im gezeichneten Umriss liegt (beim Krug sein Umriss, nicht ein Kreis). Ein Banner nennt den Ausgang (Ring, „Mitte!“, „Zersprungen!“, „Nur ein Sprung“, „Daneben“) und bei einem Fehler in einem Satz den Grund: vom Wind verweht, zu früh losgelassen, zu kurz, verwackelt, daneben gezielt, beim Krug nicht mittig. Ein Schussbrett unten rechts zeigt je Ziel, wie der Schuss saß.
  - *Zielbahnen:* **Scheiben** stehen klein und nah auf Böcken und werden nach gleich breiten Ringen gewertet (`SCHUSS_PUNKTE.ringe`). **Weitziele** hängen fern an hohen Masten; Wind und Abfall zählen am meisten. **Tonkrüge** sind groß, die Zeit je Krug ist knapp, und ein Krug zerspringt nur voll geladen und mitten in den Bauch getroffen, sonst bekommt er nur einen Sprung. Den Unterschied sagt vor dem Start ein Satz.
  - *Darstellung:* Papiertheater wie das Rennen, prozedural gezeichnet: Prospekt mit Hügeln, die Bahn in die Tiefe, Ziele als Papierteile, vorn die Brüstung, oben eine Wimpelkette. Der eigene Drache steht als Papierfigur am Stand, atmet beim Laden ein und speit beim Schuss Feuer (Bewegung `feuerspucken` der Darstellung). Über der Bühne stehen nur die Zeit je Ziel und der Wind.
  - *Wertung (ADR 0021): die Punkte.* Zehn Ringe zählen 10 bis 1, ein zersprungener Krug die volle Zahl, einer mit Sprung einen Teil (`SCHUSS_PUNKTE`). Die Summe der Schüsse ist die Wertung. Gegner und Personal bekommen Punkte zwischen zwei Bezugsschützen mit ihrem Drachen: einem bestmöglichen (rechnet Wind und Abfall ganz ein, lässt im ruhigsten Moment los) und einem sauberen ohne Gespür (zielt mit der Hand auf die Mitte und lässt bei voller Ladung los). Gegner bleiben unter der Höchstpunktzahl (`FUEHRUNG.gegnerHoechstens`). Das Zielschießen ist die Disziplin, in der das Können am meisten ausgleicht. Die Logik steht im Kern (`minispiele/schiessstand.ts`).

### Kampf (Arena)

Entschieden in [ADR 0028](../entscheidungen/0028-kampf-baenderkampf.md) (Umfang vom Auftraggeber am 2026-11-17 angenommen), gewertet als **Kampfliga** nach [ADR 0033](../entscheidungen/0033-kampfliga.md); in Kern, Darstellung und App gebaut. Stellwerte: `KOMMANDO`, `AUFLOESUNG`, `KAMPF`, `KAMPF_PUNKTE`, `ANSAGE`, `RINGREGELN`, `KAMPF_TECHNIK` in `packages/kern/src/spiel/daten/minispiele.ts`, die Liga in `KAMPFLIGA` (`daten/wettbewerb.ts`); Logik in `minispiele/kampf.ts`, Kämpfe der Rivalen in `wettbewerb-kampf.ts`, Spielplan in `kampfliga-plan.ts`, Tabelle in `kampfliga.ts`. **Tafel, Zahlen, Namen und Texte sind vorläufig und abzunehmen.**

- **Bänderkampf:** ein sportlicher Schaukampf nach Turnierregeln. Jeder Drache trägt drei Bänder (Hals, Flanke, Schweif); wer einen Gang gewinnt, reißt dem anderen eines ab. Höchstens sieben Gänge; vorher endet der Kampf, wenn einer alle Bänder verloren hat. Niemand wird ernsthaft verletzt.
- **Ein Gang:** Der Gegner kündigt mit dem Körper an, was er vorhat (duckt sich: Vorstoß; weicht zurück: Abwehr; hebt den Schweif: Ausweichen; holt Luft: Odem) – meist ehrlich, manchmal als Finte. Manchmal zeigt er dazu ein feines Zeichen (Krallen im Sand, Schuppen gesträubt, Schweifspitze zuckt, Nüstern glühen), das bei einer Finte oft seine wahre Absicht verrät. Der Spieler wählt ohne Zeitdruck eines von vier Kommandos.
- **Tafel der Auflösung** (ein Kreis; der im Vorteil zählt `KAMPF.vorteil`-mal so viel, wer mindestens `KAMPF.patt`-mal so viel hat, gewinnt den Gang; Zahlen und ihre Abstimmung: [ADR 0028](../entscheidungen/0028-kampf-baenderkampf.md#abstimmung-nach-dem-ersten-spielbild-2026-11-16)):

| Paarung | Satz |
|---|---|
| Vorstoß – Vorstoß | Zwei Vorstöße prallen aufeinander: Die größere Wucht gewinnt. |
| Vorstoß – Abwehr | Ein Vorstoß drückt die Abwehr beiseite: Wucht gegen Panzer, der Vorstoß im Vorteil. |
| Vorstoß – Ausweichen | Wer ausweicht, lässt den Vorstoß ins Leere laufen und schnappt im Vorbeigehen nach dem Band: Wendigkeit gegen Wucht, das Ausweichen im Vorteil. |
| Vorstoß – Odem | Einer stürmt, einer speit: Wucht gegen Odem, keiner im Vorteil. |
| Abwehr – Abwehr | Beide decken sich und warten ab: Kein Band fällt, beide schöpfen Kraft. |
| Abwehr – Ausweichen | Einer deckt sich, einer umkreist ihn: Wendigkeit gegen Panzer, keiner im Vorteil. |
| Abwehr – Odem | Die Abwehr fängt den Odem mit den Schuppen ab: Panzer gegen Odem, die Abwehr im Vorteil. |
| Ausweichen – Ausweichen | Beide umkreisen sich und schnappen nach den Bändern: Der Flinkere gewinnt. |
| Ausweichen – Odem | Der Odem füllt den Ring, Ausweichen hilft nicht: Odem gegen Wendigkeit, der Odem im Vorteil. |
| Odem – Odem | Zwei Flammen treffen sich: Die stärkere Glut gewinnt. |

  Jedes Kommando ist gegen genau eines im Vorteil und gegen genau eines im Nachteil. Die Antwort nach Lehrbuch auf eine Ansage ist das Kommando im Vorteil (Vorstoß → Ausweichen, Abwehr → Vorstoß, Ausweichen → Odem, Odem → Abwehr); eine Finte zeigt genau ein solches Zeichen, auf das die Lehrbuch-Antwort gegen die wahre Absicht verliert.
- **Werte:** Vorstoß aus Stärke und Masse, Abwehr aus Panzerung und Masse, Ausweichen aus Wendigkeit und Geschwindigkeit, Odem aus Odem-Kraft und -Reichweite; Aggression hebt den Vorstoß und schwächt die Abwehr. Kraftvorrat aus der Ausdauer, Erholung je Gang aus der Konstitution. Vorstoß und Odem kosten drei Kraft, Ausweichen zwei, Abwehr eine; reicht die Kraft nicht, wirkt das Kommando nur halb. Im Rückstand wirkt jedes Kommando je Band etwas schwächer, je weniger Mut der Drache hat.
- **Zucht entscheidet, Lesen lohnt sich** (Abstimmung 2026-11-16): Die Wucht der vier Kommandos eines Drachen liegt nicht weiter auseinander als der Vorteil (`KAMPF.spreizung`), damit die richtig gelesene Antwort zählt; der Abstand zwischen Drachen bleibt. Unter Gleichen gewinnt, wer aufmerksam liest (`kampf.aufmerksamerZug`), gut die Hälfte bis zwei Drittel, der bestmögliche Pilot fast alles, der Zufall ein Fünftel; gegen 1,35-fache Werte gewinnt auch der Aufmerksame selten. Kämpfe dauern im Mittel fünf bis sechs Gänge. Tabelle und Begründung in ADR 0028.
- **Keine Ringregeln** ([ADR 0037](../entscheidungen/0037-mechanik-entschlackung-vor-1-0.md)): Alle Kämpfe laufen nach denselben Regeln; Kreidekreis, Feuerschalen und Bänder-Pfosten im Ring sind nur Schmuck. Die drei Kampftechniken (Rammstoß, Kurzer Atem, Schweiffinte) wirken in jedem Kampf, Liga wie K. o. (Wirkung in `TECHNIKEN`, `daten/zuwendung.ts`). Die Meistertechnik **Ruhiges Auge** zeigt einmal je Kampf die wahre Absicht des Gegners.
- **Kampfliga (ADR 0033):** je Liga und Jahr eine Liga aus sieben Rivalen und dem eigenen Gestüt mit **festem Spielplan** (einfache Runde über die sieben übrigen Festtage, die Kampfmeisterschaft an der Wintersonnwende ist das Turnier). An jedem Spieltag stellt jedes Gestüt einen Kämpfer; das eigene trifft jeden Rivalen einmal. Ein Kampf endet nach den Bändern am Ende des letzten Gangs mit **Sieg (2 Punkte), Unentschieden bei gleich vielen Bändern (1) oder Niederlage (0)** – entschieden vom Auftraggeber; Unentschieden sind selten (4,7 % der Kämpfe). Die **Tabelle** (Kämpfe, Siege, Unentschieden, Niederlagen, Bänder abgerissen : verloren, Punkte; Gleichstand: Bänderdifferenz, Siege, direkter Vergleich) ist abgeleitet, nicht gespeichert. Kämpft das Gestüt an einem Spieltag nicht, tritt sein Gegner gegen einen Gast an; für das Gestüt zählt kein Kampf. Lohn: eine **Siegprämie** je Kampf (Unentschieden die Hälfte), am Jahresende die Ehrung der Jahreswertung für die besten drei und der **Ligapokal** für den Ersten. Ein einzelner Ligakampf hat keinen Platz und bringt keinen Pokal, keine Rosette, keinen Titel und keinen Ruf. Der Ligakampf belegt keine Nennung und darf zusätzlich selbst gekämpft werden (vorläufig).
- **Wertung (ADR 0021):** direkt aus dem Kampf; die feine Wertung (Punkte für Bänder und Deutlichkeit) misst intern nur noch die Führung und wird nirgends gezeigt. Gegner, Personal und Assistenzmodus kämpfen mit einem simulierten Piloten ihrer Führungsgüte zwischen dem sauberen (antwortet nach Lehrbuch) und dem bestmöglichen (liest auch die feinen Zeichen, teilt Kraft ein); Gegner sind gedeckelt. Die App übergibt die Kommandos, der Kern spielt nach; fehlende Gänge führt der Assistenzmodus zu Ende.
- **Folgen:** Ein Start erschöpft nicht, in keiner Disziplin (Erschöpfung kommt nur aus Training und Ausflügen); angenommen war „jeder Kampf kostet Kraft, also eher eine Ruhewoche“ – entschieden am 2026-11-17: Starts erschöpfen nicht, auch der Kampf nicht (ADR 0028). Nach einer klaren Niederlage (zwei oder drei Bänder Rückstand) selten eine **leichte Blessur** ([Drachenleben](drachenleben.md)).
- **Kampfring und Arenameister:** vierte Anlage des Trainingsplatzes (zwei Stufen, Übungskampf gegen einen zweiten eigenen Drachen, Meistertechnik ab Stufe 2), Coach „Arenameister“, Training in der Disziplin Kampf (`TRAINING.kampf`, gewählt im Fenster „Training“, [ADR 0039](../entscheidungen/0039-training-getrennt-vom-futter.md)).
- **Arten:** ein Bodenkampf für alle Arten, kein Elemente-Rad (Abweichung vom früheren Entwurf, vom Auftraggeber mit angenommen). Glutdrachen (Odem, Vorstoß) und Lindwürmer (Abwehr, Vorstoß) sind die Kämpfer; Wyvern weichen am besten aus; Funkendrachen haben keine Stärke und sind die schwächsten.
- **Rivalen:** Meister Glutgrund bevorzugt den Kampf (Entscheidung des Auftraggebers vom 2026-11-17, [ADR 0027](../entscheidungen/0027-rivalen-mit-gesichtern.md#nachtrag-2026-11-17-kampf-und-lieblingsarten)). Ein Aushängeschild kämpft mit Werten aus Art, Liga und Gestüt, nicht aus seinem Genom.
- **In der App gebaut** (`packages/app/src/minispiele/Kampf.svelte`, `minispiele/kampf/`; Tempo in `KAMPF_TEMPO`, `ablauf.ts`; vorläufig, abzunehmen):
  - *Ein Gang:* Der Gegner nimmt seine Haltung ein, das feine Zeichen kommt nach dem Anlauf dazu; die Bühne bleibt durchgehend im selben Ausschnitt (das Einblendbild „genauer hinsehen“, das den Gegner vergrößert zeigte, ist auf Wunsch des Auftraggebers vom 2026-11-17 entfallen). Dann wartet das Spiel, so lange der Spieler will: vier Kommando-Knöpfe rechts neben der Bühne mit Kosten und dem Vermerk „zu wenig: wirkt nur halb“, wenn die Kraft nicht reicht (Kern-Abfrage `kampf.fehltKraft`), Tasten 1–4, Pfeile und Eingabe, Maus, Berührung; mit 5 das Ruhige Auge, wenn der Drache es kann (die Ansage wird als sicher markiert). Kein automatisches Kommando; nach 15 Sekunden nur ein leiser Hinweis auf den Spickzettel. Beide führen aus, der Treffer fällt auf den Höhepunkt; nach gewonnenem Ausweichen holt der Schweifhieb das Band. Der Richter (Figur, Pult und Tafel wie in der Schau, `minispiele/richterpult.ts`; Auftraggeber 2026-12-27) hebt nach jedem Gang eine Tafel: Name dessen, der den Punkt bekommt, dazu ein Pfeil zu seiner Seite in seiner Bandfarbe, sonst ein zweifarbiges Schild mit „Beide halten stand“ (`gangTafel`); er senkt sie, bevor der nächste Gang beginnt; abgerissene Bänder fallen von der Figur und liegen danach im Sand. Die Leertaste überspringt die Bewegungen. Tempo: Ansage 1,3 s, Ausführung bis zum Treffer 0,75 s, Treffer 2 s, damit die Tafel lange genug steht (`KAMPF_TEMPO`); mit vier bis sechs Sekunden Bedenkzeit dauert ein Kampf 50–60 s.
  - *Was geschah und warum:* Unter dem Bild steht nach jedem Gang, wer den Punkt bekam und welches Band fiel, beide Kommandos, der Satz der Paarung (`AUFLOESUNG`) und die Werte in Worten (wer im Vorteil war, Wert gegen Wert, knapp/klar/überlegen, fehlende Kraft). Eine Finte wird aufgedeckt („Es war eine Finte: Das Ducken war nur Schein, … Die Nüstern haben ihn verraten.“), ein feines Zeichen aus Unruhe ebenso. Der Bericht bleibt stehen, während der nächste Gang angesagt und gewählt wird.
  - *Lage:* Was den Ausgang mitbestimmt, steht offen da (`kampfLage`): in der Einführung je Kommando „du stark · er schwach“ (vier Stufen), an den Knöpfen knapp und farbig, wo du über- oder unterlegen bist. Was der Gegner vorhat, verrät es nicht. Wer für kein starkes Kommando mehr Kraft hat, keucht.
  - *Lernen:* Die Einführung zeigt die beiden Drachen mit der Lage neben den Regeln; ihr Spickzettel ist eingeklappt und zeigt die vier Ansagen als kleine Bilder der Gegnerfigur mit Namen, feinem Zeichen und Antwort sowie „was schlägt was“; im Kampf stehen die Kommandos knapp und senkrecht rechts neben der Bühne, je mit Info-Zeichen (was es schlägt, wovon es gekontert wird, woran man es beim Gegner erkennt; aus den Kerndaten); der Spickzettel (Taste H) steht knapp links oben im Bild über dem eigenen Drachen, solange die Ansage zu deuten ist, nie über den Figuren (Aufteilung: [ADR 0058](../entscheidungen/0058-spielbuehne-fuellt-den-bildschirm.md)), und ist zu Beginn zu (die Einstellung merkt sich den Zustand; Auftraggeber 2026-12-06, K4). Die Einstellung „Zeichen im Kampf ansagen“ zeigt die Ansage als Beobachtung („Brocken duckt sich. Die Nüstern glühen.“), nie als Deutung; für Bildschirmleser steht sie immer in der Ansage der Bühne. Der Assistenzmodus verrät nichts mehr: Er spielt den Kampf ganz (wie in allen Minispielen).
  - *Ende:* Sieg, Unentschieden oder Niederlage nach Bändern, „gegen Rotwind · Bänder 3 : 0 · 2 Punkte“. Das Ergebnisfenster: „Sieg 3 : 0 Bänder · 2 Punkte · jetzt Zweiter der Dorfliga“, Gegner, Siegprämie und eine Blessur; alte Ranglisten des Kampfs zeigen nur „Sieg“. Hat der Spieler am Festtag auch einen Start im Feld selbst geführt, folgt der Ligakampf als zweites Minispiel.
  - *Drumherum:* Plakat mit Spieltag, Siegprämie und Gegner laut Spielplan (Aushängeschild mit Kopf, sonst der Züchter), darunter Tabelle und Spielplan der Liga; geschonte Drachen „geschont“ in der Wahl; Schonung an Namensschild, Box (Verband als Platzhalter) und Steckbrief; Kampfring mit Übungskampf; Entwicklerseite mit Gegnerart, Finten-Neigung und Ruhigem Auge (`probeKampfaufgabe`); Vorführstand `?demo=kampf`.
- **Kampfturnier zur Kampfmeisterschaft** ([ADR 0034](../entscheidungen/0034-kampfturnier.md), [ADR 0036](../entscheidungen/0036-ko-kampf-lebenspunkte.md); seit [ADR 0041](../entscheidungen/0041-meisterschaften-ueber-das-jahr.md) an der Wintersonnwende nach allen sieben Spieltagen): acht Starter gesetzt nach der Tabelle, bis zu drei K.-o.-Kämpfe als ein Start, eigener **Turnierpokal**, der anders aussieht als der Ligapokal und für kein anderes Ereignis verwendet wird.
  - *K.-o.-Kampf* ([ADR 0061](../entscheidungen/0061-echtzeit-kampf.md); auch in den Kampfproben der Abenteuer): Die Drachen kämpfen **in Echtzeit** um **Lebenspunkte** aus Konstitution und Panzerung. Angriffe brauchen Anlauf, Abwehr wirkt sofort: Ausweichen kontert den Vorstoß, Abwehr den Odem. Greifen beide an, werden beide getroffen. Dieselben vier Kommandos wie in der Liga; Zahlen in `KAMPF_ECHTZEIT` (`packages/kern/src/spiel/daten/minispiele.ts`). Am Kampfring wählt der Übungskampf zwischen Bänder- und K.-o.-Kampf, auch zu zweit.

### Weitere Disziplinen (Ideen)

Kunstflug/Dressur, Lastenflug, Tauchen, Schatzsuche, **Staffeln** (Teamwettbewerbe mit mehreren Drachen eines Gestüts).

## Rahmen

### Ligen als Leiter

Drei Ligen bilden eine Leiter, die auf den Idealstandard abgestimmt ist ([ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md)). Alle Ligen haben das ganze Jahr über Festtage. Den Zugang öffnet der Ruf ([Wirtschaft](wirtschaft-und-progression.md#ruf)).

| Liga | Zugang (Ruf, Startwert) | Niveau | Festplatz |
|---|---|---|---|
| Dorf | 0 | gute Wildtiere; die Gründer sind von Anfang an Podestkandidaten | Dorfwiese |
| Regional | 25 | ein bis zwei Generationen gezielter Zucht voraus | Regionalarena |
| Königlich | 60 | eine fast durchgezüchtete Linie | Königliche Arena |

**Ehrengäste** ([ADR 0047](../entscheidungen/0047-ehrengast-der-koeniglichen-liga.md)): Ein Drache mit Seelenband, Hortstücken, langer Laufbahn und Erfolgen ab der Regionalliga (mehrere Siege oder eine Meisterschaft) wird in die Königliche Liga eingeladen und startet dort auch ohne den nötigen Ruf (nicht im Kampf). Jeder Platz in der oberen Hälfte bringt ihm Ruf. Schwellen: `EHRENGAST` in `packages/kern/src/spiel/daten/wettbewerb.ts`.

**Balancing-Ziele** ([ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md)), gemessen mit der Langzeit-Probe:

- Ein gezielter Generationsschritt bringt 3–5 Punkte Schau-Potenzial.
- Das erste Regional-Podest fällt in das dritte bis fünfte Jahr.
- Das erste Podest in der Königlichen Liga fällt in das achte bis zwölfte Jahr.

### Festtage und Meisterschaft

Entschieden in [ADR 0013](../entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md). Statt vieler einzelner Veranstaltungen gibt es wenige, gewichtige **Festtage**, an denen alle Disziplinen ausgetragen werden. Startwerte im Langzeit-Slice:

- **Acht Festtage je Jahr** in den Wochen 2 und 5 (Frühling), 8 und 11 (Sommer), 14 und 17 (Herbst), 20 und 23 (Winter) ([Kalender](wirtschaft-und-progression.md#zeit-und-kalender)).
- Je Festtag und Liga gibt es eine Schau, ein Flug- und ein Bodenrennen (wechselndes Streckenprofil), ein Zielschießen (wechselnde Zielbahn) und einen Ligakampf bzw. an der Kampfmeisterschaft das Kampfturnier.
- Je Festtag höchstens drei Starts des Gestüts, je Drache ein Start; höchstens einen davon führt der Züchter selbst ([oben](#selbst-führen-oder-personal)).
- **Meisterschaften über das Jahr verteilt** ([ADR 0041](../entscheidungen/0041-meisterschaften-ueber-das-jahr.md), Entscheidung des Auftraggebers vom 2026-12-03): je Disziplin eine Meisterschaft in einer anderen Jahreszeit, jeweils am zweiten Festtag der Jahreszeit – **Schau im Frühling** (Blütenfest), **Rennen im Sommer** (Rosenfest), **Zielschießen im Herbst** (Herbstmarkt), **Kampf im Winter** (Wintersonnwende, das K.-o.-Kampfturnier). Welcher Festtag welche Meisterschaft trägt, steht nur in `FESTTAGE` (`FesttagDef.meisterschaft`). Die übrigen Disziplinen laufen dort als gewöhnlicher Festtag. Für **jede** Liga, auch die Dorfliga, zahlt die Meisterschaft das Anderthalbfache; der Sieger trägt den Titel Dorfmeister, Regionalmeister oder Königlicher Meister der Disziplin bis zur nächsten Meisterschaft derselben Disziplin, also ein Jahr. Die übrigen sieben Festtage sind die Spieltage der Kampfliga ([ADR 0033](../entscheidungen/0033-kampfliga.md)); das Turnier kommt nach dem letzten Spieltag, die Setzliste ist die ganze Tabelle.
- **Eigene Formate der Meisterschaften** (Format je Veranstaltung: `rennformatVon`, `schauformatVon`, `schiessformatVon`; Tabellen `RENNFORMAT`, `SCHAUFORMAT`, `SCHIESSFORMAT` in `packages/kern/src/spiel/daten/minispiele.ts`). Was im Bild zu sehen ist, wird gewertet: Die Gegner laufen und schießen im Kern deterministisch, das Minispiel zeigt genau diese Läufe.
  - *Rennmeisterschaft* ([ADR 0042](../entscheidungen/0042-echtes-rennen-im-feld.md)): Flug- und Bodenrennen als **Feldrennen** – das ganze Feld gleichzeitig im Bild, ohne Schrittmacher und Windschatten (auch *Sogflug* wirkt nicht); die Streckenleiste zeigt die Plätze im Lauf.
  - *Schaumeisterschaft* ([ADR 0043](../entscheidungen/0043-meisterschaftsformate-schau-und-zielschiessen.md)): Richtergremium aus drei Richtern, Vorrunde des ganzen Felds, dann Kür der besten im gemeinsamen Finalring; Vorrunde und Kür zählen zusammen.
  - *Schießmeisterschaft* (ADR 0043): Ausscheidung über Etappen auf wechselnden Bahnen, im Finale ein Scheibenduell gegen den sichtbaren Gegner, bei Gleichstand ein Stechschuss.
  - Der Sieg bringt neben dem Meistertitel eine eigene Trophäe je Liga statt des Meisterpokals: Rennpokal, Ehrenrosette, Schützenpokal (im Kampf der Turnierpokal; `TROPHAEEN_ARTEN`).

### Eigenes Hoffest

Einmal im Spieljahr lädt das Gestüt selbst ein ([ADR 0049](../entscheidungen/0049-eigener-festtag.md)), vom Wandkalender aus. Der Spieler wählt Größe, Wettbewerb und Gäste unter den bekannten Rivalen und zahlt alles mit der Einladung. Das Fest hat genau einen Wettbewerb in der Liga seiner Größe, ohne Startgebühr und ohne Meisterschaft. Eigene Drachen treten an wie an jedem Festtag. Geladene Rivalen stehen sicher im Feld. In Jahreswertung und Kampfliga zählt es nicht. Zahlen: `packages/kern/src/spiel/daten/eigenes-fest.ts`.

### Jahreswertung der Gestüte

- Je Liga und Disziplin sammeln das eigene Gestüt und die acht Rivalen-Gestüte Punkte: 5 / 3 / 2 / 1 für Platz 1–4. Gibt es an einem Festtag mehrere Klassen (Flug- und Bodenrennen), zählt je Gestüt der beste Platz. Im Kampf ist die Wertung die Tabelle der Kampfliga; ihr Erster bekommt statt des Ehrentellers den Ligapokal ([ADR 0033](../entscheidungen/0033-kampfliga.md)).
- In Woche 24 ehrt der Verband die besten Gestüte mit Brief, Ruf und Preisgeld. Die Höhe von Ruf und Preisgeld steht als Startwert im Code (`JAHRESWERTUNG.ehrung` in `packages/kern/src/spiel/daten/wettbewerb.ts`).

### Preisgeld, Startgebühren, Titel

- **Preisgeld wächst mit der Liga** ([ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md)), damit Zuchtfortschritt die Wirtschaft trägt. Die Startwerte für Platz 1–3 stehen im Code (`LIGEN.<liga>.preisgeld` in `packages/kern/src/spiel/daten/wettbewerb.ts`); die Meisterschaft zahlt das Anderthalbfache (`MEISTERSCHAFT.preisgeldFaktor`).

- **Startgebühren**: In der Dorfliga wird die Startgebühr bei leerer Truhe angeschrieben und vom Preisgeld einbehalten; ohne Preisgeld verfällt sie.
- **Titel** werden im Stammbaum vermerkt („Ch. Glutherz vom Aschenhorst“) und steigern den Wert der Nachkommen. Sichtbar werden sie als Pokal im Kontor und als Rosette an der Boxtür ([Raumansichten](../oberflaeche/raumansichten.md)).

### Altersklassen und Rivalen

- **Altersklassen** (bloße Idee, nicht geplant): Jugendwettbewerbe für Halbstarke, Veteranenklassen für Drachen ab 16 Jahren. Vom Auftraggeber am 2026-11-17 zur Idee zurückgestuft („das würde zu komplex werden“). Dazu kommt: Die Jugendphase dauert nur sechs Wochen, und Veteran ist ein Drache erst ab 16 Jahren ([ADR 0022](../entscheidungen/0022-trainingsplatz-und-meistertechniken.md)).
- **Rivalen mit Gesichtern** treten mit ihren Aushängeschild-Drachen immer wieder an ([Drachenleben](drachenleben.md#rivalen-mit-gesichtern), [ADR 0027](../entscheidungen/0027-rivalen-mit-gesichtern.md)). Umgesetzt: Fünf der acht Rivalen-Gestüte haben einen Züchter; sein Aushängeschild tritt in einer Disziplin an, im ersten Jahr seiner Laufbahn eine Liga unter der Heimatliga des Züchters, danach in ihr. Es ist der Starter, den das Gegnerfeld ohnehin zieht – gleiche Stärke, gleiches Ergebnis, nur mit Namen und Aussehen. Die Rangliste, das Anschlagbrett und die Rivalen-Karte zeigen es; die Bilanz gegen jeden Rivalen ist aus den Ergebnissen abgeleitet.
