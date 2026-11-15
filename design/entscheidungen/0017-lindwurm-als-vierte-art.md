# 0017 – Der Lindwurm als vierte Art

- Status: vorgeschlagen (Punkt 6 „Rennen“ wartet auf die Entscheidung des Auftraggebers; Annahmen sind markiert)
- Datum: 2026-11-15
- Ergänzt: [ADR 0011](0011-zucht-mit-ertrag.md) (Idealstandard, Liga-Leiter), [ADR 0012](0012-jedes-ei-erzaehlt.md) (Händler, Deckkatalog, Geräte am Ei)
- Betrifft: [Arten und Hybride](../systeme/arten-und-hybride.md), [Genetik](../systeme/genetik.md), [Wettbewerbe](../systeme/wettbewerbe.md), [Roadmap](../roadmap.md) Phase 5 „4 Arten“
- Vorarbeit: [Code-Review](../reviews/2026-11-14-code-review.md) F4

## Kontext

Phase 5 verlangt vier spielbare Arten. Der Kern kannte den Lindwurm bisher nur als Genetik:

- Vorhanden: Gen-Cluster mit flügelloser Anlage `w/w` und verdeckten Flügelform-Genen, Referenz-Aussehen, Platz im Verwandtschaftsbaum, Gelegegröße 1, Grundpreis, Eiform. Die Darstellung zeichnet ihn.
- Es fehlte alles, was ihn spielbar macht: Idealstandard, NPC-Werte, Artklasse, Händler und Deckkatalog.
- Die spielbaren Arten standen in zwei Listen (`SLICE_ARTEN`, `ARTKLASSEN`). Tabellen je Art waren `Partial`, fehlende Einträge fielen still auf den Funkendrachen zurück (F4).

Der Lindwurm kann nicht fliegen. Heute läuft er jedes Rennen mit dem Abzug für flugunfähige Drachen (mal 0,75). Ein gepflegtes Wildtier kommt damit im Sprint auf etwa 21 Punkte. Zum Vergleich: Glutdrache 22, Funkendrache 37, Wyvern 52. Er wäre in jedem Rennen chancenlos. Das Konzept nennt ihn aber „stark in Bodenrennen“.

## Entscheidung

1. **Eine Liste der spielbaren Arten.** `SPIEL_ARTEN` in `spiel/daten/arten.ts`, dazu `SPIEL_ART` mit den Daten je Art. Alle Tabellen je Art sind vollständige `Record`s über diese Liste. Fehlt einer Art ein Eintrag, meldet das der Compiler. Der Himmelsdrache bleibt im Genetik-Katalog, aber nicht im Spiel; für ihn gilt weiter der Durchschnittsstandard.
2. **Idealstandard des Lindwurms** mit sieben Zuchtzielen: rostroter Grundton, glatter Rücken, Keulenschwanz, normale statt stumpfe Schnauze, deutlicher Musterkontrast, mittlere Mustergröße, kleiner Kopfkamm. Die Zahlen stehen in `IDEALSTANDARD` (`spiel/daten/standard.ts`). Wildtiere erreichen dieselbe Spanne der Standardtreue wie die anderen Arten; der Test dazu gilt jetzt für alle vier.
   - *Annahme:* Nur der glatte Rücken ist rezessiv. Der Wildtyp des Lindwurms steht an Schwanz und Muster schon ganz unten in der Dominanzreihe, ein zweites rezessives Ziel ginge nur mit einem anderen Aussehen der Art. Die Keule zeigt sich mischerbig und zählt deshalb nur halb. Für das Labor bleiben beim Lindwurm die verdeckten Flügel.
   - Im Wildbestand sind kleine Kämme jetzt etwas häufiger und Geweihe seltener, damit die Spanne stimmt.
