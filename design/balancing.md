# Balancing-Notizen

Befunde aus Spieldurchläufen. Alle Zahlenwerte im Kern sind Startwerte (`packages/kern/src/spiel/daten/`).

## Erster Durchlauf des Vertical Slice (2026-11-07)

| Befund | Wirkung | Idee |
|---|---|---|
| Das erste Gelege (3–5 Eier) überbelegt den Stall sofort (6 Plätze, 5 Gründer). | Gleich zu Beginn Notunterbringung für 15 Gold pro Tier und Woche | **Überholt** durch [ADR 0007](entscheidungen/0007-wenige-drachen-tiefe-bindung.md): Start mit einem Paar und einem Ei, 3 Boxen, Gelege 1–3 Eier, Legepause |
| Alle Startpläne decken den Elementarstoff nur zu 50 %. | Odem bleibt dauerhaft hinter dem Potenzial | Startpläne um eine Elementarstoff-Quelle ergänzen |
| In der Dorfschau gewinnt ein passender Drache (Basiswert ~80, NPC-Mittel 58) unabhängig von p. | Minispiel in der untersten Liga bedeutungslos | NPC-Felder näher an die Spielerstärke bringen bzw. schneller in höhere Ligen aufsteigen |
| Rennen hängen stark an der Art: Ein Basiswert von 20 landet auch mit p = 0,92 auf dem letzten Platz. | Gewollt (Zucht entscheidet), aber frustrierend ohne Hinweis | Vor der Nennung Basiswert und Gegnerfeld zeigen, eventuell Klassen pro Art |
| Laufende Kosten betragen 60–130 Gold pro Woche, ein Dorfsieg bringt 120 Gold. | Wirtschaft knapp, aber tragfähig | beobachten |

## Eindruck des Auftraggebers nach dem ersten Anspielen (2026-11-07)

- Zu viele Drachen und zu viele Eier; besser wenige Drachen und dafür mehr Spiel abseits der Zucht → [ADR 0007](entscheidungen/0007-wenige-drachen-tiefe-bindung.md), [Drachenleben](systeme/drachenleben.md).
- Die Oberfläche wirkt wie eine Tabellenkalkulation → [ADR 0008](entscheidungen/0008-begehbares-gestuet-raumansichten.md), [Raumansichten](oberflaeche/raumansichten.md).

Offen bleibt die Kalibrierung der Minispiele: Die simulierten Spielerprofile (gut ≈ 0,9, mittel ≈ 0,5–0,6, schwach ≈ 0,3) müssen mit echten Spieltests abgeglichen werden.

## Balancing-Probe zum zweiten Vertical Slice (2026-11-07)

Simuliert mit `node packages/kern/werkzeuge/balancing-probe.ts --seeds 8 --jahre 3` (Mittel über 8 Spiele, Spieler-p ≈ 0,55 ± 0,15). Der simulierte Spieler verteilt alle Tagewerke (Brutpflege, Spielen mit Jungtieren, Pflegen bzw. Trainieren), trainiert die stärkere Disziplin mit Pausen, meldet die bis zu drei stärksten Drachen nur bei Aussicht auf einen Podestplatz, verpaart jedes zuchtreife Paar ohne Inzucht, brütet aus, wenn Nest und eine künftige Box frei sind (sonst Abgabe an den Verband), kauft Schierlampe, Fachwerkstall und Bruthaus mit 400 Gold Reserve und verkauft bei Platz- oder Geldnot den schwächsten Nachwuchs.

| Woche | Geld | Ruf | Drachen | Bindung Ø | Erfahrung Ø (Adulte) | Preisgeld je Halbjahr | Laufende Kosten je Halbjahr | Starts / Siege | Eier gelegt / gebrütet / abgegeben |
|---|---|---|---|---|---|---|---|---|---|
| 12 | 700 | 19 | 3 | 55 | 24 | 498 | 457 | 6 / 1,6 | 0 / 0 / 0 (Start-Ei schlüpft) |
| 24 | 1030 | 55 | 3,3 | 65 | 39 | 1596 | 574 | 23 / 6,4 | 2,1 / 0,3 / 1,9 |
| 36 | 687 | 75 | 3,8 | 68 | 47 | 1055 | 577 | 14 / 3,4 | 2,1 / 0,5 / 1,6 |
| 48 | 808 | 100 | 4,4 | 70 | 56 | 1900 | 751 | 27 / 7,5 | 2,1 / 0,8 / 1,4 |
| 60 | 1396 | 100 | 5 | 70 | 54 | 1725 | 744 | 14 / 4,5 | 2,1 / 0,6 / 1,5 |
| 72 | 1966 | 100 | 5 | 74 | 53 | 1714 | 894 | 25 / 7,3 | 2,1 / 0 / 2,1 |

Vergleich der Spielerprofile nach drei Jahren: p ≈ 0,3 → 1139 Gold, p ≈ 0,55 → 1966 Gold, p ≈ 0,85 → 3274 Gold.

| Befund | Wirkung | Idee |
|---|---|---|
| Die Wirtschaft trägt mit 3–5 Drachen. Laufende Kosten etwa 38 Gold je Woche mit 3 Drachen, etwa 75 mit 5; Preisgelder 40–160 je Woche. Der Fachwerkstall (1400 Gold) kommt meist im zweiten Jahr. | Eingestellt: Startgeld 1500 → 1200, Unterhalt 4 → 3 (Ruhestand 1), Dorf-Preisgelder 120/70/40 → 140/80/50, Verbandsgebühr 10 → 15, Notunterbringung 15 → 20. | beobachten; Steinstall (3600), Geräte und Coaches sind die Geldsenken ab dem dritten Jahr |
| Erste Fassung: lineare Dämpfung der Bindung, +1 je eigenem Start. | Nach einem Jahr hatten alle drei Drachen das Seelenband. | **Umgesetzt:** Dämpfung (1 − Bindung/100)², auch für Start- und Mentor-Boni. Jetzt nach einem Jahr meist „Verbunden“, Seelenband erst nach anderthalb bis zwei Jahren für die meistumsorgten |
| Mit 3 Boxen werden fast alle Eier abgegeben (ein Gelege je Halbjahr, etwa 2 Eier); der Bestand wächst erst mit dem Fachwerkstall auf 5. | Gewollte Knappheit; Ei-Abgabe bringt 80–120 Gold je Halbjahr. Verfallen ist kein Ei (der Probe-Spieler entscheidet sofort). | Im Spieltest prüfen, ob sich das erste Jahr zu langsam anfühlt; sonst Fachwerkstall günstiger (etwa 1000) |
| Schau: Funkendrachen gewinnen die offene und die eigene Klasse sicher (Basiswert etwa 92 gegen NPC höchstens 79), auch regional. Erfahrung (+8 %) und Seelenband (+4 Prozentpunkte) verstärken das. | Das Minispiel ist dort bedeutungslos (Garantie greift); Einnahmen hängen an wenigen Schauen. | NPC-Felder je Klasse an die Art koppeln (eigene Art stärker), Erfahrung und Bindung auch für NPC; höhere Liga freischalten |
| Rennen: Funkendrachen (Basiswert 30–40) sind in Regionalrennen (NPC 45–60) chancenlos; ein Spieler ohne Blick aufs Gegnerfeld zahlt dort nur Startgebühren. | Erste Probe ohne Vorauswahl: Gönner-Spirale im dritten Jahr. | Vor der Nennung Gegnerfeld und Chance zeigen (Daten liefert `startvorbereitung`) |
| Gönner-Falle: Bei 0 Gold kann man keine Startgebühr zahlen, also nichts verdienen. | Ohne Verkauf eines Drachen bleibt das Gestüt stecken. | Gönner lässt einen kleinen Notgroschen, oder die Dorf-Startgebühr wird vom Preisgeld abgezogen |
| Erfahrung erreicht in der besten Disziplin nach zwei bis drei Jahren etwa 55–65. | Etwa +5 % Basiswert – spürbar, nicht entscheidend. | beobachten |
| Der Ruf erreicht nach zwei Jahren 100, wirkt aber über 20 nicht mehr. | Kein Anreiz für weiteren Ruf. | Ligen und Aufträge nach Ruf (Phase 5) |
| Fünf Tagewerke reichen bei 3 Drachen für fast tägliche Zuwendung, bei 5 Drachen muss man auswählen. | Passt zum Ziel „kleine, angenehme Entscheidungen“. | mit 8 Boxen im Spieltest prüfen |

## Fortschreibung: Balancing nach der Probe (2026-11-07)

Umgesetzt im Kern; alle Zahlen stehen in `packages/kern/src/spiel/daten/` (Spielstand-Version 3, Version-2-Stände werden migriert):

