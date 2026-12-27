# Echtzeit-Kampf mit Lebensleiste

- Status: angenommen (Auftraggeber 2026-12-27, E1 bis E4 nach Empfehlung); Prototyp auf dem Zweig `post-1.0/echtzeit-kampf`, danach Probespiel des Auftraggebers
- Anlass: Wunsch des Auftraggebers vom 2026-12-27
- Ändert mit dem Einbau: [ADR 0036](../entscheidungen/0036-ko-kampf-lebenspunkte.md) (K.-o.-Kampf, bisher rundenweise)

## Worum es geht

Der K.-o.-Kampf läuft künftig in Echtzeit: Angriffe kündigen sich an und brauchen Zeit, Abwehr wirkt sofort. Wer den Angriff erkennt und rechtzeitig richtig antwortet, nimmt kaum Schaden. Greifen beide an, werden beide getroffen.

| Anlass | Kampfart |
|---|---|
| Kampfturnier, Proben „Steinkreis“ und „Gruft“, Übungskampf mit Lebensleiste | **Echtzeit** |
| Kampfliga, Übungskampf mit Bändern | rundenweise, unverändert |

Die beiden Kampfarten unterscheiden sich damit im Spielgefühl: Der Bänderkampf belohnt Lesen und Einteilen ohne Eile, der K.-o.-Kampf Reaktion und den richtigen Moment.

## Vorgaben des Auftraggebers

1. Kommandos über Pfeiltasten oder WASD.
2. Die Ausdaueranzeige füllt sich laufend.
3. Gleichzeitige Angriffe schaden beiden, abhängig von Panzerung und anderen Werten.
4. Das passende Abwehrmanöver senkt den Schaden deutlich.
5. Abwehr wirkt fast sofort, Angriffe brauchen Zeit, damit man reagieren kann.
6. Das Angriffstempo hängt vom Verhältnis der Reflexe beider Drachen ab.

Alles Weitere ist Vorschlag.

## Steuerung

Der eigene Drache steht links und schaut nach rechts. Die Richtung passt zur Bewegung:

| Taste | Kommando | Art | Bewegung |
|---|---|---|---|
| → / D | Vorstoß | Angriff | auf den Gegner zu |
| ↑ / W | Odem | Angriff | Kopf hoch, Luft holen |
| ← / A | Ausweichen | Abwehr | vom Gegner weg |
| ↓ / S | Abwehr | Abwehr | ducken, Panzer hinhalten |

- Leertaste: Ruhiges Auge (nur mit der Meistertechnik). Escape: Pause. Festgehaltene Tasten lösen nur einmal aus.
- Die vier Knöpfe bleiben für Maus und Berührung und liegen als Tastenkreuz.
- **Zu zweit an einer Tastatur:** links WASD, rechts die Pfeile. Für den rechten Drachen sind vor und zurück gespiegelt (← ist Vorstoß). Die verdeckte Wahl nacheinander entfällt.

## Regeln

### Ablauf eines Angriffs

1. **Anlauf:** Der Drache nimmt sofort die bekannte Haltung ein (duckt sich oder holt Luft). Er kann jetzt nicht abwehren; der Angriff lässt sich nicht zurücknehmen.
2. **Treffer:** Am Ende des Anlaufs zählt, was der andere in diesem Moment tut.
3. **Nachlauf:** Kurz ist der Angreifer offen. Wurde er richtig gekontert, dauert das länger. Darin liegt die Chance zum Gegenangriff.

Ein Angriff unterbricht den anderen nicht. Überschneiden sich zwei Anläufe, treffen beide.

### Abwehr

Ein Tastendruck nimmt die Haltung sofort ein. Sie hält nur kurz, danach folgt eine kleine Sperre. Zu frühes Drücken geht also daneben, und Dauerdrücken hilft nicht.

| Angriff | Ausweichen | Abwehr | Keine Abwehr |
|---|---|---|---|
| Vorstoß | **passt:** kleiner Rest | falsch: fast voller Schaden | voller Schaden |
| Odem | falsch: fast voller Schaden | **passt:** kleiner Rest | voller Schaden |

Das sind dieselben Konter wie heute im Spickzettel. Die Vorteile „Vorstoß schlägt Abwehr“ und „Odem schlägt Ausweichen“ bleiben als falsche Antwort erhalten.

### Schaden

