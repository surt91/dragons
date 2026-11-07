# Forschung und Wissen

Status: Entwurf · Überarbeitet nach dem [Konzept-Review](../reviews/2026-11-06-konzept-review.md) · Grundsatzentscheidung: [ADR 0001](../entscheidungen/0001-genetik-sichtbar-durch-geraete-und-wissenschaftler.md)

## Grundidee

Am Anfang sieht der Spieler nur, was man mit bloßem Auge sieht. Gene, exakte Werte und Wahrscheinlichkeiten werden **Stück für Stück sichtbar**, sobald er das passende **Gerät** gekauft oder den passenden **Wissenschaftler** eingestellt hat. Jedes Gerät deckt genau einen Informationsbereich ab.

So wird der Ausbau des Labors selbst zum Fortschritt: Das Spiel beginnt intuitiv und wird mit jedem Werkzeug analytischer.

## Was ohne Werkzeuge sichtbar ist

- Aussehen (Farbe, Muster, Form) – der Drache selbst
- Name, Alter, Geschlecht (nach dem Schlupf), grobe Art bzw. Mischlingsgrad
- Eltern und Großeltern (Namen)
- Attribute in **fünf Stufen** statt exakter Zahlen (sehr schwach … sehr stark)
- Das **Zuchtbuch** über drei Generationen, inklusive Inzuchtkoeffizient
- Wettbewerbsergebnisse

### Damit das Puzzle von Anfang an trägt

- **Lehrgen**: Das Start-Gestüt enthält ein klar sichtbares Mendel-Merkmal (z. B. Albino oder Hornform), dessen Erbgang sich schon in den ersten Generationen beobachten lässt. Das Tutorial baut darauf auf.
- **Testverpaarung mit Schlussfolgerung**: Das **Zuchtnotizbuch** wertet Verpaarungen aus. Verpaart der Spieler ein Tier mit einem bekannten Reinerbigen (Rückkreuzung), trägt das Notizbuch den erschlossenen Genotyp automatisch ein: grau als „erschlossen“ statt „?“. Das gilt nur für Mendel-Gene. So ist Säule 1 ohne ein einziges Gerät spielbar, und Geräte werden zur Abkürzung, nicht zur Voraussetzung.
- Eigene Notizen und Vermutungen kann der Spieler zusätzlich festhalten.

## Informationsebenen

| Ebene | Inhalt |
|---|---|
| 0 – Beobachtung | siehe oben (Aussehen, fünf Stufen, Zuchtbuch, erschlossene Genotypen) |
| 1 – Messwerte | exakte Ausprägung der Attribute |
| 2 – Potenzial | genetische Obergrenze der Attribute |
| 3 – Genotyp | Allele einzelner Gengruppen, inkl. verdeckter Anlagen |
| 4 – Prognosen | Wahrscheinlichkeiten für den Nachwuchs einer Verpaarung |
| 5 – Tiefenwissen | Kopplungskarte, Herkunft der Allele, Mutationen |

## Geräte (je eines pro Detail)

| Gerät | Zeigt | Ebene |
|---|---|---|
| **Messstand** (Waage, Maßband, Flugmesser) | exakte Attributwerte | 1 |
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
| **Zuchtbuch-Archiv** | Stammbaum über beliebig viele Generationen, Herkunft jedes Allels | 5 |
| **Kartentisch der Erbfolge** | Kopplungskarte (Lage der Gene, Crossing-over-Raten) | 5 |
| **Funkenkammer** | erkennt neue Mutationen und Atavismen | 5 |

