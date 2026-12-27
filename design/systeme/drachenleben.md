# Drachenleben: Persönlichkeit, Bindung, Laufbahn

Status: Entwurf · Grundsatzentscheidung: [ADR 0007](../entscheidungen/0007-wenige-drachen-tiefe-bindung.md), ergänzt durch [ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md) (Halter, Zuchtbuch, Kinderstube) und [ADR 0013](../entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md) (Zuwendung je Jahreszeit) · Verwandte Dokumente: [Aufzucht](aufzucht.md), [Attribute](attribute.md), [Wettbewerbe](wettbewerbe.md), [Raumansichten](../oberflaeche/raumansichten.md)

Das Spiel dreht sich um wenige Drachen, die den Spieler lange begleiten. Dieses Dokument beschreibt alles, was einen Drachen abseits seiner Gene zum Individuum macht. Wo nicht anders angegeben, sind alle Zahlen Startwerte.

## Leitgedanken

- **Kein Drache ist austauschbar.** Erfahrung, Techniken, Bindung, Titel und Erinnerungen wachsen nur mit der Zeit. Ein Nachkomme mit besseren Genen ersetzt einen erfahrenen Champion nicht sofort.
- **Zuwendung ist eine Entscheidung, keine Pflicht.** Es gibt keinen Echtzeit-Verfall und keine Strafen für Abwesenheit. Die Grundversorgung läuft über Pläne und Personal; persönliche Zuwendung bringt Boni.
- **Kennenlernen ist Entdeckung.** Eigenheiten und Vorlieben sind zu Beginn verborgen, ähnlich wie Gene. Man erfährt sie durch gemeinsame Zeit oder mit Hilfe der Verhaltensforscherin.

## Persönlichkeit

### Wesen (genetisch)