- **Voller Treffer:** Grundschaden × (Angriffswert ÷ Abwehrwert des Ziels)^Exponent, nach unten und oben begrenzt. Der Abwehrwert kommt wie bisher aus Panzerung und Masse, Angriffswerte aus Stärke und Masse bzw. Odem.
- **Passend gekontert:** nur ein Rest davon. Er wird kleiner, je besser der Drache im benutzten Manöver ist (Ausweichen aus Wendigkeit, Abwehr aus Panzerung).
- Lebenspunkte bleiben wie in ADR 0036.

### Kraft (die Ausdaueranzeige)

- Der Vorrat kommt wie bisher aus der Ausdauer, das Nachfüllen aus der Konstitution. Er füllt sich laufend, nur nicht während des eigenen Anlaufs.
- Ohne genug Kraft gibt es **keinen Angriff**; der Knopf ist blass. Abwehr geht immer, wirkt ohne Kraft aber nur halb. So steht niemand wehrlos da.
- Der Name „Kraft“ bleibt, damit sie nicht mit dem Attribut Ausdauer verwechselt wird.

### Reflexe

**Anlauf = Grundzeit × (Reflexe des Verteidigers ÷ Reflexe des Angreifers)^Exponent**, begrenzt. Ein flinker Drache greift schneller an und lässt dem Spieler zugleich mehr Zeit gegen fremde Angriffe. Die Untergrenze hält jeden Angriff für Menschen lesbar.

Vorschlag: **Reflexe = 60 % Wendigkeit + 40 % Gelassenheit**, abgeleitet statt als neues Gen.

- Kein Eingriff in Genetik, Zucht und Spielstände.
- Gelassenheit bekommt im Kampf einen klaren Nutzen: Wer ruhig bleibt, reagiert früher.
- Wendigkeit allein würde Wyvern doppelt belohnen, denn sie steckt schon im Ausweichen.

Reflexe erscheinen vor dem Kampf in der Lage („deine Reflexe: besser“).

### Finten und Ruhiges Auge (Auftraggeber 2026-12-27)

- **Finte = Abbruch:** Mitten im Anlauf bricht der Gegner ab, der Ring zerspringt; er ist kurz offen, dann folgt sofort der echte Angriff mit vollem Anlauf. Wer schon abgewehrt hat, hat Kraft verschenkt. Schwache Gegner finten nicht, starke öfter, vor allem wenn sie oft gekontert werden. Das zuerst gebaute Umschwenken (Vorstoß wird Odem oder umgekehrt) war beim zweiten Probespiel zu schwer.
- **Ruhiges Auge:** einmal je Kampf auf Knopfdruck (Leertaste). Einige Sekunden lang dauern die Anläufe des Gegners länger, auch der laufende, und seine Finten haben einen gestrichelten Ring. Die eigenen Angriffe bleiben schnell.
- **Feine Zeichen entfallen**, sie gehen in Echtzeit unter.
- **Eigene Finte** (Auftraggeber 2026-12-27): Eine Abwehrtaste in der ersten Hälfte des eigenen Anlaufs bricht ihn ab, ein Teil der Kraft kommt zurück. Der Gegner wehrt manchmal voreilig ab und fällt dann herein; je öfter der Spieler täuscht, desto seltener. Wer hereinfällt, kann länger nicht abwehren. Diese längere Sperre gilt vorerst nur für den Gegner; für beide Seiten wäre sie ein Mittel gegen reines Kontern.

### Mut und Ende

- **Mut** (Auftraggeber 2026-12-27): Bei wenig Lebenspunkten bäumt sich ein mutiger Drache auf, seine Kraft füllt sich schneller; ein ängstlicher verzagt, sie füllt sich langsamer.
- K. o. bei null Lebenspunkten. Nach Ablauf der Höchstzeit entscheidet der höhere Anteil. Gehen beide im selben Moment k. o., gewinnt im Turnier der höher Gesetzte; eine Abenteuerprobe gilt als nicht bestanden.

## Startwerte und Proberechnung

Startwerte zum Ausprobieren; nach dem Bau stehen sie nur noch im Code.

| Größe | Startwert |
|---|---|
| Anlauf Vorstoß / Odem | 0,9 s / 1,1 s |
| Einfluss der Reflexe | Exponent 0,4; Faktor 0,7 bis 1,45 |
| Haltung Ausweichen / Abwehr | 0,45 s / 0,7 s; danach 0,35 s Sperre |
| Nachlauf normal / gekontert | 0,5 s / 0,9 s (nach dem ersten Probespiel 1,15 s) |
| Grundschaden, Exponent, Grenzen | 22; 0,5; 8 bis 45 |
| Rest bei passender Abwehr | 20 % bei gleichen Werten (Grenzen 8 bis 40 %) |
| Falsche Abwehr | 85 % des Schadens |
| Kraftkosten | Angriff 3, Ausweichen 1,5, Abwehr 1 |
| Nachfüllen je Sekunde | 0,7 × heutige Erholung je Gang |

