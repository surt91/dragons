# Attribute

Status: Entwurf · Überarbeitet nach dem [Konzept-Review](../reviews/2026-11-06-konzept-review.md) · Verwandte Dokumente: [Genetik](genetik.md), [Aufzucht](aufzucht.md), [Wettbewerbe](wettbewerbe.md)

## Potenzial und Ausprägung

Jedes Leistungsattribut hat zwei Werte:

- **Potenzial** – genetische Obergrenze (Art-Basis + polygene Allele + kleine Prägungseffekte).
- **Ausprägung** – aktueller Wert, erreicht durch Wachstum, Futter und Training. Liegt immer ≤ Potenzial.

Dazu kommt die **Tagesform** (Stimmung, Gesundheit, Müdigkeit), die den Wert im Wettbewerb leicht verschiebt.

Skala (Entwurf): 0–100 pro Attribut; Art-Basiswerte zwischen 20 und 60, Spitzenlinien erreichen 90+.

Welche Werte der Spieler genau sieht, hängt von seinen Geräten und Wissenschaftlern ab ([Forschung und Wissen](forschung-und-wissen.md)). Ohne Werkzeuge zeigt das Spiel jedes Attribut in **fünf Stufen** (sehr schwach, schwach, mittel, stark, sehr stark). Das ist grob, reicht aber, um gezielt zu selektieren. Der Messstand liefert exakte Zahlen.

## Attributliste

### Körperlich

| Attribut | Bedeutung |
|---|---|
| Stärke | Muskelkraft, Schaden im Nahkampf, Lasten |
| Masse | Größe und Gewicht; Wucht im Kampf, Nachteil bei Geschwindigkeit |
| Panzerung | Schuppenhärte, Schadensreduktion |
| Ausdauer | Energievorrat für lange Rennen und Kämpfe |
| Geschwindigkeit | Höchstgeschwindigkeit (Flug, Lauf oder Schwimmen je nach Bauplan) |
| Wendigkeit | Kurven, Ausweichen, Manöver |
| Odem-Kraft | Wirkung des Element-Atems |
| Odem-Reichweite | Distanz des Element-Atems |
| Präzision | Zielgenauigkeit |
| Konstitution | Gesundheit, Erholung, Krankheitsresistenz |

### Aussehen

| Attribut | Bedeutung |
|---|---|
| Farbe | Grundton, Sättigung, Helligkeit; durch Futter-Pigmente beeinflussbar |
| Muster | Typ, Größe, Kontrast |
| Glanz | Folge von Schuppenpflege und Ernährung |
| Symmetrie | Ehrlicher Fitness-Indikator: sinkt bei Inzucht, Krankheit, Mangelernährung |
| Form | Hörner, Kamm, Proportionen, Flügelform |
| Seltenheit | Bonus für seltene Allele, Mutationen, Atavismen |

### Wesen

