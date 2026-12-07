# 0043 – Besondere Formate für Schau- und Zielschieß-Meisterschaft

- Status: angenommen (Entscheidung des Auftraggebers am 2026-12-06); Einzelheiten der Umsetzung und Trophäenbilder abzunehmen
- Datum: 2026-12-06
- Ergänzt: [ADR 0018](0018-zielschiessen.md) (Zielschießen), [ADR 0021](0021-anschauliche-wertung.md) (anschauliche Wertung), [ADR 0023](0023-trophaeenzimmer-im-kern.md) (Trophäen), [ADR 0041](0041-meisterschaften-ueber-das-jahr.md) (Meisterschaften über das Jahr), [ADR 0042](0042-echtes-rennen-im-feld.md) (Rennmeisterschaft im Feld)
- Grundlage: [Taskliste Notizen 10](../taskliste-notes-10/c-umbauten.md), Task C10
- Betrifft: [Wettbewerbe](../systeme/wettbewerbe.md), [Beobachtungen](../beobachtungen/wettbewerbe.md)

## Kontext

Seit [ADR 0041](0041-meisterschaften-ueber-das-jahr.md) hat jede Disziplin ihre eigene Meisterschaft am zweiten Festtag einer Jahreszeit. Kampf (Winter, W23: 8er-K.-o.-Turnier mit Lebenspunkten, ADR 0034/0036) und Rennen (Sommer, W11: Feldrennen mit sichtbarem Feld, ADR 0042) besitzen bereits ein eigenständiges Meisterschaftsformat und eine eigene Trophäe. Schau (Frühling, W5 – Blütenfest) und Zielschießen (Herbst, W17 – Herbstmarkt) liefen bisher im Alltagsformat.

## Entscheidung

### 1. Schau-Meisterschaft (Frühling, W5 – Blütenfest): Richtergremium & Finalring

- **Format-Aufzählung:** `Schauformat`: `'einzel' | 'meisterschaft'` (mit Vollständigkeitsprüfung im Kern). Gewöhnliche Festtage bleiben `'einzel'` (1 Richter, 3 Runden); Woche 5 (Blütenfest) nutzt in allen Ligen `'meisterschaft'`.
- **Richtergremium (3 Richter gleichzeitig am Pult):** Drei verschiedene Richter aus dem Richterkatalog sitzen nebeneinander am Pult, jeder mit seinen eigenen Vorlieben. Nach jeder Runde heben alle drei gleichzeitig ihre Punktetafeln hoch; gewertet wird der Mittelwert des Gremiums (Erscheinung + Rundenpunkte im Leistungskorridor wie bisher).
- **Vorrunde (8 Starter → Top 3):** Erscheinung + **2 Runden** (Takt und Merkmal-Wahl). Danach zeigt eine Zwischenstand-Tafel das Feld: Platz 4–8 beendet den Wettbewerb hier direkt; die **Top 3** ziehen in den Finalring ein.
- **Finalring „Best in Show“ (Top 3 gleichzeitig im Ring):** Alle drei Finalisten stehen gleichzeitig als Papierfiguren im Ring (Rivalen-Aushängeschilder mit ihrem echten Aussehen, übrige Starter im Referenzaussehen ihrer Art). Es folgen **1–2 kurze Kür-Runden** vor demselben Dreier-Gremium.
- **Gesamtwertung:** Vorrunde und Finalkür zählen zusammen – der Vorsprung aus der Vorrunde bleibt erhalten, sodass die Zucht-Garantie gewahrt bleibt und die Kür den Ausschlag unter den eng beieinanderliegenden Top 3 gibt. Personal und Assistenzmodus laufen über denselben Ablauf im Kern.

### 2. Zielschieß-Meisterschaft (Herbst, W17 – Herbstmarkt): 3-Etappen-Ausscheidung & Großes Scheibenduell

