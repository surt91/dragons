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