Geräte untersuchen jedes neue Tier **automatisch beim Zugang**; es gibt kein Einzelscannen. Der frühere „Brutregler“ ist kein Informationsgerät mehr, sondern Teil der [Brutkammer](wirtschaft-und-progression.md#gestüt-ausbau).

Wichtiges Detail: Der Erbfolge-Abakus rechnet nur mit dem, was der Spieler schon weiß. Unbekannte Gene erscheinen in der Prognose als „?“. Je besser das Labor, desto präziser die Prognose.

## Wissenschaftler

Wissenschaftler sind der **alternative Weg** zu denselben Informationen. Sie haben ein Fachgebiet, das meist mehrere Gerätebereiche abdeckt.

| Wissenschaftler | Fachgebiet | Deckt ab |
|---|---|---|
| Tierärztin | Gesundheit, Erbkrankheiten | Blutprobenkasten (+ Heilung) |
| Farbkundler | Farbe und Muster | Pigmentprisma, Musterlinse |
| Anatomin | Körperbau | Skelettspiegel, Knochenleuchte |
| Alchemist | Elemente | Elementar-Resonator (+ Rituale für Fernhybriden) |
| Verhaltensforscherin | Wesen, Bindung | Gemütspendel (+ deckt Eigenheiten und Vorlieben schneller auf, [Drachenleben](drachenleben.md#persönlichkeit)) |
| Archivar | Abstammung | Zuchtbuch-Archiv |
| Talentspäher | Leistung | Messstand, Kraftlabor |
| Erbgelehrte | Vererbung | Erbfolge-Abakus, Kartentisch (Endgame) |

### Gerät oder Wissenschaftler?

| | Gerät | Wissenschaftler |
|---|---|---|
| Kosten | einmalige Investition | laufendes Gehalt |
| Abdeckung | genau ein Bereich | ein Fachgebiet (mehrere Bereiche) |
| Genauigkeit | exakt | abhängig vom Level: Anfänger geben Spannen an („70–85 % Träger“), Experten exakte Werte |
| Extras | – | Erklärungen statt fertiger Lösungen („Beide tragen das Albino-Allel, also wird etwa jedes vierte Ei ein Albino“), Zusatzfähigkeiten (Heilen, Rituale) |
| Arbeitsweise | untersucht jedes neue Tier automatisch | arbeitet laufend für das ganze Gestüt |

**Kombination**: Ein Wissenschaftler mit passendem Gerät arbeitet schneller und schaltet Zusatzfunktionen frei (z. B. Anatomin + Skelettspiegel → Vorhersage der Endgröße eines Schlüpflings).

## Fremde Tiere

Geräte und Wissenschaftler untersuchen nur Tiere im eigenen Gestüt. Sonst würde ein volles Labor den Markt zur Lösungsmaschine machen.

- Vor einem Kauf oder Deckdienst sieht man das Aussehen und die **Zertifikate** des Verkäufers für einzelne Bereiche, z. B. „frei von Glutlosigkeit“ oder „reinerbig für Hornform“. Zertifikate erhöhen den Preis.
- Das **Verbandsregister** veröffentlicht Stammbäume und Titel von Champions. Das sind Teilinformationen, die sich mit eigenem Wissen kombinieren lassen.

## Darstellung im Spiel (Entwurf)

- **Das Labor ist ein Raum** ([Raumansichten](../oberflaeche/raumansichten.md#raumkatalog)): Jedes gekaufte Gerät steht sichtbar an seinem Stellplatz, freie Stellplätze zeigen einen Staubumriss. Angestellte Wissenschaftler arbeiten an ihren Plätzen. Ein Klick auf ein Gerät öffnet seine Ansicht, ein Klick auf eine Wissenschaftlerin ein Gespräch mit Erklärungen. Wie viele Geräte Platz haben, hängt von der Ausbaustufe ab (6 → 10 → 14).
- Die **Schierlampe** steht im Bruthaus, nicht im Labor.
- **Genom-Ansicht**: Chromosomen als Leisten, Loci als Felder; unbekannte Loci als „?“, bekannte mit Allel-Symbolen. Verdeckte (epistatisch maskierte) Gene werden besonders markiert.
- **Prognose-Ansicht**: Für Mendel-Gene Prozentwerte („25 % Albino“), für polygene Merkmale Verteilungen (Histogramm der erwarteten Stärke).
- **Polygene Merkmale**: zunächst als Summe je Strang (mütterlich/väterlich), Einzelloci erst mit dem Kartentisch der Erbfolge.
- **Farbgene** werden immer auch mit Namen oder Symbol gezeigt, nie nur als Farbfläche (Barrierefreiheit bei Farbfehlsichtigkeit).
- **Stammbaum-Ansicht**: Generationen, Titel, Inzuchtkoeffizient, Trägerstatus farblich markiert.
- **Codex**: sammelt entdeckte Gene, Allele, Hybride, Mutationen und Rassen.
