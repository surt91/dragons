# Abenteuer-Katalog: weitere Abenteuer mit mehreren Szenen

Status: Leitentscheidungen vom Auftraggeber am 2026-11-25 getroffen (alle 9 Abenteuer für 1.0 als Lieferung L5 nach L4, mit E1–E4, Ich-Form und 9 eigenen kurzen Gerücht-Szenen; Einzeltexte, Stationen, Schwellen und Belohnungen beim Bau zu prüfen; Texte abgenommen 2026-12-26) · Stand: 2026-11-25 · Anlass: [Spieltest 2](../reviews/2026-11-17-spieltest-2-befunde.md) („mehr Abenteuer mit mehr als einer Szene“, dazu Nr. 16, 30, 31) · Baut auf: [Abenteuer](abenteuer.md), [ADR 0032](../entscheidungen/0032-abenteuer-fuer-1-0-horn-bannstuecke-szenenbilder.md) (Stationen, geöffnete Wahlen, Folgeszenen, Beinamen), [ADR 0024](../entscheidungen/0024-schatzsuchen-proben-abenteuerbuch.md) (Proben), [ADR 0025](../entscheidungen/0025-werkbank-und-expeditionen.md) (Werkbank) · Texte nach [Texte und Hilfen](../oberflaeche/texte-und-hilfen.md)

Neun Abenteuer, die neben dem Horn-Abenteuer und den Abenteuern A–D aus ADR 0032 stehen und sie nicht wiederholen. Dort geht es um den Fahlen, seine Bannstücke und den uralten Wilddrachen; die Schatzsuchen haben Karte und Spaten. Hier geht es um die Leute der Gegend, ihre Tiere, ihre Feste und die Jahreszeiten. In jedem macht das Wesen des Drachen einen Unterschied.

Sobald ein Abenteuer gebaut ist, stehen seine Texte und Zahlen in den Daten; dieser Katalog behält dann nur Absicht und Ablauf.

**Schreibweise:** Szenentexte stehen so, wie sie in die Daten kämen, mit `{name}`, `{er}`, `{ihn}`, `{ihm}`. Einträge des Abenteuerbuchs sind mit dem Beispieldrachen Funkel geschrieben. In den Tabellen heißt **→** „führt weiter“ (die Wahl schließt die Station ab) und **↺** „die Station kommt beim nächsten Ausflug wieder“.

## Übersicht

