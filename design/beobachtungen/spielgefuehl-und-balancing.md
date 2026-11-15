# Spielgefühl und Balancing

Zucht, Wirtschaft, Ruf, Ablauf des Jahres, Ergebnisse der Langzeit-Proben und der Konzept-Überarbeitung. Belege der Konzept-Überarbeitung: [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md), Zahlen in [balancing.md](../balancing.md); ADR 0011–0014 sind angenommen und im Langzeit-Slice umgesetzt. Regeln und Status: [README](README.md).

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Wirtschaft nach dem Balancing knapper: ein mittlerer Spieler hat nach 3 Jahren etwa 1000 Gold statt 2000; Steinstall und Coaches rücken weit weg | Balancing-Probe v3 | beobachten | Preisgelder oder Ausbaupreise nachstellen |
| Mit 3 Boxen werden fast alle Eier abgegeben; der Bestand wächst erst mit dem Fachwerkstall (meist im 2. Jahr) | Balancing-Probe v2 | beobachten | Fachwerkstall günstiger (etwa 1000) |
| Reichen 5 Tagewerke auch bei 8 Boxen, ohne zur Pflicht zu werden? | Konzept, Probe | beobachten | im Spieltest mit vollem Stall prüfen |
| Kalibrierung der Minispiele: simulierte Spielerprofile (p ≈ 0,3 / 0,55 / 0,85) gegen echtes Spiel abgleichen | Phase 3 | beobachten | Messwerte aus Spieltests |
| Erfahrung bringt in der besten Disziplin nach 2–3 Jahren etwa +5 % Basiswert | Balancing-Probe v2 | beobachten | – |
| Albino-Eier sind fast weiß: Das Lehrgen ist schon am Ei lesbar (gewollt als „Eier lesen“) | Kern-Bericht | beobachten | falls die Überraschung beim Schlupf fehlt: Albino nur leicht aufhellen |
| Ruf wirkt bis 100, Ligen nach Ruf fehlen noch | Balancing-Probe | offen | Phase 5 |
| Zucht ohne Durchsatz: weniger als ein Schlupf je Spieljahr, 97 von 111 Eiern werden ungesehen abgegeben, der erste Enkel schlüpft im Median im neunten Jahr | Langzeit-Probe | beobachten | umgesetzt (510a425, ba9f817); [ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md) |
| Zucht ohne Ertrag: Schau-Potenzial in allen Generationen 92–93, die Siegquote bleibt auch bei harter Auslese gleich | Langzeit-Probe | beobachten | umgesetzt (510a425, ba9f817); [ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md) |
| Die Leiter endet im dritten Jahr: Ruf 100, Regionalliga als höchste Liga nur sechs Wochen im Jahr, NPC-Felder werden nie stärker | Langzeit-Probe | beobachten | umgesetzt (510a425, ba9f817); ADR 0011 |
| Eine Rasse mit eingekreuztem Merkmal gelingt in 20 Spieljahren in 98 % der Läufe nicht | Zuchtprogramm-Modell | offen | Farbschlag als erste Stufe ist umgesetzt; Schlag und Rasse folgen in Phase 5 |
| Ohne Zukauf kein Enkel: Mit einem Gründerpaar haben alle möglichen Paare eine Inzucht von 0,25; Deckdienste kommen erst in Phase 5 | Langzeit-Probe | beobachten | umgesetzt (510a425, ba9f817); Deckkatalog und Rückdeckung sind umgesetzt |
| 28–32 Minispiel-Starts je Spieljahr (416 in 15 Jahren) in zwei Spielarten | Langzeit-Probe | beobachten | umgesetzt (510a425, ba9f817); jetzt etwa 8 Minispiele je Jahr |
| Nur 3 % der Wochen geben einen Anlass, die Tagewerke zu ändern; 37 % der Wochen haben weder Start noch Zucht, Kauf oder Verkauf | Langzeit-Probe | beobachten | umgesetzt (510a425, ba9f817); jetzt 16–18 Klicks auf „Weiter“ je Jahr |
| Ein Drache ist nach etwa zwei Jahren fertig: Training gesättigt, Eigenheiten und Vorlieben nach 10–15 Wochen bekannt, Bindung auf dem Plateau | Langzeit-Probe, Durchsicht | beobachten | Ausflüge, Techniken, Bindungsmomente und Halterbriefe sind als Text umgesetzt; im Spieltest prüfen, ob sie die Lebensmitte tragen |
| Assistenzmodus (p 0,5, kostenlos, mit Bindung) schlägt Stallbursche und Coach der Stufe 3; der Coach wird in jedem Lauf wieder entlassen | Durchsicht, Langzeit-Probe | beobachten | umgesetzt (510a425, ba9f817); ADR 0014 |
| Das Gründerpaar ist im Stall optisch kaum zu unterscheiden | Durchsicht | beobachten | umgesetzt (510a425, ba9f817); Gründer unterscheiden sich in Muster, Kamm und Helligkeit |
| Ruhestand, Mentor, Abschied und Ahnengalerie liegen in Spielstunde 9–26 und wurden noch nie gespielt | Durchsicht | in Arbeit | vorbereitete Spielstände für Jahr 8 und kurz vor einem Abschied liegen bereit; Spieltest steht aus |
| Für den Idealstandard wurden zwei Allelfrequenzen der Wildpopulation angehoben (Keule beim Glutdrachen, Prachtkamm beim Wyvern, je 5 auf 12 %) | Kern-Bericht Block 1 | beobachten | – |
| Lehrgen der Gründer: Bernstein, Gold und Zitrin liegen je etwa 12° Farbton auseinander | Kern-Bericht Block 2 | beobachten | im Spieltest prüfen, ob die drei Töne im Stall auf einen Blick zu unterscheiden sind; sonst weiter auseinanderliegende Allele wählen |
| Bemerkenswerte Mutationen: Nur Kristallschuppen ist ein echtes Mutations-Allel; ergänzt um seltene sichtbare Allele der Art (Melanismus, Opalschimmer, Prachtkamm) | Kern-Bericht Block 2 | beobachten | weitere Mutations-Allele in Phase 5 |
| Wissenschaftler wirken nicht am Ei, nur Geräte | Kern-Bericht Block 2 | beobachten | – |
| Gelagerte Eier gehen nach zwei Wochen von selbst an einen Halter (mit Erlös), statt zu verderben | Kern-Bericht Block 2 | beobachten | – |
| Halte je Spieljahr: etwa 17 Klicks auf „Weiter“ und 12 besondere Tage (Ziel waren 20–35 Halte mit Inhalt) | Kern-Bericht Block 3 | beobachten | im Spieltest prüfen, ob das Jahr zu schnell oder zu zäh läuft |
| Der Plan der Jahreszeit muss nicht bestätigt werden; wer nicht bestätigt, spielt mit dem alten Plan weiter | Kern-Bericht Block 3 | beobachten | – |
| `zeit.halte` enthält nur neue Anlässe: Ein unbestätigter Plan taucht beim nächsten Halt nicht mehr auf | App-Bericht Teil 1 | beobachten | – |
| Ruf läuft der Leiter davon: Ruf 60 im fünften, Ruf 100 im siebten bis neunten Jahr (Ziel war das zwölfte); mit ganzen Ruf-Punkten je Platzierung nicht einstellbar | Zahlen-Abstimmung | beobachten | umgesetzt (510a425, ba9f817); drei Regeln: Deckel je Liga (25, 60, 100), Deckel für Zucht und Handel, je Festtag zählt nur der beste Platz. Ruf 100 jetzt im Median im Jahr 13; ein Lauf von zwölf erreicht ihn im elften. Im Spieltest prüfen, ob Erstspieler die Regeln verstehen |
| Spätes Geld: Ab dem zwölften Jahr häuft sich Gold an (zuchtorientiert 17 700 im Jahr 15), weil alles gekauft ist | Zahlen-Abstimmung | offen | Geldsenken des Spätspiels in Phase 5 (Aufträge, Habitate, Künstler); nach der Nachbesserung hat der zuchtorientierte Spieler im Jahr 15 rund 32 900 Gold |
| Bindungsorientierter Spieler mit bis zu 13 Drachen braucht in einem von zwölf Läufen ab dem zehnten Jahr wiederholt den Gönner | Zahlen-Abstimmung | beobachten | Unterhalt der Ruheständler prüfen |
| Bindungsorientierter Spieler macht je behaltenem Tier kaum Zuchtfortschritt; seine Kohorten steigen trotzdem von 70 auf 78 (zuchtorientiert: 70 auf 87) | Zahlen-Abstimmung | beobachten | im Spieltest prüfen, ob sich Zucht ohne Abgeben lohnend anfühlt |
| Bindungsorientierter Spieler bleibt lange bei Ruf 25 bzw. 60 hängen (Ruf 60 im Median erst im Jahr 9,5) und erreicht das Königlich-Podest nur in 4 von 12 Läufen | Nachbesserung | beobachten | im Spieltest prüfen, ob sich das wie ein Zielkonflikt oder wie eine Strafe anfühlt |
| Im ersten Jahr gibt es gelegentlich nur einen Schlupf | Nachbesserung | beobachten | – |
| Zwei Testschwellen gelockert: Podestkandidaten am ersten Festtag mindestens 50 % statt über 55 % | Nachbesserung | beobachten | – |
| Magma mit Müttern, die nur ein Ei legen (Lindwurm), braucht etwa fünf Gelege bis zum fixierten Allel; Ziel sind zwei bis vier | Umsetzung offene Punkte | beobachten | beim Einführen des Rituals prüfen: Gelegegröße oder Fixierungsrate |
| Ruhewochen des Personals: Plantraining pausiert von selbst vor der Erschöpfung – prüfen, ob Drachen dadurch spürbar langsamer lernen | Spieltest 2026-11-13 | beobachten | Schwelle `AUFZUCHT.planPauseAb` (0,6) anpassen |
| Der Spieltest beantwortet noch nicht: Anrede in Briefen, Dichte der Info-Zeichen, Verständlichkeit der Ruf-Regeln | Spieltest 2026-11-13 | offen | beim nächsten Spieltest erfragen |
| Futterbedarf und Habitat je Art gibt es für keine Art; der Felsengrund fehlt | ADR 0017 | offen | Habitate nach 1.0 laut Wirtschaft |
| Der Marktwert rechnet den Erfahrungsbonus jetzt als Mittel über drei Disziplinen; ein reiner Spezialist bringt etwas weniger als vorher | Zielschießen im Kern | beobachten | – |
| Stärke der vier Meistertechniken (`MEISTERTECHNIK`, ADR 0022) ist vorläufig: gemessen etwa ein bis zwei Prozent Ergebnis, in Regional- und Königsliga ein halber Platz je Start bei gutem Spiel; Sogflug am schwächsten, Großer Auftritt und Langer Atem am stärksten | ADR 0022, Messung in [balancing.md](../balancing.md#trainingsplatz-und-meistertechniken-2026-11-15) | zur Abnahme | im Spieltest: spürbar, aber kein Muss? Werte in `MEISTERTECHNIK` nachstellen |
| Preise und Trainingsfaktor der Anlagen sind vorläufig (`TRAININGSANLAGE`); der simulierte Spieler baut Stufe 2 erst im Jahr 7–11, die Meistertechnik kommt damit spät | ADR 0022, Langzeit-Probe | zur Abnahme | Preis der Stufe 2 senken, wenn Meistertechniken früher kommen sollen |
| Dauer des Lehrauftrags (eine Jahreszeit) und ein Drache je Coach sind vorläufig (`LEHRAUFTRAG`) | ADR 0022 | zur Abnahme | im Spieltest prüfen, ob das Warten stört |