- **NPC-Felder an die Art gekoppelt** (`NPC_ARTWERTE`, `NPC_FELD` in `daten/wettbewerb.ts`): Jede Art hat die typischen Werte eines gut gehaltenen Vertreters – Schau-Basiswert im eigenen Standard (Funkendrache 87, Glutdrache 85, Wyvern 84) und Rennattribute (Wyvern am schnellsten, Glutdrachen am langsamsten). In einer Schau-Artklasse treten nur Vertreter dieser Art an, in der offenen Klasse Schau-Spezialisten aller Arten (+2 %). Dorfrennen haben ein gemischtes Feld, Regionalrennen vor allem Wyvern. Die Liga bestimmt die Haltung (Dorf 95 % ± 5 % der Artwerte, Regional 100 % ± 3 %), die Erfahrung (Dorf 0–40, Regional 30–80; bis +8 % Basiswert wie bei eigenen Drachen), die Coaches (Skill 0–4 bzw. 2–7) und die Bindungsstufen (Vertraut/Verbunden/Seelenband: Dorf 75/20/5 %, Regional 45/40/15 %).
- **Startaussicht vor der Nennung** (`startaussicht`): festes Gegnerfeld, Platz bei schwachem, durchschnittlichem und geübtem Spiel (p = 0,3 / 0,5 / 0,8), bestenfalls und schlechtestenfalls, mit dem Coach, dazu eine Einschätzung (Favorit, Podestkandidat, Außenseiter, chancenlos). Rennen bleiben offen für alle Arten ([Entscheidung](systeme/wettbewerbe.md#rennen)).
- **Angeschriebenes Nenngeld:** Fehlt das Geld, schreibt die Dorfliga die Startgebühr an und behält sie vom Preisgeld ein ([Wirtschaft](systeme/wirtschaft-und-progression.md#kapazität-und-geldsenken)).
- **Ruf über 20:** Verkaufserlöse für Drachen und Eier +0,25 % je Rufpunkt über 20 (bis +20 % bei Ruf 100); ab Ruf 50 bietet eine namhafte Zucht beim Händler zusätzlich ein gut ausgebildetes Tier mit zwei Zertifikaten an (`RUF` in `daten/wirtschaft.ts`).
- **Lieblingsfutter-Prägung:** Beim Übergang zum Halbstarken wird das Lieblingsfutter mit 50 % eines der Futter aus der Aufzucht, gewichtet nach Portionen ([Drachenleben](systeme/drachenleben.md#vorlieben)).
- **Dorf-Preisgelder 140/80/50 → 190/110/70**, weil die Schau kein Selbstläufer mehr ist. Mit 170/100/60 blieben 2 von 16 Spielen drei Jahre ohne Fachwerkstall.

Simuliert mit `node packages/kern/werkzeuge/balancing-probe.ts --seeds 16 --jahre 3 --profile` (Mittel über 16 Spiele, Spieler-p ≈ 0,55 ± 0,15). Der Probe-Spieler verhält sich wie in der ersten Probe, nennt aber nach der Startaussicht: die bis zu drei aussichtsreichsten Drachen, sofern sie nicht „chancenlos“ sind.

| Woche | Geld | Ruf | Drachen | Bindung Ø | Erfahrung Ø (Adulte) | Preisgeld je Halbjahr | Laufende Kosten je Halbjahr | Starts / Siege / Podium | Eier gelegt / gebrütet / abgegeben | Fachwerkstall |
|---|---|---|---|---|---|---|---|---|---|---|
| 12 | 625 | 13 | 3 | 56 | 22 | 179 | 449 | 3,7 / 0,1 / 1,8 | 0 / 0 / 0 (Start-Ei schlüpft) | 0 von 16 |
| 24 | 1193 | 33 | 3 | 66 | 32 | 1256 | 537 | 15,7 / 3,8 / 9,7 | 2,1 / 0 / 2,1 | 0 |
| 36 | 714 | 50 | 3,1 | 70 | 42 | 1089 | 492 | 9,5 / 3,4 / 6,3 | 2,1 / 0,1 / 2 | 11 |
| 48 | 763 | 71 | 4,1 | 70 | 52 | 1314 | 683 | 14,8 / 4,4 / 9,3 | 2,1 / 1,2 / 0,9 | 14 |
| 60 | 782 | 84 | 4,6 | 72 | 47 | 1101 | 691 | 10,8 / 2,6 / 6,1 | 2,1 / 0,6 / 1,5 | 15 |
| 72 | 991 | 94 | 4,7 | 73 | 49 | 1178 | 824 | 12,3 / 4,1 / 8,5 | 2,1 / 0,3 / 1,8 | 16 |

Wettbewerbe über drei Jahre; „Platz bei p“ ist die Startaussicht vor der Nennung (ohne Rauschen):

| Liga · Disziplin | Starts je Spiel | Siege | Podium | Ø Platz bei p = 0,3 / 0,5 / 0,8 | Gutes statt schwaches Spiel (p 0,3 → 0,8) |
|---|---|---|---|---|---|
| Dorf · Schau | 40 | 34 % | 72 % | 3,9 / 3,0 / 1,8 | 2,1 Plätze |
| Dorf · Rennen | 21 | 18 % | 49 % | 4,3 / 3,8 / 2,6 | 1,7 Plätze |
| Regional · Schau | 2,6 | 10 % | 45 % | 6,4 / 4,6 / 1,8 | 4,6 Plätze |
| Regional · Rennen | 2,9 | 23 % | 49 % | 4,9 / 3,8 / 2,0 | 3,0 Plätze |

| Einschätzung vor der Nennung | Starts je Spiel | Siege | Podium |
|---|---|---|---|
| Favorit | 15 | 93 % | 100 % |
| Podestkandidat | 25 | 18 % | 91 % |
| Außenseiter | 27 | 0 % | 16 % |

Spielerprofile nach drei Jahren (je 16 Seeds):

| Spieler-p | Geld | Ruf | Drachen | Preisgeld je Jahr | Siege | Podium | Gönner-Wochen in 3 Jahren |
|---|---|---|---|---|---|---|---|
| 0,3 | 761 | 67 | 3,4 | 1311 | 17 % | 45 % | 1,1 |
| 0,55 | 991 | 94 | 4,7 | 2039 | 28 % | 63 % | 0 |
| 0,85 | 2660 | 100 | 4,9 | 2817 | 37 % | 87 % | 0 |

Zum Vergleich die erste Probe (8 Seeds): 1139 / 1966 / 3274 Gold. Weniger Geld bleibt übrig, weil Siege nicht mehr sicher sind und mehr Spiele früher ausbauen (4,7 statt 5 Drachen nach drei Jahren, Fachwerkstall in 14 von 16 Spielen bis Ende des zweiten Jahres). Können zählt deutlich mehr: Der geübte Spieler hat am Ende mehr als dreimal so viel Geld wie der schwache.

| Befund | Wirkung | Status |
|---|---|---|
| Schau zu leicht für Funkendrachen (Basiswert 92 gegen NPC höchstens 79) | NPC-Felder an die Art gekoppelt, mit Erfahrung und gelegentlicher Bindung. In der Dorfschau gewinnt ein Drittel der Starts, 72 % kommen aufs Podest; gutes statt schwaches Spiel macht etwa 2 Plätze aus. Die Regionalliga ist ausgeglichener, dort entscheidet p 3–5 Plätze. Die Garantie bleibt (Tests, auch gegen NPCs). | **umgesetzt**; beobachten, ob ein „Favorit“ (93 % Siege) im Dorf zu sicher wirkt |
| Rennen ohne Chance (Funkendrachen im Regionalrennen) | `startaussicht` zeigt vor der Nennung Gegnerfeld, Plätze bei p = 0,3/0,5/0,8 und die Einschätzung; sie trifft gut (Favorit 93 % Siege, Außenseiter 0 % Siege und 16 % Podium). Keine Art- oder Bauplanklassen im Rennen ([Entscheidung](systeme/wettbewerbe.md#rennen)): Dorfrennen haben gemischte Felder, in denen auch Funkendrachen aufs Podest kommen (49 % Podium bei den Nennungen); Regionalrennen gehören den Rennzüchtern. | **umgesetzt** im Kern; die App zeigt die Aussicht am Anschlagbrett noch nicht |
| Gönner-Falle bei 0 Gold | Die Dorfliga schreibt die Startgebühr an und behält sie vom Preisgeld ein; ohne Preisgeld bleibt sie als Schuld (dann springt notfalls der Gönner ein). Der schwache Spieler arbeitet sich so wieder heraus: etwa eine Gönner-Woche in drei Jahren statt Festsitzen. Ein Notgroschen vom Gönner wurde verworfen, weil er bei jedem Einspringen Geld ohne Gegenleistung brächte. | **umgesetzt** |
| Leerer erster Sommer | Im Sommer gibt es nur Regionalturniere (ab Ruf 20). Im ersten Jahr liegen die meisten darunter (Ruf Ø 13 in Woche 12) und haben sechs Wochen keinen Wettbewerb; ebenso jeder, der durch Gönner-Einsätze (−8 Ruf je Woche) unter 20 fällt. Ein Drittel der verbleibenden Gönner-Wochen des schwachen Spielers fällt in den Sommer. | **beobachten**; Ideen: Dorffeste parallel zu den Sommerturnieren, Gönner-Rufverlust nur beim ersten Einspringen einer Notlage |
| Ruf über 20 wirkungslos | Ruf hebt die Verkaufserlöse (bis +20 %) und bringt ab 50 ein besseres Händlerangebot. Ruf wächst jetzt langsamer (Woche 24: 33, Woche 48: 71, Woche 72: 94). | **umgesetzt**; Ligen, Aufträge und Personal nach Ruf in Phase 5 |
| Lieblingsfutter nur vererbt | Prägung beim Halbstarken; bis dahin lässt sich das Lieblingsfutter nicht aufdecken (es steht wie die Eigenheiten erst dann fest). | **umgesetzt** |
| Wirtschaft knapper | Ab dem zweiten Halbjahr 1090–1310 Gold Preisgeld je Halbjahr gegen 490–820 laufende Kosten. Für Steinstall (3600) und Coaches reicht es nach drei Jahren beim mittleren Spieler noch nicht. | **beobachten**; Hebel: Dorf-Preisgelder, Laufende Kosten, Aufträge (Phase 5) |
| Erstes Halbjahr zäh | Die Gründer (Basiswert etwa 83) starten in der Dorfschau als Außenseiter gegen Funkendrachen mit etwa 84 und werden durch Schautraining und Pflege bis etwa Woche 13 zu Podestkandidaten; Preisgeld im ersten Halbjahr nur etwa 180 Gold. | **beobachten**: als spürbarer Fortschritt gewollt; falls es im Spieltest frustriert, die Gründer gepflegter starten lassen (Glanz, Präsentation) |

## Langzeit-Probe über 15 Spieljahre (2026-11-11)

Die bisherigen Proben decken drei Spieljahre ab, eine Partie dauert aber 15 Jahre und mehr. Für die [Konzept-Überarbeitung](reviews/2026-11-11-konzept-ueberarbeitung.md) wurde deshalb nach den heutigen Regeln (Spielstand-Version 3) über 15 Jahre simuliert: 16 Seeds je Variante, Spieler-p ≈ 0,55, ein aufmerksamer Spieler, der seine Drachen ungern verkauft. Skripte, Spielerstrategie und alle Tabellen stehen in [`prototypen/experimente/2026-11-konzept/langzeit/`](../prototypen/experimente/2026-11-konzept/langzeit/ERGEBNISSE.md). Angaben sind Mediane über die Seeds, in Klammern die Spanne.

| Kennzahl | Wert |
|---|---|
| Fachwerkstall / Steinstall | Woche 34 (25–64) / Woche 124 (56–205) |
| Drachen im Stall in Jahr 1 / 5 / 10 / 15 | 3 / 5 / 8 / 7, dazu 0–2 auf der Sonnenwiese |
| Eier in 15 Jahren: gelegt / ausgebrütet / abgegeben | 111 / 13 / 97 |
| Schlüpfe in 15 Jahren (mit Start-Ei) | 13 (8–17), also weniger als einer je Jahr |
| erster weiterer Nachkomme / erster Enkel (F2) | Woche 45 / Woche 199 (Jahr 9) |
| längste Strecke ohne Schlupf | 102 Wochen (68–190) |
| Starts je Jahr | 19 im ersten Jahr, danach 28–32; zusammen 416 |
| Siege / Podest | ab Jahr 2 flach bei 24–36 % / 60–74 % |
| Ruf 100 (Maximum) | Jahr 3 |
| Wochen ohne Start, Zucht, Kauf oder Verkauf | 37 % |
| Wochen mit regelbedingtem Anlass, die Tagewerke zu ändern | 3 % |
| Bilanz in den Jahren 7–15 mit etwa 8 Drachen | +375 Gold je Jahr, in einem Viertel der Jahre negativ |
| Mutationen | 0,006 je Ei (38 in 6290 Eiern), davon 2 besondere Allele |

| Befund | Wirkung | Status |
|---|---|---|
| **Zucht ohne Durchsatz.** Sobald der Stall voll ist, wird ein Platz erst durch Ruhestand (frühestens mit 8 Jahren) oder Abschied frei. | 87 % der Eier werden ungesehen abgegeben; der erste Enkel schlüpft im Median im neunten Jahr. | offen → [ADR 0012](entscheidungen/0012-jedes-ei-erzaehlt.md) (angenommen) |
| **Zucht ohne Ertrag.** Gründer, F1, F2 und F3 haben alle ein Schau-Potenzial von 92–93. Der beste Nachkomme liegt 2 Punkte über dem besseren Gründer, selbst bei harter Auslese (31 Schlüpfe) nur 4. | Die Siegquote ändert sich durch Zucht nicht. Der Standard beschreibt den Durchschnitt der Art, deshalb stehen schon die Gründer an der Decke. | offen → [ADR 0011](entscheidungen/0011-zucht-mit-ertrag.md) (angenommen) |
| **Die Leiter endet im dritten Jahr.** Ruf 100 ist erreicht, die Regionalliga ist die höchste Liga und nur sechs Wochen im Jahr offen. Die NPC-Felder werden nie stärker. | Ab Jahr 3 gibt es im Wettbewerb nichts Neues mehr. | offen → ADR 0011 |
| **Ein Drache ist nach zwei Jahren fertig.** 96 % seines Schau-Werts hat er mit einem halben Jahr. Danach kommt jede Veränderung aus der Erfahrung (+5 % bis zum zwölften Jahr). | Die lange Lebensmitte hat keine Entwicklung. | offen → Drachenleben-Inhalte vorziehen |
| **Die Schau altert nicht.** Der Altersfaktor wirkt nur auf die Ausprägung, die die Schau nicht nutzt. Derselbe Drache hat mit 3 und mit 18 Jahren denselben Schau-Basiswert. | Es gibt keinen Leistungsgrund für den Ruhestand; Boxen werden kaum frei. | offen (Fehler im Kern) |
| **Ohne Zukauf kein Enkel.** Mit einem Gründerpaar haben Geschwister- und Eltern-Kind-Paare eine Inzucht von 0,25. | „Eine Generation dauert etwa ein Spieljahr“ gilt nur auf dem Papier. | offen → Deckdienste vorziehen (ADR 0012) |
| **Einnahmen wachsen nicht mit dem Stall.** Kalender und Nennungslimit deckeln das Preisgeld auf 2400–3300 Gold im Jahr; jeder Drache kostet 300–340 Gold im Jahr. | Mit 8 Drachen bleibt nichts übrig, und der Coach wird in jedem Lauf wieder entlassen. Der Probe-Spieler mit 5 Drachen hortet dagegen 13 650 Gold ohne Verwendung. | offen |
| **Wochenritual ohne Entscheidung.** | 97 % der Wochen ließen sich mit „Wie letzte Woche“ spielen. | offen → [ADR 0013](entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md) (angenommen) |
| **Ruhestand behält den Trainingsplan.** `schickeInRuhestand` setzt den Plan nicht zurück. | Der Ruheständler trainiert nicht, frisst aber das Trainingsfutter (18 statt 14 Gold je Woche im Gestüt). | offen (Fehler im Kern) |
| **Lebensspanne kürzer als im Konzept.** Funkendrachen werden mit 11–14 Jahren alt und leben 14,9–19,5 Jahre. | Das Konzept nennt 10–16 und 14–22 Jahre. | beobachten |

Varianten (je 16 Seeds):

| | Basis | halbe Lebensspanne | 5 Boxen ab Start | Spieler gibt Erwachsene bereitwillig ab |
|---|---|---|---|---|
| Schlüpfe in 15 Jahren | 13 | 14 | 13 | 31 |
| Abschiede in 15 Jahren | 1 | 7 | 1 | 0 |
| erster Enkel (Woche) | 199 | 139 | 169 | 77 |
| höchste Generation in Jahr 15 | 2 | 3 | 2 | 4 |
| Siegquote | 29 % | 28 % | 28 % | 27 % |
| bester Nachkomme gegenüber dem besseren Gründer (Schau-Potenzial) | +2,2 | +3,0 | +2,2 | +4,2 |

- Eine halbe Lebensspanne bringt Generationswechsel und Abschiede, aber nicht mehr Schlüpfe. Der Engpass sind die Boxen.
- Fünf Boxen ab Start bringen den ersten Nachkommen elf Wochen früher, danach gleicht sich alles an.
- Wer bereitwillig abgibt, hat mehr als doppelt so viele Schlüpfe, aber keinen besseren Bestand und keine besseren Ergebnisse.

Die Messung hat Grenzen: Der Spieler ist simuliert, hält nur Funkendrachen und kreuzt nicht; Inhalte aus Phase 5 fehlen. Was aus den Regeln folgt und was aus der Strategie, trennt die [Ergebnisdatei](../prototypen/experimente/2026-11-konzept/langzeit/ERGEBNISSE.md).

## Langzeit-Probe nach dem Umbau (2026-11-11)

Nach der Umsetzung von [ADR 0011](entscheidungen/0011-zucht-mit-ertrag.md)–[0014](entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md) (Spielstand-Version 4) misst die Langzeit-Probe als festes Werkzeug: `node packages/kern/werkzeuge/langzeit-probe.ts --alle --seeds 12 --jahre 15`. Der simulierte Spieler (`packages/kern/werkzeuge/spieler.ts`) weiß nur, was das Spiel zeigt. Es gibt zwei Haltungen: **zuchtorientiert** (gibt Erwachsene bereitwillig an Halter ab) und **bindungsorientiert** (behält seine Drachen). Angaben sind Mediane über 12 Seeds bei p ≈ 0,55, in Klammern die Spanne.

| Messgröße | alte Regeln | neu, zuchtorientiert | neu, bindungsorientiert |
|---|---|---|---|
| beobachtete Nachkommen je Jahr (Schlüpfe und Schlupfbriefe) | 0,9 | 11 | 8,8 |
| Minispiele je Jahr | 28–32 | 8 | 8 |
| Züge je Jahr | 24 Wochen, 37 % ohne Ereignis | 16–18 Klicks auf „Weiter“, etwa 1 % ohne Handlung | 16–18 |
| Siegquote in der Dorfliga, Jahre 1–2 | 19 %, dann 31 % | 35 % | 36 % |
| erstes Regional-Podest | – | Jahr 3 | Jahr 3 |
| erstes Podest in der Königlichen Liga | Liga gab es nicht | Jahr 11,5 (6–14) | Jahr 8, aber nur in 4 von 12 Läufen |
| Standardtreue der Kohorten, Jahre 1–3 → 13–15 | flach (Schau-Potenzial 92–93 in allen Generationen) | 60 → 83 | 57 → 67 |
| gezielter Generationsschritt (behaltenes Tier gegen das Mittel der Eltern) | etwa 0 | 4 Punkte | 0 Punkte |
| Ruf 25 / 60 / 100 | Ruf 100 im dritten Jahr | Jahr 2 / 6,5 / 13 | Jahr 2 / 9,5 / nie |
| Gönner im ersten Jahr | – | in 0 von 12 Läufen | in 0 von 12 Läufen |
| Gold im Jahr 15 | 700 mit acht Drachen, 13 650 mit fünf | 32 900 | 8 800 |

Weitere Profile (zuchtorientiert): Mit p ≈ 0,3 fällt das erste Podest in der Königlichen Liga in das Jahr 13, mit p ≈ 0,85 in das Jahr 11; die Kohorten steigen auf 77 bzw. 81.

| Befund | Wirkung | Status |
|---|---|---|
| **Zucht hat Durchsatz und Ertrag.** Der zuchtorientierte Spieler sieht elf Nachkommen im Jahr, und seine Kohorten steigen um 23 Punkte Standardtreue. | Die Ziele aus ADR 0011 sind erreicht: Generationsschritt 3–5 Punkte, Regional-Podest im dritten Jahr, Königlich-Podest im achten bis zwölften. | umgesetzt; im Spieltest prüfen |
| **Wer nichts abgibt, kommt langsamer voran.** Der bindungsorientierte Spieler gewinnt je behaltenem Tier nichts, seine Kohorten steigen über Deckrüden um 10 Punkte. Das Königlich-Podest erreicht er nur in jedem dritten Lauf. | Gewollt als Zielkonflikt zwischen Bindung und Zucht. Offen ist, ob es sich so anfühlt oder wie eine Strafe. | beobachten |
| **Ruf nach Liga gedeckelt.** Mit ganzen Ruf-Punkten je Platzierung ließ sich das Tempo nicht einstellen. Drei Regeln lösen es: Jede Liga macht nur bis zu ihrem Deckel bekannt (25, 60, 100); Zucht und Handel bringen Ruf nur bis zum Deckel der höchsten Liga mit eigenem Podest, höchstens bis 60; je Festtag zählt nur der beste eigene Platz. | Ruf 60 im sechsten bis achten Jahr, Ruf 100 im Median im Jahr 13. Ein Lauf von zwölf erreicht ihn schon im elften. | umgesetzt; beobachten, ob Erstspieler die Regeln verstehen |
| **Spätes Geld.** Ab etwa dem zwölften Jahr ist alles gekauft, und das Preisgeld der höheren Ligen sammelt sich. | Der zuchtorientierte Spieler hat im Jahr 15 rund 32 900 Gold. | offen; Geldsenken des Spätspiels in Phase 5 |
| **Die erste Stunde.** Im ersten Jahr gibt es in jedem Lauf ein Podest bis Woche 8, der erste Sieg fällt im Mittel in Woche 9, kein Lauf braucht den Gönner. | Die Gründer sind in der Dorfliga Podestkandidaten, in der Regionalliga chancenlos. | umgesetzt |
| **Bindung der Gründer.** Die Startbindung liegt jetzt bei 20–22. | „Verbunden“ nach 13–14 Wochen; das Seelenband kommt nach etwa 65 Wochen und nur in 8 von 12 Läufen. | beobachten |
| **Coach und großer Stall tragen sich.** Ein Coach der Stufe 3 bringt etwa 500–670 Gold im Jahr bei 360 Gold Gehalt; ein voller Steinstall trägt sich für den zuchtorientierten Spieler. | – | umgesetzt |

Die wichtigsten geänderten Startwerte gegenüber den ADR-Abschnitten „Umsetzung im Langzeit-Slice“:

| Wert | zuerst | nach der Abstimmung | Grund |
|---|---|---|---|
| Gewichte der Schau (Standardtreue / Glanz / Symmetrie / Seltenheit / Gelassenheit) | 0,45 / 0,15 / 0,2 / 0,05 / 0,15 | 0,65 / 0,15 / 0,1 / 0,05 / 0,05 | Zucht soll in der Schau sichtbar werden; vorher brachte ein Generationsschritt nur etwa 1,5 Punkte |
| Schau-Stärke der NPCs als Anteil am Ideal (Dorf / Regional / Königlich) | 0,65 / 0,82 / 0,90 | 0,57 ± 0,11 / 0,75 / 0,86 | gemischtes Dorf-Feld: früh ein Podest, aber keine Vorherrschaft trainierter Gründer |
| Ruf je Platz 1–3 (Dorf / Regional / Königlich) | 3-2-1 / 6-3-2 / 9-5-3 | 1-1-0 / 1-0-0 / 1-0-0, dazu die drei Deckel-Regeln | Ruf lief der Leiter davon |
| Deckkatalog | 3–4 Rüden | 4–5 Rüden mit mehr Ideal-Allelen | Deckrüden sollen die Linie wirklich voranbringen |
| Schauvorbereitung je Tag | 3 % | 2 % | Vorbereitung und Techniken übersprangen zusammen eine ganze Liga |
| Bindung je Ausflug | 3 | 2 | die besonderen Tage hoben die Bindung über das alte Gleichgewicht |

Grenzen: Der Spieler ist simuliert und züchtet nur Funkendrachen; das Minispiel ist eine Zufallszahl ohne Lernkurve. Ob die Zeit in echten Minuten passt, misst erst der [Spieltest](spieltest-langzeit-slice.md).

## Lange Drachenleben (2026-11-13)

Im Spieltest dauert ein Spieljahr etwa zehn Minuten. Ein Drache begleitete den Spieler damit rund drei Stunden. Der Auftraggeber wünscht sehr lange Drachenleben und stört sich nicht daran, dass ein Champion lange vorn bleibt. Entschieden: **Alle Altersgrenzen sind verdoppelt** (`LEBEN` in `packages/kern/src/spiel/daten/drachenleben.ts`).

| Größe | vorher | jetzt |
|---|---|---|
| Leistungsplateau bis | 7 Jahre | 14 Jahre |
| Veteran und Ruhestand ab | 8 Jahre | 16 Jahre |
| „Alt“ ab | 10–16 Jahre | 20–32 Jahre |
| Lebensende | etwa 14–22 Jahre | etwa 28–44 Jahre |
| Abbau je Jahr nach dem Plateau / ab „Alt“ zusätzlich | 1,5 % / 5 % | 0,75 % / 2,5 % |
| echte Zeit mit einem Drachen bei 10 Minuten je Jahr | etwa 3 Stunden | etwa 5 bis 7 Stunden |

Probe über 40 Spieljahre, 6 Seeds, p ≈ 0,55 (`langzeit-probe.ts --seeds 6 --jahre 40`), Mediane:

| Messgröße | zucht, vorher | zucht, jetzt | bindung, vorher | bindung, jetzt |
|---|---|---|---|---|
| erster Abschied (Jahr) | 17 | 33,5 (nur in 2 von 6 Läufen) | 13,5 | 29,5 |
| Abschiede eigener Drachen in 40 Jahren | 7 | 0 | 17,5 | 5 |
| beste Standardtreue im Stall, Jahr 10 / 40 | 79 / 98 | 80 / 99 | 75 / 88 | 70 / 85 |
| erstes Podest in der Königlichen Liga (Jahr) | 13,5 | 13 | 22 | 15 |
| Gold im Jahr 40 | 139 900 | 156 100 | 62 200 | 85 000 |

- Die Zucht kommt gleich schnell voran; der bindungsorientierte Spieler erreicht die Königliche Liga früher.
- Abschiede werden selten: In einer Partie von 30 Jahren erlebt man höchstens den der Gründer. Im Spieltest prüfen, ob der Abschied als Moment noch vorkommt.
- Das späte Geld wächst weiter ([Geldsenken in Phase 5](roadmap.md)).
- Eine dritte Variante (Laufbahn wie vorher, nur der Lebensabend lang) wurde nicht zu Ende gemessen; der Auftraggeber zog die lange Laufbahn vor.

## Lindwurm als vierte Art und Bodenrennen (2026-11-15)

[ADR 0017](entscheidungen/0017-lindwurm-als-vierte-art.md). Gemessen mit `langzeit-probe.ts --alle --jahre 15`: die alten Profile mit 12 Seeds vor dem Lindwurm (`283322a`) und danach (`51d2145`: Artklasse, Händler und Deckkatalog ab Ruf 25, Bodenrennen, Gastgestüte), dazu ein Lindwurm-Gestüt mit `--art lindwurm` und 6 Seeds.

**Alte Arten:** Die ersten zwei Jahre verlaufen gleich (Geld, Siege, Ruf). Danach weichen die Läufe ab, weil die zusätzlichen Angebote ab Ruf 25 die Nummern späterer Tiere verschieben. Keine Kennzahl verschiebt sich gerichtet:

| Kennzahl (Median, 6 Profile) | vorher | nachher |
|---|---|---|
| Dorf-Siegquote Jahre 1–2 | 32 / 37 / 40 / 30 / 36 / 40 % | 32 / 37 / 40 / 30 / 36 / 40 % |
| erstes Regional-Podest (Jahr) | 3,5 / 3 / 3 / 3,5 / 3 / 3 | 3 / 3 / 3 / 3,5 / 3 / 3 |
| erstes Königlich-Podest (Jahr) | 9 / 11 / 10 / 8,5 / 12,5 / 9 | 11 / 10,5 / 10 / 7 / 12 / 9 |
| Schau-Potenzial Kohorte Jahr 13–15 | 84,6 / 84 / 86,5 / 73,9 / 75,3 / 74,6 | 83,8 / 83,7 / 85,4 / 73,9 / 74,2 / 74,7 |
| Preisgeld und Ehrung je Jahr, Jahre 3–15 | 5667 / 5934 / 6553 / 4513 / 4993 / 5090 | 5656 / 6072 / 6666 / 4388 / 4859 / 5114 |

Zwischendurch standen in der Artklasse Lindwurm und im Bodenrennen die Rivalen. Sie sammelten dort Punkte für die Jahreswertung, und das Preisgeld der bindungsorientierten Profile lag 4–8 % tiefer. Seit Gastgestüte diese Klassen bestreiten, liegt die Abweichung bei höchstens 3 % in beide Richtungen.

**Lindwurm-Gestüt** (Gründerpaar und Start-Ei als Lindwürmer, sonst derselbe Spieler):

| Kennzahl (Median, 6 Profile: zucht 0,3 / 0,55 / 0,85, bindung 0,3 / 0,55 / 0,85) | Lindwurm |
|---|---|
| Podest im Bodenrennen Dorf | 83 / 93 / 93 / 89 / 95 / 97 % |
| Podest im Bodenrennen Regional | 51 / 82 / 98 / 65 / 87 / 97 % (40–180 Starts je Profil) |
| Starts im Königlichen Bodenrennen | 0–12 je Profil |
| Dorf-Siegquote Jahre 1–2 | 43 / 50 / 57 / 47 / 53 / 58 % |
| erstes Regional- / Königlich-Podest (Jahr) | 3–3,5 / 8–11 |
| beste Standardtreue im Stall Jahr 1 / 15 | 61 / 84–91 (zucht), 68–75 (bindung) |
| Schau-Potenzial Gründer → Kohorte Jahr 13–15 | 68 → 85–87 (zucht), 75–77 (bindung) |
| Preisgeld und Ehrung je Jahr, Jahre 3–15 | 5432 / 6408 / 6369 / 4927 / 5069 / 5853 |

- Die Leiter trägt beim Lindwurm wie beim Funkendrachen: Regional-Podest im dritten Jahr, das erste Königlich-Podest im achten bis elften. Zuchtfortschritt und Geld liegen im selben Bereich.
- Im Dorf gewinnt das Lindwurm-Gestüt öfter (43–58 % statt 30–40 %). Das liegt an den Gründern: Für die Probe sind es zufällige Wildtiere, nicht das Lehrpaar mit fehlenden Ideal-Allelen. Im Bodenrennen der Dorfliga steht ein gepflegter Lindwurm fast immer auf dem Podest, so wie der Funkendrache im Flugrennen (92–97 %).
- In das Königliche Bodenrennen kommt der Spieler kaum: Er züchtet auf den Standard, nicht auf Kraft und Ausdauer. Das gilt für den Funkendrachen im Flugrennen genauso.

## Himmelsdrache als fünfte Art (2026-11-17)

[ADR 0029](entscheidungen/0029-himmelsdrache-als-fuenfte-art.md). Gemessen mit `langzeit-probe.ts --alle --seeds 6 --jahre 10` gegen `main` (`ab56c31`) in drei Stufen, dazu je Art ein Gestüt mit `--art <art> --seeds 8 --jahre 10` (bindungsorientiert, p = 0,55).

**(a) Nur die Art in den Tabellen** (Artklasse, Idealstandard, NPC-Werte, Gastgestüte, Deckrüde; Händlerschwelle in der Messung unerreichbar, kein Rivale schickt ihn): Ausgabe und Rohdaten byte-gleich zu `main`, für das Funkendrachen-Gestüt (sechs Profile) und das Lindwurm-Gestüt.

**(a′) Mit Händler und Deckkatalog ab Ruf 40:** Bis zum Ruf 40 gleich, danach weichen die Läufe ab, weil das zusätzliche Tier die Nummern späterer Tiere verschiebt; keine gerichtete Änderung (Preisgeld und Ehrung je Jahr −2 bis +5 %).

**(b) Mit Kaltfurt und Feldern:** Die Spiele weichen ab dem ersten Jahr ab (Kaltfurt schickt im Dorf Himmelsdrachen statt Wyvern).

| Kennzahl (Median, 6 Profile: zucht 0,3 / 0,55 / 0,85, bindung 0,3 / 0,55 / 0,85) | `main` | mit Himmelsdrache |
|---|---|---|
| Dorf-Siegquote Jahre 1–2 | 26 / 32 / 40 / 28 / 35 / 39 % | 29 / 31 / 39 / 27 / 34 / 40 % |
| erstes Regional-Podest (Jahr) | 3 / 3 / 3 / 4,5 / 3 / 3 | 3 / 3,5 / 3 / 3,5 / 3 / 3 |
| Ruf 60 (Jahr) | 7 / 7 / 7 / 10 / 9 / 8 | 8,5 / 6 / 6,5 / 8,5 / 10 / 7 |
| Preisgeld und Ehrung je Jahr, Jahre 3–10 | 4342 / 5049 / 5182 / 3794 / 3973 / 4269 | 4136 / 5001 / 5359 / 3806 / 4243 / 4717 |
| Starts im Regionalrennen (alle Läufe) | 5 / 4 / 16 / 45 / 56 / 44 | 17 / 13 / 35 / 115 / 90 / 71 |
| Preisgeld aus Rennen je Lauf | 1413 / 778 / 938 / 1760 / 4815 / 1430 | 848 / 1210 / 725 / 2505 / 6910 / 2550 |

- Gegnerfelder (12 Seeds, 2 Jahre, Flugrennen): Im Dorf sind 6 % der Starter Himmelsdrachen (alle von Kaltfurt), in Regional und Königlich 16 %. Der Sieger braucht im Mittel 1 % länger, der Dritte 2 % (Regional) bzw. 3 % (Königlich). Schau und Zielschießen sind gleich stark (±0,1 %).
- Folge: Der simulierte Spieler findet im Regionalrennen öfter einen guten Start; das Preisgeld aus Rennen steigt, das gesamte Preisgeld bleibt im Bereich der Streuung (−5 bis +10 %). Nichts kippt.

**(c) Gestüt je Art** (8 Seeds, 10 Jahre, bindungsorientiert, p = 0,55):

| Kennzahl | Funkendrache | Glutdrache | Wyvern | Lindwurm | Himmelsdrache |
|---|---|---|---|---|---|
| Dorf-Siegquote Jahre 1–2 | 37 % | 29 % | 58 % | 55 % | 41 % |
| Siegquote Jahre 3–5 / 6–10 | 46 / 51 % | 39 / 42 % | 51 / 45 % | 63 / 65 % | 48 / 54 % |
| erstes Regional- / Königlich-Podest (Jahr) | 2,5 / 10 (5 von 8) | 3 / nie | 2 / 6 | 2,5 / 7 (3 von 8) | 3,5 / 10 (3 von 8) |
| Ruf 60 (Jahr) | 10 (7 von 8) | 9 (2 von 8) | 6 | 8 (7 von 8) | 9 (4 von 8) |
| Preisgeld und Ehrung je Jahr, Jahre 3–10 | 4331 | 3534 | 6475 | 5302 | 4401 |
| Preisgeld je Lauf: Schau / Rennen / Zielschießen | 25548 / 12218 / 990 | 28508 / 125 / 3230 | 2088 / 47088 / 0 | 23563 / 19515 / 548 | 24435 / 8123 / 1348 |
| Podest Rennen Dorf / Regional / Königlich | 97 / 83 / 65 % | 87 % / – / – | 99 / 89 / 79 % | 95 / 91 / 74 % | 96 / 87 / 75 % |

- Der Himmelsdrache liegt in der Mitte: stärker als Glut- und Funkendrache, schwächer als Wyvern und Lindwurm. Er verdient wie die anderen Schauarten vor allem in der Schau und fliegt Rennen mit Erfolg, ohne den Wyvern zu erreichen; das Zielschießen trägt wenig bei.
- Die Zucht kommt langsam voran (beste Standardtreue 60 → 62 in zehn Jahren, Funkendrache 58 → 64): ein Ei je Gelege und keine Kreuzung ohne Ritual.

## Zielschießen im Kern (2026-11-15)

[ADR 0018](entscheidungen/0018-zielschiessen.md). Gemessen mit `langzeit-probe.ts --alle --seeds 24 --jahre 15` auf dem Rechenserver: vor dem Zielschießen (`6f30a58`) und danach; dazu das Lindwurm-Gestüt (`--art lindwurm --haltung zucht`). Die Vorarbeit F1/F2 allein ändert nichts: Mit 4 Seeds und 8 Jahren waren die Rohdaten vor und nach dem Umbau byte-gleich (drei Profile).

**Erster Versuch:** Die NPC-Felder des Zielschießens so stark wie im Rennen. Die Funkendrachen der Gründer zielen genau, und mit einer dritten Disziplin findet der Spieler an jedem Festtag eine Veranstaltung, die ihm liegt. Die Dorf-Siegquote der Jahre 1–2 stieg von 33–41 % auf 50–55 %, das erste Regional-Podest kam ein Jahr früher, Preisgeld und Ehrung je Jahr lagen 7–16 % höher, das Geld der bindungsorientierten Profile im Jahr 15 um die Hälfte höher. Das Zielschießen wurde für sie die zweite Geldquelle neben der Schau.

**Danach:** Die Felder des Zielschießens liegen über denen des Rennens (`NPC_FELD[liga].zielschiessen`). Ergebnis (Median, 6 Profile: zucht 0,3 / 0,55 / 0,85, bindung 0,3 / 0,55 / 0,85):

| Kennzahl | vorher | nachher |
|---|---|---|
| Dorf-Siegquote Jahre 1–2 | 34 / 38 / 40 / 33 / 39 / 41 % | 39 / 43 / 45 / 35 / 42 / 45 % |
| erstes Regional-Podest (Jahr) | 3 / 3 / 3 / 3 / 3 / 3 | 3 / 3 / 2 / 3 / 3 / 2,5 |
| Ruf im Jahr 5 | 37 / 43 / 49 / 29 / 39 / 37 | 39 / 47 / 56 / 31 / 40 / 40 |
| Preisgeld und Ehrung je Jahr, Jahre 3–15 | 5969 / 6650 / 6860 / 4367 / 4881 / 5040 | 5943 / 6854 / 7067 / 4284 / 5153 / 5336 |
| Anteil des Zielschießens am Preisgeld aus Starts | – | 1–3 % |

Das Zielschießen verschiebt Geld und Ruf damit kaum: höchstens 6 % mehr Preisgeld, die Dorf-Siegquote 2–4 Punkte höher (zwei Profile knapp über dem Ziel von 40 %). Der simulierte Spieler startet dort selten, weil die Schau seinem Funkendrachen-Gestüt mehr bringt.

**Lindwurm-Gestüt:** Preisgeld, Ruf und Geld wie vorher (6477 → 6433 Gold je Jahr). Es startet in 24 Läufen über 15 Jahre ein einziges Mal im Zielschießen: Bodenrennen und Artklasse liegen ihm viel besser. Teilnehmen kann der Lindwurm, attraktiv ist es für ihn nicht (Annahme in ADR 0018).

**Arten im Vergleich** (Basiswert eines typischen, gut gehaltenen Tiers je Zielbahn, aus `NPC_ARTWERTE`): Funkendrachen sind auf den Scheiben vorn, Glutdrachen bei den Tonkrügen, auf den Weitzielen liegen beide gleichauf. Der Abstand zwischen bester und schwächster Art beträgt je Bahn etwa 40 %, im Flugrennen mehr als das Doppelte. Ein Test hält fest, dass keine Art auf allen Bahnen vorn ist.

Grenzen: Der simulierte Spieler spielt das Minispiel als Zufallszahl; ob das Zielschießen für Menschen attraktiver ist, zeigt erst der Spieltest mit dem Minispiel.

## Anschauliche Wertung (ADR 0021, 2026-11-15)

Rennen und Zielschießen werten seit [ADR 0021](entscheidungen/0021-anschauliche-wertung.md) direkt aus dem Minispiel; die Schau behält den Korridor, jetzt breiter. Gemessen mit `node packages/kern/werkzeuge/langzeit-probe.ts --alle --seeds 12 --jahre 15 --knapp` auf dem Rechenserver, „vorher“ am Stand vor der Änderung (`8e4651c`), „nachher“ an `e5fe79a`. Der simulierte Spieler bleibt bei seinem p; in Rennen und Zielschießen legt es jetzt sein Ergebnis zwischen die Bezugsläufe seines Drachen (wie bei Gegnern und Personal). Die Profile: zucht- bzw. bindungsorientiert mit p ≈ 0,3 / 0,55 / 0,85.

| Kennzahl | vorher (zucht 0,3 / 0,55 / 0,85 · bindung 0,3 / 0,55 / 0,85) | nachher |
|---|---|---|
| Dorf-Siegquote Jahre 1–2 (Ziel 30–40 %) | 36 / 42 / 47 · 33 / 40 / 45 % | 33 / 36 / 43 · 31 / 36 / 39 % |
| Siegquote Jahre 11–15 | 53 / 61 / 59 · 51 / 55 / 59 % | 53 / 62 / 61 · 45 / 54 / 50 % |
| Preisgeld und Ehrung je Jahr, Jahre 3–15 | 5494 / 6458 / 6916 · 4293 / 4816 / 5311 | 4852 / 5919 / 6119 · 3682 / 4214 / 4217 |
| erstes Regional-Podest (Jahr, Median) | 3 / 3 / 2,5 · 3 / 2,5 / 2 | 3,5 / 3 / 3 · 4 / 3 / 3 |
| erstes Königlich-Podest (Jahr, Median) | 10 / 11 / 9,5 · 8 / 7 / 7 | 12 / 10 / 10 · 11 / 12 / 9 |
| Podest Rennen Dorf / Regional | 91–97 % / 66–93 % | 90–96 % / 56–93 % |
| Podest Schau Dorf / Regional | 94–97 % / 75–95 % | 92–94 % / 64–96 % |
| Podest Zielschießen Dorf / Regional | 85–97 % / 64–94 % | 22–80 % / 11–66 % |

**Befund:**

- Die Siegquote der Dorfliga bleibt im Ziel, im Mittel 3–5 Punkte niedriger; das Preisgeld liegt 10–20 % tiefer, die Königliche Liga kommt ein bis drei Jahre später.
- Das Rennen verhält sich fast wie vorher. Die Schau hängt durch den breiteren Korridor etwas mehr am Spiel, in der Regionalliga bei schwachem Spiel spürbar (64 statt 75 %).
- **Das Zielschießen hängt jetzt stark am Können**: Mit schwachem Spiel (p ≈ 0,3) kommt man selten aufs Podest, mit gutem (0,85) meist. So war es gewollt; die Feinabstimmung (Gegner, Punkte je Schuss) macht der Auftraggeber mit Spieltests ([Beobachtungen](beobachtungen/wettbewerbe.md)).
- Grenze: Der simulierte Spieler spielt das Minispiel weiter als Zahl. Ein echter Spieler mit „mittlerem“ Können trifft die typische Zeit seines Drachen (Test in `packages/kern/test/spiel/wertung.test.ts`); im Zielschießen ist der Abstand zwischen Mensch und Simulation unbekannt.

## Trainingsplatz und Meistertechniken (2026-11-15)

[ADR 0022](entscheidungen/0022-trainingsplatz-und-meistertechniken.md): Anlagen beschleunigen das Plantraining, Meistertechniken ändern die Handhabung im Minispiel. Gegner haben keine Techniken; die Frage war, ob die Meistertechniken die Wertung kippen. Zwei Messungen, beide lokal.

**1. Wirkung einer Meistertechnik im echten Gegnerfeld.** Für jeden Gegner aller Festtage der Jahre 1–3 (6 Seeds) wurde sein Ergebnis mit und ohne die Meistertechnik seiner Disziplin gerechnet, bei seiner eigenen Führungsgüte sowie bei p = 0,5 (Assistenz, mittleres Spiel) und p = 0,8 (gutes Spiel); die übrigen Starter blieben, wie sie waren. Gewinn in Prozent des Ergebnisses und in Plätzen je Start (Werte in `MEISTERTECHNIK`, Stand dieses Tages):

| Klasse | Gewinn (Gegner-p) Dorf / Regional / Königlich | Plätze je Start Dorf · Regional · Königlich (Gegner-p / p = 0,5 / p = 0,8) | Anteil Starts mit besserem Platz bei p = 0,8 |
|---|---|---|---|
| Schau | 1,2 / 1,5 / 1,7 % | 0,14 / 0,17 / 0,19 · 0,42 / 0,37 / 0,46 · 0,56 / 0,35 / 0,64 | 17 / 36 / 47 % |
| Flugrennen | 0,3 / 0,7 / 1,0 % | 0,03 / 0,02 / 0,05 · 0,12 / 0,07 / 0,14 · 0,21 / 0,06 / 0,30 | 5 / 12 / 25 % |
| Bodenrennen | 0,7 / 1,1 / 1,3 % | 0,23 / 0,29 / 0,38 · 0,43 / 0,36 / 0,58 · 0,61 / 0,19 / 0,75 | 25 / 35 / 43 % |
| Zielschießen | – / 1,6 / 1,3 % | 0,15 / 0,17 / 0,09 · 0,12 / 0,13 / 0,14 · 0,17 / 0,05 / 0,19 | 8 / 12 / 16 % |

Zum Vergleich: Eine Übungstechnik hebt den Basiswert um `TECHNIK.bonus`, in der Schau das Ergebnis um genau so viel, im Rennen die Zeit um gut die Hälfte davon, aber nur auf einer Strecke, Bahn oder Klasse. Eine Meistertechnik bringt etwa so viel, dafür überall in ihrer Disziplin und mehr bei gutem Spiel. In den oberen Ligen wird damit etwa jeder zweite bis vierte Start einen Platz besser; kippen kann sie die Wertung nicht, ein klar schwächerer Drache bleibt hinten. Im Flug wirkt sie am wenigsten, weil der beste Lauf vom Tempo des Schrittmachers begrenzt ist. Die Gegner erreichen im Zielschießen so selten wie vorher die volle Punktzahl (Test in `zielschiessen.test.ts`).

**2. Langzeit-Probe** `node packages/kern/werkzeuge/langzeit-probe.ts --alle --seeds 8 --jahre 12 --knapp`, lokal; „vorher“ am Stand `8df135a`, „nachher“ mit diesem Abschnitt. Der simulierte Spieler baut nachher die Anlage seiner Hauptdisziplin (Stufe 1 meist im Jahr 1–2, Stufe 2 erst im Jahr 7–11, sobald Geld und Coach da sind) und gibt dann Lehraufträge. Mit `--ohne-trainingsplatz` lässt er beides; dann gleicht die Probe „vorher“ Zahl für Zahl, der Abschnitt ändert ohne Trainingsplatz also nichts.

| Kennzahl | vorher (zucht 0,3 / 0,55 / 0,85 · bindung 0,3 / 0,55 / 0,85) | nachher |
|---|---|---|
| Dorf-Siegquote Jahre 1–2 (Ziel 30–40 %) | 31 / 35 / 43 · 32 / 38 / 42 % | 30 / 37 / 43 · 31 / 37 / 42 % |
| Siegquote Jahre 6–10 | 48 / 58 / 60 · 45 / 57 / 56 % | 48 / 57 / 56 · 46 / 53 / 58 % |
| Siegquote Regional | 40 / 55 / 63 · 22 / 41 / 59 % | 45 / 56 / 59 · 21 / 42 / 67 % |
| Siegquote Königlich | 37 / 64 / 69 · 0 / 10 / 0 % | 32 / 50 / 72 · 13 / 6 / 46 % |
| Preisgeld und Ehrung je Jahr, Jahre 3–12 | 4749 / 5449 / 6354 · 3742 / 4361 / 4330 | 4915 / 5589 / 5695 · 3801 / 4521 / 4627 |
| erstes Regional-Podest (Jahr, Median) | 3 / 3 / 3 · 3,5 / 3 / 3 | 3 / 3 / 3 · 4 / 2,5 / 3 |
| erstes Königlich-Podest (Jahr, Median; Läufe von 8) | 8 (5) / 11 (6) / 8 (7) · 10,5 (2) / 9 (2) / 7,5 (2) | 10 (6) / 8 (4) / 9,5 (6) · 8 (1) / 8,5 (2) / 7 (5) |
| Ruf 60 erreicht (Jahr, Median) | 7 / 7 / 6 · 10 / 9 / 9 | 7,5 / 7 / 7 · 8 / 8 / 7 |

**Befund:** Mit acht Seeds liegen die Unterschiede im Rauschen der Läufe (die Königsliga-Quoten der bindungsorientierten Profile beruhen auf wenigen Starts). Kein Profil gewinnt oder verliert deutlich; das Preisgeld schwankt um ± 10 %, die Dorf-Siegquote bleibt im Ziel. Die Anlage kostet am Anfang Geld, das vorher in Geräte ging, und die Meistertechnik kommt spät. Der Trainingsplatz ist damit kein Muss. Ob er sich spürbar anfühlt, zeigt der Spieltest; Stellschrauben: `MEISTERTECHNIK`, `TRAININGSANLAGE`, `LEHRAUFTRAG` ([Beobachtungen](beobachtungen/spielgefuehl-und-balancing.md)).

## Kampf im Kern (2026-11-17)

[ADR 0028](entscheidungen/0028-kampf-baenderkampf.md). Zwei Messungen, beide lokal.

**1. Kämpfe allein** (Simulation, 400 Kämpfe je Zeile, Gegner mit Führung 0,5, Werte der Arten aus `NPC_ARTWERTE`): Siege in Prozent je Pilot des eigenen Drachen.

| eigener gegen Gegner | Zufall | nach Lehrbuch | p 0,5 | p 0,8 | bestmöglich |
|---|---|---|---|---|---|
| Funkendrache – Funkendrache | 8 | 15 | 26 | 62 | 83 |
| Glutdrache – Glutdrache | 12 | 16 | 34 | 75 | 95 |
| Lindwurm – Lindwurm | 6 | 19 | 26 | 54 | 81 |
| Funkendrache – Glutdrache | 1 | 0 | 6 | 28 | 52 |
| Funkendrache – Wyvern | 2 | 7 | 10 | 14 | 15 |
| Lindwurm – Glutdrache | 21 | 49 | 66 | 91 | 100 |
| Funkendrache gegen 1,1 / 1,2 / 1,35 / 1,5 / 2-fache Werte | – | 11 / 7 / 3 / 0 / 0 | 18 / 12 / 5 / 2 / 1 | – | 51 / 32 / 22 / 10 / 2 |

Die Zahl, die dem „35 % Wertvorsprung“ des Rennens entspricht: Aus dem Nachteil gewinnt ein Gang erst mit 1,46-fachem Wert (`KAMPF.vorteil · KAMPF.patt`); über einen ganzen Kampf gewinnt der bestmögliche Pilot gegen 1,5-fache Werte noch ein Zehntel, gegen doppelte fast nie. Eine harte Garantie wie im Rennen gibt es nicht.

**2. Langzeit-Probe** `node packages/kern/werkzeuge/langzeit-probe.ts` (12 Seeds, 15 Jahre, Funkendrachen-Gestüt, bindungsorientiert, p ≈ 0,55), dazu `--art glutdrache` und `--art lindwurm` (6 Seeds, 10 Jahre).

- **Ohne Kampf** (`--ohne-kampf`) ist die Ausgabe gegenüber `main` (`0b900df`) byte-gleich, auch mit Glutgrunds Wechsel zum Kampf. Dafür mittelt der Erfahrungsaufschlag des Händlers über die drei erfahrensten Disziplinen (`MARKT.erfahrungsDisziplinen`); sonst hätte die vierte Disziplin jeden Drachen ohne Kampferfahrung billiger gemacht (1 Gold Unterschied in späten Jahren).
- **Mit Kampf, Funkendrachen:** Der Spieler nennt wenige Kämpfe (160 Starts in 12 × 15 Jahren; die Einschätzung sagt für Funkendrachen selten „Podest“), gewinnt ein Drittel, kommt in 70–78 % aufs Podest. Preisgeld aus Kämpfen 1703 je Lauf (Schau 44975, Rennen 7855, Zielschießen 1890). Preisgeld und Ehrung je Jahr 4328 statt 4192 (+3 %); erstes Königlich-Podest in 7 von 12 Läufen statt 2 (Median Jahr 9 statt 8,5); Ruf 60 im Median in Jahr 9 statt 10. Minispiele je Jahr unverändert 8.
- **Glutdrachen-Gestüt:** Kampf ist nach der Schau die zweite Einnahme (7803 je Lauf gegen Schau 26643, Zielschießen 2208, Rennen 268), Podest 87 / 82 / 89 % in Dorf / Regional / Königlich, Siege 40 %, Ruf aus Kämpfen 7 je Lauf.
- **Lindwurm-Gestüt:** Kampf 2935 je Lauf (Bodenrennen 20435, Schau 18398), Podest 93 / 78 / 50 %, Siege 35 %.
- **Blessuren:** 0,02 je Jahr (Funkendrachen), 0,03 (Lindwurm), 0,08 (Glutdrache); Festtage mit geschontem Stammstarter 0,01 / 0,02 / 0,05 je Jahr.

**Befund:** Der Kampf verschiebt die Leiter kaum, er gibt Glut- und Lindwurm-Gestüten eine zweite Einnahme. Funkendrachen-Gründer sind keine Kämpfer. Blessuren sind so selten, dass sie kaum auffallen. Stellschrauben nach dem Spieltest: `KAMPF.vorteil`, `ANSAGE`, `NPC_FELD[liga].kampf`, `BLESSUR`.

## Kampfliga (2026-11-17)

[ADR 0033](entscheidungen/0033-kampfliga.md). Alles lokal gemessen.

**1. Unentschieden** (`node packages/kern/werkzeuge/kampf-abstimmung.ts --liga --kreuz`, 60 Seeds je Ringregel, Gegnerführung 0,6): Sieg / Unentschieden / Niederlage nach Bändern am Ende, in %, je Pilot des eigenen Drachen. Gleich viele Bänder kommen in **4,7 %** aller 18 000 Kämpfe vor (Spiegelkämpfe bei Führung 0,3, 0,6 und 0,9: je 6,2 %); damit bleibt es beim Unentschieden (Richterspruch erst ab einem Viertel). Ohne `--liga` ist die Ausgabe byte-gleich zu `main`: Das Minispiel ist unverändert.

| Paarung | Zufall | sauber | aufmerksam | ideal | Gänge | ohne Band |
|---|---|---|---|---|---|---|
| glutdrache gegen glutdrache  | 18/13/69 | 31/12/57 |  68/9/23 |   98/2/0 | 6.0 | 2.3 |
| wyvern gegen wyvern          |  14/9/77 |  18/4/78 | 38/16/46 |   98/2/0 | 5.6 | 2.2 |
| funkendrache gegen funkendrache |  16/7/77 |  24/5/71 | 59/11/30 |   98/2/0 | 5.6 | 2.4 |
| lindwurm gegen lindwurm      |  16/8/76 |  46/2/52 |  76/3/21 |  100/0/0 | 5.0 | 1.4 |
| himmelsdrache gegen himmelsdrache | 26/11/63 |  55/6/39 |   92/1/7 |   98/1/1 | 4.7 | 1.4 |
| alle Spiegelkämpfe           | 18/10/72 |  35/6/59 |  67/8/25 |   98/1/1 | 5.4 | 1.9 |
| Glutdrache gegen 1,35-fachen |  0/0/100 |   3/0/97 |   3/0/97 |   5/1/94 | 4.1 | 0.6 |
| Wyvern gegen 1,35-fachen     |  0/0/100 |  0/0/100 |   3/1/96 |  19/7/74 | 4.2 | 0.8 |
| glutdrache gegen wyvern      |  73/5/22 |  83/2/15 |   99/0/1 |  100/0/0 | 3.4 | 0.3 |
| glutdrache gegen funkendrache |  79/12/9 |  87/2/11 |  100/0/0 |  100/0/0 | 3.7 | 0.7 |
| glutdrache gegen lindwurm    | 27/11/62 |  42/3/55 |  74/2/24 |   99/1/0 | 4.7 | 0.8 |
| glutdrache gegen himmelsdrache |   88/5/7 |  88/2/10 |   97/2/1 |  100/0/0 | 3.4 | 0.2 |
| wyvern gegen glutdrache      |   1/1/98 |   0/1/99 |  8/12/80 |  32/6/62 | 5.4 | 2.3 |
| wyvern gegen funkendrache    |  21/9/70 |  22/4/74 | 49/14/37 |   98/2/0 | 5.9 | 2.8 |
| wyvern gegen lindwurm        |   1/2/97 |   3/0/97 |  10/3/87 | 72/16/12 | 4.8 | 1.4 |
| wyvern gegen himmelsdrache   |  11/3/86 |  18/6/76 | 49/15/36 |   93/0/7 | 5.9 | 2.9 |
| funkendrache gegen glutdrache |   0/1/99 |  0/0/100 |   3/4/93 | 17/13/70 | 4.7 | 1.6 |
| funkendrache gegen wyvern    |  12/9/79 |  24/2/74 |  52/8/40 |   98/2/0 | 5.4 | 1.8 |
| funkendrache gegen lindwurm  |  0/0/100 |   1/0/99 |   3/4/93 | 48/18/34 | 5.1 | 2.0 |
| funkendrache gegen himmelsdrache |   9/2/89 |  10/8/82 |  51/9/40 |   93/1/6 | 6.0 | 3.5 |
| lindwurm gegen glutdrache    |  12/5/83 |  46/0/54 |  74/3/23 |   97/1/2 | 4.7 | 0.9 |
| lindwurm gegen wyvern        |  57/9/34 |  63/3/34 |   95/2/3 |   98/1/1 | 4.3 | 1.4 |
| lindwurm gegen funkendrache  |  78/6/16 |  78/2/20 |   97/0/3 |   99/0/1 | 3.8 | 0.7 |
| lindwurm gegen himmelsdrache |  71/5/24 |  79/5/16 |   97/2/1 |  100/0/0 | 3.5 | 0.3 |
| himmelsdrache gegen glutdrache |   0/1/99 |  0/0/100 |   8/7/85 |   8/9/83 | 4.7 | 1.5 |
| himmelsdrache gegen wyvern   |  42/7/51 |  48/4/48 |   90/2/8 |   96/1/3 | 4.6 | 1.5 |
| himmelsdrache gegen funkendrache |  49/8/43 |  68/6/26 |   90/2/8 |  100/0/0 | 3.8 | 0.6 |
| himmelsdrache gegen lindwurm |  0/0/100 |  0/0/100 |   3/8/89 | 34/31/35 | 5.0 | 1.6 |

**2. Langzeit-Probe** (Ausgangswert auf `main` mit derselben Probe, ergänzt nur um das Zählen der Kampf-Ehrung; Funkendrachen 12 Seeds × 15 Jahre, `--art glutdrache` und `--art lindwurm` je 6 × 10; bindungsorientiert, p ≈ 0,55):

- **Ohne Kampf** (`--ohne-kampf`) byte-gleich zu `main`.
- **Ertrag des Kampfs je Jahr** (Preisgeld bzw. Siegprämien der Kämpfe plus Ehrung der Kampftabelle; in Klammern abzüglich Startgebühren): Funkendrachen 160 (132) → 384 (251), Glutdrachen 1358 (1158) → 866 (639), Lindwurm 639 (505) → 844 (598); Mittel 719 → 698. Siegprämie dafür Dorf 70, Regional 120, Königlich 180 (`KAMPFLIGA.siegpraemie`). Je Art lässt sich der alte Ertrag mit Prämien allein nicht treffen: Glut- und Lindwurm-Gestüte gewinnen in der Liga fast gleich viele Kämpfe in denselben Ligen (Siege je Jahr Dorf / Regional 5,5 / 2,6 bzw. 5,3 / 2,3), hatten vorher aber sehr verschiedene Erträge.
- **Kämpfe und Minispiele:** Kämpfe je Jahr 0,9 / 6,5 / 3,5 → 6,1 / 9,7 / 10,2; Minispiele je Jahr 8 → 13,1 / 14,8 / 14,9 (Ligakampf zusätzlich selbst).
- **Tabelle:** Siege in % der Ligakämpfe 65 / 83 / 75; Unentschieden 0,3–0,5 je Jahr; bester Tabellenplatz am Jahresende im Median 4 / 2 / 2; Ligapokale je Lauf 1 / 3,5 / 4.
- **Gesamt** (Preisgeld und Ehrung je Jahr, Jahre 3–15): Funkendrachen 4420 → 4911, Glutdrachen 3488 → 3951, Lindwurm 4667 → 4375. Der Spieler nennt Favoriten zuerst für den Ligakampf; Lindwurm-Gestüte verlieren dadurch Bodenrennen (26593 → 10595 je Lauf), Funkendrachen Flugrennen (19548 → 8988), die Schau gewinnt.
- **Blessuren** je Jahr 0,21 / 0,12 / 0,25 (vorher 0,03 / 0,07 / 0,02), weil mehr gekämpft wird.

**Befund:** Die Liga verteilt den Ertrag des Kampfs breiter: Wer kämpfen kann, kämpft jetzt an jedem Spieltag. Stellschrauben: `KAMPFLIGA.siegpraemie`, `KAMPFLIGA.praemie`, `JAHRESWERTUNG.ehrung`; im Spieltest, ob 13–15 Minispiele im Jahr zu viel sind.


## Phase-6-Balancing-Runde (2026-11-28)

Freigegeben vom Auftraggeber am 2026-11-28: Arten-Preisgeld-Spreizung, Gründungsmarkt vs. klassischer Start sowie Himmelsdrache im Spiegelkampf und Kampf-Finten/Bezugspilot (`daten/wettbewerb.ts`, `daten/gruendung.ts`, `daten/minispiele.ts`, `minispiele/kampf.ts`).

**Änderungen:**
- `NPC_FELD.regional.rennen.mittel` `1.05 → 1.13`, `NPC_FELD.koeniglich.rennen.mittel` `1.18 → 1.26`
- `KAMPFLIGA.siegpraemie` `{ dorf: 70, regional: 120, koeniglich: 180 } → { dorf: 60, regional: 140, koeniglich: 240 }`
- `GRUENDUNGSMARKT.freibetrag` `40 → 25`
- `KAMPF.aggression` `0.3 → 0.36`; `ANSAGE` (`fehlalarm` `0.05 → 0.06`, `tarnung` `0.1 → 0.12`, `verrat.grund` `0.6 → 0.58`); `finteChance` reagiert jetzt auch auf gewonnene Gänge des Spielers; `absichtNachAnsage` nutzt neutrale `ANSAGE`-Mittelwerte statt der versteckten Gegner-Neigungen.

**1. Arten-Vergleich** (`langzeit-probe.ts --alle --profile bindung:0.55 --seeds 6 --jahre 10 --knapp`, Preisgeld + Ehrung je Jahr, Jahre 3–10):

| Art | Preisgeld/Jahr vorher | Preisgeld/Jahr nachher | Dorf-Siegquote J. 1–2 | 1. Regional-Podest | Kampf-Ertrag/Jahr |
|---|---:|---:|---:|---:|---:|
| Wyvern | 6.475 | **5.259** | 55 % | J. 2,5 (Königlich J. 9) | 532 |
| Lindwurm | 5.302 | **4.923** | 53 % | J. 3,5 ✓ | 1.068 |
| Funkendrache | 4.331 | **4.522** | 36 % ✓ | J. 4,5 ✓ | 233 |
| Glutdrache | 3.534 | **4.187** | 42 % ✓ | J. 4,0 ✓ | 1.130 |
| Himmelsdrache | 4.401 | **4.062** | 38 % ✓ | J. 3,5 ✓ | 481 |

Gesamt-Spreizung (höchste / niedrigste Art): **1,83× → 1,29×**.

**2. Gründungsmarkt vs. klassischer Start** (6 Seeds, 5 Jahre, `bindung:0.55`):
- Klassisch: Dorf-Siegquote **36 % ✓**, Regional-Podest J. 3,5, **3.861 Gold/Jahr**
- Gründungsmarkt Schwer: Dorf-Siegquote 49 % → **38 % ✓**, Regional-Podest J. 2 → **J. 3**, **3.508 Gold/Jahr** (jetzt unter klassisch)
- Gründungsmarkt Normal: Dorf-Siegquote 54–56 % → **48 %**, **4.566 Gold/Jahr**

**3. Kampf-Spiegelkämpfe** (`kampf-abstimmung.ts`, 60 Seeds/Ringregel, Gegner `fuehrung = 0.6`):
- Himmelsdrache: `aufmerksam` **92 % → 83 %** (`sauber` 57 → 46 %, Gänge 4,7 → 5,1, ohne Band 1,4 → 2,0). Alle fünf Arten liegen im Zielband 35–85 %; die Sonder-Ausnahme `ENG` in `kampf.test.ts` wurde entfernt.
- Alle Spiegelkämpfe: Zufall 21 % | sauber 34 % | aufmerksam 67 % | ideal 98 % (ohne Kenntnis versteckter Gegner-Zufallszahlen).

## Training getrennt vom Futter (ADR 0039, 2026-12-04)

Langzeit-Probe auf dem Rechenserver, je Profil 24 Seeds über 15 Jahre: Stand vor B5 (Training im Futterplan) gegen
den neuen Stand (Training am Drachen, ab Werk aus, jede Disziplin erst mit ihrer Anlage).

- Kein messbarer Ausschlag: Siegquoten je Phase weichen um höchstens 2–3 Punkte ab, in beide Richtungen; Ruf 25/60/100,
  erste Podeste je Liga, Preisgeld und Geld liegen im Rauschen der Seeds.
- Grund: Der simulierte Spieler baut seine erste Anlage in beiden Ständen im ersten Jahr (Median Jahr 1) und
  trainierte schon vorher gezielt. Die Änderung trifft vor allem menschliche Spieler, die bisher am Trog nie einen
  Trainingsplan wählten.
- Offen: Ob ein Spieler, der die Anlage später baut, im ersten Jahr spürbar zurückfällt, zeigt erst der Spieltest.

## Jeden Start selbst führen (ADR 0068, 2026-12-29)

`langzeit-probe.ts --alle --seeds 12 --jahre 15 --knapp`, ohne und mit `--alles-selbst`: ein maßvoller Spieler (je Festtag ein Start im Feld und ein Kampf selbst, wie vor ADR 0068) gegen einen, der jeden Start selbst führt. Je Zelle maßvoll → alles selbst.

| Kennzahl | zucht 0,3 | zucht 0,55 | zucht 0,85 | bindung 0,3 | bindung 0,55 | bindung 0,85 |
|---|---|---|---|---|---|---|
| Minispiele je Jahr | 13 → 28 | 14 → 30 | 14 → 30 | 14 → 29 | 14 → 30 | 14 → 31 |
| Preisgeld + Ehrung je Jahr (Jahre 3–15) | 5621 → 3968 | 7549 → 6698 | 8632 → 8348 | 4156 → 3502 | 5713 → 5354 | 6721 → 7135 |
| erstes Seelenband eines Gründers (Woche) | 56 → 52 | 58 → 48 | 60 → 53 | 46 → 38 | 44 → 35 | 44 → 35 |

- **Kein Zwang, alles selbst zu spielen:** Schwache und mittlere Spieler verdienen mit Personal mehr, geübte etwa gleich viel (−3 % und +6 %).
- **Coaches:** Wer alles selbst führt, stellt in der Probe nie einen ein, denn der simulierte Spieler richtet sich nach seinen Personal-Starts. Ihm fehlen damit Lehraufträge und Anlagen der Stufe 2; ein Teil des Unterschieds im Preisgeld kommt daher.
- **Bindung:** Das erste Seelenband kommt 4–10 Wochen früher, weil mehr Drachen je Festtag selbst geführt werden.
- Offen für den Spieltest: ob bis zu 30 Minispiele im Jahr ermüden und ob sich ein Coach auch für Selbstführer lohnt.
