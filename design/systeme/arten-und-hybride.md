# Arten und Hybride

Status: Entwurf · Überarbeitet nach dem [Konzept-Review](../reviews/2026-11-06-konzept-review.md) · Verwandte Dokumente: [Genetik](genetik.md), [Attribute](attribute.md)

## Grundidee: Arten sind stabile Gen-Cluster

Eine Art ist **keine fest verdrahtete Klasse**, sondern eine typische Kombination von Allelen für Bauplan, Element, Haut und Basiswerte. Dadurch entstehen Hybride direkt aus dem Vererbungssystem, ohne Sonderregeln für jede Kombination.

Jede Art definiert:
- typische Allele (die „Rassereinheit“ ergibt sich aus der Übereinstimmung damit),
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

## Von der Kreuzung zur Rasse

1. **F1** – einheitlich, oft vital (Heterosis), aber genetisch gemischt.
2. **F2** – spaltet nach Mendel auf: große Vielfalt, viele Fehlschläge, einige Glückstreffer.
3. **Stabilisieren** – über mehrere Generationen selektieren, bis die gewünschten Merkmale reinerbig sind; dabei die Inzucht im Blick behalten.
4. **Anerkennung** – Erfüllt eine Linie die Kriterien, kann der Spieler sie beim Zuchtverband als **neue Rasse** eintragen lassen:
   - mindestens 6 registrierte Tiere über mindestens 3 Generationen; Tiere aus eigener Zucht bei anderen Haltern zählen mit, sofern sie registriert sind ([Vermittlung](drachenleben.md#abgeben-und-vermitteln)),
   - Merkmals-Einheitlichkeit über einem Schwellenwert,
   - Inzuchtkoeffizient unter einer Obergrenze.
5. Der **Zuchtverband leitet den Rassestandard aus den eingereichten Tieren ab** (Mittelwert und Toleranz der Merkmale). Der Spieler benennt die Rasse und gewichtet, welche Merkmale der Standard betont. Passgenau auf die eigenen Spitzentiere zuschneiden kann er ihn aber nicht.
6. Auf Schauen gibt es danach eine eigene Klasse. Ihr Preisgeld wächst mit der Zahl der Teilnehmer, die Rasse lohnt sich also erst richtig, wenn auch Rivalen sie züchten.

## Wildfänge

- Expeditionen in verschiedene Regionen bringen **wilde Drachen** mit unbekannten Genen. Auf eigenen [Ausflügen](drachenleben.md#ausflüge) findet man selten auch ein Wildei.
- Wilde Drachen sind schwer zu zähmen (sie beginnen mit der Bindungsstufe „Scheu“), aber genetisch vielfältig: frisches Blut gegen Inzucht und eine Quelle für seltene Allele und Atavismen.
