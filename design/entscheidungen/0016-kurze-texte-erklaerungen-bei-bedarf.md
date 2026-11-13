# 0016 – Kurze Texte, Erklärungen bei Bedarf

- Status: angenommen (Anforderung des Auftraggebers vom 2026-11-11; die Ausgestaltung wird im Spieltest bestätigt)
- Datum: 2026-11-11
- Ausgearbeitet in: [Texte und Hilfen](../oberflaeche/texte-und-hilfen.md) · Ergänzt: [ADR 0008](0008-begehbares-gestuet-raumansichten.md) (moderne Bedienbarkeit)

## Kontext

Beim ersten Anspielen des Langzeit-Slice stellt der Auftraggeber fest: Die Texte sind oft lang und kompliziert bis unverständlich. Erklärungen stehen dauerhaft in den Fenstern, auch wenn man sie längst kennt. Gewünscht sind kurze Texte, Erklärungen nur bei Bedarf über ein einheitliches Mittel wie ein Info-Zeichen, und für 1.0 ein optionales Tutorial.

Mit dem Langzeit-Slice kamen viele neue Begriffe ins Spiel (Halt, Schwerpunkt, Festtag, Standardtreue, Rückdeckung). Jedes Fenster erklärte sie für sich, mit eigenen Worten.

## Entscheidung

1. **Fünf Arten von Text mit festen Regeln:** Beschriftung, Handlung, Zustand, Erklärung und Erzählung. Beschriftungen und Handlungen haben höchstens drei Wörter, ein Zustand ist ein Satz.
2. **Erklärungen stehen nie dauerhaft im Bild.** Sie liegen hinter einem **Info-Zeichen**, einem kleinen „i“ im Kreis, das überall gleich aussieht und sich gleich bedienen lässt: Klick, Tippen, Eingabetaste oder Zeigen öffnen einen Erklärzettel mit höchstens drei kurzen Sätzen.
3. **Ein Katalog, ein Eintrag je Begriff.** Dieselbe Sache wird überall mit denselben Worten erklärt. Alle Einträge stehen zusammen in einem **Handbuch** im Kontor und im Menü.
4. **Briefe und Szenen dürfen erzählen**, bleiben aber kurz und enthalten keine Regeln. Folgen für das Spiel stehen als eigene Zeile darunter.
5. **Ein Wort je Sache:** Die festen Begriffe stehen in [Texte und Hilfen](../oberflaeche/texte-und-hilfen.md#feste-begriffe).
6. **Ein Test prüft die Regeln** (Längen, vorhandene Einträge), damit die Texte nicht wieder verwildern.
7. **Für 1.0 ein optionales Tutorial** als Lehrjahr, das durch alle wichtigen Funktionen führt und dieselben Erklärungen nutzt.

Die Statuszeile bleibt: Sie sagt beim Zeigen, was ein Klick tut. Das Info-Zeichen sagt, was etwas bedeutet.

## Erwogene Alternativen

- **Reine Tooltips beim Zeigen:** Man findet sie nicht, und mit Tastatur oder Touch erreicht man sie nicht.
- **Unterstrichene Begriffe im Fließtext:** ein zweites Mittel neben dem Info-Zeichen; zwei Mittel sind nicht mehr einheitlich.
- **Erklärungen ein- und ausklappbar im Fenster:** Sie bleiben Teil des Fensters und machen es wieder lang.
- **Alles ins Tutorial verlagern:** Wer später etwas nachschlagen will, findet es nicht mehr.

## Konsequenzen

- Positiv: Fenster werden kürzer; neue Spieler können nachfragen, erfahrene werden nicht aufgehalten.
- Positiv: Der Katalog ist die Grundlage für Handbuch und Tutorial; Texte entstehen nur einmal.
- **Aufwand:** Alle Fenster und alle Spieltexte in App und Kern werden überarbeitet. Erklärende Absätze und Info-Kästen entfallen.
- **Definition of Done:** Ein neues Fenster ist erst fertig, wenn seine Texte den Regeln folgen und seine Begriffe im Katalog stehen.
- **Risiko:** Zu viele Info-Zeichen machen das Bild unruhig. Sie stehen deshalb nur bei Begriffen des Spiels und je Fenster nur beim ersten Vorkommen.

## Nachtrag 2026-11-13: Ton der Briefe

Der Auftraggeber hat den Ton der Briefe festgelegt. Sehr offizielle Briefe siezen und sind gehoben formuliert. Das sind Urkunden, Ehrungen und Bescheide des Verbands. Alltägliche Post duzt: Einladungen, Briefe der Halter, Berichte des Stallburschen und Bindungsmomente. In Briefen steht nie Umgangssprache. Die Oberfläche duzt weiter. Der Ton hängt an der Briefart und steht an einer Stelle im Kern. Ein Test prüft Anrede und Wortwahl. Einzelheiten stehen in [Texte und Hilfen](../oberflaeche/texte-und-hilfen.md#ton-der-briefe).
