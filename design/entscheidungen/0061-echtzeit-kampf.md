# 0061 – Echtzeit-Kampf mit Lebensleiste

- Status: angenommen (Auftraggeber 2026-12-27); umgesetzt, Spieltest vom Auftraggeber am 2026-12-27 abgenommen
- Datum: 2026-12-27
- Ersetzt: die rundenweise Kampfart `ko` aus [ADR 0036](0036-ko-kampf-lebenspunkte.md); der Bänderkampf ([ADR 0028](0028-kampf-baenderkampf.md)) bleibt

## Kontext

Bänder- und K.-o.-Kampf spielen sich gleich. Der Auftraggeber möchte den Kampf mit Lebensleiste in Echtzeit: Angriffe brauchen Zeit, Abwehr wirkt sofort, gleichzeitige Angriffe treffen beide. Ausführlich mit Regeln und Startwerten: [Konzept](../vorschlaege/echtzeit-kampf.md).

## Entscheidung

1. Echtzeit **ersetzt** den rundenweisen K.-o.-Kampf in Turnier, Kampfproben und Übungskampf. Gegen Zeitdruck helfen Kampftempo und Assistenzmodus.
2. **Reflexe** sind aus Wendigkeit und Gelassenheit abgeleitet, kein neues Attribut mit Genen.
3. Ohne genug Kraft ist ein **Angriff gesperrt**; Abwehr geht immer, dann schwächer.
4. **Finten** sind ein Abbruch des Anlaufs, dem der echte Angriff folgt (das Umschwenken auf den anderen Angriff war im Probespiel zu schwer); der Spieler täuscht, indem er im eigenen Anlauf eine Abwehrtaste drückt. Das **Ruhige Auge** ist eine Zeitlupe auf Knopfdruck, **Mut** bestimmt bei wenig Lebenspunkten, wie schnell sich die Kraft füllt. Der Ring über dem Angreifer gehört fest zum Spiel.
5. Es war für **nach 1.0** geplant; der Auftraggeber hat es nach dem Spieltest vorgezogen (2026-12-27).

## Umsetzung

- Kern: `minispiele/echtzeitkampf.ts` (feste Schritte, Piloten, Nachspielen aus Eingaben mit Schrittnummer), Zahlen in `KAMPF_ECHTZEIT`. Der rundenweise K.-o.-Zweig ist entfernt.
- App: `minispiele/kampf/echtzeit/`; `minispiele/Kampf.svelte` wählt nach der Kampfart. Kampftempo (ruhig, normal, flott) steht im Menü und vor jedem K.-o.-Kampf.
- **Zu zweit** (Übungskampf): WASD führt den linken, die Pfeiltasten den rechten Drachen; „vor“ ist für beide zum Gegner hin. Das Ruhige Auge gibt es dort nicht, und beide büßen gleich für eine Finte.
- **Töne:** Der Gegner ist schon im Anlauf zu hören, Vorstoß und Odem klingen verschieden. Der eigene Anlauf bleibt stumm.
- **Assistenzmodus:** Der Kern führt den Kampf; in einer Abenteuerprobe schlägt sich der Drache allein durch, wie bisher.

## Konsequenzen

- Kern und App hängen nicht an der Bildrate; das Ergebnis lässt sich nachrechnen.
- Die Rangfolge der Arten im Kampf ist beabsichtigt und wird nicht ausgeglichen (Auftraggeber 2026-12-27).
- Grauschwinge und der Wyvern am Steinkreis haben neue Stärken, damit die Proben etwa so schwer bleiben wie vorher (Zahlen abzunehmen).
- Kontern darf eine starke Strategie sein (Auftraggeber 2026-12-27).
