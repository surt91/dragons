# Figurenverzeichnis

Verbindliche redaktionelle Steckbriefe aller Figuren im Spiel ([Schema](schema.json)) – als gemeinsame Wahrheit für Texte, Briefe, Bild-Prompts und Sprachaufnahmen.

- **Keine doppelten Spielwerte:** Gehälter, Boni, komplette Spruchlisten und technische TTS-Parameter (Modell, Seed, Vorlagen-FLAC) bleiben im Code bzw. in [werkzeuge/stimmen/stimmen.json](../../werkzeuge/stimmen/stimmen.json).
- **Pflichtfelder nach `tiefe`:** `hauptfigur` (Personal, Stadt, Rivalen, Odila, Merle, Erzähler), `nebenfigur` (Halter, Abenteuer-Sprecher, Auftraggeber, Tausch-Züchter), `randfigur` (Institutionen, Statisten).
- **Automatische Prüfung:** `packages/app/test/figuren.test.ts` prüft Schema, Vollständigkeit gegenüber dem Code, existierende Bild- und Quellenpfade, Stimmen-Zuordnung und Beziehungs-Verweise.

## Personal (11)

| Datei | Figur | Rolle | Stimme | Bilder |
|---|---|---|---|---|
| [jost.json](jost.json) | Stallbursche Jost | Stallbursche, Grund-Coach | `jost` | Porträt, Ganzkörper |
| [wendel.json](wendel.json) | Flugjockey Wendel | Renn-Coach | `wendel` | Porträt, Ganzkörper |
| [ilka.json](ilka.json) | Flugjockey Ilka | Spitzen-Renn-Coach | `ilka` | Porträt, Ganzkörper |
| [handlerin-ammerland.json](handlerin-ammerland.json) | Schau-Handlerin Helene Ammerland | Schau-Coach | `handlerin` | Porträt, Ganzkörper |
| [konrad.json](konrad.json) | Schießmeister Konrad | Zielschießen-Coach | `konrad` | Porträt, Ganzkörper |
| [bruno.json](bruno.json) | Arenameister Bruno | Kampf-Coach | `bruno` | Porträt, Ganzkörper |
| [rudi.json](rudi.json) | Talentspäher Rudi | Nachwuchs-Talentspäher | `rudi` | Porträt, Ganzkörper |
| [marga.json](marga.json) | Talentspäherin Marga | Spitzen-Talentspäherin | `marga` | Porträt, Ganzkörper |
| [hella.json](hella.json) | Tierärztin Hella | Blutprüfung & Pflege | `hella` | Porträt, Ganzkörper |
| [lorenz.json](lorenz.json) | Farbkundler Lorenz | Farbe, Schimmer & Muster | `lorenz` | Porträt, Ganzkörper |
| [verena.json](verena.json) | Anatomin Verena | Körperbau & Potenzial | `verena` | Porträt, Ganzkörper |

## Stadtfiguren (6)

| Datei | Figur | Ort / Fenster | Stimme | Bilder |
|---|---|---|---|---|
| [rieke.json](rieke.json) | Drachenhändlerin Rieke | Drachenmarkt | `rieke` | Porträt, Ganzkörper |
| [kaspar.json](kaspar.json) | Krämer Kaspar | Krämerladen | `kaspar` | Porträt, Ganzkörper |
| [zahnrad.json](zahnrad.json) | Meister Zahnrad | Feinmechaniker | `zahnrad` | Porträt |
| [agathe.json](agathe.json) | Vermittlerin Agathe | Gesindebörse | `agathe` | Porträt |
| [siegelmann.json](siegelmann.json) | Frau Siegelmann | Verbandshaus | `siegelmann` | Porträt |
| [flora.json](flora.json) | Malerin Flora | Atelier | `malerin` | Porträt |

## Rivalen (5)

