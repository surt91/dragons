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
