# Roadmap

Status: Entwurf

## Phase 0 – Konzept *(abgeschlossen)*

- [x] Ideensammlung und Kernkonzepte
- [x] Grundsatzentscheidungen zu Gen-Sichtbarkeit ([ADR 0001](entscheidungen/0001-genetik-sichtbar-durch-geraete-und-wissenschaftler.md)) und Minispielen ([ADR 0002](entscheidungen/0002-minispiele-leistungskorridor-und-coaches.md))
- [x] Grafikproben aller Stile erstellen ([Galerie](../prototypen/grafikproben/index.html))
- [x] Spikes „Übermalen“ und „Bemalte Teile“ durchführen ([Spikes](../prototypen/spikes/index.html))
- [x] Grafikstil entscheiden → [ADR 0005](entscheidungen/0005-grafik-bemalte-teile.md)
- [x] Technik entscheiden → [ADR 0004](entscheidungen/0004-technik-web-typescript.md)
- [x] Zielplattform: zunächst Browser, nicht-kommerzielles Projekt ([ADR 0004](entscheidungen/0004-technik-web-typescript.md), [ADR 0005](entscheidungen/0005-grafik-bemalte-teile.md))

## Phase 1 – Grafik-Spike *(abgeschlossen)*

Umgesetzt als [Grafikproben](../prototypen/grafikproben/index.html) und [Spikes](../prototypen/spikes/index.html).

- Drachen-Baukasten: parametrischer Drache mit Schiebereglern, zwei Stilvarianten, Zufallsverpaarung.
- Ziel: Stil- und Technikentscheidung absichern.

## Phase 2 – Genetik-Kern (ohne Grafik) *(abgeschlossen)*