Beispiele für den Vorstoß: Wyvern gegen Glutdrache 0,71 s, Glutdrache gegen Wyvern 1,14 s, gleiche Reflexe 0,9 s.

Eine Wegwerf-Simulation mit den Artwerten des Spiels (300 Kämpfe je Paarung, simulierte Piloten, ohne Finten, Mut und Ruhiges Auge) ergab:

| Frage | Ergebnis |
|---|---|
| Wie lange dauert ein Kampf? | im Mittel gut 30 s, meist 23 bis 47 s |
| Lohnt sich gutes Spiel? | Führung 0,8 gegen 0,5 bei gleichen Drachen: 75 % Siege |
| Gewinnt blindes Dauerangreifen? | nein, 3 bis 11 % Siege |
| Lohnt sich reines Abwarten und Kontern? | bei mittlerem Können nein (40 %), bei hohem ja (66 %) |
| Entscheidet die Zucht? | ja, 1,35-fache Werte gewinnen fast immer |
| Wer dominiert? | Lindwurm (87 % im Mittel), dann Glutdrache (67 %); Wyvern 16 % |
| Rechenzeit | weit unter 1 ms je Kampf |

Was daraus folgt:

- Die Regeln tragen: Reagieren schlägt Hämmern, und die Zucht bleibt entscheidend.
- Die Rangfolge der Arten ähnelt dem heutigen K.-o.-Kampf, in dem Glutdrache und Lindwurm die übrigen fast immer schlagen. Der Lindwurm liegt nun aber deutlich vor dem Glutdrachen. Das gehört in die Abstimmung.
- Reines Kontern darf bei gutem Spiel nicht die beste Lösung bleiben. Stellschrauben sind Finten und ein kürzerer Nachlauf nach Kontern.
- Simulierte Piloten ersetzen keinen Menschen. Ob 0,7 s fair wirken, zeigt nur ein spielbarer Prototyp.

### Erstes Probespiel (Auftraggeber 2026-12-27)

- Das Spielgefühl stimmt; der zweite Versuch gegen einen mittleren Gegner war gewonnen.
- **Ohne Ring nicht zu schaffen:** Der Ring gehört fest zum Spiel. Haltungen und feine Zeichen allein reichen in Echtzeit nicht; keine Regel darf davon abhängen, sie zu erkennen.
- **Offene Zeit nach einem Konter etwas verlängert.** In der Simulation trifft der sofortige Gegenangriff bei mittlerem Können nun in rund 75 % statt 40 % der Fälle. Dafür gewinnt reines Kontern bei hohem Können über 90 % der Kämpfe (vorher gut 40 %; der simulierte Konterer schlägt immer 0,25 s nach dem Konter zu). Finten müssen das auffangen.

### Zweites Probespiel und Messung mit Finten, Ruhigem Auge und Mut (2026-12-27)

Der Auftraggeber gewann gegen „mittel“, nicht gegen „stark“, und fand das Umschwenken zu schwierig. Simulierter Spieler mit menschenähnlicher Reaktion (0,45 s, 15 % falsche Taste), der nur kontert, bei gleichen Drachen:

| Gegner, Verhalten des Spielers | ohne Finten | Umschwenken (verworfen) | Abbruch |
|---|---|---|---|
| mittel, drückt früh | 87 % Siege | 60 % | 88 % |
| stark, drückt früh | 85 % | 28 % | 86 % |
| stark, wartet bis zuletzt | 86 % | 85 % | 84 % |

- Der Abbruch bestraft reines Kontern nicht: Die verschenkte Abwehr kostet nur etwas Kraft, und bis zum echten Angriff ist die nächste wieder möglich. Gegen reines Kontern braucht es also ein anderes Mittel (offen).
- Die Messungen zu Mut und Ruhigem Auge stammen aus der Fassung mit Umschwenken.
- **Eigene Finten** (simulierter Spieler, der auch angreift; täuscht bei 70 % seiner freien Angriffe an, sofern die Kraft für Finte und Angriff reicht): Siege gegen „leicht“ 84 % ohne und mit Finten, gegen „mittel“ 55 % → 66 %, gegen „stark“ 20 % → 31 %. Gut 40 % der Finten gelingen gegen „mittel“ und „stark“, knapp 20 % gegen „leicht“, weil schwache Gegner langsamer und seltener reagieren.
- Mut verschiebt die Rangfolge der Arten kaum (höchstens 3 Prozentpunkte). Der Lindwurm bleibt mit rund 90 % zu stark, der Wyvern mit unter 30 % zu schwach.
- Das Ruhige Auge bringt zwischen gleichen simulierten Kämpfern etwa 7 Prozentpunkte.

