# Langzeit-Experiment: 15 Spieljahre nach den heutigen Regeln (2026-11-11)

Fragestellung: Wie verhält sich das Spiel nach den heutigen Regeln des Kerns (`packages/kern`, Spielstand-Version 3) über 15 Spieljahre (360 Wochen-Runden, nach Design-Schätzung 11–19 Stunden Spielzeit)? Gemessen mit 16 Seeds je Variante, Spieler-p ≈ 0,55 ± 0,15. Angaben als **Median [Min–Max] über die Seeds**, Quoten über alle Seeds gepoolt.

Vollständige Tabellen: `tabellen-basis.md`, `tabellen-A.md`, `tabellen-B.md`, `tabellen-C.md`, `tabellen-vergleich.md`. Rohdaten: `daten-*.json`. Gezielte Regelprüfungen ohne Spielerstrategie: `pruefungen.ts` → `pruefungen-ausgabe.txt`. Referenz mit dem unveränderten Probe-Spieler: `referenz-probe-15-jahre.md`.

## Aufruf

```sh
cd prototypen/experimente/2026-11-konzept/langzeit
node langzeit.ts --seeds 16 --jahre 15 --variante basis --chronik 1   # → daten-basis.json (≈ 80 s)
node langzeit.ts --seeds 16 --variante A    # Lebensspannen halbiert
node langzeit.ts --seeds 16 --variante B    # Start mit 5 Boxen
node langzeit.ts --seeds 16 --variante C    # Spieler gibt Erwachsene bereitwillig ab
node auswertung.ts daten-basis.json > tabellen-basis.md
node auswertung.ts --vergleich daten-basis.json daten-A.json daten-B.json daten-C.json > tabellen-vergleich.md
node pruefungen.ts > pruefungen-ausgabe.txt
```

Die Originaldateien sind unverändert. Variante A überschreibt zur Laufzeit `LEBEN` (Plateau 3,5 statt 7 Jahre, Veteran/Ruhestand ab 4 statt 8, Alt ab 5–8 statt 10–16, Lebensende alt + 2 statt + 4 Jahre, Streuung ± 6 Wochen; Abbau je Jahr verdoppelt auf 3 % bzw. +10 %, damit die Kurvenform bei halber Zeitachse gleich bleibt). Variante B setzt beim Start `gebaeude.stall = 2` (Fachwerkstall geschenkt, nächster Ausbau ist der Steinstall).

## Simulierter Spieler („aufmerksam, bindungsorientiert“)

Abgeleitet aus `packages/kern/werkzeuge/balancing-probe.ts`; Änderungen gegenüber der Probe sind *kursiv*.

- **Training:** Halbstarke, Erwachsene *und Alte* trainieren ihre stärkere Disziplin (Bezug Schau 85, Rennen 45), Pause ab Erschöpfung 0,5.
- **Tagewerke (5):** Brutpflege für Eier im Nest und Schlüpflinge, Spielen mit Jung- und Halbstarken, dann *die Erwachsenen nach Bindung (bedürftigste zuerst): unter 50 spielen, sonst pflegen (Schau) bzw. trainieren (Rennen)*, reihum bis alle 5 verplant sind.
- **Wettbewerbe:** wie die Probe – die bis zu drei aussichtsreichsten Drachen, nie „chancenlos“; das Minispiel spielt der Spieler immer selbst.
- **Zucht:** jedes zuchtreife Weibchen mit dem *besten* zulässigen Männchen, Inzucht < 0,1 (keine Geschwister, keine Eltern-Kind-Paare). *Blutauffrischung:* Hat der beste junge Nachwuchs (ab 18 Wochen) keinen zulässigen Partner oder gibt es im Stall gar kein zulässiges Paar mehr, kauft der Spieler beim Händler den teuersten bezahlbaren Funkendrachen des fehlenden Geschlechts.
- **Eier:** die vielversprechendsten Eltern zuerst; ins Nest, wenn Nest und absehbar eine Box frei sind, *notfalls zieht dafür ein Veteran (ab 8 Jahren) auf die Sonnenwiese – aber nur, wenn er kein „Stammstarter“ ist (nicht unter den drei stärksten in Schau oder Rennen)*. *Budgetbremse: Ein weiterer Drache wird nur aufgezogen, wenn die hochgerechnete Bilanz der letzten 24 Wochen ihn trägt (≥ 340 Gold/Jahr, grobe Kosten eines Drachen) oder ≥ 2000 Gold da sind, nie unter 300 Gold.* Sonst Abgabe an den Verband.
- **Ruhestand:** *„Alt“ gewordene Nicht-Stammstarter ziehen auf die Sonnenwiese; Ruheständler bekommen den Standardplan.*
- **Käufe:** Schierlampe; Fachwerkstall bzw. Steinstall, sobald der Stall voll ist (400 Gold Reserve); Bruthaus bei Nest-Engpass; *danach in fester Reihenfolge, nur wenn danach noch der nächste Stallausbau bezahlbar bliebe: Schau-Coach Ammerland (mit einem Jahresgehalt Puffer), Messstand, Kontor-Arbeitszimmer, Blutprobenkasten, Pigmentprisma, Labor-Werkstatt, Erbfolge-Abakus, Bruthaus, Große Sonnenwiese, Renn-Coaches (nur wenn ein Renndrache da ist), Kontor-Bibliothek, Brutgewölbe, Turmlabor. Unter 300 Gold wird der teuerste Coach entlassen.*
- **Geldnot (< 150 Gold):** *zuerst ein Nicht-Stammstarter in den Ruhestand, sonst der schwächste nicht erwachsene Nachwuchs, sonst der schwächste erwachsene Nicht-Stammstarter aus eigener Zucht.* Gründer und zugekaufte Partner werden nie verkauft; findet sich niemand, springt der Gönner ein.
- **Variante C:** brütet jedes Ei, sobald ein Nest frei ist (Budgetbremse gilt), macht Platz durch Verkauf des schwächsten Drachen (genetisches Potenzial, im Rennen mit Altersfaktor) und verkauft zusätzlich den schwächsten Erwachsenen, sobald ein Halbstarker besser ist. Kein Ruhestand.

