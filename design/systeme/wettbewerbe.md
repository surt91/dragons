# Wettbewerbe

Status: Entwurf · Grundsatzentscheidung: [ADR 0002](../entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md) · Verwandte Dokumente: [Attribute](attribute.md)

## Grundprinzip: der Leistungskorridor

**Zucht entscheidet, Können verfeinert.**

Aus den Attributen des Drachen, seiner Tagesform und ggf. dem Rassestandard berechnet sich ein **Basiswert B**. Um diesen Basiswert liegt ein schmaler **Leistungskorridor**. Das Minispiel (oder der Coach) bestimmt nur, **wo im Korridor** das Ergebnis landet.

```
Basiswert   B  = f(Attribute, Tagesform, Standard)      // deterministisch
Korridor       = [ B · (1 − u),  B · (1 + o) ]
Leistung    p  ∈ [0, 1]                                  // aus Minispiel oder Coach
Ergebnis       = Korridor_min + p · (Korridor_max − Korridor_min) + kleines Rauschen
```

- Startwerte: `u = o = 10 %`; Schau enger, Rennen weiter (siehe Disziplinen).
- **Garantie**: Die Korridorbreite ist kleiner als der typische Abstand zwischen Qualitätsstufen. Ein hässlicher Drache kann eine Schau nicht gewinnen, und ein Spitzendrache landet auch bei völligem Versagen (`p = 0`) nicht auf dem letzten Platz.
- **Balancing-Richtwert**: In einem Feld von 8 Teilnehmern macht gutes Spiel typischerweise 1–3 Plätze aus.
- **Das Minispiel misst die Ausführungsqualität relativ zum eigenen Drachen**, nicht absolut. Mit einem langsamen Drachen kann man im Rennen-Minispiel trotzdem `p = 1` erreichen – schneller als sein Korridor erlaubt wird er dadurch aber nicht.

### Idee: Bindung erweitert den Korridor nach oben

Ein Drache, der seinem Züchter vertraut, setzt Kommandos besser um: Hohe Bindung erhöht `o` (z. B. von 10 % auf 15 %). Pflege wird dadurch auch für Wettbewerbe wichtig.

## Minispiel oder Coach

| Situation | Ablauf |
|---|---|
| Kein Coach für die Disziplin | Der Spieler spielt das Minispiel. |
| Coach angestellt | Vor jedem Start wählbar: **selbst spielen** oder **Coach übernimmt** (automatische Auflösung). |

### Coaches

- Ein Coach pro Disziplin: **Arenameister** (Kampf), **Schau-Handler** (Schau), **Flugjockey** (Rennen), **Schießmeister** (Zielschießen).
- **Skill 1–10** bestimmt die Verteilung von `p`:
  - Erwartungswert z. B. `p̄ = 0,30 + 0,06 · Skill` (Skill 1 → 0,36; Skill 10 → 0,90).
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
- Korridor: weiter (Startwert ±15 %).

### Zielschießen

- Basiswert aus Präzision, Odem-Reichweite, Odem-Kraft und Gelassenheit.
- **Minispiel**: Zielen mit wackelndem Fadenkreuz (je höher die Präzision, desto ruhiger), Wind einrechnen, Odem aufladen und im richtigen Moment loslassen.
- Korridor: mittel (Startwert ±12 %).

### Kampf (Arena)

- Turnierregeln: Wer aufgibt oder zu viel Schaden nimmt, verliert. Kein Tod; Verletzungen brauchen Heilzeit.
- Elemente-Rad (Entwurf): Feuer > Eis > Wind > Erde > Wasser > Feuer; Gift und Licht als Sonderfälle.
- Größe vs. Wendigkeit: Schwere Drachen treffen hart, wendige weichen aus.
- Techniken aus der Genetik (Stachel, Odem-Typ) und aus dem Training (gelernte Manöver).
- **Minispiel**: Rundenbasierte Kommandos (Angriff, Odem, Ausweichen, Abwehr, Technik). Der Leistungskorridor wirkt hier auf die Wirksamkeit der Aktionen: Gute Taktik kann knappe Duelle drehen, aber keine deutlich überlegenen Gegner besiegen.
- Der Coach übernimmt die Taktik mit einer KI, deren Entscheidungsqualität vom Skill abhängt.

### Weitere Disziplinen (Ideen)

Kunstflug/Dressur, Lastenflug, Tauchen, Schatzsuche, **Staffeln** (Teamwettbewerbe mit mehreren Drachen eines Gestüts).

## Rahmen

- **Ligen**: Dorfschau → Regionalmeisterschaft → Königliche Meisterschaft. Aufstieg über Ruf und Platzierungen.
- **Altersklassen**: Jugendwettbewerbe für Halbstarke.
- **Startgebühren** und **Preisgelder**.
- **Titel** werden im Stammbaum vermerkt („Ch. Glutherz vom Aschenhorst“) und steigern den Wert der Nachkommen.
