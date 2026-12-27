# 0037 – Mechanik-Entschlackung vor 1.0

- Status: angenommen (Einzelentscheidungen des Auftraggebers am 2026-12-01)
- Datum: 2026-12-01
- Geändert durch: [ADR 0038](0038-kompatibilitaets-schnitt-vor-1-0.md) – was dort entschieden ist, gilt vor diesem ADR; [ADR 0062](0062-vorhaben-der-jahreszeit.md) (Pflegen und Spielen entfallen)
- Ändert / ergänzt: [ADR 0001](0001-genetik-sichtbar-durch-geraete-und-wissenschaftler.md), [ADR 0013](0013-zeit-im-fluss-saisonkalender-und-halte.md), [ADR 0022](0022-trainingsplatz-und-meistertechniken.md), [ADR 0023](0023-trophaeenzimmer-im-kern.md), [ADR 0025](0025-werkbank-und-expeditionen.md), [ADR 0028](0028-kampf-baenderkampf.md), [ADR 0033](0033-kampfliga.md), [ADR 0035](0035-lieferauftraege-und-deckanfragen.md), [ADR 0036](0036-ko-kampf-lebenspunkte.md)
- Grundlage: [Mechanik-Durchsicht 2026-12-01](../reviews/2026-12-01-mechanik-entschlackung.md)

## Kontext

Die systematische Durchsicht vor 1.0 hat neben drei klaren Logik-Bugs mehrere Mikromechaniken offengelegt, die spürbaren Regel-, Code- und Oberflächenballast erzeugen, aber kaum spielerischen Mehrwert liefern (z. B. +10-%-Kampf-Ringregeln, +2-%-Übungstechniken für eine ganze Jahreszeit, 11-Grad-Bruttemperatur-Slider mit zwei sinnvollen Stufen, getrennte Schau-Klassen ohne Minispiel-Unterschied, Dauergehalt für eine Kundschafterin bei vier Einmal-Expeditionen).

Der Auftraggeber hat am 2026-12-01 alle 14 Punkte einzeln entschieden, um das Spiel vor 1.0 deutlich klarer, ehrlicher und angenehmer spielbar zu machen, ohne bestehende Spielstände zu brechen (Kern-Regel 5: kein unnötiger Versionssprung; alte Felder beim Laden tolerant behandeln).

## Entscheidung

Umsetzung in fünf thematisch getrennten Paketen (jeweils einzeln getestet und auf `main` geprüft):

### Paket A – Logik-Bugs, Bruttemperatur & Brief-Schubladenschrank
1. **3 Logik-Bugs beheben:**
   - `auftraege.ts` (`berechneDeckgebuehr`): doppeltes `/ 100` auf `qualitaet(d, woche)` entfernen, damit der Gütebonus (bis +70 Gold) greift.
   - `auftraege.ts` (`erzeugeNeuenAuftrag`): Merkmalswünsche bei festgelegter Art gegen `artFrequenzen` filtern, sodass keine genetisch unmöglichen Aufträge entstehen; Goldlohn fair über regulärem Händlerpreis ansetzen.
   - `wettbewerb-wertung.ts` (`korridorEinfluesse`): Eigenheit `lampenfieber` wirkt nur noch beim **1. Start jeder Jahreszeit** (`lampenfieberStarts = 1`), sodass der 2. Festtag einer Jahreszeit frei davon ist.
2. **Bruttemperatur auf 2 klare Modi vereinfachen:** Statt 11-Stufen-Slider (`26–36 °C` mit Malus-Fallen und dominierten Werten) nur noch zwei verständliche Einstellungen: **Normal (32 °C, 1 Woche)** und **Warm (34 °C, mehr Weibchen)**. Alte gespeicherte Gradzahlen werden sauber zugeordnet.
3. **Brief-Schubladenschrank öffnen:** Neben `halterbrief` werden 3–4 weitere besondere Briefarten zum Aufbewahren/Aufhängen freigeschaltet (`ehrung`, `rivale`, `abschied`, `urkunde`).

