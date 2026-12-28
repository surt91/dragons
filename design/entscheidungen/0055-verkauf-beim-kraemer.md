# 0055 – Verkauf beim Krämer: Kaspar sucht einfache Funde der Jahreszeit

- Status: angenommen (Auftraggeber am 2026-12-24, ursprünglich nach 1.0, am 2026-12-27 vorgezogen); Einzelheiten abgenommen am 2026-12-28
- Datum: 2026-12-25
- Betrifft: [Abenteuer](../systeme/abenteuer.md), [Wirtschaft](../systeme/wirtschaft-und-progression.md); ergänzt 0024 (Ausrüstung beim Krämer), setzt 0049 und 0051 (Geldsenken) voraus

## Kontext

Wer die vier Ausrüstungsstücke hat, braucht den Krämer nicht mehr. Der Auftraggeber möchte dort künftig auch „bestimmte Funde, Andenken oder überschüssige Gegenstände“ verkaufen können, aber erst nach den Geldsenken und ohne das späte Spiel mit Gold zu fluten.

Die Durchsicht aller Kataloge zeigt: **Überschüssiges gibt es im Spiel nicht.**

| Dinge | Mehrfach? | Warum unverkäuflich |
|---|---|---|
| Laterne, Seil, Spaten, Proviant | nein, einmal je Gestüt | Schlüssel für Szenen, Schatzsuchen, Expeditionen und die wiederholbaren Wildfang-Reisen |
| Kartenstücke | nein | gehören zu einer Schatzsuche und stehen im Abenteuerbuch |
| Material für die Werkbank | nein | wird beim Fertigen verbraucht, nichts bleibt übrig |
| Gefertigtes (Schlüssel, Fernrohr, Magnetangel) | nein | öffnet Szenen und Expeditionen |
| Besondere Fundstücke, Bannstücke | nein | tragen eine Geschichte, stehen im Trophäenzimmer |
| Andenken und Glücksbringer | Andenken selten | gehören dem Drachen (Hort, Lebensbuch) oder erinnern an ein Abenteuer |

Etwas davon zum Verkauf anzubieten hieße, dem Spieler eine Falle zu stellen: ein paar Gold gegen eine Erinnerung oder einen Schlüssel.

## Entscheidung

Vom Auftraggeber: Der Krämer kauft an, dauerhaft und in kleinem Umfang.

Festgelegt beim Bau, abgenommen am 2026-12-28 (Zahlen und Texte in `daten/kraemer.ts`):

1. **Kaspar sucht in jeder Jahreszeit eine einfache Ware**, etwa Morcheln aus dem Wald oder Treibholz von der Küste. Der Katalog hat sechzehn: vier Jahreszeiten mal die vier Ziele, die jeder Drache zu Fuß erreicht.
2. **Man bringt sie nebenbei mit:** Jeder Ausflug an den gesuchten Ort bringt eine Portion, auch wenn man dort einem Gerücht nachgeht, gleich welcher Drache mitgeht, welche Szene kommt und wie sie ausgeht. Es gibt keine eigene Aktion und keine Suche.
3. **Höchstens zwei Portionen je Jahreszeit.** So bleibt immer ein besonderer Tag für etwas anderes.
4. **15 Gold je Portion** auf jedem Schwierigkeitsgrad, also höchstens 120 Gold für die Funde eines Spieljahrs.
5. **Nichts verfällt sofort:** Kaspar nimmt eine Ware auch noch in der folgenden Jahreszeit. Ein Knopf verkauft alles auf einmal.
6. **Die Ware wechselt:** Innerhalb eines Jahres sucht er an jedem der vier Orte einmal, und jede Jahreszeit bringt vier Jahre lang etwas Neues. Womit es anfängt, folgt aus dem Weltsamen.
7. **Anzeige:** im Krämerladen und bei der Wahl des Ausflugsziels.
8. **Alles andere bleibt unverkäuflich** (Tabelle oben).

## Kein Goldgewinn, keine Goldflut

- Kaspar verkauft nichts von dem, was er ankauft. Kaufen und wieder verkaufen ist deshalb auf keinem Schwierigkeitsgrad möglich.
- Weil Vorräte eine Jahreszeit lang liegen dürfen, können in ein Spieljahr die Funde von höchstens fünf Jahreszeiten fallen: 150 Gold. Das ist auf jedem Schwierigkeitsgrad weniger, als das kleinste Hoffest selbst im günstigsten Fall kostet, und höchstens ein Viertel der billigsten Wildfang-Reise. Tests halten beides fest.

## Verworfen

- *Gebrauchte Schlüssel verkaufen* (etwa den alten Schlüssel nach der Truhe): einmalig, also kein dauerhafter Zweck, und das Abenteuerbuch verlöre sein Beweisstück.
- *Ausrüstung zurückgeben:* Sie wird für Wildfang-Reisen immer wieder gebraucht.
- *Funde als eigenes Lager mit vielen Sorten:* ein neues Sammelsystem mit eigener Verwaltung.
- *Ware am Ende der Jahreszeit verfallen lassen:* Wer in der letzten Woche unterwegs ist, käme nicht mehr in den Laden.

## Folgen

- Neues optionales Feld `Spielstand.kraemer`: höchstens zwei Einträge (Jahreszeit und Vorgängerin) mit Woche, gefundenen und verkauften Portionen. Fehlt es, wurde noch nichts mitgebracht; ältere Stände laden weiter, die Version bleibt.
- Der Verkauf ändert nur Gold und dieses Feld. Abenteuer, Trophäenzimmer, Lebensbücher und die Seiten der Chronik bleiben unberührt.
- Was gesucht wird, ist berechnet; der gemeinsame Zufallsstrom des Spiels wird nicht berührt.
- Der simulierte Spieler verkauft nicht; die Proben bleiben vergleichbar.
