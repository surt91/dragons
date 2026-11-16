# Drachenleben und Abenteuer

Bindung, Techniken, Halter, Lebenslauf und Abschied, Ausflüge und die Vorbereitung der Abenteuer, Trophäen. Konzept: [Drachenleben](../systeme/drachenleben.md), [Abenteuer](../systeme/abenteuer.md), [Trophäenzimmer](../systeme/trophaeenzimmer.md). Regeln und Status: [README](README.md).

## Bindung, Halter und Lebenslauf

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Tiere bei Haltern entwickeln ihre Attribute nicht weiter; es gibt kein Zurückholen, und verabschiedete Halter-Tiere kommen nicht in die Ahnengalerie | Kern-Bericht Block 2 | beobachten | – |
| „Höchstens vier aktive Techniken“ zählt begonnene mit; Reiten verlangt „Verbunden“, ein erwachsenes Tier und Flugfähigkeit | Kern-Bericht Block 3 | beobachten | – |
| Drachen, die beim Laden eines alten Spielstands schon „Verbunden“ sind, bekommen keinen nachträglichen Bindungsmoment | Kern-Bericht Block 3 | beobachten | – |
| Gründer sind nach etwa neun Wochen „Verbunden“, weil ihre Startbindung (30–42) im Code steht | Zahlen-Abstimmung | beobachten | umgesetzt (510a425, ba9f817); Startbindung 20–22 in den Daten; „Verbunden“ nach 13–14 Wochen, das Seelenband nach etwa 65 Wochen und nur in 8 von 12 Läufen |
| Lange Drachenleben: Abschiede werden selten (in 30 Jahren höchstens die Gründer); Veteranen bleiben bis zum 16. Jahr im Wettbewerb | Auftraggeber 2026-11-13, Langzeit-Probe | beobachten | im Spieltest prüfen, ob der Abschied als Moment noch vorkommt und ob Nachzucht gegen alte Champions lohnt |

