# 0042 – Echtes Rennen mit sichtbarem Feld zur Rennmeisterschaft

- Status: angenommen (Entscheidung des Auftraggebers am 2026-12-03); Pokalbilder und Texte vorläufig, abzunehmen
- Datum: 2026-12-06
- Geändert durch: [ADR 0044](0044-bodenrennen-ohne-tore.md) – was dort entschieden ist, gilt vor diesem ADR
- Ergänzt: [ADR 0017](0017-lindwurm-als-vierte-art.md) (Bodenrennen), [ADR 0021](0021-anschauliche-wertung.md) (direkte Rennzeit-Wertung), [ADR 0023](0023-trophaeenzimmer-im-kern.md) (`rennpokal`), [ADR 0041](0041-meisterschaften-ueber-das-jahr.md) (Rennmeisterschaft in Woche 11)
- Grundlage: [Taskliste Notizen 10](../taskliste-notes-10/c-umbauten.md), Task C8
- Betrifft: [Wettbewerbe](../systeme/wettbewerbe.md), [Beobachtungen](../beobachtungen/wettbewerbe.md)

## Kontext

Im Alltag fliegen und laufen Drachen ein Zeitrennen mit einem Schrittmacher und Windschatten; die Zeiten der Gegner
stehen als Marken auf der Streckenleiste. Wie das Kampfturnier (ADR 0034/0036) soll die Rennmeisterschaft in Woche 11
(Rosenfest, ADR 0041) als besonderes Ereignis ein eigenes Format erhalten: ein echtes Rennen gegen das ganze sichtbare
Feld.

## Entscheidung

1. **Termin und Klassen (Auftraggeber 2026-12-03):** Alle Rennen der Rennmeisterschaft (Woche 11, je Liga sowohl Flug-
   als auch Bodenrennen) laufen als **Feldrennen** (`Rennformat`: `'zeit' | 'feld'`, `RENNFORMAT` in `daten/minispiele.ts`).
   Alle übrigen Festtage bleiben Zeitrennen mit Schrittmacher.
2. **Kein Schrittmacher, kein Windschatten (Auftraggeber 2026-12-03):** `RENNFORMAT.feld.schrittmacher` ist `'ohne'`.
   Weder der eigene Drache noch die Gegner nutzen Windschatten; die Meistertechnik *Sogflug* wirkt hier nicht (im Text
   und Katalog vermerkt). Alle Starter fliegen auf derselben Strecke, die Reihenfolge im Ziel (Rennzeit inkl. Torstrafen)
   entscheidet den Platz.
3. **„Was man sieht, wird gewertet“ (Kern):** Für jeden Gegner im Feldrennen simuliert der Kern einen deterministischen
   Lauf (`erzeugeGegnerPilot`, `simuliere` in `rennlauf.ts`) über einen eigenen Seed (`feldrennen:<veranstaltung>:<index>`)
   aus seinen Fahrwerten (inkl. Tagesform) und seiner Führungsgüte. Exakt dieselben Daten (`FeldRenngegner`) laufen im
   Minispiel (`RennSpiel.svelte`) synchron mit – die im Bild gezeigte Zeit ist auf die Hundertstelsekunde die gewertete Zeit.
   Personal und Assistenzmodus nutzen wie bisher die Bezugsläufe (ebenfalls ohne Windschatten).
4. **Darstellung (App):** Alle Starter fliegen bzw. laufen gleichzeitig als animierte Papierfiguren (Rivalen-Aushängeschilder
   mit ihrem echten Aussehen, übrige Starter im Referenzaussehen ihrer Art), gestaffelt in mehreren Tiefenebenen hinter
   und vor dem eigenen Drachen (ohne Namensfähnchen, siehe Nachtrag). Die Streckenleiste zeigt die Live-Positionen und den
   aktuellen Platz statt der Podest-Marken.
5. **Eigener Rennpokal je Liga (Auftraggeber 2026-12-03):** Neue Trophäen-Art `'rennpokal'` in `TROPHAEEN_ARTEN`
   (`grossAb: 'regional'`, analog `turnierpokal`). Ein Sieg im Feldrennen der Rennmeisterschaft bringt den Rennpokal
   (Dorf, Regional, Königlich) als Einzelstück; der Meistertitel des Drachen bleibt unverändert. Bis die drei gemalten
   Rennpokale vorliegen (`bildauftraege-block-c.md`), zeigt die App vorläufig den Renn-Meisterpokal der Liga.

## Konsequenzen

- Die Rennmeisterschaft im Sommer hat wie das Kampfturnier im Winter ein spürbar eigenes Gesicht und eine eigene Trophäe.
- Alle Starter einer Veranstaltung teilen dieselbe Strecke und dieselbe Physik; es gibt keine verborgene Abweichung
  zwischen Animation und Rangliste.
- Im Feldrennen werden bis zu acht animierte Papierfiguren gleichzeitig auf dem Canvas gezeichnet (Leistung bei
  1280×720 und in Firefox im Prüflauf kontrollieren).

## Nachtrag 2026-12-29: Gegner als Bilderfolge, ohne Namensfähnchen

- **Keine Namensfähnchen (Auftraggeber 2026-12-29):** Fliegt das Feld dicht beieinander, lagen sie unlesbar übereinander.
- **Gegner als Bilderfolge:** Acht Papierfiguren, die in jedem Bild neu entstehen, schafft ein Smartphone nicht. Flügelschlag
  bzw. Gang entstehen je Gestalt einmal als Folge von Bildern, schon während die Anleitung zu sehen ist
  (`rennen/gegnerbilder.ts`). Der eigene Drache bleibt eine Papierfigur Bild für Bild. Gleitende Gegner halten die Flügel
  still und wiegen sich nur leicht; der weiche Übergang zwischen Schlag und Gleiten entfällt bei ihnen.
- **Auflösung nach Bedarf:** Ruckelt das Rennen trotzdem, sinkt die Auflösung der Rennfläche (`minispiele/zeichendichte.ts`),
  ebenso in Kampf, Schau und Zielschießen.

## Nachtrag 2026-12-29: Jeder Gegner mit eigener Bahn und Krafteinteilung

- **Anlass (Auftraggeber 2026-12-29):** Nach dem Start flogen und liefen alle Gegner genau dieselbe Linie und sprinteten
  nach demselben Muster; sie lagen praktisch übereinander.
- **Eigene Bahn:** Jeder Gegner hält eine Bahn neben der Ideallinie, nach seinem Startplatz und leicht pendelnd: eng in
  Toren und in der brockenfreien Gasse, dazwischen weit. Tore, Brocken und Geröll gehen vor.
- **Eigene Krafteinteilung:** Der erste Sprint endet je Gegner bei einer anderen Reserve, der zweite beginnt an einer
  anderen Stelle der Strecke. So überholen sie sich unterwegs.
- **Wertung:** Beides steckt im Gegner-Piloten des Kerns (`erzeugeGegnerPilot`, Stellwerte `GEGNER_PILOT`), also gilt
  weiter „was man sieht, wird gewertet“. Die Rennzeiten bleiben im Mittel auf etwa 0,25 s gleich.