| Nr. | Name | Ziel | Länge | Ton | Jahreszeit | Belohnung | neue Mechanik |
|---|---|---|---|---|---|---|---|
| 1 | [Die Drachenpost](#1-die-drachenpost) | Wald → Bergsee → Küste | 3 Stationen, 3 Tage | heiter | ganzjährig | Posttasche für die Vitrine, Beiname, Gerücht zum Netzdieb | nein |
| 2 | [Der Netzdieb von Salzhafen](#2-der-netzdieb-von-salzhafen) | Küste | 3 Stationen, 2 Tage | heiter, abenteuerlich | ganzjährig, erzählt im Sommer | Glaskugel für den Hort, Beiname | nein |
| 3 | [Irrlichter im Erlenbruch](#3-irrlichter-im-erlenbruch) | Wald | 3 Stationen, 2 Tage | unheimlich | Herbst (Stimmung) | Glasprisma für den Hort, Beiname | nein |
| 4 | [Das Lichterfest am Bergsee](#4-das-lichterfest-am-bergsee) | Bergsee | 3 Stationen, 1 Tag | rührend | Winter (gebunden) | Kerze für den Hort, viel Bindung, Beiname | ja (E1), Variante ohne |
| 5 | [Der gefallene Stern](#5-der-gefallene-stern) | Wolkenkamm, im Flug | 3 Stationen, 2 Tage, danach Werkbank | abenteuerlich | Sommer (Stimmung) | Sternenstein für die Vitrine, Sternsplitter für die Werkbank, Beiname | nein |
| 6 | [Das Ei unter dem Geröll](#6-das-ei-unter-dem-geröll) | Bergsee | 3 Stationen, 2 Tage | rührend | Frühling (Stimmung) | Eischale für den Hort, Beiname; als Ausbau ein wildes Ei | nein; das wilde Ei ja (E3) |
| 7 | [Das Gespenst im Burgbrunnen](#7-das-gespenst-im-burgbrunnen) | Ruinen | 2 Szenen, 1 Tag | unheimlich, dann heiter | ganzjährig | Uhufeder für den Hort, Beiname; später ein Glücksbringer | nein |
| 8 | [Meeresleuchten](#8-meeresleuchten) | Nebelinseln, im Flug | 2 Szenen, 1 Tag | rührend | Sommer (Stimmung) | Leuchtmuschel für den Hort, Bindung | nein |
| 9 | [Die längste Schlittenbahn der Welt](#9-die-längste-schlittenbahn-der-welt) | Wald | 2 Szenen, 1 Tag | heiter | Winter (gebunden) | Kinderzeichnung für den Hort, Stimmung | ja (E1), Variante ohne |

Sieben der neun sind reine Daten in der vorhandenen Mechanik. „Jahreszeit (Stimmung)“ heißt: Die Geschichte ist in dieser Jahreszeit erzählt, läuft aber auch in jeder anderen; „gebunden“ heißt: Ohne Schnee und Eis geht sie nicht.

## Was allen gemeinsam ist

Jedes Abenteuer ist ein Eintrag in `ABENTEUER` (`packages/kern/src/spiel/daten/abenteuerketten.ts`): ein Gerücht, eine Seite im Buch, Stationen. Was die Felder können, steht in der [README des Kerns](../../packages/kern/src/spiel/README.md#abenteuer-mit-stationen-geöffnete-wahlen-folgeszenen-beinamen-adr-0032). Für diesen Katalog gelten dazu diese Regeln:

1. **Das Gerücht wird erzählt** (Spieltest 2, Nr. 30). Eine Figur sagt es in der Szene, in wörtlicher Rede. Wo es geht, bringen es beide Wahlen der Szene, wie bei den Schatzsuchen. Alle neun Gerüchte erhalten **eigene kurze Gerücht-Szenen mit eigenem Bild** (entschieden vom Auftraggeber am 2026-11-25 statt Zusätzen an bestehenden Alltagsszenen).
2. **Nachgehen** (Nr. 31): Das Gerücht nennt den Ort, und „Gerücht nachgehen“ steht jeweils an dem Ziel, an dem die nächste Station liegt. Fehlt Ausrüstung, sollte der Knopf das sagen, wie es das Buch schon tut. **Abenteuer-Stationen erscheinen nur noch gezielt über „Gerücht nachgehen“** (entschieden 2026-11-25); gewöhnliche Ausflüge liefern weiter Alltagsszenen.
3. **Jede Station hat einen Weg für jeden Drachen:** eine Wahl, die immer offen ist, nichts braucht und weiterführt (das prüft schon ein Test).
4. **Mindestens eine Wahl je Abenteuer öffnet der Drache** mit seinem Wesen oder einem Wert. Über alle neun kommt jeder der sechs Wesenszüge vor, auch „vorsichtig“ und „ungestüm“, die sonst selten glänzen.
5. **Ein Beiname hängt an einem Weg, den der Drache selbst geöffnet hat.** So sagt der Name etwas über ihn. Ausnahme ist die Drachenpost (bestandene Probe). Die kurzen Ketten 8 und 9 vergeben keinen.
6. **Höchstens eine Probe je Abenteuer,** und neben jeder Probe steht ein Weg ohne.
7. **Stationen am selben Tag bleiben am selben Ziel** und verlangen keine eigene Ausrüstung. Ausrüstung braucht nur eine Station, die einen Tag beginnt.
8. **Feste haben keinen Rückzieher:** Im Lichterfest und an der Schlittenbahn führt jede Wahl weiter. Niemand verliert ein Fest, weil er gerastet hat.
9. **Belohnungen** sind Andenken für den Hort, Bindung, Stimmung, Beinamen, selten ein Stück für die Vitrine, ein Gegenstand als Schlüssel oder ein Glücksbringer. Nie Leistung. Jeder Abschluss bringt etwas; was ein Weg zusätzlich bringt, steht dabei.
10. **Schwellen (Startwerte):** Ein Wert öffnet eine Wahl ab einer Ausprägung von 55, die Odem-Kraft ab 40 (Gründer liegen dort meist bei 15–25, siehe ADR 0025). Proben haben die Schwierigkeit der bestehenden.

Jede Station ist ein Ausflug im Lebensbuch und damit von selbst ein „Moment“ für die Erinnerungswand.

## Kleine Erweiterungen, die einzelne Abenteuer bräuchten

Am 2026-11-25 vom Auftraggeber **alle vier (E1–E4) für 1.0 entschieden**; die Varianten ohne entfallen beim Bau.

| | Erweiterung | Wofür | Was es im Kern hieße | Ohne *(entfallen 2026-11-25)* |
|---|---|---|---|---|
| E1 | **Jahreszeit als Voraussetzung einer Szene** | 4 und 9 brauchen sie; 3, 5, 6 und 8 würden stimmiger | ein Wert mehr in `AusflugVoraussetzung`; die Auswertung braucht dafür die Woche, nicht nur `stand.ausfluege`; neben „Kette“ und „Ausrüstung“ eine dritte Rolle, die Buch und Knopf als Zustand nennen („Erst im Winter.“). Nichts im Spielstand | ~~4 wird „Lichter auf dem Wasser“, 9 wird ein Heuhang~~ |
| E2 | **Art, Eigenheit und Lieblingsbeschäftigung öffnen eine Wahl** | je eine Zusatzwahl in 2, 5 und 6; geöffnete Wahl darf eine noch unentdeckte Eigenheit direkt verraten | je ein Wert mehr in `WahlOeffner`; `wahlOffen` und der Vermerk („Weil Funkel ein Sternengucker ist.“) melden sich mit einem Typfehler | ~~die Zusatzwahlen entfallen~~ |
| E3 | **Ein wildes Ei als Ergebnis** | Ausbau von 6 (einmalig ein wildes Lindwurm-Ei, auch vor Ruf 25) | ein Ergebnisfeld, das ein Ei mit wilden Genen ins Gestüt legt (Muster: der Wildfang der Expedition); die Wahl verlangt ein freies Nest; eigener Zufallsstrom. Danach greift alles Vorhandene: Auswahl am Ei, Nest, Halter, Schlupfbrief | ~~6 endet mit Eischale und Beiname~~ |
| E4 | **Ein Brief als Folge eines Abenteuers** | Dank des Postmeisters in 1 | ein Ergebnisfeld, das einen Brief auslöst | ~~der Brief entfällt~~ |

Keine neue Mechanik, aber Arbeit außerhalb der Datentabellen:

- **Zwei Proben-Kulissen** (`PROBEN_KULISSEN`, Eintrag plus gezeichnete Kulisse): „Über die Brandung“ (Rennen, kurzer Sprint; in 1 und 2) und „Den Firn schmelzen“ (Zielschießen auf Tonkrüge, also Odem-Kraft; in 5).
- **Die zweite Szene hinter der Werkbank** („Was im Brunnen liegt“, zu 5 und 7): Der Hinweis im Buch („Dein Schlüssel von der Werkbank passt hier.“) gilt heute nur für die eiserne Truhe. Vor dieser Szene braucht der Eintrag einen eigenen Grund je Szene (steht schon in den [Beobachtungen](../beobachtungen/drachenleben-und-abenteuer.md#abenteuer-und-lebensbuch)).
- **Buchtexte in der Stimme des Autors** (Nr. 16, Ich-Form des Züchters bestätigt 2026-11-25): Die Beispiele unten erzählen den Abschluss als kurzen Eintrag und hängen die Vermutung („Ich nehme an, dass …“) und die Anmerkung zum geöffneten Weg an. Das wären Textfelder am Abenteuer und an der geöffneten Wahl; ihre Form entsteht mit der Arbeit an den Buchtexten.
- **Bilder (Lieferung L5 nach L4, entschieden 2026-11-25):** **34 Szenenbilder** (24 Stationen, 9 eigene kurze Gerücht-Szenen, „Was im Brunnen liegt“), dazu **2 Proben-Kulissen**. Das Motiv der Stationen steht je Station in der Tabelle.

## Die Abenteuer

### 1. Die Drachenpost

**Ziel:** Wald, dann Bergsee, dann Küste · **Länge:** 3 Stationen an 3 Tagen · **Ton:** heiter · **Jahreszeit:** ganzjährig · **Braucht:** nichts · **Als Daten:** ja

Drei Briefe trägt kein Postbote aus. Postmeister Fritz aus Wegscheid, einer der Halter, sagt seit dreißig Jahren, das sei Arbeit für einen Drachen. Der dritte Brief ist von ihm selbst, an Kapitänin Wiebke Strand in Salzhafen, ebenfalls eine Halterin. Die Leute, die dem Gestüt sonst Schlupfbriefe schreiben, bekommen hier ein eigenes Leben.

**Gerücht:** aus der neuen Alltagsszene „Der Postkarren im Hohlweg“ (Wald), beide Wahlen. Nachgehen im Wald, dann am Bergsee, dann an der Küste.

| Station | Wo und wann | für jeden Drachen | vom Drachen geöffnet | Bild |
|---|---|---|---|---|
| 1 Der Hund vom Forsthaus | Wald, Tag 1 | Den Brief selbst hineintragen →<br>{name} vorangehen lassen → | gelassen: {name} sich ans Tor legen lassen → | Forsthaus hinter einem Lattenzaun, am Tor ein Schild mit gemaltem Hund, davor der echte |
| 2 Der Steig zur Sennhütte | Bergsee, Tag 2 | Zu Fuß hinaufsteigen →<br>Am See rasten ↺ | Ausdauer: {name} den Brief hinauftragen lassen → | steiler Steig über dem See, die Hütte hoch oben, Kühe am Hang |
| 3 Die Kapitänin legt ab | Küste, Tag 3 | Vom Steg aus rufen →<br>Probe „Über die Brandung“: dem Kutter nach → (misslungen ↺) | Geschwindigkeit: ohne Probe hinterher → | Hafen von Salzhafen, ein Kutter löst die Leinen |

**Ausgang:** Jeder Abschluss bringt die „Posttasche der ersten Drachenpost“ (besonderes Fundstück, ungewöhnlich) und das Gerücht zum Netzdieb: Die Kapitänin schimpft über ihn, kaum dass sie den Brief gelesen hat. Wer den Kutter über die Brandung einholt, mit Probe oder weil der Drache schnell genug ist, bekommt den Beinamen „der Eilbote“ / „die Eilbotin“. Unterwegs gibt es Schinken und Käse (Futter) und Bindung.

**Beispieltexte**

Die Szene, die das Gerücht erzählt:

> **Der Postkarren im Hohlweg.** Im Hohlweg steckt der Postkarren bis zur Achse im Schlamm. Der Postbote schiebt, das Maultier schaut zu. {name} schaut auch zu.
>
> - **{name} ziehen lassen** – Ein Ruck, und der Karren steht auf dem Weg. »So einen bräuchten wir«, sagt der Bote. »Drei Briefe trägt bei uns keiner aus. Der Förster hat den Hund. Die Sennerin wohnt zu steil. Die Kapitänin ist nie an Land. Postmeister Fritz sagt seit Jahren, das sei Arbeit für einen Drachen.«
> - **Die Säcke umladen helfen** – Ihr tragt die Postsäcke ans Trockene. Drei Briefe legt der Bote obenauf und seufzt. »Die gehen seit dem Frühjahr hin und her. Forsthaus, Sennhütte, Salzhafen. Postmeister Fritz meint, ein Drache käme überall hin.«

Station 1:

> **Der Hund vom Forsthaus.** Das Forsthaus liegt hinter einem Lattenzaun. Am Tor hängt ein Schild mit einem gemalten Hund. Darunter steht der echte und bellt. Der Brief ist für den Förster. {name} trägt die Posttasche und sieht dich an.
>
> - **Den Brief selbst hineintragen** – Du kommst bis zur Haustür. Der Hund kommt bis zu deinem Hosenbein. Der Förster nimmt den Brief, das Hosenbein behält der Hund. {name} hat vom Zaun aus zugesehen und wirkt sehr zufrieden.
> - **{name} vorangehen lassen** – {name} schiebt das Tor mit der Schnauze auf. Der Hund verstummt mitten im Bellen und bellt dann unter der Bank weiter. Der Förster holt sich den Brief aus der Tasche und krault {name} den Hals.
> - **{name} sich ans Tor legen lassen** *(Weil Funkel gelassen ist.)* – {name} legt sich vor das Tor und gähnt. Der Hund bellt, bis ihm die Luft ausgeht. Dann schnuppert er, dreht sich zweimal und legt sich daneben. Der Förster sagt, das habe noch kein Postbote geschafft.

Im Abenteuerbuch, als Gerücht:

> Drei Briefe finden ihren Empfänger nicht: einer im Forsthaus, einer über dem Bergsee, einer in Salzhafen. Postmeister Fritz meint, ein Drache käme überall hin. Ich will sehen, ob er recht hat.

Im Abenteuerbuch, abgeschlossen:

> **Die Drachenpost.** Drei Briefe, drei Tage, mit Funkel. Der Hund vom Forsthaus hat ein Stück von meiner Hose behalten. Die Sennerin hat uns mehr Käse mitgegeben, als wir tragen konnten. Der dritte Brief war vom Postmeister selbst: Er hat die Kapitänin zum Tanz gebeten. Ich nehme an, dass er nur deshalb dreißig Jahre von der Drachenpost geredet hat.
>
> *Den Steig zur Sennhütte hat Funkel allein genommen. Das ging nur, weil sie so ausdauernd ist.*
>
> *Ich nehme an, dass ein gelassener Drache den Hund einfach müde gewartet hätte.*

Ausbau mit E4, der Dank als Brief (Alltagston):

> Der Brief ist angekommen, und die Antwort auch. Sie hat Ja gesagt, zum Tanz jedenfalls. Dreißig Jahre lang habe ich gesagt, ein Drache trägt die Post besser als jedes Maultier. Jetzt glaubt man es mir in ganz Wegscheid.
>
> Die Tasche gehört deinem Drachen.
>
> Mit dankbarem Gruß\
> Postmeister Fritz

### 2. Der Netzdieb von Salzhafen

**Ziel:** Küste · **Länge:** 3 Stationen an 2 Tagen · **Ton:** heiter, abenteuerlich · **Jahreszeit:** ganzjährig, erzählt in Sommernächten · **Braucht:** Laterne (Station 3) · **Als Daten:** ja

In Salzhafen verschwinden nachts Netze und die gläsernen Schwimmer dazu. Der Dieb ist ein junger Seedrache, der in einer Grotte seinen Hort aus Glaskugeln aufhängt. Er stiehlt nicht aus Bosheit, er sammelt, wie die eigenen Drachen auch. Der alte Fischer am Steg erzählt schon heute von den Seedrachen seiner Jugend; hier taucht einer auf.

**Gerücht:** eigene kurze Gerücht-Szene am Strand (Küste, beide Wahlen; Vorlage unten statt Zusatz in „Ebbe am Strand“, entschieden 2026-11-25); zweite Quelle ist das Ende der Drachenpost. Nachgehen an der Küste.

| Station | Wo und wann | für jeden Drachen | vom Drachen geöffnet | Bild |
|---|---|---|---|---|
| 1 Nachtwache am Steg | Küste, Tag 1 | Eine Glaskugel als Köder auslegen →<br>Im Boot unter dem Steg warten →<br>Heimgehen, es wird kalt ↺ | mit E2, Lieblingsbeschäftigung Schwimmen: {name} ins Wasser lassen → | Steg bei Nacht, Reusen, Netze am Geländer, Mond auf dem Wasser |
| 2 Über die Brandung | Küste, selber Tag | Der Schleifspur am Strand folgen →<br>Probe „Über die Brandung“: hinterher → (misslungen ↺) | – | Brandung im Morgengrauen, ein Netz zieht durchs Wasser, dahinter Klippen |
| 3 Die Gezeitengrotte | Küste, Tag 2, braucht Laterne | Die Netze abnehmen und gehen →<br>Einen Tausch anbieten → | neugierig: {name} mit ihm spielen lassen → | Grotte bei Ebbe, die Decke voller Glaskugeln in Netzen, im Becken ein junger Seedrache |

**Ausgang:** Wer nur die Netze holt, bekommt Finderlohn (wenig Gold) und ein schlechtes Gewissen. Der Tausch bringt Bindung und „eine grüne Glaskugel aus der Gezeitengrotte“ für den Hort. Wer die beiden spielen lässt, bekommt die Glaskugel und den Beinamen „der Gezeitenfreund“ / „die Gezeitenfreundin“. Der Kleine bleibt in seiner Grotte; das Buch lässt offen, woher er kommt.

**Beispieltexte**

Das Gerücht, als Zusatz zum Ergebnis von „Muscheln suchen“:

> Eine Fischerin stapft vorbei, einen leeren Netzpfahl über der Schulter. »Wieder eins weg«, schimpft sie. »Jede Nacht ein Netz vom Steg in Salzhafen, und die Glaskugeln dazu. Und keine einzige Fußspur im Sand.«

Station 3:

> **Die Gezeitengrotte.** Bei Ebbe steht der Eingang offen. Im Licht der Laterne hängt die Decke voller Glaskugeln, verknotet in gestohlenen Netzen. Darunter liegt in einem Becken ein Drache mit Flossen, kaum länger als ein Ruderboot. Er legt den Kopf auf seine schönste Kugel und faucht Blasen.
>
> - **Die Netze abnehmen und gehen** – Du schneidest die Netze los und lässt ihm die Kugeln. Er sieht dir nach, bis du draußen bist. Die Fischer zahlen Finderlohn. Froh macht er dich nicht.
> - **Einen Tausch anbieten** – Du legst deine Gürtelschnalle auf den Fels. Er schnuppert, überlegt und schiebt dir drei Netze hin. Die Schnalle hängt er zu den Kugeln. In Salzhafen lachen sie darüber. Von nun an hängt jede Woche eine alte Kugel am Steg.
> - **{name} mit ihm spielen lassen** *(Weil Funkel neugierig ist.)* – {name} stupst eine Kugel ins Becken. Der Kleine stupst sie zurück. So geht es, bis die Flut kommt. Zum Abschied legt er {name} eine grüne Kugel vor die Pranken und taucht weg. Am Morgen hängen die Netze wieder am Steg, ordentlich verknotet.

Im Abenteuerbuch, als Gerücht:

> In Salzhafen fehlt jede Nacht ein Netz am Steg, und die gläsernen Schwimmer dazu. Fußspuren gibt es keine. Die Fischer sagen, das sei kein Mensch. Ich nehme an, sie haben recht.

Im Abenteuerbuch, abgeschlossen:

> **Der Netzdieb von Salzhafen.** Er ist kein Dieb. Er ist ein Sammler wie unsere auch, nur nasser. In seiner Grotte hängen mehr Glaskugeln, als Salzhafen Boote hat. Die Netze braucht er bloß zum Aufhängen. Die Fischer geben ihm jetzt jede Woche eine alte Kugel, und er lässt die Netze in Ruhe. Ich nehme an, dass er nicht der Einzige seiner Art ist. Irgendwer muss ihm das Pfeifen beigebracht haben.
>
> *Ich nehme an, dass ein neugieriger Drache einfach mit ihm gespielt hätte. Wir haben verhandelt.*

### 3. Irrlichter im Erlenbruch

**Ziel:** Wald · **Länge:** 3 Stationen an 2 Tagen · **Ton:** unheimlich, mit warmem Ende · **Jahreszeit:** Herbst als Stimmung (Nebel, Pilze, frühe Dämmerung); mit E1 nur im Herbst · **Braucht:** Laterne (Station 1), Seil (Station 3) · **Als Daten:** ja

Im Erlenbruch tanzen abends Lichter über dem Wasser. Wer ihnen folgt, kommt nicht wieder, sagt man. Die Wahrheit ist freundlicher: Die Lichter zeigen, wo der Boden trägt. Ein Kind hat das vor allen Erwachsenen begriffen. Was die Lichter sind, erklärt die Geschichte nicht; unheimlich ist sie durch Dämmerung und Moor, nicht durch Kälte und Stille wie der Fahle.

**Gerücht:** eigene kurze Gerücht-Szene mit der Pilzsammlerin (Wald, beide Wahlen; Vorlage unten statt Zusatz in „Die Lichtung mit den Pilzen“, entschieden 2026-11-25). Nachgehen im Wald.

| Station | Wo und wann | für jeden Drachen | vom Drachen geöffnet | Bild |
|---|---|---|---|---|
| 1 Am Rand des Bruchs | Wald, Tag 1, braucht Laterne | Den Lichtern nachgehen →<br>Am Rand bleiben und zusehen ↺ | vorsichtig: {name} den Boden prüfen lassen → | Erlen im Nebel, schwarzes Wasser, darüber einzelne Lichtpunkte |
| 2 Mitten im Bruch | Wald, selber Tag | Rufen und auf das Weinen zugehen →<br>Die Laterne löschen → | gelassen: {name} ganz still stehen lassen → | ein trockener Buckel im Moor, darauf ein Junge mit Pilzkorb, ringsum ein Kreis aus Lichtern |
| 3 Großvaters Karren | Wald, Tag 2, braucht Seil | Den Karren gemeinsam herausziehen →<br>Nur das Messingschild abnehmen → | Masse: {name} sich allein ins Seil legen lassen → | das Moor bei Tag, unter einer gestürzten Erle ragen Rad und Karrenkante aus dem Torf |

**Ausgang:** Der vorsichtige Drache findet an Station 1 den alten Knüppeldamm und spart nasse Stiefel und Erschöpfung. An Station 2 wird Till gefunden, der Enkel der Pilzsammlerin; der gelassene Weg bringt den Beinamen „Moorlicht“. Im Karren liegt die Ware eines Glashändlers, kein Stück zerbrochen: „ein Glasprisma aus Großvaters Karren“ für den Hort. Wer nur das Schild holt, bekommt den Dank der Pilzsammlerin (getrocknete Pilze, Bindung), aber kein Prisma.

**Beispieltexte**

Das Gerücht, als Zusatz zum Ergebnis von „Gemeinsam Pilze sammeln“:

> Eine Pilzsammlerin zeigt euch die besten Stellen. Nur in den Erlenbruch geht sie nicht. »Abends tanzen dort Lichter über dem Wasser«, sagt sie. »Mein Großvater ist ihnen nachgegangen. Er kam zurück, sein Karren nicht.«

Station 2:

> **Mitten im Bruch.** Die Lichter stehen jetzt rings um euch. Die Laterne flackert, obwohl kein Wind geht. Irgendwo zwischen den Erlen weint ein Kind. {name} hebt den Kopf und rührt sich nicht.
>
> - **Rufen und auf das Weinen zugehen** – »Hier!«, ruft es. Du watest los und sinkst bis zum Knie ein. Die Lichter weichen dir aus. Auf einem trockenen Buckel sitzt Till, der Enkel der Pilzsammlerin, mit einem vollen Korb. Er ist den Lichtern am Mittag nachgegangen.
> - **Die Laterne löschen** – Es wird schwarz. Dann siehst du es: Die Lichter stehen in einer Reihe, von deinen Füßen bis zu einem Buckel im Moor. Wo sie schweben, trägt der Boden. Am Ende der Reihe sitzt ein Junge und winkt.
> - **{name} ganz still stehen lassen** *(Weil Funkel gelassen ist.)* – Ein Licht setzt sich auf das Horn von {name}, ein zweites auf den Rücken. Bald sind es zwanzig. So geht {name} los, langsam, und du gehst in der Spur. Der Junge auf dem Buckel hört auf zu weinen und fängt an zu lachen.

Im Abenteuerbuch, als Gerücht:

> Im Erlenbruch tanzen abends Lichter über dem Wasser. Der Großvater der Pilzsammlerin ist ihnen einmal gefolgt und kam ohne seinen Karren heim. Ich nehme an, es ist Sumpfgas. Eine Laterne nehme ich trotzdem mit.

Im Abenteuerbuch, abgeschlossen:

> **Irrlichter im Erlenbruch.** Sie locken niemanden ins Moor. Sie zeigen, wo der Boden trägt. Till hat das vor uns allen gewusst, er ist ihnen am hellen Mittag nachgegangen. Unter der gestürzten Erle lag Großvaters Karren, voller Glas, kein Stück zerbrochen. Ich nehme an, es sind Leuchtkäfer. Till sagt, Leuchtkäfer bringen niemanden nach Hause.
>
> *Die Lichter haben sich auf Funkel gesetzt wie auf einen Ast. Das ging nur, weil sie so gelassen ist.*
>
> *Ich nehme an, dass ein vorsichtiger Drache den alten Knüppeldamm gleich gefunden hätte. Meine Stiefel sind bis heute nicht trocken.*

### 4. Das Lichterfest am Bergsee

**Ziel:** Bergsee · **Länge:** 3 Stationen an einem Tag · **Ton:** rührend, feierlich · **Jahreszeit:** Winter, gebunden · **Braucht:** nichts · **Als Daten:** nur mit E1; Variante ohne siehe unten

In der längsten Nacht stellen die Leute vom Bergsee Lichter aufs Eis, eines für jeden, der fehlt. Wer beim Eisschneiden hilft, feiert mit. Am Ende steht die Frage, für wen das eigene Licht brennt. Die Geschichte berührt, was das Spiel ohnehin trägt: lange Drachenleben, Abschied, Nachwuchs.

**Gerücht:** eigene kurze Gerücht-Szene mit dem Hirtenmädchen (Bergsee, beide Wahlen; Vorlage unten statt Zusatz in „Spiegelglattes Wasser“, entschieden 2026-11-25). Man hört es in jeder Jahreszeit; nachgehen am Bergsee im Winter. Außerhalb sagt der Knopf: „Erst im Winter.“

| Station | Wo und wann | für jeden Drachen | vom Drachen geöffnet | Bild |
|---|---|---|---|---|
| 1 Die Eisschneider | Bergsee, Wintertag | Mit anpacken und sägen →<br>{name} den Schlitten ziehen lassen → | Präzision: {name} die Blöcke aushöhlen lassen → | zugefrorener See, Leute mit Eissägen, ein Schlitten voller Blöcke |
| 2 Hundert Lichter | selber Tag, Dämmerung | Dem alten Korbinian die Lichter anzünden →<br>Den Kindern beim Anzünden helfen → | – | Spirale aus Eislaternen auf dem See, Kinder, ein alter Hirte mit zwei Laternen |
| 3 Die längste Nacht | selber Tag, Nacht | Für die, die vor uns da waren →<br>Für die, die noch kommen →<br>Für {name} → | neugierig: {name} selbst ein Licht anzünden lassen → | alle Lichter brennen, Sterne, dahinter die dunklen Berge |

**Ausgang:** Jeder Weg bringt viel Bindung und „einen Kerzenstumpf vom Lichterfest“ für den Hort. Wer den Drachen selbst ein Licht anzünden lässt, bekommt den Beinamen „der Lichtbringer“ / „die Lichtbringerin“. Kein Gold, kein Fund: Das Fest ist die Belohnung.

**Variante ohne E1:** „Lichter auf dem Wasser“. Statt Eislaternen setzen die Leute Schiffchen aus Rinde auf den See; Station 1 heißt „Die Schiffchenbauer“. Die Geschichte läuft dann in jeder Jahreszeit und verliert den Winter.

**Ausbau, nicht Teil des Vorschlags:** Mit E1 könnte das Fest nach dem Abschluss jeden Winter als gewöhnliche Szene wiederkommen. Hat schon ein Drache des Gestüts Abschied genommen, könnte die erste Wahl ihn beim Namen nennen; das bräuchte einen Platzhalter für einen verabschiedeten Drachen.

**Beispieltexte**

Das Gerücht, als Zusatz zum Ergebnis von „Steine übers Wasser hüpfen lassen“:

> Ein Hirtenmädchen zählt die Ringe mit. »Im Winter geht das nicht«, sagt sie. »Da ist hier alles Eis. In der längsten Nacht stellen wir Lichter darauf, eins für jeden, der fehlt. Wer beim Eisschneiden hilft, darf mitfeiern.«

Station 3:

> **Die längste Nacht.** Alle Lichter brennen. Der See sieht aus, als wäre der Himmel heruntergefallen. Jeder hier hat ein Licht für jemanden aufgestellt. Du hältst noch eine Laterne aus Eis in den Händen. {name} wartet neben dir.
>
> - **Für die, die vor uns da waren** – Du stellst das Licht an den Rand, wo der See zu den Bergen schaut. {name} sieht lange hinüber. Hinter den Gipfeln liegt die Drachenruh, sagen die Alten. Ihr bleibt, bis die Kerze heruntergebrannt ist.
> - **Für die, die noch kommen** – Du stellst das Licht mitten zwischen die der Kinder. Zu Hause liegen Eier im warmen Sand, oder sie werden dort liegen. {name} stupst die Laterne zurecht, bis sie gerade steht.
> - **Für {name}** – Du stellst das Licht zwischen die Vorderpranken von {name}. {Er} rührt sich nicht mehr von der Stelle. Die Kinder gehen im Bogen um euch herum und flüstern.
> - **{name} selbst ein Licht anzünden lassen** *(Weil Funkel neugierig ist.)* – {name} sucht lange. Dann haucht {er} eine Laterne an, die niemand angezündet hat, ganz am Ende der Spirale. Für wen sie brennt, behält {er} für sich. Der alte Korbinian zieht den Hut.

Im Abenteuerbuch, als Gerücht:

> In der längsten Nacht stellen die Leute vom Bergsee Lichter aufs Eis, eines für jeden, der fehlt. Fremde dürfen mitfeiern, wenn sie beim Eisschneiden helfen. Bis dahin ist es noch lang.

Im Abenteuerbuch, abgeschlossen:

> **Das Lichterfest am Bergsee.** In der längsten Nacht waren wir oben, Funkel und ich. Wir haben Eis geschnitten und hundert Lichter gezählt, dann habe ich aufgehört zu zählen. Unser Licht stand am Rand, wo der See zu den Bergen schaut. Der alte Korbinian sagt, wer einmal dabei war, kommt wieder. Ich nehme an, er hat recht.
>
> *Ich nehme an, dass ein neugieriger Drache sich selbst eine Laterne gesucht hätte. Ich wüsste gern, für wen.*

### 5. Der gefallene Stern

**Ziel:** Wolkenkamm, nur im Flug · **Länge:** 3 Stationen an 2 Tagen, danach ein Rezept an der Werkbank · **Ton:** abenteuerlich, staunend · **Jahreszeit:** Spätsommer als Stimmung; mit E1 Station 1 nur im Sommer · **Braucht:** Proviantbeutel (Station 1) · **Als Daten:** ja

Nach der Ernte fallen die Sterne. Einer verglüht nicht: In der ersten Nacht sieht man ihn fallen, hinter dem nächsten Grat schlägt er ein. Am Ende einer Schneise im Firn liegt ein schwarzer Stein, an dem Nägel hängen bleiben. Ein Splitter davon wird an der Werkbank zur Magnetangel, und die holt später etwas aus dem Burgbrunnen (Abenteuer 7). So geht eine Geschichte an der Werkbank einen Schritt weiter, wie der Entwurf es vorsieht.

**Gerücht:** eigene kurze Gerücht-Szene mit Dorflehrerin Mathilde und ihrer Klasse (Ruinen, beide Wahlen; Vorlage unten statt Zusatz in „Der alte Wachturm“, entschieden 2026-11-25). Wer noch nicht reiten kann, hört es trotzdem und hat einen Grund mehr für die Bindung. Nachgehen am Wolkenkamm.

| Station | Wo und wann | für jeden Drachen | vom Drachen geöffnet | Bild |
|---|---|---|---|---|
| 1 Die Nacht der Sternschnuppen | Wolkenkamm, Tag 1, braucht Proviantbeutel | Die Richtung merken →<br>Sich etwas wünschen → | mit E2, Eigenheit Sternengucker: {name} die Stelle zeigen lassen → | Nachthimmel über dem Wolkenmeer, Sternschnuppen, eine davon groß und hell |
| 2 Die Schneise im Firn | Wolkenkamm, Tag 2 | Am Rand landen und zu Fuß gehen →<br>Über dem Feld kreisen ↺ | mutig: Der Schneise im Tiefflug folgen → | Schneefeld mit langer schwarzer Furche, an ihrem Ende ein dampfendes Loch |
| 3 Der Krater | Wolkenkamm, selber Tag | Das Eis mit dem Messer aufhacken →<br>Probe „Den Firn schmelzen“ → (misslungen ↺) | Odem-Kraft: das Eis ohne Probe weghauchen → | Krater im Eis, tief wie ein Haus, unten etwas Schwarzes unter klarem Eis |

**Ausgang:** Jeder Abschluss bringt den „Sternenstein“ (besonderes Fundstück, selten) und den Gegenstand „Sternsplitter“. Der Tiefflug bringt den Beinamen „der Sternjäger“ / „die Sternjägerin“. Hacken kostet Erschöpfung, der Odem nicht.

**Danach an der Werkbank:** Das Rezept „Eine Magnetangel bauen“ (Sternsplitter, sofort, ohne Esse) ergibt den Gegenstand „Magnetangel“. Sie öffnet in den Ruinen die Szene „Was im Brunnen liegt“ (siehe Abenteuer 7).

**Beispieltexte**

Das Gerücht, als Zusatz zum Ergebnis von „Hinaufsteigen“:

> Oben sitzt Dorflehrerin Mathilde mit ihrer Klasse und wartet auf die Dunkelheit. »Nach der Ernte fallen die Sterne«, erklärt ein Mädchen. »Die meisten verglühen. Manche kommen bis herunter. Vom Wolkenkamm aus sieht man, wo.«

Station 2:

> **Die Schneise im Firn.** Quer über das Schneefeld zieht sich eine schwarze Furche, lang wie die Dorfstraße. An ihrem Ende dampft ein Loch. {name} kreist darüber und zieht die Luft ein. Es riecht nach Schmiede.
>
> - **Am Rand landen und zu Fuß gehen** – Ihr landet, wo der Firn fest ist, und stapft die Furche entlang. Das Eis in ihr ist glatt geschmolzen und wieder gefroren. {name} rutscht zweimal aus und tut beide Male, als sei es Absicht.
> - **Über dem Feld kreisen** – Ihr zieht weite Kreise über der Furche. Von oben sieht sie aus wie ein Strich, den jemand mit Kohle gezogen hat. Das Loch läuft nicht weg.
> - **Der Schneise im Tiefflug folgen** *(Weil Funkel mutig ist.)* – {name} legt die Flügel an und fällt. Einen Flügelschlag über dem Firn fängt {er} sich. Die Furche rast unter euch weg, links und rechts spritzt Eis. Am Loch zieht {er} hoch und landet, als wäre nichts gewesen. Dein Herz braucht länger.

Im Abenteuerbuch, als Gerücht:

> Nach der Ernte fallen die Sterne, sagen die Kinder aus Mathildes Klasse. Die meisten verglühen, manche kommen bis herunter. Ich nehme an, vom Wolkenkamm aus sieht man, wo.

Im Abenteuerbuch, abgeschlossen:

> **Der gefallene Stern.** Er ist schwarz, kaum größer als meine Faust und schwerer, als er aussieht. Nägel bleiben an ihm hängen. Er lag am Ende einer Schneise unter einer Handbreit Eis, und wir haben gehackt, bis es dunkel war. Die Kinder aus Mathildes Klasse wollen ihn alle einmal halten. Ich nehme an, dass da oben noch mehr liegt. Der Himmel ist groß.
>
> *Die Schneise entlang ist Funkel im Tiefflug gegangen. Das ging nur, weil sie so mutig ist. Ich hatte die Augen zu.*
>
> *Ich nehme an, dass ein Drache mit kräftigem Odem das Eis einfach weggehaucht hätte.*

### 6. Das Ei unter dem Geröll

**Ziel:** Bergsee · **Länge:** 3 Stationen an 2 Tagen · **Ton:** rührend, spannend · **Jahreszeit:** Frühling als Stimmung (Schneeschmelze); mit E1 nur im Frühling · **Braucht:** nichts · **Als Daten:** ja; das wilde Ei bräuchte E3

Die Schneeschmelze hat den Bau einer wilden Lindwurmmutter verschüttet. Sie gräbt seit Nächten und wird schwächer. Im Bau liegt ein kaltes Ei. Der Züchter tut hier, was er zu Hause jeden Tag tut, nur für ein fremdes Tier: Er hält ein Ei warm. Beim nächsten Besuch ist die Höhle leer, und zwei Spuren führen bergauf.

**Gerücht:** eigene kurze Gerücht-Szene mit der Hirtin (Bergsee, beide Wahlen; Vorlage unten statt Zusatz in „Am Geröllhang“, entschieden 2026-11-25). Nachgehen am Bergsee.

| Station | Wo und wann | für jeden Drachen | vom Drachen geöffnet | Bild |
|---|---|---|---|---|
| 1 Der frische Rutsch | Bergsee, Tag 1 | Abstand halten und mitgraben →<br>Erst nur zusehen ↺ | Stärke: {name} den großen Block wegrollen lassen →<br>gelassen: {name} sich flach hinlegen lassen → | Geröllhang mit frischem Abbruch, ein grauer wilder Lindwurm gräbt zwischen den Blöcken |
| 2 Die verschüttete Höhle | Bergsee, selber Tag | Das Ei in deinen Mantel nehmen →<br>Ein Feuer vor der Höhle machen → | Odem-Kraft: {name} den Sand wärmen lassen →<br>mit E2, Eigenheit Fürsorglich: {name} sich um das Ei legen lassen → | Höhle im Fels, eine Mulde aus Sand, darin ein grau gesprenkeltes Ei, die Mutter darum gerollt |
| 3 Spuren bergauf | Bergsee, Tag 2 | Die Eischale mitnehmen →<br>Den Spuren ein Stück folgen → | – | leere Höhle im Morgenlicht, Schalenstücke, zwei Spuren führen den Hang hinauf |

**Ausgang:** Jeder Abschluss bringt „eine grau gesprenkelte Eischale vom Geröllhang“ für den Hort. Wer den Spuren folgt, sieht die beiden noch einmal auf dem Grat (Bindung, Stimmung, etwas Erschöpfung). Der Drache, der den Sand warm haucht, bekommt den Beinamen „der Nesthüter“ / „die Nesthüterin“.

**Ausbau mit E3, das wilde Ei:** In der Höhle liegen zwei Eier. Das zweite ist kleiner, und die Wilde wärmt es nicht mehr. An Station 3 ist sie mit dem Schlüpfling fort, das zweite Ei liegt noch im Sand. Dritte Wahl: „Das Ei mitnehmen“ (verlangt ein freies Nest). Es ist ein Lindwurm-Ei mit wilden Genen. Von da an ist es ein Ei wie jedes andere: Die Geräte sehen hinein, es kann im eigenen Nest liegen oder zu einem Halter gehen, der davon schreibt. Für ein Zuchtspiel ist das die Belohnung, die am meisten zählt; sie gehört deshalb zu den Fragen am Ende.

**Beispieltexte**

Das Gerücht, als Zusatz zum Ergebnis von „Graben lassen und behalten“:

> Die Hirtin kommt mit ihren Schafen vorbei und schaut zum Hang hinauf. »Ihr seid nicht die Einzigen, die hier graben«, sagt sie. »Seit der Schneeschmelze scharrt dort oben etwas, jede Nacht. Es wird leiser.«

Station 2:

> **Die verschüttete Höhle.** Hinter dem Block liegt eine Mulde aus trockenem Sand. Darin ein Ei, grau gesprenkelt, kalt wie der Stein. Die Wilde rollt sich darum und zittert. Sie ist zu erschöpft, um es zu wärmen. Sie sieht erst dich an, dann {name}.
>
> - **Das Ei in deinen Mantel nehmen** – Du sitzt im Eingang, das Ei unter dem Mantel am Bauch. Die Wilde legt den Kopf neben dein Knie. Als die Sterne kommen, ist die Schale lau. Du legst das Ei zurück in den Sand.
> - **Ein Feuer vor der Höhle machen** – Die Wilde zuckt zurück, als die Flammen hochschlagen. Aber sie bleibt. Der Fels wird warm. {name} legt Holz nach, Ast für Ast, als hätte {er} nie etwas anderes getan.
> - **{name} den Sand wärmen lassen** *(Weil Funkel feurig genug ist.)* – {name} haucht in den Sand, sacht, immer im Kreis um das Ei. Die Wilde sieht zu und atmet irgendwann im gleichen Takt. Unter der Schale klopft etwas. Einmal. Dann noch einmal.

Im Abenteuerbuch, als Gerücht:

> Seit der Schneeschmelze scharrt nachts etwas im Geröll über dem Bergsee. Die Hirtin sagt, es klinge wie ein Tier, das etwas sucht. Es wird jede Nacht leiser. Ich will wissen, wer dort oben gräbt.

Im Abenteuerbuch, abgeschlossen:

> **Das Ei unter dem Geröll.** Eine wilde Lindwurmmutter, ein verschütteter Bau, ein kaltes Ei. Wir haben gegraben und gewärmt und sind gegangen, als die Sterne kamen. Als wir wiederkamen, war die Höhle leer. Zwei Spuren führen bergauf, eine große und eine, die alle paar Schritte umfällt. Ich nehme an, dass wir sie nicht wiedersehen. Funkel schaut trotzdem jedes Mal hinauf, wenn wir am See sind.
>
> *Funkel hat den Sand um das Ei warm gehaucht. Das ging nur, weil ihr Odem dafür reicht.*
>
> *Ich nehme an, dass ein starker Drache den großen Block allein weggerollt hätte.*

### 7. Das Gespenst im Burgbrunnen

**Ziel:** Ruinen · **Länge:** 2 Szenen an einem Tag · **Ton:** unheimlich, dann heiter · **Jahreszeit:** ganzjährig · **Braucht:** nichts; Laterne und Seil öffnen je eine zusätzliche Wahl · **Als Daten:** ja

Im alten Brunnen jammert es, sobald es dunkel wird. Schon die Großmutter der Ziegenhirtin hat es gehört. Das Gespenst ist eine Uhufamilie, die seit Menschengedenken im Schacht nistet, und diesmal ist ein Junges auf einen Sims gefallen. Die kurze Kette zeigt zum ersten Mal Wahlen, für die Ausrüstung fehlen kann („Dafür fehlt euch: Seil.“); gebaut ist das schon, nur trägt es bisher kein Inhalt.

**Gerücht:** eigene kurze Gerücht-Szene mit der Ziegenhirtin (Ruinen, beide Wahlen; Vorlage unten statt Zusatz in „Warme Steine“, entschieden 2026-11-25). Nachgehen bei den Ruinen.

| Station | Wo und wann | für jeden Drachen | vom Drachen geöffnet | Bild |
|---|---|---|---|---|
| 1 Stimmen aus dem Brunnen | Ruinen, Abend | Hinunterrufen →<br>Lieber gehen ↺<br>mit Laterne und Seil: Die Laterne hinablassen → | mutig: {name} hineinsehen lassen → | Burgbrunnen im Abendlicht, der Drache mit gesträubten Nackenschuppen einen Schritt dahinter |
| 2 Der Schreihals | Ruinen, selber Tag | Den alten Brunneneimer hinablassen →<br>mit Seil: Selbst hinabsteigen → | Wendigkeit: {name} hinabklettern lassen → | Blick in den Schacht: ein Nestloch in der Wand, tiefer ein Sims mit einem Uhuküken, darüber der Eimer an der Kette |

**Ausgang:** Jeder Abschluss bringt „eine Uhufeder aus dem Burgbrunnen“ für den Hort und Ziegenkäse von der Hirtin, die trotzdem kein Wort glaubt. Der Drache, der selbst hinabklettert, bekommt den Beinamen „Geisterschreck“ (für beide Geschlechter gleich, wie „Wolkenruh“).

**Später, mit der Magnetangel aus Abenteuer 5:** die Szene „Was im Brunnen liegt“ (Ruinen, mit Vorrang, nach dem Abschluss dieser Kette). Die Angel holt einen Eimerhenkel, elf Nägel und ein Hufeisen herauf, groß wie ein Teller. Das „Hufeisen aus dem Burgbrunnen“ wäre ein Glücksbringer des Gestüts (Chance auf Expeditionen; mit dem Kleeblatt zusammen genau an der bestehenden Grenze).

**Beispieltexte**

Das Gerücht, als Zusatz zum Ergebnis von „Liegen lassen“:

> Eine Ziegenhirtin treibt ihre Tiere außen um die Mauer. In den Hof kommt sie nicht. »Im Brunnen jammert es, sobald es dunkel wird«, sagt sie. »Meine Großmutter hat es schon gehört. Die Ziegen wissen, warum sie nicht hineinwollen.«

Station 1:

> **Stimmen aus dem Brunnen.** Der Brunnen im Burghof ist tiefer, als das Abendlicht reicht. Aus dem Schacht steigt ein langes, heiseres Jammern. {name} stellt die Nackenschuppen auf und tritt einen Schritt hinter dich.
>
> - **Hinunterrufen** – Dein Ruf kommt als Echo zurück. Dann kreischt es von unten, dreistimmig. Zwei gelbe Augen steigen im Schacht auf. Ein Uhu landet auf dem Brunnenrand und mustert {name}. {name} mustert zurück.
> - **Lieber gehen** – Ihr geht, bevor es ganz dunkel ist. {name} dreht sich dreimal um. Das Jammern folgt euch bis zum Tor.
> - **Die Laterne hinablassen** *(braucht Laterne und Seil)* – Das Licht sinkt an nassen Steinen vorbei. Auf halber Höhe ist ein Loch in der Wand. Darin liegt ein Nest mit zwei empörten Gesichtern. Tiefer unten, auf einem Sims, sitzt ein drittes und schreit am lautesten.
> - **{name} hineinsehen lassen** *(Weil Funkel mutig ist.)* – {name} schiebt den Kopf in den Schacht, bis zu den Schultern. Unten wird es still. Dann gibt es ein Gezeter, und {name} fährt zurück. Auf der Nase klebt eine Feder.

Im Abenteuerbuch, als Gerücht:

> Im Brunnen der alten Burg jammert es, sobald es dunkel wird. Die Ziegenhirtin geht deshalb außen herum, ihre Großmutter tat es auch. Ich glaube nicht an Gespenster. Ich gehe trotzdem lieber zu zweit.

Im Abenteuerbuch, abgeschlossen:

> **Das Gespenst im Burgbrunnen.** Es hat Federn, drei Kinder und sehr schlechte Laune. Die Uhus wohnen seit Menschengedenken im Schacht, und ihre Jungen jammern jeden Abend nach Futter. Eines war auf den Sims gefallen. Es sitzt wieder im Nest. Die Ziegenhirtin glaubt mir kein Wort und geht weiter außen herum.
>
> *Ich nehme an, dass ein wendiger Drache selbst hinabgeklettert wäre. Wir haben den Eimer genommen und eine Stunde lang wie Uhus gerufen.*

### 8. Meeresleuchten

**Ziel:** Nebelinseln, nur im Flug · **Länge:** 2 Szenen an einem Abend · **Ton:** staunend, rührend · **Jahreszeit:** Sommer als Stimmung; mit E1 nur im Sommer · **Braucht:** nichts · **Als Daten:** ja

In warmen Nächten leuchtet das Meer vor den Nebelinseln. In einer Bucht schlüpfen in dieser Nacht hunderte kleine Schildkröten und laufen in die falsche Richtung. Keine Gefahr, kein Rätsel, kein Fund von Wert: ein Abend, den man sich an die Erinnerungswand hängt.

**Gerücht:** eigene kurze Gerücht-Szene mit dem Krabbenfischer (Küste, beide Wahlen; Vorlage unten statt Zusatz in „Die großen Wellen“, entschieden 2026-11-25). Nachgehen bei den Nebelinseln.

| Station | Wo und wann | für jeden Drachen | vom Drachen geöffnet | Bild |
|---|---|---|---|---|
| 1 Blaues Feuer | Nebelinseln, Abend | Tief über das Wasser gleiten →<br>In der Bucht landen → | ungestüm: {name} hineinspringen lassen → | Nachtmeer, jede Welle bricht blau, die Inseln als schwarze Schatten |
| 2 Die Bucht der kleinen Schildkröten | Nebelinseln, selber Tag | Still sitzen und warten →<br>Eine Rinne zum Wasser ziehen → | vorsichtig: {name} den Weg bewachen lassen → | Strand voller winziger Schildkröten, blaue Spuren im Sand, Möwen darüber |

**Ausgang:** Jeder Weg bringt Bindung, Stimmung und „eine Leuchtmuschel von den Nebelinseln“ für den Hort. Der ungestüme Sprung bringt am meisten Stimmung, die vorsichtige Wache am meisten Bindung. Kein Beiname.

**Beispieltexte**

Das Gerücht, als Zusatz zum Ergebnis von „Mit in die Wellen gehen“:

> Ein Krabbenfischer sieht euch vom Boot aus zu und lacht. »Wenn ihr Wasser mögt: In warmen Nächten leuchtet das Meer vor den Nebelinseln. Jeder Ruderschlag zieht blaues Feuer. Ich fahre dann nicht hinaus. Es ist zu schön zum Arbeiten.«

Station 2:

> **Die Bucht der kleinen Schildkröten.** Der Strand bewegt sich. Aus dem Sand krabbeln Schildkröten, jede kleiner als deine Hand, hunderte. Sie sollten zum leuchtenden Wasser laufen. Sie laufen auf eure Spuren zu, die noch blau im Sand glimmen. Über euch sammeln sich die Möwen.
>
> - **Still sitzen und warten** – Ihr rührt euch nicht. Die Spuren im Sand verlöschen, eine nach der anderen. Die erste Schildkröte dreht um, dann alle. {name} atmet erst wieder richtig, als die letzte im Wasser ist.
> - **Eine Rinne zum Wasser ziehen** – Du ziehst mit den Händen eine Rinne durch den Sand. {name} versteht und zieht mit dem Schwanz eine zweite, viel breitere. Die Kleinen purzeln hinein und rutschen dem Meer entgegen.
> - **{name} den Weg bewachen lassen** *(Weil Funkel vorsichtig ist.)* – {name} setzt jede Pranke einzeln zwischen die Kleinen und breitet die Flügel über sie. Keine Möwe traut sich herunter. Als die letzte Schildkröte im blauen Wasser verschwindet, steht {name} noch lange so da.

Im Abenteuerbuch, als Gerücht:

> In warmen Nächten soll das Meer vor den Nebelinseln leuchten. Der Krabbenfischer fährt dann nicht hinaus. Es sei zu schön zum Arbeiten, sagt er. Das will ich sehen.

Im Abenteuerbuch, abgeschlossen:

> **Meeresleuchten.** Das Meer vor den Nebelinseln hat blau gebrannt, jede Welle, jede Spur im Sand. In der Bucht sind hunderte kleine Schildkröten geschlüpft und erst einmal in die falsche Richtung gelaufen. Wir haben sie ans Wasser gebracht. Der Krabbenfischer hatte recht: zu schön zum Arbeiten.
>
> *Ich nehme an, dass ein vorsichtiger Drache keine einzige aus den Augen gelassen hätte.*

### 9. Die längste Schlittenbahn der Welt

**Ziel:** Wald · **Länge:** 2 Szenen an einem Tag · **Ton:** heiter · **Jahreszeit:** Winter, gebunden · **Braucht:** nichts · **Als Daten:** nur mit E1; Variante ohne siehe unten

Die Kinder aus Birkenried bauen am Waldhang eine Schlittenbahn. Ihnen fehlt jemand, der die Schlitten wieder hinaufzieht. Danach wollen sie den Drachen aus Schnee nachbauen, in voller Größe. Dorflehrerin Mathilde, eine Halterin, steht mit der Teekanne daneben. Ein Tag ohne Aufgabe, nur zum Lachen.

**Gerücht:** eigene kurze Gerücht-Szene mit den Kindern aus Birkenried (Wald, beide Wahlen; Vorlage unten statt Zusatz in „Ein frecher Gast“, entschieden 2026-11-25). Nachgehen im Wald im Winter; außerhalb: „Erst im Winter.“

| Station | Wo und wann | für jeden Drachen | vom Drachen geöffnet | Bild |
|---|---|---|---|---|
| 1 Am Waldhang | Wald, Wintertag | {name} die Schlitten hinaufziehen lassen →<br>Selbst mitfahren → | ehrgeizig: {name} um die Wette rutschen lassen → | verschneiter Hang am Waldrand, Kinder mit Schlitten, unten eine Schneewehe |
| 2 Der Schneedrache | Wald, selber Tag | {name} Modell stehen lassen →<br>Mitbauen → | Präzision: {name} den Schneedrachen anhauchen lassen → | ein halbfertiger Drache aus Schnee, Kinder auf Schlitten als Leitern, die Lehrerin mit der Teekanne |

**Ausgang:** Jeder Weg bringt Stimmung, etwas Bindung und „eine Kinderzeichnung vom Schneedrachen“ für den Hort. Modellstehen kann eine Eigenheit aufdecken (Eitle und Angeber stehen besonders gern). Der angehauchte Schneedrache glänzt wie Glas und steht bis zum Frühling. Kein Beiname.

**Variante ohne E1:** Heuhang statt Schneehang, Heuschlitten, ein Drache aus Stroh. Die Geschichte läuft dann in jeder Jahreszeit; sie bleibt heiter, verliert aber den Schnee.

**Beispieltexte**

Das Gerücht, als Zusatz zum Ergebnis von „Spielen lassen“:

> Zwei Kinder aus Birkenried haben zugesehen. »So einen brauchen wir«, sagt das eine. »Wenn Schnee liegt, bauen wir am Waldhang die längste Schlittenbahn der Welt«, sagt das andere. »Uns fehlt nur jemand, der die Schlitten wieder hinaufzieht.«

Station 1:

> **Am Waldhang.** Am Hang stehen zwölf Kinder, sechs Schlitten und Dorflehrerin Mathilde mit einer Kanne Tee. Die Bahn endet in einer Schneewehe, so war es geplant. Alle sehen {name} an. {name} sieht den Hang an.
>
> - **{name} die Schlitten hinaufziehen lassen** – Sechs Schlitten hintereinander, auf jedem zwei Kinder. {name} zieht sie hinauf, als wären sie leer. Oben wollen alle noch einmal. Unten auch.
> - **Selbst mitfahren** – Ihr nehmt den großen Hörnerschlitten. {name} passt nicht darauf und setzt sich trotzdem. Die Fahrt ist kurz und endet in der Schneewehe. Die Kinder sagen, so schnell sei noch keiner gewesen.
> - **{name} um die Wette rutschen lassen** *(Weil Funkel ehrgeizig ist.)* – {name} legt sich auf den Bauch und stößt sich ab. Der schnellste Junge von Birkenried verliert um eine Schnauzenlänge. {name} verlangt drei Revanchen und gewinnt jede.

Im Abenteuerbuch, als Gerücht:

> Die Kinder aus Birkenried wollen am Waldhang die längste Schlittenbahn der Welt bauen, sobald Schnee liegt. Ihnen fehlt jemand, der die Schlitten hinaufzieht. Ich nehme an, sie meinen nicht mich.

Im Abenteuerbuch, abgeschlossen:

> **Die längste Schlittenbahn der Welt.** Sie ist es nicht, aber das sage ich den Kindern von Birkenried nicht. Funkel hat Schlitten gezogen, bis keiner mehr wollte. Am Waldhang steht jetzt ein Drache aus Schnee mit drei Hörnern zu viel. Mathilde sagt, die Klasse rechne seitdem freiwillig: Wie viele Schlitten zieht ein Drache?
>
> *Ich nehme an, dass ein ehrgeiziger Drache selbst gerutscht wäre, und zwar um die Wette.*

## Was die Kataloge dafür brauchen

Alles Einträge in vorhandenen Tabellen, wenn nichts anderes dabeisteht.

| Katalog | Neu |
|---|---|
| `ABENTEUER` | neun Einträge mit zusammen 24 Stationen |
| `GERUECHTE` | neun, je eines je Abenteuer; das zum Netzdieb hat zwei Quellen |
| `ALLTAGSSZENEN` | neun neue kurze Gerücht-Szenen (eine je Abenteuer, inkl. „Der Postkarren im Hohlweg“, je mit eigenem Bild) |
| `BEINAMEN` | sieben: der Eilbote / die Eilbotin, der Gezeitenfreund / die Gezeitenfreundin, Moorlicht, der Lichtbringer / die Lichtbringerin, der Sternjäger / die Sternjägerin, der Nesthüter / die Nesthüterin, Geisterschreck |
| `BESONDERE_FUNDSTUECKE` | zwei: Posttasche der ersten Drachenpost (ungewöhnlich), Sternenstein (selten). Mit Horn und allen bisherigen Stücken füllt das die Vitrine der höchsten Stufe fast ganz; was nicht passt, liegt in der Truhe |
| `GEGENSTAENDE` | zwei: Sternsplitter (Fund), Magnetangel (Werkbank) |
| `REZEPTE` | eines: Eine Magnetangel bauen |
| `WERKBANK_SZENEN` | eine: Was im Brunnen liegt |
| `GLUECKSBRINGER` | einer: Hufeisen aus dem Burgbrunnen (Gestüt) |
| `PROBEN_KULISSEN` | zwei: Über die Brandung, Den Firn schmelzen (je mit gezeichneter Kulisse) |
| Andenken für den Hort | sieben, als Text am Ergebnis: Glaskugel, Glasprisma, Kerzenstumpf, Eischale, Uhufeder, Leuchtmuschel, Kinderzeichnung |

Wo die Gerüchte erzählt werden (jeweils eigene kurze Gerücht-Szene, entschieden 2026-11-25):

| Abenteuer | Ziel & eigene Szene (Ausgangstext unten) | Wer erzählt |
|---|---|---|
| 1 Die Drachenpost | Wald: Der Postkarren im Hohlweg | der Postbote |
| 2 Der Netzdieb | Küste: eigene kurze Szene am Steg (plus Ende von 1) | eine Fischerin; die Kapitänin |
| 3 Irrlichter | Wald: eigene kurze Szene im Wald (Vorlage „Pilzsammlerin“) | die Pilzsammlerin |
| 4 Lichterfest | Bergsee: eigene kurze Szene am Bergsee | ein Hirtenmädchen |
| 5 Der gefallene Stern | Ruinen: eigene kurze Szene bei den Ruinen | Kinder aus der Klasse von Dorflehrerin Mathilde |
| 6 Das Ei unter dem Geröll | Bergsee: eigene kurze Szene am Bergsee | die Hirtin |
| 7 Das Gespenst im Burgbrunnen | Ruinen: eigene kurze Szene bei den Ruinen | die Ziegenhirtin |
| 8 Meeresleuchten | Küste: eigene kurze Szene an der Küste | ein Krabbenfischer |
| 9 Die längste Schlittenbahn | Wald: eigene kurze Szene am Wald | zwei Kinder aus Birkenried |

Keine dieser Stellen verdrängt bestehende Alltagsszenen, und ADR 0032 verplant keine davon (das Gerücht zum Horn kommt dort aus „Der verlassene Horst“ und der neuen Szene „Abdruck im Schnee“).

## Reihenfolge (für 1.0, entschieden 2026-11-25)

Alle neun Abenteuer kommen noch in 1.0 als Lieferung L5 nach L4 ([ADR 0032](../entscheidungen/0032-abenteuer-fuer-1-0-horn-bannstuecke-szenenbilder.md)), in dieser Reihenfolge:

1. **Zuerst, zu Fuß erreichbar:** 7 Das Gespenst im Burgbrunnen, 3 Irrlichter, 1 Die Drachenpost, 2 Der Netzdieb. Sie geben schon einem jungen Gestüt Abenteuer mit mehr als einer Szene.
2. **Danach, im Flug oder mit Werkbank:** 5 Der gefallene Stern mit „Was im Brunnen liegt“, 8 Meeresleuchten, 6 Das Ei unter dem Geröll (inkl. E3: einmalig wildes Lindwurm-Ei).
3. **Mit E1 (Jahreszeiten-Voraussetzung):** 4 Das Lichterfest, 9 Die Schlittenbahn.

Wie bei ADR 0032 gilt: Eine Geschichte kommt mit ihren Bildern (34 Szenenbilder + 2 Proben-Kulissen) nach `main`, nicht vorher.

## Ideenspeicher

Nicht ausgearbeitet, für eine spätere Runde:

- **Der Garten hinter der Mauer** (Ruinen, Frühling, heiter): Im verwilderten Garten der Drachenreiter wächst Drachenminze. Sie tut mit Drachen, was Katzenminze mit Katzen tut.
- **Die Bernsteinfischer** (Küste, Herbst, abenteuerlich): Nach dem Sturm liegt Bernstein am Strand. In einem Stück steckt ein winziges Tier mit vier Flügeln.
- **Das Almfest** (Bergsee, Sommer, heiter): Baumstammziehen, Wettschwimmen zur Insel und eine Blumenkrone für den schönsten Drachen.
- **Die heißen Quellen** (Wolkenkamm, Winter, gemütlich): Hinter dem Kamm dampft es. Das beste Becken ist besetzt.
- **Der Nachzügler** (Wolkenkamm und Nebelinseln, Frühling, rührend): Wilde Drachen ziehen nach Norden. Ein Junges kommt nicht mit.
- **Die wandernde Insel** (Nebelinseln, unheimlich): Die Fischer zählen eine Insel zu viel. Sie liegt nie zweimal am selben Ort.

## Entscheidungen des Auftraggebers (2026-11-25)

Alle zwölf Fragen wurden am 2026-11-25 entschieden:

1. **Auswahl und Zeitpunkt:** Alle neun Abenteuer kommen noch in 1.0 (in der Reihenfolge oben).
2. **Wer schreibt das Abenteuerbuch?** Ich-Form des Züchters („Funkel und ich“, „Ich nehme an, …“).
3. **Jahreszeiten (E1):** Ja, Jahreszeit als Voraussetzung einer Szene (`AusflugVoraussetzung`) wird gebaut; echte Winterstimmung bei Lichterfest und Schlittenbahn, Knopf zeigt außerhalb „Erst im Winter.“ (Varianten ohne Schnee entfallen).
4. **Weitere Öffner (E2):** Ja, Art, Eigenheit und Lieblingsbeschäftigung öffnen Wahlen (`WahlOeffner`); eine so geöffnete Wahl darf eine noch unentdeckte Eigenheit direkt verraten („Weil Funkel ein Sternengucker ist.“).
5. **Das wilde Ei (E3):** Ja, „Das Ei unter dem Geröll“ bringt einmalig ein wildes Lindwurm-Ei (freies Nest nötig), auch schon vor Ruf 25 als besonderer Abenteuer-Fund.
6. **Der junge Seedrache:** Ja, der junge Seedrache mit Flossen tritt im Netzdieb schon als wildes Tier auf und kündigt die Gezeitendrachen nach 1.0 an.
7. **Halter als Figuren (E4):** Ja, bekannte Halter (Postmeister Fritz, Kapitänin Wiebke Strand, Dorflehrerin Mathilde) treten in den Geschichten auf, inklusive Dankesbrief von Postmeister Fritz (E4).
8. **Vorrang:** Ja, Abenteuer-Stationen kommen künftig nur noch gezielt über „Gerücht nachgehen“; normale Ausflüge liefern weiter Alltagsszenen.
9. **Beinamen:** Ja, alle sieben neuen Beinamen und nur über den Weg, den der Drache selbst geöffnet hat (Ausnahme Drachenpost: bestandene Probe); der erste Beiname bleibt.
10. **Gerüchte in eigenen Szenen:** Nein zu Zusätzen an bestehenden Alltagsszenen – stattdessen entstehen **eigene kurze Gerücht-Szenen mit je eigenem Bild** (acht neue Szenen + die ohnehin neue „Der Postkarren im Hohlweg“ = neun Gerücht-Szenen).
11. **Verknüpfung über die Werkbank:** Ja, Sternsplitter → Magnetangel → „Was im Brunnen liegt“ → Hufeisen aus dem Burgbrunnen als Gestüts-Glücksbringer (seit [ADR 0037](../entscheidungen/0037-mechanik-entschlackung-vor-1-0.md) ein Andenken ohne Wirkung).
12. **Bilder:** Ja, als eigene Lieferung **L5** nach L4 ([ADR 0032](../entscheidungen/0032-abenteuer-fuer-1-0-horn-bannstuecke-szenenbilder.md)): **34 Szenenbilder** (24 Stationen + 9 Gerücht-Szenen + „Was im Brunnen liegt“) und **2 Proben-Kulissen**.
