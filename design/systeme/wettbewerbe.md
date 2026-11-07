# Wettbewerbe

Status: Entwurf · Überarbeitet nach dem [Konzept-Review](../reviews/2026-11-06-konzept-review.md) · Grundsatzentscheidung: [ADR 0002](../entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md) · Verwandte Dokumente: [Attribute](attribute.md)

## Grundprinzip: der Leistungskorridor

**Zucht entscheidet, Können verfeinert.**

Aus den Attributen des Drachen, seiner Erfahrung in der Disziplin, seiner Tagesform und ggf. dem Rassestandard berechnet sich ein **Basiswert B**. Um diesen Basiswert liegt ein schmaler **Leistungskorridor**. Das Minispiel (oder der Coach) bestimmt nur, **wo im Korridor** das Ergebnis landet.

```
Basiswert   B  = f(Attribute, Erfahrung, Tagesform, Standard)   // deterministisch
Korridor       = [ B · (1 − u),  B · (1 + o) ]
Leistung    p  ∈ [0, 1]                                  // aus Minispiel oder Coach
Ergebnis       = Korridor_min + p · (Korridor_max − Korridor_min) + kleines Rauschen
```

- Startwerte: `u = o = 10 %`; Schau enger, Rennen weiter (siehe Disziplinen).
- **Garantie (präzisiert)**: Unterscheiden sich zwei Drachen im Basiswert um mehr als die Korridorbreite, ist ihre Reihenfolge unabhängig von `p`. Ein hässlicher Drache schlägt also nie einen deutlich schöneren, und ein Spitzendrache landet auch bei `p = 0` nicht hinter klar schwächeren Gegnern.
- In den höheren Ligen sind die Felder ausgeglichen. Dort entscheidet `p` öfter, und das ist gewollt: Unter gleich guten Drachen zählt das Können.
- **Balancing-Richtwert**: In einem Feld von 8 Teilnehmern macht gutes Spiel typischerweise 1–3 Plätze aus.
- **Kalibrierung der Minispiele**: Ein durchschnittlicher Spieler soll etwa `p ≈ 0,5` erreichen, ein geübter `p ≈ 0,8`. Die Coach-Formel ist darauf abgestimmt.
- **Das Minispiel misst die Ausführungsqualität relativ zum eigenen Drachen**, nicht absolut. Mit einem langsamen Drachen kann man im Rennen-Minispiel trotzdem `p = 1` erreichen – schneller als sein Korridor erlaubt wird er dadurch aber nicht.

### NPC-Felder