Beim Entwickeln der Strategie aufgefallen (und behoben, weil es reine Strategie-Artefakte waren): ohne Budgetbremse verkaufte der Spieler je Seed ~7 frisch geschlüpfte Jungtiere aus Geldnot; ohne Ersatzkauf starben in Variante A 2 von 16 Gestüten aus (nur noch ein Geschlecht übrig).

---

## 1. Verlauf je Spieljahr (Basis)

Auszug; alle 15 Jahre in `tabellen-basis.md`.

| Jahr | Stall (inkl. Schlüpfl.) | Sonnenwiese | Eier gelegt / gebrütet / abgegeben | neu geschlüpft (= behalten) | verkauft | Geld (Ende) | Ruf | Preisgeld | laufende Kosten | Starts / Siege / Podium |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 3 [3–3] | 0 | 2 / 0 / 2 | 1 (Start-Ei) | 0 | 1090 [642–1594] | 32 | 1375 | 998 | 19 / 4 / 12 |
| 2 | 5 [3–5] | 0 | 4 / 1 / 4 | 1 [0–2] | 0 | 774 [257–3122] | 73 | 2230 | 1149 | 23 / 8 / 16 |
| 3 | 5 [3–7] | 0 | 6 / 0 / 6 | 0 [0–2] | 0 | 929 | 100 | 2185 | 1601 | 23 / 6 / 14 |
| 5 | 5 [5–8] | 0 [0–1] | 8 / 0 / 6 | 0 [0–3] | 0 | 1633 | 100 | 3030 | 1683 | 30 / 11 / 19 |
| 6 | 7 [5–8] | 0 [0–2] | 8 / 0 / 8 | 0 [0–3] | 0 | 1620 | 100 | 2625 | 1934 | 30 / 9 / 21 |
| 8 | 7 [5–8] | 0 [0–2] | 8 / 1 / 7 | 0 [0–5] | 1 [0–3] | 526 | 100 | 3180 | 2355 | 31 / 7 / 18 |
| 10 | 8 [6–8] | 1 [0–2] | 8 / 1 / 7 | 1 [0–2] | 1 [0–1] | 340 | 100 | 2620 | 2504 | 28 / 8 / 19 |
| 12 | 8 [5–8] | 1 [0–3] | 9 / 1 / 8 | 1 [0–3] | 1 [0–2] | 659 | 100 | 3315 | 2307 | 31 / 8 / 20 |
| 15 | 7 [5–8] | 2 [0–4] | 8 / 0 / 8 | 0 [0–1] | 0 [0–2] | 700 [128–10927] | 100 | 2420 | 2681 | 28 / 6 / 17 |

Summen über 15 Jahre je Seed: Eier gelegt 111 [58–165], ausgebrütet 13 [7–18], abgegeben 97 [47–156], **verfallen 0** (der Spieler entscheidet sofort), geschlüpft 13 [8–17] (inkl. Start-Ei), taub 0 [0–2], verkauft 8 [0–11] (alle aus Geldnot), zugekauft 2 [1–3], Ruhestand 2 [1–5], Abschiede 1 [0–2].

**Gebäude:** Fachwerkstall Woche 34 [25–64] (Jahr 2), Steinstall Woche 124 [56–205] (Jahr 6), Bruthaus in 13/16 Seeds (Jahr 8), Große Sonnenwiese in 11/16 (Jahr 11). „Alles Nützliche gekauft“ (Stall voll, alle Geräte, beide Kontorstufen, Coach) in nur 8/16 Seeds, im Median Jahr 11; alles inklusive Brutgewölbe und Turmlabor nur in 2/16.

## 2. Generationen

| Ereignis | Basis | A (halbe Lebensspanne) | B (5 Boxen) | C (gibt ab) |
|---|---|---|---|---|
| erster behaltener Nachkomme nach dem Start-Ei (Woche) | 45 [29–75] | 46 [29–86] | 34 [24–39] | 38 [27–50] |
| erster Enkel F2 (Woche) | **199 [48–335]** (Jahr 9), 15/16 | 139 [48–186], 16/16 | 169 [32–279], 16/16 | 77 [28–206], 16/16 |
| erste F3 | Jahr 12, nur 3/16 | Jahr 13, 16/16 | Jahr 12, 7/16 | Jahr 6, 14/16 |
| höchste Generation am Ende von Jahr 5 / 10 / 15 | 1 / 2 / 2 | 1 / 2 / 3 | 1 / 2 / 2 | 2 / 3 / 4 |