### Paket B – Kampf-Ringregeln, Übungstechniken & Besondere Tage
4. **Kampf-Ringregeln entfernen:** `Drängen`, `Flammengang` und `Bänderjagd` entfallen als Regelmechanik in Kampfliga, Kalender, Anschlagbrett, Übungskampf, Kern und Handbuch. Die drei Canvas-Requisiten in `packages/app/src/minispiele/kampf/zeichnen.ts` (Kreidekreis, Feuerschalen, Bänder-Pfosten) bleiben rein dekorativ nach Spieltag/Festtag wechselnd erhalten (im K.-o.-Kampf ohne Bänder-Pfosten).
5. **Übungstechniken straffen:** Die 12 Basiswert-Übungstechniken für Schau, Rennen und Zielschießen (`+2 %` für 3 besondere Tage) entfallen; der Fokus liegt auf den **5 Meistertechniken** (über Coaches & Stufe-2-Anlagen) sowie den **3 dauerhaften Kampftechniken** (`rammstoss`, `kurzerAtem`, `schweiffinte`), die künftig **in jedem Kampf (Liga & K. o.)** mit moderater Einzelwirkung je Kommando greifen (z. B. −0,5 Kraftkosten oder kleiner Wucht-Bonus, über `kampf-abstimmung.ts` abgestimmt). Bereits gespeicherte alte Technik-IDs werden beim Laden still ignoriert.
6. **Schauvorbereitung & Brutpflege als besondere Tage streichen:** Beide entfallen ersatzlos; die 3 besonderen Tage je Jahreszeit gehören klar Abenteuern, Ausflügen und den 3 Kampftechniken.

### Paket C – Schau, Training, Blessur & Routine-Halte
7. **Eine Schau je Liga:** Artklasse und Offene Klasse werden auf eine einzige Schau-Veranstaltung je Liga zusammengeführt (Reinrassige gegen ihren Artstandard, Mischlinge gegen den bestpassenden Artstandard; keine Aussperrung von Mischlingen, Wegfall der 5-fach-Aufspaltung je Liga und der überzähligen Gastgestüte).
8. **Doppeltes Training streichen & Anlagen-Stufe 2 aufwerten:** Die 4 „Selbst trainieren“-Spalten im Jahreszeit-Fenster entfallen (Training läuft klar über Trainingspläne und Coaches). Trainingsanlagen Stufe 2 erhöhen den Trainingsfaktor spürbar (z. B. `1,1 → 1,25`) statt bei `1,1` stehen zu bleiben, und die Schau-Meistertechnik `grosserAuftritt` wird spürbar aufgewertet.
9. **Blessur/Schonung & Routine-Halte:**
   - **Konsequente K.-o.-Blessuren (Turnier & Abenteuer-Kämpfe Grauschwinge/Steinkreis):** Blessuren richten sich im K.-o.-Kampf nach den **eigenen Rest-LP** (statt wie bisher nach Gegner-LP nur beim Ausscheiden): **0 LP (K. o.)** → sichere Blessur (nur bei hoher Konstitution / Eigenheit `zäh` leicht gemildert, z. B. ~75 %); **1–25 % Rest-LP** → spürbare Chance (~40 %, nach Konstitution/`zäh`); **> 25 % Rest-LP** → keine Blessur. Im 3-Runden-Turnier zählt der niedrigste LP-Stand der eigenen Runden (Schonung greift erst nach Turnierende). Der sportliche Bänderkampf in der Liga bleibt selten bei klarer Niederlage (ab 2 Bändern Rückstand).
   - **Schonung:** Sperrt konsequent auch körperliche Ausflugs-Proben (Rennen/Kampf/Zielschießen im Ausflug) und dauert 3 Wochen (2 Wochen mit Tierärztin Hella), sodass mindestens ein Festtag betroffen ist.
   - **Routine-Halte:** Unkritische Routine-Halte (z. B. reine Phasenwechsel ohne fällige Entscheidung) stoppen „Weiter“ nicht mehr, sondern erscheinen im Wochenbericht.

