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