| Attribut | Bedeutung |
|---|---|
| Mut | Standhaftigkeit im Kampf |
| Aggression | Angriffslust; im Kampf nützlich, bei der Schau hinderlich |
| Gelassenheit | Ruhe unter Beobachtung |
| Ehrgeiz | Wille, vorne zu liegen |
| Intelligenz | Lernrate für Training und Techniken |
| Bindung | Beziehung zum Züchter in vier Stufen; entsteht durch Zuwendung, nicht genetisch ([Drachenleben](drachenleben.md#bindung)) |

Aus dem Wesen entstehen zusammen mit Aufzucht und Zufall die **Eigenheiten** eines Drachen ([Drachenleben](drachenleben.md#eigenheiten)).

### Laufbahn (nicht genetisch)

| Wert | Bedeutung |
|---|---|
| Erfahrung je Disziplin | wächst mit Starts und Training; hebt den Basiswert im Wettbewerb bis zum Höchstwert `ERFAHRUNG.bonus`, benannt in Stufen (`ERFAHRUNGS_STUFEN`, ADR 0040) |
| Techniken | bis zu 4 aktive Manöver, Figuren oder Gesten; gelernt vom Coach, Mentor oder durch Üben |

Details: [Laufbahn und Erfahrung](drachenleben.md#laufbahn-und-erfahrung)

### Zucht

Fruchtbarkeit, Gelegegröße (1–3 Eier), Lebensdauer (Beginn von „Alt“ mit 20–32 Jahren), Brutpflege-Instinkt ([ADR 0007](../entscheidungen/0007-wenige-drachen-tiefe-bindung.md)).

## Attribute und Gene

| Attribut | Gene ([Gen-Katalog](genetik.md#gen-katalog-erster-entwurf)) | Weitere Einflüsse |
|---|---|---|
| Stärke | `STR` | Futter (Protein), Training |
| Masse | `MASS`, Leibform `BODY` | Futter (Über-/Unterversorgung) |
| Panzerung | `ARM` | Futter (Mineralien) |
| Ausdauer | `END` | Futter (Fett), Training |
| Geschwindigkeit | `SPD`, Bauplan | Masse, Training |
| Wendigkeit | `AGI`, Flügelform | Masse, Training |
| Odem-Kraft | `BRK`, Drüse `GLAND`, Element `ELEM` | Futter (Elementarstoff), Brutort |
| Odem-Reichweite | `BRW`, `GLAND` | Training |
| Präzision | `PRE` | Gelassenheit, Training |
| Konstitution | `CONST`, Last-Loci, Erbkrankheiten | Heterosis, Pflege |
| Farbe | `HUE`, `SAT`, `MEL`, `ALB`, `IRI` | Futter-Pigmente |
| Muster | `PAT`, `PSCALE`, `PCONT` | – |
| Glanz | – | Futter, Pflege |
| Symmetrie | Last-Loci, Erbkrankheiten | Krankheit, Mangelernährung |
| Form | `HORN`, `HORNN`, `CREST`, `SNOUT`, `WSPAN`, `WSHAPE`, `BODY` | Wachstumsfenster |
| Seltenheit | abgeleitet aus der Häufigkeit der Allele | – |
| Wesen | `BRAVE`, `AGGR`, `CALM`, `AMBI` | Bindung, Haltung |
| Intelligenz | `INT` | Mentoren |
| Bindung | – | Pflege, gemeinsame Zeit |
| Zucht | `FERT`, `CLUTCH`, `LIFE`, `CARE` | Heterosis, Alter |

## Bedeutung für Wettbewerbe

| | Kampf | Schau | Rennen | Zielschießen |
|---|:-:|:-:|:-:|:-:|
| Stärke | +++ | | + | |
| Masse | ++ | je nach Rassestandard | −− | |
| Panzerung | +++ | | − | |
| Wendigkeit | ++ | | +++ | + |
| Ausdauer | + | | +++ | + |
| Geschwindigkeit | + | | +++ | |
| Odem | +++ | | | +++ |
| Präzision | + | | | +++ |
| Aussehen | | +++ | | |
| Wichtiges Wesensmerkmal | Mut | Gelassenheit | Ehrgeiz | Gelassenheit |

Im Kampf (gebaut, [ADR 0028](../entscheidungen/0028-kampf-baenderkampf.md)) gibt jedes Kommando seine Wucht aus wenigen Attributen (`KOMMANDO[k].attribute`): Vorstoß aus Stärke und Masse, Abwehr aus Panzerung und Masse, Ausweichen aus Wendigkeit und Geschwindigkeit, Odem aus Odem-Kraft und -Reichweite. Ausdauer gibt den Kraftvorrat, Konstitution die Erholung je Gang und schützt vor einer Blessur, Mut hält die Kommandos im Rückstand stark, Aggression hebt den Vorstoß und schwächt die Abwehr. Präzision zählt im Kampf (noch) nicht.

## Pleiotrope Zielkonflikte (Beispiele)

- **Breiter Brustkorb**: Odem-Kraft ↑, Wendigkeit ↓
- **Lange Prachtflossen**: Schau ↑, Geschwindigkeit ↓
- **Dicke Panzerschuppen**: Panzerung ↑, Ausdauer ↓ (Gewicht)
- **Großes Gehirn**: Intelligenz ↑, Fruchtbarkeit ↓
