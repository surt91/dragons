# Forschung und Wissen

Status: Entwurf · Grundsatzentscheidung: [ADR 0001](../entscheidungen/0001-genetik-sichtbar-durch-geraete-und-wissenschaftler.md)

## Grundidee

Am Anfang sieht der Spieler nur, was man mit bloßem Auge sieht. Gene, exakte Werte und Wahrscheinlichkeiten werden **Stück für Stück sichtbar**, sobald er das passende **Gerät** gekauft oder den passenden **Wissenschaftler** eingestellt hat. Jedes Gerät deckt genau einen Informationsbereich ab.

So wird der Ausbau des Labors selbst zum Fortschritt: Das Spiel beginnt intuitiv und wird mit jedem Werkzeug analytischer.

## Was ohne Werkzeuge sichtbar ist

- Aussehen (Farbe, Muster, Form) – der Drache selbst
- Name, Alter, Geschlecht (nach dem Schlupf), grobe Art bzw. Mischlingsgrad
- Eltern und Großeltern (Namen)
- Grobe Beschreibungen statt Zahlen: „kräftig“, „flink“, „etwas nervös“
- Wettbewerbsergebnisse

Im **Zuchtnotizbuch** kann der Spieler eigene Beobachtungen und Vermutungen festhalten – auch ohne Geräte lässt sich durch geschickte Testverpaarungen viel herausfinden.

## Informationsebenen

| Ebene | Inhalt |
|---|---|
| 0 – Beobachtung | siehe oben |
| 1 – Messwerte | exakte Ausprägung der Attribute |
| 2 – Potenzial | genetische Obergrenze der Attribute |
| 3 – Genotyp | Allele einzelner Gengruppen, inkl. verdeckter Anlagen |
| 4 – Prognosen | Wahrscheinlichkeiten für den Nachwuchs einer Verpaarung |
| 5 – Tiefenwissen | Kopplungskarte, Inzuchtkoeffizient, Mutationen |

## Geräte (je eines pro Detail)

| Gerät | Zeigt | Ebene |
|---|---|---|
| **Messstand** (Waage, Maßband, Flugmesser) | exakte Attributwerte | 1 |
| **Brutregler mit Thermometer** | exakte Bruttemperatur und Geschlechtsprognose | 1 |
| **Schierlampe** | Blick ins Ei: Geschlecht, Vitalität, Elementanlage | 1 |
| **Knochenleuchte** | Potenzial der Leistungsattribute | 2 |
| **Pigmentprisma** | Farbgene (Grundton, Melanin, Albino, Schillern) | 3 |
| **Musterlinse** | Mustergene | 3 |
| **Skelettspiegel** | Bauplan-Gene, auch verdeckte (z. B. Flügelanlagen eines Lindwurms) | 3 |
| **Elementar-Resonator** | Element- und Drüsengene | 3 |
| **Kraftlabor** | polygene Leistungsallele (Stärke, Ausdauer …) | 3 |
| **Gemütspendel** | Wesens-Gene | 3 |
| **Blutprobenkasten** | Trägerstatus für Erbkrankheiten | 3 |
| **Erbfolge-Abakus** | Wahrscheinlichkeiten für Nachkommen – **nur für Gene, die man bereits sehen kann** | 4 |
| **Zuchtbuch-Archiv** | Stammbaum über viele Generationen, Inzuchtkoeffizient | 5 |
| **Kartentisch der Erbfolge** | Kopplungskarte (Lage der Gene, Crossing-over-Raten) | 5 |
| **Funkenkammer** | erkennt neue Mutationen und Atavismen | 5 |

Wichtiges Detail: Der Erbfolge-Abakus rechnet nur mit dem, was der Spieler schon weiß. Unbekannte Gene erscheinen in der Prognose als „?“. Je besser das Labor, desto präziser die Prognose.

## Wissenschaftler

Wissenschaftler sind der **alternative Weg** zu denselben Informationen. Sie haben ein Fachgebiet, das meist mehrere Gerätebereiche abdeckt.

| Wissenschaftler | Fachgebiet | Deckt ab |
|---|---|---|
| Tierärztin | Gesundheit, Erbkrankheiten | Blutprobenkasten (+ Heilung) |
| Farbkundler | Farbe und Muster | Pigmentprisma, Musterlinse |
| Anatomin | Körperbau | Skelettspiegel, Knochenleuchte |
| Alchemist | Elemente | Elementar-Resonator (+ Rituale für Fernhybriden) |
| Verhaltensforscherin | Wesen, Bindung | Gemütspendel |
| Archivar | Abstammung | Zuchtbuch-Archiv |
| Talentspäher | Leistung | Messstand, Kraftlabor |
| Erbgelehrte | Vererbung | Erbfolge-Abakus, Kartentisch (Endgame) |

### Gerät oder Wissenschaftler?

| | Gerät | Wissenschaftler |
|---|---|---|
| Kosten | einmalige Investition (+ kleine Kosten je Untersuchung) | laufendes Gehalt |
| Abdeckung | genau ein Bereich | ein Fachgebiet (mehrere Bereiche) |
| Genauigkeit | exakt | abhängig vom Level: Anfänger geben Spannen an („70–85 % Träger“), Experten exakte Werte |
| Extras | – | Interpretation und Empfehlungen („Diese Verpaarung festigt das Hornmuster“), Zusatzfähigkeiten (Heilen, Rituale) |
| Zeit | Untersuchung dauert je Drache etwas | arbeitet laufend für das ganze Gestüt |

**Kombination**: Ein Wissenschaftler mit passendem Gerät arbeitet schneller und schaltet Zusatzfunktionen frei (z. B. Anatomin + Skelettspiegel → Vorhersage der Endgröße eines Schlüpflings).

## Darstellung im Spiel (Entwurf)

- **Genom-Ansicht**: Chromosomen als Leisten, Loci als Felder; unbekannte Loci als „?“, bekannte mit Allel-Symbolen. Verdeckte (epistatisch maskierte) Gene werden besonders markiert.
- **Prognose-Ansicht**: Für Mendel-Gene Prozentwerte („25 % Albino“), für polygene Merkmale Verteilungen (Histogramm der erwarteten Stärke).
- **Stammbaum-Ansicht**: Generationen, Titel, Inzuchtkoeffizient, Trägerstatus farblich markiert.
- **Codex**: sammelt entdeckte Gene, Allele, Hybride, Mutationen und Rassen.
