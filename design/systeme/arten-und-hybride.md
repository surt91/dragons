# Arten und Hybride

Status: Entwurf · Verwandte Dokumente: [Genetik](genetik.md), [Attribute](attribute.md)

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
│   ├── Glutdrache
│   ├── Frostdrache
│   └── Wyvern
│       └── Funkendrache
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
| 2 | Glutdrache × Wyvern, Himmelsdrache × Gezeitendrache | fruchtbare Hybride |
| 3 | Glutdrache × Funkendrache, Lindwurm × Gezeitendrache | F1 fruchtbar, Schlupfrate reduziert |
| 4 | Wyvern × Lindwurm, Glutdrache × Lindwurm | F1 meist steril (wie ein Maultier), selten fruchtbar |
| ≥ 5 | Funkendrache × Himmelsdrache | nur mit Ritual/Alchemie |
| Element-Gegensatz | Glutdrache × Frostdrache (trotz Distanz 2) | zusätzlich erschwert: nur mit Ritual, instabil |

Element-Gegensätze (Entwurf): Feuer ↔ Eis, Erde ↔ Wind.

## Beispiel-Hybride

| Kreuzung | Hybrid | Besonderheit |
|---|---|---|
| Glutdrache × Wyvern | Glutwyvern | wendiger Feuerspucker, fruchtbar |
| Wyvern × Lindwurm | Kriechwyvern | Stummelflügel (`W/w`), gleitet statt zu fliegen; meist steril |
| Himmelsdrache × Gezeitendrache | Sturmdrache | Element Blitz entsteht aus Wind + Wasser |
| Glutdrache × Lindwurm | Magmawurm | Element Magma aus Feuer + Erde; meist steril |
| Glutdrache × Frostdrache | Dampfdrache | nur per Ritual, instabil, extrem selten |
| Funkendrache × Himmelsdrache | Polarlichtdrache | nur per Ritual; Schau-Juwel mit Schillern |

## Von der Kreuzung zur Rasse

1. **F1** – einheitlich, oft vital (Heterosis), aber genetisch gemischt.
2. **F2** – spaltet nach Mendel auf: große Vielfalt, viele Fehlschläge, einige Glückstreffer.
3. **Stabilisieren** – über mehrere Generationen selektieren, bis die gewünschten Merkmale reinerbig sind; dabei die Inzucht im Blick behalten.
4. **Anerkennung** – Erfüllt eine Linie die Kriterien, kann der Spieler sie beim Zuchtverband als **neue Rasse** eintragen lassen:
   - mindestens N Tiere über mindestens 3 Generationen,
   - Merkmals-Einheitlichkeit über einem Schwellenwert,
   - Inzuchtkoeffizient unter einer Obergrenze.
5. Der Spieler **benennt die Rasse und legt ihren Standard fest**. Auf Schauen gibt es danach eine eigene Klasse – und auch Rivalen beginnen, sie zu züchten.

## Wildfänge

- Expeditionen in verschiedene Regionen bringen **wilde Drachen** mit unbekannten Genen.
- Wilde Drachen sind schwer zu zähmen (geringe Bindung), aber genetisch vielfältig: frisches Blut gegen Inzucht und eine Quelle für seltene Allele und Atavismen.
