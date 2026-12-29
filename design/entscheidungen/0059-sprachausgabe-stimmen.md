# 0059 – Sprachausgabe: feste Aufnahmen mit Qwen3-TTS, eine Stimme je Figur

- Status: angenommen (Auftraggeber am 2026-12-26 und 2026-12-27), eingebaut vor 1.0, abgenommen am 2026-12-28
- Datum: 2026-12-27
- Betrifft: [Konzept Sprachausgabe](../vorschlaege/sprachausgabe.md), [ADR 0010](0010-kuenstler-bilder-zur-laufzeit.md) (Server zur Laufzeit), [Figurenstimmen](../oberflaeche/texte-und-hilfen.md#figurenstimmen)

## Kontext

Figuren sollen beim Anklicken sprechen, Briefe und Abenteuer sollen vorgelesen werden. Viele Texte enthalten Namen, die erst im Spiel entstehen, und der Rechenserver ist nicht immer an.

## Entscheidung

1. **Feste Aufnahmen sind die Grundlage.** Texte ohne Namen nutzen immer die mitgelieferte Aufnahme.
2. **Texte mit Namen** nutzen ebenfalls eine Aufnahme; sie sagt „dein Drache“. Es bleibt vorerst bei den Aufnahmen: Den echten Namen zur Laufzeit über den Server zu sprechen ist nur noch eine Idee (Auftraggeber am 2026-12-27; vorher Teil des Plans, [Ideen-Pool](../ideen-pool.md#vom-auftraggeber-2026-12-27)).
3. **Aufgenommen wird mit Qwen3-TTS 1.7B in der Standardeinstellung.** Der Auftraggeber hat es in den Hörproben mehrfach blind gewählt.
4. **Jede Figur hat eine eigene Stimme, die ihren Charakter zeigt:** Tempo und Stärke der Betonung sind je Figur verschieden. Die Stimmen sind aus Beschreibungen entworfen, keine echte Person wird nachgeahmt. Die gewählten Vorlagen stehen in `werkzeuge/stimmen/stimmen.json`. Sieben hat der Auftraggeber selbst ausgesucht: Lene (2026-12-28), Gräfin Adelheid, Stallbursche Jost, Drachenhändlerin Rieke, Odila vom Bergsee, Imker Bode und den Erzähler, einen tiefen „Märchenonkel“. Bei den übrigen 30 Figuren klangen ihm die Entwürfe in Stichproben passend, die Auswahl überließ er dem Agenten (2026-12-27). Der wählte nach Messwerten (Wortfehler, Tonhöhe, Lebendigkeit, Abstand zu den anderen Stimmen) und Porträt, ohne hören zu können: Fällt eine Stimme beim Aufnehmen auf, wird sie getauscht. Ebenso kamen am 2026-12-28 die 13 Briefschreiber der Lieferaufträge und Deckanfragen dazu; der Auftraggeber hat sie am 2026-12-29 abgenommen.
5. **Wörtliche Rede in Abenteuern spricht die Figur selbst,** wie im Hörspiel (Auftraggeber am 2026-12-27, an zwei Szenen gehört). Begleitsätze wie „sagt sie“ spricht der Erzähler mit: Ton und gezeigter Text bleiben gleich.
6. **Briefe und Abenteuer liest das Spiel von selbst vor,** sobald sie aufgehen (Auftraggeber am 2026-12-27; vorher war ein Knopfdruck geplant). Einen Brief liest die Person vor, die ihn unterschreibt (Auftraggeber am 2026-12-28); für Festkomitee und Hofmarschallamt spricht der Erzähler, für den Verband Frau Siegelmann. Figuren sprechen einen von drei bis fünf Sätzen, wenn man ihr Fenster öffnet; der Zufall wählt, nie zweimal hintereinander denselben (Auftraggeber am 2026-12-28). Hat eine Figur dort noch ein Anliegen (Kaspars Gesuch), sagt sie zufällig nur eines von beiden (Auftraggeber am 2026-12-28). Im Willkommensfenster nach der Gründung liest Jost seinen Brief. Der Erzähler liest auch den Schluss eines Szenarios, die Preisverleihung und die Beschreibungen von Rezepten, Fundstücken, Wandstücken und Expeditionen; Listen, Tabellen und Hilfen bleiben stumm (Auftraggeber am 2026-12-28). Wer weiterklickt, unterbricht.
7. **Stumm bleibt stumm.** Der Knopf im Fensterkopf und der Schalter „Stimmen und Vorlesen“ im Menü stellen dieselbe Einstellung um; sie gilt für alle folgenden Briefe und bleibt im Browser gespeichert (Auftraggeber am 2026-12-27). Wieder eingeschaltet, liest das Fenster von vorn.
8. **Eingebaut wird vor 1.0** (Auftraggeber am 2026-12-27; vorher nach 1.0 geplant).
9. **Ein Text kommt ganz aus einer Quelle, und Aufnahmen lassen die Anrede weg**.

## Konsequenzen

- Wer einen vorgelesenen Text ändert, muss ihn neu aufnehmen: Die Kennung ist eine Prüfsumme aus Stimme und Wortlaut, ein Test meldet fehlende und überzählige Aufnahmen. Größere Textarbeit deshalb erst abschließen, dann aufnehmen.
- Im Code zusammengesetzte Briefe (Halter, Aufträge, Verband, Urkunden) haben eine allgemeine Sprechfassung ohne Namen und Zahlen. Der Brief über den Zeitraum besteht fast nur aus Zahlen und bleibt ohne Aufnahme.
- Die Vorlagen liegen im Repo (je Figur rund 0,3 MB): Ohne sie lässt sich keine Stimme genau wiederherstellen.
- Kommt der Server-Weg doch, müssen Aufnahme und Server dasselbe Modell nutzen, sonst wechselt die Stimme. Qwen passt neben dem Bildmodell auf die Grafikkarte, wenn es zuerst geladen wird (Messung im Konzept).
- Neue Figuren brauchen Entwurf und Hörprobe; der Weg steht im Skill `sprachaufnahmen`.
- Verworfen: Namen in fertige Aufnahmen schneiden (die Satzmelodie bricht) und die Stimme des Browsers (je nach Gerät anders).