Stand 2026-11-07, Zahlen in `packages/kern/src/spiel/daten/wettbewerb.ts`, Probe-Ergebnisse in [balancing.md](../balancing.md#fortschreibung-balancing-nach-der-probe-2026-11-07).

- **Die Gegner sind an ihre Art gekoppelt.** Jede Art hat die typischen Werte eines gut gehaltenen Vertreters: einen Schau-Basiswert im eigenen Standard und Rennattribute. Funkendrachen sind die besten Schautiere, Wyvern die schnellsten Flieger.
- **Schau:** In einer Artklasse treten nur starke Vertreter dieser Art an. Die offene Klasse zieht Schau-Spezialisten aller Arten an und ist etwas stärker.
- **Rennen:** Dorfrennen haben ein gemischtes Feld; Regionalrennen locken Rennspezialisten an, vor allem Wyvern.
- **Die Liga bestimmt die Stärke:** wie gut die Rivalen ihre Tiere halten, wie erfahren diese sind und wie gut ihre Coaches sind. In der Dorfliga gewinnt ein guter Drache oft, aber nicht immer; die Regionalliga ist stärker und ausgeglichener.
- **NPCs haben wie eigene Drachen Erfahrung** (bis +8 % Basiswert) und eine Bindungsstufe. Bindungsboni sind bei ihnen aber nur gelegentlich (im Dorf etwa jeder vierte NPC, regional mehr als die Hälfte).
- Die Garantie gilt auch gegen NPCs: Ihre Bindung verschiebt ebenfalls nur die Obergrenze des Korridors.
- Die Rivalen-Simulation bleibt einfach: Die Werte stehen in einer Tabelle je Art, statt dass die Rivalen wirklich züchten ([Wirtschaft](wirtschaft-und-progression.md#rivalen)).

### Startaussicht vor der Nennung

Vor jeder Nennung zeigt das Anschlagbrett, worauf sich der Spieler einlässt: das feste Gegnerfeld, den Korridor des eigenen Drachen und den Platz, auf dem er bei schwachem (`p ≈ 0,3`), durchschnittlichem (0,5) und geübtem Spiel (0,8) landen würde, dazu den Platz mit dem Coach. Eine kurze Einschätzung fasst das zusammen:

| Einschätzung | Bedeutung |
|---|---|
| Favorit | schon mit durchschnittlichem Spiel auf Platz 1 |
| Podestkandidat | mit durchschnittlichem Spiel auf dem Podest |
| Außenseiter | aufs Podest nur mit gutem Spiel |
| chancenlos | selbst mit perfektem Spiel kein Preisgeld |

So zahlt niemand blind Startgebühren für aussichtslose Starts, und man sieht, wie viel das eigene Spiel ausmacht.

### Erfahrung und Bindung

- **Erfahrung** in der Disziplin hebt den Basiswert um bis zu +8 %. Ein erfahrener Veteran schlägt einen gleich begabten Neuling, aber keinen deutlich besser veranlagten ([Laufbahn](drachenleben.md#laufbahn-und-erfahrung)).
- **Bindung erweitert den Korridor nach oben:** Ein Drache, der seinem Züchter vertraut, setzt Kommandos besser um. Ab der Stufe „Verbunden“ steigt `o` um 2 Prozentpunkte, bei „Seelenband“ um 4. Scheue Drachen setzen Kommandos unzuverlässig um ([Bindung](drachenleben.md#bindung)).
- **Eigenheiten** verschieben einzelne Starts leicht (z. B. „Angeber“, „Lampenfieber“).

## Minispiel oder Coach

| Situation | Ablauf |
|---|---|
| Kein Coach für die Disziplin | Der Spieler spielt das Minispiel. |
| Coach angestellt | Vor jedem Start wählbar: **selbst spielen** oder **Coach übernimmt** (automatische Auflösung). |

### Gegen Minispiel-Ermüdung

Entschieden in der [Ergänzung zu ADR 0002](../entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md#ergänzung-2026-11-06-nach-dem-konzept-review).

- **Stallbursche ab Spielbeginn**: Ein günstiger Einsteiger-Coach (Skill 0, `p̄ ≈ 0,30`) ist von Anfang an im Gestüt und kann alle Disziplinen automatisch auflösen. So gilt [ADR 0002](../entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md) weiter (automatisch nur mit Personal), aber niemand muss jeden Start spielen. Echte Coaches heben den Erwartungswert.
- **Nennungslimit**: höchstens drei Starts pro Veranstaltung und Gestüt. Das hält die Saison überschaubar und zwingt zur Auswahl der besten Drachen.
- **Assistenzmodus** (Barrierefreiheit): In den Einstellungen lässt sich `p` fest auf 0,5 setzen, ohne Coach-Kosten. Das ist neutral fürs Balancing, weil es dem durchschnittlichen Spieler entspricht, und hilft bei Rhythmus- oder Feinmotorik-Hürden.

### Coaches

- Ein Coach pro Disziplin: **Arenameister** (Kampf), **Schau-Handler** (Schau), **Flugjockey** (Rennen), **Schießmeister** (Zielschießen). Coaches trainieren die Drachen in ihrer Disziplin und betreuen ihre Starts.
- **Skill 1–10** bestimmt die Verteilung von `p`:
  - Erwartungswert z. B. `p̄ = 0,30 + 0,06 · Skill` (Stallbursche mit Skill 0 → 0,30; Skill 1 → 0,36; Skill 10 → 0,90).
  - Die Streuung sinkt mit steigendem Skill.
  - Ein sehr guter Spieler kann also mehr herausholen als ein Spitzencoach, aber der Spitzencoach ist verlässlich.
- Coaches sammeln Erfahrung und steigen im Skill.
- **Eigenheiten** (Beispiele): „Thermikflüsterer“ (Bonus auf Bergstrecken), „Liebling von Richterin Ammerland“ (Bonus bei einer bestimmten Richterin), „Hitzkopf“ (hohe Streuung).
- Kosten: Gehalt pro Saison, Spitzencoaches zusätzlich Prämien bei Siegen.
- Die automatische Auflösung wird als kurze Zusammenfassung oder optionale Wiederholung (Replay) gezeigt.

## Disziplinen

### Schau

- Bewertung gegen einen **Rassestandard** (z. B. „Hörner sichelförmig, Spannweite 2,1 × Körperlänge, Muster getigert“).
- Basiswert aus Standardtreue, Farbe, Muster, Glanz, Symmetrie, Seltenheit und Zustand.
- **Richter** haben persönliche Vorlieben; wer sie kennt, präsentiert gezielt.
- **Moden** wechseln jede Saison und verschieben Standards und Marktpreise.
- **Minispiel „Ringvorführung“**:
  - *Ringlauf*: Rhythmus halten, damit der Drache gleichmäßig läuft. Unruhige Drachen (wenig Gelassenheit) machen das schwerer.
  - *Präsentation*: In Schlüsselmomenten wählt der Spieler, welche Stärke er dem Richter zeigt (Hörner, Flügel, Muster …). Wer die Vorlieben des Richters kennt, ist im Vorteil.
- Korridor: eng (Startwert ±8 %).

### Rennen

- Streckenprofile: Sprint, Langstrecke, Bergpass (viele Kurven), Thermikstrecke, Unwetter.
- Varianten: Flugrennen, Bodenrennen (Lindwürmer), Schwimmrennen (Gezeitendrachen).
- Basiswert aus Geschwindigkeit, Wendigkeit, Ausdauer und Masse, gewichtet nach Streckenprofil.
- **Minispiel**: Steuerung durch den Parcours, Energiemanagement (Sprinten kostet Ausdauer), Thermik und Windschatten nutzen. Die Attribute bestimmen Höchsttempo, Kurvenradius und Energievorrat.
- **Animation**: Der eigene Drache und der Schrittmacher fliegen sichtbar. Beim Sprinten und Steigen schlagen sie kräftig mit den Flügeln, beim Reisetempo ruhiger, in der Thermik gleiten sie. Himmelsdrachen bewegen sich mit einer Körperwelle, Lindwürmer im Bodenrennen schlängelnd.
- Korridor: weiter (Startwert ±15 %).
- **Klassen (Entscheidung 2026-11-07): Rennen bleiben offen für alle Arten.** Es gibt keine Art- oder Bauplanklassen wie in der Schau.
  - Begründung: Im Rennen zählt Tempo. Einen schnellen Drachen zu züchten ist genau die Aufgabe, also soll eine langsame Art nicht durch eine eigene Klasse geschützt werden („Zucht entscheidet“).
  - Frust entsteht nicht durch langsame Arten, sondern durch blinde Nennungen. Dagegen hilft die [Startaussicht](#startaussicht-vor-der-nennung).
  - Dorfrennen haben gemischte Felder, in denen auch Funkendrachen aufs Podest kommen, besonders auf dem Bergpass. Regionalrennen gehören den Rennzüchtern.
  - Klassen nach Bauplan entstehen später als eigene Varianten (Flugrennen, Bodenrennen für Lindwürmer, Schwimmrennen für Gezeitendrachen), sobald es Arten gibt, die nicht fliegen. Im Vertical Slice fliegen alle drei Arten.
  - Neu prüfen, wenn Spieltests zeigen, dass Züchter mit langsamen Arten das Rennen ganz meiden.

### Zielschießen

- Basiswert aus Präzision, Odem-Reichweite, Odem-Kraft und Gelassenheit.
- **Minispiel**: Zielen mit wackelndem Fadenkreuz (je höher die Präzision, desto ruhiger), Wind einrechnen, Odem aufladen und im richtigen Moment loslassen.
- Korridor: mittel (Startwert ±12 %).

### Kampf (Arena)

- Turnierregeln: Wer aufgibt oder zu viel Schaden nimmt, verliert. Kein Tod; Verletzungen brauchen Heilzeit.
- Elemente-Rad (Entwurf): Feuer > Eis > Wind > Erde > Wasser > Feuer; Gift und Licht als Sonderfälle.
- Größe vs. Wendigkeit: Schwere Drachen treffen hart, wendige weichen aus.
- **Techniken**: Gene (Stachel, Odem-Typ) sowie Training und Mentoren schalten **Kommandos frei**. Deren Grundwirkung gehört zum Basiswert B des Drachen, nicht zu `p`.
- **Minispiel**: Rundenbasierte Kommandos (Angriff, Odem, Ausweichen, Abwehr, Technik).
- **Schnittstelle zu ADR 0002**: Auch der Kampf liefert ein `p`, definiert als Anteil guter Entscheidungen im Vergleich zu einer Referenz-KI. Beide Kämpfer haben einen eigenen Korridor; NPC-Gegner und Coaches spielen mit einem `p` aus ihrer Skill-Verteilung. Die Auflösung ist deterministisch: Der Korridor skaliert die Wirksamkeit der Aktionen. Gute Taktik kann knappe Duelle drehen, aber keine deutlich überlegenen Gegner besiegen.
- Der Kampf ist die aufwendigste Disziplin. Er gehört zum Kern-1.0, kommt aber erst nach dem Vertical Slice ([Roadmap](../roadmap.md)).
- Der Coach übernimmt die Taktik mit einer KI, deren Entscheidungsqualität vom Skill abhängt.

### Weitere Disziplinen (Ideen)

Kunstflug/Dressur, Lastenflug, Tauchen, Schatzsuche, **Staffeln** (Teamwettbewerbe mit mehreren Drachen eines Gestüts).

## Rahmen

- **Ligen**: Dorfschau → Regionalmeisterschaft → Königliche Meisterschaft. Aufstieg über Ruf und Platzierungen.
- **Altersklassen**: Jugendwettbewerbe für Halbstarke, Veteranenklassen für Drachen ab 8 Jahren.
- **Rivalen mit Gesichtern** treten mit ihren Aushängeschild-Drachen immer wieder an ([Drachenleben](drachenleben.md#rivalen-mit-gesichtern)).
- **Startgebühren** und **Preisgelder**. In der Dorfliga wird die Startgebühr bei leerer Truhe angeschrieben und vom Preisgeld einbehalten; ohne Preisgeld bleibt sie als Schuld ([weiche Insolvenz](wirtschaft-und-progression.md#kapazität-und-geldsenken)).
- **Titel** werden im Stammbaum vermerkt („Ch. Glutherz vom Aschenhorst“) und steigern den Wert der Nachkommen. Sichtbar werden sie als Pokal im Kontor und als Rosette an der Boxtür ([Raumansichten](../oberflaeche/raumansichten.md)).