## Gegner und Personal

Gegner spielen nach denselben Regeln und lesen keine Eingaben. Ihre Führungsgüte bestimmt drei Dinge: wie schnell sie reagieren, wie oft sie richtig antworten und wie zügig sie angreifen. Schnelle Angriffe überfordern also auch sie. Personal, Assistenzmodus und Kämpfe unter Rivalen nutzen denselben Piloten.

## Zugänglichkeit

Bisher gibt es im Kampf keinen Zeitdruck; das ändert sich im Turnier und in zwei Abenteuerproben.

- **Kampftempo** in den Einstellungen: ruhig, normal, flott. Es verlangsamt die Uhr des ganzen Kampfs, die Regeln bleiben gleich, und es gibt keinen Abzug.
- **Assistenzmodus** bleibt für alle, die nicht selbst führen wollen.
- Der Anlauf ist auch als schrumpfender Ring über dem Gegner zu sehen, mit eigenem Symbol und Ton für Vorstoß und Odem. Das hilft auch bei „weniger Bewegung“ und unabhängig von Farben.
- Ein Übungskampf erklärt die Tasten; das erste Turnier beginnt mit einem Vorlauf.

## Technik

- **Kern:** neue Datei neben `minispiele/kampf.ts`. Eine reine Schrittfunktion mit festem Zeitschritt, wie beim Rennen. Zahlen in einer eigenen Tabelle in `daten/minispiele.ts`.
- **Wertung:** Die App meldet nur Kommandos mit Schrittnummer, der Kern spielt sie nach. Gleiche Aufgabe und gleiche Eingaben ergeben weiter denselben Kampf, unabhängig von der Bildrate.
- **App:** eigene Spielkomponente statt weiterer Fälle in `KampfSpiel.svelte`; Figuren, Bühne, Lebensleiste und Schadenszahlen werden wiederverwendet. Pause und Fensterwechsel halten den Kampf an (`Spielschleife`).
- **Darstellung:** Ausführungen gibt es schon; ihr Höhepunkt muss sich auf die Länge des Anlaufs strecken lassen. Neu sind Haltungen für gelungene Abwehr und Nachlauf. Neue Bilder sind nicht nötig.
- **Spielstand:** Lebenspunkte bleiben. `gaenge` im Turnierverlauf hat in Echtzeit keine Bedeutung mehr; stattdessen kommt eine optionale Kampfdauer dazu.
- **Entfällt:** der rundenweise K.-o.-Zweig in Kern, App, Texten und Tests.

## Umsetzung in Schritten

1. **Spielbarer Prototyp:** Kernregeln, einfacher Gegner und Tasten auf der Entwicklerseite. Der Auftraggeber spielt Probe. **Erst danach geht es weiter.**
2. **Kern fertig:** Piloten, Finten, Ruhiges Auge, Mut, Tests; Abstimmung mit `kampf-abstimmung.ts`.
3. **Oberfläche:** Bühne, Anlaufring, Töne, Berührung, Zweispieler, Kampftempo.
4. **Einbau:** Turnier, beide Proben mit neu eingestellter Schwierigkeit, Übungskampf, Texte und Handbuch; alter Zweig entfällt.

## Entschieden (Auftraggeber 2026-12-27)

| Nr. | Frage | Entscheidung |
|---|---|---|
| E1 | Ersetzt Echtzeit den rundenweisen K.-o.-Kampf oder bleibt er wählbar? | **Ersetzen.** Zwei Regelwerke müssten beide abgestimmt werden; Kampftempo und Assistenz fangen den Zeitdruck auf. |
| E2 | Reflexe ableiten oder als neues Attribut mit Genen? | **Ableiten** aus Wendigkeit und Gelassenheit. |
| E3 | Angriff ohne genug Kraft: gesperrt oder halb so stark? | **Gesperrt.** Das macht die Anzeige bedeutsam und bremst Hämmern. |
| E4 | Vor oder nach 1.0? | **Nach 1.0**, auf eigenem Zweig. Turnier und Proben sind gerade abgenommen und müssten neu abgestimmt werden. |

Das ADR entsteht auf dem Zweig zusammen mit dem Prototyp.
