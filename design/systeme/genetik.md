# Genetik und Vererbung

Status: Entwurf · Überarbeitet nach dem [Konzept-Review](../reviews/2026-11-06-konzept-review.md) · Verwandte Dokumente: [Arten und Hybride](arten-und-hybride.md), [Attribute](attribute.md), [Forschung und Wissen](forschung-und-wissen.md)

## Ziele

- Vererbung, die **Regeln folgt, die man lernen kann**: Wer die Mechanik versteht, züchtet besser.
- Überraschungen durch verdeckte Anlagen, ohne dass sie sich willkürlich anfühlen.
- **Zielkonflikte** statt eines einzigen optimalen Drachen.
- Langfristige Ziele: Linien festigen, Hybride stabilisieren, Raritäten erzeugen.

## Grundmodell

- **Diploid**: Jeder Drache trägt jedes Gen doppelt – eine Kopie (Allel) von jedem Elternteil.
- Gene liegen an festen Positionen (**Loci**) auf **8–12 Chromosomen**. Die Position bestimmt die Kopplung (siehe unten).
- Bei jeder Verpaarung erzeugt jeder Elternteil pro Chromosomenpaar durch **Rekombination** ein Chromosom, das an den Nachwuchs weitergegeben wird.
- **Genotyp → Potenzial → Ausprägung**:
  - Der *Genotyp* bestimmt das **Potenzial** (Obergrenze) eines Merkmals.
  - Aufzucht, Futter und Training bestimmen die **Ausprägung** innerhalb dieses Potenzials ([Attribute](attribute.md)).
  - Optische Merkmale werden größtenteils direkt aus dem Genotyp abgeleitet; Futter kann z. B. die Farbintensität verschieben.

## Gen-Typen

| Mechanik | Funktion | Beispiel im Spiel | Spielerischer Effekt |
|---|---|---|---|
| Dominant / rezessiv | Ein Allel überdeckt das andere | Albino (rezessiv) erscheint bei zwei normal gefärbten Eltern | Verdeckte Träger, Überraschungen |
| Intermediär / kodominant | Beide Allele wirken | Rot × Blau → Violett bzw. gefleckt; Flügel `W/w` → Stummelflügel | Neue Kombinationen gezielt züchtbar |
| Polygen (quantitativ) | Wenige Loci mit ungleicher Wirkung addieren sich | Stärke = Basis der Art + 1 Hauptgen + 2 Modifikatoren | Sichtbare Sprünge, dazu Feinschliff |
| Epistasie | Ein Gen maskiert andere | `w/w` (flügellos) verdeckt alle Flügelform-Gene | Verlorenes kehrt durch Kreuzung zurück |
| Pleiotropie | Ein Gen wirkt auf mehrere Merkmale | Breiter Brustkorb: Odem ↑, Wendigkeit ↓ | Zielkonflikte |
| Kopplung | Nahe Loci werden gemeinsam vererbt | Feuerdrüse neben Jähzorn-Gen | „Ballast“ beim Einkreuzen, wertvolle Rekombinanten |
| Geschlechtsgebunden | Loci auf dem Z-Chromosom | Schillern wird über die Mutterlinie anders vererbt als über den Vater | Paarungsrichtung zählt |
| Mutation | Seltene neue Allele | Kristallschuppen, zweiter Kopf | Prestige, Raritätenjagd |
| Atavismus | Fast ausgestorbene Ur-Allele | Vierflügeligkeit | Mythos, Sammelziel |

## Kopplung und Rekombination

- Jeder Locus hat eine Position auf seinem Chromosom (z. B. 0–100 „Drachen-Centimorgan“).
- Die Wahrscheinlichkeit eines Crossing-overs zwischen zwei Loci wächst mit ihrem Abstand (z. B. Haldane-Funktion, maximal 50 %).
- Konsequenz: Wer ein erwünschtes Gen aus einer fremden Linie einkreuzt, holt sich oft benachbarte, unerwünschte Allele mit („Linkage Drag“). Ein Nachkomme, bei dem die Kopplung gebrochen ist, ist besonders wertvoll.
- Die Kopplungskarte ist für den Spieler zunächst unsichtbar und wird durch Forschung aufgedeckt.