**Regel:** Mit einem Gründerpaar und einer Inzuchtschranke unter 0,25 kann die eigene Linie ohne Zukauf **nie** über F1 hinaus: F1 × F1 (Geschwister) und F1 × Gründer (Eltern-Kind) haben beide F = 0,25. Der unveränderte Probe-Spieler (kein Zukauf) bleibt deshalb 15 Jahre bei F1 (`referenz-probe-15-jahre.md`). F2 entsteht erst mit einem gekauften Partner – und der braucht eine freie Box. **Strategie:** Wann gekauft wird, bestimmt der Spieler; der Median „Jahr 9“ ist eine Folge von Boxenmangel + Budgetbremse + Legepause, kein fester Regelwert (frühester Seed: Woche 48).

## 3. Wartezeiten zwischen zwei Schlüpfen (Basis)

| Abstand (Wochen) | n | 25 % | Median | 75 % | 90 % | Max |
|---|---|---|---|---|---|---|
| alle Schlüpfe | 189 | 0 | 13 | 41 | 68 | 190 |
| nur Drachen, die ≥ 24 Wochen blieben | 129 | 11 | 27 | 53 | 90 | 190 |

Längste Durststrecke je Seed: **102 Wochen [68–190]**, also gut 4 Spieljahre ohne einen einzigen Schlupf. Schlüpfe je Seed in 15 Jahren: 13 [8–17], also weniger als einer pro Spieljahr; 25 % der Abstände sind 0 (zwei Eier eines Geleges).

Ursache (Regel + Strategie): Sobald der Stall voll ist, entsteht ein neuer Platz nur durch Ruhestand (frühestens mit 8 Jahren, bei Funkendrachen „Alt“ erst mit 11–14) oder Tod (14,9–19,5 Jahre). Weil die Schau nicht altert (Abschnitt 4), hat der Spieler kaum Anlass, einen Stammstarter abzugeben.

## 4. Leistungskurve einzelner Drachen (Basis, Drachen im Stall)

| Alter (Jahre) | n | Schau-B | davon Erfahrungsfaktor | Präsentationsfaktor | Renn-B | Altersfaktor | Bindung | Korridor-O |
|---|---|---|---|---|---|---|---|---|
| 0,5 | 162 | 86,1 | 1,002 | 1,030 | 32,5 | 1 | 63 | +2 |
| 1 | 147 | 88,3 | 1,004 | 1,059 | 32,4 | 1 | 66 | +2 |
| 2 | 138 | 90,1 | 1,008 | 1,079 | 32,9 | 1 | 69 | +2 |
| 3 | 145 | 90,7 | 1,015 | 1,080 | 33,1 | 1 | 68 | +2 |
| 5 | 128 | 92,6 | 1,040 | 1,080 | 33,5 | 1 | 73 | +2 |
| 8 | 90 | 94,5 | 1,067 | 1,080 | 32,9 | 0,985 | 72 | +2 |
| 12 | 51 | 96,3 | 1,078 | 1,079 | 30,8 | 0,925 | 69 | +2 |

Je Drache gepaart gegenüber dem eigenen Wert mit 2 Jahren: Schau-B mit 0,5 Jahren 0,96, mit 5 Jahren 1,023, mit 8 Jahren 1,041, mit 12 Jahren 1,048 – **die gesamte Veränderung nach dem 2. Jahr kommt aus der Erfahrung** (Faktor 1,004 → 1,046); der Attributteil bleibt exakt 1,000, Präsentation ist mit 1 Jahr gesättigt, Tagesform konstant. Rennen: +1 % Erfahrung bis 5 Jahre, danach −7 % bis 12 Jahre durch den Altersfaktor.

- **Regel:** Der Schau-Basiswert hat **keinen Altersabbau** (geprüft in `pruefungen.ts`: derselbe Drache hat mit 3, 9, 15 und 18 Jahren Schau-B 82,1; Rennen fällt von 43,8 auf 25,6). Der Altersfaktor wirkt nur über `auspraegung`, die die Schau nicht nutzt.
- **Regel:** „Aufwachsen“ ist nach etwa einem Jahr vorbei; 96 % des Werts mit 2 Jahren sind schon mit einem halben Jahr erreicht.
- **Regel:** Bindung wirkt nur auf die Obergrenze; im Median sind die Drachen „Verbunden“ (+2 Prozentpunkte), das Seelenband erreicht der Spieler mit 5–8 Drachen und 5 Tagewerken selten. **Strategie:** Ein Spieler mit weniger Drachen kommt weiter (Probe-Spieler mit 5 Drachen: nach 8 Jahren meist 4–5 von 5 im Seelenband).
- **Strategie:** Rennattribute bleiben bei 0,7 Entwicklung, weil Funkendrachen fast immer Schau als Hauptdisziplin haben.

## 5. Zuchtfortschritt und Leiter

| Gruppe (Basis) | n | Potenzial Schau | Potenzial Rennen | Schau-B mit 2 J. |
|---|---|---|---|---|
| Gründer | 32 | 92,8 [87,2–99,8] | 48,0 | – |
| Zukauf | 29 | 93,0 | 44,3 | 87,7 |
| F1 | 134 | 93,0 | 47,8 | 90,6 |
| F2 | 63 | 92,1 | 46,5 | 90,8 |
| F3+ | 8 | 93,0 | 46,3 | 89,3 |
| geschlüpft Jahr 1–5 / 6–10 / 11–15 | 58 / 78 / 69 | 92,4 / 92,1 / 93,0 | 47,9 / 46,5 / 47,3 | 90,8 / 90,0 / 90,7 |