Paket `packages/kern` (60 Loci, 67 Tests, Debug-Werkzeug `node packages/kern/werkzeuge/zuechten.ts`), siehe [Umsetzungsstand](systeme/genetik.md#umsetzungsstand-packageskern-2026-11-07). Parallel dazu wird die Darstellung aus den Spikes nach TypeScript übertragen (`packages/darstellung`).

- Genom-Datenmodell, Vererbung mit Rekombination, Mendel- und polygene Gene, Epistasie, Inzuchtkoeffizient.
- Umfangreiche Tests, inklusive statistischer Prüfung der Vererbungsverhältnisse.
- Kleines Debug-Werkzeug zum Verpaaren und Inspizieren.

## Phase 3 – Vertical Slice *(abgeschlossen, Balancing offen)*

App mit Svelte 5 ([ADR 0006](entscheidungen/0006-ui-svelte.md)) in `packages/app`.

Stand 2026-11-07:
- [x] Spielzustand und Regeln im Kern (`packages/kern/src/spiel`)
- [x] Darstellung mit einheitlicher Teilebibliothek für alle fünf Arten
- [x] App-Gerüst, Design-System, Minispiele Ringvorführung und Flugrennen
- [x] App an den Spielzustand anbinden (Seiten, Wochenablauf, Wettbewerbsablauf, Speichern); spielbar mit `npm run -w packages/app dev`
- [ ] Balancing nach den [Befunden des ersten Durchlaufs](balancing.md) – geht in Phase 4 auf

Das erste Anspielen hat zur Neuausrichtung in Phase 4 geführt: weniger Drachen, mehr Drachenleben, Raumansichten statt Tabellen.

Ein kleiner, aber vollständiger Spielausschnitt:

- 3 Arten (Glutdrache, Wyvern, Funkendrache), untereinander kreuzbar – Schau-Spezialist, Renn-Spezialist und Allrounder
- Brut mit Temperatur, Lebensphasen, Fütterung mit 4–5 Futtersorten
- 2 Wettbewerbe: **Schau** und **Rennen**, je mit Minispiel und Coach
- 3–4 Geräte und 1–2 Wissenschaftler
- einfacher Markt (Kaufen, Verkaufen)
- Speichern und Laden
- Barrierefreiheit von Anfang an: Assistenzmodus für Minispiele, Farbgene immer auch mit Namen oder Symbol
- Start-Gestüt mit Lehrgen als Grundlage für das Tutorial

## Phase 4 – Neuausrichtung: wenige Drachen, begehbares Gestüt *(abgeschlossen, Stand 2026-11-11)*

Nach dem ersten Anspielen des Vertical Slice beschlossen ([ADR 0007](entscheidungen/0007-wenige-drachen-tiefe-bindung.md), [ADR 0008](entscheidungen/0008-begehbares-gestuet-raumansichten.md), [ADR 0009](entscheidungen/0009-technik-nach-neuausrichtung.md)). Ziel ist ein **zweiter Vertical Slice**: derselbe Inhalt wie Phase 3, aber mit wenigen Drachen, persönlicher Zuwendung und in Raumansichten spielbar.

Der zweite Vertical Slice ist spielbar. Die noch offenen Bildpunkte unten ruhen, bis der Langzeit-Slice spielbar ist und der Grafikstil entschieden ist ([Raumansichten](oberflaeche/raumansichten.md#bilder-bis-zur-stilentscheidung)). Die Langzeit-Probe über 15 Spieljahre hat danach die [Konzept-Überarbeitung](reviews/2026-11-11-konzept-ueberarbeitung.md) ausgelöst.

- [x] Konzept aktualisieren: [Vision](00-vision.md), [Drachenleben](systeme/drachenleben.md), [Raumansichten](oberflaeche/raumansichten.md), Systemdokumente
- [x] Spike Raumansichten: Übersicht mit Ausbaustufen und Jahreszeiten, Labor und Stall mit dynamischen Requisiten ([Befunde](oberflaeche/raumansichten.md#befunde-aus-dem-spike-2026-11-07))
- Der Slice nutzt nur den klassischen Start; Spielstart-Optionen und Künstler folgen im Kern-1.0.
- [x] Kern (Spielstand-Version 2, API in `packages/kern/src/spiel/README.md`, [Balancing-Probe](balancing.md#balancing-probe-zum-zweiten-vertical-slice-2026-11-07)):
  - neue Zahlen: 3 Boxen, Start mit Paar und Ei, Gelege 1–3, Legepause, Zuchtreife nach einem Jahr, Lebensdauer
  - Gebäude mit Ausbaustufen, Eier lagern, ausbrüten oder abgeben, Schierlampe, Schalenfarbe aus den Genen
  - Bindung in Stufen, Stimmung, Tagewerke
  - Eigenheiten und Vorlieben (erster Katalog mit 13 wirksamen und 3 charmanten Einträgen)
  - Erfahrung je Disziplin, Lebensbuch, Post statt nur Wochenbericht, Sonnenwiese, Abschied, Ahnengalerie, Pokale
- [x] Darstellung: Posen (liegend, schlafend, fressend, fliegend, laufend), Animation (Flügelschlag im Rennen, bereits im Minispiel), Eier mit Schalenfarbe aus den Genen, Porträt-Ausschnitt, Bild-Export mit Bodenpunkt (lokale Aufnahmen: `node packages/app/werkzeuge/demo-aufnehmen.mjs`)
  - noch schwach: angelegte Flügel in kleinen Bildern, schlafender Lindwurm und Himmelsdrache, Hörner beim Fressen, Marmorierung der Eier
- [x] Werkzeug `werkzeuge/raeume/` (aus dem Spike übernehmen: Prompts als Daten, Varianten per Bearbeitung, Nieten-Filter, Kontaktbogen) und Grundausstattung an Bildern:
  - Übersicht (Sommer, Winter), Stall, Bruthaus, Labor, Kontor, Stadt
  - geliefert als Ebenenpaare mit Überlappungsprüfung; noch offen: gemaltes Feuer (Sprite-Blatt), gemaltes Thermometer, Poststapel und Kalender, Boxansichten für Nest und Wiese, zu schmale Boxen im Steinstall
  - Gebäude der Stufen 1–2, Geräte und Wissenschaftler des Slice, Futtertröge
- [x] App (Bühne, Räume als Daten, Editor, Fenster, Wochenbrief; fehlende Raumbilder als Platzhalter, [Aufnahmen](../packages/app/screenshots/)):
  - Bühne (Skalierung, Ebenen, Hotspots, Prioritätsmasken, Panorama, Statuszeile, Mauszeiger), Raumbeschreibungen als Daten, Fenster im 90er-Stil
  - Editor-Modus der Bühne für Anker, Masken und Hotspots
  - die bisherigen Seiten werden Fenster in Räumen ([Umbau](oberflaeche/raumansichten.md#umbau-der-bestehenden-app))
  - Barrierefreiheit: Hotspots hervorheben, Tastatur, Hotspot-Liste

## Langzeit-Slice *(umgesetzt, Spieltest offen)*

Beschlossen nach der [Konzept-Überarbeitung](reviews/2026-11-11-konzept-ueberarbeitung.md#vorschlag-für-die-nächsten-schritte) ([ADR 0011](entscheidungen/0011-zucht-mit-ertrag.md)–[0014](entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md) und die Vorschläge 5–7). Er kommt vor der Breite von Phase 5. Ziel: Zucht hat Durchsatz und Ertrag, die Zeit fließt, und der Lebensbogen eines Drachen wird über viele Spieljahre spielbar. Jeder Schritt hat ein sichtbares Ergebnis. Die Startwerte stehen in den Abschnitten „Umsetzung im Langzeit-Slice“ der ADRs.

- [x] **Fehler und Zahlen im Kern** (Vorschlag 6): Mutation als Ereignis je Ei, Hybrid-Fixierung, Altersabbau der Schau, Ruhestand ohne Trainingsplan ([Genetik](systeme/genetik.md#mutationen-und-atavismen)). Die Langzeit-Probe wird zum festen Werkzeug mit den Messgrößen Schlüpfe je Jahr, Zuchtfortschritt je Generation, Halte und Minispiele je Jahr.
- [x] **ADR 0012 im Kern und in der App:** Schlupfbrief mit Bild, Halter, Auswahl am Ei mit den neuen Geräten Knochenleuchte, Musterlinse und Skelettspiegel, Zuchtbuch im Kontor, Rückdeckung, Deckkatalog, Kinderstube; dazu die Gründer mit intermediärem Lehrgen und die Nachwuchs-Vorschau als Bild am Erbfolge-Abakus (Vorschlag 5)
- [x] **ADR 0011:** Idealstandard für die drei Arten des Slice, Standardtafel, dritte Liga, abgeleitete NPC-Felder, Preisgeld nach Liga, Farbschlag als erste Stufe der Anerkennung
- [x] **ADR 0013 und 0014:** Saisonkalender mit Festtagen, Meisterschaft und Jahreswertung, „Weiter“ bis zum nächsten Halt, Zuwendung je Jahreszeit mit besonderen Tagen, ein selbst geführter Start, Personal und Startaussicht nach ADR 0014
- [x] **Drachenleben als Text** (Vorschlag 7): mindestens zwölf Ausflugsszenen, erste Techniken, Briefe der Halter, Bindungsmomente; mit Platzhalterbild
- [x] **Kurze Texte und Info-Zeichen** ([ADR 0016](entscheidungen/0016-kurze-texte-erklaerungen-bei-bedarf.md), [Texte und Hilfen](oberflaeche/texte-und-hilfen.md)): alle Spieltexte in Kern und App überarbeiten, Erklärungen nur noch hinter dem Info-Zeichen, Handbuch im Kontor
- [ ] **Spieltest durch den Auftraggeber** (erste Runde am 2026-11-13, [Befunde](reviews/2026-11-13-spieltest-befunde.md); offen bleiben die Zeit je Spieljahr und die Fragen zu Texten und Ruf; [Anleitung und Fragen](spieltest-langzeit-slice.md); vorbereitete Spielstände für Jahr 3, Jahr 8 und kurz vor einem Abschied liegen bereit): die ersten zwei Stunden, dazu ein vorbereiteter Spielstand im achten Jahr, damit Ruhestand und Abschied spielbar werden. Dabei messen, wie viele echte Stunden ein Drachenleben dauert (entschieden am 2026-11-13: [lange Drachenleben](balancing.md#lange-drachenleben-2026-11-13)).

**Bilder:** Der Feinschliff der Optik ruht, bis der Langzeit-Slice spielbar ist. Neue Inhalte erscheinen im ersten Durchgang mit Platzhalterbild ([Raumansichten](oberflaeche/raumansichten.md#bilder-bis-zur-stilentscheidung)).

## Phase 5 – Kern-1.0

**Umbauten nach Anlass:** Das [Code-Review vom 2026-11-14](reviews/2026-11-14-code-review.md) hält den Code für tragfähig und nennt wenige Umbauten. Jeder wird zusammen mit dem Feature umgesetzt, das ihn braucht, nicht vorher; die Stellen sind unten vermerkt. Vor dem Abschluss eines größeren Features prüft der Agent `wartbarkeit` die Änderung.

Der verbindliche Mindestumfang eines vollständigen Spiels. Alles andere kommt erst danach. Was der Langzeit-Slice vorzieht (Schlupfbriefe, Zuchtbuch, Rückdeckung, fremde Deckdienste, Kinderstube, dritte Liga, erste Ausflüge und Techniken als Text, Farbschlag), steht hier nicht mehr.

- 4 Arten: Glutdrache, Wyvern, Funkendrache, Lindwurm (mit verdeckten Flügelanlagen); Idealstandard auch für den Lindwurm
  - Stand 2026-11-15 ([ADR 0017](entscheidungen/0017-lindwurm-als-vierte-art.md)): im Kern spielbar mit Idealstandard, Artklasse, Händler und Deckkatalog ab Ruf 25, verdeckten Flügeln am Skelettspiegel; Vorarbeit F4 erledigt. In der App sichtbar: Standardtafel, Händlerin und Händlerhof, Deckkatalog, Artklasse am Anschlagbrett, verdeckte Flügel und Stummelflügel an Ei und Steckbrief, Kapitel „Die Arten“ im Handbuch, Vorführstand `?demo=lindwurm`. Im Kern seit dem Nachtrag zu ADR 0017 auch das Bodenrennen als Rennklasse für Flugunfähige, Hybridnamen (Kriechwyvern) und verdeckte Anlagen in Steckbrief, Prognose und Vorschau. Seitdem auch in der App: Flug- und Bodenrennen auf einem Plakat, Minispiel über den Felspfad, Bodentechniken, Gastgestüte im Ergebnis, Hybridname und Mischung getrennt, verdeckte Gene aus dem Kern; der Vorführstand läuft das Bodenrennen. Offen: Felsengrund und eigenes Bild nach 1.0, Spieltest des Bodenrennens ([Beobachtungen](beobachtungen/wettbewerbe.md#lindwurm-und-bodenrennen))
  - Vorarbeit im Code ([Code-Review](reviews/2026-11-14-code-review.md#was-vor-einem-bestimmten-feature-getan-werden-sollte), F4–F6): eine Liste der spielbaren Arten mit vollständigen Tabellen statt stillem Rückfall auf den Funkendrachen; die beiden großen Funktionen der Darstellung entlang ihrer Abschnitte teilen (mit dem Kiefergelenk begonnen: Kopf und Grenzen aus `planAus`); die Skripte für die Drachenteile aus dem Spike nach `werkzeuge/teile/` holen (Kiefergelenk erledigt; Papierstil und geschlossenes Auge folgen)
  - Himmelsdrache als fünfte Art vorgezogen (Entscheidung des Auftraggebers 2026-11-17, [ADR 0029](entscheidungen/0029-himmelsdrache-als-fuenfte-art.md)): selten ab Ruf 40, Idealstandard mit dem Merkmal Schillern, Artklasse mit Gastgestüten von der Wolkenterrasse, Flugrennen ohne Flügel, Zwinger Kaltfurt züchtet ihn; in der App mit Vorführstand `?demo=himmelsdrache`. Offen: Wolkenterrasse als Habitat nach 1.0, Einträge für den Kampf beim Zusammenführen
- 4 Disziplinen: Schau, Rennen, Zielschießen und als letzte Disziplin der Kampf (rundenbasierte Kommandos); Trainingsplatz mit Anlagen; weitere Techniken
  - Jugend- und Veteranenklassen sind kein Teil von 1.0 mehr, sondern nur noch eine Idee (vom Auftraggeber entschieden, 2026-11-17: „das würde zu komplex werden“).
  - **Trainingsplatz und Meistertechniken** ([ADR 0022](entscheidungen/0022-trainingsplatz-und-meistertechniken.md)), Stand 2026-11-15: im Kern umgesetzt (Anlagen, Übungslauf als Abfrage, Lehrauftrag, vier Meistertechniken, Mentor); App und Bilder folgen. **Zurückgestellt:** Jugend- und Veteranenklassen (vorher neu durchdenken), Personalhaus, Können und Eigenheiten der Coaches.
  - **Kiefergelenk** (entschieden am 2026-11-15 nach dem [Spike](../prototypen/spikes/kiefergelenk/README.md)), Stand 2026-11-15: umgesetzt für alle fünf Kopfformen – Kopf in Stücken (Oberkopf, Unterkiefer, Kehle, Maulinneres mit und ohne Zähne) im Renderer (`kieferWinkel`) und als Glied der Gliederfigur; Fressen mit offenem Maul (auch das Standbild und die Boxtür), Gähnen als gelegentliche Ruhebewegung im Raum, Feuerspucken mit einer Flamme aus Papierzungen für das Zielschießen. Werkzeuge in `werkzeuge/teile/` ([README](../werkzeuge/teile/README.md)). Offen: Barthaar des Himmelsdrachen, Feuer im Flug ([Beobachtungen](beobachtungen/drachen-darstellung.md))
  - **Zielschießen** ([ADR 0018](entscheidungen/0018-zielschiessen.md)), Stand 2026-11-15: im Kern spielbar – je Festtag und Liga ein Zielschießen auf wechselnden Zielbahnen, ohne Klassen, Schießmeister, Training, drei Techniken, Jahreswertung, Abfrage fürs Minispiel (`zielschiessAufgabe`). In der App umgesetzt: drittes Plakat am Anschlagbrett, Minispiel auf drei Zielbahnen mit Feuer speiendem Drachen ([Wettbewerbe](systeme/wettbewerbe.md#zielschießen)), Techniken, Jahreswertung, Pokal, Personal, Training, Katalog, Vorführstand `zielschiessen`. Offen: gemalter Pokal und Aushang (bis dahin gezeichnet), Spieltest des Minispiels und eine Eigenheit fürs Zielschießen ([Beobachtungen](beobachtungen/wettbewerbe.md#zielschießen))
  - Vorarbeit im Code ([Code-Review](reviews/2026-11-14-code-review.md#was-vor-einem-bestimmten-feature-getan-werden-sollte), F1–F3, F12): F1 und F2 erledigt (Disziplin als Tabelle, `wettbewerb.ts` geteilt, Erfahrung je Disziplin beim Laden aufgefüllt); vor dem Kampf den Zwischenstand eines Starts entwerfen; F12 mit dem Zielschießen erledigt (Minispiele, Entwicklerseite und Editor werden nachgeladen; die Vorführstände noch nicht)
  - **Kampf** ([ADR 0028](entscheidungen/0028-kampf-baenderkampf.md)), Stand 2026-11-17: im Kern gebaut (Zweig `kampf-kern`) – Bänderkampf mit Ansage, Finte und Kraftvorrat, Tafel der Auflösung, Bezugspiloten, Einzelkampf gegen einen Losgegner an jedem Festtag (je Gestüt ein Kämpfer), Wertung Sieg vor Punkten, Ringregeln, Kampfring, Arenameister, drei Übungstechniken und das Ruhige Auge, Übungskampf, leichte Blessur mit Schonung, Glutgrund als Rivale im Kampf. In der App nur Platzhalter (der Kampf wird mit dem Assistenzmodus ausgetragen). Offen: App, Darstellung, Bilder ([Arbeitslisten](beobachtungen/wettbewerbe.md#kampf-arbeitslisten-für-die-folgezweige)), Turnierbaum der Meisterschaft, Abnahme der vorläufigen Wahlen
  - Umbau F7 (Schauklasse als strukturiertes Feld, Titel strukturiert speichern): Der Anlass Jugend- und Veteranenklassen ist entfallen; nötig erst, wenn ein anderes Feature ihn braucht (etwa Klassen für Schlag und Rasse).
- Drachenleben: vollständiger Katalog der Eigenheiten, Hort, Ausflüge mit Bildern (sobald die Text-Szenen im Spieltest tragen), Gesundheit, Ruhestand, Abschied und Ahnengalerie
  - Zuschnitt für 1.0 (vom Auftraggeber entschieden, 2026-11-17): Eigenheiten auf etwa 24 (darunter je eine für Zielschießen und Kampf, nur solche ohne neues System); Hort als sichtbare Andenken in der Box in drei Größen, ohne Regeln; Abschied als ruhige Szene mit Bild (samt Option „Ohne Abschied“ beim Start/in den Einstellungen, entschieden 2026-11-25); je ein Bild für die Ausflugsziele; die Tierärztin verkürzt die Schonung nach einer Blessur. Ein Krankheitssystem hat er nicht gewählt. Die Ahnengalerie als eigenes Gebäude entfällt; die Erinnerungswand übernimmt ihre Rolle.
- **Abenteuer** ([Entwurf](systeme/abenteuer.md)), nach dem Kampf, im vollen Umfang (entschieden 2026-11-15): Abenteuerbuch mit Gerüchten; zwei bis drei Schatzsuchen und ein langes Abenteuer; Minispiel „Karte lesen“; Proben in Szenen; Expeditionen mit Planung und „Brief von unterwegs“; Karte im Kontor, die sich füllt; **Trophäenzimmer** ([Entwurf](systeme/trophaeenzimmer.md)) als eigener Raum hinter einer Tür im Kontor (Pokalschrank und Vitrine frei eingeräumt, Truhe, Wandstücke, Erinnerungswand mit Gedenktafeln; wächst mit dem Kontor); **Werkbank** im Labor (Labor als Panorama, zwei bis drei Rezepte)
  - Zuschnitt für 1.0 (vom Auftraggeber entschieden, 2026-11-17): das lange Abenteuer als eigene, abgeschlossene Geschichte um das Horn des uralten Wilddrachen; dazu mehrere kurze und mittellange Abenteuer; **jede Szene bekommt ein eigenes Bild** („damit man sieht wo man gerade ist“); der Skelettdrache wird als Konzept ausgearbeitet, Aspekte davon kommen in die mittellangen Abenteuer, und die ersten Phylakterien sind in 1.0 schon zu finden und auszustellen, sodass die Queste nach 1.0 fortgesetzt werden kann. Das Konzept wird ihm vor dem Bau vorgelegt.
  - **Bildmodell für Phase 5** (vom Auftraggeber entschieden, 2026-11-22 nach Direktvergleich; Probebild `ruinen-turm` am 2026-11-23 abgenommen; alle 26 bestehenden Szenen L1 + L2 am 2026-11-24 geliefert; Arbeitsweise 2026-11-24 präzisiert): **Nano Banana** (`image-generator` in Antigravity) für Abenteuer-Szenenbilder im Standardformat 3:2 (L1–L4), Porträts und schwierige Einzelstücke (Pokale, Fundstücke, Bannstücke, Urkunden); **Qwen-Image 2.1 lokal** (ComfyUI) weiter für Panoramen, Kachel-Abschnitte, In-situ-Umbauten und große Batch-Serien. Künftige Bilder erzeugt der Agent direkt (gern mit Experimenten/Vergleichen); ist der Rechenserver für Qwen-Image aus, meldet er sich beim Auftraggeber, statt still auf Nano Banana auszuweichen.
  - Weiter vom Auftraggeber entschieden, 2026-11-17 (Konzept wird ADR 0032): Der Skelettdrache wird als Wächter erzählt, der nicht Abschied nehmen kann und zur Ruhe gebracht wird; das Horn-Abenteuer läuft über zwei Ausflugstage mit Folgeszenen am selben Tag; eine vom Wesen oder den Werten geöffnete Wahl erscheint nur, wenn sie offen ist, und das Abenteuerbuch vermerkt danach, dass es einen anderen Weg gegeben hätte; die Bannstücke stehen in einer eigenen Nische des Trophäenzimmers; der eigene Drache steht als Figur vor der Kulisse des Szenenbilds (nach Probebild); die Kampfprobe kommt in 1.0 mit dem Abenteuer am Steinkreis.
  - Dazu (vom Auftraggeber entschieden, 2026-11-17): Der Hinweis auf einen anderen Weg steht im Abenteuerbuch als Anmerkung des Buchautors, als Vermutung formuliert („Ich nehme an, dass ein starker Drache auch …“). Bei einem Weg, den der Drache geöffnet hat, darf eine Anmerkung stehen, weshalb genau das möglich war. Noch im Zweig `abenteuer-kern` umzusetzen und im ADR nachzutragen.
  - Stand 2026-11-15: Kern vorbereitet – erlebte Szenen dauerhaft (`stand.ausfluege`), Voraussetzungen und Abschluss an Szenen und Wahlen als Daten, Spielstand-Version 6; Ausflüge geben auch Erfahrung im Zielschießen
  - Stand 2026-11-16 ([ADR 0024](entscheidungen/0024-schatzsuchen-proben-abenteuerbuch.md)): Teil 2 im Kern – vier Schatzsuchen als Daten (vorläufig), Gerüchte und Gegenstände mit Händlerware, Proben in Szenen (kurze Fassungen von Rennen und Zielschießen, abwählbar), „Karte lesen“ als Logik, Abenteuerbuch und Karte im Kontor als Abfragen; App folgt. Nicht gebaut: das lange Abenteuer.
  - Nach Spieltest 2 (vom Auftraggeber entschieden, 2026-11-17, [Befunde](reviews/2026-11-17-spieltest-2-befunde.md) Nr. 31): Einem Gerücht geht man gezielt nach – beim Planen des Ausflugs am Drachen steht beim Ziel „Gerücht nachgehen“ (bei mehreren mit Auswahl) und führt sicher zur passenden Szene. Dazu mehr Abenteuer mit mehr als einer Szene.
  - [Abenteuer-Katalog](systeme/abenteuer-katalog.md) *(entschieden vom Auftraggeber, 2026-11-25)*: Alle neun Abenteuer (sechs mittellange mit je drei Stationen und drei kurze Ketten mit je zwei Szenen, inkl. E1–E4, Ich-Form, sieben Beinamen und dem Hufeisen als Gestüts-Glücksbringer) kommen nach L4 als Lieferung **L5** (34 Szenenbilder + 2 Proben-Kulissen) mit **neun eigenen kurzen Gerücht-Szenen** in 1.0; Abenteuer-Stationen erscheinen künftig nur noch über „Gerücht nachgehen“. Noch offen aus den Entscheidungen vom 2026-11-25: Kundschafterin Merle als einstellbares Personal mit Gehalt ([ADR 0025](entscheidungen/0025-werkbank-und-expeditionen.md)) sowie Wilddrachenhorn und passende Trophäen flexibel als Wandstück/Podest/Vitrine ([ADR 0026](entscheidungen/0026-trophaeenzimmer-abschnitte-ehrenplaetze.md)). Nichts aus dem Katalog ist gebaut.
- **Angestellte werden besser** (vom Auftraggeber entschieden, 2026-11-17, [Befunde](reviews/2026-11-17-spieltest-2-befunde.md) Nr. 32): mit Erfahrung aus Starts und Lehraufträgen, langsam bis zu einer Obergrenze je Person, und durch Fortbildung gegen Gold (der Angestellte fehlt einige Wochen). Bessere Leute zum Einstellen bleiben.
  - Stand 2026-11-22: in Kern und App umgesetzt (`PERSONAL_ENTWICKLUNG`, `FORTBILDUNG`, `maxStufe`, Pinnwand-Eintrag `fortbildung`, `PersonFenster`, `GesindeFenster`; Zahlen vorläufig zur Abnahme in [Spielgefühl und Balancing](beobachtungen/spielgefuehl-und-balancing.md)).
- Rivalen mit Gesichtern (4–6 Züchter mit Aushängeschild-Drachen; ihre Linien „driften“ über Tabellenwerte)
  - Vorarbeit im Code ([Code-Review](reviews/2026-11-14-code-review.md#was-vor-einem-bestimmten-feature-getan-werden-sollte), F14): Archivform für Tiere außerhalb des Gestüts, Größe des Spielstands je Jahr in der Langzeit-Probe mitmessen
- Vermittlung mit Interessenten über die Halter des Langzeit-Slice hinaus; Expeditionen als Händler für Wildfänge
- Markt in der Stadt, Aufträge (inkl. Gebrauchskreuzungen); Deckdienste über den Deckkatalog des Langzeit-Slice hinaus: eigene Champions decken gegen Gebühr, Champions der Rivalen mit Limits und Beziehungswert
  - Zuschnitt für 1.0 (vom Auftraggeber entschieden, 2026-11-17): **Lieferaufträge** (ein Kunde wünscht einen Drachen mit bestimmten Merkmalen bis zu einer Frist; keine Leistungsaufträge), Lohn als Mischung aus mäßigem Gold, Ruf, gelegentlichem Andenken für das Trophäenzimmer und seltenem Zuchtmaterial (Ei, Deckrecht, seltener Gegenstand); **Deckgebühren als Anfragen per Brief** (annehmen heißt: der Drache ist eine Woche weg); Umfang klein: höchstens ein bis zwei offene Aufträge zugleich, kein neuer Raum, alles über Post und Pinnwand. Ein eigener Markt in der Stadt ist damit kein Teil von 1.0.
- alle Gebäude in drei sichtbaren Ausbaustufen, Jahreszeiten in der Übersicht; Trainingsplatz in Frühling und Herbst sowie Unterstand auf der Sonnenwiese *(entschieden vom Auftraggeber am 2026-11-25 für 1.0)*
  - Vor neuen Requisiten ([Code-Review](reviews/2026-11-14-code-review.md#was-vor-einem-bestimmten-feature-getan-werden-sollte), F10): Aufträge der Requisiten-Pipeline als Daten (F8 und F9, Fenster-Registrierung und Navigation in der Raumdefinition, sind umgesetzt)
- vollständiges Labor (Geräte und Wissenschaftler), Schlag und Rasse als weitere Stufen der Anerkennung mit eigenen Schauklassen, Mutationen, Codex
  - Zuschnitt des Labors für 1.0 (vom Auftraggeber entschieden, 2026-11-17): zehn Geräte (neu Elementar-Resonator und Gemütspendel), vier Fachleute (neu Farbkundler und Anatomin), Codex als Sammelbuch. Die übrigen Geräte und Fachleute nach 1.0.
  - **Schlag und Rasse kommen ganz nach 1.0** (vom Auftraggeber entschieden, 2026-11-17). Für später festgehalten ist seine Richtung: eine Zuchtschau im Herbst als eigene Veranstaltung, ein Schlag als reinerbige Linie (mindestens zwei sichtbare Merkmale), ein eigenes Ideal je Schlag, das die festgelegten Merkmale im Ideal der Art ersetzt. Der Umbau F7 ist damit vor 1.0 nicht nötig.
  - Vor Schlag und Rasse ([Code-Review](reviews/2026-11-14-code-review.md#was-vor-einem-bestimmten-feature-getan-werden-sollte), F7): entscheiden, wie der Festkalender Klassen anbietet, die vom Spieler abhängen
- Spielstart mit Gründungsurkunde, Schwierigkeitsgraden, Startdrachen-Wahl und Gründerwerkstatt mit Punktesystem ([Spielstart](systeme/spielstart.md))
  - Stand 2026-11-17 ([ADR 0031](entscheidungen/0031-spielstart-gruendung-werkstatt-markt.md)): gebaut in Kern und App – „Gestüt gründen“ mit Urkunde und Wappen, Gründungsmarkt, Gründerwerkstatt mit berechneten Punkten, drei Voreinstellungen (Schwer 0, Normal 25, Sandbox ohne Grenze; vorläufig). Offen: ob die Voreinstellungen auch Startgold, Preise und Gegner verstellen (Vorlage beim Auftraggeber), Markt mit Paaren und Ei, Vorlagen teilen, Quelle „Gründung“ im Zuchtnotizbuch
  - Vor den Schwierigkeitsgraden ([Code-Review](reviews/2026-11-14-code-review.md#was-vor-einem-bestimmten-feature-getan-werden-sollte), F13): wenige Stellschrauben über einen Zugriff lesen, der den Stand kennt. Umgesetzt 2026-11-16: Startgold, Preise, Gegnerniveau und Führungsdeckel der Gegner laufen über `stellwerte(stand)` (Kern-README, „Stellwerte“); die Grade sind seit ADR 0031 die drei Voreinstellungen; ihre Faktoren hat der Auftraggeber am 2026-11-17 entschieden (Schwer verstellt auch das Spiel, ADR 0031)
- optionaler Künstler mit eigenem ComfyUI-Server, Grundumfang: Porträts, veredelte Ansichten, Umdekorieren ([Künstler](systeme/kuenstler.md))
  - Zuschnitt für 1.0 (vom Auftraggeber entschieden, 2026-11-17): die Malerin mit Atelier und **Porträts**; veredelte Ansichten und Umdekorieren nach 1.0. Das Atelier ist immer da, aber verschlossen, solange kein Bildserver eingerichtet ist: An der Tür hängt ein Schild, die Malerin sei verreist; ein Klick darauf öffnet die Einrichtung des Servers. Das Wappen ändert nur die Malerin, auch wenn es technisch keinen Server braucht („finde ich das thematisch besser“).

## Phase 6 – Feinschliff und Veröffentlichung

- [x] Balancing, Sound (Raumklang, Klickgeräusche), Animationen *(umgesetzt 2026-11-28: Phase-6-Balancing-Runde, WebAudio-Klangsystem `klang.ts`, Papiertheater-Animationen für Fenster, Meldungen, Tutorial-Karte und brütende Eier – alle unter Achtung von `bewegungReduziert`)*
- **Befunde aus dem Spieltest vom 2026-11-13** ([Dokument](reviews/2026-11-13-spieltest-befunde.md)), alle bis 1.0:
  - mit dem neuen Stil: Maßstab der Räume, Futterpose und Schlaflider der Drachen, Gegenstände passend zum Raum gezeichnet
  - nach Entscheidung des Auftraggebers: Bautisch statt Hammerschilder, Trophäen mit eigenen Formen, Stapeln und Auswahl, Kinderstube als eigener Bereich, Briefkasten statt Briefsymbol
- [x] **Optionales Tutorial:** ein Lehrjahr, das durch alle wichtigen Funktionen führt, beim Spielstart wählbar und jederzeit abschaltbar ([Texte und Hilfen](oberflaeche/texte-und-hilfen.md#tutorial-geplant-für-10)) *(umgesetzt 2026-11-28: `tutorial.ts`, `tutorial.svelte.ts`, `TutorialLeiste.svelte`, Ziel-Hervorhebung auf der Bühne, Wahl in `GruendenFenster` und `MenueFenster`)*
  - Vorarbeit im Code ([Code-Review](reviews/2026-11-14-code-review.md#was-vor-einem-bestimmten-feature-getan-werden-sollte), F11): Durchspieltest als eigener Job in der Pipeline, `data-…`-Haken für Testziele; das Tutorial nutzt dieselben Haken. Stand 2026-11-15: Haken für Raum, Fenster, Woche, Bereitschaft der Bühne und Leiste, fester Seed, Job eingerichtet (erster Lauf auf GitHub steht aus); offen sind Haken für Ziele innerhalb der Fenster (Plakate, Plan, Ausflug)
- **Eigener Grafikstil für 1.0:** Der jetzige Stil wirkt generisch und vermittelt den „KI-generiert“-Eindruck. Vor 1.0 einen unverwechselbaren Stil finden, Kandidaten:
  - „voll in den 90ern“ (passend zu den Fenstern im 90er-Stil)
  - Pergament-Skizzen wie aus alten Büchern, kunstvoll gezeichnet – Renaissance-Stil (Bestiarien, Studienblätter) oder mittelalterlich (Buchmalerei)
  - Prüfen, ob mehrere Stile gleichzeitig wählbar ausgeliefert werden können (Teilebibliothek und Raumbilder je Stil)
  - Stand 2026-11-11: Probebilder und Konzepte zu acht Kandidaten liegen vor ([Stil-Kandidaten](grafik/stil-kandidaten.md), [Galerie](../prototypen/stilproben/index.html)); der Auftraggeber hat das **Papiertheater in kolorierter Federzeichnung** gewählt, ohne Schnittkante und mit leichtem Schatten ([ADR 0015](entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md)); ein Spike zeigt den Drachen als bewegte Gliederfigur ([Papierdrache](../prototypen/spikes/papierdrache/README.md)). Die Papier-Einfärbung des Renderers liegt als Option vor (Lasur über der Federzeichnung). Stand 2026-11-13: Die Gliederfigur liegt als Modul in der Darstellung (`packages/darstellung/src/figur/`), die App nutzt sie noch nicht. Fliegen ist als zweite Figur aus der Flugpose gelöst. Nächste Schritte stehen als Arbeitspakete mit Abnahmekriterien in der [Umsetzung](grafik/papiertheater-umsetzung.md)
  - Stand 2026-11-14: Die Umsetzung steht kurz vor dem Abschluss ([Umsetzung](grafik/papiertheater-umsetzung.md)): Teile im Papierstil, alle Drachen als Papierfiguren, alle Räume, Gebäude, Requisiten, Figuren und Porträts im Stil, die Oberfläche „Zuchtbuch“ mit Bühne ohne Beschnitt. Offen sind zwei Auflagen (Daumenregister mit Symbolen, gepflegter Graskranz), die Abschlussfotos (lokal mit `aufnehmen.sh`, nicht im Repository) und die Rückfrage zur alten Fassung (`gemalt`); als eigenes Paket danach folgt das Kiefergelenk der Drachenköpfe
  - Die Stilentscheidung fällt, bevor weitere Raumbilder entstehen, also schon vor den Bildern für Phase 5. Sonst wird jedes Bild zweimal bezahlt ([Konzept-Überarbeitung](reviews/2026-11-11-konzept-ueberarbeitung.md#hinterfragte-grundsatzentscheidungen)).
- [x] **Gezielte Nacharbeit einzelner Bestandsbilder mit Nano Banana** *(entschieden & geliefert 2026-11-28: alle 21 Bilder aus Prio 1–3 verarbeitet, freigestellt, ins Manifest eingetragen und gemalte 16:9-Minispiel-Kulissen in Schau, Bodenrennen, Kampf, Schlucht- und Ranken-Probe eingebunden)*:
  - *Priorität 1 – auffällige Einzelstücke & kleine Illustrationen* (siehe [Räume und Bilder](beobachtungen/raeume-und-bilder.md)): Kampf-Pokal (`trophaee-kampf-*`, zu breit/niedrig im Fach), Verband (`stall/verband`, liest sich als Geschenkband), Erinnerung „Brief“ (`erinnerung-brief`, Pseudo-Handschrift), Rivalen-Siegel (`siegel-*`, glänzender/schwerer schattiert als rot/gold, Silberquell kontrastarm); optional Wandkarte (`kontor/karte`).
  - *Priorität 2 – Porträts (`portraets/`):* zuerst die dokumentierten Stil-/Ton-Ausreißer (Arenameister Bruno, Schießmeister Konrad, Schreiberin, Kaltfurt, Silberquell), optional später Vereinheitlichung der gesamten 18er-Serie.
  - *Priorität 3 – Minispiel-Kulissen (optional):* gemalte 16:9-Papiertheater-Kulissen für Ringvorführung, Bodenrennen, Kampf und die kurzen Proben („Durch die Schlucht“, „Ranken wegbrennen“) statt prozeduralem Canvas (braucht vorher einen kleinen App-Umbau für gemalte Kulissen).
  - *Bewusst **nicht** neu mit Nano Banana (bleibt Qwen-Image 2.1 lokal):* alle Raum-Panoramen und Jahreszeiten (`hof`, `stall`, `bruthaus`, `labor`, `kontor`, `trainingsplatz`, `stadt`, `haendlerhof`, `box`), Kachel-/Abschnitt-Räume (`trophaeenzimmer`, `labor/werkecke`), In-situ-Requisiten/Gebäude-Sprites sowie Drachen-Einzelteile (`packages/darstellung/src/teile/`).
- [ ] **Spielstand-Export & -Import** *(Wunsch des Auftraggebers 2026-11-29, vor 1.0)*: Ein einfacher JSON-Export/-Import existiert bereits im Menü (`M` → Reiter „Spielstand“: „Als Datei speichern“ / „Aus Datei laden …“). Vor 1.0 abrunden: Vollpaket (Spielstand + lokale Atelier-Bilder, Porträts & generiertes Wappen/Siegel in einer Datei, rückwärtskompatibel zu alten JSONs), prominenter auffindbar (auch im Spielstände-/Einstiegsfenster) sowie Vorschau und Sicherheitsabfrage vor dem Überschreiben.
- [ ] **Platzhalter-Vollprüfung vor 1.0** *(Wunsch des Auftraggebers 2026-11-29)*: Alle verbliebenen Platzhalter im Spiel finden und ersetzen (u. a. die 4 offenen Proben-Kulissen `steinkreis`, `brandung`, `firn`, `gruft` samt Anbindung im Kampf ohne Turnierrichter sowie vollständiger Scan über Manifest, Räume, Fundstücke, Trophäen und UI-Hinweise). *(Stand 2026-12-01: 25 Bilder aus [nano-banana-prompts-1-0.md](grafik/nano-banana-prompts-1-0.md) eingebaut – alle 4 Proben-Kulissen inkl. Kampf ohne Turnierrichter, 3 Zielschießen-Kulissen, 5 Augenhöhe-Figuren inkl. Verena/Lorenz, 3 Hort-Stufen, Erinnerung „Moment“, gemalter Trauerflor, 8 aktualisierte Porträts; verbleibende Qwen-Aufgaben und Spieltest-Korrekturen folgen.)*
- [x] **Gemalte Parallax-Ebenen für das Flugrennen (Qwen-Image 2.1, vor 1.0)** *(umgesetzt 2026-12-01)*: Die bisherigen prozeduralen Sinus-Bergketten in `packages/app/src/minispiele/rennen/zeichnen.ts` wurden durch **4 nahtlos horizontal kachelbare Federaquarell-Ebenen** (`minispiele/flug-himmel.webp`, `flug-berge-fern.webp`, `flug-huegel-mittel.webp`, `flug-wiese-nah.webp`; alle `vorladen: "bedarf"`) mit eigenem Parallax-Tempo und nahtlosem Canvas-Rückfall beim Nachladen ersetzt.
- [ ] **Text- & Figurenstimmen-Audit vor 1.0** *(Wunsch des Auftraggebers 2026-11-29)*: Alle Spieltexte auf Klarheit, Verständlichkeit, passenden Ton (`design/oberflaeche/texte-und-hilfen.md`) und Jargon-Freiheit prüfen (Fachsprache nur, wo sie bewusst zu einem Charakter passt); konsistente, klar voneinander unterscheidbare Stimmen für alle wiederkehrenden Charaktere ausarbeiten und über Briefe, Dialoge, Abenteuer und Hilfetexte durchziehen.
- Veröffentlichung (je nach Projektziel)
  - Stand 2026-11-15: Vorladen in zwei Stufen mit Ladebildschirm für die statische Auslieferung ([ADR 0020](entscheidungen/0020-vorladen-in-zwei-stufen.md)); Nachtrag: Teile nach Bedarf und als verlustfreies WebP, Stufe 1 lädt nur die Teile des Stands (Start auf langsamer Leitung etwa halb so lang)

## Nach 1.0

- weitere Arten (Frost-, Gezeitendrache), Rituale für Fernhybride; der Himmelsdrache ist vorgezogen und spielbar ([ADR 0029](entscheidungen/0029-himmelsdrache-als-fuenfte-art.md))
- Futterproduktion, Habitate als eigene Ausbaustufe, Auktionen, Atavismen
- Ausrüstung (Geschirr, Schauschmuck) sichtbar am Drachen; Ausflugsgegenstände (Laterne, Seil, Sattel …) wirken nur als Schlüssel für Szenen und Wahlen, nie als Leistungsbonus ([Abenteuer](systeme/abenteuer.md))
- Abenteuer, Schatzsuchen, Rezepte der Werkbank und Wandstücke in der Breite; freies Anordnen der Erinnerungswand ([Abenteuer](systeme/abenteuer.md), [Trophäenzimmer](systeme/trophaeenzimmer.md))
- Idee des Auftraggebers (2026-11-17): epische Abenteuer, etwa ein langer Weg gegen einen Skelettdrachen mit sieben Phylakterien und einem Weisen, der es erklärt; als Belohnung ein neuer Abschnitt des Trophäenzimmers ([Abenteuer](systeme/abenteuer.md#ideen-für-später), [Trophäenzimmer](systeme/trophaeenzimmer.md#ideen-für-später); der Raum ist dafür schon aus Abschnitten gebaut, [ADR 0026](entscheidungen/0026-trophaeenzimmer-abschnitte-ehrenplaetze.md))
- weitere Aufträge an den Künstler (Siegerbild, Familienbild, Rassetafel, Postkarten, Drachenkurier …)
- Idee des Auftraggebers (2026-11-17): Die Malerin bietet einen Dienst an, das Symbol des Wappens zu ändern ([Spielstart](systeme/spielstart.md#ideen-für-später))
- Szenario-Modus, New Game+ und weitere Ideen aus dem [Ideen-Pool](ideen-pool.md)