## Geschlecht

- **ZW-System** wie bei Vögeln und Reptilien: Weibchen ZW, Männchen ZZ. Gene auf dem Z-Chromosom vererben sich geschlechtsgebunden.
- **Temperatur-Umkehr**: Hohe Bruttemperaturen können genetische ZZ-Männchen zu fruchtbaren Weibchen umkehren – ein Phänomen, das es bei echten Bartagamen gibt. Das gibt der Brutsteuerung strategisches Gewicht ([Aufzucht](aufzucht.md#brut)).
- **Vererbung umgekehrter Weibchen**: Ein temperatur-umgekehrtes ZZ-Weibchen gibt nur Z-Chromosomen weiter. Mit einem ZZ-Männchen verpaart, ist der gesamte Nachwuchs genetisch männlich (ZZ); ob daraus Weibchen schlüpfen, entscheidet wieder die Bruttemperatur. Damit lassen sich Z-gebundene Merkmale gezielt über die Mutterlinie weitergeben, und das Geschlechterverhältnis wird zu einer echten Brutentscheidung.

## Inzucht

- Für jeden Drachen wird aus dem Stammbaum ein **Inzuchtkoeffizient** (nach Wright) berechnet.
- **Vorteil**: Höhere Reinerbigkeit → Merkmale werden fixiert, der Nachwuchs wird vorhersagbarer.
- **Nachteile entstehen emergent, nicht als pauschaler Malus**: Neben den benannten Erbkrankheiten gibt es 10–15 verdeckte **Last-Loci** mit rezessiven Kleinwirkungen auf Fruchtbarkeit, Schlupfrate, Konstitution und **Symmetrie** (sichtbar und auf Schauen bestraft). Wildtiere tragen sie meist mischerbig, Inzucht macht sie reinerbig. Die Inzuchtdepression ist damit dasselbe Puzzle wie der Rest: Träger erkennen (Blutprobenkasten), gezielt auskreuzen.
- Der Inzuchtkoeffizient ist eine **Anzeige und Frühwarnung**, er verursacht selbst keine Effekte. Er steht schon im einfachen Zuchtbuch ([Forschung und Wissen](forschung-und-wissen.md)).
- Gegenmittel: **frisches Blut** durch Wildfänge, Zukäufe oder Deckdienste.

### Erbkrankheiten (erste Ideen)

| Name | Erbgang | Wirkung |
|---|---|---|
| Glutlosigkeit | rezessiv | Elementdrüse funktionslos, kein Odem |
| Schuppenfäule-Anfälligkeit | rezessiv | Panzerung und Glanz ↓, häufiger krank |
| Flügelkrümmung | rezessiv, polygen moduliert | Flugleistung ↓ |
| Brüchiges Horn | intermediär | Hörner splittern, Abzug auf Schauen |
| Kümmerwuchs | rezessiv | Endgröße stark reduziert |

## Heterosis

- Kreuzungen genetisch weit entfernter Linien bringen in der ersten Generation einen **Vitalitätsbonus** auf Konstitution, Fruchtbarkeit und Schlupfrate – bewusst **nicht** auf Leistungsattribute. Sonst wäre „zwei Inzuchtlinien halten und nur F1 starten lassen“ die dominante Strategie und würde dem Ziel einer reinerbigen Rasse entgegenlaufen.
- F1-Kreuzungen haben trotzdem ihren Platz: als **Gebrauchskreuzungen** für Aufträge, die Leistung statt Rassereinheit verlangen ([Wirtschaft](wirtschaft-und-progression.md#aufträge)).
- Der Effekt verfliegt in den Folgegenerationen, wenn die Linien wieder enger werden.

## Mutationen und Atavismen

- Pro Nachkomme und Locus gibt es eine sehr kleine Mutationswahrscheinlichkeit.
- Mutationen erzeugen meist kleine Verschiebungen, selten völlig neue Allele (z. B. Kristallschuppen, zweiter Kopf).
- **Atavismen** sind rezessive Ur-Allele, die in Wildpopulationen in sehr geringer Frequenz vorkommen. Wer sie sammelt und kombiniert, kann Ur-Merkmale wiederbeleben.
- Optional: Umweltfaktoren (seltenes Futter, besondere Brutorte) erhöhen die Mutationsrate leicht.
- **An die Nachkommenzahl anpassen** ([ADR 0007](../entscheidungen/0007-wenige-drachen-tiefe-bindung.md)): Über eine Partie entstehen eher Dutzende als Hunderte Eier. Seltenes muss sich trotzdem erleben lassen. Balancing-Ziele:
  - etwa eine bemerkenswerte Mutation je 15–25 Eier
  - ein Hybrid-Element lässt sich bei gezielter Zucht in 2–4 Gelegen fixieren
- **Mutation als Ereignis je Ei** (Vorschlag 6 der [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md#zu-6--seltene-ereignisse-und-fehler-im-kern), Startwerte aus [ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md)): Eine bemerkenswerte Mutation ist ein eigenes Ereignis mit 5 % Chance je Ei. Die Rate je Locus bleibt dagegen klein, denn eine höhere Rate je Locus würde auch Defekt-Allele und die Erblast vervielfachen. Nach den bisherigen Regeln lag die gemessene Häufigkeit weit unter dem Balancing-Ziel ([balancing.md](../balancing.md#langzeit-probe-über-15-spieljahre-2026-11-11)).
- **Hybrid-Fixierung:** Startwert 0,1 je Keimzelle bei mischerbigen Trägern statt bisher 0,01.
- **Hybrid-Elemente fixieren**: Elemente wie Blitz (Wind/Wasser) oder Magma (Feuer/Erde) entstehen kodominant aus zwei verschiedenen Allelen. Sie spalten in der F2 deshalb immer wieder auf (1 : 2 : 1) – eine bewusste Mendel-Lektion. Bei mischerbigen Trägern entsteht mit kleiner Wahrscheinlichkeit per Mutation ein echtes, reinerbig züchtbares Allel (`Blitz`, `Magma` …), das die Funkenkammer erkennt. Erst damit kann eine Linie mit Hybrid-Element als Rasse anerkannt werden.

## Prägung durch die Umwelt (Epigenetik light)

- Die **Brutumgebung** verschiebt die Ausprägung leicht: Ein Ei aus der Vulkanhöhle verstärkt die Feueranlage, ein Ei aus der Eisgrotte die Kälteresistenz.
- Die Lebensumstände der Mutter wirken abgeschwächt auf die nächste Generation (z. B. gut genährte Mütter → kräftigere Schlüpflinge).
- Der Effekt ist klein und wirkt **höchstens eine Generation**, damit die Genetik das Hauptwerkzeug bleibt.

## Zweiter Vererbungskanal: Kultur

- Techniken und Tricks (Kampfmanöver, Flugfiguren, Präsentationsposen) werden **nicht genetisch** vererbt, sondern von **Mentoren** gelernt.
- Ältere Drachen im Gestüt geben ihr Können an junge weiter – Champions bleiben auch im Ruhestand wertvoll.
- Die Lernfähigkeit (Intelligenz) ist wiederum genetisch.

## Herkunft der Allele

Jedes Allel trägt seine Herkunft, z. B. „Wildfang Nebelmoor, Jahr 3“ oder „Mutation bei Glutherz, Jahr 7“. Das Zuchtbuch zeigt, über welche Ahnen ein Merkmal kam (`merkmalsspur`): Schritt für Schritt nur so weit, wie die Genotypen der Ahnen sicher bekannt sind; eine Mutation nur, wenn beide Eltern bekannt sind. Das gibt Stoff für Geschichten und den Codex und kostet kaum Aufwand.

## Gen-Katalog (erster Entwurf)

Grobe Struktur; Anzahl und Lage der Loci werden im Prototyp festgelegt. Richtwert: 40–60 Loci insgesamt, davon 10–15 verdeckte Last-Loci. Polygene Merkmale haben je **ein Hauptgen und zwei Modifikatoren** (z. B. `STR-H`, `STR-M1`, `STR-M2`). Angezeigt werden sie zunächst als Summe je Strang (mütterlich/väterlich), Einzelloci erst mit dem Kartentisch der Erbfolge.

| Gruppe | Loci (Beispiele) | Typ |
|---|---|---|
| Bauplan | `LIMB` Gliedmaßen (vierbeinig / zweibeinig / beinlos), `WING` Flügelanlage (`W`/`w`, intermediär), `WSPAN` Spannweite, `WSHAPE` Flügelform, `BODY` Leibform (gedrungen ↔ langgestreckt), `FIN` Flossen | Mendel + polygen, epistatisch |
| Kopf | `HORN` Hornform, `HORNN` Hornanzahl, `CREST` Kamm, `SNOUT` Schnauzenlänge | Mendel + polygen |
| Element | `ELEM` Elementtyp (Feuer, Eis, Gift, Wasser, Wind, Erde, Licht), `GLAND` Drüsenfunktion | kodominant, rezessive Defekte |
| Farbe | `HUE` Grundton, `SAT` Sättigung, `MEL` Melanin (Melanismus), `ALB` Albino, `IRI` Schillern (Z-gebunden) | polygen + Mendel |
| Muster | `PAT` Mustertyp, `PSCALE` Mustergröße, `PCONT` Kontrast | Parameter für prozedurale Muster |
| Leistung | `STR` Stärke, `MASS` Masse, `END` Ausdauer, `AGI` Wendigkeit, `SPD` Geschwindigkeit, `ARM` Panzerung, `BRK` Odem-Kraft, `BRW` Odem-Reichweite, `PRE` Präzision – je 3 Loci | polygen |
| Wesen | `BRAVE` Mut, `AGGR` Aggression, `CALM` Gelassenheit, `AMBI` Ehrgeiz, `INT` Intelligenz (3 Loci) | polygen, teils gekoppelt |
| Zucht | `FERT` Fruchtbarkeit, `CLUTCH` Gelegegröße, `LIFE` Lebensdauer, `CARE` Brutpflege | polygen |
| Gesundheit | Erbkrankheiten (siehe oben), `CONST` Konstitution (3 Loci), Last-Loci `LAST1–15` | rezessiv / polygen |

## Umsetzungsstand (packages/kern, 2026-11-07)

Der Genetik-Kern ist umgesetzt (Roadmap Phase 2). Wo das Konzept offen war, gilt jetzt:

- **60 Loci** auf 10 Autosomen plus Z.
- **Geteilte Modifikatoren:** Jedes Leistungsattribut hat ein Hauptgen und zwei Modifikatoren. Die Modifikatoren sind acht „Körpersystem“-Gene, die mehrere Attribute zugleich beeinflussen. Daraus ergibt sich auch die Pleiotropie (Brustkorb, Panzerschuppen, großes Gehirn).
- **Aussehen über Formvorlagen:** Die Allele von Leibform, Kopfform und Farbschlag tragen ganze Parametersätze. Mischerbige Tiere erhalten den Mittelwert, beim Farbton auf dem Farbkreis. Glutrot × Türkis ergibt dadurch ein Olivgrün; ob das gewollt ist, ist ein Balancing-Punkt.
- **Bauplan:** ergibt sich aus Gliedmaßen und Leibform. **Größe:** aus dem Masse-Hauptgen.
- **Erbkrankheiten:** Glutlosigkeit, Schuppenfäule und Kümmerwuchs sind defekte Allele an bestehenden Genen, keine eigenen Loci.
- **Zucht-Gene:** je ein vierstufiger Locus statt polygen.
- **Mutationsrate:** 5·10⁻⁵ je Locus und Keimzelle, meist ein kleiner Schritt innerhalb einer Allel-Familie. Mischerbige Hybrid-Element-Träger fixieren das Hybrid-Allel mit 1 % je Keimzelle (Grundparameter in `packages/kern/src/daten/parameter.ts`; das Spiel setzt einen höheren Wert, siehe nächste Zeile).
  - Seit dem Langzeit-Slice umgesetzt (`SELTENE_EREIGNISSE` in `packages/kern/src/spiel/daten/zucht.ts`): zusätzlich eine bemerkenswerte Mutation als eigenes Ereignis je Ei, die Rate je Locus bleibt; höhere Hybrid-Fixierung je Keimzelle ([Mutationen und Atavismen](#mutationen-und-atavismen)).
- **Temperatur-Umkehr:** steigt linear zwischen 32 und 36 °C.
- **Heterosis:** abhängig vom Anteil mischerbiger Loci (Wildtiere ≈ 0,45, F1 zweier Arten ≈ 0,7).
- **Kopplung im Wildbestand:** Glutdrachen tragen Feuerdrüse und Jähzorn meist auf demselben Strang. Flügelanlage und Flügelform liegen 48 cM auseinander, damit verdeckte Flügel eines Lindwurms bei Kreuzungen wieder auftauchen können.
- **Verdeckte Flügel des Lindwurms** ([ADR 0017](../entscheidungen/0017-lindwurm-als-vierte-art.md)): Am Tier ist nichts zu sehen. Der Skelettspiegel nennt die verdeckten Gene „verdeckt: Segelflügel“, die mischerbige Flügelanlage „Stummelflügel“. Aus zwei fruchtbaren Kriechwyvern schlüpfen wieder fliegende Enkel, oft mit der Flügelform des Lindwurms.
- **Neues Hybrid-Element „Polarlicht“** (Licht + Wind), passend zum Polarlichtdrachen.
- **Noch nicht umgesetzt:**
  - Hornanzahl (`HORNN`), Flossen (`FIN`), Ausprägung und Aufzucht, Prägung durch den Brutort, Prognosen
  - Gen-Cluster für Frost- und Gezeitendrache
  - Darstellung von Kristallschuppen, Vierflügeligkeit und Asymmetrie (fehlt noch im Vertrag `Aussehen`)

## Datenmodell-Skizze

Technologieneutral als Pseudocode – Ausgangspunkt für den Simulationskern.

```ts
interface LocusDef {
  id: string;            // z. B. "WING"
  chromosome: number | "Z";
  position: number;      // 0..100, bestimmt die Kopplung
  kind: "mendel" | "additive" | "element" | "parameter";
  alleles: AlleleDef[];  // inkl. Dominanzbeziehungen bzw. Effektgrößen
}

interface Genome {
  // pro Chromosom zwei Stränge (mütterlich / väterlich)
  chromosomes: [Strand, Strand][];
}

// Vererbung: pro Elternteil und Chromosomenpaar ein rekombinierter Strang
function inherit(mother: Genome, father: Genome, rng: Rng): Genome;

// Phänotyp: Genotyp + Umwelt + Aufzucht → sichtbare Merkmale und Werte
function express(genome: Genome, upbringing: Upbringing): Phenotype;
```

## Offene Punkte

- Wie viele Loci insgesamt? Genug für Tiefe, wenig genug für eine verständliche Gen-Ansicht (Richtwert jetzt 40–60).
- Heritabilität je Merkmal: Wie stark wirkt die Umwelt im Vergleich zur Genetik?
- Bleiben Mutationen mit dem Startwert von 5 % je Ei besonders, oder werden sie gewöhnlich? Das muss der Spieltest zeigen.