Bester eigener Nachkomme gegen den besseren Gründer: +2,2 Potenzialpunkte [−1,4 … +7,1]. In C (Auslese durch Verkauf, 31 Schlüpfe statt 13): +4,2 [−1,4 … +8]; F3+-Kohorte 93,0 – **kein messbarer Kohortenfortschritt** in irgendeiner Variante.

**Wettbewerbe:** Siegquote je Jahr 19 % (Jahr 1) → 31 % (Jahr 2) → danach 24–36 % bis Jahr 15; Podest 57 % → 60–74 %. Über alle Jahre 29 % Siege, 66 % Podest, 24 % der Nennungen als „Favorit“. Bester Schau-B im Stall: 92,9 (Jahr 1) → 97,0 (Jahr 3) → 100 (ab Jahr 9), bester NPC der Regional-Schau offen: 96,9 [95,3–99,2], NPC-Felder bleiben über die Jahre gleich stark. Es gibt **weder einen Punkt, ab dem der Spieler fast alles gewinnt, noch ein Feststecken – die Kurve ist ab Jahr 2 flach.**

**Höchste Liga** ist die Regionalliga (ab Ruf 20; nur die 6 Sommerwochen 7–12). Ruf 100 (Maximum) im Median in Jahr 3; danach hat Ruf keine weitere Wirkung. Regionalstarts sind nur 14 % aller Starts (Siegquote dort 29 %). „Durchgespielt“ im Sinne von „nichts Neues mehr freizuschalten“ ist die Leiter also mit Jahr 3; leistungsmäßig wird sie nie dominiert.

## 6. Entscheidungsdichte je Woche

| | a Start | b Zucht | c Kauf | d Verkauf | Routine | ohne a–d | Tagewerke wie Vorwoche | regelbedingter Anlass zur Änderung | längste Routineserie |
|---|---|---|---|---|---|---|---|---|---|
| Basis, Jahre 1–5 | 38–52 % | 20–23 % | 3–6 % | 0–1 % | 18–35 % | 38–46 % | 44–89 % | 2–4 % | – |
| Basis, Jahre 9–15 | 45–52 % | 23–31 % | 0–7 % | 2–4 % | 2–9 % | 29–39 % | 4–15 % | 1–5 % | – |
| Basis gesamt | 49 % | 25 % | 4 % | 2 % | **16 %** | **37 %** | 36 % | **3 %** | 5 [2–9] Wochen |
| A | 48 % | 22 % | 4 % | 1 % | 23 % | 41 % | 52 % | 4 % | 6 [4–10] |
| B | 49 % | 25 % | 4 % | 2 % | 15 % | 37 % | 31 % | 3 % | 5 [2–7] |
| C | 53 % | 23 % | 6 % | 7 % | 16 % | 33 % | 39 % | 5 % | 6 [2–8] |

Längste Serie von Wochen ohne a–d (Tagewerke egal): 7 [4–9]. Die Starts verteilen sich fest nach Kalender (20 Veranstaltungen je Jahr; 6 Sommerwochen nur Regional). Zucht-Ereignisse sind meist **Ei-Abgaben** (8 von 9 Eiern je Jahr).

- **Regel:** Nur in 3 % der Wochen erzwingen die Regeln eine andere Tagewerk-Verteilung. Ein Spieler, der „wie letzte Woche“ drückt, kann es in ~97 % der Wochen tun.
- **Strategie:** Dass die Verteilung in späten Jahren fast nie gleich bleibt (4–15 %), liegt an meiner Regel „nach Bindung sortieren“ (mit 8 Drachen und 5 Tagewerken rotiert sie). Die Routine-Quote ist deshalb stark strategieabhängig.

## 7. Die ersten 24 Wochen (Seed 1, Basis)

Tagewerke: B = Brutpflege, S = Spielen, P = Pflegen, Tr = Trainieren (Rennen); D1 Gründerin Schattenfeder, D2 Gründer Rauchfunke, D3 Start-Ei.