- **Format-Aufzählung:** `Schiessformat`: `'einzelbahn' | 'meisterschaft'` (mit Vollständigkeitsprüfung im Kern). Gewöhnliche Festtage bleiben `'einzelbahn'`; Woche 17 (Herbstmarkt) nutzt in allen Ligen `'meisterschaft'`.
- **Drei Etappen mit Ausscheidung (insgesamt 7 Schüsse bis zum Titel):**
  1. **Etappe 1 (8 → 5): 2 Weitziele.** Danach zeigt eine Ausscheidungstafel die Rangfolge; die drei Schwächsten scheiden auf Platz 6–8 aus.
  2. **Etappe 2 (5 → 2): 2 Tonkrüge.** Punkte aus Etappe 1 und 2 zählen für den Cut zusammen; die nächsten drei scheiden auf Platz 3–5 aus.
  3. **Etappe 3 · Finale (Top 2): Großes Scheibenduell (Neustart bei 0:0).**
- **Ablauf des Finalduells:**
  - Der eigene Drache steht wie gewohnt **links**, der Finalgegner (mit echtem Aussehen) steht gespiegelt **rechts**, dazwischen die **große Meisterschaftsscheibe** (10 Ringe).
  - Beide Drachen schießen **abwechselnd je 3 Schüsse** auf dieselbe Scheibe bei identischem Wind je Durchgang. Der Schuss des Gegners wird sichtbar von rechts animiert (Einatmen, Feuerball im Bogen, Einschlag); die Treffer beider Drachen bleiben als unterscheidbare Brandflecken auf der Scheibe sichtbar.
  - **Stechschuss bei Gleichstand:** Steht es nach 3 Schüssen unentschieden, folgt 1 entscheidender Stechschuss je Drache auf dieselbe Scheibe; bei gleicher Ringzahl entscheidet der geringere Abstand zum exakten Mittelpunkt.
- **„Was man sieht, wird gewertet“:** Alle Gegnerschüsse in Etappe 1, Etappe 2 und im Finalduell werden im Kern deterministisch über `schiessstand.ts` (eigener Zufallsstrom) aus den Werten und der Führungsgüte des Gegners simuliert. Im Finale fliegt der gegnerische Feuerball exakt in den vom Kern berechneten Einschlagpunkt. Personal und Assistenzmodus nutzen dieselben Bezugsschützen.

### 3. Eigene Trophäen je Liga

Analog zu `turnierpokal` (Kampf) und `rennpokal` (Rennen) erhalten beide Meisterschaften eine eigene Trophäen-Art in `TROPHAEEN_ARTEN` (`grossAb: 'regional'`), je Liga (Dorf, Regional, Königlich):

- **Schau-Meisterschaft:** `ehrenrosette` – **Ehrenrosette** (3 Bilder über Nano Banana).
- **Zielschieß-Meisterschaft:** `schuetzenpokal` – **Schützenpokal** (3 Bilder über Nano Banana).

Bis die neuen Trophäenbilder vorliegen, darf die App vorläufig den jeweiligen Meisterpokal der Disziplin und Liga zeigen.

## Konsequenzen

- Alle vier Meisterschaften des Jahres haben ein unverwechselbares Format (Richtergremium + Finalring, Feldrennen, Ausscheidung + Scheibenduell, K.-o.-Turnier) und eine eigene Trophäe je Liga.
- Im Zielschießen braucht `schiessstand.ts` neben einheitlichen Zielbahnen eine gemischte Etappenfolge sowie eine Schuss-um-Schuss-Simulation einzelner Gegnerschüsse samt Einschlag-Koordinaten.
- In der Schau müssen am Richterpult drei Richterfiguren samt Tafeln und im Finalring drei Drachen gleichzeitig gezeichnet werden (Leistung und Lesbarkeit bei 1280 × 720 prüfen).
- Das Anschlagbrett (C11) erklärt die beiden neuen Formate analog zu Feldrennen und Kampfturnier auf dem Meisterschaftsplakat und in der Vorankündigung.

## Nachtrag 2026-12-07: Runden der gewöhnlichen Schau

Oben steht „1 Richter, 3 Runden“ für die gewöhnliche Schau. Gebaut sind vier Abschnitte (`SCHAUFORMAT.einzel.vorrunden`); es gilt der Code (K11b).
