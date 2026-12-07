# 0017 – Der Lindwurm als vierte Art

- Status: angenommen (Rennen: Variante A vom Auftraggeber am 2026-11-15 gewählt; die markierten Annahmen hat er nicht beanstandet, sie bleiben zur Beobachtung)
- Datum: 2026-11-15
- Geändert durch: [ADR 0044](0044-bodenrennen-ohne-tore.md), [ADR 0037](0037-mechanik-entschlackung-vor-1-0.md) (eine Schau je Liga statt Artklassen) – was dort entschieden ist, gilt vor diesem ADR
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
6. **Rennen: Bodenrennen als eigene Rennklasse** (Variante A, Nachtrag unten).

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

**Empfehlung: A.** Gewählt am 2026-11-15. Sie folgt dem Wortlaut des Konzepts („Klassen nach Bauplan“), nutzt den vorhandenen Weg der Artklassen und lässt die Kennzahlen der alten Arten unberührt. Der Lindwurm schützt sich damit nicht vor schnellen Arten, er fliegt nur nicht. Für die Rennwerte im Bodenrennen genügt zunächst dieselbe Formel ohne Flugabzug. Wer später eine echte Bodenstrecke will, kann B dazunehmen.

### Nachtrag 2026-11-15: das Bodenrennen

Der Auftraggeber hat Variante A gewählt. Umsetzung im Kern:

- **Rennklasse als Daten.** `RENNKLASSEN` (`spiel/daten/wettbewerb.ts`) beschreibt Flug- und Bodenrennen: wer startet, Gewichte je Strecke, Masse-Schwelle, ob Rivalen ihre Lieblingsart schicken. Jede Veranstaltung trägt ihre Klasse im Feld `rennklasse`; die ID bekommt nur einen eindeutigen Zusatz. Das Flugrennen behält seine bisherige ID.
- **Wer wo startet, folgt aus dem Aussehen.** Ein Drache, der fliegt, startet im Flugrennen, alle anderen im Bodenrennen. So läuft ein Kriechwyvern am Boden, und ein Lindwurm-Nachkomme mit zurückgekehrten Flügeln fliegt.
- **Am Boden zählen Kraft, Ausdauer und Panzer.** Kraft schiebt den Leib, Ausdauer trägt über die Langstrecke, der Panzer schützt im Geröll des Bergpasses. Schwere Leiber bremsen erst spät, einen Flugabzug gibt es nicht.
- **Die Felder bestehen aus Lindwürmern von Gastgestüten.** Kein Rivale züchtet Lindwürmer. Die Artklasse Lindwurm und das Bodenrennen bestreiten deshalb acht Gastgestüte aus dem Felsengrund (`GAST_GESTUETE`); aus ihnen kommen auch die Lindwurm-Deckrüden. Die Stärke der Felder folgt wie sonst aus den Werten der Art und dem Niveau der Liga.
- **Das Bodenrennen zählt wie das Rennen der Liga:** gleiches Preisgeld, gleiche Pokale und Meistertitel, gleiche Ruf-Regeln.
- **Keine eigene Wertungstabelle.** In der Jahreswertung zählt je Festtag der beste Platz eines Gestüts aus beiden Rennklassen, wie bei den Artklassen der Schau. Eine eigene Tabelle hätte die Jahreswertung um drei Wertungen und drei Ehrungen je Jahr aufgebläht. Die Gastgestüte stehen nicht in der Wertung. So gewinnen die Rivalen durch die neuen Klassen keine Punkte; mit Rivalen im Feld lag das Preisgeld der bindungsorientierten Profile in der Probe 4–8 % tiefer.
- **Techniken je Rennklasse.** Blitzstart, Thermikflug und Steilkurve gelten im Flugrennen. Für das Bodenrennen gibt es Schnellstoß, Gleichschritt und Geröllgang. Wer nicht in der Rennklasse startet, lernt ihre Techniken nicht.
- **Folge für die alten Arten:** Ihre Flugrennen, Schauen und Wertungen bleiben gleich.

## Erwogene Alternativen

- **Lindwurm im gemischten Händlerangebot von Anfang an:** Jedes vierte Tier wäre ein Lindwurm. Der simulierte Spieler und jeder Funkendrachen-Züchter fände seltener passende Tiere und Deckrüden. Das hätte die Kennzahlen der alten Arten verschoben.
- **Ein Rivale mit dem Lindwurm als Lieblingsart:** Er schickte Lindwürmer in die offene Klasse und in Flugrennen. Das schwächte die Felder für alle anderen. Erst sinnvoll, wenn das Rennen entschieden ist.
- **Lindwurm als Gründer:** Der Lehrgang der Gründer (Lehrgen, Albino-Träger) ist auf den Funkendrachen abgestimmt; die Startdrachen-Wahl kommt mit dem Spielstart in Phase 5.

## Konsequenzen

- Positiv: Eine neue Art ist eine Zeile in `SPIEL_ARTEN` und ein Eintrag in jeder Tabelle, die der Compiler verlangt.
- Positiv: Händler, Deckkatalog und Flugrennen der alten Arten bleiben für denselben Seed gleich. Ab Ruf 25 verschieben die zusätzlichen Angebote die Nummern späterer Tiere; danach weichen die Spiele zufällig voneinander ab.
- Die Artklassen stehen in der Reihenfolge von `SPIEL_ARTEN` (Glutdrache zuerst, bisher Funkendrache). Das betrifft nur die Anzeige.
- Die Langzeit-Probe mit 12 Seeds zeigt bei den alten Arten keine gerichtete Verschiebung; die ersten zwei Jahre verlaufen gleich ([balancing.md](../balancing.md#lindwurm-als-vierte-art-und-bodenrennen-2026-11-15)). Ein Lindwurm-Gestüt steigt die Leiter ähnlich schnell auf wie ein Funkendrachen-Gestüt.
- Die App zeigt den Lindwurm seit ihrem eigenen Schritt (Standardtafel, Händler, Deckkatalog, Artklasse, verdeckte Flügel). Für das Bodenrennen braucht sie Plakat, Minispiel am Boden und Ergebnis.
- Neu im Spiel ist der Name eines Hybrids: Tiere aus einer benannten Kreuzung heißen nicht mehr „Mischling“, sondern zum Beispiel „Kriechwyvern“ (`HYBRIDE`).
