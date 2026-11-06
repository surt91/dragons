# Konzept-Review vom 2026-11-06

- **Reviewer:** Subagent mit dem Modell Fable, nur lesend, auf Wunsch des Auftraggebers
- **Gegenstand:** gesamte Design-Dokumentation (Schwerpunkt Spieldesign, nicht Grafik oder Technik)
- **Bewertung und Einarbeitung:** Hauptsession (Claude Opus 5.5)

## Gesamteindruck des Reviews

Das Review bescheinigt dem Konzept große Geschlossenheit. Hervorgehoben werden die Arten als stabile Gen-Cluster, der Leistungskorridor als saubere Schnittstelle, die Kombination aus Potenzial, Ausprägung und Wachstumsfenster sowie die ungewöhnlichen Mechaniken: Linkage Drag, Temperatur-Umkehr und Mentoren.

Die Risiken sieht es weniger in den einzelnen Systemen als in ihrem Zusammenspiel:
- Das Zeitmodell geht rechnerisch nicht auf.
- Das frühe Spiel ohne Laborgeräte droht zur Blackbox zu werden.
- Der Wirtschaft fehlen Geldsenken.
- Der Umfang ist ohne eine harte Kernmenge zu groß.
- Das Endgame ist bisher eine Checkliste, kein Loop.

## Bewertung der Befunde

Legende: **übernommen** · **angepasst** (Kern übernommen, Umsetzung anders) · **offen** (Entscheidung des Auftraggebers nötig) · **abgelehnt**