| Woche | Ereignisse und Entscheidungen | Tagewerke | Geld |
|---|---|---|---|
| 1 | kauft Schierlampe (250) | B:D3 S:D2 S:D1 S:D2 S:D1 | 1200 → 920 |
| 2 | Dorfschau: Rauchfunke Außenseiter Platz 4, Schattenfeder Platz 7; Start-Ei schlüpft (w) | wie Vorwoche | 920 → 860 |
| 3 | Dorfrennen: Schattenfeder Platz 3 (70) | wie Vorwoche | 860 → 878 |
| 4 | Junges wird Jungdrache | wie Vorwoche | 878 → 841 |
| 5 | – | S:D3 S:D2 S:D1 S:D2 S:D1 | 841 → 801 |
| 6 | Dorfrennen: Schattenfeder Platz 3 (70) | wie Vorwoche | 801 → 821 |
| 7 | – (Sommer: nur Regionalturniere, Ruf < 20) | wie Vorwoche | 821 → 784 |
| 8 | Junges wird Halbstarker | S:D3 S:D2 Tr:D1 S:D2 S:D1 | 784 → 751 |
| 9–12 | – (weiter Sommerpause) | ab W11 P:D2 statt S:D2 | 751 → 594 |
| 13 | Gelege (2 Eier) der Gründer; Stall voll → beide Eier an den Verband (je 39) | wie Vorwoche | 594 → 630 |
| 14 | Dorfschau: Rauchfunke Platz 2 (110); Junges wird erwachsen | wie Vorwoche | 630 → 690 |
| 15 | Dorfrennen: Schattenfeder Favorit, Platz 3 (70) | P:D2 Tr:D1 P:D3 S:D2 S:D1 | 690 → 704 |
| 16–17 | – | wie Vorwoche | 704 → 627 |
| 18 | Dorfrennen: Schattenfeder Platz 3 (70) | wie Vorwoche | 627 → 640 |
| 19 | Hallenschau offen: Rauchfunke Platz 2 (110), Schattenfeder Platz 6 | wie Vorwoche | 640 → 683 |
| 20 | – | wie Vorwoche | 683 → 634 |
| 21 | Dorfrennen: Schattenfeder Platz 3 (70) | wie Vorwoche | 634 → 642 |
| 22 | Hallenschau Funkendrache: Rauchfunke Platz 2 (110), Schattenfeder Platz 7 | wie Vorwoche | 642 → 683 |
| 23 | Hallenschau offen: Rauchfunke Favorit, **Sieg** (190); Schattenfeder und Junges Platz 6 | wie Vorwoche | 683 → 781 |
| 24 | Dorfrennen: Schattenfeder **Sieg** (190), Rauchfunke Platz 6 | wie Vorwoche | 781 → 874 |

In 9 von 24 Wochen passiert gar nichts, in zwei weiteren nur ein Phasenwechsel; die Tagewerke ändern sich in 4 Wochen. Der erste eigene Sieg kommt in Woche 23.

## 8. Mutationen

| Variante | Eier | neue Mutationen | je Ei | davon in geschlüpften Drachen | besondere Allele |
|---|---|---|---|---|---|
| Basis | 1830 | 10 | 0,0055 | 3 | 0 |
| A | 1514 | 7 | 0,0046 | 2 | 0 |
| B | 2102 | 16 | 0,0076 | 4 | 1 (Kristallschuppen, Ei abgegeben) |
| C | 844 | 5 | 0,0059 | 5 | 1 (Kristallschuppen, geschlüpft) |
| **alle 64 Partien** | 6290 | 38 | **0,0060** (erwartet 2 · 60 · 5·10⁻⁵ = 0,006) | 14 | 2 |

Gezählt über die Herkunft `mutation:<Ei-ID>` der Allele. Eine Mutation je ~165 Eier; weil ~88 % der Eier abgegeben werden, trägt in einer bindungsorientierten Partie im Mittel **0,2 behaltene Drachen** eine Mutation, fast immer ein kleiner, unsichtbarer Schritt (z. B. `LAST5→l`). Ein sichtbares Mutations-Allel in einem eigenen Drachen: 1 von 64 Partien.

## 9. Späte Wirtschaft

- **Regel:** Das Preisgeld ist durch den Kalender (20 Veranstaltungen im Jahr) und das Nennungslimit (3 Drachen je Veranstaltung) gedeckelt: ~2400–3300 Gold im Jahr, mit 5 Drachen genauso viel wie mit 8. Jeder weitere Drache kostet ~300–340 Gold im Jahr (Unterhalt 3 + Futter ~10 je Woche + Verbandsgebühr).
- Mit 8 Drachen liegt die laufende Bilanz (Preisgeld + Eier − Kosten − Startgebühren) in den Jahren 7–15 bei **+375 Gold/Jahr im Median, in einem Viertel der Jahre negativ**. Geld häuft sich nicht an: Jahresend-Kontostand ab Jahr 7 im Median 290–980 Gold. Alle 105 Verkäufe der Basis sind Geldnot-Verkäufe, meist ~9 Wochen nach einem Kauf; jeder Seed hat den Schau-Coach wieder entlassen.
- **Strategie-Gegenprobe:** Der unveränderte Probe-Spieler bleibt bei 5 Drachen (er baut keinen Steinstall) und hat nach 15 Jahren **13 650 Gold**, ohne etwas Sinnvolles kaufen zu können. Beides folgt aus derselben Regel: Die Einnahmen hängen nicht an der Zahl der Drachen. Mit wenigen Drachen gibt es nichts mehr zu kaufen, mit vielen bleibt nichts übrig.
- „Nichts mehr zu kaufen“ (alles Nützliche) erreichen nur 8/16 Seeds, im Median in Jahr 11 – nicht weil die Liste so lang wäre, sondern weil die Marge so dünn ist.

## 10. Minispiel-Menge

Starts (= selbst gespielte Minispiele) je Spieljahr: 19 [16–25] im Jahr 1, 23 im Jahr 2–3, danach 28–32 (Basis); über 15 Jahre 416 [316–549]. Bei 45–75 Minuten je Spieljahr also ein Minispiel alle 1,5–2,5 Minuten Spielzeit, gehäuft in Starts von 1–3 Drachen in derselben Woche.

---

## Varianten (Kernunterschiede)