3. **Verdeckte Flügel** folgen dem Genmodell aus der [Genetik](../systeme/genetik.md):
   - Am Tier sieht man nichts: `w/w` ist flügellos und verdeckt Spannweite und Flügelform.
   - Der Skelettspiegel liest die verdeckten Gene trotzdem und nennt sie „verdeckt: Segelflügel“. Mischerbige Flügelanlage heißt „Stummelflügel“.
   - Ohne Ritual kreuzbar ist nur Wyvern × Lindwurm (Distanz 4). Daraus schlüpft der Kriechwyvern: zweibeinig, Stummelflügel, fliegt nicht, Fruchtbarkeit 0,1. Aus zwei fruchtbaren Kriechwyvern schlüpfen wieder fliegende Enkel, manche mit der Flügelform des Lindwurms.
   - Glutdrache × Lindwurm und Funkendrache × Lindwurm (Distanz 5) bleiben gesperrt, bis das Ritual kommt.
   - Die vorhandene Kreuzbarkeits- und Hybridlogik lieferte das schon. Neue Tests halten es fest.
4. **Der Lindwurm ist eine seltene Art.** Die drei Arten des Langzeit-Slice sind „verbreitet“: Sie stehen im gemischten Angebot von Händler und Deckkatalog, sind Lieblingsarten der Rivalen und treten in der offenen Klasse der NPCs an.
   - *Annahme:* Ab Ruf 25 (Zugang zur Regionalliga) bringt der Händler bei jeder Auffrischung zusätzlich einen Lindwurm mit. Der Deckkatalog führt je Jahreszeit zusätzlich einen Lindwurm-Rüden „aus Felsengrund“. Darunter sieht man ihn nicht.
   - Zusätzlich statt anstelle: Das Angebot der verbreiteten Arten bleibt dasselbe, auch für denselben Seed. Ein neuer, benannter Zufallsstrom erzeugt den Lindwurm beim Händler.
   - Der Preis folgt dem vorhandenen Grundwert der Art.
   - Die Gründer bleiben Funkendrachen. Die Rivalen behalten ihre Lieblingsarten.
   - Jede spielbare Art hat ihre Artklasse, also auch der Lindwurm. Sein Feld besteht aus Lindwürmern, die Stärke folgt wie bei den anderen aus dem Standard.
   - Halter haben Vorlieben nach Disziplin, nicht nach Art. Dort ist nichts zu tun.
   - Habitate kommen laut [Wirtschaft](../systeme/wirtschaft-und-progression.md) nach 1.0. Der Felsengrund bleibt bis dahin offen.
5. **Werte** kommen aus den vorhandenen Daten: Potenziale aus dem Gen-Cluster (kräftig, gepanzert, ausdauernd im Leben, wenig wendig), Gelege mit einem Ei (ADR 0007), lange Lebensdauer, Größe aus Leibform und Masse-Gen, Grundpreis, Eiform. Die NPC-Rennwerte sind an erzeugten Wildtieren gemessen. Einen Futterbedarf je Art gibt es für keine Art; das bleibt offen.
6. **Rennen: offen.** Varianten und Empfehlung unten.

### Rennen: Varianten zur Entscheidung

Das Konzept sagt zweierlei: Rennen bleiben offen für alle Arten (Entscheidung 2026-11-07), und Klassen nach Bauplan entstehen „später als eigene Varianten (Flugrennen, Bodenrennen für Lindwürmer …), sobald es Arten gibt, die nicht fliegen“. Wie das Bodenrennen aussieht, legt es nicht fest. Alle drei Varianten kommen ohne neue Disziplin aus.