| # | Befund | Bewertung | Begründung / Umsetzung |
|---|---|---|---|
| 1 | Zeitmodell geht nicht auf: 26–28 Wochen bis adult plus Saisonbindung ergibt etwa 2 Spieljahre pro Generation | übernommen, **bestätigt** ([ADR 0003](../entscheidungen/0003-zeitmodell.md)) | Nachgerechnet, stimmt. Lebensphasen halbiert (etwa 14 Wochen bis Zuchtreife), Jahr mit 24 Wochen, Verpaarung ganzjährig, Jahreszeiten als Schwerpunkte, versetzte Gelege. → [Aufzucht](../systeme/aufzucht.md#lebensphasen), [Kalender](../systeme/wirtschaft-und-progression.md#zeit-und-kalender) |
| 2 | Frühes Spiel ohne Geräte ist eine Blackbox | übernommen | Lehrgen im Start-Gestüt, Attribute in fünf Stufen, Testverpaarungen mit automatischer Schlussfolgerung im Notizbuch, Zuchtbuch mit Inzuchtkoeffizient von Anfang an. → [Forschung](../systeme/forschung-und-wissen.md) |
| 3 | 6 Loci pro polygenem Merkmal sind nicht lesbar | übernommen | 1 Hauptgen + 2 Modifikatoren; Anzeige als Summe je Strang. Richtwert jetzt 40–60 Loci. → [Genetik](../systeme/genetik.md) |
| 4 | Vertical Slice mit Lindwurm: 2 von 3 Kreuzungen steril; Funkendrache hängt unter dem zweibeinigen Wyvern | übernommen | Slice-Arten jetzt Glutdrache, Wyvern und Funkendrache. Verwandtschaftsbaum umgebaut („Vierschwinger“). → [Arten](../systeme/arten-und-hybride.md), [Roadmap](../roadmap.md) |
| 5 | Kampf passt nicht zur `p`-Schnittstelle | übernommen | `p` beim Kampf ist der Anteil guter Entscheidungen im Vergleich zu einer Referenz-KI; jeder Kämpfer hat einen eigenen Korridor; Techniken schalten Kommandos frei, ihre Wirkung gehört zum Basiswert. Kampf erst nach 1.0. → [Wettbewerbe](../systeme/wettbewerbe.md) |
| 6 | Korridor-Garantie widerspricht ausgeglichenen Ligen; Zielwerte für `p` fehlen | übernommen | Garantie präzisiert (gilt bei Abstand größer als Korridorbreite); Zielwerte: Durchschnitt 0,5, geübt 0,8. |
| 7 | Heterosis macht „zwei Inzuchtlinien + F1“ dominant | übernommen | Heterosis nur noch auf Konstitution, Fruchtbarkeit und Schlupfrate; F1 als Gebrauchskreuzung für Aufträge legitimiert. |
| 8 | Inzuchtdepression als Koeffizienten-Strafe wirkt willkürlich | übernommen | Emergent über 10–15 verdeckte Last-Loci; der Koeffizient ist nur noch eine Anzeige. |
| 9 | Hybrid-Elemente können nie reinerbig werden | übernommen | Als Mendel-Lektion beibehalten; Fixierung über eine seltene Mutation (Funkenkammer). |
| 10 | Volllabor macht den Markt zur Lösungsmaschine; Deckdienste ohne Limit | übernommen | Labor wirkt nur auf eigene Tiere; vor dem Kauf nur Aussehen und Zertifikate; Deckdienste pro Saison begrenzt, an Titel und Beziehung gekoppelt. |
| 11 | Keine Senken, keine Kapazitätsgrenze, keine Fail-States | übernommen | Stallplätze als zentrale Grenze, Unterhalt, Verbandsgebühr, Marktsättigung, Ruf als „Vermehrer“, weiche Insolvenz mit Gönner. |
| 12 | Minispiel-Ermüdung ist strukturell | angepasst, **bestätigt** ([ADR 0002](../entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md)) | Statt „Automatik ganz ohne Personal“ (würde ADR 0002 ändern) gibt es einen Stallbursche-Coach mit Skill 0 ab Spielbeginn plus ein Nennungslimit von drei Starts pro Veranstaltung. Damit bleibt ADR 0002 gültig. |
| 13 | Eigener Rassestandard ist ein Exploit | übernommen | Der Verband leitet den Standard aus den eingereichten Tieren ab, der Spieler gewichtet nur; das Preisgeld der Klasse skaliert mit der Teilnehmerzahl. |
| 14 | 15 Geräte + 8 Wissenschaftler = Einkaufsliste und Busywork | angepasst, **bestätigt** ([ADR 0001](../entscheidungen/0001-genetik-sichtbar-durch-geraete-und-wissenschaftler.md)) | Bündeln in Laborstufen **abgelehnt**, weil ausdrücklich „ein Gerät pro Detail“ gewünscht war. Übernommen: automatische Untersuchung beim Zugang, keine Kosten je Untersuchung, Brutregler in die Brutkammer verschoben, Wissenschaftler erklären statt vorzusagen. |
| 15 | Rollen Coach/Trainer unklar; Lücken zwischen Attributen und Genen; Vererbung bei ZZ-Weibchen | übernommen | Coaches trainieren und betreuen Starts; Abgleichtabelle Attribut ↔ Gene (`MASS`, getrennte Odem-Loci); Vererbungsregel für ZZ-Weibchen ergänzt. |
| 16 | Barrierefreiheit erst in Phase 5 ist zu spät | übernommen, **bestätigt** ([ADR 0002](../entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md)) | In den Vertical Slice vorgezogen; Assistenzmodus (`p` fest 0,5) als Einstellung; Farbgene immer mit Namen oder Symbol. |
| 17 | Umfang für ein kleines Team zu groß | übernommen | Neuer Abschnitt „Kern-1.0“ in der Roadmap: 4 Arten, 3 Disziplinen, Rivalen als Tabellen-Simulation, Expeditionen als Händler. Alles Weitere steht unter „Nach 1.0“. |

## Bewertung der Erweiterungsideen

| # | Idee | Bewertung | Wo |
|---|---|---|---|
| 1 | Testverpaarung als Mechanik mit automatischer Schlussfolgerung | übernommen | [Forschung](../systeme/forschung-und-wissen.md) |
| 2 | Erbgelehrte als Schlussfolgerungsmaschine (Bayes über den Stammbaum) | Ideen-Pool (Aufwand hoch, nach 1.0) | [Ideen-Pool](../ideen-pool.md) |
| 3 | Herkunft der Allele | übernommen | [Genetik](../systeme/genetik.md#herkunft-der-allele) |
| 4 | Szenario-/Rätselmodus | Ideen-Pool (nach 1.0) | [Ideen-Pool](../ideen-pool.md) |
| 5 | Lebendes Rassebuch mit geschlossenen Zuchtbüchern | Ideen-Pool | [Ideen-Pool](../ideen-pool.md) |
| 6 | Gebrauchskreuzungen als Marktsegment | übernommen | [Wirtschaft](../systeme/wirtschaft-und-progression.md#aufträge) |
| 7 | Rivalen mit Beziehungswert | übernommen | [Wirtschaft](../systeme/wirtschaft-und-progression.md#rivalen) |
| 8 | Eierschale lesen als deterministische, lernbare Funktion | übernommen | [Aufzucht](../systeme/aufzucht.md#brut) |
| 9 | Hybrid-Element-Fixierung per Mutation | übernommen (= Befund 9) | [Genetik](../systeme/genetik.md#mutationen-und-atavismen) |
| 10 | Vermächtnis-System | Ideen-Pool | [Ideen-Pool](../ideen-pool.md) |
| 11 | Futter- und Trainingspläne von Anfang an, Wochenbericht | übernommen | [Aufzucht](../systeme/aufzucht.md) |
| 12 | New Game+ | Ideen-Pool (nach 1.0) | [Ideen-Pool](../ideen-pool.md) |

## Nicht adressiert

- **Endgame als Loop:** Die eingearbeiteten Punkte (Hybrid-Element-Fixierung, Last-Loci, Rassen mit Rivalen-Beteiligung, Beziehungen) geben dem Spätspiel mehr Struktur. Ein eigener Endgame-Loop ist aber noch nicht ausformuliert. Kandidaten aus dem Ideen-Pool: lebendes Rassebuch, Szenarien, New Game+.
- Die offenen Punkte hat der Auftraggeber am selben Tag bestätigt. Festgehalten sind sie als Ergänzungen zu ADR 0001 und 0002 sowie als neue ADR 0003.
