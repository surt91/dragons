# Spielstart: Gründung, Schwierigkeit, Startdrachen

Status: gebaut in einer ersten Fassung (2026-11-17, [ADR 0031](../entscheidungen/0031-spielstart-gruendung-werkstatt-markt.md); was davon vorläufig ist und was fehlt: Abschnitt „Gebaut“ am Ende), sonst Entwurf · Verwandte Dokumente: [Genetik](genetik.md), [Arten und Hybride](arten-und-hybride.md), [Forschung und Wissen](forschung-und-wissen.md), [Raumansichten](../oberflaeche/raumansichten.md)

## Gründungsurkunde

Ein neues Spiel beginnt mit einer **Gründungsurkunde**. Das ist ein Pergament im 90er-Rahmen, das der Spieler ausfüllt und am Ende siegelt:

| Feld | Inhalt |
|---|---|
| Name des Züchters | erscheint in Briefen und auf Urkunden |
| Gestütsname | wird zum Zwingernamen aller eigenen Drachen („… vom Aschenhorst“) |
| Wappen | Farben und Symbol; erscheint auf Bannern, Siegeln und Rosetten |
| Schwierigkeitsgrad | siehe unten |
| Startvariante | klassisch, Startdrachen wählen oder selbst erschaffen |
| Weltsamen | optional; gleicher Samen → gleiche Welt (Händlerangebote, Rivalen, Wildpopulationen). Lässt sich teilen. |
| Optionen | Assistenzmodus für Minispiele, Künstler-Server ([Künstler](kuenstler.md)) |

## Schwierigkeitsgrade

Die Schwierigkeit ändert den **Rahmen, nicht die Regeln**: Genetik, Leistungskorridor und Informationsebenen sind auf allen Stufen gleich. Die Tabelle ist das Konzept für Phase 5; alle Zahlen darin sind Startwerte. Was heute gilt, steht im Code: Das Spiel kennt bisher nur einen Grad, sein Startgold ist `START.geld` in [`packages/kern/src/spiel/daten/wirtschaft.ts`](../../packages/kern/src/spiel/daten/wirtschaft.ts). „Ausgewogen“ entspricht diesem Wert, die anderen Grade setzen ihn höher oder niedriger. Wo die Stellgrößen eines Grads im Code sitzen (Startgold, Preise, Gegnerniveau, Führungsdeckel der Gegner) und wie ein Grad sie verstellt: README des Kerns, Abschnitt „Stellwerte“ ([`packages/kern/src/spiel/README.md`](../../packages/kern/src/spiel/README.md)).

| | Gemütlich | Ausgewogen | Anspruchsvoll | Meisterzüchter |
|---|---|---|---|---|
| Startgold | deutlich mehr | `START.geld` (heutiger Start) | weniger | deutlich weniger |
| Gründungspunkte (für Wahl oder Schmiede) | 120 | 90 | 60 | 40 |
| Stärke der Gegnerfelder | −10 % | normal | +8 % | +15 % |
| Preise für Futter, Geräte, Personal | −15 % | normal | +10 % | +20 % |
| Hilfen | Hinweise des Stallburschen, Tipps im Zuchtnotizbuch, Erbfolge-Abakus ab Start | Hinweise des Stallburschen | nur Zuchtnotizbuch | keine |
| Weiche Insolvenz | großzügig | normal | streng | einmalig, danach Spielende (optional) |

## Startvarianten

### 1 – Klassischer Start (Lehrgang)

Ein Paar Funkendrachen und ihr erstes Ei im Bruthaus ([ADR 0007](../entscheidungen/0007-wenige-drachen-tiefe-bindung.md)). Das Tutorial baut darauf auf. Diese Variante ist für das erste Spiel empfohlen.

Das Gründerpaar ist nach [ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md) zusammengestellt (Startwerte im Langzeit-Slice):

