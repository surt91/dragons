# Arten und Hybride

Status: Entwurf · Überarbeitet nach dem [Konzept-Review](../reviews/2026-11-06-konzept-review.md) und der [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md) ([ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md), [ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md)) · Verwandte Dokumente: [Genetik](genetik.md), [Attribute](attribute.md)

## Grundidee: Arten sind stabile Gen-Cluster

Eine Art ist **keine fest verdrahtete Klasse**, sondern eine typische Kombination von Allelen für Bauplan, Element, Haut und Basiswerte. Dadurch entstehen Hybride direkt aus dem Vererbungssystem, ohne Sonderregeln für jede Kombination.

Jede Art definiert:
- typische Allele (die „Rassereinheit“ ergibt sich aus der Übereinstimmung damit),
- einen **Idealstandard** für die Schau: 6–8 Merkmale mit Ausprägungen, deren Allele in der Wildpopulation nur mäßig häufig sind; er beschreibt ein Ideal, nicht den Durchschnitt der Art ([ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md), [Wettbewerbe](wettbewerbe.md#idealstandard-und-standardtafel)),
- Basiswerte für polygene Merkmale,
- Habitatansprüche und Futterbedarf,
- ihre Position im Verwandtschaftsbaum.

## Grundarten

| Art | Bauplan | Element | Stark in | Schwach in | Habitat |
|---|---|---|---|---|---|
| **Glutdrache** | 4 Beine + 2 Flügel | Feuer | Kampf, Odem | schwer, träge | Vulkanhöhle |
| **Frostdrache** | gedrungen, 4 Beine + 2 Flügel, dicker Panzer | Eis | Panzerung, Präzision | Hitze, Geschwindigkeit | Eisgrotte |
| **Wyvern** | 2 Beine, Flügel als Arme, Giftstachel | Gift | Rennen, Wendigkeit | zerbrechlich | Klippenhorst |
| **Funkendrache** | klein, schillernd, 4 Beine + 2 Flügel | Licht | Schau, Geschick | Kampf | Blütenhain |
| **Lindwurm** | flügellos, Schlangenleib, kurze Beine | Erde | Kraft, Panzer, Bodenrennen | kann nicht fliegen | Felsengrund |
| **Himmelsdrache** | sehr lang, fliegt ohne Flügel | Wind | Ausdauer, Schönheit | Nahkampf | Wolkenterrasse |
| **Gezeitendrache** | Flossen, Kiemen | Wasser | Schwimmen, Tauchen | an Land langsam | Lagune |

## Verwandtschaft

```
Ur-Drache
├── Schwingen-Drachen
│   ├── Vierschwinger (vier Beine + Flügel)
│   │   ├── Glutdrache
│   │   ├── Frostdrache
│   │   └── Funkendrache
│   └── Wyvern (zwei Beine, Flügel als Arme)
└── Wurm-Drachen
    ├── Lindwurm
    └── Langdrachen
        ├── Himmelsdrache
        └── Gezeitendrache
```

## Arten im Spiel

Spielbar sind Glutdrache, Wyvern, Funkendrache, Lindwurm ([ADR 0017](../entscheidungen/0017-lindwurm-als-vierte-art.md)) und, vorgezogen vor 1.0, der Himmelsdrache ([ADR 0029](../entscheidungen/0029-himmelsdrache-als-fuenfte-art.md)); die Liste steht in `SPIEL_ARTEN` (`packages/kern/src/spiel/daten/arten.ts`). Die drei Arten des Langzeit-Slice sind im Land verbreitet. Lindwurm und Himmelsdrache sind selten: Händler und Deckkatalog bieten sie erst ab einem Ruf zusätzlich an, den Himmelsdrachen später als den Lindwurm. Der Lindwurm kreuzt sich ohne Ritual nur mit dem Wyvern; daraus schlüpft der Kriechwyvern mit Stummelflügeln. Den Lindwurm züchtet kein Rivale, den Himmelsdrachen nur Zwinger Kaltfurt.

Der Himmelsdrache fliegt ohne Flügel (Bauplan „himmel“, Anlage flügellos `w/w`) und startet deshalb im Flugrennen; dort ist er auf der Langstrecke stark (Ausdauer) und sonst Mittelfeld. Im Zielschießen liegen ihm die Weitziele (weiter Odem). Kraft und Panzer sind die schwächsten aller Arten. Ohne Ritual kreuzt er sich mit keiner spielbaren Art: Wyvern, Glut- und Funkendrache sind zu fern (Distanz 5 und 6), der Lindwurm ist nah (Distanz 3), aber Erde und Wind sind ein Element-Gegensatz. Sein Hybrid mit dem Funkendrachen (Polarlichtdrache) bleibt bis zum Ritual gesperrt, der Sturmdrache wartet auf den Gezeitendrachen.

## Kompatibilität

Die Kreuzbarkeit hängt von der **genetischen Distanz** (Anzahl der Kanten im Verwandtschaftsbaum) und vom **Element-Gegensatz** ab.

| Distanz | Beispiel | Ergebnis |
|---|---|---|
| 2 | Glutdrache × Funkendrache, Himmelsdrache × Gezeitendrache | fruchtbare Hybride |
| 3 | Glutdrache × Wyvern, Funkendrache × Wyvern, Lindwurm × Gezeitendrache | F1 fruchtbar, Schlupfrate reduziert |
| 4 | Wyvern × Lindwurm | F1 meist steril (wie ein Maultier), selten fruchtbar |
| ≥ 5 | Glutdrache × Lindwurm, Funkendrache × Himmelsdrache | nur mit Ritual/Alchemie |
| Element-Gegensatz | Glutdrache × Frostdrache (trotz Distanz 2) | zusätzlich erschwert: nur mit Ritual, instabil |

Element-Gegensätze (Entwurf): Feuer ↔ Eis, Erde ↔ Wind.

Die Vierschwinger bilden eine eigene Gruppe. So hängen vierbeinige Arten nicht unter dem zweibeinigen Wyvern, und Glutdrache, Wyvern und Funkendrache sind untereinander kreuzbar (wichtig für den [Vertical Slice](../roadmap.md)).

Hybrid-Elemente (Blitz, Magma, Dampf) sind zunächst mischerbig und spalten auf. Reinerbig züchtbar werden sie erst über eine Mutation ([Genetik](genetik.md#mutationen-und-atavismen)).

### Ritual

Das Ritual kommt mit dem Alchemisten nach 1.0; im Langzeit-Slice ist es gesperrt. Die Regel steht schon fest, damit die Zahlen zusammenpassen (entschieden 2026-11-11):

- **Ein Ritual wirkt je Verpaarung.** Es macht die Kreuzung ferner Arten (ab Distanz 5) und gegensätzlicher Elemente möglich.
- **Es hebt für dieses Gelege die Unfruchtbarkeit von Ritual-Hybriden auf.** Ein Tier aus einer Ritual-Kreuzung ist ohne Ritual praktisch steril. Mit Ritual zählt sein niedriger Fruchtbarkeitsfaktor nicht.
- **Warum:** Ohne diese Regel bräuchte ein Gelege aus zwei Ritual-Hybriden Hunderte Versuche, und ein Hybrid-Element wie Magma oder Polarlicht ließe sich nie festigen. Das Ziel bleibt, dass gezielte Zucht ein Hybrid-Element in zwei bis vier Gelegen fixiert.
- Betroffen ist die erste Generation: Die Kinder zweier Ritual-Hybride sind untereinander wieder fruchtbar. Eine Ritual-Linie braucht den Alchemisten also für die Kreuzung selbst und für die Weiterzucht der ersten Generation.

## Beispiel-Hybride

| Kreuzung | Hybrid | Besonderheit |
|---|---|---|
| Glutdrache × Wyvern | Glutwyvern | wendiger Feuerspucker; fruchtbar, Schlupfrate reduziert |
| Glutdrache × Funkendrache | Funkenglut | kleiner, schillernder Feuerdrache; fruchtbar |
| Wyvern × Lindwurm | Kriechwyvern | Stummelflügel (`W/w`), gleitet statt zu fliegen; meist steril |
| Himmelsdrache × Gezeitendrache | Sturmdrache | Element Blitz entsteht aus Wind + Wasser |
| Glutdrache × Lindwurm | Magmawurm | nur per Ritual; Element Magma aus Feuer + Erde |
| Glutdrache × Frostdrache | Dampfdrache | nur per Ritual, instabil, extrem selten |
| Funkendrache × Himmelsdrache | Polarlichtdrache | nur per Ritual; Schau-Juwel mit Schillern |

Im Spiel tragen Mischlinge diesen Namen, wenn die beiden Arten des Hybrids zusammen den größten Teil ihrer Abstammung ausmachen (`HYBRIDE`, `HYBRID_MINDESTANTEIL` in `packages/kern/src/daten/verwandtschaft.ts`). Alle übrigen heißen „Mischling“; woraus sie bestehen, steht getrennt daneben („Funkendrache × Wyvern“).

## Von der Kreuzung zur Rasse

1. **F1** – einheitlich, oft vital (Heterosis), aber genetisch gemischt.
2. **F2** – spaltet nach Mendel auf: große Vielfalt, viele Fehlschläge, einige Glückstreffer.
3. **Stabilisieren** – über mehrere Generationen selektieren, bis die gewünschten Merkmale reinerbig sind; dabei die Inzucht im Blick behalten.
4. **Anerkennung in Stufen** ([ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md)) – Vor der eigenen Rasse stehen zwei Zwischenziele. Jede Stufe bringt eine eigene Schauklasse und einen Eintrag auf der Standardtafel. Es zählen Tiere aus eigener Zucht im Stall und die im **Zuchtbuch** eingetragenen Tiere bei Haltern ([ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md), [Zuchtbuch](drachenleben.md#halter-schlupfbriefe-und-zuchtbuch)).

   | Stufe | Kriterien | Stand |
   |---|---|---|
   | **Farbschlag** | mindestens 3 lebende Tiere aus eigener Zucht (im Stall oder im Zuchtbuch) aus mindestens 2 Generationen; alle reinerbig für dieselbe Ausprägung eines sichtbaren Mendel-Merkmals, die vom Standard der Art abweicht (zum Beispiel Albino); Inzuchtkoeffizient jedes Tiers unter 0,25 | Langzeit-Slice (Startwerte) |
   | **Schlag** | Zwischenziel zwischen Farbschlag und Rasse; die Kriterien sind noch offen | Phase 5 |
   | **Rasse** | mindestens 6 eingetragene Tiere über mindestens 3 Generationen; Merkmals-Einheitlichkeit über einem Schwellenwert; Inzuchtkoeffizient unter einer Obergrenze | Phase 5 |

   - **Farbschlag im Langzeit-Slice:** Anmeldung beim Verband für 100 Gold; der Spieler benennt den Farbschlag. Lohn: Urkunde, Ruf +10 und ein Eintrag auf der Standardtafel. Die eigenen Schauklassen für Farbschlag, Schlag und Rasse folgen in Phase 5.
   - Mit Zuchtbuch, Rückdeckung und Auswahl am Ei wird der Farbschlag zum erreichbaren Ziel der ersten Jahre. Eine Rasse mit eingekreuztem Merkmal bleibt ein Ziel für eine lange Partie ([ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md#konsequenzen)).
5. Der **Zuchtverband leitet den Rassestandard aus den eingereichten Tieren ab** (Mittelwert und Toleranz der Merkmale). Der Spieler benennt die Rasse und gewichtet, welche Merkmale der Standard betont. Passgenau auf die eigenen Spitzentiere zuschneiden kann er ihn aber nicht. Offen ist, wie diese Regel zum Grundsatz aus ADR 0011 passt, dass ein Standard ein Ideal beschreibt und nicht den Durchschnitt.
6. Auf Schauen gibt es danach eine eigene Klasse. Ihr Preisgeld wächst mit der Zahl der Teilnehmer, die Rasse lohnt sich also erst richtig, wenn auch Rivalen sie züchten.

## Wildfänge

- Expeditionen in verschiedene Regionen bringen **wilde Drachen** mit unbekannten Genen. Auf eigenen [Ausflügen](drachenleben.md#ausflüge) findet man selten auch ein Wildei.
- Wilde Drachen sind schwer zu zähmen (sie beginnen mit der Bindungsstufe „Scheu“), aber genetisch vielfältig: frisches Blut gegen Inzucht und eine Quelle für seltene Allele und Atavismen.
- **Wildfang-Reisen (gebaut, [ADR 0051](../entscheidungen/0051-wiederholbare-wildfang-reisen.md)):** Sind „Die wilden Weiden“ gelungen, gibt es je Art eine Region, in die immer wieder ein trainierter Drache ziehen kann. Die Reise ist teuer, das Gold ist auch bei einem Fehlschlag weg, und danach ruht die Region. Das Tier trägt verdeckt seltene Allele; sein Verkauf deckt die Kosten nie. Regeln: `WILDFANGREISE`, Regionen: `EXPEDITIONEN`.
