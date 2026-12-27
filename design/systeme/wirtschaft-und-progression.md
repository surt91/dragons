# Wirtschaft und Progression

Status: Entwurf · Überarbeitet nach dem [Konzept-Review](../reviews/2026-11-06-konzept-review.md), der Neuausrichtung auf wenige Drachen ([ADR 0007](../entscheidungen/0007-wenige-drachen-tiefe-bindung.md)), das begehbare Gestüt ([ADR 0008](../entscheidungen/0008-begehbares-gestuet-raumansichten.md)) und der [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md) ([ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md)–[0014](../entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md))

## Einnahmen

Grundsatz: **Leistung statt Masse.** Mit 3–8 Drachen verdient man sein Geld durch wenige, gute Tiere und ihre Erfolge. Zuchtfortschritt trägt die Wirtschaft: Wer höher züchtet, startet in höheren Ligen und gewinnt mehr ([ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md)).

- **Preisgelder** aus Wettbewerben – die wichtigste laufende Einnahme. Sie wachsen mit der Liga, die Meisterschaft zahlt das Anderthalbfache, und die Jahreswertung der Gestüte bringt zusätzlich Preisgeld ([Wettbewerbe](wettbewerbe.md#preisgeld-startgebühren-titel)).
- **Einnahmen aus der Linie** (Vorschlag 6 der [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md#zu-6--seltene-ereignisse-und-fehler-im-kern)): Deckgebühren und Zuchtprädikate für Eltern erfolgreicher Nachkommen sind vorgesehen, damit ein größerer Stall sich trägt. Die Zahlen sind noch offen.
- **Deckdienste**: Eigene Champions decken gegen Gebühr; ihr Preis steigt mit Titeln.
- **Vermittlung** von Eiern, Jungdrachen und ausgebildeten Drachen an Interessenten mit Namen und Profil (Wertschöpfungskette: je mehr Aufzucht, desto höher Preis und Risiko). Gute Vermittlungen steigern den Ruf ([Drachenleben](drachenleben.md#abgeben-und-vermitteln)). Im Langzeit-Slice (Startwerte, [ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md)):

  | Abgabe | Erlös | Folge |
  |---|---|---|
  | Ei an einen Halter | wie bisher für ein abgegebenes Ei | Schlupfbrief mit Bild; eintragbar ins Zuchtbuch |
  | Jungtier aus der Kinderstube an einen Halter | etwa 80 % des Händlerpreises | Ruf +1; bleibt als Nachzucht sichtbar und eintragbar |
  | Jungtier beim Händler | voller Händlerpreis | verschwindet aus der Linie |

- **Lieferaufträge und Deckanfragen** per Brief (siehe [Aufträge](#aufträge)).
- **Ankauf beim Krämer** ([ADR 0055](../entscheidungen/0055-verkauf-beim-kraemer.md)): ein kleiner Zuverdienst aus Ausflügen, je Jahreszeit begrenzt (`KRAEMER_ANKAUF`). Er bleibt unter den Kosten des kleinsten Hoffests; ein Test hält das fest.
- **Ausflugsfunde** (Kräuter, seltenes Futter; Hortschätze nur gegen den Willen des Drachen).
- Später: Überschüsse der Futterproduktion.

## Ausgaben

Futter, Stallplätze und Habitate, Personal (Pfleger, Coaches, Wissenschaftler), Geräte, Zertifikate, Startgebühren, Tierarzt, Expeditionen, dazu seit der Konzept-Überarbeitung (Startwerte im Langzeit-Slice):

| Ausgabe | Startwert | Quelle |
|---|---|---|
| Rückdeckung durch ein eingetragenes Männchen | 40 Gold Deckgebühr, höchstens zweimal je Spieljahr | [ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md) |
| fremder Deckrüde aus dem Deckkatalog | 80–250 Gold je nach Güte | [ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md) |
| Verbandsgebühr für Zuchtbuch-Einträge | 15 Gold je Tier und Jahr | [ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md) |
| Anmeldung eines Farbschlags | 100 Gold | [ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md) |

Die Geldsenken müssen mit den höheren Preisgeldern mitwachsen, sonst häuft sich Gold an ([ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md)). Preise, Gehälter und Preisgelder werden nach dem Umbau neu eingestellt.

## Kapazität und Geldsenken

Ohne Grenzen und Senken explodieren Drachenzahl und Kontostand, und es gäbe keinen Grund, sich von Tieren zu trennen. Zahlen sind Startwerte fürs Balancing.

- **Boxen im Stall** sind die wichtigste Kapazitätsgrenze: **3 Boxen** zu Beginn, 5 im Fachwerkstall, 8 im Steinstall ([ADR 0007](../entscheidungen/0007-wenige-drachen-tiefe-bindung.md)). Eier und Schlüpflinge im Bruthaus zählen nicht, ein Jungtier in der **Kinderstube** beim Bruthaus auch nicht (ein Platz, zwei ab Bruthaus-Stufe 3, [ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md)). Ruheständler leben auf der Sonnenwiese (2 Plätze, ausbaubar auf 4). Weil der Platz knapp ist, sind Ausbrüten, Behalten und Abgeben echte Entscheidungen. Wer ein Jungtier weder in der Kinderstube noch in einer Box unterbringen kann, gibt es gegen eine Gebühr in die Notunterbringung (dort ist es missmutiger).
- **Laufender Unterhalt** pro Drache und Woche (Futter nach Plan, Grundpflege), dazu eine **Verbandsgebühr** pro eingetragenem Zuchttier und Jahr. Für Einträge im Zuchtbuch liegt sie bei 15 Gold je Tier und Jahr; Nachzucht bei Haltern kostet sonst nichts ([ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md)).
- **Marktsättigung**: Wer viele Tiere derselben Art oder mit denselben Merkmalen verkauft, drückt den Preis; der Markt erholt sich über die Jahreszeiten. Bei wenigen Eiern spielt das eine kleinere Rolle als früher geplant, verhindert aber reine Eierproduktion.
- **Ruf als „Vermehrer“**: Massenverkauf mittelmäßiger Tiere senkt den Ruf. Wenige, gute Tiere steigern ihn.
- **Weiche Insolvenz**: Gerät das Gestüt in die roten Zahlen, übernimmt ein Gönner die Schulden gegen Deckrechte oder einen Drachen. Das ist ärgerlich, aber kein Spielende.
  - **Angeschriebenes Nenngeld (Entscheidung 2026-11-07):** Damit ein Gestüt mit leerer Truhe nicht festsitzt, schreibt das Festkomitee der Dorfliga die Startgebühr an und behält sie vom Preisgeld ein. Ohne Preisgeld bleibt sie als Schuld, die am Wochenende notfalls der Gönner übernimmt. So kann man sich über Leistung wieder herausarbeiten, ohne einen Drachen verkaufen zu müssen. Die Regionalliga schreibt nicht an.
  - Verworfen wurde ein Notgroschen vom Gönner: Er brächte bei jedem Einspringen Geld ohne Gegenleistung und würde die Notlage eher verlängern.

**Eigenes Hoffest** ([ADR 0049](../entscheidungen/0049-eigener-festtag.md)): die Geldsenke des späten Spiels. Preisgeld, Bewirtung und Gäste zahlt das Gestüt; das Preisgeld kann es selbst gewinnen, Bewirtung und Gäste sind weg. Ein Test hält fest, dass auch das beste eigene Ergebnis eine spürbare Ausgabe bleibt.

## Markt

- **Dynamische Preise** nach Angebot, Nachfrage, Mode und Marktsättigung (siehe oben).
- Preisfaktoren eines Drachen: Art bzw. Rasse, Attribute, Aussehen, Seltenheit, **Stammbaum und Titel**, Alter, Gesundheit.
- **Auktionen** für besondere Tiere.
- **Deckdienste kaufen**: Zugriff auf die Gene eines fremden Champions, ohne ihn zu besitzen. Die Zahl der Deckakte pro Champion und Saison ist begrenzt (Fruchtbarkeit), der Preis hängt an seinen Titeln, und Rivalen mit schlechter Beziehung lehnen ab.
  - **Ab dem ersten Jahr** ([ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md)): Ohne fremden Partner ist mit einem Gründerpaar kein Enkel möglich. Fremde Deckdienste kommen deshalb aus Phase 5 nach vorn, als **Deckkatalog des Verbands** mit einigen Rüden je Jahreszeit aus den Arten des Slice (Startwerte: `DECKKATALOG` in `packages/kern/src/spiel/daten/zucht.ts`). Sichtbar sind Aussehen und ein bis zwei Zertifikate; die Deckgebühr liegt bei 80–250 Gold je nach Güte.
  - **Rückdeckung:** Ein eingetragenes, zuchtreifes Männchen aus dem Zuchtbuch deckt gegen 40 Gold ein Weibchen im eigenen Stall, höchstens zweimal je Spieljahr. Das Gelege liegt immer zu Hause ([Drachenleben](drachenleben.md#halter-schlupfbriefe-und-zuchtbuch)).
- Ein Ankauf ist immer ein Risiko: Vor dem Kauf sieht man nur das Aussehen und die Zertifikate des Verkäufers; das eigene Labor untersucht das Tier erst danach ([Fremde Tiere](forschung-und-wissen.md#fremde-tiere)).

## Aufträge

Entschieden in [ADR 0035](../entscheidungen/0035-lieferauftraege-und-deckanfragen.md); Regeln und Texte in `packages/kern/src/spiel/daten/auftraege.ts`.

- **Lieferaufträge per Brief:** Ein Kunde wünscht sich bis zu einer Frist einen Drachen mit sichtbaren Merkmalen (Farbe, Muster, Hörner, Rücken, Schwanz, Schillern, Geschlecht), oft auch einer Art. Leistungsaufträge („Ausdauer über 70“) gibt es nicht. Lohn: mäßiges Gold, Ruf und oft eine Dreingabe (Andenken fürs Trophäenzimmer, seltenes Ei, freies Deckrecht im Deckkatalog). Angenommene Aufträge hängen an der Pinnwand.
- **Deckanfragen:** Nachbargestüte fragen per Brief nach einem zuchtreifen eigenen Männchen; Annehmen bringt sofort die Deckgebühr, das Männchen ist eine Woche unterwegs.

## Rivalen

- 4–6 NPC-Gestüte mit Gesichtern: Züchter mit Porträt und Persönlichkeit, eigene Linien, Vorlieben und Ziele sowie 1–3 Aushängeschild-Drachen, die man auf den Festplätzen wiedertrifft ([Drachenleben](drachenleben.md#rivalen-mit-gesichtern)).
- Sie züchten im Hintergrund weiter (vereinfachte Simulation), treten in Wettbewerben an und bieten auf dem Markt an.
- Rivalen reagieren auf Moden und auf die Erfolge des Spielers (kaufen z. B. seine Nachzucht).
- **Beziehungswert**: Rivalen tauschen Deckdienste, werben Coaches ab oder verweigern Geschäfte, je nachdem, wie man mit ihnen umgeht.
- Für das Kern-1.0 reicht eine einfache Simulation: Die Linien der Rivalen „driften“ über Tabellenwerte, statt wirklich gezüchtet zu werden ([Roadmap](../roadmap.md)).
- Die Jahreswertung des Langzeit-Slice führt acht Rivalen-Gestüte ([ADR 0013](../entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md)). Fünf davon haben einen Züchter mit Gesicht, die übrigen drei bleiben Feldfüller (entschieden 2026-11-17, [ADR 0027](../entscheidungen/0027-rivalen-mit-gesichtern.md)). Beziehungswert, Deckdienste der Rivalen und Abwerben gehören nicht zu diesem Umfang; die Rivalen werden über die Jahre nicht stärker.

**Verhältnis:** Jeder Züchter, dem das Gestüt begegnet ist, steht in einer Stufe: bekannt, geschätzt oder befreundet ([ADR 0049](../entscheidungen/0049-eigener-festtag.md)). Es wächst durch das eigene Hoffest, durch den Zuchttausch und durch Besuche auf dem Gestüt ([ADR 0054](../entscheidungen/0054-besuch-auf-dem-gestuet.md)). Es steht im Dossier und ist von der Bilanz unabhängig. Schwellen: `VERHAELTNIS_STUFE` in `daten/rivalen.ts`.

**Zuchttausch:** Ab „geschätzt“ gibt ein Züchter ein Ei aus seiner Linie gegen eines aus eigener Zucht ([ADR 0053](../entscheidungen/0053-zuchttausch-mit-rivalen.md), [Aufzucht](aufzucht.md)). Die Gegengabe muss beim Halter mindestens so viel bringen; so ist der Tausch keine Goldquelle.

## Ruf

- Wächst durch Titel, gute Verkäufe und erfüllte Aufträge, dazu durch Vermittlungen an Halter (+1), Briefe der Halter über Erfolge eingetragener Tiere (+1), einen anerkannten Farbschlag (+10) und die Ehrung in der Jahreswertung (Startwerte, [ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md)–[0013](../entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md)).
- Schaltet höhere Ligen, bessere Händler, seltene Aufträge und Personal frei.
- Sinkt durch Massenverkauf mittelmäßiger Tiere („Vermehrer“); die Nachfrage vor dem Verkauf nennt die Wirkung.
- **Schutz beim Abgeben:** Der letzte Drache im Stall bleibt. Steht der Stall trotzdem leer (etwa nach einem Abschied) und reicht das Geld nicht, kostet das günstigste Tier bei der Händlerin nur den Rest der Truhe. Kurz nach dem Kauf zahlt sie höchstens den Kaufpreis (`MARKT.rueckkaufWochen`).
- **Ruf-Schwellen der Ligen** (Startwerte im Langzeit-Slice, [ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md)): Dorf ab Ruf 0, Regional ab Ruf 25, Königlich ab Ruf 60. Der Ruf ist nach Liga gedeckelt: Die Dorfliga macht nur bis Ruf 25 bekannt, die Regionalliga bis Ruf 60, die Königliche Liga bis zur Obergrenze 100. Ruf aus Zucht, Handel, Lieferaufträgen und Deckdiensten endet am Deckel der höchsten Liga mit eigenem Podestplatz (ohne Podest 25), spätestens bei 60 (`zuchtRuf`). Das ersetzt die Schwelle von Ruf 20 für die Regionalliga aus dem zweiten Vertical Slice.
- **Im zweiten Vertical Slice** (Startwerte, `RUF` im Kern): Unabhängig von den Ligen steigen die Verkaufserlöse für Drachen und Eier um 0,25 % je Rufpunkt über 20 (bis +20 % bei Ruf 100), und ab Ruf 50 bietet beim Händler zusätzlich eine namhafte Zucht ein gut ausgebildetes Tier mit zwei Zertifikaten an. Aufträge und Personal nach Ruf folgen in Phase 5.
- **Zwingername**: Das Gestüt hat einen Namen, der Teil des Namens aller eigenen Zuchttiere wird („… vom Aschenhorst“).

## Gestüt-Ausbau

Jedes Gebäude hat bis zu drei Ausbaustufen. Jede Stufe ist **sichtbar** – außen in der Gestütsübersicht, innen in der Raumansicht ([Raumansichten](../oberflaeche/raumansichten.md)). Stufe 1 ist einfach (Holz, Stroh), Stufe 2 solide (Fachwerk, Ziegel), Stufe 3 prächtig (Stein, Türmchen, Banner mit dem Gestütswappen).

| Gebäude | Stufen (Entwurf) | Wirkung |
|---|---|---|
| Stall | Holzstall 3 Boxen → Fachwerkstall 5 → Steinstall 8 | wichtigste Kapazitätsgrenze; höhere Stufen heben die Stimmung leicht |
| Bruthaus | 2 → 4 → 6 Nester; Thermometer und Feuerbecken ab Stufe 1, Feuchteregler ab Stufe 2; Kinderstube mit einem Platz, ab Stufe 3 mit zwei | exakte Bruttemperatur, Geschlechtsprognose, Kontrolle über die Schlupfrate; Jungtiere wachsen ohne Box auf ([Aufzucht](aufzucht.md#kinderstube)) |
| Labor | Kammer 6 → Werkstatt 10 → Turmlabor 14 Stellplätze | Platz für Geräte ([Forschung und Wissen](forschung-und-wissen.md)) |
| Kontor | Stube → Arbeitszimmer → Bibliothek | Arbeitswand mit Pinnwand und Aktenschrank ([ADR 0030](../entscheidungen/0030-kontor-arbeitswand-pinnwand-aktenschrank.md)), Codex-Regal, Tür zum [Trophäenzimmer](trophaeenzimmer.md), das mit dem Kontor wächst; Verkäufe +5 % je Stufe |
| Trainingsplatz | je Disziplin eine Anlage (Präsentationsring, Flugparcours, Schießstand; der Kampfring kommt mit dem Kampf), je 2 Stufen, beim Start nicht gebaut | Stufe 1: schnelleres Training der Disziplin und Übungsläufe ohne Lohn; Stufe 2: Ein Coach lehrt die Meistertechnik. Keine Obergrenze steigt ([ADR 0022](../entscheidungen/0022-trainingsplatz-und-meistertechniken.md)). Preise: `TRAININGSANLAGE` |
| Sonnenwiese | 2 → 4 Plätze | Ruheständler und Mentoren |
| Ahnengalerie | Kapelle → Halle | Porträts verabschiedeter Drachen, Vermächtnis-Boni |
| Personalhaus | Kammer → Gesindehaus | mehr Personal; zurückgestellt ([ADR 0022](../entscheidungen/0022-trainingsplatz-und-meistertechniken.md)) |
| Habitate (nach 1.0) | Vulkanhöhle, Eisgrotte, Lagune, Klippenhorst, Felsengrund, Wolkenterrasse, Blütenhain | Arten fühlen sich wohl; prägt Eier |
| Futterproduktion (nach 1.0) | Weide, Fischteich, Kräutergarten, Kristallmine | günstigeres, eigenes Futter |

## Personal

| Rolle | Aufgabe |
|---|---|
| Pfleger | führen Futterplan und Training aus; nötig ab etwa 5 Drachen (bis dahin reicht der Stallbursche); halten die Bindung auf dem Sockel „Vertraut“ |
| Coaches | trainieren in ihrer Disziplin, führen alle Starts, die der Züchter nicht selbst führt, und lehren an der ausgebauten Anlage ihre Meistertechnik ([ADR 0022](../entscheidungen/0022-trainingsplatz-und-meistertechniken.md)); ein günstiger Stallbursche ist von Anfang an da. Personal lohnt sich ab dem zweiten Starter: Die Gehälter werden so eingestellt, dass sich ein Coach der Stufe 3 mit zwei regelmäßigen Startern trägt ([ADR 0014](../entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md), [Wettbewerbe](wettbewerbe.md#selbst-führen-oder-personal)) |
| Wissenschaftler | Informationen und Analysen ([Forschung und Wissen](forschung-und-wissen.md)) |
| Expeditionsleiter | Wildfänge |

## Zeit und Kalender

Entschieden in [ADR 0003](../entscheidungen/0003-zeitmodell.md), ergänzt durch [ADR 0013](../entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md); Feinschliff im Prototyp.

- Zeit vergeht in **Spielwochen**. Die Woche ist die Recheneinheit, aber nicht mehr die Zugeinheit: Der Spieler drückt „Weiter“, und die Zeit läuft wochenweise bis zum nächsten **Halt**. „Nur eine Woche weiter“ bleibt jederzeit möglich. Was dazwischen geschah, fasst ein **gebündelter Brief** zusammen.
- **Halte** (Startwerte im Langzeit-Slice): Festtag, legebereites Weibchen, Gelege, Schlupf, Brief mit Entscheidung, Beginn einer Jahreszeit, Warnung (Geld, Gesundheit, Übertraining); Arten und Reihenfolge in `HALTE` (`daten/halte.ts`). Reine Routine wie Phasenwechsel, Erwachsenwerden und Zuchtreife hält nicht an, sondern steht im Wochenbericht ([ADR 0037](../entscheidungen/0037-mechanik-entschlackung-vor-1-0.md)). Auch jeder besondere Tag ist ein Halt mit eigener Szene.
- **Ein Jahr hat 24 Wochen**: vier Jahreszeiten zu je sechs Wochen. Mit Zuchtreife nach einem Jahr ([ADR 0007](../entscheidungen/0007-wenige-drachen-tiefe-bindung.md)) dauert eine Generation etwa ein Spieljahr. Ein Drache lebt seit dem 2026-11-13 etwa doppelt so lange wie zuvor geplant ([Balancing](../balancing.md#lange-drachenleben-2026-11-13); Altersgrenzen in `LEBEN`, `packages/kern/src/spiel/daten/drachenleben.ts`).
- **Ablauf einer Jahreszeit:** Zu Beginn hält die Zeit an, und der Spieler plant die Jahreszeit: fünf Schwerpunkte der Zuwendung, drei besondere Tage, Brut und Labor ([Drachenleben](drachenleben.md#zuwendung-je-jahreszeit)). Danach läuft die Zeit mit „Weiter“ von Halt zu Halt ([Vision](../00-vision.md#die-jahreszeit)).
- **Keine harte Saisonbindung**: Verpaaren und Starten geht das ganze Jahr, alle Ligen haben in jeder Jahreszeit Festtage. Die Jahreszeiten geben dem Jahr einen Bogen (Festtage als Startwerte im Langzeit-Slice; die Meisterschaften jeder Liga nach [ADR 0041](../entscheidungen/0041-meisterschaften-ueber-das-jahr.md)):

  | Jahreszeit | Wochen | Festtage | Schwerpunkt |
  |---|---|---|---|
  | Frühling | 1–6 | Wochen 2 und 5 | Dorffeste und Punkte für die Jahreswertung; Meisterschaft der Schau in Woche 5; Fruchtbarkeitsbonus, Jungtiermärkte |
  | Sommer | 7–12 | Wochen 8 und 11 | Meisterschaft im Rennen in Woche 11 |
  | Herbst | 13–18 | Wochen 14 und 17 | Markt, Vermittlung, Zuchtschau und Zuchtplanung; Meisterschaft im Zielschießen in Woche 17; Auktionen |
  | Winter | 19–24 | Wochen 20 und 23 | Hallenschau, Ausbau, Ruhe; Expeditionen; Meisterschaft im Kampf (Kampfturnier) in Woche 23; in Woche 24 ehrt der Verband die besten Gestüte |

- Futterpreise und -verfügbarkeit schwanken saisonal.

## Langzeitziele (Endgame)

- Die Leiter hinaufzüchten: mit einer Linie nahe am Idealstandard von der Dorfliga bis in die Königliche Liga ([ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md)).
- Die Stufen der Anerkennung durchlaufen: Farbschlag, Schlag und am Ende eine eigene Rasse anerkennen lassen und benennen (den Standard leitet der Verband aus den eingereichten Tieren ab, [Arten und Hybride](arten-und-hybride.md#von-der-kreuzung-zur-rasse)).
- Die Königliche Meisterschaft in allen Disziplinen gewinnen.
- Den Codex vervollständigen: alle Arten, Hybride, Mutationen, Atavismen.
- Ein Ur-Merkmal wiederbeleben.