| Eigenschaft | Zweck |
|---|---|
| beide mischerbig an einem gut sichtbaren, intermediären Merkmal (Farbschlag), sodass der Nachwuchs 1 : 2 : 1 aufspaltet | erstes Lehrgen: Jedes Ei ist informativ |
| in zwei bis drei Merkmalen sichtbar verschieden (zum Beispiel Horn, Muster, Kamm) | Die Gründer sind Individuen, und ihr erstes Kind zeigt, welches Merkmal sich durchsetzt |
| beide weiterhin verdeckte Albino-Träger | zweite Lektion: verdeckte Träger |
| zusammen fehlen ihnen mindestens zwei Ideal-Allele des Standards | Markt, Deckkatalog und Wildfänge haben eine Aufgabe ([ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md)) |

Die Gründer sind in der Dorfliga von Anfang an Podestkandidaten. Den Aufstieg in die höheren Ligen bringt erst die Zucht ([Wettbewerbe](wettbewerbe.md#ligen-als-leiter)).

### 2 – Startdrachen wählen

Auf dem **Gründungsmarkt** liegen 6–8 Angebote aus, die aus dem Weltsamen erzeugt sind:

- Paare, einzelne Drachen und ein Ei, verteilt über alle Arten des Kern-1.0
- jedes Angebot mit kurzer Herkunftsgeschichte („Erbstück einer alten Züchterfamilie“, „Wildfang aus dem Nebelmoor“)
- sichtbar ist nur, was man mit bloßem Auge sieht, plus 1–2 Zertifikate
- jedes Angebot hat einen Preis in Gründungspunkten, der aus seinem Genom berechnet wird (siehe Punktesystem)

Der Spieler wählt im Rahmen seiner Gründungspunkte höchstens 3 Drachen bzw. Eier.

### 3 – Selbst erschaffen: die Gründerwerkstatt

Der Spieler gestaltet 1–3 Gründer selbst, mit direktem Zugriff auf die Genetik:

1. **Art und Geschlecht wählen.** Es gibt nur reine Grundarten; Hybride entstehen erst durch Zucht.
2. **Ausgangspunkt ist das Wildtyp-Genom der Art** (0 Punkte): häufige Allele, durchschnittliche polygene Werte.
3. **Gene nach Gruppen ändern:** Farbe, Muster, Form, Leistung, Wesen, Zucht. Jede Gruppe zeigt die Loci mit ihren Allelen, sortiert nach dem [Gen-Katalog](genetik.md#gen-katalog-erster-entwurf).
4. **Live-Vorschau:** Der Drache wird sofort neu gezeichnet. Daneben stehen die Spannen der Potenziale und der Punktestand.
5. **Würfeln** erzeugt einen zufälligen, gültigen Gründer als Anregung. **Vorlagen** lassen sich speichern und als kurzer Code teilen.

#### Punktesystem

Die Kosten werden aus den Daten **berechnet**, nicht von Hand je Allel gepflegt. So bleiben sie auch bei neuen Genen stimmig.

- **Seltenheit:** Häufige Allele der Art kosten nichts. Seltene kosten nach ihrer Häufigkeit in der Wildpopulation (z. B. `kosten = runde(4 · log2(häufigstes / gewähltes))`).
- **Reinerbigkeit:** Ein reinerbiges seltenes Allel kostet doppelt so viel wie ein mischerbiges. Träger sind also billig, Merkmalsträger teuer – eine erste Mendel-Lektion.
- **Leistung:**
  - Polygene Werte nach oben zu schieben kostet mit jedem Schritt mehr (quadratisch), damit sich Spitzenwerte in einem Attribut nicht billig erkaufen lassen.
  - Eine Obergrenze je Attribut verhindert „Wunderdrachen“, etwa Art-Basis + 25.
- **Nachteile geben Punkte zurück:**
  - Trägerschaft einer Erbkrankheit, niedrige Werte, ungünstiges Wesen
  - höchstens +20 Punkte, damit niemand nur aus Nachteilen „spart“
- **Nicht wählbar:** Mutationen, Atavismen und Hybrid-Elemente. Die bleiben Entdeckungen im Spiel.
- **Entschieden (Auftraggeber, 2026-11-17): Ideal-Allele** dürfen in der Gründerwerkstatt eingebaut werden, wenn die Punkte dafür ausreichen; eine eigene Grenze gibt es nicht. Die Werkstatt gehört zu 1.0.
- **Entschieden (Auftraggeber, 2026-11-17): drei Voreinstellungen für die Startpunkte** – „Schwer“, „Normal“ und „Sandbox“ (dort ist alles erlaubt). Vorgeschlagene Punktwerte mit Messung: [ADR 0031](../entscheidungen/0031-spielstart-gruendung-werkstatt-markt.md). „Schwer“ hat der Auftraggeber am 2026-12-06 gestrichen; es bleiben Normal und Sandbox (Nachtrag in ADR 0031).
- **Alter:** Gründer starten als junge Erwachsene mit 1–2 Jahren, sind also sofort zuchtreif. Erfahrung und Bindung starten bei null bzw. „Vertraut“.

#### Wissen über selbst erschaffene Gründer

Der Spieler kennt den vollständigen Genotyp seiner selbst erschaffenen Gründer, denn er hat ihn ja entworfen. Das Zuchtnotizbuch führt ihn mit der Quelle „Gründung“. Die Nachkommen sind wieder unbekannt: Ihr tatsächlicher Genotyp erschließt sich wie gewohnt über Beobachtung, Testverpaarungen und das Labor ([ADR 0001](../entscheidungen/0001-genetik-sichtbar-durch-geraete-und-wissenschaftler.md)). Die Prognose des Erbfolge-Abakus ist für die Gründer dadurch von Anfang an vollständig, sofern man ihn besitzt.

### 4 – Szenario

Gebaut ([ADR 0056](../entscheidungen/0056-szenario-modus.md)): ein vorgegebenes Gestüt mit einem Ziel und einer Frist, als vierter Startweg. Der Katalog steht in [`daten/szenarien.ts`](../../packages/kern/src/spiel/daten/szenarien.ts). Ziel und Restzeit hängen an der Pinnwand und stehen im Menü unter „Szenario“. Ist das Ziel erreicht oder die Frist vorbei, hält das Spiel an und zeigt den Ausgang; danach geht es ohne Frist weiter. Ein geschafftes Szenario trägt einen Stern in der Liste „Deine Gestüte“.

### 5 – Später: New Game+

Die eigene Rasse wird Grundart der nächsten Partie ([Ideen-Pool](../ideen-pool.md)).

## Ausgangslage des Gestüts

Gebaut ist: zu Beginn stehen Kontor, Stall, Bruthaus und Sonnenwiese, das Labor ist ein Bauplatz – in allen Voreinstellungen ([ADR 0031, Nachtrag Startgebäude](../entscheidungen/0031-spielstart-gruendung-werkstatt-markt.md)). Die Tabelle unten ist der ältere Entwurf mit einem eigenen Grad „Gemütlich“.

| Gebäude | Gemütlich | sonst |
|---|---|---|
| Stall | Stufe 1 (3 Boxen) | Stufe 1 |
| Bruthaus | Stufe 1 | Stufe 1 |
| Kontor | Stufe 1 | Stufe 1 |
| Labor | Stufe 1 mit Erbfolge-Abakus | Bauplatz |
| Personal | Stallbursche | Stallbursche |

## Was im Kern gebraucht wird

- `neuesSpiel(seed, optionen)` mit Schwierigkeit, Startvariante und Gründern
- Kostenfunktion für Genome: Punktepreis aus Seltenheit, Reinerbigkeit und Leistung; Grenzen und Gültigkeitsprüfung
- Erzeugung des Gründungsmarkts aus dem Weltsamen
- Quelle „Gründung“ im Zuchtnotizbuch

## Gebaut (2026-11-17, ADR 0031)

Ein neues Spiel beginnt mit **„Gestüt gründen“**: beim ersten Start ohne Spielstand, aus dem Menü („Neues Spiel“; das neue Gestüt entsteht neben dem laufenden, [ADR 0050](../entscheidungen/0050-mehrere-gestuete.md)) und über `?gruenden=1` (Schritt und Voreinstellung: `?gruenden=werkstatt&voreinstellung=normal`, Weltsamen mit `?seed=`). `?seed=<n>` ohne weitere Angaben startet wie bisher sofort klassisch.

1. **Urkunde:** Name des Gestüts (Zwingername), Name des Züchters (freiwillig), Kürzel der Kennzeichen, Wappen (Feld und Figur aus einem Raster von zwanzig Farben, eine von vierundzwanzig Figuren, vom Programm gezeichnet; Nachtrag 2026-11-17 in ADR 0031), Voreinstellung. Die Urkunde steht im Menü, hängt als Wandstück im Trophäenzimmer und ihr Wappen im Kopf amtlicher Briefe. Gesiegelt wird sie mit dem Siegel des Gestüts: gemalt je Figur, getönt in den Farben des Wappens.
2. **Startweg:** klassisch (empfohlen), Gründungsmarkt, Gründerwerkstatt oder Szenario.
3. **Gründungsmarkt:** acht Angebote aus dem Weltsamen, zwei oder drei wählen (Weibchen und Männchen), Preis in Gründungspunkten aus den Anlagen, nie über den Punkten der Voreinstellung; ein Wildfang-Paar kostet nichts. „Neu würfeln“ ersetzt alle nicht gewählten Angebote (Auftraggeber 2026-12-05).
4. **Gründerwerkstatt:** ein Paar derselben Art; je Gen-Gruppe die Anlagen beider Kopien mit Punkten, Vorschau beider Drachen, Punktestand, „Überrasch mich“, Zurücksetzen.

Nur der klassische Start beginnt mit einem Ei im Bruthaus; Gründungsmarkt und Werkstatt starten ohne Ei, die Gründer sind aber sofort zuchtreif und können in der ersten Woche verpaart werden (Auftraggeber 2026-12-05/06, `GRUENDUNG_START_EI`).

Die **Schwierigkeitsgrade** sind die Voreinstellungen Normal und Sandbox (eine Aufzählung `Schwierigkeit`; „Ausgewogen“ heißt jetzt „Normal“). Sie wirken auf die Gründung – Gründungspunkte (`GRUENDUNG_JE_GRAD`, Sandbox ohne Grenze) und ob seltene Arten und Ur-Allele wählbar sind (nur Sandbox). Im laufenden Spiel spielen beide mit den Grundwerten; die Stellgrößen (`SCHWIERIGKEITEN`, `packages/kern/src/spiel/daten/schwierigkeit.ts`) bleiben als Ort für einen künftigen Grad. Punktwerte vom Auftraggeber am 2026-11-17 entschieden ([ADR 0031](../entscheidungen/0031-spielstart-gruendung-werkstatt-markt.md)); „Schwer“ (weniger Startgold, höhere Preise, stärkere Gegner) am 2026-12-06 gestrichen, gespeicherte Stände mit „Schwer“ laden als Normal (Nachtrag in ADR 0031). Die Tabelle oben (Gemütlich bis Meisterzüchter, Hilfen, Insolvenz, Ausgangslage) ist damit überholt, soweit sie Grade und Punkte betrifft.

**Abweichungen vom Entwurf:** Punktesystem wie oben, aber Rückgabe je **Paar** auf 20 gedeckelt; Leistungsstufen kosten `4 · Δ²` je Kopie, die Obergrenze ist, was die Art in der Wildbahn trägt; der Markt bietet nur Einzeltiere (keine Paare, kein Ei) und nimmt die Rufschwelle der seltenen Arten ernst (außer in der Sandbox). **Nicht gebaut:** 1–3 Gründer (es ist genau ein Paar), Vorlagen speichern und teilen, Weltsamen als Feld, Optionen auf der Urkunde, Quelle „Gründung“ im Zuchtnotizbuch, Hilfen und Insolvenz je Grad, Ausgangslage je Grad (Labor mit Abakus).

## Ideen für später

- ~~**Idee des Auftraggebers (2026-11-17):** „vielleicht kann die Malerin einen Dienst anbieten das Symbol zu ändern“~~ → umgesetzt: Das Wappen lässt sich bei der Malerin gegen Gold ändern ([Künstler](kuenstler.md)).
