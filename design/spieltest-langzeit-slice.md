# Spieltest zum Langzeit-Slice

Status: erste Runde gespielt am 2026-11-13 ([Befunde](reviews/2026-11-13-spieltest-befunde.md)); offen sind laut [Roadmap](roadmap.md#langzeit-slice-umgesetzt-spieltest-offen) noch die Fragen zu Texten und Ruf. Die Anleitung beschreibt den Stand vom 2026-11-11; Räume und Bilder haben sich seitdem geändert (neuer Stil, [ADR 0015](entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md)) · Grundlage: [Konzept-Überarbeitung](reviews/2026-11-11-konzept-ueberarbeitung.md), [ADR 0011](entscheidungen/0011-zucht-mit-ertrag.md)–[0014](entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md) · Messwerte der Simulation: [balancing.md](balancing.md)

Die Simulation sagt, dass Zucht jetzt Durchsatz und Ertrag hat und die Zeit fließt. Ob es sich gut anfühlt, kann nur dieser Spieltest zeigen.

## Starten

```sh
npm run -w packages/app dev
```

Danach `http://localhost:5180` öffnen.

- **Neues Spiel:** Menü (Zahnrad oder Taste M) → „Neues Spiel …“. Ein alter Spielstand lädt zwar, stammt aber aus den alten Regeln; für den Test bitte neu beginnen.
- **Vorbereitete Spielstände:** Menü → „Vorbereitete Spielstände …“. Sie ersetzen den laufenden Stand; das Menü bietet an, ihn vorher als Datei zu sichern.

| Spielstand | Wozu |
|---|---|
| Jahr 3, Frühling | die ersten eigenen Nachkommen sind erwachsen, das Zuchtbuch beginnt, die Regionalliga ist offen |
| Jahr 8, Frühling | sechs Drachen im Stall, zwei auf der Sonnenwiese, sechs Einträge im Zuchtbuch, Ruf 45 |
| Vor dem Abschied (Jahr 31) | ein alter Drache nimmt in den nächsten Wochen Abschied; Ahnengalerie und volles Zuchtbuch |

## Was neu ist und wo es steht

| Neu | Ort | Taste |
|---|---|---|
| „Weiter“ bis zum nächsten Halt, daneben der Einzelschritt „+1“ | Leiste | W, Umschalt+W |
| Halt-Fenster: was ansteht, was geschah | öffnet sich nach „Weiter“; Fähnchen in der Leiste | A |
| Plan der Jahreszeit mit fünf Schwerpunkten | Schiefertafel im Stall, Wandkalender im Kontor | J |
| Besondere Tage: Ausflug, Technik üben, Schauvorbereitung, Brutpflege | Gegenstände in der Boxansicht (Ball, Sattel, Bürste), Ei-Fenster | – |
| Festtage mit drei Ligen, ein selbst geführter Start | Anschlagbrett in der Stadt | – |
| Standardtafel mit dem Idealdrachen | grüne Tafel im Kontor, Verbandshaus in der Stadt | – |
| Auswahl am Ei: Eier eines Geleges im Vergleich | Ei im Bruthaus anklicken | – |
| Schlupfbriefe mit Bild | Post | P |
| Zuchtbuch mit Porträts und Stammbaum | Buch auf dem Schreibtisch im Kontor | Z |
| Deckkatalog, Rückdeckung, Farbschläge | Verbandshaus in der Stadt, Paarungsbuch im Bruthaus | – |
| Kinderstube: aufziehen, dann entscheiden | Bruthaus | – |
| Nachwuchs-Vorschau als Bilder | Paarungsbuch, mit dem Erbfolge-Abakus | – |
| Info-Zeichen: Erklärung zu einem Begriff | kleines „i“ im Kreis hinter dem Begriff | Eingabetaste |
| Handbuch mit allen Erklärungen | oberes Regal im Kontor, Menü | B |

Die Taste H hebt wie bisher alle anklickbaren Stellen hervor.

## Vorschlag für den Ablauf

1. **Neues Spiel, zwei Spieljahre** (geschätzt 60–90 Minuten). Bitte die Zeit je Spieljahr stoppen.
2. **Stand „Jahr 8“** (etwa 30 Minuten): ein Jahr weiterspielen, die Ruheständler auf der Sonnenwiese besuchen, eine Rückdeckung nutzen, in der Regionalliga starten.
3. **Stand „Vor dem Abschied“** (etwa 15 Minuten): bis zum Abschied spielen.

## Fragen an dich

### Zeit und Rhythmus
- Wie viele Minuten dauert das erste, wie viele das zweite Spieljahr?
- Hält „Weiter“ zu oft, zu selten oder richtig? Gab es Halte ohne Inhalt?
- Vermisst du das Beenden jeder einzelnen Woche?
- Ist der Plan der Jahreszeit eine Entscheidung oder eine Formsache? Reichen drei besondere Tage?

### Zucht
- Verstehst du nach der ersten Stunde, wie der Grundton vererbt wird? Sind Bernstein, Gold und Zitrin im Stall auf einen Blick zu unterscheiden?
- Ist die Auswahl am Ei eine Entscheidung, die du gern triffst? Was hat dir dafür gefehlt?
- Sind Schlupfbriefe eine Freude oder zu viel Post?
- Fühlt sich das Zuchtbuch wie ein Buch an oder wie eine Tabelle? Reichen zwölf Plätze?
- Kinderstube: Wie fühlt es sich an, ein Jungtier aufzuziehen und dann zu vermitteln?
- Zieht dich die Standardtafel als Ziel? Wusstest du, was dein nächster Zuchtschritt ist?

### Wettbewerbe
- Wann kam dein erstes Podest, wann dein erster Sieg? Ist die Dorfliga zu leicht oder zu schwer?
- Ein Minispiel je Festtag: zu wenig, richtig, noch zu viel? Wen hast du selbst geführt und warum?
- Reicht die Einschätzung in Worten, solange du keinen Messstand hast?
- Verstehst du, warum Ruf manchmal ausbleibt? Jede Liga macht nur bis zu ihrem Deckel bekannt (Dorf bis 25, Regional bis 60), und je Festtag zählt nur der beste Platz.

### Drachenleben und Bindung
- Tragen die Ausflüge als Text ohne Bild? Haben sich Szenen wiederholt?
- Fühlst du dich den Drachen näher oder ferner als im letzten Slice? Was haben die Bindungsmomente dazu beigetragen?
- Wann hast du zuletzt etwas Neues über einen Drachen erfahren?
- Ruhestand und Abschied (vorbereitete Stände): Stimmt der Ton?

### Texte und Erklärungen
- Sind die Texte jetzt kurz und verständlich? Wo nicht?
- Findest du Erklärungen, wenn du sie brauchst? Fehlt irgendwo ein Info-Zeichen, oder stehen irgendwo zu viele?
- Hilft das Handbuch?

### Allgemein
- Wo wusstest du nicht, was du als Nächstes tun sollst?
- Was hast du weggeklickt, ohne es zu lesen?
- **Lebensdauer:** Wie viele echte Spielstunden soll ein Drache dich begleiten? Mit deiner gestoppten Zeit je Spieljahr lässt sich das einstellen. (Entschieden am 2026-11-13: lange Drachenleben, siehe [Balancing](balancing.md#lange-drachenleben-2026-11-13).)

## Bekannt und kein Befund

- Neue Dinge im Raum sind Platzhalter: die drei neuen Laborgeräte, das Zuchtbuch auf dem Schreibtisch, die Schreiberin im Verbandshaus, die Kinderstube. Bilder folgen nach der Stilentscheidung.
- Einige Fenster sind lang und brauchen Scrollen (Anschlagbrett, Ei-Vergleich mit vielen Geräten).
- Ab etwa dem zwölften Jahr sammelt sich Gold ohne Verwendung; die Geldsenken des Spätspiels kommen in Phase 5.
- Weitere bekannte Punkte stehen in der [Beobachtungen zu Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md).

Deine Befunde kommen in die [Beobachtungen](beobachtungen/README.md), in die Datei des Themas.