### Paket D – Zustandswerte ehrlich machen & Wissenschaftler aufwerten
10. **Zustandswerte & Stimmung aufräumen:** Totes `pigmentierung` entfällt; Erschöpfung wird im Steckbrief sichtbar, sobald sie spürbar Leistung kostet; `praesentation` wird im Steckbrief angezeigt; die ~15 Stimmungsregeln werden auf wenige klar nachvollziehbare Faktoren mit spürbarerer Spanne gestrafft.
11. **Wissenschaftler behalten, aber klar aufwerten & vergünstigen:** Wissenschaftler bleiben als Personal erhalten, werden aber im Gehalt/Handgeld deutlich günstiger und erhalten **echte dauerhafte Vorteile** neben den Laborgeräten (analog zu Tierärztin Hella bei Blessuren – z. B. spürbare Boni auf Aufzucht, Brut/Eier, Glanz/Präsentation oder Erholung je Fachgebiet).

### Paket E – Abenteuer-Schliff (Glücksbringer, Merle & Werkbank-Esse)
12. **Glücksbringer-Formel streichen:** Die 4 Glücksbringer bleiben als reine Hort-/Erinnerungs-Andenken erhalten, ohne eigenes Wirkungs- und Cap-System.
13. **Expeditionen, Merle & Werkbank glätten:** Kundschafterin Merle begleitet Expeditionen fest gegen das Expeditions-Honorar statt als 336-G/Jahr-Dauerangestellte mit Fortbildung; die Expeditionsformel wird verschlankt; die Werkbank-Esse-Wartezeit-Hürde wird vereinfacht (direkte Fertigung ohne leere Odem-Wartezeit); der `Granatring` wird als Vitrinenschmuck ausstellbar.

### Bewusst unverändert vor 1.0
- **Futter-Mikro-Editor** (Standardpläne funktionieren gut; Umbau vor 1.0 zu großer Eingriff) und **Trophäenzimmer-2D-Raster** bleiben vor 1.0 unangetastet.

## Konsequenzen

- **Positiv:** Deutlich weniger Regel- und UI-Ballast in Kalender, Anschlagbrett, Jahreszeit-Fenster, Bruthaus, Technikfenster, Kampfring und Personal; drei echte Logik-Bugs behoben; alle verbleibenden Mechaniken (Meistertechniken, 3 Kampftechniken, Wissenschaftler, Anlagen Stufe 2, Bruttemperatur, Stimmung, Schonung) haben klare, spürbare Wirkung.
- **Abwärtskompatibilität:** Alte Spielstände mit gespeicherten `ringregel`, gestrichenen Übungstechniken, `schauvorbereitung`, `pigmentierung`, alten Bruttemperatur-Werten oder angestellter Kundschafterin Merle werden beim Laden bzw. Weiterführen tolerant und ohne Fehler verarbeitet (kein Versionssprung nötig, sofern sauber abgefangen).
- **Balancing:** Nach Abschluss der Pakete B–D läuft die Langzeit-Probe (`werkzeuge/langzeit-probe.ts`) und `kampf-abstimmung.ts`, um Auswirkungen auf Preisgelder, Trainingskurven und Kampf-Siegraten zu prüfen.

## Nachtrag 2026-12-10: Brutmodus im Spielstand

Auftraggeber 2026-12-10: vor 1.0 umbauen. Der Spielstand speichert den Brutmodus (`bruthaus.modus`, `ei.brutmodus`: `'normal' | 'warm'`) statt einer Gradzahl; Gradzahl und Brutdauer je Modus stehen nur in `BRUT.modi`. Die alte 26–36-°C-Skala samt Brutdauer-Stufen und Schlupf-Malus ist entfallen, ebenso `setzeBruttemperatur` und `brutModus(°C)`. Halter brüten im Modus Normal (`HALTER_BRUT`, zwei Wochen). Die Genetik rechnet die Umkehr weiter aus der Gradzahl des Modus (`umkehrWahrscheinlichkeit`). Das Thermometer der App zeigt die Gradzahl des Modus auf einer reinen Anzeigeskala (`THERMOMETER_SKALA`). Spielverhalten unverändert; alte Stände mit Gradzahl werden nach ADR 0038 nicht übertragen. Damit gilt der Satz zu „alten Bruttemperatur-Werten“ unter „Abwärtskompatibilität“ nicht mehr.