Mut, Aggression, Gelassenheit, Ehrgeiz und Intelligenz kommen aus den Genen ([Attribute](attribute.md#wesen)). Sie wirken in Wettbewerben und bestimmen mit, welche Eigenheiten ein Drache entwickeln kann.

### Eigenheiten

Jeder Drache hat 2–3 Eigenheiten aus einem Katalog von etwa 30. Sie entstehen teils aus dem Wesen, teils aus der Aufzucht und teils aus dem Zufall (Seed). Jede hat eine kleine spielerische Wirkung und viel Charme.

| Eigenheit | Wirkung (Beispiel) | Entsteht eher bei |
|---|---|---|
| Angeber | Schau: Korridor nach oben +2 % vor großem Publikum | hohem Ehrgeiz |
| Naschkatze | Leckerbissen wirken doppelt auf die Bindung | Aufzucht mit viel Abwechslung |
| Wasserratte | Ausflüge an Küste und See bringen mehr | – |
| Hasst Regen | Tagesform −1 Stufe bei Regenwetter | geringer Gelassenheit |
| Frühaufsteher | Training am Wochenanfang wirkt stärker | – |
| Beschützer | Bindung zu Jungdrachen im Stall wächst schneller; Mentor-Bonus | hohem Mut |
| Schmetterlingsjäger | kein spielerischer Effekt, nur Szenen | – |
| Sammler | Hort wächst schneller | ausgeprägtem Hort-Instinkt |
| Lampenfieber | erste Starts einer Saison mit enger Korridor-Obergrenze | geringem Mut |

Eigenheiten sind **nicht direkt erblich**. Das Wesen, aus dem sie entstehen, ist es aber – deshalb sind sie „teilweise erblich“.

### Vorlieben

- **Lieblingsfutter und Abneigung:** teilweise erblich, prägbar in der Aufzucht.
  - Das Lieblingsfutter steht wie die Eigenheiten erst beim Halbstarken fest. Mit etwa 50 % wird es dann eines der Futter, die der Drache als Jungtier bekam, gewichtet nach Portionen; sonst bleibt das geerbte. Die Abneigung wird nie zum Lieblingsfutter.
  - Bis dahin lässt sich das Lieblingsfutter nicht aufdecken. Wer einem Jungtier viel Fisch gibt, hat also gute Aussichten auf einen Drachen, der Fisch liebt.
- **Lieblingsbeschäftigung:** Spielen, Fliegen, Schwimmen, Graben oder Sonnenbaden.
- **Hortvorliebe:** Gold, Edelsteine, Muscheln, Federn, Schriftrollen oder Glas (siehe [Hort](#hort)).

### Stimmung

- Vier Stufen: missmutig, ruhig, zufrieden, übermütig.
- Sie ergibt sich aus Futter (Lieblingsfutter), Zuwendung, Hort, Gesundheit, Gesellschaft und Wetter.
- Sie wirkt auf die Tagesform im Wettbewerb und ist **im Raum sichtbar**: an Pose, Animation und kleinen Symbolen wie einer Rauchwolke beim missmutigen Glutdrachen.

## Bindung

Die Bindung ist ein Wert von 0 bis 100. Sie wächst durch Zuwendung, gemeinsame Ausflüge und Wettbewerbe, im Wettbewerb aber nur durch den selbst geführten Start ([ADR 0014](../entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md)). Schnell wächst sie in der Aufzucht, langsam bei Erwachsenen.

| Stufe | Bereich | Wirkung |
|---|---|---|
| Scheu | 0–19 | Kommandos werden unzuverlässig umgesetzt (Kampf, Ringlauf), im Kern: Korridor-Obergrenze −2 %; Wildfänge starten hier |
| Vertraut | 20–49 | normal |
| Verbunden | 50–79 | Korridor-Obergrenze im Wettbewerb +2 %; Ausflüge mit Reiten (weitere Ziele) |
| Seelenband | 80–100 | Korridor-Obergrenze +4 %; der Drache begleitet den Spieler in der Gestütsübersicht; eigene Ereigniskette |

- Die Korridor-Wirkung erweitert nur die Obergrenze. Die Garantie aus [ADR 0002](../entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md) bleibt bestehen: Bei einem Basiswert-Abstand größer als die Korridorbreite entscheidet weiter der Drache.
- **Bindung sinkt nicht** ([ADR 0061](../entscheidungen/0061-vorhaben-der-jahreszeit.md)): Sie wächst durch gemeinsam Erlebtes. Wer wenig mit einem Drachen unternimmt, bleibt auf der Stufe stehen.
- Coaches trainieren wirksam, bauen aber keine Bindung zum Spieler auf. Das ist ein bewusster Zielkonflikt: Trainiert wird in der gewählten Disziplin mit dem Coach; Bindung bringen das Vorhaben der Jahreszeit, die besonderen Tage und eigene Starts. Ein eigenes „Selbst trainieren“ gibt es nicht mehr ([ADR 0037](../entscheidungen/0037-mechanik-entschlackung-vor-1-0.md)).
- **Bindungsmomente** ([ADR 0013](../entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md), Vorschlag 7 der [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md#zu-7--drachenleben-zuerst-als-text)): Erreicht ein Drache „Verbunden“ oder „Seelenband“, gibt es eine kurze Szene und eine neue Möglichkeit – bei „Verbunden“ das Reiten mit weiteren Ausflugszielen, bei „Seelenband“ das Begleiten in der Gestütsübersicht. Eine Stufe ist damit ein Moment, nicht nur zwei Prozentpunkte Korridor.

**Ehrengast der Königlichen Liga** ([ADR 0047](../entscheidungen/0047-ehrengast-der-koeniglichen-liga.md)): Wer das Seelenband hat, gemeinsam Abenteuer bestanden und lange gestartet ist, wird an den Hof eingeladen ([Wettbewerbe](wettbewerbe.md#ligen-als-leiter)).

## Zuwendung je Jahreszeit

Entschieden in [ADR 0013](../entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md) und [ADR 0061](../entscheidungen/0061-vorhaben-der-jahreszeit.md). Die Grundversorgung macht das Personal: Futterplan, Training und tägliche Pflege (Glanz, Grundstimmung, Grundprägung der Jungen; `ZUWENDUNG`).

### Vorhaben

Zu Beginn jeder Jahreszeit nimmt sich der Spieler **etwas vor**: eines von vier Vorhaben, meist mit einem Drachen. „Kennenlernen“ und „Wanderzeit“ gibt es immer, zwei weitere gehören zur Jahreszeit, etwa der Flugsommer oder die Geschichten am Feuer. Das Vorhaben wirkt jede Woche, bei der passenden Lieblingsbeschäftigung stärker, und endet mit einem Brief des Stallburschen. Liste, Wirkungen und Texte: `VORHABEN` in `daten/vorhaben.ts`.

### Besondere Tage

Dazu kommen **drei besondere Tage** je Jahreszeit, die der Spieler einzeln einsetzt. Sie verfallen am Ende der Jahreszeit. Jeder besondere Tag ist ein Halt mit eigener Szene.

| Besonderer Tag | Wirkung |
|---|---|
| Ausflug | eine Text-Szene mit zwei Wahlmöglichkeiten (siehe [Ausflüge](#ausflüge)) |
| Technik üben | ein Teil des Wegs zu einer der drei Kampftechniken (siehe [Laufbahn](#laufbahn-und-erfahrung)) |

Schauvorbereitung und Brutpflege als besondere Tage sind entfallen ([ADR 0037](../entscheidungen/0037-mechanik-entschlackung-vor-1-0.md)).

- Die Zuwendung wird **im Raum vergeben**: Man klickt im Stall auf den Drachen und setzt in der Boxansicht einen besonderen Tag ein. Auch der Plan der Jahreszeit führt je Drache gleich zu Ausflug und Technik. Bürste und Ball in der Box sind kleine Gesten ohne Wirkung.
- Eine Jahreszeit mit 3–8 Drachen, einem Vorhaben und drei besonderen Tagen verlangt kleine, angenehme Entscheidungen. Was nehme ich mir in diesem Frühling vor, mit wem, und wofür hebe ich die besonderen Tage auf?
- Personal erweitert die Kapazität nicht, macht die Zuwendung aber freier, weil es die Routine übernimmt.
- **Risiko:** Das gemütliche Wochenritual geht verloren. Der Einzelschritt um eine Woche bleibt deshalb erhalten, und der Spieltest muss zeigen, ob das Ritual vermisst wird.

## Laufbahn und Erfahrung

- **Erfahrung je Disziplin** (0–100) wächst mit Starts und, etwas langsamer, mit Training, Technik-Tagen und Ausflügen (alle über `mitErfahrung`). Sie erhöht den Basiswert B stetig bis zum Höchstwert `ERFAHRUNG.bonus` ([Wettbewerbe](wettbewerbe.md#grundprinzip-zucht-entscheidet-können-verfeinert)). Die Gene bleiben bestimmend, aber ein erfahrener Drache schlägt einen gleich begabten Neuling.
- **Erfahrungsstufen** ([ADR 0040](../entscheidungen/0040-erfahrungsstufen-und-laufbahn.md)): Die Stufen (`ERFAHRUNGS_STUFEN`) benennen die Erfahrung je Disziplin; die Wirkung bleibt stetig. Beim Aufstieg schreibt das Lebensbuch einen Eintrag (Art `laufbahn`). Die Seite „Laufbahn“ im Steckbrief zeigt Training, Techniken, Erfahrung (`laufbahn`: Stufe, Wirkung, Starts, Siege je Disziplin) und Wettbewerbe.
- **Techniken:** Kampfmanöver, Flugfiguren, Schaugesten und Schusstechniken.
  - Ein Drache kann beliebig viele Techniken lernen und behält sie ([ADR 0060](../entscheidungen/0060-techniken-ohne-grenze.md)).
  - Er lernt sie durch Üben an besonderen Tagen oder als Meistertechnik vom Coach ([ADR 0022](../entscheidungen/0022-trainingsplatz-und-meistertechniken.md)). Ein **Mentor** (ein Ruheständler des Gestüts, der die Technik beherrscht) verkürzt das Üben für Jüngere (`TECHNIK.tageMitMentor`).
  - Manche Techniken setzen Gene voraus (Stachel, Odem-Typ).
  - **Kampftechniken** (Rammstoß, Kurzer Atem, Schweiffinte; seit [ADR 0037](../entscheidungen/0037-mechanik-entschlackung-vor-1-0.md)): an besonderen Tagen geübt, ein Tag „Technik üben“ bringt einen Teil des Wegs (`TECHNIK`); sie wirken in jedem Kampf. Die früheren Übungstechniken, die den Basiswert in Schau, Rennen und Zielschießen hoben, sind entfallen.
  - **Meistertechniken** ([ADR 0022](../entscheidungen/0022-trainingsplatz-und-meistertechniken.md)): je Schau, Flugrennen, Bodenrennen und Zielschießen eine. Ein Coach lehrt sie an der ausgebauten Anlage über eine Jahreszeit. Sie ändern die Handhabung im Minispiel, auf jeder Strecke und Bahn der Disziplin.
- **Leistungskurve über das Alter:**
  - Die körperlichen Ausprägungen steigen bis etwa zum 3. Lebensjahr und bleiben dann lange auf dem Plateau (`LEBEN.plateauBisJahre`).
  - Danach bauen sie langsam ab (`LEBEN.abbauJeJahr`), ab „Alt“ deutlich (`LEBEN.abbauAltJeJahr`).
  - **Auch die Schau altert** ([ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md)): Glanz und Kondition lassen nach, der Altersfaktor wirkt auch auf den Schau-Basiswert. Erst damit gibt es einen Grund für den Generationswechsel.
  - Die Erfahrung gleicht das lange aus.
- **Veteranenklassen** für Drachen ab 16 Jahren; dazu Jugendklassen für Halbstarke. Zurückgestellt und vorher neu zu durchdenken ([ADR 0022](../entscheidungen/0022-trainingsplatz-und-meistertechniken.md)).
- **Lebensbuch:** eine Chronik je Drache mit Schlupf, Namensgebung, ersten Siegen, Titeln, Ausflugsfunden, Verletzungen, Nachkommen und besonderen Ereignissen. Es wird automatisch geführt und bildet die Grundlage für die Ahnengalerie.

## Hort

- Jeder Drache sammelt nach seiner Hortvorliebe. Die Schätze stammen von Ausflügen, aus Aufträgen oder gelegentlich vom Drachen selbst („Funkel hat eine Glasscherbe gefunden“).
- Der Hort ist in der Box sichtbar und wächst in drei Größen.
- Ein großer Hort hebt die Stimmung.
- **Konflikt:** Hortschätze lassen sich verkaufen, der Drache nimmt das aber übel (Bindung und Stimmung sinken). Geschenkte Schätze passend zur Vorliebe heben die Bindung.

## Ausflüge

- An einem besonderen Tag geht der Spieler mit einem Drachen zu einem Ziel auf der Reisekarte. Ziele sind zum Beispiel Wald, Küste, Vulkanhang, Bergsee oder Ruinen. Weitere Ziele schalten sich über Ruf, Jahreszeit und Bindungsstufe frei.
- Ablauf: eine kurze Szene mit 1–2 Entscheidungen, als kleines Text-Abenteuer im Stil der 90er.
- **Zuerst als Text** (Vorschlag 7 der [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md#zu-7--drachenleben-zuerst-als-text)): Ausflüge kommen als Text-Szenen mit Platzhalterbild in den Langzeit-Slice. Bilder entstehen erst, wenn sie im Spieltest tragen.
- **Im Langzeit-Slice** (Startwerte, [ADR 0013](../entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md)): mindestens zwölf Text-Szenen mit je zwei Wahlmöglichkeiten; Ziele Wald, Küste, Bergsee und Ruinen, ab der Stufe „Verbunden“ weitere (Reiten).
- Mögliche Ergebnisse:
  - Hortschätze, seltenes Futter, Kräuter
  - Erfahrung und Training in Ausdauer bzw. Wendigkeit
  - Bindung
  - selten: Begegnung mit Wilddrachen oder ein Wildei
  - kleines Verletzungsrisiko
- Ausflüge ergänzen die **Expeditionen** (Wildfänge über einen Expeditionsleiter bzw. Händler, [Arten und Hybride](arten-und-hybride.md#wildfänge)), ersetzen sie aber nicht.
- Aus Ausflügen werden später **Abenteuer und Schatzsuchen** über mehrere Ausflüge, festgehalten im **Abenteuerbuch** ([Abenteuer](abenteuer.md)).

## Gesundheit

- Krankheiten, Parasiten, Verletzungen (aus Kampf und Ausflug), Erschöpfung durch Übertraining.
- Die Tierärztin heilt und beugt vor. Ein verletzter Drache trägt im Stall einen sichtbaren Verband.
- **Kein Tod durch Krankheit oder Verletzung.** Schwere Fälle kosten Zeit (Wochen der Schonung) und können bleibende kleine Abzüge hinterlassen, etwa eine Narbe in der Schau.
- Inzuchtdepression wirkt weiterhin über Konstitution und Symmetrie ([Genetik](genetik.md#inzucht)).
- **Leichte Blessur (gebaut, [ADR 0028](../entscheidungen/0028-kampf-baenderkampf.md); Zahlen vorläufig):** Nach einer klaren Niederlage im Bänderkampf der Liga holt sich ein Drache selten eine Blessur – häufiger bei größerem Rückstand und geringer Konstitution. Im K.-o.-Kampf (Turnier, Abenteuer-Kämpfe) richtet sie sich nach den eigenen Rest-LP: K. o. fast sicher, knapp davor spürbar, sonst keine ([ADR 0037](../entscheidungen/0037-mechanik-entschlackung-vor-1-0.md)). Zahlen und Schonungsdauer (kürzer mit Tierärztin) stehen in `BLESSUR`; die Schonung reicht über mindestens einen Festtag. Geschont heißt: kein Start, kein Training, kein Technik-Üben, kein Übungslauf, keine Expedition, keine körperlichen Ausflugs-Proben; pflegen, spielen, ruhige Ausflugswahlen, Verpaarung und Vermittlung gehen weiter (`schonungsGrund`, `einsatzGrund`). Nichts Bleibendes. Lebensbuch, Bericht und Ergebnis nennen sie; in der App trägt der Drache einen Verband (folgt). Dasselbe System nutzen die Kämpfe in Abenteuern; die Tierärztin Hella verkürzt die Schonung.

## Abgeben und Vermitteln

- Weil der Stall klein ist, muss man sich gelegentlich von Drachen trennen. Abgegeben werden kann ein Ei, ein Jungtier oder ein Erwachsener.
- **Vermittlung statt anonymem Verkauf:** Interessenten haben Namen und Profile, zum Beispiel die Postgilde, eine Bauernfamilie, die Gräfin oder ein Rivale.
  - Der Preis hängt vom Interessenten ab.
  - Gut passende Vermittlungen steigern den Ruf.
- **Briefe von früher:** Abgegebene Drachen schreiben bzw. werden in Briefen erwähnt: „Glimmer hat das Herbstrennen in Kaltfurt gewonnen!“ Ihre Erfolge zahlen auf den Zwingernamen ein.

### Halter, Schlupfbriefe und Zuchtbuch

Entschieden in [ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md). Damit wird „jedes Ei zählt“ aus [ADR 0007](../entscheidungen/0007-wenige-drachen-tiefe-bindung.md) eingelöst: Bisher verschwanden fast alle Eier ungesehen. Startwerte im Langzeit-Slice:

- **Halter:** acht bis zehn benannte Halter mit kurzem Profil. Sie nehmen die Eier, die der Spieler nicht selbst ausbrütet, und Jungtiere, die er aus der [Kinderstube](aufzucht.md#kinderstube) vermittelt.
- **Schlupfbrief:** Ein abgegebenes Ei brütet beim Halter zwei Wochen mit der normalen Schlupfchance. Danach kommt ein Brief mit dem Bild des Schlüpflings. Der Halter gibt den Rufnamen, der Zwingername bleibt. Der Erlös für das Ei bleibt wie bisher.
- **Nachzucht bei Haltern** altert und nimmt Abschied wie eigene Drachen. Sie braucht keine Pflege. Tiere bei Haltern werden nicht untereinander verpaart, und Halter-Weibchen legen nicht für den Spieler.
- **Zuchtbuch mit zwölf Plätzen:** Tiere aus eigener Zucht, die bei Haltern leben, kann der Spieler eintragen.
  - Eingetragene Tiere zählen für [Farbschlag und Rasse](arten-und-hybride.md#von-der-kreuzung-zur-rasse). Ihre Halter schreiben ein- bis zweimal im Jahr über Erfolge und Nachwuchs (Ruf +1).
  - Ein Eintrag kostet die Verbandsgebühr (15 Gold je Tier und Jahr). Nicht eingetragene Tiere bleiben beim Schlupfbrief.
  - Ist das Buch voll, löst ein neuer Eintrag einen älteren ab. „Eintragen oder nicht“ wird so zu einer kleinen Entscheidung je Brief.
  - Das Zuchtbuch liegt als Buch mit Porträts und Stammbaum im Kontor. Es ist zum Nachschlagen und Planen da, nicht zum Verwalten, und zeigt die Verwandtschaft deutlich, denn die Inzucht steigt mit dem größeren Durchsatz.
- **Rückdeckung:** Eingetragene, zuchtreife Männchen können gegen eine Deckgebühr (40 Gold) ein Weibchen im eigenen Stall decken, höchstens zweimal je Spieljahr. Das Gelege liegt immer zu Hause.
- **Fremde Deckrüden** ab dem ersten Jahr: Der Deckkatalog des Verbands bietet je Jahreszeit vier bis fünf Rüden aus den Arten des Slice an. Sichtbar sind Aussehen und ein bis zwei Zertifikate; die Deckgebühr liegt je nach Güte bei 80–250 Gold ([Wirtschaft](wirtschaft-und-progression.md#markt)).
- **Vermittlung an einen Halter** (aus der Kinderstube): etwa 80 % des Händlerpreises und Ruf +1. Das Tier bleibt als Nachzucht sichtbar und lässt sich eintragen. Der Verkauf beim Händler bringt den vollen Preis, das Tier verschwindet aber aus der Linie.
- Wie sich die Halter des Slice zu den Interessenten mit eigenen Preisen verhalten, die oben beschrieben sind, legt ADR 0012 nicht fest. Die Interessenten bleiben bis zur Klärung ein Ziel für Phase 5.

## Alter, Abschied und Vermächtnis

| Abschnitt | Alter (Startwerte) | Schwerpunkt |
|---|---|---|
| Blüte | ab einem Jahr bis zum Ende des Leistungsplateaus (`LEBEN.plateauBisJahre`) | Höhepunkt der Leistung, Zucht ab einem Jahr |
| Veteran | ab `LEBEN.veteranAbJahre` | körperlich langsam schwächer, Erfahrung hoch, Veteranenklassen |
| Alt | ab 20–32 Jahren (Gen `LIFE`) | Ruhestand auf der Sonnenwiese (keine Box nötig), Mentor für Techniken |
| Abschied | etwa 28–44 Jahre (verdoppelt am 2026-11-13, siehe [Balancing](../balancing.md#lange-drachenleben-2026-11-13)) | würdevolles Lebensende |

- **Ruhestand:** Alte Drachen liegen auf der Sonnenwiese der Gestütsübersicht. Als Mentoren geben sie Techniken weiter und heben die Bindung der Jungdrachen.
- **Abschied:** Am Ende eines langen Lebens fliegt der Drache ein letztes Mal zur Drachenruh, den Bergen der Legenden. Das ist eine ruhige Szene ohne Drama.
- **Ahnengalerie** (Ort: die [Erinnerungswand im Trophäenzimmer](trophaeenzimmer.md#trophäenzimmer-als-ort)):
  - ein Porträt mit Rahmen nach Titeln (Holz, Silber, Gold) und Plakette
  - das Lebensbuch zum Nachlesen
- **Gestütschronik** ([ADR 0052](../entscheidungen/0052-gestuetschronik.md)): Zum Jahresende kommt eine Doppelseite dazu.
  - links Zahlen des Jahres, Geburten und Abschiede; rechts das Bild des Jahres, Momente und die größten Erfolge
  - frühere Jahre zum Nachblättern; zu finden im Menü, in der Jahreswertung und am Jahresanfang an der Pinnwand
  - Gewichte der Momente und Höchstzahlen: `daten/chronik.ts`
- **Vermächtnis:**
  - Champions geben dauerhaft Ruf und einen Mentor-Bonus an ihre Linie weiter.
  - Die Titel-Ahnenreihe erscheint im Namen („Glutherz, Enkel der Ch. Aschenflamme“).
- **Spielmodus ohne Abschied** (entschieden vom Auftraggeber am 2026-11-25 für **1.0**): Option beim Spielstart und in den Einstellungen, mit der Drachen dauerhaft im Ruhestand bleiben und keinen Abschied nehmen.

## Rivalen mit Gesichtern

- 4–6 benannte Rivalen-Züchter mit Porträt und Persönlichkeit, jeder mit 1–3 Aushängeschild-Drachen.
- Deren Drachen altern ebenfalls und haben eigene Laufbahnen.
- Man trifft sie auf Festplätzen wieder, sie schreiben Briefe (Glückwünsche, Sticheleien, Angebote für Deckdienste) und reagieren auf die Erfolge des Spielers.
- Die Simulation der Rivalen bleibt im Kern-1.0 einfach: Ihre Linien „driften“ über Tabellenwerte ([Wirtschaft](wirtschaft-und-progression.md#rivalen)). Ihre Aushängeschilder sind aber echte, vollständig erzeugte Drachen.
- **Umgesetzt (2026-11-17, [ADR 0027](../entscheidungen/0027-rivalen-mit-gesichtern.md), Einzelheiten vorläufig):** fünf Züchter, je ein Aushängeschild zur Zeit. Es ist abgeleitet aus Weltsamen, Gestüt und Spieljahr (nichts im Spielstand): vier Jahre Laufbahn – im ersten Jahr jung und eine Liga tiefer, dann auf der Höhe, im letzten Jahr der Abschied –, danach folgt ein Nachkomme aus derselben Linie, dessen Partner dem Ideal etwas näher steht. Altern zeigt sich nur in Erzählung und Aussehen, nie in der Stärke. Briefe: Glückwunsch, Stichelei, Abschied, Vorstellung des Nachfolgers, je im Ton des Züchters. Deckdienst-Angebote der Rivalen folgen erst mit dem Markt.

## Besuch auf dem Gestüt

Ein- bis zweimal im Spieljahr kündigt sich ein Gast an und möchte einen bestimmten Drachen sehen ([ADR 0054](../entscheidungen/0054-besuch-auf-dem-gestuet.md)): die Kinder aus dem Dorf oder ein Züchter, dem das Gestüt schon begegnet ist. Wer dem Gestüt nähersteht, kommt öfter. Gewünscht wird nur, was gerade ein anwesender Drache erfüllt, etwa eine Farbe, ein sanftes Wesen, ein Jungtier oder ein Sieger.

Der Spieler zeigt einen passenden Drachen. Das stärkt die Bindung, bei einem Züchter auch das Verhältnis, und steht im Lebensbuch. Absagen und Verpassen haben keine Folgen, „Weiter“ hält für einen Besuch nicht an. Er kommt als Brief und hängt bis zum Ende der Frist an der Pinnwand. Zahlen, Gäste und Texte: `daten/besuch.ts`.

## Was im Kern neu gebraucht wird

Für die Umsetzung in `packages/kern/src/spiel`:

- je Drache: Bindung, Stimmung, Eigenheiten (mit Aufgedeckt-Status), Vorlieben, Erfahrung je Disziplin, Techniken, Hort, Lebensbuch, Verletzungen
- je Jahreszeit: Vorhaben, besondere Tage (Ausflüge, Technik üben)
- je Gestüt: Sonnenwiese, Ahnengalerie, Vermittlungen, Briefe, Kinderstube, Zuchtbuch
- in der Welt: Halter mit ihrer Nachzucht ([ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md))
