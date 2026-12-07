# 0028 – Kampf: Bänderkampf mit Ansage und Kraftvorrat, Einzelkampf je Festtag, leichte Blessur

- Status: angenommen (alle Wahlen unter „Vorläufig, abzunehmen“ vom Auftraggeber am 2026-12-07 abgenommen; was spätere ADRs ändern, gilt dort. Vorher: Umfang vom Auftraggeber am 2026-11-17 angenommen: „wie empfohlen“, nach der Beschreibung „Kampf und Rivalen klingen erstmal gut so“; Tafel, Zahlen, Festtage, Namen und Texte unter „Vorläufig, abzunehmen“ warten auf ihn)
- Datum: 2026-11-17
- Geändert durch: [ADR 0033](0033-kampfliga.md), [ADR 0037](0037-mechanik-entschlackung-vor-1-0.md) – was dort entschieden ist, gilt vor diesem ADR
- Ergänzt: [ADR 0014](0014-ein-selbst-gefuehrter-start-je-veranstaltung.md) (ein selbst geführter Start), [ADR 0021](0021-anschauliche-wertung.md) (direkte Wertung), [ADR 0022](0022-trainingsplatz-und-meistertechniken.md) (Anlage, Coach, Meistertechnik), [ADR 0025](0025-werkbank-und-expeditionen.md) (Abwesenheit über eine Abfrage), [ADR 0027](0027-rivalen-mit-gesichtern.md) (Aushängeschilder)
- Betrifft: [Wettbewerbe](../systeme/wettbewerbe.md#kampf-arena), [Drachenleben](../systeme/drachenleben.md), [Attribute](../systeme/attribute.md#bedeutung-für-wettbewerbe), [Roadmap](../roadmap.md) Phase 5

## Kontext

Der Kampf ist die vierte und aufwendigste Disziplin. Der Entwurf (Elemente-Rad, Korridor, Verletzungen mit Heilzeit) war offen; ADR 0021 verlangt eine direkte Wertung, die aus dem Spiel kommt und nach denselben Regeln für Gegner und Personal gilt. Der Auftraggeber hat den mittleren Umfang angenommen:

- **Ton:** sportlicher Schaukampf nach Turnierregeln als Bänderkampf (drei Bänder: Hals, Flanke, Schweif); niemand wird ernsthaft verletzt.
- **Spielform:** rundenweise mit Ansage und Kraftvorrat, sechs bis sieben Gänge. Der Gegner kündigt an, meist ehrlich, manchmal mit einer Finte; der Spieler wählt eines von vier Kommandos (Vorstoß, Abwehr, Ausweichen, Odem) ohne Zeitdruck. Starke Kommandos kosten Kraft. Finten zu erkennen ist das Können.
- **Werte:** Stärke und Masse für den Vorstoß, Panzerung für die Abwehr, Wendigkeit fürs Ausweichen, Odem-Kraft für den Odem, Ausdauer für die Kraft, Mut im Rückstand, Konstitution für Erholung und Blessur, Aggression hebt den Vorstoß und schwächt die Abwehr. Kein neues Attribut. Ein deutlich schwächerer Drache verliert auch bei richtiger Wahl.
- **Modus:** an jedem Festtag Einzelkampf gegen einen zugelosten Gegner aus dem Feld; Sieger vor Verlierern, dann Punkte. Der Turnierbaum der Meisterschaft kommt später. Zwei eigene Drachen werden nie gegeneinander gelost.
- **Folgen:** angenommen „Jeder Kampf kostet Kraft, also eher eine Ruhewoche“. **Entschieden am 2026-11-17: Starts erschöpfen nicht, auch der Kampf nicht** (Auftraggeber: „Keine Erschöpfung ist ok, denke ich.“; vorher: Abweichung, vom Auftraggeber zu entscheiden): Kein Start erschöpft einen Drachen (Erschöpfung entsteht im Kern nur durch Training und Ausflüge und senkt die Tagesform); eine Sonderregel nur für den Kampf gibt es nicht. Selten, nach klarer Niederlage, eine leichte Blessur mit zwei bis drei Wochen Schonung; nichts Bleibendes.
- **Drumherum:** Kampfring als vierte Anlage, Coach Arenameister, drei Ringregeln (Drängen, Flammengang, Bänderjagd) mit je einer Übungstechnik, Meistertechnik „Ruhiges Auge“. Ein Bodenkampf für alle Arten, kein Elemente-Rad in 1.0.

## Entscheidung

1. **Die Kampflogik ist rein und deterministisch** (`minispiele/kampf.ts`, Stellwerte in `daten/minispiele.ts`). Ein Kampf ist eine `Kampfaufgabe` (Ringregel, Seed, eigener Kämpfer, Gegner mit Neigung und Führung). Der Spieler antwortet immer, der Gegner sagt immer an. Die Absicht des Gegners folgt aus Seed, Neigung, Kraft, Bändern und den bisherigen Kommandos des Spielers (er liest den Spieler mit seiner Führungsgüte); je Gang zieht er immer gleich viele Zufallszahlen. Die App zeigt nur die Ansage (`kampfVerlauf`), das Ruhige Auge zeigt einmal die Absicht (`blickMitAuge`).
2. **Die Tafel der Auflösung ist ein Kreis** (`AUFLOESUNG`): Ausweichen schlägt Vorstoß, Vorstoß schlägt Abwehr, Abwehr schlägt Odem, Odem schlägt Ausweichen. Die Gegenüber (Vorstoß–Odem, Abwehr–Ausweichen) und gleiche Kommandos vergleichen nur die Werte; zwei Abwehren warten ab. Wer im Vorteil ist, zählt `KAMPF.vorteil` (1,35) mal so viel; wer mindestens `KAMPF.patt` (1,08) mal so viel hat, gewinnt den Gang und reißt ein Band ab. Jede Paarung trägt einen Satz für die App.
3. **Ansage und Finte** (`ANSAGE`): Jede Ansage hat ein grobes Zeichen (duckt sich, holt Luft, hebt den Schweif, weicht zurück) und manchmal ein feines (Krallen, Nüstern, Schweifspitze, Schuppen). Ehrlich passt das feine Zeichen meist zum groben; bei einer Finte verrät es oft die wahre Absicht. Der Köder einer Finte ist aus der Tafel abgeleitet (`koeder`): ein Kommando, auf das die Antwort nach Lehrbuch gegen die wahre Absicht verliert.
4. **Wertung direkt aus dem Kampf, in einer Zahl** (`WERTUNG.kampf`, Einheit `kampf`): Punkte für abgerissene Bänder, Deutlichkeit der Gänge und eigene Bänder am Ende (`KAMPF_PUNKTE`), dazu `KAMPF_PUNKTE.sieg` für den Sieg. So stehen Sieger vor Verlierern, ohne dass Rangliste, Archiv, Jahreswertung oder Begegnungen etwas Neues lernen müssen; `kampfwertung` ist die eine Stelle, die die Zahl wieder in Sieg und Punkte zerlegt.
5. **Bezugspiloten und Personal** (Muster aus ADR 0021): `zufall` (p 0), `sauber` (P_SAUBER: antwortet nach Lehrbuch auf das grobe Zeichen) und `ideal` (p 1: liest Ansage und feine Zeichen nach Bayes, teilt Kraft ein, setzt das Ruhige Auge bei der ersten unklaren Ansage ein). Ein Pilot mit Führungsgüte p spielt je Gang mit der passenden Wahrscheinlichkeit wie der bessere der beiden benachbarten. Personal, Assistenzmodus, Startaussicht und die Gegner untereinander kämpfen mit solchen Piloten; Gegner sind wie bisher auf `gegnerFuehrungHoechstens` gedeckelt. Die Führungsgüte des Spielers misst der Kern an den drei Bezugswertungen desselben Kampfs.
6. **Nachspielen:** Die App übergibt die Kommandos (`{ zuege }` als `Ausfuehrung`); der Kern spielt den Kampf nach und wertet selbst. Unbekannte Kommandos, mehr als sieben Gänge, Kommandos nach dem Ende oder ein Ruhiges Auge ohne die Technik sind ein `Spielfehler`. Fehlende Gänge führt der Assistenzmodus zu Ende (`kampfMitZuegen`); eine leere Liste ist also ein vom Assistenzmodus geführter Kampf.
7. **Paarung** (`wettbewerb-kampf.ts`): Die sieben Gegner einer Veranstaltung werden je Spiel und Veranstaltung fest gemischt (`kampfLos`, eigener Strom `kampf-los:<id>`). Der erste ist der Losgegner des eigenen Drachen, die übrigen sechs kämpfen paarweise; ohne eigenen Start kämpft der Losgegner gegen einen Gastkämpfer, der nicht in der Rangliste steht. **Je Gestüt kämpft ein Drache je Veranstaltung** (`pruefeStart`, `DisziplinDef.modus = 'zweikampf'`); so wird nie gegen einen eigenen gelost, und das Feld bleibt bei acht. Das Ergebnis des Losgegners entsteht im Kampf und wird am Ergebnis gespeichert (`StartErgebnis.zweikampf`, optional); `gegnerImFeld` setzt es für Rangliste und Jahreswertung ein und lässt den Losgegner weg, solange der eigene Start noch offen ist. Die übrigen Disziplinen laufen unverändert über dieselbe Abfrage.
8. **Kampfwerte** (`kampfwerte`): Wucht je Kommando aus den Attributen (`KOMMANDO[k].attribute`), mal Tagesform, Erfahrung, Techniken und Bindung wie im Zielschießen; Aggression verschiebt Vorstoß und Abwehr; Kraftvorrat aus der Ausdauer, Erholung aus der Konstitution, Mut wie er ist. Gegner rechnen mit den Werten ihrer Art (`NPC_ARTWERTE`, um Konstitution, Mut und Aggression ergänzt) mal ihrem Niveau. **Ein Aushängeschild kämpft mit den Werten aus Liga und Gestüt, nicht aus seinem Genom** (ADR 0027 bleibt: Rivalen werden nicht stärker).
9. **Blessur** (`blessur.ts`, `BLESSUR`): nach einem Kampf mit mindestens zwei Bändern Rückstand mit kleiner Wahrscheinlichkeit (mehr bei drei Bändern und geringer Konstitution, gedeckelt), zwei Wochen Schonung, drei bei Konstitution unter 40. Gezogen wird mit eigenem, benanntem Strom je Start (`blessur:<startId>`, Kern-Regel 7). Gespeichert als optionales `Drache.blessur` (Fehlen: gesund); der Wochenlauf heilt sie. Lebensbuch, Bericht, `StartErgebnis.blessurBis`.
10. **Schonung über eine Abfrage:** `schonungsGrund` steht neben `abwesenheitsGrund` in `unterwegs.ts`; `einsatzGrund` bündelt beide für körperliche Einsätze (Start, Übungslauf, Expedition). Training (Schwerpunkt „trainieren“, Plantraining, Technik üben) fragt `schonungsGrund`. Pflege, Spiel, Ausflug, Verpaarung, Vermittlung und Lehraufträge gehen weiter.
11. **Drumherum als Daten:** Disziplin `kampf` in allen vollständigen Tabellen; Kampf an jedem Festtag je Liga (`Veranstaltung.ringregel`, Ringregel des Festtags um eins versetzt gegen die Zielbahn); Anlage `kampfring` (zwei Stufen, vierter Stellplatz), Trainingsplan „Kampftraining“ (`TRAINING.kampf`: Stärke und Ausdauer voll, Wendigkeit halb), Coach „Arenameister Bruno“, drei Übungstechniken mit Handhabung (Kraftkosten −1 für Vorstoß, Odem bzw. Ausweichen unter ihrer Ringregel) und die Meistertechnik „Ruhiges Auge“ (`Handhabung` um vier Kampfgrößen ergänzt), Übungskampf je Ringregel gegen den Sparringsgegner des Arenameisters (`SPARRING`).
12. **Kein Versionssprung:** neue Aufzählungswerte (Disziplin, Anlage, Lebensbuch- und Ereignisart) und optionale Felder mit festgelegter Bedeutung beim Fehlen (`Drache.blessur`, `StartErgebnis.zweikampf`, `StartErgebnis.blessurBis`). Erfahrung je Disziplin und Gebäude füllt das Laden auf (`ergaenzeAufzaehlungen`).

## Vorläufig, abzunehmen

| Frage | Wahl | Begründung |
|---|---|---|
| Tafel | Kreis Ausweichen > Vorstoß > Abwehr > Odem > Ausweichen; Gegenüber und gleiche vergleichen Werte, zwei Abwehren warten ab | jedes Kommando hat genau einen Vorteil und einen Nachteil; die Beispiele des Auftraggebers „Ausweichen schlägt Vorstoß“ und „Abwehr schlägt Odem“ sind drin, „Vorstoß schlägt den, der Luft holt“ ist ein Wertevergleich geworden (sonst wäre der Vorstoß zweimal im Vorteil und Odem nur einmal nützlich) |
| Kosten | Vorstoß und Odem 3, Ausweichen 2, Abwehr 1; Kraft 5 + 0,07 · Ausdauer; Erholung 1,0 + 0,01 · Konstitution je Gang (bis 2026-11-16: 0,5), Abwarten +1 | über sieben Gänge reicht es für drei bis vier starke Kommandos |
| Vorteil und Patt | 1,3 und 1,17 (bis 2026-11-16: 1,35 und 1,08) | aus dem Nachteil gewinnt erst, wer 1,52-mal so stark ist; gleich starke Kommandos halten öfter stand |
| Spreizung | Wucht der vier Kommandos eines Drachen um ihr Mittel gestaucht, Exponent 0,5 (neu 2026-11-16) | sonst liegen die Kommandos eines Drachen weiter auseinander als der Vorteil, und die richtig gelesene Antwort verliert gegen seine Stärke |
| Ansage | ehrlich 55 % mit passendem feinem Zeichen, 5 % Fehlalarm; Finte 26–40 % je Gegner (bis 2026-11-16: 12–26 %), mehr gegen Lehrbuch-Antworten (bis 45 %); verrät sich mit 60 % − 0,6 % je Punkt Gelassenheit über 50 (bis 2026-11-16: 80 %); sagt mit Exponent 0,8 · Führung lieber an, was die Lehrbuch-Antwort nicht kontern kann (bis 2026-11-16: 1,5) | Lesen lohnt sich, ist aber nicht sicher |
| Wertung | Band 2, Gang 1/2/3 nach Deutlichkeit, je eigenes Band am Ende 1, Sieg 100 | genug Abstufung, damit unter Siegern selten zwei gleichauf liegen |
| Ringregeln | Drängen (Vorstoß · 1,1), Flammengang (Odem · 1,1), Bänderjagd (Ausweichen · 1,1); bis 2026-11-16 je 1,2 | wechseln wie Strecken und Zielbahnen |
| Festtage | Kampf an allen acht Festtagen, alle drei Ligen | ADR 0014: ein selbst geführter Start je Festtag, also keine zusätzlichen Minispiele |
| Je Gestüt ein Kämpfer | ja | einfachste Lösung für „nie gegen einen eigenen“; Alternative: zweiter Losplatz, für den ein Gegner abtritt |
| Gegner im Kampf | Arten nach Liga (`kampfArten`): Dorf gemischt, höhere Ligen vor allem Glutdrachen; Niveau wie im Zielschießen (0,95 / 1,15 / 1,28) | Lindwürmer schickt kein Rivale (seltene Art) |
| Blessur | ab zwei Bändern Rückstand 12 %, mal 1,5 je weiteres Band, mal 1 + (50 − Konstitution)/100, höchstens 35 %; zwei Wochen, drei unter Konstitution 40 | selten, spürbar nur bei geringer Konstitution (dann fehlt der Drache am nächsten Festtag) |
| Gesperrt bei Schonung | Start, Training, Technik üben, Übungslauf, Expedition | alles Körperliche; Pflege und Spiel helfen dem Drachen |
| Namen | Kampfring / Arena mit Richterbank, Arenameister Bruno, Sparringsgegner „Brocken“, Rammstoß, Kurzer Atem, Schweiffinte, Ruhiges Auge, „Dorfkampf“, „Königlicher Kampf“ | Vorschläge |

## Konsequenzen

- Eine Disziplin mit Paarung statt Feld läuft über `DisziplinDef.modus`; der spätere Turnierbaum braucht einen dritten Modus (Runden an einem Festtag, Zustand zwischen den Runden, Platz nach erreichter Runde) und eine Speicherung des laufenden Baums. Kraft und Blessur einer Runde könnten dann in die nächste mitgehen; `ziehBlessur` und `schonungsGrund` sind dafür und für riskante Wahlen in Abenteuern schon allgemein.
- Rangliste, Archiv, Begegnungen, Jahreswertung, Pokale und Bilanz der Rivalen lesen den Kampf ohne Sonderfall; nur die Anzeige zerlegt die Zahl (`kampfwertung`, Einheit `kampf`).
- Das Feld des Kampfs steht vor dem eigenen Start nicht mehr ganz fest: Das Ergebnis des Losgegners entsteht mit dem Kampf (Code-Review F3 bleibt für die übrigen Disziplinen wie bisher).
- Die Langzeit-Probe ohne Kampf (`--ohne-kampf`) ist gegenüber dem Stand vor dem Kampf byte-gleich; neue Veranstaltungen ziehen nur aus eigenen Strömen. Dafür zählt der Erfahrungsaufschlag des Händlers die drei erfahrensten Disziplinen (`MARKT.erfahrungsDisziplinen`). Was sich in laufenden Spielen ohne Kampf trotzdem ändert, sind nur Texte: die Einladung zum Festtag und der Brief der Jahreswertung nennen den Kampf, Halter-Erfolge können im Kampf sein, Glutgrund schreibt zum Kampf statt zum Zielschießen.
- App, Darstellung und Bilder folgen in eigenen Zweigen (Arbeitslisten in [Beobachtungen: Wettbewerbe](../beobachtungen/wettbewerbe.md)); bis dahin trägt ein Platzhalter-Minispiel den Kampf mit dem Assistenzmodus aus.

## Abstimmung nach dem ersten Spielbild (2026-11-16)

Auftrag der Hauptsitzung nach dem ersten Bild des Kampfs in der App: Der Entwurf verspricht „Finten zu erkennen ist das eigentliche Können“, gemessen gewann aber, wer die Zeichen liest und nach Lehrbuch antwortet, unter Gleichen 18 % (Wyvern gegen Wyvern 2 %), der bestmögliche Pilot 90 %; Kämpfe endeten nach gut vier Gängen. Ziel: Ein aufmerksamer Spieler gewinnt unter Gleichen 55–65 % (je Art 40–80 %), der bestmögliche klar mehr, der Zufall klar weniger; gegen 1,35-fache Werte gewinnt auch der Aufmerksame selten; fünf bis sechs Gänge.

**Maß:** neuer Bezugspilot `kampf.aufmerksamerZug` (nur Testmaß): glaubt dem feinen Zeichen mehr als dem groben, antwortet nach Lehrbuch, deckt sich (Abwehr), wenn die Kraft für die Antwort nicht reicht, setzt das Ruhige Auge bei der ersten Ansage ohne feines Zeichen ein. Werkzeug `packages/kern/werkzeuge/kampf-abstimmung.ts` (60 Seeds je Ringregel, Gegner mit Führung 0,6, Arten mit den Werten der Gegner, Niveau 1). Tests mit Spannen in `test/spiel/kampf.test.ts`.

**Ursachen und Stellschrauben** (in dieser Reihenfolge geprüft):
1. *Der Gegner sagt an, was die Lehrbuch-Antwort nicht kontern kann.* Der Exponent war 1,5 · Führung; das bestrafte richtiges Lesen gezielt. Jetzt `ANSAGE.meidetLehrbuch` 0,8.
2. *Die Spreizung innerhalb einer Art.* Wyvern weichen sehr gut aus, alles andere ist schwach: Ihr Ausweichen liegt mehr als 1,46-mal über ihrem Odem, also verliert die Lehrbuch-Antwort (Odem) auch mit Vorteil gegen das Ausweichen eines gleich starken Wyverns. Das ist kein Fehler im Vorteil, sondern die Wertespreizung einer Art gegen Vorteil und Patt. Neu `KAMPF.spreizung` 0,5: Die vier Wuchtwerte eines Drachen werden um ihr Mittel gestaucht; der Abstand zwischen Drachen (Zucht entscheidet) bleibt.
3. *Kraft.* Die Lehrbuch-Antworten auf die häufigsten Ansagen kosten drei Kraft; mit 0,5 Erholung je Gang war ein aufmerksamer Spieler nach zwei Gängen matt. Erholung 1,0.
4. *Finten.* Damit Lesen nicht zur Pflichtübung wird und der bestmögliche Pilot vorn bleibt: Finten 26–40 %, Verrat 60 %. Vorteil 1,3, Patt 1,17 (mehr Gänge, in denen beide standhalten: Kraft, Bänder und die nächste Ansage entscheiden dann), Ringregel 1,1 (sonst hält unter der eigenen Regel des Gegners auch die richtige Antwort nur stand).

**Vorher** (Siege in %, Spiegelkämpfe und über Kreuz):

| Paarung | Zufall | sauber | aufmerksam | ideal | Gänge | ohne Band |
|---|---|---|---|---|---|---|
| glutdrache gegen glutdrache  |  17 |  11 |  11 |  86 | 3.9 | 0.4 |
| wyvern gegen wyvern          |   6 |   2 |   2 |  98 | 3.7 | 0.4 |
| funkendrache gegen funkendrache |   8 |   7 |  11 |  86 | 4.3 | 0.7 |
| lindwurm gegen lindwurm      |   3 |  18 |  47 |  88 | 5.3 | 1.0 |
| alle Spiegelkämpfe           |   8 |   9 |  18 |  90 | 4.3 | 0.6 |
| Glutdrache gegen 1,35-fachen |   0 |   1 |   4 |   9 | 3.7 | 0.3 |
| Wyvern gegen 1,35-fachen     |   2 |   2 |   2 |  13 | 3.4 | 0.1 |
| glutdrache gegen wyvern      |  42 |  78 |  96 | 100 | 3.3 | 0.1 |
| glutdrache gegen funkendrache |  48 |  90 |  97 | 100 | 3.1 | 0.0 |
| glutdrache gegen lindwurm    |  13 |  25 |  55 |  97 | 4.9 | 0.7 |
| wyvern gegen glutdrache      |   2 |  13 |  23 |  69 | 4.3 | 0.5 |
| wyvern gegen funkendrache    |  16 |   2 |   3 | 100 | 3.9 | 0.3 |
| wyvern gegen lindwurm        |   7 |   7 |  17 |  99 | 4.3 | 0.6 |
| funkendrache gegen glutdrache |   2 |  17 |  28 |  83 | 4.5 | 0.8 |
| funkendrache gegen wyvern    |   2 |   4 |   3 |  16 | 4.1 | 0.4 |
| funkendrache gegen lindwurm  |   3 |   6 |  12 |  78 | 4.5 | 1.0 |
| lindwurm gegen glutdrache    |  12 |  51 |  71 |  93 | 4.7 | 0.4 |
| lindwurm gegen wyvern        |  10 |   4 |  27 |  69 | 4.5 | 0.7 |
| lindwurm gegen funkendrache  |  29 |  26 |  43 |  99 | 5.0 | 1.4 |

**Nachher:**

| Paarung | Zufall | sauber | aufmerksam | ideal | Gänge | ohne Band |
|---|---|---|---|---|---|---|
| glutdrache gegen glutdrache  |  22 |  35 |  72 |  98 | 6.0 | 2.3 |
| wyvern gegen wyvern          |  15 |  19 |  45 |  98 | 5.6 | 2.2 |
| funkendrache gegen funkendrache |  18 |  24 |  61 |  98 | 5.6 | 2.4 |
| lindwurm gegen lindwurm      |  18 |  46 |  77 | 100 | 5.0 | 1.4 |
| alle Spiegelkämpfe           |  18 |  31 |  64 |  99 | 5.6 | 2.1 |
| Glutdrache gegen 1,35-fachen |   0 |   3 |   3 |   5 | 4.1 | 0.6 |
| Wyvern gegen 1,35-fachen     |   0 |   0 |   4 |  22 | 4.2 | 0.8 |
| glutdrache gegen wyvern      |  74 |  84 |  99 | 100 | 3.4 | 0.3 |
| glutdrache gegen funkendrache |  86 |  87 | 100 | 100 | 3.7 | 0.7 |
| glutdrache gegen lindwurm    |  28 |  42 |  75 |  99 | 4.7 | 0.8 |
| wyvern gegen glutdrache      |   1 |   0 |   8 |  32 | 5.4 | 2.3 |
| wyvern gegen funkendrache    |  23 |  22 |  52 |  98 | 5.9 | 2.8 |
| wyvern gegen lindwurm        |   2 |   3 |  10 |  72 | 4.8 | 1.4 |
| funkendrache gegen glutdrache |   0 |   0 |   3 |  17 | 4.7 | 1.6 |
| funkendrache gegen wyvern    |  13 |  25 |  56 |  98 | 5.4 | 1.8 |
| funkendrache gegen lindwurm  |   0 |   1 |   3 |  48 | 5.1 | 2.0 |
| lindwurm gegen glutdrache    |  14 |  46 |  74 |  98 | 4.7 | 0.9 |
| lindwurm gegen wyvern        |  64 |  64 |  97 |  99 | 4.3 | 1.4 |
| lindwurm gegen funkendrache  |  79 |  78 |  97 |  99 | 3.8 | 0.7 |

Lesart: Unter Gleichen gewinnt der Aufmerksame jetzt 64 % (Wyvern 45 %, Lindwurm 77 %), der bestmögliche 99 %, der Zufall 18 %; gegen 1,35-fache Werte 3–4 %. Über Kreuz entscheidet stärker die Art (Glutdrachen schlagen Wyvern und Funkendrachen fast immer; Funkendrachen gegen Glutdrachen 3 %, gewollt: Gründer sind keine Kämpfer). Kämpfe dauern im Mittel 5,6 Gänge; mit der App (Ansage 1,3 s, Ausführung bis zum Treffer 0,75 s, Treffer 1,4 s) und vier bis sechs Sekunden Bedenkzeit 45–55 s.

**Offen:** Der bestmögliche Pilot bleibt mit 95–99 % über der angestrebten Spanne (80–90 %), weil er die genauen Werte beider Seiten kennt. Die App zeigt deshalb die Lage je Kommando in vier Stufen (`kampfLage`, `KAMPF_LAGE`), damit ein Spieler einen Teil davon lernen kann; ob das reicht, zeigt der Spieltest. Die Langzeit-Probe ohne Kampf ist byte-gleich; mit Kampf steigen die Siege des Spielerprofils im Kampf von 32 % auf 48 % der Kampfstarts (6 Läufe, 8 Jahre), Preisgeld und Ruf aus dem Kampf bleiben klein.

**Nachtrag 2026-11-16 (Himmelsdrache, ADR 0029):** Mit dem Himmelsdrachen als fünfter Art hat er Kampfwerte bekommen (Konstitution 34, Mut 40, Aggression 26, gemessen wie die anderen) und wird von Rivalen nicht in den Kampf geschickt. Seine vier Kommandos liegen enger beieinander als bei jeder anderen Art; im Spiegelkampf gewinnt der aufmerksame Pilot deshalb 92 % (Test nimmt ihn aus, Beobachtung offen). Die Einschätzung am Plakat folgt im Kampf der Siegquote gegen den Losgegner (`kampfSiegquote`, `KAMPF_AUSSICHT`: 16 Kämpfe, durchschnittlich bis aufmerksam geführt; Favorit ab 75 %, Podestkandidat ab 50 %, Außenseiter ab 15 %).

## Nachtrag 2026-11-17: Kampfliga (ADR 0033)

Die Wertung als **eine Zahl im Feld von acht** (Entscheidung 4, 7 und die Zeilen „Wertung“ und „Festtage“ der Tabelle) ist abgelöst durch die Kampfliga ([ADR 0033](0033-kampfliga.md)): fester Spielplan statt Los, ein Ligakampf endet mit Sieg, Unentschieden oder Niederlage nach Bändern (2/1/0 Punkte) und hat keinen Platz; Tabelle je Liga und Jahr; Siegprämie statt Preisgeld nach Platz; Ligapokal am Jahresende. Kampf nur noch an den sieben gewöhnlichen Festtagen, Woche 11 ist bis zum Turnier frei. Die gespeicherte Zahl mit dem Aufschlag 100 bleibt die gespeicherte Form; die feine Wertung misst intern weiter die Führung und wird nirgends mehr gezeigt. Das Minispiel selbst (Tafel, Ansage, Kraft, Abstimmung) ist unverändert; `kampf-abstimmung.ts` ist ohne Schalter byte-gleich, mit `--liga` weist es Sieg / Unentschieden / Niederlage nach Bändern aus.

Ebenfalls 2026-11-17, auf Wunsch des Auftraggebers („beim kampf gibt es einen Zoom auf den gegner Drachen. den sollten wir einfach weg lassen“): Das Einblendbild „genauer hinsehen“, das den Gegner in der Ansage vergrößert zeigte, ist entfernt; die Bühne bleibt durchgehend im selben Ausschnitt.

## Nachtrag 2026-11-17: Übungskampf gegen einen eigenen Drachen (Spieltest 2, Nr. 29)

Auf Wunsch des Auftraggebers („beide Drachen sollen aus dem eigenen Gestüt kommen“) ersetzt im Übungskampf am Kampfring ein zweiter eigener Drache den Sparringsgegner „Brocken“ (`SPARRING` entfällt). Das Übungsziel trägt den Gegner (`Uebungsziel.gegnerId`, `null`, solange keiner gewählt ist); `uebungsgegner` listet die anderen Drachen im Stall mit Grund, `pruefeUebungslauf` prüft beide mit derselben Prüfung (`pruefeUebenden`). Ist nur ein Drache kampffähig, sagt der Kern: „Für einen Übungskampf braucht es einen zweiten Drachen, der kämpfen kann.“ Der Gegner kämpft mit seinen Werten, Techniken und seiner Tagesform; seine Neigung folgt aus seinem eigenen Wesen (`neigungMitWesen`), geführt wird er wie der Gastkämpfer der Liga. Kein Lohn, keine Blessur, keine Änderung am Stand wie bisher; die Langzeit-Probe ist byte-gleich. Offen: ob man den Gegner auch selbst führen oder seine Führung wählen will ([Beobachtungen](../beobachtungen/wettbewerbe.md#kampf-adr-0028)).