| Datei | Figur | Gestüt & Disziplin | Stimme | Bilder |
|---|---|---|---|---|
| [adelheid.json](adelheid.json) | Gräfin Adelheid von Ammerland | Haus Ammerland (Schau, Königlich) | `adelheid` | Porträt |
| [bertram.json](bertram.json) | Meister Bertram Glutgrund | Glutgrund (Kampf, Königlich) | `bertram` | Porträt |
| [ricarda.json](ricarda.json) | Ricarda Kaltfurt | Kaltfurt (Rennen, Regional) | `ricarda` | Porträt |
| [ottilie.json](ottilie.json) | Dr. Ottilie Silberquell | Silberquell (Zielschießen, Regional) | `ottilie` | Porträt |
| [jakob.json](jakob.json) | Jakob Wolkenweid | Wolkenweid (Schau, Dorf) | `jakob` | Porträt |

## Halter (9)

| Datei | Figur | Ort | Stimme |
|---|---|---|---|
| [hollerbusch.json](hollerbusch.json) | Hanne Hollerbusch | Kaltfurt | `hollerbusch` |
| [bode.json](bode.json) | Imker Bode | Lindenau | `bode` |
| [gerda.json](gerda.json) | Schmiedin Gerda | Eisenbach | `gerda` |
| [anselm.json](anselm.json) | Pfarrer Anselm | Heiligenbronn | `anselm` |
| [moosgrund.json](moosgrund.json) | Familie Moosgrund | Hof Moosgrund | `moosgrund` |
| [wiebke.json](wiebke.json) | Kapitänin Wiebke Strand | Salzhafen | `wiebke` |
| [ole.json](ole.json) | Hofgärtner Ole | Schloss Rosenhag | `ole` |
| [mathilde.json](mathilde.json) | Dorflehrerin Mathilde | Birkenried | `mathilde` |
| [fritz.json](fritz.json) | Postmeister Fritz | Wegscheid | `fritz` |

## Welt, Abenteuer, Erzähler & Institutionen (11)

| Datei | Figur | Tiefe | Stimme | Bilder |
|---|---|---|---|---|
| [odila.json](odila.json) | Odila vom Bergsee | `hauptfigur` | `odila` | Porträt, 4 Szenen |
| [merle.json](merle.json) | Kundschafterin Merle | `hauptfigur` | `merle` | Porträt |
| [erzaehler.json](erzaehler.json) | Erzähler | `hauptfigur` | `erzaehler` | – |
| [koehler.json](koehler.json) | Der alte Köhler | `nebenfigur` | `koehler` | – |
| [fischerin.json](fischerin.json) | Die Fischerin | `nebenfigur` | `fischerin` | – |
| [dorfkinder.json](dorfkinder.json) | Lene, Till und die Dorfkinder | `randfigur` | `lene` | – |
| [abenteuerbuch-autor.json](abenteuerbuch-autor.json) | Autor des Abenteuerbuchs | `randfigur` | – | – |
| [verband.json](verband.json) | Verband der Drachenzüchter | `randfigur` | – | – |
| [hofmarschallamt.json](hofmarschallamt.json) | Hofmarschallamt | `randfigur` | – | – |
| [richter.json](richter.json) | Turnierrichter | `randfigur` | – | Ganzkörper |
| [richterin.json](richterin.json) | Turnierrichterin | `randfigur` | – | Ganzkörper |

## Auftraggeber & Tausch-Züchter (13 Nebenfiguren)

Jede liest ihre Briefe selbst vor; die Stimme heißt wie die Datei.

- **Auftraggeber:** [hildegard.json](hildegard.json) (Gräfin Hildegard von Falkenried), [ruprecht.json](ruprecht.json) (Baumeister Ruprecht), [salome.json](salome.json) (Apothekerin Salome), [hannes.json](hannes.json) (Wirt Hannes), [berta.json](berta.json) (Bürgermeisterin Berta), [tobias.json](tobias.json) (Malermeister Tobias), [gunther.json](gunther.json) (Schmied Gunther), [gundula.json](gundula.json) (Kräuterfrau Gundula)
- **Tausch-Züchter (Deckanfragen):** [alma.json](alma.json) (Züchterin Alma), [dietrich.json](dietrich.json) (Meister Dietrich), [klara.json](klara.json) (Frau Klara), [lambert.json](lambert.json) (Herr Lambert), [mechthild.json](mechthild.json) (Züchterin Mechthild)