| | Basis | A: halbe Lebensspanne | B: 5 Boxen | C: gibt bereitwillig ab |
|---|---|---|---|---|
| Stall J5 / J10 / J15 | 5 / 8 / 7 | 5 / 7 / 7 | 6 / 8 / 8 | 5 / 7 / 8 |
| Sonnenwiese J15 | 2 | 1 | 2 | 0 |
| Schlüpfe in 15 Jahren | 13 [8–17] | 14 [10–18] | 13 [8–16] | **31 [12–56]** |
| verkauft in 15 Jahren | 8 [0–11] | 3 [1–10] | 7 [0–10] | 34 [12–67] |
| Abschiede in 15 Jahren | 1 [0–2] | **7 [6–9]** | 1 [0–3] | 0 |
| erster weiterer Nachkomme (Woche) | 45 | 46 | **34** | 38 |
| erster F2 (Woche) | 199 | 139 | 169 | **77** |
| höchste Generation J15 | 2 | 3 | 2 | 4 |
| Schlupfabstand Median / 90 % (Wochen) | 13 / 68 | 12 / 70 | 18 / 72 | 0 / 35 |
| längste Durststrecke (Wochen) | 102 | 94 | 93 | 65 |
| Wochen ohne a–d / Routine | 37 % / 16 % | 41 % / 23 % | 37 % / 15 % | 33 % / 16 % |
| Siegquote / Podest | 29 % / 66 % | 28 % / 65 % | 28 % / 66 % | 27 % / 65 % |
| bester Nachkomme vs. Gründer (Potenzial Schau) | +2,2 | +3,0 | +2,2 | +4,2 |

- **A:** Generationswechsel wird spürbar (7 Abschiede, F3 in allen Seeds), aber nicht mehr Schlüpfe – der Engpass sind die Boxen, nicht die Lebensdauer. Etwas mehr Routine, weil zwischen den Todesfällen weniger Drachen da sind.
- **B:** Die zwei Boxen mehr bringen den ersten Nachkommen nur 11 Wochen früher (Legepause bis Woche 13, im ersten Sommer kein Einkommen → Budgetbremse); danach gleicht sich alles an.
- **C:** Mehr als doppelt so viele Schlüpfe und kürzere Wartezeiten, schnellere Generationen – aber **kein besserer Bestand und keine besseren Ergebnisse**. Selektion lohnt sich nach heutigen Regeln nicht messbar.

## Was folgt aus den Regeln, was aus der Strategie?

| Befund | Regel | Strategie |
|---|---|---|
| Schau-B altert nicht; Leistungsänderung nach Jahr 2 nur über Erfahrung (+5 % bis Jahr 12) | ja (`pruefungen.ts`) | – |
| Ohne Zukauf keine F2 | ja (ein Gründerpaar, Inzuchtschranke) | Höhe der Schranke (0,1) ist Spielerwahl |
| F2 erst im Jahr ~9, < 1 Schlupf je Jahr | Boxen, Legepause, Tod erst mit 15–19 Jahren | Kaufzeitpunkt, Budgetbremse, Ruhestandsregel |
| Preisgeld gedeckelt, 8 Drachen tragen sich knapp | ja (Kalender, Nennungslimit, Kosten je Drache) | Luxuskäufe mit 400 Reserve verschärfen es |
| Siegquote ab Jahr 2 flach bei ~30 % | ja (statische NPC-Felder, Ruf-Deckel 100) | Nennregel „nie chancenlos“ |
| Kein Zuchtfortschritt | ja (Gründerpotenzial ~93, Decke ~100; Schau dominiert von Standardtreue) | Partnerwahl nach Potenzial; in C deutlich mehr Auslese ohne Wirkung |
| Routine 16 %, Tagewerke wie Vorwoche 36 % | nur 3 % Wochen mit regelbedingtem Änderungsanlass | Tagewerk-Regel nach Bindung |
| 0 verfallene Eier | – | Spieler entscheidet sofort |

## Bugs und Unstimmigkeiten zwischen Konzept und Kern

1. **Schau ohne Altersabbau.** `drachenleben.md`: Veteranen „körperlich langsam schwächer“, Alt = Ruhestand. Im Kern wirkt `altersfaktor` nur auf `auspraegung`, die Schau nutzt sie nicht. Folge: Ein 18-jähriger Schau-Drache ist so gut wie mit 3 Jahren und dank Erfahrung besser; es gibt keinen Leistungsgrund für den Ruhestand.
2. **Mutationsrate nicht angehoben.** ADR 0007: „Mutationsrate und Fixierungsrate der Hybrid-Elemente steigen deshalb.“ `daten/parameter.ts` hat weiter 5·10⁻⁵ (unverändert seit Phase 2). Gemessen 0,006 Mutationen je Ei.
3. **`schickeInRuhestand` setzt den Plan nicht zurück.** Ein Ruheständler mit Trainingsplan trainiert nicht, frisst aber weiter dessen Futter (Prüfung: 18 statt 14 Gold Futter je Woche im Gestüt).
4. **„Eine Generation ≈ ein Spieljahr“ (ADR 0007) gilt nur auf dem Papier** (Zuchtreife 1 Jahr). Gemessen: F2 im Median in Woche 199; mit einem Gründerpaar und Inzuchtschranke ist F2 ohne Zukauf ausgeschlossen. Das Konzept erwähnt den nötigen Zukauf nicht.
5. **Lebensende der Funkendrachen 14,9–19,5 Jahre** (5–95 %), „Alt“ mit 11–14 – das Konzept nennt 14–22 bzw. 10–16. Folge der `LIFE`-Verteilung der Art, kein Codefehler, aber die Gründer sterben im Median erst um Spieljahr 14 („Ruhestand zur Mitte der Partie“ passiert nur, wenn der Spieler es aktiv will).
6. **Ruf ist ab Jahr 3 ausgereizt** (Maximum 100, oberhalb von 50 ohne neue Wirkung); die Regionalliga ist die höchste Liga und nur 6 Wochen im Jahr offen.
7. **Wirtschaft ohne Skalierung:** Kosten wachsen mit jedem Drachen, Einnahmen nicht – mit dem Konzept „Einnahmen aus Leistung statt Masse“ vereinbar, aber in der Summe lohnt der Steinstall wirtschaftlich nicht, und der Coach (432 Gold/Jahr) wird in jedem Seed wieder entlassen.

