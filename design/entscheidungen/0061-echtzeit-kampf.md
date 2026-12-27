# 0061 – Echtzeit-Kampf mit Lebensleiste

- Status: angenommen (Auftraggeber 2026-12-27); Prototyp gebaut, Einbau erst nach dem Probespiel des Auftraggebers
- Datum: 2026-12-27
- Ersetzt mit dem Einbau: die rundenweise Kampfart `ko` aus [ADR 0036](0036-ko-kampf-lebenspunkte.md); der Bänderkampf ([ADR 0028](0028-kampf-baenderkampf.md)) bleibt

## Kontext

Bänder- und K.-o.-Kampf spielen sich gleich. Der Auftraggeber möchte den Kampf mit Lebensleiste in Echtzeit: Angriffe brauchen Zeit, Abwehr wirkt sofort, gleichzeitige Angriffe treffen beide. Ausführlich mit Regeln und Startwerten: [Konzept](../vorschlaege/echtzeit-kampf.md).

## Entscheidung

1. Echtzeit **ersetzt** den rundenweisen K.-o.-Kampf in Turnier, Kampfproben und Übungskampf. Gegen Zeitdruck helfen Kampftempo und Assistenzmodus.
2. **Reflexe** sind aus Wendigkeit und Gelassenheit abgeleitet, kein neues Attribut mit Genen.
3. Ohne genug Kraft ist ein **Angriff gesperrt**; Abwehr geht immer, dann schwächer.
4. **Finten** sind ein Abbruch des Anlaufs, dem der echte Angriff folgt (das Umschwenken auf den anderen Angriff war im Probespiel zu schwer); der Spieler täuscht, indem er im eigenen Anlauf eine Abwehrtaste drückt. Das **Ruhige Auge** ist eine Zeitlupe auf Knopfdruck, **Mut** bestimmt bei wenig Lebenspunkten, wie schnell sich die Kraft füllt. Der Ring über dem Angreifer gehört fest zum Spiel.
5. Es kommt **nach 1.0**, auf dem Zweig `post-1.0/echtzeit-kampf`.

## Stand des Prototyps

- Kern: `minispiele/echtzeitkampf.ts` (feste Schritte, Piloten, Nachspielen aus Kommandos mit Schrittnummer), Zahlen in `KAMPF_ECHTZEIT`.
- App: `minispiele/kampf/echtzeit/`, spielbar unter `#/minispiele?prototyp=echtzeit`.
- Es fehlen Ton, Zweispieler und die Wertung.

## Konsequenzen

- Kern und App hängen nicht an der Bildrate; das Ergebnis lässt sich nachrechnen.
- Bis zum Einbau stehen zwei Regelwerke für den Kampf mit Lebensleiste nebeneinander. Fällt der Prototyp durch, wird der Zweig verworfen.
- Schwierigkeit der Proben und Rangfolge der Arten müssen abgestimmt werden. Kontern darf eine starke Strategie sein (Auftraggeber 2026-12-27).
