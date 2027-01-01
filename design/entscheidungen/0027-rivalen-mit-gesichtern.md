# 0027 – Rivalen mit Gesichtern: fünf Züchter, abgeleitete Aushängeschilder, nichts Neues im Spielstand

- Status: angenommen (alle Wahlen unter „Vorläufig, abzunehmen“ vom Auftraggeber am 2026-12-07 abgenommen; was spätere ADRs ändern, gilt dort. Vorher: Umfang vom Auftraggeber am 2026-11-17 bestätigt: „Kampf und Rivalen klingen erstmal gut so“; Namen, Charaktere, Texte und die Wahlen unter „Vorläufig, abzunehmen“ warten auf ihn)
- Datum: 2026-11-17
- Geändert durch: [ADR 0030](0030-kontor-arbeitswand-pinnwand-aktenschrank.md) – was dort entschieden ist, gilt vor diesem ADR
- Ergänzt: [ADR 0013](0013-zeit-im-fluss-saisonkalender-und-halte.md) (Festtage, Jahreswertung), [ADR 0014](0014-ein-selbst-gefuehrter-start-je-veranstaltung.md) (Begegnungen), [ADR 0023](0023-trophaeenzimmer-im-kern.md) und [ADR 0024](0024-schatzsuchen-proben-abenteuerbuch.md) (Muster „abgeleitet statt gespeichert“)
- Betrifft: [Drachenleben](../systeme/drachenleben.md#rivalen-mit-gesichtern), [Wettbewerbe](../systeme/wettbewerbe.md#altersklassen-und-rivalen), [Wirtschaft](../systeme/wirtschaft-und-progression.md#rivalen), [Roadmap](../roadmap.md) Phase 5

## Kontext

Die acht Rivalen-Gestüte waren Namen mit Lieblingsart und Stärkezuschlag; ihre Starter hießen bei jeder Veranstaltung anders. Der Entwurf wünscht 4–6 Züchter mit Gesicht, wiederkehrenden Drachen und Briefen. Der Auftraggeber hat den Umfang so angenommen: fünf der acht Gestüte bekommen einen Züchter, jeder Rivale ein Aushängeschild, das nach einigen Jahren abtritt und einen Nachfolger aus derselben Linie bekommt, dazu Glückwünsche und Sticheleien. Keine Änderung an Feldgröße, Jahreswertung oder Balance; Rivalen werden nicht stärker; kein Beziehungswert, keine Deckdienste, kein Abwerben.

Die harte Bedingung: Kein Ergebnis darf sich ändern. Die Starter entstehen aus einem festen Zufallsstrom je Veranstaltung (`gegnerfeld`); ihr gezogener Name steht in gespeicherten Ranglisten und Begegnungen und speist beim Zielschießen den Seed der Aufgabe.

## Entscheidung

1. **Züchter sind Daten.** `ZUECHTER: Record<RivaleId, ZuechterDef | null>` – vollständig über alle acht Gestüte, `null` für die Feldfüller. Ein Züchter hat Name, Anrede, Charakterzug (Aufzählung, je Züchter ein eigener), Beschreibung, Ton seiner Briefe, Disziplin und Heimatliga seines Aushängeschilds und eine Namensreihe. Die Gestüte bekommen Kennungen (`RIVALEN_IDS`), ihre Reihenfolge bleibt (sie wird gemischt).
2. **Aushängeschilder sind abgeleitet:** `aushaengeschild(weltsamen, rivale, jahr)`. Je Jahr genau eines; Laufbahn vier Jahre (`AUSHAENGESCHILD`, `LAUFBAHN`): erstes Jahr eine Liga unter der Heimatliga, dann in ihr, im letzten Jahr der Abschied. Der Beginn ist je Gestüt aus dem Weltsamen versetzt. Der erste der Linie ist ein Wildtier mit Ideal-Allelen wie ein Deckrüde, jeder Nachfolger ein Nachkomme des Vorgängers mit einem Partner, der mit jeder Generation mehr Ideal-Allele trägt. Die Laufbahn ändert nur Liga, Erzählung und Aussehen (Farbtiefe, im letzten Jahr etwas blasser), nie die Stärke.
3. **Im Feld nur eine andere Anzeige.** Steht der Rivale im Feld einer Veranstaltung seiner Liga und Disziplin und schickt er einen Drachen der Art des Aushängeschilds, ist dieser Starter das Aushängeschild. `feldBesetzung` liest dieselben Zufallszüge wie `gegnerfeld` (das Gegnerfeld wurde dafür in „Züge ziehen“ und „Ergebnisse rechnen“ geteilt, ohne Reihenfolge oder Zahl der Züge zu ändern). Gespeichert bleibt der gezogene Name; Rangliste, Anschlagbrett, Minispiel-Feld und Begegnungstext setzen beim Anzeigen den Namen ein.
4. **Bilanz ist abgeleitet** aus den eigenen Ergebnissen, der Besetzung des Felds und – nur wenn eine archivierte Rangliste den Rivalen nicht mehr zeigt – dem nachgerechneten Gegnerfeld. Nichts davon wird gespeichert.
5. **Briefe** im Wochenlauf mit eigenem Strom je Festtag und Rivale (Kern-Regel 7), Häufigkeit und Grenzen als Daten (`RIVALEN_POST`), Texte je Charakterzug und Anlass (`RIVALEN_BRIEFE`). Briefe der Rivalen zählen eigene Kennungen (`B<Woche>-R<n>`) und haben eine eigene Grenze im Poststapel; sie verdrängen keine andere Post. So spielt sich ein Spiel mit ihnen genauso wie ohne sie.
6. **Kein Versionssprung:** neue Briefart `rivale` und optionales Feld `Brief.rivale` (Fehlen heißt: kein Brief eines Rivalen).

Nachweis: Die Langzeit-Probe ist vor und nach dem Umbau byte-gleich (6 Seeds, 10 Jahre, beide Haltungen); die eingefrorenen Stände und die vorbereiteten Spielstände spielen sich mit dem simulierten Spieler zwei Jahre lang Halt für Halt mit denselben Prüfsummen weiter (Stand ohne die Briefe der Rivalen).

## Vorläufig, abzunehmen

| Frage | Wahl | Begründung |
|---|---|---|
| Wer ein Gesicht bekommt | Ammerland, Glutgrund (+2 %), Kaltfurt, Silberquell (+1 %), Wolkenweid (−2 %) | die beiden stärksten als Ziel bis in die Königliche Liga, das schwächste als früh schlagbarer Rivale; alle drei Lieblingsarten vertreten |
| Feldfüller | Nebelmoor, Rabenstein, Dornenhag | Mitte ohne eigenes Profil (0 bzw. −1 %) |
| Namen, Charaktere, Texte | siehe `daten/rivalen.ts` | Vorschläge; der Auftraggeber legt die Welt fest, bevor Porträts entstehen |
| Wo ein Aushängeschild antritt | eine Disziplin je Züchter, Heimatliga je Züchter, im ersten Jahr eine Liga tiefer | ein Drache steht nie in zwei Ligen; man begegnet dem jungen Aushängeschild eine Liga früher; Dorf: Wolkenweid, Regional: Kaltfurt, Silberquell, Königlich: Ammerland, Glutgrund |
| Laufbahn | vier Jahre, Beginn je Gestüt versetzt | jedes Jahr wechselt im Mittel etwa ein Aushängeschild |
| Häufigkeit der Briefe | Glückwunsch oder Stichelei mit 30 %, höchstens zwei je Rivale und Jahr; Abschied und Vorstellung immer, wenn man sich schon begegnet ist; höchstens zwölf im Stapel | Post soll erzählen, nicht fluten |
| Glückwunsch / Stichelei | Glückwunsch nach einem eigenen Sieg in einem Feld mit dem Rivalen; Stichelei nur, wenn sein Aushängeschild vor einem eigenen Drachen gewann | eine Stichelei braucht den wiedererkennbaren Drachen |
| Übersicht | dritter Reiter „Rivalen“ im Bücherregal des Kontors (ersetzt durch ADR 0030: Aktenschrank mit Dossiers) | kein neuer Raum, eine Seite in einem vorhandenen Buch |
| Brief aufhängen | Briefe der Rivalen sind nicht erinnerungswürdig | entschieden ist nur der Dankesbrief eines Halters |
| Schrittmacher im Rennen | bleibt der Referenzdrache | er ist kein Starter des Felds (sein Tempo folgt aus den eigenen Fahrwerten); als Aushängeschild gezeichnet würde er etwas behaupten, was nicht stimmt. Der Name des Aushängeschilds erscheint auf den Tafeln „Bestmarke“ und „Fürs Podest“ |

## Konsequenzen

- Was ein Rivale ist, steht an einer Stelle; eine neue Laufbahn, ein neuer Brief oder ein sechster Züchter sind Daten. Ein Charakterzug ohne Briefe ist ein Typfehler.
- Gespeicherte Namen in Ranglisten und Begegnungen sind weiterhin die gezogenen; wer Namen braucht, fragt `aushaengeschildFuer`. Ändert sich später das Gegnerfeld, ändern sich auch die abgeleiteten Aushängeschilder alter Ranglisten mit – wie die Jahreswertung.
- Der Kampf kann einen Gegner aus dem Feld als Aushängeschild zeigen, ohne neue Speicherung ([Wettbewerbe](../systeme/wettbewerbe.md#kampf-arena)).
- Fünf Porträts (`portraets/zuechter-<rivale>`) stehen aus; bis dahin zeigt die Karte den Platzhalter.

## Nachtrag 2026-11-17: Kampf und Lieblingsarten

Entscheidung des Auftraggebers vom 2026-11-17 (wörtlich): „können wir einen der wyvern durch einen himmelsdrachen ersetzen und den Glutdrachen Kampf bevorzugen lassen?“

1. **Meister Bertram Glutgrund bevorzugt den Kampf** (vorher Zielschießen). Sein Aushängeschild tritt im Kampf an, Heimatliga wie bisher die Königliche, im ersten Jahr die Regionalliga; beide haben an jedem Festtag einen Kampf. Beschreibung und Briefe sprechen vom Ring (vorläufig, abzunehmen). Das Zielschießen behält nur Doktor Silberquell. Ergebnisse ändern sich dadurch nicht: Die Disziplin eines Züchters bestimmt nur, wo sein Starter als Aushängeschild erscheint und wann er schreibt (Briefe mit eigenem Strom).
2. **Kampfwerte eines Aushängeschilds** kommen wie bei jedem Gegner aus Art, Liga und Gestüt, nicht aus seinem Genom ([ADR 0028](0028-kampf-baenderkampf.md)). Folge dieser Entscheidung: Rivalen werden nicht über die Generationen stärker, auch im Kampf nicht.
3. **Ein Wyvern-Züchter soll künftig Himmelsdrachen züchten** (Auslegung der Hauptsitzung: Ricarda Kaltfurt, weil der Himmelsdrache als Flieger zum Rennen passt und Jakob Wolkenweid ausdrücklich Wyvern liebt; abzunehmen). **Noch nicht umgesetzt:** Der Himmelsdrache steht im Genetik-Katalog und hat ein Referenzaussehen, ist aber keine spielbare Art (`SPIEL_ARTEN`). Die Lieblingsart eines Gestüts bestimmt die Art seiner gewöhnlichen Starter; dafür braucht der Himmelsdrache die Tabellen einer spielbaren Art (Werte der Gegner, Idealstandard für Schau und Aushängeschild, Gewichte in den Feldern) und eine Entscheidung, ob er eine eigene Artklasse der Schau, ein Händlerangebot und Deckrüden bekommt. Das gilt für Kaltfurt wie für Wolkenweid gleich. Vorschlag in den [Beobachtungen](../beobachtungen/wettbewerbe.md).
4. Die Bildliste der Porträts bleibt (die Personen ändern sich nicht).

## Nachtrag 2026-11-17: Siegel im Brief

Wunsch des Auftraggebers vom 2026-11-17 (auf die Frage, ob die Porträts auch im Brief erscheinen sollen): „Im Brief sollte das individuelle Siegel des Rivalen auftauchen.“

1. **Je Rivale mit Züchter ein Wachssiegel**, gemalt wie die vorhandenen Siegel rot und gold (lokaler Bildserver, direkt als RGBA, dasselbe Prompt-Gerüst; `werkzeuge/siegel/`), geliefert als `stil/papier/siegel-<rivale>.webp` mit Herkunft daneben. Gemalt statt gezeichnet, weil rot und gold gemalt sind und die Zeichen auch in Briefgröße (3,6 rem) lesbar bleiben.
2. **Zuordnung in der App**, nicht im Kern: `RIVALEN_SIEGEL` (`lib/komponenten/siegel.ts`) ist vollständig über alle Rivalen-Gestüte; der Typ verlangt für jedes Gestüt mit Züchter (`ZUECHTER`) ein Siegel und für jeden Feldfüller `null`. Das Siegel ist Darstellung ohne Regel; `daten/rivalen.ts` bleibt unberührt.
3. **Wo es erscheint:** am Fuß des Rivalenbriefs an der Stelle, an der Einladungen des Festkomitees ihr rotes Siegel tragen (`data-briefsiegel`; private Briefe tragen seit 2026-12-26 keines, Hinweis des Auftraggebers zu Merles Briefen); Aushängeschild und Knopf „Rivalen-Karte“ bleiben. Auf der Rivalen-Karte klein hinter dem Gestütsnamen unter dem Porträt (`data-kartensiegel`). Ein Klick darauf tut nichts. Die Postliste bleibt, wie sie ist: Sie unterscheidet Briefe nur nach gelesen und ungelesen, nicht nach Art.
4. **Laden:** wie rot und gold in Stufe 2 (`PAPIER_SPAETER`, ADR 0020), je Siegel etwa 70 KB (320 px breit).

Vorläufig, abzunehmen:

| Rivale | Zeichen | Wachs |
|---|---|---|
| Ammerland | Krone (ältestes Haus) | Pflaume |
| Glutgrund | Amboss mit Flamme (Brutfeuer) | dunkles Rostbraun (nicht rot, sonst wie das Verbandssiegel) |
| Kaltfurt | Pfeil über Wellen (Furt, Tempo) | Himmelblau |
| Silberquell | Tropfen mit Federkiel (Quelle, Gelehrte) | Silbergrau |
| Wolkenweid | Wolke über dem Weidezaun | Wiesengrün (Honiggelb wäre dem goldenen Siegel zu nah) |

## Nachtrag 2026-11-17: Kaltfurt züchtet Himmelsdrachen (umgesetzt)

Der Auftraggeber wünschte, einen der Wyvern-Züchter durch einen Himmelsdrachen-Züchter zu ersetzen, und hat die Art dafür vorgezogen ([ADR 0029](0029-himmelsdrache-als-fuenfte-art.md)). Zwinger Kaltfurt hat jetzt den Himmelsdrachen als Lieblingsart; Ricarda Kaltfurts Aushängeschild ist ein Himmelsdrache und fliegt im Rennen (Heimatliga Regional). Beschreibung und Namensreihe sind angepasst („Wolkenklinge“ statt „Klingenschwinge“). Anders als der Umbau dieser ADR ändert das Ergebnisse: Kaltfurt schickt in offene Klasse, Flugrennen und Zielschießen Himmelsdrachen statt Wyvern (Messung in ADR 0029). Lieblingsarten der Rivalen sind jetzt Funkendrache, Wyvern, Glutdrache und Himmelsdrache. Gespeicherte Ranglisten mit Kaltfurts Wyvern laden; für die Bilanz sind sie gewöhnliche Starter, alte Briefe behalten ihren Text.

## Nachtrag 2026-11-17 (ADR 0030)

Die Rivalen-Karte heißt jetzt **Dossier** und liegt im **Aktenschrank** des Kontors ([ADR 0030](0030-kontor-arbeitswand-pinnwand-aktenschrank.md)); der Reiter „Rivalen“ im Bücherregal ist entfallen. Eine Akte gibt es erst, wenn das Gestüt dem Rivalen begegnet ist (`rivaleBegegnet`, dieselbe Regel wie für Abschieds- und Vorstellungsbriefe); vorher liegt dort eine leere Mappe ohne Namen, und Rangliste, Anschlagbrett und Jahreswertung verweisen nicht auf ihn. Eine Galerie mit Porträts der Rivalen lehnte der Auftraggeber ab („Ich finde es komisch, Bilder der eigenen Rivalen aufzuhängen.“); Nachrichten über ihre Aushängeschilder hängen stattdessen als Zeitungsausschnitte an der Pinnwand.

## Nachtrag 2026-11-24: Persönliche Erstbegegnung und Vorstellungs-Szene

Bis hierher galt `rivaleBegegnet`, sobald ein Rivale nur irgendwo in demselben Achterfeld mitlief. Jetzt gilt ein Rivale erst dann als persönlich begegnet (`alleErstbegegnungen` / `stand.rivalen.begegnet`), wenn einer von drei Anlässen eintritt (`BEGEGNUNGS_ANLAESSE`):

1. **Zweikampf (`zweikampf`):** direkter Kampf gegen den Rivalen im Ring (Ligakampf, danach ebenso Kampfturnier).
2. **Gemeinsames Podest (`podest`):** eigener Drache und ein Drache des Rivalen stehen bei derselben Veranstaltung gemeinsam auf den Plätzen 1–3.
3. **Deckdienst (`deckdienst`):** Verpaarung mit Gelege mit einem fremden Deckrüden aus dem Gestüt des Rivalen (`Drache.herkunftGestuet`).

Konsequenzen:
- **Einmalige Vorstellungs-Szene:** Beim ersten Treffen öffnet sich eine kurze Pergament-Szene (`RivalenVorstellungFenster`, `RIVALEN_VORSTELLUNG` je Charakterzug und Anlass — vorläufig, abzunehmen) mit Porträt, Siegel, Anlass und Verweis auf das neue Dossier im Aktenschrank; bei Auswertung am Festtag liegt sie unter Ergebnis/Preisverleihung, beim Deckdienst unter dem Ei-Fenster, bei Personal-Starts als Halt (`rivalenBegegnung`).
- **Briefe erst nach Begegnung:** Auch Glückwünsche und Sticheleien (`rivalenPost`) schreiben Rivalen erst, wenn `rivaleBegegnet` gilt.
- **Rückwärtskompatibilität ohne Versionssprung:** Ältere Spielstände ohne `stand.rivalen` bzw. `herkunftGestuet` leiten Zweikampf (`ligakampf`), gemeinsames Podest (auch aus archivierten Ranglisten, `ERGEBNIS_ARCHIV.podest = 3`) und Deckdienst (über `deckruedAusKatalog`) deterministisch nach.

## Nachtrag 2026-12-10: Rivalen werden mit Kennung gespeichert

Ranglisten, Begegnungen, Turnierteilnehmer, Ligakampfgegner und die Herkunft fremder Deckrüden nennen einen Rivalen nur mit seiner Kennung (`GestuetVerweis`); den Namen holt die Anzeige aus `RIVALEN`. Ein Gestüt lässt sich so umbenennen, ohne dass ein Stand migriert werden muss. Gastgestüte und das eigene Gestüt stehen weiter beim Namen (nur Anzeige). Die Bilanz gegen einen Rivalen liest nur Gespeichertes: Wer beim Archivieren aus der Rangliste fällt, behält seinen Platz in `StartErgebnis.archivierteRivalen`; nachgerechnet wird nichts, ein „offener“ Ausgang entfällt.

## Nachtrag 2027-01-01: Höchstens eine Erstbegegnung je Festtag

Im Spieltest stellten sich am ersten Festtag drei Rivalen vor, weil alle auf dem Podest standen. Jetzt lernt man auf Festtagen höchstens einen neuen Rivalen je Woche kennen (`merkeRivalenBegegnungen`, Auftraggeber). Die übrigen gelten weiter als unbekannt und kommen bei einem späteren gemeinsamen Podest oder Zweikampf an die Reihe. Der Deckdienst zählt nicht mit.
