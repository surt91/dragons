# 0066 – Smartphones im Querformat

- Status: angenommen (Auftraggeber 2026-12-29, mit dem Merge; auf echten Geräten erst teilweise erprobt)
- Datum: 2026-12-28
- Betrifft: [Roadmap, nach 1.0](../roadmap.md#nach-10); baut auf [ADR 0064](0064-tablets-im-querformat.md) auf

## Kontext

Quer hat ein Smartphone genug Breite, aber nur 330 bis 410 px Höhe. Leiste, Fensterkopf und Fensterfuß liegen übereinander und brauchten davon fast alles: Im Median blieben 50 px zum Lesen.

## Entscheidung

1. **Kleinste geprüfte Fläche: 667 × 331** (sichtbar im Browser), flachste 803 × 319 (Pixel 7 Pro in Firefox), nur Querformat; ein Aufbau fürs Hochformat ist nicht geplant (Auftraggeber 2026-12-28). Hochkant deckt ein Hinweis alles zu und bittet ums Drehen (`DrehHinweis.svelte`): Der erste eigene Drache schlägt dazu einen Purzelbaum. Ein laufendes Minispiel wartet so lange.
2. **Was übereinander lag, liegt nebeneinander.** Die Leiste wird zu zwei Spalten: links die Orte, rechts Stand und „Weiter“. Dazwischen hat die Bühne die volle Höhe.
3. **Fenster decken Bühne und Orte ab**, die rechte Spalte bleibt frei. Kopf und Fuß sind je eine Zeile. Fußknöpfe, die nur schließen (`wie-kreuz`), entfallen: Das Kreuz tut dasselbe.
4. **Minispiele:** Die Steuerung steht rechts neben dem Bild unter dem Daumen. Zu zweit hat jeder sein Steuerkreuz auf seiner Seite. „Aufgeben“ liegt nur noch im Kreuz, Pause und Spickzettel zeigen nur ihr Zeichen (der Name bleibt für Vorleser).
5. **Steuerknüppel unter dem Finger** (Auftraggeber 2026-12-28), auch auf Tablets: Wer im Rennen, im K.-o.-Kampf oder beim Zielschießen den Finger ins Bild legt, bekommt dort einen durchscheinenden Umriss. Es zählt, wie weit der Finger geschoben wird, nicht wo er liegt; so verdeckt er wenig. Im Rennen steigt und sinkt der Drache damit stufenlos, im Kampf gibt jede der vier Richtungen einmal ihr Kommando, zu zweit jeder in seiner Bildhälfte. Beim Zielschießen (Auftraggeber 2026-12-29) schiebt er das Kreuz in jede Richtung, nah an der Mitte sacht, außen schnell; der andere Daumen lädt. Vor dem Start steht der Umriss blass in der Ecke. Die Knöpfe bleiben. Die Maus zieht im Rennen weiter auf die Höhe des Zeigers.
6. **Schrift im gezeichneten Bild:** Kleine Schilder wachsen auf dem Telefon mit (`lesbareGroesse`, `minispiele/schrift.ts`).
7. **Eine Abfrage:** `(hover: none) and (pointer: coarse) and (max-height: 500px)`. Gemeinsames steht in `stil/telefon.css`, was nur ein Fenster oder Spiel betrifft, am Ende seiner Stile. Für die Maus ändert sich nichts, für Tablets nur der Steuerknüppel.
8. **Vom Startbildschirm** startet das Spiel ohne Adressleiste und quer (`public/app.webmanifest`). iPhones beachten die Lage nicht. Das Symbol zeigt den Kopf eines Glutdrachen vor Pergament (Auftraggeber 2026-12-29), gezeichnet vom Spiel selbst: `packages/app/werkzeuge/symbol-aufnehmen.mjs`.

9. **Szenenbild der Ausflüge** (Auftraggeber 2026-12-28): Es steht links ganz und ungeschnitten über die Fensterhöhe; Titel, Text und Wahl teilen sich die Spalte rechts.
10. **Firefox unter Android** kopiert aus der WebGL-Leinwand oft noch das vorige Bild; Drachen erschienen in Stücken. Dort geht jede Kopie über den Arbeitsspeicher (`webgl/kopie.ts`), überall sonst bleibt der direkte Weg.
11. **Der Bildschirm bleibt an**, solange das Spiel zu sehen ist (`lib/bildschirm.ts`): Schalter in den Einstellungen, an Handys und Tablets von selbst an (Auftraggeber 2026-12-28), am Rechner aus. Browser bieten das nur über https oder localhost an; sonst ist der Schalter gesperrt und sagt es.
12. **Zu langsam heißt seltener, nicht gleich still** (`lib/bewegungstempo.ts`, gilt auf allen Geräten): Schafft das Gerät die Bilder nicht, bewegen sich die Drachen im Raum erst mit weniger Bildern und stehen nur, wenn auch das nicht reicht; später versuchen sie es wieder. Ladezeit zählt nicht. Vorher genügten drei langsame Sekunden beim Laden, und alle Drachen standen bis zum Neuladen still.
13. **Im Browser läuft das Spiel im Vollbild**, ohne die Leisten von Browser und Gerät (`lib/vollbild.ts`; Auftraggeber 2026-12-28): ab dem ersten Tippen, weil Browser es nur auf eine Berührung hin erlauben. Schalter in den Einstellungen, an Handys und Tablets von selbst an, am Rechner aus. Wer das Vollbild selbst verlässt, behält die Leisten, bis er neu lädt oder den Schalter umlegt; nach einem App-Wechsel holt das nächste Tippen es zurück. iPhones bieten es nicht an, dort hilft nur der Start vom Startbildschirm.
14. **Drachen im Raum zeichnen sparsam** (Auftraggeber 2026-12-28: Luft auch für schwächere Geräte). Gilt auf allen Geräten, außer wo genannt:
    - Hautstücke werden einmal ausgeschnitten und wiederverwendet statt in jedem Bild zugeschnitten (`figur/haut.ts`). Mit dem Hautbild als Füllmuster ginge es auch, aber Safari auf dem iPhone füllte dabei Flächen weiß. Vorgehalten wird je Maßstabsstufe von 5 % (`figur/massstab.ts`, 2026-12-29): Ein genauer Vergleich verwarf die Stücke bei jeder Neigung.
    - Kein `shadowBlur` für Haut und feste Teile in der Bewegung: Teile haben ein fertiges Schattenbild, von der Haut wird der Umriss gleich klein gemalt (`figur/schatten.ts`).
    - Teile, Teilschatten und Hautstücke einer Figur liegen auf wenigen gemeinsamen Bögen (`figur/bogen.ts`, 2026-12-29), weil Chrome auf Android jede Leinwand, aus der gezeichnet wird, je Bild einzeln öffnet. Die Kopfschichten entstehen mit den übrigen Ebenen auf denselben Atlasseiten (`figur/papierfigur.ts`).
    - Auf dichten Bildschirmen bekommen Drachen höchstens zwei Pixel je CSS-Pixel (`buehne/dichte.ts`); außerhalb des Ausschnitts wird nicht gezeichnet.
    - Die Bühne erscheint erst, wenn ihre Fläche vermessen ist: Vorher entstand jeder Drache zweimal, zuerst in falscher Größe.
15. **Das Bild geht vor** (Auftraggeber 2026-12-29): Im K.-o.-Kampf stehen die Namen neben den Balken, zu zweit die Kommandos je Seite untereinander. Im Bänderkampf liegt der Bericht auf dem unteren Bildrand, unter den Füßen der Drachen. Bindungsmoment, Bauplan und Ei zeigen das Bild neben dem Text, die Wandkarte ihre Fußknöpfe neben der Karte.
16. **Die Entwicklerseite füllt auf dem Telefon wie das Spiel**, damit Fotos und Bildraten von dort gelten.

## Folgen

- Änderungen am Zeichnen der Drachen auf dem iPhone in Safari und auf einem Android-Gerät in Firefox **am Foto** ansehen: Fehler dort zeigte der Rechner nicht.
- Tests: `pruefung/oberflaeche-telefon.pw.ts` (Leiste in vier Größen, Fenster jeder Bauart, jedes Minispiel mit Leinwand, Steuerknüppel, Dreh-Hinweis, Lehrjahr, Manifest; in den Maßen von Pixel 7 Pro und 8a, dass Siegel und Schließkreuz keinen Text verdecken).
- Ein neues Fenster braucht einen Blick bei 667 × 331, auch gerollt: Was absolut gesetzt ist (Siegel, Kreuz), liegt in schmalen Spalten leicht auf Text. Ein Fußknopf, der nur schließt, bekommt `wie-kreuz`.
- Angesehen wurden alle Fensterarten bei 667 × 331, nur in Chromium. Was ein echtes Gerät zeigen muss, steht in den [Beobachtungen](../beobachtungen/oberflaeche-und-texte.md#smartphone).