## Einschränkungen

- **Ein simulierter Spieler, kein Mensch.** Tagewerk-, Kauf- und Ruhestandsregeln sind plausibel, aber willkürlich; besonders Routine-Quote, Kaufzeitpunkte, Verkäufe und F2-Woche hängen daran. Die Budgetbremse und der Ersatzkauf wurden nachträglich ergänzt, nachdem die erste Fassung Artefakte zeigte.
- **Nur Funkendrachen.** Der Spieler kauft nie andere Arten (z. B. Wyvern fürs Rennen) und kreuzt nie; Rennen bleibt Nebensache. Hybride, Elemente und Rassebildung kommen nicht vor.
- **Potenzial-Maß selbst definiert** (Schau: gewichtete Summe der Anlagen bei voller Pflege; Rennen: Sprint, voll trainiert). Fortschrittsaussagen beziehen sich darauf und auf den gemessenen Basiswert.
- **Minispiel als Zufallszahl** p ≈ 0,55 ± 0,15, ohne Lernkurve über 15 Jahre; ein Spieler, der besser wird, gewinnt öfter.
- **Funktionen aus Phase 5 fehlen** (Aufträge, Ausflüge, Techniken, Hort, Veteranenklassen, höhere Ligen); sie würden Dichte, Wirtschaft und Leiter ändern.
- 16 Seeds je Variante: Mediane sind stabil, Extremwerte (Min/Max) nicht.
- Woche des Ereignisses: Wochenbericht-Ereignisse (Schlupf, Phasenwechsel) zählen zur Woche, an deren Ende sie gemeldet werden.

---

## Variante D: Idealstandard + Liga-Leiter (Machbarkeitsprobe, 2026-11-11)

Frage: Bringt Zucht messbar Ertrag, wenn der Funkendrachen-Standard ein seltenes **Ideal** beschreibt und die Ligen darauf abgestuft sind? 16 Seeds × 15 Jahre je Strategie; vollständige Tabellen in `d/tabellen-D.md`, Messung des Standards in `d/overrides-ausgabe.txt`.

### Umsetzung

- **Kernkopie** `d/kern` (erzeugt mit `python3 d/erzeuge-kern-d.py`, Diff in `d/kern-d.diff`, 2 Codestellen in `spiel/wettbewerb.ts`): (1) Schau-Ligen parallel – jede Schauwoche eine Dorfschau, zusätzlich höhere Ligen nach `KALENDER.ligaSchau`; (2) Altersfaktor auch auf den Schau-Basiswert, wenn `SCHAU.altert`.
- **Daten-Overrides** in `d/overrides.ts`:
  - `REFERENZ_AUSSEHEN.funkendrache`: Aussehen eines an 7 Loci reinerbigen Tiers – `HUE` bernstein (Farbton 32 statt 46), `DORS` keine (Rücken), `TAIL` quaste, `PAT` streifen, `WSPAN` gross (Flügel 1,3), `SNOUT` lang (Schnauze 1,15), `PCONT` mittel (Kontrast 0,45). Allelhäufigkeit im Wildbestand 10–20 %; Rücken, Schwanz und Muster sind rezessiv.
  - `STANDARD_MERKMALE`: Toleranz Farbton 25 → 35, Flügel 0,3 → 0,4 (sonst lag das typische Wildtier bei 51 %).
  - `NPC_FELD`: Niveau Dorf 0,781, Regional 0,852, neu Königlich 0,936 (Erfahrung 50–100, Coach 4–9). Ziel: NPC-Median Dorf = 92 % des typischen Wild-Potenzials, Regional +12 %, Königlich +25 %.
  - `LIGEN.koeniglich`: Ruf ≥ 60, Startgebühr 60, Preisgeld 450/270/150.
  - `KALENDER.ligaSchau`: Regional in den Schauwochen 5, 8, 11, 17, 20, 23; Königlich in 8, 14, 22. Rennen unverändert.
  - `SCHAU.altert = true`.
- **Spieler:** Partner, Eier und Abgaben nach Schau-Potenzial plus genotypischem Zuchtwert (15 Punkte × gewichteter Anteil der Ideal-Allele). Das unterstellt, dass der Spieler verdeckte Trägerschaft kennt – eine optimistische Annahme. D = Bindungsstrategie, DC = Strategie C, DCZ = C plus jährlich ein Zukauf (der Funkendrache mit der besten sichtbaren Standardtreue).

