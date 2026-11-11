# Zuchtprogramm-Simulator: Wie schnell erreicht ein zielgerichteter Spieler typische Zuchtziele?

Experiment vom November 2026 zur Spannung zwischen „wenige Drachen, tiefe Bindung“ ([ADR 0007](../../../../design/entscheidungen/0007-wenige-drachen-tiefe-bindung.md)) und „Genetik als Puzzle“ ([Genetik](../../../../design/systeme/genetik.md), [Arten und Hybride](../../../../design/systeme/arten-und-hybride.md#von-der-kreuzung-zur-rasse)).

**Kurz:** Im Status quo sieht ein Spieler im Mittel **1,3–1,4 Nachkommen pro Spieljahr** und trifft **etwa 2 Verpaarungsentscheidungen pro Jahr**. Albino sieht man schnell. Ein Albino-Zuchtpaar dauert etwa 5 Jahre, +20 Leistungspunkte etwa 13 Jahre. Eine eigene Rasse mit eingekreuztem Merkmal schafft ein Spieler in 20 Jahren praktisch nie (98 % der Läufe scheitern). Das **Zuchtbuch mit Partnerhaltern (V1)** behebt das am deutlichsten, ohne mehr Drachen in den Stall zu bringen. Der **Laufbahn-Ruhestand (V3)** bringt allein wenig, kostet aber drei Drachen mehr zu Hause. Die implementierten Raten für seltene Ereignisse liegen um den Faktor **60** (Mutationen) bzw. **etwa 10** (Hybrid-Fixierung) unter den Design-Zielen.

## Aufruf

```bash
cd prototypen/experimente/2026-11-konzept/zuchtprogramm
./alle.sh 300                                     # alle Ziele × Varianten, 300 Seeds, parallel (≈ 2 min auf 16 Kernen)
node lauf.ts --ziel Z4 --variante V1-M2-N12 --seeds 300   # eine Kombination → ergebnisse/Z4__V1-M2-N12.json
node lauf.ts --liste                              # verfügbare Ziele und Varianten
node auswertung.ts                                # Tabellen → ergebnisse/tabellen.md
node seltene-ereignisse.ts [--eier 400000] [--versuche 4000]   # Teil 2 → Text auf stdout
```

Dateien: `modell.ts` (Regeln, Wochenablauf, Wissen des Spielers), `ziele.ts` (Ziele und Strategien), `varianten.ts`, `lauf.ts`, `auswertung.ts`, `seltene-ereignisse.ts`. Vollständige Tabellen mit Quartilen und Stunden je Ziel: [`ergebnisse/tabellen.md`](ergebnisse/tabellen.md), Teil 2: [`ergebnisse/seltene-ereignisse.txt`](ergebnisse/seltene-ereignisse.txt). Die JSON-Rohdaten (≈ 90 MB) sind per `.gitignore` ausgenommen und lassen sich mit `alle.sh` neu erzeugen.

## Modell

### Aus dem Kern (echt)

- Meiose mit Kopplung, Mutation und Hybrid-Fixierung: `erzeugeNachkomme` (`genetik/vererbung.ts`, `genetik/meiose.ts`)
- Gründer- und Wildtiere aus Art-Frequenzen: `erzeugeGruender` (`genetik/gruender.ts`)
- Potenzial, Fruchtbarkeit, Brutpflege, Schlupfchance des Embryos inkl. Heterosis und Last-Loci: `berechneAnlagen` (`genetik/potenzial.ts`)
- Inzuchtkoeffizient nach Wright: `erzeugeVerwandtschaftsrechner` (`abstammung.ts`)
- Kreuzbarkeit, Artanteile und Fruchtbarkeit des Nachwuchses: `kreuzbarkeit`, `artanteileNachwuchs` (`kreuzbarkeit.ts`)

### Nachgebaut aus `spiel/` (Formeln übernommen, als Parameter)

- **Gelegegröße** wie `gelegeSpanne` (`spiel/zucht.ts`): Art-Basis (Funkendrache 2), `CLUTCH` ±1, Ergebnis 1–3.
- **Gelegechance** je Versuch wie `gelegeChance`: `Kreuzbarkeit · (0,55 + 0,45·Fruchtbarkeit♀) · (0,8 + 0,2·Fruchtbarkeit♂) · Faktoren · Frühling 1,15`. Für Funkendrachen ergibt das etwa 0,7–0,85. Ein Fehlschlag kostet eine Woche.
- **Schlupf**: `Kreuzbarkeit.schlupfrate · Embryo-Schlupfchance · (0,9 + 0,1·Brutpflege♀)` bei 30 °C, Brutdauer 2 Wochen. Das Startei schlüpft sicher.

### Eigene, einfache Regeln (Status quo V0)

| Regel | Wert |
|---|---|
| Kalender | 24 Wochen-Runden je Jahr, Obergrenze 20 Jahre |
| Start | Funkendrachen-Paar, 36 Wochen alt, beide A/a (der Spieler weiß das), ihr erstes Ei liegt im Nest (wie `spiel/neues-spiel.ts`) |
| Boxen | 3, ab Jahr 2 fünf, ab Jahr 5 acht. Ein Ei reserviert seine Box ab dem Legen. |
| Zuchtreife, Legepause | 24 Wochen; 12 Wochen nach jedem Gelege |
| Box belegt | ab Schlupf bis zum Ruhestand mit 10–14 Jahren (gleichverteilt), danach Sonnenwiese ohne Zucht; Tod mit 14–22 Jahren |
| Nicht ausgebrütete Eier | gehen an den Verband: keine Information, keine Zucht |
| Abgabe | höchstens **1 geschlüpfter Drache je Jahr** (nie ein Gründer, nie das letzte Tier seines Geschlechts), und nur, wenn das Ei, das die Box bekommen soll, mehr verspricht. Abgegebene Tiere bleiben registriert und zählen für die Rasse ([Vermittlung](../../../../design/systeme/arten-und-hybride.md#von-der-kreuzung-zur-rasse)). |
| Frisches Blut | 1 Deckdienst je Jahr: zufälliger Wildtyp-Hengst der gewählten Art, der Spieler kennt nur das Aussehen; gilt bis zum ersten Gelege, belegt keine Box |
| Mutationen | Kern-Raten (praktisch ohne Einfluss auf Teil 1) |

### Was der Spieler weiß

- **Mendel-Merkmale** (Albino `ALB a`, Zweibeiner `LIMB zwei`; beide rezessiv) als Wahrscheinlichkeiten für 0/1/2 Kopien. Sie werden aus dem Stammbaum berechnet, am sichtbaren Phänotyp bedingt und bei einem rezessiven Nachkommen auf „Elternteil ist Träger“ aktualisiert. So schließt auch ein aufmerksamer menschlicher Spieler.
- **Potenzial** des Zielattributs (Geschwindigkeit) ist für jedes geschlüpfte Tier bekannt (Geräte). Bei Eiern und geplanten Verpaarungen rechnet er mit dem Elternmittel, beim Wildhengst mit dem Art-Mittel.
- Der Verband prüft die Rasse am echten Genotyp.

### Strategien (eine Bewertungsfunktion je Ziel)

Jede Woche wählt der Spieler für jedes verfügbare Weibchen den Partner mit dem höchsten erwarteten Zielwert des Nachwuchses, abzüglich einer Inzuchtstrafe. Dazu kommt eine harte Inzuchtgrenze bei Z3 und Z4: Verpaarungen mit F ≥ 0,25 lässt er aus. Er verpaart nur, wenn mindestens ein Ei sinnvoll unterkommt: freie Box, lohnende Abgabe, Partnerplatz oder reine Information. Eier brütet er in absteigendem Wert aus.

| Ziel | Bewertung | Frisches Blut | Ende |
|---|---|---|---|
| Z1 Albino sehen | 10·P(a/a) + 3·P(A/a) | – | Z1a: Albino zu Hause geschlüpft; Z1b: Albino irgendwo gesehen (Schale, Partner) |
| Z2 Albino-Linie | wie Z1, fehlendes Geschlecht ×1,5 | – | Albino-♀ und -♂ zuchtreif und verpaarbar (ohne Inzuchtgrenze; die Verwandtschaft des Paars wird mitgeschrieben) |
| Z3 Leistung | Potenzial Geschwindigkeit | Funkendrache (Hauptlauf) bzw. Wyvern (Z3W) | bestes lebendes eigenes Tier ≥ Gründermittel +10 / +20 |
| Z4 Rasse | Bausteine: 12·P(aa)·P(zz)·Einheitlichkeit + 3·(P(aa)+P(zz)) + Kreuzterme + Kopienzahl | Wyvern (einzige Quelle für `LIMB zwei`) | ≥ 6 lebende registrierte eigene Tiere, alle a/a und zwei/zwei, F < 0,25, Geschwindigkeit innerhalb ±6 Punkten (Spannweite ≤ 12), aus ≥ 3 verschiedenen Generationen (Generation = 1 + max. Elterngeneration) |

### Varianten

| Name | Änderung gegenüber V0 |
|---|---|
| V0b | Albino an der Eierschale erkennbar. Der Spieler nutzt das auch bei der Wahl, welches Ei er ausbrütet. |
| V1-M*m*-N*n* | Überzählige Eier schlüpfen bei Partnerhaltern (Phänotyp bekannt, registriert, zählen für Z4). *n* Partnerplätze (12 oder ∞). Ist alles belegt, nimmt der Spieler das schwächste Partnertier aus dem Zuchtbuch („Austragung“, zählt dann nicht mehr). *m* Zuchtrecht-Verpaarungen je Jahr mit Beteiligung eines Partnertiers, gezählt **je Versuch**. |
| V2 | Gelege ×2 (2–6), Genotyp im Ei sichtbar, nur das beste Ei je Gelege wird ausgebrütet |
| V3 | Mit 5 Jahren zieht ein Drache aus der Box auf die Zuchtwiese (4 Plätze), dort Zucht bis 10, dann Ruhestand |
| V4 | V1 + V3 (mit M2-N12 und M4-N∞) |
| V5, V5-L8, V6-D2/-D4, V7 | schlanke Varianten, siehe [Schlanke Varianten](#schlanke-varianten) |
| V0-abgabe0 / -abgabe3 | Empfindlichkeit: 0 bzw. 3 Abgaben je Jahr |
| V0-gentest | Empfindlichkeit: Genotyp der Ziel-Merkmale ab Schlupf bekannt (Information ohne Auswahl am Ei) |
| V0-5boxen | Empfindlichkeit: 5 Boxen ab Start |

## Ergebnisse (300 Seeds je Ziel × Variante)

### Spieljahre bis zum Ziel: Median (Anteil der Läufe, die es in 20 Jahren nicht schaffen)

Stunden: Median × 0,75 h (45 min/Jahr) bzw. × 1,25 h (75 min/Jahr).

| Variante | Z1a | Z1b | Z2 | Z3 +10 | Z3 +20 | Z3W +10 | Z3W +20 | Z4 erstes a/a zw/zw | Z4 Rasse |
|---|---|---|---|---|---|---|---|---|---|
| V0 | 1,1 (0 %) | 1,1 (0 %) | 5,1 (3 %) | 4,1 (2 %) | 13,1 (32 %) | 2,1 (0 %) | 5,1 (3 %) | > 20 (62 %) | > 20 (98 %) |
| V0b | 0,6 (0 %) | 0,5 (0 %) | 3,6 (1 %) | 4,1 (2 %) | 13,1 (32 %) | 2,1 (0 %) | 5,1 (3 %) | > 20 (61 %) | > 20 (95 %) |
| V1-M2-N12 | 1,1 (0 %) | 0,6 (0 %) | 3,2 (0 %) | 1,7 (1 %) | 5,8 (11 %) | 1,1 (0 %) | 3,3 (0 %) | 11,3 (30 %) | 17,2 (42 %) |
| V1-M4-N12 | 1,1 (0 %) | 0,6 (0 %) | 3,2 (0 %) | 1,7 (0 %) | 5,1 (10 %) | 1,1 (0 %) | 3,2 (0 %) | 9,2 (22 %) | 14,3 (28 %) |
| V1-M2-N∞ | 1,1 (0 %) | 0,6 (0 %) | 3,2 (0 %) | 1,7 (1 %) | 5,7 (4 %) | 1,1 (0 %) | 3,3 (0 %) | 10,1 (17 %) | 15,3 (32 %) |
| V1-M4-N∞ | 1,1 (0 %) | 0,6 (0 %) | 3,2 (0 %) | 1,7 (0 %) | 5,1 (3 %) | 1,1 (0 %) | 3,2 (0 %) | 8,1 (10 %) | 13,1 (17 %) |
| V2 | 0,6 (0 %) | 0,5 (0 %) | 2,7 (0 %) | 1,2 (2 %) | 7,1 (12 %) | 1,1 (0 %) | 3,2 (1 %) | 12,8 (19 %) | > 20 (62 %) |
| V3 | 1,1 (0 %) | 1,1 (0 %) | 4,6 (0 %) | 3,6 (1 %) | 11,1 (22 %) | 2,1 (0 %) | 5,1 (0 %) | > 20 (51 %) | > 20 (93 %) |
| V4-M2-N12 | 1,1 (0 %) | 0,6 (0 %) | 3,2 (0 %) | 1,7 (1 %) | 6,0 (8 %) | 1,1 (0 %) | 3,3 (0 %) | 9,1 (23 %) | 15,2 (31 %) |
| V4-M4-N∞ | 1,1 (0 %) | 0,6 (0 %) | 3,2 (0 %) | 1,7 (0 %) | 5,1 (3 %) | 1,1 (0 %) | 3,2 (0 %) | 8,1 (11 %) | 12,1 (16 %) |
| V0-abgabe0 | 1,1 (11 %) | 1,1 (11 %) | 12,9 (29 %) | 8,9 (17 %) | > 20 (68 %) | 4,1 (2 %) | 12,0 (18 %) | > 20 (92 %) | > 20 (100 %) |
| V0-abgabe3 | 1,1 (0 %) | 1,1 (0 %) | 4,1 (0 %) | 3,1 (2 %) | 10,5 (25 %) | 1,8 (0 %) | 4,3 (1 %) | > 20 (55 %) | > 20 (88 %) |
| V0-gentest | 1,1 (0 %) | 1,1 (0 %) | 5,1 (2 %) | 4,1 (2 %) | 13,1 (32 %) | 2,1 (0 %) | 5,1 (3 %) | 18,5 (46 %) | > 20 (97 %) |
| V0-5boxen | 0,6 (1 %) | 0,6 (1 %) | 5,1 (3 %) | 4,1 (2 %) | 13,1 (30 %) | 1,1 (0 %) | 4,2 (2 %) | > 20 (64 %) | > 20 (99 %) |

In echter Spielzeit (Status quo): Z2 ≈ 4–6 h, Z3 +20 ≈ 10–16 h. Eine Rasse gelingt auch nach 15–25 h meist nicht. Mit V1-M4-N∞ dauert Z3 +20 etwa 4–6 h und eine Rasse etwa 10–16 h.

Z4 hängt kaum an den Rasse-Schwellen. Bei Toleranz ±10, ohne Generationenregel oder mit nur 4 Tieren scheitert V0 weiterhin in 94–98 % der Läufe (200 Seeds), V1-M2-N12 in 31–38 %. Der Engpass ist, **überhaupt** reinerbige Albino-Zweibeiner zu erzeugen (Spalte „erstes a/a zw/zw“).

### Durchsatz und Verwaltungsaufwand (Strategie Z4, Mittel je Spieljahr über 20 Jahre)

| Variante | Eier | Eier gesamt | beobachtet | behalten | bei Partnern | Verpaarungsversuche | Gelege | Abgaben | Austragungen | zu Hause Ø / max | Zuchtbuch nach 20 J. (davon Partner) | F Ø |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| V0 | 3,1 | 63 | 1,4 | 1,4 | 0,0 | 1,9 | 1,6 | 0,9 | 0,0 | 7,0 / 8 | 24 (0) | 0,057 |
| V0b | 3,2 | 65 | 1,2 | 1,2 | 0,0 | 2,0 | 1,6 | 0,7 | 0,0 | 7,0 / 8 | 21 (0) | 0,072 |
| V1-M2-N12 | 8,3 | 166 | 6,1 | 1,4 | 4,8 | 5,2 | 4,1 | 0,9 | 4,2 | 7,1 / 8 | 35 (12) | 0,116 |
| V1-M4-N12 | 9,7 | 193 | 7,0 | 1,4 | 5,6 | 6,0 | 4,8 | 0,9 | 5,0 | 7,1 / 8 | 35 (12) | 0,134 |
| V1-M2-N∞ | 12,0 | 240 | 9,7 | 1,4 | 8,3 | 7,4 | 5,9 | 1,0 | 0,0 | 7,1 / 8 | 183 (160) | 0,124 |
| V1-M4-N∞ | 15,0 | 300 | 12,1 | 1,4 | 10,8 | 9,0 | 7,2 | 1,0 | 0,0 | 7,1 / 8 | 230 (207) | 0,144 |
| V2 | 6,0 | 119 | 6,0 | 1,1 | 0,0 | 1,9 | 1,5 | 0,6 | 0,0 | 7,0 / 8 | 18 (0) | 0,090 |
| V3 | 4,2 | 85 | 1,9 | 1,9 | 0,0 | 2,6 | 2,1 | 1,0 | 0,0 | 9,8 / 12 | 34 (0) | 0,081 |
| V4-M2-N12 | 10,9 | 218 | 7,7 | 1,9 | 5,8 | 6,9 | 5,4 | 1,0 | 5,2 | 9,8 / 12 | 45 (12) | 0,132 |
| V4-M4-N∞ | 19,4 | 389 | 15,7 | 1,9 | 13,8 | 12,0 | 9,5 | 1,0 | 0,0 | 9,7 / 12 | 301 (268) | 0,156 |
| V0-abgabe0 | 1,4 | 29 | 0,7 | 0,7 | 0,0 | 0,9 | 0,7 | 0,0 | 0,0 | 7,1 / 8 | 11 (0) | 0,033 |
| V0-abgabe3 | 3,8 | 76 | 2,3 | 2,3 | 0,0 | 2,4 | 1,9 | 1,8 | 0,0 | 6,8 / 8 | 40 (0) | 0,064 |

Dazu kommen im Ruhestand zu Hause (Sonnenwiese) im Mittel 1 Tier (V0) bzw. 2,5 Tiere (V3/V4). Unter der Z3-Strategie sind die Zahlen ähnlich (V0: 1,5 Versuche, 1,3 Schlüpflinge je Jahr), siehe [`ergebnisse/tabellen.md`](ergebnisse/tabellen.md). Dort stehen auch die Werte für die Jahre 1–5.

Weitere Kennzahlen: Das erste Albino-Paar (Z2) ist fast immer eng verwandt. Der Verwandtschaftskoeffizient liegt im Mittel bei 0,28–0,32, also Vollgeschwister oder Elternteil und Kind. Nach 20 Jahren liegt das beste Tier unter Z3 in V0 im Median 23,5 Punkte über dem Gründermittel, in V1-M4-N∞ 35 Punkte.

## Teil 2: Seltene Ereignisse, wie implementiert

Raten: `packages/kern/src/daten/parameter.ts`, `VERERBUNGS_PARAMETER`, nämlich `mutationsrate: 5e-5` (je Locus und Keimzelle), `anteilBesondereMutation: 0.15` und `hybridFixierungsrate: 0.01` (je Keimzelle eines mischerbigen Hybrid-Trägers). Angewandt werden sie in `packages/kern/src/genetik/meiose.ts` (`bildeKeimzelle`, `mutationsziel`). Besondere Mutationsziele (Mutations-Allel oder Defekt) gibt es nur an 5 Loci: WKRUEM, MASS, GLAND, HBRUCH und SCHUP.

**(a) Mutationen** (400 000 Eier aus Funkendrachen-Paaren; „sichtbar“ = Phänotyp mit Mutation gegen Phänotyp mit zurückgesetztem Allel verglichen):

| Ereignis je Ei | Wahrscheinlichkeit | Eier je Ereignis | Faktor auf `mutationsrate` für 1 je 20 Eier |
|---|---|---|---|
| irgendeine Mutation | 0,55 % | 182 | × 9 |
| Aussehen verändert (auch feine Verschiebungen) | 0,13 % | 759 | × 38 |
| deutlich sichtbar (Mendel-Merkmal, Bauplan, Element, Mutations-Allel) | 0,079 % | 1 266 | × 63 |
| neues besonderes Allel | 0,007 % | 14 286 | × 714 |
| **bemerkenswert** (deutlich sichtbar oder neues Allel) | 0,084 % | **≈ 1 200** | **× 60** |

Das Design-Ziel ist 1 je 15–25 Eier. Bei 63 Eiern je Partie (V0) erlebt ein Spieler im Mittel **0,05** bemerkenswerte Mutationen, mit V4-M4-N∞ (393 Eier) 0,3.

**(b) Hybrid-Element fixieren** (4 000 Zuchtpaare). Der Weg ohne Ritual: Funkendrache × Wyvern mit Wind-Allel (2 % Wildfrequenz) ergibt F1 Licht/Wind, also Polarlicht mischerbig. Dann wird F1 × F1 verpaart, beide mischerbig, mit im Mittel 1,76 Eiern je Gelege:

| Kennzahl | Mittel | Median | Design-Ziel |
|---|---|---|---|
| Gelege bis zum ersten Ei mit fixiertem Allel | 29 | 19 | 2–4 |
| Eier bis dahin | 51 | 36 | |
| Spieljahre für ein Paar (Gelegechance, Legepause) | 14,6 | 9,5 | |
| Anteil ≤ 4 Gelege | 14 % | | |

Für 2/3/4 Gelege im Mittel bräuchte `hybridFixierungsrate` etwa 0,18 / 0,11 / 0,08 statt 0,01. Die Ritual-Wege (Magma aus Glut × Lindwurm, Polarlicht direkt aus Funke × Himmel) sind zusätzlich blockiert. Ihre F1 haben `nachwuchsFruchtbarkeit` 0,05 bzw. 0,02 (`daten/verwandtschaft.ts`, `KREUZUNGSSTUFEN`), dadurch braucht ein Gelege F1 × F1 im Mittel etwa 650 bzw. 4 300 Verpaarungsversuche.

## Einschätzung

- **Status quo:** Die Bindungs-Säule setzt sich durch. Etwa 1,4 Schlüpflinge und 2 Verpaarungsentscheidungen je Spieljahr sind für ein Mendel-Puzzle zu wenig. Ein 3:1-Verhältnis sieht der Spieler im eigenen Bestand nie. Leichte Ziele (Albino, Albino-Paar) klappen gut. Alles, was ein eingekreuztes rezessives Merkmal fixieren muss, ist in 20 Jahren praktisch unerreichbar. Engpass ist der **Durchsatz an beobachteten Nachkommen**, nicht die Information: Ein Gentest beim Schlupf (V0-gentest) ändert an den Zielen fast nichts; nur das erste reinerbige Tier kommt etwas früher. Mehr Abgabebereitschaft (3 je Jahr) hilft nur mäßig und entwertet die Bindung.
- **V0b (Albino an der Schale):** Sie ist billig, beschleunigt Z1/Z2 um 0,5–1,5 Jahre und lässt Z3/Z4 unverändert. Als Lehrgen-Komfort taugt sie, als Lösung des Grundproblems nicht.
- **V1 (Zuchtbuch mit Partnerhaltern):** Sie wirkt als einzige Variante auf alle Ziele und bringt **keinen** zusätzlichen Drachen nach Hause: Ø 7 Tiere wie in V0. Die beobachteten Nachkommen steigen auf das 4- bis 9-Fache, Z3 +20 kommt 7–8 Jahre früher, die Rasse wird mit N = 12 in 58–72 % der Läufe erreichbar. Die Kosten: Bei N = ∞ wächst das Zuchtbuch auf 160–270 Partnertiere (eine Liste statt eines Stalls). Bei N = 12 nimmt der Spieler 4–5 Tiere je Jahr wieder heraus. Außerdem gibt es 3–4-mal so viele Verpaarungsentscheidungen, und die Inzucht steigt (F Ø 0,12–0,14 statt 0,06). M = 4 statt 2 wirkt bei der Rasse etwas stärker als N = ∞ statt 12 (3 bzw. 2 Jahre früher, 14 bzw. 10 Prozentpunkte weniger Fehlschläge). Erst beides zusammen (M4-N∞) drückt die Fehlschläge auf 17 %.
- **V2 (Auswahl am Ei):** Sie ist stark bei frühen und einfachen Zielen (Z1, Z2, Z3 +10) und schwächer als V1 bei langen Zielen. Weil nur ein Ei je Gelege schlüpft, behält der Spieler sogar weniger Nachkommen als in V0. Die „Beobachtung“ ist ein Genotyp-Etikett am Ei, kein erlebter Drache. Verworfen werden im Mittel 3 von 4 Eiern; das passt schlecht zu „jedes Ei zählt“.
- **V3 (Laufbahn-Ruhestand):** Sie lohnt sich kaum. Der Effekt setzt erst nach 5 Jahren ein (Z3 +20: −2 Jahre, Z4 weiterhin 93 % ohne Erfolg) und kostet Ø 3 Drachen mehr zu Hause (max. 12 statt 8) plus 1,5 mehr im Ruhestand. Gegen die Bindungs-Säule spricht er auch: Tiere verlassen die Box mitten im Leistungshoch.
- **V4:** Der Gewinn gegenüber V1 ist klein (Rasse 1–2 Jahre früher), die Mehrkosten sind dieselben wie bei V3.

## Schlanke Varianten

Gegenprüfung zu V1: Wie viel Wirkung bleibt mit deutlich weniger Regelwerk (keine Partnerplätze, kein Zuchtrecht, keine Austragungen), und bleiben dabei die Drachen zu Hause die Eltern?

| Name | Regel |
|---|---|
| V5 Schlupfbriefe | Jedes Ei, das nicht zu Hause ausgebrütet wird, schlüpft bei einem fremden Halter (normale Schlupfchance). Der Brief zeigt den Phänotyp: Mendel-Merkmale sichtbar, Wissen über Träger wird aktualisiert. Das Potenzial des Zielattributs kennt der Spieler **nicht**, er rechnet mit dem Elternmittel. Das Tier ist registriert und zählt, solange es lebt, für die Rasse. Es ist **nicht** verpaarbar. Der Spieler verpaart bei jeder Gelegenheit. |
| V5-L8 | V5 mit Legepause 8 statt 12 Wochen |
| V6-D2 / V6-D4 | V5 + Rückdeckung: Männchen eigener Zucht bei Haltern decken Weibchen im eigenen Stall, höchstens D = 2 bzw. 4 je Jahr (gezählt je Versuch), zusätzlich zum fremden Deckdienst. Das Gelege liegt immer zu Hause. |
| V7 | V6-D2 + Kinderstube: 1 Jungtierplatz außerhalb der Boxen bis zum Alter von 12 Wochen. Danach behalten (freie Box oder bisherige Abgaberegel) oder an einen Halter vermitteln (registriert, Potenzial bekannt, Männchen für Rückdeckung bereit). Bei Schlupfbriefen und Kinderstube gehen auch abgegebene Stalltiere an Halter. |

Z3 zählt nur Tiere, deren Potenzial der Spieler kennt (Stall, Kinderstube, Ruhestand, in V1 Partner). Schlupfbrief-Tiere zählen also nicht für Z3. Für Z4 prüft der Verband den echten Genotyp und das echte Potenzial.

### Ziele: Median-Spieljahre [Quartile] (Anteil nicht erreicht), 300 Seeds

| Variante | Z2 | Z3 +20 | Z4 erstes a/a zw/zw | Z4 Rasse |
|---|---|---|---|---|
| V0 | 5,1 [3,1 – 7,1] (3 %) | 13,1 [8,1 – > 20] (32 %) | > 20 [15,4 – > 20] (62 %) | > 20 [> 20 – > 20] (98 %) |
| V1-M2-N12 | 3,2 [2,6 – 4,1] (0 %) | 5,8 [4,1 – 9,8] (11 %) | 11,3 [7,3 – > 20] (30 %) | 17,2 [13,1 – > 20] (42 %) |
| V5 | 5,2 [3,2 – 6,4] (2 %) | 12,6 [8,3 – > 20] (28 %) | 14,8 [10,3 – > 20] (31 %) | > 20 [> 20 – > 20] (80 %) |
| V5-L8 | 5,2 [3,2 – 7,1] (5 %) | 13,1 [8,9 – > 20] (31 %) | 13,8 [10,4 – > 20] (31 %) | > 20 [> 20 – > 20] (76 %) |
| V6-D2 | 4,1 [2,7 – 5,3] (1 %) | 13,1 [8,1 – > 20] (30 %) | 14,1 [10,2 – > 20] (28 %) | > 20 [18,1 – > 20] (66 %) |
| V6-D4 | 4,1 [2,7 – 5,3] (1 %) | 13,4 [8,3 – > 20] (28 %) | 13,7 [9,2 – > 20] (27 %) | > 20 [17,2 – > 20] (61 %) |
| V7 | 4,1 [2,6 – 5,6] (0 %) | 11,1 [6,6 – 18,7] (21 %) | 13,8 [9,8 – 19,3] (23 %) | > 20 [16,7 – > 20] (61 %) |

### Durchsatz, Strategie Z4, Mittel je Spieljahr über 20 Jahre

„bei Haltern“ = per Schlupfbrief bzw. bei Partnern geschlüpft; „Mutter zu Hause“ = Anteil der Gelege mit einer Mutter im eigenen Stall; „registriert fremd“ = lebende registrierte Tiere eigener Zucht bei anderen Haltern nach 20 Jahren.

| Variante | Eier | beobachtet | behalten | bei Haltern | Versuche | Gelege | Mutter zu Hause | Rückdeckungen | Abgaben | Austragungen | Kinderstube → Halter | zu Hause Ø / max | registriert fremd | F |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| V0 | 3,1 | 1,4 | 1,4 | 0,0 | 1,9 | 1,6 | 100 % | 0,0 | 0,9 | 0,0 | 0,0 | 7,0 / 8,0 | 15 | 0,057 |
| V1-M2-N12 | 8,3 | 6,1 | 1,4 | 4,8 | 5,2 | 4,1 | 72 % | 0,0 | 0,9 | 4,2 | 0,0 | 7,1 / 8,0 | 26 | 0,116 |
| V5 | 9,6 | 7,7 | 1,4 | 6,2 | 6,3 | 4,7 | 100 % | 0,0 | 0,9 | 0,0 | 0,0 | 7,0 / 8,0 | 135 | 0,097 |
| V5-L8 | 12,7 | 10,2 | 1,4 | 8,7 | 8,4 | 6,3 | 100 % | 0,0 | 0,9 | 0,0 | 0,0 | 7,0 / 8,0 | 181 | 0,098 |
| V6-D2 | 9,7 | 7,8 | 1,4 | 6,3 | 6,3 | 4,8 | 100 % | 1,4 | 0,9 | 0,0 | 0,0 | 7,0 / 8,0 | 137 | 0,114 |
| V6-D4 | 10,2 | 8,2 | 1,4 | 6,7 | 6,6 | 5,0 | 100 % | 2,5 | 0,9 | 0,0 | 0,0 | 7,0 / 8,0 | 145 | 0,121 |
| V7 | 9,6 | 7,7 | 2,4 | 5,3 | 6,3 | 4,8 | 100 % | 1,4 | 0,9 | 0,0 | 0,9 | 7,6 / 9,0 | 134 | 0,114 |

### Durchsatz, Strategie Z3

| Variante | Eier | beobachtet | behalten | bei Haltern | Versuche | Gelege | Mutter zu Hause | Rückdeckungen | Abgaben | Austragungen | Kinderstube → Halter | zu Hause Ø / max | registriert fremd | F |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| V0 | 2,7 | 1,3 | 1,3 | 0,0 | 1,5 | 1,3 | 100 % | 0,0 | 0,8 | 0,0 | 0,0 | 7,1 / 8,0 | 13 | 0,070 |
| V1-M2-N12 | 5,7 | 4,5 | 1,3 | 3,2 | 3,2 | 2,8 | 64 % | 0,0 | 0,8 | 2,6 | 0,0 | 7,1 / 8,0 | 24 | 0,121 |
| V5 | 9,8 | 8,6 | 1,3 | 7,2 | 5,6 | 4,7 | 100 % | 0,0 | 0,9 | 0,0 | 0,0 | 7,0 / 8,0 | 151 | 0,098 |
| V5-L8 | 13,9 | 12,1 | 1,4 | 10,8 | 8,1 | 6,6 | 100 % | 0,0 | 0,9 | 0,0 | 0,0 | 7,1 / 8,0 | 218 | 0,104 |
| V6-D2 | 10,3 | 9,0 | 1,4 | 7,6 | 5,9 | 4,9 | 100 % | 1,1 | 0,9 | 0,0 | 0,0 | 7,0 / 8,0 | 159 | 0,112 |
| V6-D4 | 10,9 | 9,5 | 1,4 | 8,1 | 6,3 | 5,2 | 100 % | 1,9 | 0,9 | 0,0 | 0,0 | 7,0 / 8,0 | 169 | 0,119 |
| V7 | 10,7 | 9,4 | 2,4 | 7,0 | 6,2 | 5,2 | 100 % | 1,3 | 0,9 | 0,0 | 1,0 | 7,7 / 9,0 | 166 | 0,116 |

### Einschätzung

- **Schlupfbriefe (V5):** Sie liefern fast so viel Beobachtung wie V1 (7,7 statt 1,4 Nachkommen je Jahr) und halten alle Gelege zu Hause. In V1 haben dagegen 28–36 % der Gelege eine Partner-Mutter. An Leistung bringen sie aber nichts (Z3 +20 unverändert), weil Halter-Tiere weder verpaarbar noch vermessen sind. Bei der Rasse wirken sie vor allem über die Wissens-Aktualisierung und die zählenden Tiere: Das erste a/a zwei/zwei kommt nach etwa 15 statt über 20 Jahren, die Rasse scheitert aber weiter in 80 % der Läufe (V1-M2-N12: 42 %).
- **Kürzere Legepause (V5-L8):** Ein Drittel mehr Eier ändert an den Zielen praktisch nichts. Der Engpass ist der Platz zu Hause, nicht die Eierzahl.
- **Rückdeckung (V6):** Sie ist der wirksame Zusatz. Die Rasse gelingt in 34–39 % statt 20 % der Läufe, Z2 kommt 1 Jahr früher. Dafür reichen 1,4–2,5 Rückdeckungen je Jahr; D = 4 bringt gegenüber D = 2 wenig.
- **Kinderstube (V7):** Sie ist die einzige schlanke Variante, die Z3 hilft (Z3 +20 nach 11,1 statt 13,1 Jahren, 21 % statt 32 % ohne Erfolg), weil der Spieler das Potenzial vor der Boxentscheidung kennt. Sie kostet im Mittel 0,6 Drachen mehr zu Hause (max. 9).
- **Gesamt:** Die Varianten mit Rückdeckung (V6, V7) erreichen bei der Rasse gut die Hälfte der V1-Wirkung (Erfolg 34–39 % statt 58 %, V0: 2 %) und kaum etwas bei Leistung. Verwaltung entsteht trotzdem, nur an anderer Stelle: 134–181 registrierte Tiere bei Haltern nach 20 Jahren (V1-N12: 26). Zusätzlich gibt es 6–8 Verpaarungsentscheidungen je Jahr wie in V1 sowie Briefe. Die Inzucht liegt zwischen V0 und V1 (F 0,10–0,12).

## Vorschlagspaket V8 und Ziel Z5

**V8 = V7 (Schlupfbriefe + Rückdeckung D = 2 + Kinderstube) plus:**
- **a) Auswahl am Ei** bei normaler Gelegegröße: Genotyp der Ziel-Merkmale und Potenzial des Zielattributs sind im Ei sichtbar. Die besten Eier kommen nach Hause (Box bzw. Kinderstube), die übrigen gehen an Halter, keines wird verworfen. Was im Ei gesehen wurde, bleibt bekannt: Auch Halter-Tiere haben dann ein bekanntes Potenzial.
- **b) Leistungsbriefe:** Das Potenzial eines Halter-Tiers wird ab 1,5 Jahren (36 Wochen) bekannt, mit gleichverteiltem Rauschen ±5 Punkte. Ab dann wählt der Spieler es gezielt für Rückdeckungen, und es zählt für Z3.
- **c) Zuchtbuch-Deckel:** höchstens 12 registrierte Tiere bei Haltern. Wöchentlich fallen die nach Zielwert schwächsten heraus („Austragungen“); sie zählen nicht mehr für die Rasse und stehen nicht für Rückdeckung bereit.

Ablationen: V8-ohne-a, V8-ohne-b (beide mit Deckel).

**Z5 Farbschlag:** mindestens 3 lebende registrierte Tiere eigener Zucht aus mindestens 2 verschiedenen Generationen, alle a/a, F < 0,25. Strategie wie Z2 mit Inzuchtgrenze 0,25 und Funkendrachen-Deckdienst. Gerechnet für alle Varianten, siehe `ergebnisse/tabellen.md`.

### Ziele: Median-Spieljahre [Quartile] (Anteil nicht erreicht), 300 Seeds

| Variante | Z2 | Z3 +20 | Z4 erstes a/a zw/zw | Z4 Rasse | Z5 Farbschlag |
|---|---|---|---|---|---|
| V0 | 5,1 [3,1 – 7,1] (3 %) | 13,1 [8,1 – > 20] (32 %) | > 20 [15,4 – > 20] (62 %) | > 20 [> 20 – > 20] (98 %) | 11,0 [7,1 – 13,2] (8 %) |
| V1-M2-N12 | 3,2 [2,6 – 4,1] (0 %) | 5,8 [4,1 – 9,8] (11 %) | 11,3 [7,3 – > 20] (30 %) | 17,2 [13,1 – > 20] (42 %) | 4,1 [3,1 – 5,2] (0 %) |
| V5 | 5,2 [3,2 – 6,4] (2 %) | 12,6 [8,3 – > 20] (28 %) | 14,8 [10,3 – > 20] (31 %) | > 20 [> 20 – > 20] (80 %) | 6,2 [5,2 – 10,1] (2 %) |
| V7 | 4,1 [2,6 – 5,6] (0 %) | 11,1 [6,6 – 18,7] (21 %) | 13,8 [9,8 – 19,3] (23 %) | > 20 [16,7 – > 20] (61 %) | 5,3 [4,2 – 7,8] (0 %) |
| V8 | 3,2 [2,6 – 4,6] (1 %) | 6,4 [4,3 – 10,2] (6 %) | 10,2 [7,3 – 13,2] (9 %) | 16,4 [13,4 – > 20] (31 %) | 5,1 [3,3 – 5,7] (1 %) |
| V8-ohne-a | 4,1 [2,6 – 5,2] (0 %) | 8,3 [4,7 – 14,7] (14 %) | 13,8 [9,7 – > 20] (29 %) | > 20 [17,9 – > 20] (66 %) | 5,7 [4,2 – 8,3] (1 %) |
| V8-ohne-b | 3,2 [2,6 – 4,6] (1 %) | 6,4 [4,3 – 10,2] (6 %) | 10,2 [7,3 – 13,2] (9 %) | 16,4 [13,4 – > 20] (31 %) | 5,1 [3,3 – 5,7] (1 %) |

### Durchsatz, Strategie Z4, Mittel je Spieljahr über 20 Jahre

| Variante | Eier | beobachtet | behalten | bei Haltern | Versuche | Gelege | Mutter zu Hause | Rückdeckungen | Abgaben | Austragungen | Kinderstube → Halter | zu Hause Ø / max | registriert fremd | F |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| V0 | 3,1 | 1,4 | 1,4 | 0,0 | 1,9 | 1,6 | 100 % | 0,0 | 0,9 | 0,0 | 0,0 | 7,0 / 8,0 | 15 | 0,057 |
| V1-M2-N12 | 8,3 | 6,1 | 1,4 | 4,8 | 5,2 | 4,1 | 72 % | 0,0 | 0,9 | 4,2 | 0,0 | 7,1 / 8,0 | 26 | 0,116 |
| V5 | 9,6 | 7,7 | 1,4 | 6,2 | 6,3 | 4,7 | 100 % | 0,0 | 0,9 | 0,0 | 0,0 | 7,0 / 8,0 | 135 | 0,097 |
| V7 | 9,6 | 7,7 | 2,4 | 5,3 | 6,3 | 4,8 | 100 % | 1,4 | 0,9 | 0,0 | 0,9 | 7,6 / 9,0 | 134 | 0,114 |
| V8 | 9,3 | 9,3 | 2,1 | 5,3 | 5,9 | 4,6 | 100 % | 1,1 | 0,8 | 6,4 | 0,9 | 7,6 / 9,0 | 12 | 0,127 |
| V8-ohne-a | 9,6 | 7,7 | 2,4 | 5,3 | 6,3 | 4,8 | 100 % | 1,3 | 0,9 | 6,6 | 0,9 | 7,6 / 9,0 | 12 | 0,114 |
| V8-ohne-b | 9,3 | 9,3 | 2,1 | 5,3 | 5,9 | 4,6 | 100 % | 1,1 | 0,8 | 6,4 | 0,9 | 7,6 / 9,0 | 12 | 0,127 |

### Durchsatz, Strategie Z3

| Variante | Eier | beobachtet | behalten | bei Haltern | Versuche | Gelege | Mutter zu Hause | Rückdeckungen | Abgaben | Austragungen | Kinderstube → Halter | zu Hause Ø / max | registriert fremd | F |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| V0 | 3,1 | 1,4 | 1,4 | 0,0 | 1,9 | 1,6 | 100 % | 0,0 | 0,9 | 0,0 | 0,0 | 7,0 / 8,0 | 15 | 0,057 |
| V1-M2-N12 | 8,3 | 6,1 | 1,4 | 4,8 | 5,2 | 4,1 | 72 % | 0,0 | 0,9 | 4,2 | 0,0 | 7,1 / 8,0 | 26 | 0,116 |
| V5 | 9,6 | 7,7 | 1,4 | 6,2 | 6,3 | 4,7 | 100 % | 0,0 | 0,9 | 0,0 | 0,0 | 7,0 / 8,0 | 135 | 0,097 |
| V7 | 9,6 | 7,7 | 2,4 | 5,3 | 6,3 | 4,8 | 100 % | 1,4 | 0,9 | 0,0 | 0,9 | 7,6 / 9,0 | 134 | 0,114 |
| V8 | 9,3 | 9,3 | 2,1 | 5,3 | 5,9 | 4,6 | 100 % | 1,1 | 0,8 | 6,4 | 0,9 | 7,6 / 9,0 | 12 | 0,127 |
| V8-ohne-a | 9,6 | 7,7 | 2,4 | 5,3 | 6,3 | 4,8 | 100 % | 1,3 | 0,9 | 6,6 | 0,9 | 7,6 / 9,0 | 12 | 0,114 |
| V8-ohne-b | 9,3 | 9,3 | 2,1 | 5,3 | 5,9 | 4,6 | 100 % | 1,1 | 0,8 | 6,4 | 0,9 | 7,6 / 9,0 | 12 | 0,127 |

### Einschätzung

- **Vergleich mit V1-M2-N12:** V8 kommt an V1 heran und ist bei langen Zielen sogar besser. Die Rasse scheitert in 31 % statt 42 % der Läufe (Median 16,4 statt 17,2 Jahre), das erste a/a zwei/zwei kommt nach 10,2 statt 11,3 Jahren (9 % statt 30 % ohne Erfolg). Z2 ist gleich schnell. Z3 +20 dauert im Median 6,4 statt 5,8 Jahre, scheitert aber seltener (6 % statt 11 %). Nur Z5 dauert 1 Jahr länger (5,1 statt 4,1).
- **Was trägt:** Die Auswahl am Ei (a). Ohne sie fällt V8 bei der Rasse auf das Niveau von V7 zurück (66 % ohne Erfolg), bei Z3 liegt sie dazwischen. **Die Leistungsbriefe (b) bringen unter a nichts**: V8-ohne-b ist mit V8 identisch, weil das Potenzial schon aus dem Ei bekannt ist. Ohne a helfen sie bei Z3 (+20 nach 8,3 statt 11,1 Jahren gegenüber V7).
- **Kosten:** Alle Mütter bleiben im Stall. Bei Haltern liegen nur 12 statt 26 (V1) bzw. 135–166 (V5–V7) registrierte Tiere. Zu Hause leben 7,6 Drachen im Mittel, höchstens 9 (V1: 7,1 / 8, wegen der Kinderstube). Dazu kommen 6–8 Austragungen je Jahr durch den Deckel; sie lassen sich automatisch erledigen, sind aber Verluste, die der Spieler sieht. Außerdem gibt es etwa 6 Verpaarungsentscheidungen je Jahr (V1: 5) und etwas mehr Inzucht (F 0,127 gegenüber 0,116).
- **Z5 als Vorstufe:** Z5 ist erreichbar, im Status quo in etwa 11 Jahren (8 % ohne Erfolg), in V8 in etwa 5 Jahren.

## Einschränkungen (wo man den Zahlen nicht trauen sollte)

- **Strategie:** Die Strategie ist eine gierige Ein-Schritt-Heuristik. Ein guter menschlicher Planer schafft Z4 im Status quo vermutlich in einem Teil der Läufe gegen Ende der 20 Jahre. Gegen ein „unmöglich“ spricht das, am Befund „Größenordnung 15+ Jahre“ ändert es nichts. Die Z4-Bewertung brauchte Kombinationsterme. Ohne sie wählte die Strategie immer nur neues Wyvern-Blut. Das zeigt, wie empfindlich Z4 auf die Strategie reagiert. Bei den Varianten sind Unterschiede belastbarer als absolute Jahre.
- **Abgabe-Parameter:** Er dominiert den Status quo. Bei 0 Abgaben je Jahr bricht V0 überall ein, bei 3 wird es mäßig besser. Wie ungern echte Spieler abgeben, ist geraten.
- **Zuchtrecht:** Gezählt wird je Versuch, nicht je Gelege. Partnertiere kehren nie in den Stall zurück. Ausgetragene Partnertiere zählen nicht mehr für die Rasse. Jede dieser Festlegungen verschiebt V1.
- **Geschlechterverhältnis:** Die Strategie achtet beim Ausbrüten nicht auf das Geschlecht. In 3–5 % der Läufe (in allen Varianten, auch V0) stehen am Ende nur noch Männchen im Stall, und die Zucht zu Hause bricht ab. Ein menschlicher Spieler würde ein Weibchen zukaufen; der Zukauf ist nicht modelliert.
- **Korrektur nach dem ersten Bericht:** Ein Tier, das in derselben Woche für ein anderes Gelege abgegeben wurde, durfte zunächst noch verpaart werden. Seit der Korrektur verschieben sich einige Werte leicht, z. B. V1-M4-N12 bei der Rasse von 14,9 (33 %) auf 14,3 (28 %). Alle Tabellen hier sind neu gerechnet.
- **Weggelassen:** Geld, Futter, Training, Bindung, Gesundheit, Tagewerke, Zeitbudget je Woche, Markt- und Rivalentiere, Wildfänge, Ritual, Bruttemperatur. Der Verwaltungsaufwand ist nur über Tierzahlen und Entscheidungen gemessen, nicht in Minuten. Die „45–75 min je Jahr“ sind gesetzt, nicht gemessen; mehr Entscheidungen in V1/V4 würden das Spieljahr vermutlich verlängern.
- **Interpretation von Z4:** „3 Generationen“ ist als „mindestens 3 verschiedene Generationsnummern unter den 6 Tieren“ umgesetzt, Einheitlichkeit als Spannweite der Geschwindigkeit ≤ 12 Punkte. Die Robustheitsprüfung zeigt, dass beides kaum bindet.
- **Z3:** Gemessen wird das Potenzial (genetische Obergrenze), nicht die trainierte Leistung. Mit Wyvern-Blut (Z3W) geht es doppelt so schnell, aber das ist Kreuzungs-, keine Zuchtleistung.
- **Seltene Ereignisse:** Was als „bemerkenswert“ gilt, ist eine Definition. Feine Verschiebungen (Farbton, Leibform) verändern das Aussehen messbar, ein Spieler bemerkt sie aber kaum. Die nötigen Faktoren gelten linear für kleine Raten.