| | A: Bodenrennen als Rennklasse | B: Bodenstrecke im Wechsel | C: Bodenrennen offen für alle |
|---|---|---|---|
| Regel | Je Festtag und Liga zwei Rennen auf derselben Strecke: Flugrennen für Flugfähige, Bodenrennen für Flugunfähige (Lindwurm, Kriechwyvern). Wie die Artklassen der Schau. | Ein viertes Streckenprofil „Felspfad“ im Wechsel mit Sprint, Langstrecke und Bergpass. Dort zählen Kraft und Ausdauer, Flügel helfen nicht, Flugunfähige verlieren nichts. | Je Festtag und Liga zusätzlich ein Bodenrennen, offen für alle Arten. Flieger laufen dort ohne Flügel, Kraft und Ausdauer zählen. |
| als Daten | Rennklasse je Bauplan, NPC-Arten je Klasse | Gewichte und Gelände je Strecke, NPC-Arten je Strecke | wie B, dazu eine Veranstaltung mehr je Festtag |
| Lindwurm | an jedem Festtag ein Rennen, gegen andere Lindwürmer | zwei Rennen im Jahr, dort favorisiert | an jedem Festtag ein Rennen, dort favorisiert |
| alte Arten | unverändert | ein Viertel ihrer Rennen wird zum Bodenrennen | neue Startmöglichkeit, Glutdrachen bekommen eine Nische |
| Jahreswertung | bester Platz aus beiden Klassen, wie bei den Artklassen | unverändert | eine Wertung mehr oder bester Platz aus beiden |
| Aufwand App | wenig: Klasse am Anschlagbrett wie bei der Schau | Minispiel braucht eine Bodenstrecke | Minispiel und Anschlagbrett |

**Empfehlung: A.** Sie folgt dem Wortlaut des Konzepts („Klassen nach Bauplan“), nutzt den vorhandenen Weg der Artklassen und lässt die Kennzahlen der alten Arten unberührt. Der Lindwurm schützt sich damit nicht vor schnellen Arten, er fliegt nur nicht. Für die Rennwerte im Bodenrennen genügt zunächst dieselbe Formel ohne Flugabzug. Wer später eine echte Bodenstrecke will, kann B dazunehmen.

## Erwogene Alternativen

- **Lindwurm im gemischten Händlerangebot von Anfang an:** Jedes vierte Tier wäre ein Lindwurm. Der simulierte Spieler und jeder Funkendrachen-Züchter fände seltener passende Tiere und Deckrüden. Das hätte die Kennzahlen der alten Arten verschoben.
- **Ein Rivale mit dem Lindwurm als Lieblingsart:** Er schickte Lindwürmer in die offene Klasse und in Flugrennen. Das schwächte die Felder für alle anderen. Erst sinnvoll, wenn das Rennen entschieden ist.
- **Lindwurm als Gründer:** Der Lehrgang der Gründer (Lehrgen, Albino-Träger) ist auf den Funkendrachen abgestimmt; die Startdrachen-Wahl kommt mit dem Spielstart in Phase 5.

## Konsequenzen

- Positiv: Eine neue Art ist eine Zeile in `SPIEL_ARTEN` und ein Eintrag in jeder Tabelle, die der Compiler verlangt.
- Positiv: Bis Ruf 25 läuft jedes Spiel wie vorher. Danach unterscheiden sich die Spiele nur durch die zusätzlichen Angebote.
- Die Artklassen stehen in der Reihenfolge von `SPIEL_ARTEN` (Glutdrache zuerst, bisher Funkendrache). Das betrifft nur die Anzeige.
- In der Jahreswertung zählt an Artklassen-Festtagen der beste Platz eines Rivalen aus vier statt drei Artklassen. Die Rivalen sammeln dort etwas mehr Punkte.
- Die Langzeit-Probe zeigt danach keine gerichtete Verschiebung bei den alten Arten, nur Streuung zwischen den Läufen; beim Preisgeld der bindungsorientierten Profile 4–5 % weniger, im Rauschen von sechs Seeds ([balancing.md](../balancing.md#lindwurm-als-vierte-art-2026-11-15-zwischenstand)).
- Die App zeigt den Lindwurm schon dort, wo sie über `SLICE_ARTEN` geht (Standardtafel, Farbschlag, Deckkatalog). Händlerhof, Anschlagbrett und Erklärungen brauchen den zweiten Schritt.
- Ein Lindwurm-Gestüt hat ohne Entscheidung zu Punkt 6 im Rennen keine Chance.