Aufruf (aus `langzeit/`): `python3 d/erzeuge-kern-d.py && node d/overrides.ts > d/overrides-ausgabe.txt && for v in D DC DCZ; do node langzeit.ts --seeds 16 --variante $v --chronik 0; done && node d/auswertung-d.ts daten-D.json daten-DC.json daten-DCZ.json > d/tabellen-D.md`. Die Basisläufe sind mit dem erweiterten Skript bitgleich reproduzierbar.

### Standard vorher/nachher (200 Wild-Funkendrachen, 5 % / Median / 95 %)

| | Standardtreue | Schau-Potenzial |
|---|---|---|
| heute | 85 / 93 / 99 (max 100) | 86,2 / 92,6 / 96,9 |
| Idealstandard | 50 / 56 / 64 (max 68; unter 5000 Wildtieren max 77) | 70,7 / 75,1 / 78,9 |
| theoretisches Maximum | 100 | 96,4 mit typischen, 100,5 mit den besten übrigen Anlagen |

Ein zufälliges Gründerpaar trägt das jeweilige Ideal-Allel nur in 35–58 % der Fälle, **alle sieben in 0,5 %**. Stärke der Felder (NPC-B, Median über 15 Jahre): Dorf Dritter 70,7, Regional Dritter 78,5, Königlich Dritter 87,7 bzw. Stärkster 90,1.

### Ergebnisse

| | D (Bindung) | DC (Auslese) | DCZ (Auslese + Jahreszukauf) | zum Vergleich heute: Basis / C |
|---|---|---|---|---|
| Schlüpfe in 15 Jahren | 9 [8–10] | 43 [20–83] | 65 [33–90] | 13 / 31 |
| Potenzial Gründer → Kohorte J11–15 (Median) | 75,5 → 76,5 | 75,5 → 79,4 | 75,5 → 79,4 | 92,8 → 93,0 / 93,0 |
| bester Nachkomme − besserer Gründer | +2,4 [−0,9–10,4] | +7,1 [1,5–14,8] | +9,5 [5,4–15] | +2,2 / +4,2 |
| Standardtreue Stall: Max. J1 → J15 | 59 → 63 | 60 → 70 | 60 → 72 | – |
| Ideal-Allel-Anteil des besten Tiers J15 | 0,32 | 0,50 | 0,54 | – |
| bester Schau-B J2 / J8 / J15 | 79 / 81 / 81 | 79 / 84 / 85 | 79 / 87 / 88 | – |
| erstes Königlich-Podest | J9, nur 3/16 | J9, 13/16 | J9, 16/16 | – |
| erster Königlich-Sieg | nie | J12, 8/16 | J10, 12/16 | – |
| höchste Liga mit Podest in J15 (Seeds D/R/K) | 0/16/0 | 1/7/8 | 0/6/10 | – |
| Podestquote Königlich J10 → J15 | 8 % → 0 % | 14 % → 29 % | 26 % → 25 % | – |
| Regional-Podest bzw. -Sieg zuerst | J2 / J2 | J2 / J2 | J1 / J2 | – |
| Geld Ende J15 | 40 800 | 26 300 | 27 700 | ~700 |

### Bewertung

- **Mit reinen Daten-Änderungen entsteht eine Aufstiegskurve – aber nur bei starker Auslese.** DC und DCZ verbessern das Potenzial der Kohorten um ~4 Punkte und das beste Tier um 7–10 Punkte; die Königliche Liga wird ab Jahr 9 erreichbar. Die Bindungsstrategie (D) erzeugt **keinen** Fortschritt: Mit 8 Boxen und ohne Abgaben schlüpfen nur 9 Drachen in 15 Jahren, der Stall ist ab Jahr 3 voll und bleibt bis zum Ende mit der ersten Generation belegt.
- **Die Kurve ist sehr flach.** Selbst DCZ erreicht nach 15 Jahren im besten Tier nur Standardtreue 72 und die Hälfte der Ideal-Allele; das Maximum (100) bleibt weit entfernt. Engpässe in absteigender Wichtigkeit:
  1. Durchsatz: 3–4 Schlüpfe je Jahr selbst bei 80–110 Verkäufen.
  2. Rezessive Merkmale (Rücken, Schwanz, Muster): Sie werden erst bei Reinerbigkeit sichtbar, und schon Träger zu finden braucht Zukauf oder Testverpaarungen.
  3. Fehlende Allele im Gründerpaar: Zukauf ist praktisch Pflicht, DCZ kauft 23 Tiere.
  4. Inzuchtschranke: Mit nur 1–3 Linien im Stall fehlen zulässige Partner, deshalb müssen laufend neue Partner gekauft werden.
- **Geld begrenzt nicht mehr – im Gegenteil.** Die zusätzlichen Schauen (9 höhere Ligen/Jahr, Dorfschau auch im Sommer) heben das Preisgeld von ~2 600 auf ~7 000–8 700 Gold im Jahr; Kontostände von 26 000–41 000 Gold nach 15 Jahren, 0 Gönner-Wochen. Die Liga-Leiter muss also zusammen mit der Wirtschaft kalibriert werden.
- **Regional ist zu nah:** +12 % reicht nicht als Stufe. Die Gründer stehen dank Erfahrung, Präsentation und Bindung schon in Jahr 1–2 auf dem Regional-Podest. Nur die +25 %-Stufe trennt gezüchtete von wilden Tieren.
- Die Schau altert jetzt: Der beste Schau-B des Bindungsspielers stagniert ab Jahr 5 bei ~80–81 (Erfahrung und Altersabbau heben sich auf).