## Trophäen

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Trophäen: Plakette mit der Anzahl auf der Bühne sehr klein | Spieltest 2026-11-13 | beobachten | die Truhe für nicht ausgestellte Stücke gibt es seit dem App-Teil des Trophäenzimmers; im Spieltest prüfen, ob man ohne Hinweis versteht, wie man einräumt ([Spieltest-Befunde](../reviews/2026-11-13-spieltest-befunde.md#trophäen-und-hort)) |
| Besondere Fundstücke: Der Katalog (`BESONDERE_FUNDSTUECKE`) hat nur das Horn eines uralten Wilddrachen, das der Entwurf nennt; keine Szene vergibt es (`AusflugErgebnisDef.besonderesFundstueck` ist vorbereitet, aber nirgends gesetzt, daher ohne Test über einen echten Ausflug) | Trophäenzimmer, Kern ([ADR 0023](../entscheidungen/0023-trophaeenzimmer-im-kern.md)) | offen | mit den Schatzsuchen und Expeditionen füllen: je Stück Name, Seltenheit, Beschreibung, Herkunft; dabei einen Test über einen echten Ausflug ergänzen |
| Wandstücke: nur die Urkunde des ersten Meistertitels (`WANDSTUECKE`); Schild und Schwert (Kampf), Dankschreiben des Königs (Aufträge), Zuchterfolg „hohe Standardtreue“ und das Drachenhorn fehlen. Das Horn steht im Entwurf zugleich als Wandstück und als Fundstück für die Vitrine | Trophäenzimmer, Kern | offen | Liste der Wandstücke mit dem Auftraggeber festlegen; klären, ob ein großes Fundstück an die Wand statt in die Vitrine darf |
| Farbschlag dreifach: Er ist eine Urkunde unter den Trophäen (Regal im Kontor), die Erinnerung „Zuchterfolg“ und laut Entwurf möglicher Anlass eines Wandstücks. Im Trophäenzimmer gilt die Urkunde als flach und steht nicht im Pokalschrank, sondern ist der Zuchterfolg | Trophäenzimmer, Kern | offen | abnehmen; das Regal im Kontor ist abgelöst, die Urkunde erscheint nur noch als Zuchterfolg an der Wand; sie bleibt in `trophaeen` (Schlüssel `farbschlag:<id>`) |
| Zuchterfolg „Ahnentafel der Gründertiere“ ist nicht gebaut: Wann sie verdient ist (drei Generationen? ein Enkel der Gründer?), sagt der Entwurf nicht | Trophäenzimmer, Kern | offen | Bedingung festlegen, dann als weitere Art des Zuchterfolgs |
| Briefe an der Wand: Aufhängbar ist heute nur der Halterbrief (`ERINNERUNGSWUERDIGER_BRIEF`); einen Gönnerbrief gibt es noch nicht. Aufbewahrte Briefe fallen nicht aus dem Poststapel, höchstens `ERINNERUNGSWAND.briefeHoechstens` | Trophäenzimmer, Kern | beobachten | bei neuen Briefarten in der Tabelle entscheiden |
| Kontor: Der gemalte Schrank zeigt einen Blick auf den Pokalschrank des Trophäenzimmers (seine ersten acht Stücke, oberstes Fach zuerst); jeder Klick dort führt durch die Tür hinüber. Eingeräumt wird nur im Trophäenzimmer | App-Teil Trophäenzimmer 2026-11-16 | zur Abnahme | Alternative: den Schrank im Kontor beim Neumalen weglassen oder für etwas anderes nutzen; dann `pokal-1…8` und `TROPHAEEN.regalPlaetze` mit entfernen |
| Trophäenzimmer: Reihenfolge der Möbel von links (Tür, Pokalschrank, Wandstück, Vitrine, Erinnerungswand über dem Schubladenschrank, Truhe vorn rechts), Panorama 2600 px, dunkelrote Wand | App-Teil Trophäenzimmer 2026-11-16 | zur Abnahme | vor dem Malen festlegen; die Lage steht nur in `raeume/daten/trophaeenzimmer.ts` (und der Skizze) |
| Ehrenplatz belegt: Die Truhe bietet den Tausch in einem Schritt an, nach einer Rückfrage („… kommt dafür in die Truhe“). Im Schubladenschrank hängt „In Rahmen n“ auch in einen belegten Rahmen und legt das Alte ohne Rückfrage in die Schublade | App-Teil Trophäenzimmer 2026-11-16 | zur Abnahme | Kern-Regel unverändert (zwei Aktionen hintereinander); falls auch der Rahmen eine Rückfrage braucht, wie bei der Truhe |
| Einräumen: Ziehen und Ablegen mit der Maus (HTML-Ziehen, auf Berührung nicht verfügbar), Antippen–Antippen als Rückfall, Tastatur mit Eingabe und Pfeilen über die möglichen Plätze; mögliche Lagen hervorgehoben, Sperrgrund des Kerns unter dem Raster | App-Teil Trophäenzimmer 2026-11-16 | beobachten | im Spieltest prüfen, ob man das Ziehen findet und ob die Tastatur über alle Felder (statt nur über die möglichen) laufen soll |
| Große Ansicht einer Erinnerung: Text aus dem Kern, darunter die letzten drei Siege des Drachen und „Im Zuchtbuch“. Der Entwurf nennt „die größten Erfolge“ | App-Teil Trophäenzimmer 2026-11-16 | zur Abnahme | eine Abfrage „größte Erfolge“ im Kern (Titel, Meisterschaften), wenn die drei letzten Siege nicht reichen |
| Vorführstand `trophaeenzimmer`: Der Katalog hat nur ein Fundstück (kostbar), daher zeigt die Vitrine nicht alle Seltenheitsgrößen; Meistertitel, ein Stück der Königlichen Liga und der Abschied des Drachen mit Gedenktafel sind nachgetragen (`nachgetragen` in `lib/demo.ts`), keine erfundenen Katalogeinträge | App-Teil Trophäenzimmer 2026-11-16 | gewollt | mit neuen Fundstücken im Katalog zeigt der Vorführstand sie von selbst in der Truhe |
| Karte im Kontor (`karte(stand)`, Kern): in der App noch nicht gebaut; die vorhandene Wandkarte im Kontor führt weiter in die Stadt | App-Teil Trophäenzimmer 2026-11-16 | geplant | mit Abenteuerbuch und Schatzsuchen (zweiter Teil von „Abenteuer im vollen Umfang“, `stand.md`): Grundkarte mit Schichten je Ziel und Zustand, Klick → Seite im Abenteuerbuch ([Abenteuer](../systeme/abenteuer.md#karte-im-kontor)) |

## Abenteuer und Lebensbuch

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Gerüchte und Gegenstände sind vorbereitet (`stand.ausfluege.geruechte`, `.gegenstaende`), aber ohne Katalog: `GeruechtId` und `GegenstandId` sind noch `string` | [Abenteuer](../systeme/abenteuer.md#was-der-kern-schon-kann) | offen | mit der Probe-Schatzsuche zu Aufzählungen machen; ein Test prüft dann die IDs in Voraussetzungen |
| Wahlen mit unerfüllten Voraussetzungen (`AusflugSzene.wahl[].moeglich`) zeigt die App noch nicht eigens an; heute hat keine Szene Voraussetzungen | Abenteuer, Kern | offen | mit der Probe-Schatzsuche entscheiden: ausgegraut mit Hinweis oder verborgen |
| Szenen, die vor Version 6 erlebt wurden, haben keine bekannte Wahl (`ErlebteSzene.gewaehlt` leer) | Migration `vonVersion5` | beobachten | – |
| `ErlebteSzene.ersterDrache` ist eine Drachen-ID; das Buch braucht später den Namen | Abenteuer, Kern | beobachten | bei der Archivform für Tiere außerhalb des Gestüts (Code-Review F14) Name und ID erhalten |
| Lebensbuch: „Bestzeit“ und „Höchstnote“ je Disziplin wären ein schöner Nebeneffekt; heute nennt nur der erste Start das Ergebnis | Auftrag 2026-11-15 | offen | aus den Ergebnissen ableiten (nicht speichern), im Steckbrief zeigen |
