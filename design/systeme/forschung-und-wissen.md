# Forschung und Wissen

Status: Entwurf · Überarbeitet nach dem [Konzept-Review](../reviews/2026-11-06-konzept-review.md) und der [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md) · Grundsatzentscheidung: [ADR 0001](../entscheidungen/0001-genetik-sichtbar-durch-geraete-und-wissenschaftler.md), ergänzt durch [ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md) (Geräte am Ei) und [ADR 0014](../entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md) (Startaussicht)

## Grundidee

Am Anfang sieht der Spieler nur, was man mit bloßem Auge sieht. Gene, exakte Werte und Wahrscheinlichkeiten werden **Stück für Stück sichtbar**, sobald er das passende **Gerät** gekauft oder den passenden **Wissenschaftler** eingestellt hat. Jedes Gerät deckt genau einen Informationsbereich ab.

So wird der Ausbau des Labors selbst zum Fortschritt: Das Spiel beginnt intuitiv und wird mit jedem Werkzeug analytischer.

## Was ohne Werkzeuge sichtbar ist

- Aussehen (Farbe, Muster, Form) – der Drache selbst
- Name, Alter, Geschlecht (nach dem Schlupf), grobe Art bzw. Mischlingsgrad
- Eltern und Großeltern (Namen)
- Attribute in **fünf Stufen** statt exakter Zahlen (sehr schwach … sehr stark)
- Das **Zuchtbuch** über drei Generationen, inklusive Inzuchtkoeffizient. Es liegt im Kontor und führt auch die bis zu zwölf eingetragenen Tiere aus eigener Zucht bei Haltern ([ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md), [Drachenleben](drachenleben.md#halter-schlupfbriefe-und-zuchtbuch)).
- Schlupfbriefe mit dem Bild jedes Schlüpflings, der bei einem Halter schlüpft
- Wettbewerbsergebnisse

### Damit das Puzzle von Anfang an trägt

Bestätigt mit Vorschlag 5 der [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md#zu-5--lehrgen-und-sichtbarkeit).

- **Lehrgen, zuerst intermediär**: Das erste Lehrgen ist ein gut sichtbares Merkmal, bei dem Mischerbige anders aussehen als beide Reinerbigen (zum Beispiel der Farbschlag). Beide Gründer sind daran mischerbig, der Nachwuchs spaltet 1 : 2 : 1 auf, und jedes Ei ist informativ. Das Tutorial baut darauf auf.
- **Albino als zweite Lektion**: Beide Gründer sind zusätzlich verdeckte Albino-Träger. Daran lernt der Spieler, dass sich rezessive Anlagen verbergen ([Spielstart](spielstart.md#1--klassischer-start-lehrgang)).
- **Gründer sichtbar verschieden**: Die Gründer unterscheiden sich in zwei bis drei Merkmalen (Horn, Muster, Kamm). Das macht sie zu Individuen und zeigt an ihrem ersten Kind, welches Merkmal sich durchsetzt.
- **Testverpaarung mit Schlussfolgerung**: Das **Zuchtnotizbuch** wertet Verpaarungen aus. Verpaart der Spieler ein Tier mit einem bekannten Reinerbigen (Rückkreuzung), trägt das Notizbuch den erschlossenen Genotyp automatisch ein: grau als „erschlossen“ statt „?“. Das gilt nur für Mendel-Gene. So ist Säule 1 ohne ein einziges Gerät spielbar, und Geräte werden zur Abkürzung, nicht zur Voraussetzung.
- Eigene Notizen und Vermutungen kann der Spieler zusätzlich festhalten.
- **Grundsatz für kleine Stichproben:** Merkmale, die im Standard und im Lehrgang wichtig sind, sollten überwiegend bei Mischerbigen sichtbar sein. Rezessive Merkmale bleiben für Überraschungen, Erbkrankheiten und das Labor. Der [Idealstandard](wettbewerbe.md#idealstandard-und-standardtafel) folgt dem: Die meisten seiner Merkmale sind bei Mischerbigen sichtbar, zwei bis drei sind rezessiv.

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
| **Skelettspiegel** | Bauplan- und Kopfgene, auch verdeckte (z. B. Flügelanlagen eines Lindwurms) | 3 |
| **Elementar-Resonator** | Element- und Drüsengene | 3 |
| **Kraftlabor** | polygene Leistungsallele (Stärke, Ausdauer …) | 3 |
| **Gemütspendel** | Wesens-Gene | 3 |
| **Blutprobenkasten** | Trägerstatus für Erbkrankheiten | 3 |
| **Erbfolge-Abakus** | Wahrscheinlichkeiten für Nachkommen – **nur für Gene, die man bereits sehen kann**; dazu die Nachwuchs-Vorschau als Bild | 4 |
| **Zuchtbuch-Archiv** | Stammbaum über beliebig viele Generationen, Herkunft jedes Allels | 5 |
| **Kartentisch der Erbfolge** | Kopplungskarte (Lage der Gene, Crossing-over-Raten) | 5 |
| **Funkenkammer** | erkennt neue Mutationen und Atavismen | 5 |

Geräte untersuchen jedes neue Tier **automatisch beim Zugang**; es gibt kein Einzelscannen. Der frühere „Brutregler“ ist kein Informationsgerät mehr, sondern Teil der [Brutkammer](wirtschaft-und-progression.md#gestüt-ausbau).

Wichtiges Detail: Der Erbfolge-Abakus rechnet nur mit dem, was der Spieler schon weiß. Unbekannte Gene erscheinen in der Prognose als „?“. Je besser das Labor, desto präziser die Prognose.

**Nachwuchs-Vorschau als Bild** (Vorschlag 5 der [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md#zu-5--lehrgen-und-sichtbarkeit)): Der Erbfolge-Abakus zeigt neben den Prozentwerten einige gezeichnete mögliche Kinder aus den bekannten Genen; unbekannte Bereiche bleiben als Fragezeichen. Die Vorschau gehört zum Gerät und wird nicht verschenkt, damit ADR 0001 gewahrt bleibt.

### Geräte am Ei

Entschieden in [ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md). Mit der **Schierlampe** zeigt jedes vorhandene Gerät seinen Bereich schon im Ei. Der Spieler wählt so, welches Ei er selbst ausbrütet; die übrigen gehen an Halter ([Aufzucht](aufzucht.md#brut)). Jedes Gelege wird damit zu einem Moment für das Labor, und Geräte, die sonst nur noch selten ein neues Tier untersuchen, bekommen wieder Arbeit.

**Geräte im Langzeit-Slice:**

| Gerät | Stand |
|---|---|
| Schierlampe, Messstand, Pigmentprisma, Blutprobenkasten, Erbfolge-Abakus | vorhanden seit dem zweiten Vertical Slice |
| **Knochenleuchte** (Potenzial), **Musterlinse** (Mustergene), **Skelettspiegel** (Bauplan- und Kopfgene) | neu im Langzeit-Slice, jeweils mit Platzhalterbild |

### Eigene Zuchtziele am Ei

Wer eigene Zuchtziele gewählt hat ([ADR 0048](../entscheidungen/0048-eigene-zuchtziele.md)), sieht im Gelege, welche ein Ei erfüllt. Gezeigt wird nur, was die Geräte zeigen (`WUNSCHZIEL_GERAETE`); sonst steht dort „noch unbekannt“.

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

Seit [ADR 0037](../entscheidungen/0037-mechanik-entschlackung-vor-1-0.md) sind Wissenschaftler günstiger und bringen je Fachgebiet zusätzlich einen dauerhaften Vorteil, solange sie anwesend sind (etwa schnelleres Training, Erholung, Glanz, Ei-Vitalität). Welcher Vorteil wie stark wirkt, steht nur in `WISSENSCHAFTLER_BONUS` (`packages/kern/src/spiel/daten/wirtschaft.ts`).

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
- Dasselbe gilt für Deckrüden aus dem Deckkatalog des Verbands: Sichtbar sind Aussehen und ein bis zwei Zertifikate ([ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md)).- **Gegner im Wettbewerb** ([ADR 0014](../entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md)): Die Startaussicht zeigt Zahlen zum eigenen Drachen erst mit dem Messstand. Über Gegner weiß der Spieler nur, was er aus früheren Begegnungen kennt; ihre Tagesform bleibt verborgen ([Wettbewerbe](wettbewerbe.md#startaussicht-vor-der-nennung)).

## Darstellung im Spiel (Entwurf)

- **Das Labor ist ein Raum** ([Raumansichten](../oberflaeche/raumansichten.md#raumkatalog)): Jedes gekaufte Gerät steht sichtbar an seinem Stellplatz, freie Stellplätze zeigen einen Staubumriss. Angestellte Wissenschaftler arbeiten an ihren Plätzen. Ein Klick auf ein Gerät öffnet seine Ansicht, ein Klick auf eine Wissenschaftlerin ein Gespräch mit Erklärungen. Wie viele Geräte Platz haben, hängt von der Ausbaustufe ab (6 → 10 → 14).
- Die **Schierlampe** steht im Bruthaus, nicht im Labor.
- **Genom-Ansicht**: Chromosomen als Leisten, Loci als Felder; unbekannte Loci als „?“, bekannte mit Allel-Symbolen. Verdeckte (epistatisch maskierte) Gene werden besonders markiert.
- **Prognose-Ansicht**: Für Mendel-Gene Prozentwerte („25 % Albino“), für polygene Merkmale Verteilungen (Histogramm der erwarteten Stärke). Daneben stehen einige gezeichnete mögliche Kinder; unbekannte Bereiche erscheinen als Fragezeichen.
- **Polygene Merkmale**: zunächst als Summe je Strang (mütterlich/väterlich), Einzelloci erst mit dem Kartentisch der Erbfolge.
- **Farbgene** werden immer auch mit Namen oder Symbol gezeigt, nie nur als Farbfläche (Barrierefreiheit bei Farbfehlsichtigkeit).
- **Stammbaum-Ansicht**: Generationen, Titel, Inzuchtkoeffizient, Trägerstatus farblich markiert.
- **Codex**: sammelt entdeckte Gene, Allele, Hybride, Mutationen und Rassen.
