# 0030 – Arbeitswand im Kontor: Pinnwand und Aktenschrank statt Trophäenschrank

- Status: angenommen (alle Wahlen unter „Vorläufig, abzunehmen“ vom Auftraggeber am 2026-12-07 abgenommen; was spätere ADRs ändern, gilt dort. Vorher: Richtung vom Auftraggeber am 2026-11-17 angenommen; Wahlen unter „Vorläufig, abzunehmen“ warten auf ihn)
- Datum: 2026-11-17
- Ändert: [ADR 0023](0023-trophaeenzimmer-im-kern.md) und [ADR 0026](0026-trophaeenzimmer-abschnitte-ehrenplaetze.md) (kein Blick auf den Pokalschrank im Kontor, keine kleine Bildfassung der Trophäen), [ADR 0027](0027-rivalen-mit-gesichtern.md) (Dossier im Aktenschrank statt Reiter im Bücherregal)
- Betrifft: [Raumansichten](../oberflaeche/raumansichten.md), [Trophäenzimmer](../systeme/trophaeenzimmer.md), [Räume und Bilder](../grafik/bildlisten-trophaeenzimmer-kontor.md#bildliste-kontor-mit-arbeitswand-adr-0030), Block „Markt und Aufträge“ der [Roadmap](../roadmap.md)

## Kontext

Die Trophäen standen zweimal: im Schrank des Kontors (ein „Blick“ auf den Pokalschrank, mit eigener kleiner Bildfassung) und im Trophäenzimmer. Der Auftraggeber (2026-11-17): „Ich denke wir sollten die aus dem Kontor entfernen, oder? Logisch können sie nur an einer Stelle stehen. Dann kann ggf. der Bautisch weiter nach links wandern.“

Für die frei werdende Stelle lagen eine Galerie mit Porträts der Rivalen und ein Auftragsbrett nahe. Beides passte ihm nicht: „Ich finde es komisch, Bilder der eigenen Rivalen aufzuhängen. Ich könnte mir aber vorstellen, dass ein Dossier über die Rivalen irgendwo vorkommt. Entweder als Aktenordner, der irgendwo liegt oder steht oder als Aktenschrank.“ – „Das Auftragsbrett scheint mir auch komisch in meinem eigenen Kontor zu sein. … Das dürfte in der Stadt besser aufgehoben sein. Möglicherweise gibt es auch persönliche Aufträge, die per Brief kommen. Oder durch ein Gerücht. Vielleicht wäre eine Pinnwand etwas, wo man einen Überblick über Hinweise und angenomme Aufträge bekommt.“ Den daraus entwickelten Vorschlag (Aktenschrank unten, Pinnwand darüber an der Stelle des Schranks; wenige Zettel im Raum; Rivalen als Zeitungsausschnitte statt Porträts; Dossiers im Aktenschrank) hat er angenommen: „Bei einem Klick auf die Pinnwand kann sich ja eine detaillierte Übersicht öffnen.“

## Entscheidung

1. **Trophäen nur im Trophäenzimmer.** Der Schrank im Kontor zeigt keine Stücke mehr. Die kleine Bildfassung `kontor/trophaee-*` (In-situ-Bilder, `TROPHAEEN_FASSUNG`) entfällt samt Aufträgen; `trophaeenBild(t)` kennt nur noch die Einzelbilder des Trophäenzimmers (die Urkunde ist flach und hat keines). Truhe und Fenster zeigen das Einzelbild verkleinert, wie schon zuvor. Das alte Feld `wettbewerb.ausgestellt` wird weiter nur gelesen.
2. **Arbeitswand** an der Stelle des Schranks: oben die **Pinnwand**, darunter der **Aktenschrank**. Geometrie an einer Stelle (`ARBEITSWAND` in `raeume/daten/kontor.ts` = `KONTOR_ARBEITSWAND` in `werkzeuge/raeume/layout.py`, Test gleicht ab). Bis das Kontor neu gemalt ist, deckt eine erkennbare Platzhalter-Skizze (`kontor/arbeitswand`) den gemalten Schrank ab.
3. **Pinnwand als reine Abfrage** `pinnwand(stand)` im Kern: Einträge mit Art, Gruppe, Zettelform, Dringlichkeit, Text und Ziel; je Art genau eine Quelle (vollständige Tabelle). Im Raum hängen die ersten `PINNWAND.imRaum` nach Dringlichkeit als Zettel in drei Formen (Notizzettel, Zeitungsausschnitt, Brief), ohne lesbaren Text; ein neuer Zettel trägt eine rote Nadel. Ein Klick öffnet die **Übersicht** in Gruppen (Aufträge, Hinweise, Unterwegs, Nächster Festtag, Laufendes, Aus der Zeitung); jede Zeile führt zur Quelle, Schließen zurück. Gruppen ohne Einträge erscheinen nicht.
4. **Aufträge** sind eine Anschlussstelle (Art `auftrag` ohne Quelle). Die Richtung des Auftraggebers für den Block „Markt und Aufträge“: Aufträge hängen öffentlich in der Stadt aus, kommen persönlich per Brief oder über Gerüchte; angenommene stehen an der Pinnwand. Gebaut ist davon nichts.
5. **Zeitungsausschnitte** zu Rivalen, denen das Gestüt begegnet ist: Sieg eines Aushängeschilds in einer Veranstaltung (aus der eigenen Rangliste, sonst aus dem Gegnerfeld allein), sein Abschied nach dem letzten Festtag, die Vorstellung des Nachfolgers zu Jahresbeginn. Sie hängen `PINNWAND.ausschnittWochen` lang und führen ins Dossier. Abgeleitet, ohne Zufallszug.
6. **Aktenschrank mit Dossiers.** Je Rivale, dem das Gestüt begegnet ist (`rivaleBegegnet`, dieselbe Regel wie für Abschieds- und Vorstellungsbriefe), eine Akte; die frühere Rivalen-Karte ist das Dossier (Fensterart `rivale`). Der Reiter „Rivalen“ im Bücherregal entfällt; Rangliste, Anschlagbrett, Brief, Jahreswertung und Menü führen zum Dossier, aber nur, wenn es eine Akte gibt. Weitere Schubladen (Kunden, Halter) wären weitere Abschnitte im Fenster.
7. **Gespeichert** wird nur, was die Übersicht zuletzt gezeigt hat: optionales Feld `stand.pinnwand.gesehen` (Schlüssel → Signatur; fehlt es, ist alles neu), beim Ansehen ganz ersetzt und damit nie länger als die Pinnwand. Im Spielstand statt im Browser, weil es wie die gelesenen Seiten des Abenteuerbuchs zum Spielstand gehört (mehrere Spielstände, Laden auf einem anderen Gerät). Kein Versionssprung.

Nachweis: Die Langzeit-Probe ist vor und nach der Änderung byte-gleich (4 Seeds, 8 Jahre, alle sechs Profile, JSON und Text).

## Vorläufig, abzunehmen

| Frage | Wahl | Begründung |
|---|---|---|
| Bautisch | bleibt, wo er ist | Die Arbeitswand nimmt den Platz des Schranks ein; links vom Bautisch wird nichts frei |
| Zettel im Raum | höchstens sieben, dringendster oben links | „wenige“; der Kork fasst sieben ohne Überdeckung |
| Neu-Markierung | rote Nadel statt Messingnadel, bis die Übersicht offen war | still, ohne Zahl im Raum; die Zahl steht in der Statuszeile |
| Laufendes | Lehraufträge, Eier bis zwei Wochen vor dem Schlupf, ungelesene Bescheide des Verbands und Rückkehrbriefe | was eine Frist hat oder eine Handlung verlangt; Erschöpfung schwankt Woche für Woche und steht in Stall und Steckbrief; die Schonung nach einer Blessur (Kampf) wird eine Art mehr |
| Hinweise | Schatzsuchen (nur Gerücht oder begonnen) mit nächstem Ort und Fehlendem; bekannte, nie versuchte Expeditionen | begonnene Expeditionen stehen unter „Unterwegs“ bzw. im Abenteuerbuch |
| Dringlichkeit | Grundwert je Art plus 15 je Woche, die eine Frist (bis vier Wochen voraus) näher rückt; ein erledigter Festtag eilt nicht | `PINNWAND_ART`, `PINNWAND` |
| Zeitungsausschnitte | vier Wochen; Sieg nur einmal je Rivale und Festtag | einige Wochen, nicht flutend |
| Rivalen ohne Akte | leere Mappe „Noch nicht begegnet“ ohne Namen; Links in Rangliste, Anschlagbrett, Jahreswertung sind dann kein Knopf | man weiß, dass es mehr gibt, aber nicht wen. Weil fast jedes Feld die meisten Rivalen-Gestüte enthält, sind nach dem ersten Festtag meist alle bekannt |
| Texte | `PINNWAND_TEXTE`, `AUSSCHNITT_TEXTE`, Katalog „Pinnwand“ und „Dossier“ | Vorschläge |

## Konsequenzen

- Was an der Pinnwand hängt, folgt ganz aus dem Spiel; eine neue Art (Auftrag, Schonung) ist ein Eintrag in `PINNWAND_ART` und eine Quelle, die der Compiler verlangt.
- Das Kontor wird je Stufe neu gemalt (ohne Schrank, mit leerer Pinnwand und Aktenschrank); danach entfallen die Skizze `kontor/arbeitswand` und die Zettel-Skizzen werden durch gemalte Teile unter denselben Schlüsseln ersetzt. Die Plakette der Stapel (`kontor/plakette`, nur noch im Trophäenzimmer) wurde im alten Schrank gemalt; ein neuer Lauf braucht eine andere Vorlage.
- Mit dem Zweig `rivalen-siegel` kommt das Siegel des Rivalen ins Dossier (Stelle in `RivaleFenster.svelte` markiert).

## Nachtrag 2026-11-17: gemalt

Das Kontor ist je Stufe neu gemalt (`werkzeuge/raeume/umbau.py`: nur das Fenster um den alten Schrank bearbeitet, außerhalb gleich): Stufe 1 schlichte helle Eiche, Stufe 2 Nussbaum mit Profil und Konsolfüßen, Stufe 3 Mahagoni mit Rollverschluss über drei Schubladen; die Pinnwand ist leer. Skizze `kontor/arbeitswand` und die Zettel-Skizzen sind weg; Zettel und rote Nadel sind kleine gemalte Teile (`schaustuecke.py`), die Plakette heißt jetzt `trophaeenzimmer/plakette`. Die Nadel eines neuen Zettels sitzt über seiner gemalten Reißzwecke (`ZETTEL.<form>.nadel` aus der Herkunft, Test). Der Bautisch (Kern-x ≈ 1600–2090) steht 46 px rechts der Pinnwand; links von ihm wird nichts frei.

## Nachtrag 2026-12-26: Nächstes Ziel (vorläufig, abzunehmen)

Die Pinnwand bekommt höchstens einen Zettel mit einem langfristigen Ziel (Art `ziel`, eigene Gruppe „Nächstes Ziel“; G8 im [Game-Design-Review](../reviews/2026-12-26-game-design-review.md)). Kandidaten sind die nächste Liga, ein Farbschlag nach dem Wissen des Spielers und der Weg zum Ehrengast ([ADR 0047](0047-ehrengast-der-koeniglichen-liga.md)). Es hängt das begonnene Ziel mit dem größten erfüllten Anteil; Schwellen und Reihenfolge stehen in `ZIEL_AB` und `ZIEL_ARTEN`. Vor dem ersten Start hängt kein Liga-Ziel, damit die Einführung ruhig bleibt. Ein anmeldbarer Farbschlag steht zurück, solange noch eine Liga offen ist (Auftraggeber 2026-12-26) oder ein anderer Farbschlag in Arbeit ist; sonst hinge er, bis er angemeldet ist, auch wenn der Spieler ihn nicht will.

Der Zettel eilt am wenigsten von allen und verdrängt deshalb nichts im Raum. Er gilt nur als neu, wenn das Ziel wechselt, nicht bei jedem Rufpunkt. Bewusst nicht: Zielliste, Belohnung, selbst angeheftete Ziele, neues Feld im Spielstand.
