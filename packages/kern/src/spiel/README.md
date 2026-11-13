# Spielzustand und Spielregeln (Langzeit-Slice, Blöcke Wettbewerbe, Zucht, Zeit und Zuwendung)

Reine, deterministische Logik ohne DOM. Alles wird über `@drachen/kern` exportiert. Grundlage: [ADR 0007](../../../../design/entscheidungen/0007-wenige-drachen-tiefe-bindung.md) (wenige Drachen, tiefe Bindung), für die Zucht [ADR 0012](../../../../design/entscheidungen/0012-jedes-ei-erzaehlt.md) (Halter und Schlupfbriefe, Auswahl am Ei, Zuchtbuch, Rückdeckung, Deckkatalog, Kinderstube) und den Farbschlag aus ADR 0011, für die Wettbewerbe [ADR 0011](../../../../design/entscheidungen/0011-zucht-mit-ertrag.md) (Idealstandard, drei Ligen), [ADR 0013](../../../../design/entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md) (Festtage, Jahreswertung; „Weiter“ bis zum nächsten Halt, Zuwendung je Jahreszeit, besondere Tage, Bindungsmomente) und [ADR 0014](../../../../design/entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md) (ein selbst geführter Start), [Drachenleben](../../../../design/systeme/drachenleben.md), [Raumansichten](../../../../design/oberflaeche/raumansichten.md). Alle Zahlen sind Startwerte in `daten/` (Balancing ohne Codeänderung).

## Grundprinzip

- Der `Spielstand` ist reines JSON (Versionsfeld `version` = 5, Zufallszustand `zufall: { seed, zaehler }`).
- **Jede Aktion ist eine reine Funktion**: `aktion(stand, …) → neuer stand` (oft mit Zusatzergebnis `{ stand, … }`). Der alte Stand wird nie verändert – die App ersetzt ihn einfach in einem `$state.raw`.
- Unzulässige Aktionen werfen `Spielfehler` (`code` für die Logik, `message` auf Deutsch für die Anzeige). **Für jeden Knopf gibt es eine Prüffunktion**, die den Grund liefert oder `null` (siehe Tabellen, Spalte „Prüfung“).
- Zeit: absolute Woche `stand.woche` (0 = Jahr 1, Woche 1). `kalender(woche)` → `{ jahr, wocheImJahr, jahreszeit }`, 24 Wochen je Jahr.
- **Der Spieler sieht nicht alles:** Für Anzeigen immer `sichtbareInfo` (Drachen), `eiInfo`/`bruthausInfo` (Eier), `zuchtbuch` (Linie), `deckkatalog` (Deckrüden), `schlupfbriefInfo`, `farbschlagFortschritt` und `nachwuchsVorschau` verwenden, nicht die Rohdaten in `stand.drachen`, `stand.eier` bzw. `stand.zucht`. Eigenheiten, Vorlieben, Gene und Geschlecht im Ei sind verborgen, bis sie aufgedeckt sind.
- IDs: Drachen und Eier `D17` (ein Ei behält beim Schlupf seine ID, auch beim Halter), Deckrüden des Katalogs `K1F2` (Jahr, Jahreszeit F/S/H/W, Nummer), Starts `S…`, Pläne `P…`, Briefe `B<woche>-<n>`, Festtage `J1-W2` (Jahr, Woche im Jahr), Veranstaltungen `J1-W2-dorf-schau` (Festtag, Liga, Disziplin), Farbschläge `F1`.

## Spielstart, Zeit, Speichern

| Funktion | Zweck |
|---|---|
| `neuesSpiel(seed, { gestuetName? })` | Start-Gestüt: das Gründerpaar Funkendrachen (`GRUENDERPAAR`, siehe „Gründerpaar“), ihr erstes Ei im Nest (schlüpft sicher nach 2 Wochen), 1200 Gold, alle Gebäude in Stufe 1 (3 Boxen, 2 Nester, 6 Labor-Stellplätze, Stube, Sonnenwiese mit 2 Plätzen), Stallbursche, Willkommensbrief, Händlerangebot. Die Mutter hat Legepause bis Woche 13. **Vorschlag für den ersten Plan der Zuwendung:** beide Gründer spielen und pflegen, ein Platz frei. Das Spiel steht am **Halt „Jahreszeit“** (`haltInfo`): Die App zeigt zuerst den Plan des Frühlings. |
| `weiter(stand, { maxWochen? }) → WeiterErgebnis` | **„Weiter“** (ADR 0013): schließt Wochen nacheinander ab, bis ein Halt erreicht ist (siehe „Zeit im Fluss“). |
| `naechsteWoche(stand) → WeiterErgebnis` | **„Nur eine Woche weiter“** (Einzelschritt); hält ebenso, wenn ein neuer Anlass entsteht. |
| `beendeWoche(stand) → { stand, bericht }` | Der **Rechenschritt** einer Woche (für Tests und Werkzeuge; die App nimmt `weiter`/`naechsteWoche`). Reihenfolge: offene Starts (Personal) → in Woche 24 **Ehrung der Jahreswertung** → **Schwerpunkte der Zuwendung** (wie früher fünf Tagewerke; Stimmungspunkte besonderer Tage dieser Woche zählen mit) → Fütterung/Wachstum/Training → Bindung, Stimmung, Phasenwechsel (**Kinderstube**: Einzug, Erwachsenwerden, Bedenkzeit), Eigenheiten (beim Halbstarken), Entdeckungen → Kosten → neue Woche: Schlupf zu Hause → **Halter** → Abschied am Lebensende (eigene und bei Haltern; Schwerpunkte werden frei) → Jahreswechsel (Verbands- und Zuchtbuchgebühr) → **Briefe der Halter** (Wochen 9 und 21) → Markt → Abrechnung (Gönner) → Zuchtnotizbuch → **Bindungsmomente** (Briefe) → Einladung zum Festtag → neue Jahreszeit: neue besondere Tage, vergangene Schauvorbereitungen entfallen → **Zeitraum** fortschreiben (`stand.zeit.zeitraum`). Schreibt **keinen** Wochenbrief mehr. Wirft `ausflugLaeuft`, solange ein Ausflug auf die Wahl wartet. `bericht.ereignisse` und `bericht.finanzen` (`Finanzen`) wie bisher. |
| `serialisiere(stand)` / `deserialisiere(text)` | Speichern/Laden mit Formatprüfung, Version und `MIGRATIONEN`. **Version-2- bis Version-4-Stände werden beim Laden migriert** (`MIGRATIONEN[2]`: ergänzt `praegung.futter = {}` bei allen Drachen und Händlertieren; `MIGRATIONEN[3]`: siehe „Änderungen in Version 4“, auch die Tagewerke werden zu Schwerpunkten; `MIGRATIONEN[4]`: siehe „Änderungen in Version 5“). **Speicherform (Version 5):** Die Hülle `{ format, version, genschema, stand }` trägt das Genschema (Locus-IDs je Autosom und Z); im Stand steht jedes Genom als eine Textzeile (`speicherform.ts`: Herkünfte, dann die Stränge in Schema-Reihenfolge, `id@n` wechselt die Herkunft, `#W` für das W). Gelesen wird nach dem Schema der Datei, nicht nach dem heutigen Katalog; `deserialisiere(serialisiere(stand))` ergibt denselben Stand. Hilfen: `genschema()`, `kompaktesGenom(genom, schema)`, `leseKompaktesGenom(zeile, schema)`. **Version-1-Stände werden abgelehnt** mit `Spielfehler.code === 'veralteterSpielstand'` (Meldung: „Dieser Spielstand ist aus einer früheren Spielversion. Bitte beginne ein neues Spiel.“) – die App zeigt dann „Neues Spiel nötig“. `AELTESTE_LADBARE_VERSION` = 2. |
| `setzeAssistenzmodus(stand, an)` | Barrierefreiheit: Beim selbst geführten Start ist p immer 0,5 (ersetzt das Minispiel, Bindungszuwachs bleibt) |

Ereignisarten (`EreignisArt`): `besondererTag` (Ausflug, Technik, Schauvorbereitung, Brutpflege – nur im Zeitraum), `schlupf`, `taubesEi` (zu Hause oder beim Halter), `eiAbgegeben` (gelagertes Ei nach zwei Wochen an einen Halter), `schlupfbrief`, `kinderstube` (Einzug, erwachsen – Entscheidung, Umzug in den Stall), `zuchtbuch` (Erfolgsbrief eines Halters), `mutation` (Besonderheit beim Schlupf), `phasenwechsel` (auch „zuchtreif“), `jahreszeit`, `neuesJahr`, `markt`, `wettbewerb`, `warnung`, `mangel`, `insolvenz`, `notizbuch`, `kosten`, `tagewerk` (Zusammenfassung der Zuwendung der Woche, „Zuwendung: Funkel (gespielt, gepflegt)“), `entdeckung`, `bindung`, `abschied`. `eiVerfallen` kommt nicht mehr vor (bleibt im Typ für alte Berichte).

## Zeit im Fluss: „Weiter“ bis zum nächsten Halt (ADR 0013)

Die Woche bleibt die Recheneinheit, aber nicht die Zugeinheit. **Ablauf eines Spielerzugs aus Sicht der App:**

1. **Halt ansehen:** `haltInfo(stand)` → `{ woche, halte, halt, zeitraum }`. `halte` sind die Anlässe des letzten Anhaltens (wichtigste zuerst, `HALTE.rang`), jeweils mit `erledigt`; `halt` ist der wichtigste noch offene. Über `ort` und die IDs (`drachenId`, `eiId`, `festtagId`, `briefId`) führt die App an den richtigen Ort. Nach dem Laden liefert `haltInfo` dasselbe.
2. **Entscheiden:** am Anschlagbrett nennen und starten, Ei wählen, Namen geben, Kinderstube, Plan der Jahreszeit (`bestaetigeZuwendung`), besondere Tage …
3. **„Weiter“:** `weiter(stand)` → `WeiterErgebnis` `{ stand, bericht, halte, halt }`. „Nur eine Woche“: `naechsteWoche(stand)`. Vorher `pruefeWeiter(stand)` (Grund: ein begonnener Ausflug wartet auf die Wahl).

| Funktion | Zweck | Prüfung |
|---|---|---|
| `weiter(stand, { maxWochen? })` | Wochen abschließen bis zum ersten Halt (höchstens `HALTE.maxWochen` = 24; spätestens die nächste Jahreszeit hält). Genau eine Folge von `naechsteWoche`-Schritten – deterministisch dasselbe Ergebnis. | `pruefeWeiter` |
| `naechsteWoche(stand)` | eine Woche; gibt es danach einen neuen Anlass, hält es (Brief über den Zeitraum, `halte`). Ohne Halt: kein Brief, der Zeitraum wächst weiter. | `pruefeWeiter` |
| `haltInfo(stand)` | warum gerade gehalten wird (`HaltInfo`, `HaltEintrag` = `Halt` + `erledigt`) | |
| `starteZeit(stand)`, `leererZeitraum(woche, geld)` | intern (Spielstart, Laden alter Stände) | |

**`Halt`** = `{ art, text, schluessel, ort, entscheidung, dringend, drachenId?, eiId?, festtagId?, briefId? }`. `entscheidung: false` heißt Nachricht (z. B. Schlupf, Phasenwechsel); `erledigt` gibt es nur für Entscheidungen.

| `art` | Wann | `ort` | Anlass (`schluessel`) |
|---|---|---|---|
| `jahreszeit` | erste Woche jeder Jahreszeit (Plan der Zuwendung bestätigen; nennt freie Schwerpunkte) | `jahreszeitplan` | je Saison; erledigt mit `bestaetigeZuwendung` |
| `festtag` | Festtagswoche, wenn ein eigener Drache starten kann (oder schon genannt ist) | `anschlagbrett` | je Festtag; erledigt (`festtagErledigt`), wenn kein weiterer eigener Drache mehr nennbar ist (oder alle Nennungen vergeben sind) und kein selbst geführter Start mehr auf das Minispiel wartet |
| `verpaarung` | legebereites Weibchen mit möglichem Partner (aus `offeneEntscheidungen`) | `box` | je Weibchen **und Legepause** (`letztesGelege`) – also nicht jede Woche |
| `gelege` | ungebrütetes Ei wartet | `bruthaus` | je Ei |
| `schlupf` | Schlupf zu Hause | `bruthaus` | je Drache |
| `namenGeben` | unbenannter Schlüpfling | `bruthaus`/`kinderstube`/`box` | je Drache; erledigt mit `benenneDrache` |
| `phasenwechsel` | Jungdrache, Halbstarker, Alt | `box`/`kinderstube` | je Drache und Phase |
| `erwachsen` | Halbstarker → Adult | `box`/`kinderstube` | je Drache |
| `zuchtreif` | ab 24 Wochen | `box` | je Drache |
| `kinderstube` | erwachsenes Jungtier in der Kinderstube | `kinderstube` | je Drache (einmal, auch über die Bedenkzeit) |
| `brief` | ungelesener Schlupfbrief: ins Zuchtbuch? | `post` | je Brief |
| `farbschlag` | Farbschlag anmeldbar | `verbandshaus` | je Ausprägung |
| `warnung` | Geld reicht für weniger als `HALTE.geldWochen` (3) Wochen; Notunterbringung; Gesundheit (Überanstrengung, Verdauung, Mangel, Speck); Gönner | `kontor`/`stall`/`box` | Geld, Notunterbringung und Gönner je Saison, Gesundheit je Drache und Saison |
| `abschied` | ein eigener Drache nimmt Abschied (Text nennt frei gewordene Schwerpunkte) | `post` | je Drache |
| `bindungsmoment` | neuer Bindungsmoment (Brief) | `post` | je Brief |

**Derselbe Anlass hält nur einmal:** Was beim Druck auf „Weiter“ schon ansteht, gilt als gesehen (`stand.zeit.gesehen`, Schlüssel → Woche; Anlässe, die nicht mehr bestehen, vergisst das Spiel nach `HALTE.gedaechtnisWochen` = 24 Wochen). Dringende Fristen (Ei, Kinderstube) halten nicht noch einmal; `offeneEntscheidungen(stand)` zeigt sie weiter mit `dringend`.

**`Zeitraumbericht`** (`WeiterErgebnis.bericht`) = `{ von, bis, wochen, ereignisse: ZeitraumEreignis[] (mit Woche), finanzen: Finanzen (Summen, Kontostand am Ende), wochenberichte: Wochenbericht[] (dieses Aufrufs), briefId }` – die Zeit **seit dem letzten Halt** (auch Einzelschritte davor). Beim Halt schreibt das Spiel daraus den **Brief über den Zeitraum** (`art: 'zeitraum'`, `briefId`) und beginnt einen neuen Zeitraum (`stand.zeit.zeitraum`).

## Gebäude und Unterbringung

Jedes Gebäude hat sichtbare Ausbaustufen (`stand.gebaeude[g]`, 1 = Grundstufe). Daten: `GEBAEUDE` (Name, Einheit, Stufen mit Name, Kapazität, Preis, Beschreibung).

| Gebäude | Stufen (Kapazität) | Wirkung |
|---|---|---|
| `stall` | Holzstall 3 → Fachwerkstall 5 (1400 G) → Steinstall 8 Boxen (3600 G) | Boxen; Stufe 2/3 heben die Stimmung leicht |
| `bruthaus` | Brutschuppen 2 → Bruthaus 4 (700 G) → Brutgewölbe 6 Nester (1800 G) | Nester für Eier in Brut und Schlüpflinge; **Kinderstube** mit 1 / 1 / 2 Plätzen (`KINDERSTUBE`) |
| `labor` | Laborkammer 6 → Werkstatt 10 (900 G) → Turmlabor 14 Stellplätze (2400 G) | Stellplätze für Geräte (Messstand 2, Pigmentprisma 2, Blutprobenkasten 1, Erbfolge-Abakus 2, Knochenleuchte 2, Musterlinse 1, Skelettspiegel 2) |
| `kontor` | Stube → Arbeitszimmer (800 G) → Bibliothek (2000 G) | Verkaufserlöse (Drachen, Eier) +5 % je Stufe über 1 (dazu der Ruf, siehe Markt); Pokalschrank, Post |
| `sonnenwiese` | 2 → 4 Plätze (500 G) | Ruheständler |

| Funktion | Zweck | Prüfung |
|---|---|---|
| `baueAus(stand, g)` | nächste Ausbaustufe bauen | `pruefeAusbau(stand, g)` |
| `ausbauPreis(stand, g)` | Preis der nächsten Stufe oder `null` (voll ausgebaut) | |
| `gebaeudeInfo(stand, g)` | Stufe, Stufenname, Beschreibung, Kapazität, Belegung, nächste Stufe, `ausbauGrund` – für die Baupläne am Bautisch im Kontor | |
| `gebaeudeStufe(stand, g)`, `kapazitaet(stand, g)` | Kurzabfragen | |
| `unterbringung(stand)` | **Wer wohnt wo** (für Raumansichten): `boxen` (je Box Drachen-ID oder `null`), `notunterbringung`, `nester` (je Nest `{ art: 'ei' \| 'schluepfling', id }` oder `null`), `gelagerteEier`, **`kinderstube`** (je Platz Drachen-ID oder `null`), `sonnenwiese` | |
| `belegteBoxen`, `freieBoxen`, `boxDrachen`, `schluepflinge`, `belegteNester`, `freieNester`, `freieWiesenplaetze`, `kinderstubenPlaetze`, `kinderstubenTiere`, `freieKinderstubenPlaetze` | Hilfen (Kinderstuben-Tiere belegen keine Box) | |

**Überbelegung (Entscheidung):** Schlüpflinge bleiben in ihrem Nest im Bruthaus und brauchen keine Box, Jungtiere in der Kinderstube auch nicht. Ab dem Jungdrachen braucht jeder übrige Drache im Stall eine Box; wer keine hat, kommt in die **Notunterbringung** (20 Gold je Tier und Woche, Warnung im Bericht, −1 Stimmung). Boxen werden nach Ankunft (ID) vergeben, damit sie stabil bleiben, solange niemand auszieht. Kauf vom Händler braucht eine freie Box. Ruheständler brauchen keine Box.

## Drachen anzeigen

| Funktion | Zweck |
|---|---|
| `stallDrachen(stand)` | Drachen im Stall bzw. als Schlüpfling im Bruthaus (ohne Ruheständler) |
| `eigeneDrachen(stand)`, `ruhestaendler(stand)`, `istEigen(d)` | alle eigenen bzw. die auf der Sonnenwiese |
| `sichtbareInfo(stand, id, notizbuch?)` | **alles Sichtbare** – siehe unten |
| `aussehenVon(drache, woche)` | `Aussehen` für die Darstellung (Jungtiere kleiner, Futter-Pigmente) |
| `lebensphase(d, woche)` | Schlüpfling (0) → Jungdrache (2) → Halbstarker (6) → Adult (12) → Alt (20–32 Jahre nach `LIFE`) |
| `lebensabschnitt(d, woche)` | `jugend` \| `bluete` (bis 14 Jahre) \| `veteran` (ab 16) \| `alt` |
| `istZuchtreif(d, woche)` | **ab 24 Wochen Lebensalter** (geändert: nimmt jetzt Drache und Woche) |
| `auspraegung(d, woche)` | Ausprägung mit **Altersfaktor** (geändert: Woche ist jetzt Pflicht); `altersfaktor(d, woche)`: Plateau bis 7 Jahre, dann 1,5 %/Jahr, ab „Alt“ zusätzlich 5 %/Jahr (Masse und Panzerung bleiben) |
| `altAbWochen(lebensdauer)`, `lebensendeAlter(d)`, `alterInJahren(d, woche)` | „Alt“ ab 20–32 Jahren, Lebensende etwa 28–44 Jahre |
| `zuchtnotizbuch(stand)` | erschlossene Mendel-Genotypen; bei vielen Tieren einmal berechnen und an `sichtbareInfo` übergeben |

`SichtbareInfo` enthält wie bisher Aussehen, Attribute (`WertAnzeige`), Wesen, Zucht, Eltern/Großeltern, Inzucht, Trägerstatus, Genotypen, Zertifikate, Titel, Ergebnisse, Plan, Quellen – und neu:

- `rufname`, `benannt` (Schlüpflinge `false` → Namensschild „Namen geben“), `kennzeichen` (z. B. „AS-17“)
- `ort`: `'box' | 'notunterbringung' | 'bruthaus' | 'kinderstube' | 'sonnenwiese' | 'halter' | null` (`null`: verkauft, verabschiedet, fremd)
- `halter`: `{ id, name, ort, seit, eingetragen } | null` (Nachzucht bei Haltern), `besonderheit` (seltenes Ereignis aus dem Ei)
- `potenzial`: genetisches Potenzial der Leistungsattribute – nur mit Knochenleuchte (bzw. früherem Befund), sonst `null`
- `genotyp`: zusätzlich Mustergene (Musterlinse) und Bauplan-/Kopfgene (Skelettspiegel); bei Tieren außerhalb des Gestüts nur, was Geräte früher gezeigt haben (`Drache.befund`)
- `lebensabschnitt`, `alterJahre`, `zuchtreif`, `legepauseBis` (Weibchen: erste Woche, in der sie wieder legen kann)
- `bindung: { wert, stufe, name, naechsteStufeAb }` (**geändert**, vorher `WertAnzeige`)
- `stimmung: { stufe, name }` – für Pose und Symbole im Stall
- `erfahrung: { schau, rennen }` (0–100)
- `eigenheiten: { bekannt: [{ id, name, beschreibung, wirkung }], unbekannt, festgelegt }` – nur Aufgedecktes; `festgelegt: false` vor dem Halbstarken
- `vorlieben: { lieblingsfutter, abneigung, beschaeftigung, unbekannt }` – `null` = noch unbekannt
- `lebensbuch: LebensbuchEintrag[]` (`{ woche, art, text, bezug? }`)
- `pokale` – Pokale und Rosetten (Plätze 1–3) für die Boxtür
- **neu (Zeit und Zuwendung):** `techniken` (`{ id, name, anwendungText, fortschritt, gelernt }`, gelernte und begonnene), `schauvorbereitung` (`{ festtag, tage } | null`), `schwerpunkte` (Texte, z. B. „Spielen“, „Training Rennen“), `reitbar` (ab „Verbunden“, erwachsen, flugfähig), `begleiter` (Seelenband: begleitet den Züchter auf dem Hof)

## Drachenleben

### Bindung (0–100)

| Stufe | Bereich | Korridor-Obergrenze |
|---|---|---|
| Scheu | 0–19 | −2 Prozentpunkte (Kommandos unzuverlässig) |
| Vertraut | 20–49 | ± 0 |
| Verbunden | 50–79 | +2 Prozentpunkte |
| Seelenband | 80–100 | +4 Prozentpunkte |

- `bindungsstufe(wert)`, `bindungsstufeDef(wert)`, Daten `BINDUNGSSTUFEN`, `BINDUNG`.
- Zuwachs durch Schwerpunkte und besondere Tage (und den selbst geführten Start, nicht durch das Personal): Grundwert · Phasenfaktor (Schlüpfling 2,5, Jungdrache 2, Halbstarker 1,5) · Folgefaktor (mehrere Schwerpunkte für denselben Drachen in einer Woche: 1 · 0,7 · 0,5 …) · (1 − Bindung/100)². Mit etwa zwei Schwerpunkten je Drache dauert Vertraut → Verbunden einige Monate, das Seelenband über ein Jahr; in der Aufzucht geht es viel schneller.
- **Sockel „Vertraut“ (20):** Das Personal hebt scheue Tiere um 1 je Woche bis 20. Erwachsene ohne Zuwendung in einer Woche verlieren 0,5, nie unter 20.
- Lieblingsfutter im Plan, Mentoren auf der Sonnenwiese und Beschützer im Stall geben kleine Boni. Eine neue, höhere Stufe kommt ins Lebensbuch (Ereignis `bindung`).

### Stimmung

`missmutig | ruhig | zufrieden | uebermuetig`, wöchentlich neu aus: Lieblingsfutter im Plan (+1) bzw. Abneigung (−1), Zuwendung der Woche (pflegen/spielen je +1, selbst trainieren +0,5, höchstens +2), Erschöpfung (−1) bzw. Übertraining (−2), Erbkrankheit (−1), Verdauungsprobleme (−1), allein im Stall (−1), Notunterbringung (−1), Stallausbau (+0,5/+1), Sonnenwiese (+0,5), Eigenheiten. Wirkung auf die Tagesform im Wettbewerb: 0,97 / 1 / 1,01 / 1,02. Daten: `STIMMUNGEN`, `STIMMUNG`, `stimmungDef(s)`.

### Eigenheiten und Vorlieben

- Katalog `EIGENHEITEN` (16): wirksam Angeber, Lampenfieber, Draufgänger, Eitel, Sonnenanbeter, Gesellig, Anhänglich, Eigensinnig, Naschkatze, Lernbegierig, Faulpelz, Beschützer, Fürsorglich; rein charmant Schmetterlingsjäger, Schnarcher, Sternengucker. Jede Definition hat `name`, `satz` („ist ein Angeber“), `beschreibung`, `wirkung` (Text oder `null`), `bereich`.
- **Zuweisung:** 2–3 je Drache beim Übergang zum Halbstarken (Woche 6), deterministisch aus Wesen-Genen (Mut, Aggression, Gelassenheit, Ehrgeiz, Intelligenz, Brutpflege), Aufzucht (Zuwendung, Abwechslung im Futter bis Woche 6) und einem festen Zufallsstrom je Spiel und Drache. Unverträgliche schließen sich aus. Zugekaufte und Gründer haben sie von Anfang an.
- **Vorlieben:** Lieblingsfutter und Abneigung (teilweise von den Eltern geerbt), Lieblingsbeschäftigung (nach dem Wesen; im Slice wirkt sie beim Spielen: bekannt → 1,5-fache Bindung).
- **Prägung des Lieblingsfutters (neu):** Bis zum Halbstarken summiert `drache.praegung.futter` die Portionen je Futtersorte aus dem Plan (`Partial<Record<FutterId, number>>`). Beim Übergang zum Halbstarken (zusammen mit den Eigenheiten) wird das Lieblingsfutter mit `VORLIEBEN_PRAEGUNG.chance` (50 %) eines dieser Futter, gewichtet nach Portionen – nie die Abneigung, nie ein schon aufgedecktes. Bis dahin ist es nicht festgelegt und lässt sich nicht aufdecken. `istGepraegt(drache)` = Eigenheiten und Lieblingsfutter stehen fest (entspricht `sichtbareInfo(...).eigenheiten.festgelegt`).
- **Aufdecken:** Spielen (35 % je Woche und Schwerpunkt), Ausflüge (je nach Wahl, Quelle `'ausflug'`), Zeit im Gestüt (5 % je Woche; Lieblingsfutter bzw. Abneigung im Plan fallen mit 25 % je Woche auf), Wettbewerbe (beteiligte Wettbewerbs-Eigenheit mit 50 %). Die Verhaltensforscherin (Phase 5) ist als `Aufdeckquelle` `'forscherin'` vorgesehen. `verborgenes(drache)` listet Unbekanntes (nur für Logik/Tests, nicht anzeigen; das Lieblingsfutter erst nach der Prägung).

### Erfahrung, Lebensbuch, Namen

- Erfahrung je Disziplin 0–100: je Start 3 + Platzbonus (3/2/1,5, obere Hälfte 1), Training nach Plan 0,4 je Woche, selbst trainieren 0,6 – jeweils abnehmend zur Obergrenze. Basiswert · (1 + 0,08 · Erfahrung/100) (`erfahrungsFaktor`).
- Lebensbuch (`drache.lebensbuch`, in `sichtbareInfo`): Schlupf, Ankunft, Namensgebung, Phasenwechsel, Zuchtreife, Eigenheit/Vorliebe entdeckt, Bindungsstufe, erster Start, Siege, Titel, Nachkommen, Abgabe, Ruhestand, Abschied.
- `benenneDrache(stand, id, name)` – Prüfung `pruefeName(stand, id, name)`: 2–20 Zeichen, Buchstaben (mit Umlauten), Leerzeichen, Bindestrich, Apostroph; kein zweiter gleicher Rufname im Gestüt. Eigene Zucht und Gründer bekommen den Zwingernamen („Funkel vom Aschenhorst“). Erneutes Benennen ist möglich (Lebensbuch: „Heißt jetzt …“).

### Ruhestand, Abschied, Ahnengalerie

| Funktion | Zweck | Prüfung |
|---|---|---|
| `schickeInRuhestand(stand, id)` | ab 16 Jahren (Veteran) oder „Alt“ auf die Sonnenwiese: keine Box, kein Training, keine Starts, geringerer Unterhalt, **eigener Plan entfällt** (`planId = null`, Standardplan der Lebensphase); Mentor-Bonus für Jungtiere (Bindung, Training +5 % je Mentor, höchstens 2) | `pruefeRuhestand(stand, id)` |
| `ahnengalerie(stand)` | Einträge `{ drachenId, name, geschluepft, verabschiedet, titel, siege, rahmen: 'holz' \| 'silber' \| 'gold' }`; das Lebensbuch liefert `sichtbareInfo(stand, drachenId)` | |

`schickeInRuhestand` gibt die **Trainings-Schwerpunkte** des Drachen frei (Pflegen und Spielen bleiben). Am Lebensende nimmt ein Drache in `beendeWoche` Abschied (alle Schwerpunkte werden frei): `status: 'verabschiedet'`, Brief (`art: 'abschied'`), Lebensbuch, Eintrag in der Ahnengalerie (Gold für Champions, Meister und Sieger in der Regional- oder Königlichen Liga, Silber für Sieger).

## Zuwendung je Jahreszeit (ADR 0013)

Statt fünf Tagewerken je Woche gibt es **fünf Schwerpunkte** (`SCHWERPUNKTE_JE_JAHRESZEIT`) und **drei besondere Tage** je Jahreszeit (`BESONDERE_TAGE`). Die wöchentliche Planung und „Wie letzte Woche“ entfallen.

### Schwerpunkte

`stand.zuwendung.schwerpunkte`: fünf Plätze, je `Schwerpunkt` `{ taetigkeit: 'trainieren' | 'pflegen' | 'spielen', ziel, disziplin? }` oder `null` (frei). Jeder wirkt **jede Woche** genau so wie früher ein Tagewerk, bis der Spieler ihn umstellt (jederzeit; wirkt ab dem Ende dieser Woche). Damit bleibt die Wirkung im Jahresmittel wie bisher.

| Tätigkeit | Ziel | Wirkung je Woche |
|---|---|---|
| `trainieren` (mit `disziplin`) | eigener Drache ab Jungdrache, nicht im Ruhestand | zusätzliche Trainingseinheit mit 0,7 der Wirkung einer Plan-Woche, etwas Erschöpfung, Erfahrung, Bindung |
| `pflegen` | eigener Drache | Glanz +0,05 (Eitel doppelt), Präsentation, Stimmung, Bindung |
| `spielen` | eigener Drache (auch Schlüpflinge und Kinderstube) | viel Bindung, Stimmung, Chance zum Aufdecken, Prägung in der Jugend |

| Funktion | Zweck | Prüfung |
|---|---|---|
| `setzeSchwerpunkt(stand, platz, schwerpunkt \| null)` | Platz 0–4 setzen bzw. freigeben (löscht den Hinweis dieses Platzes) | `pruefeSchwerpunkt(stand, platz, sp)`; Ziel allein: `pruefeSchwerpunktZiel` |
| `setzeZuwendung(stand, liste)` | ganzen Plan ersetzen (bis fünf, Rest frei; löscht alle Hinweise) | `pruefeZuwendung` |
| `bestaetigeZuwendung(stand)` | Plan der Jahreszeit bestätigen (Halt „Jahreszeit“ erledigt, Hinweise gelöscht) | |
| `zuwendungsplan(stand)` | **Fenster „Jahreszeit planen“:** `{ jahreszeit, saison, bestaetigt, plaetze: [{ platz, schwerpunkt, name, text, grund }], frei, hinweise, jeDrache, besondereTage }`; `grund` ≠ `null`: der Schwerpunkt wirkt gerade nicht (z. B. Training mit einem Schlüpfling) | |
| `moeglicheZuwendung(stand, zielId)` | **Boxansicht / Ei-Fenster:** `{ schwerpunkte: [{ schwerpunkt, name, beschreibung, imPlan, grund }], besondereTage: [{ art, name, beschreibung, grund }] }`; am Ei nur Brutpflege | |
| `schwerpunktText(sp)` | „Training Rennen“, „Pflegen“, „Spielen“ | |

**Frei werdende Schwerpunkte:** Verkauf, Vermittlung und Abschied geben alle Schwerpunkte des Drachen frei, der Ruhestand nur das Training. Der Hinweis steht in `zuwendungsplan(stand).hinweise` (`FreierSchwerpunkt` `{ platz, vorher, name, grund, woche }`), bis der Platz neu vergeben oder der Plan bestätigt wird; der Halt „Abschied“ bzw. „Jahreszeit“ erwähnt ihn.

### Besondere Tage

Drei je Jahreszeit, einzeln eingesetzt, **sie verfallen am Ende der Jahreszeit** (kein Ansparen). Jeder Tag liefert eine kurze Szene: `TagErgebnis` `{ art, zielId, titel, text, wirkungen: string[], bindungsmomente: Brief[] }` (Texte aus `TAG_TEXTE`, `TECHNIKEN[..].uebung`, `AUSFLUG_SZENEN`). Er zählt als Zuwendung der Woche (Stimmungspunkte `stand.zuwendung.stimmung`) und steht im Brief über den Zeitraum.

| Funktion | Zweck | Prüfung |
|---|---|---|
| `besondereTage(stand)` | `{ saison, jahreszeit, gesamt, uebrig, genutzt: GenutzterTag[], letzteWoche, ausflugLaeuft }` | `pruefeBesondererTag` (Tag übrig, kein Ausflug offen) |
| `pflegeBrut(stand, zielId)` | **Brutpflege** für ein Ei im Nest (wirkt wie drei frühere Tagewerke, `BRUTPFLEGE_TAG.einheiten`: Schlupfchance +9 Prozentpunkte, Startbindung und Startwerte) oder ein Jungtier im Nest bzw. in der Kinderstube (Bindung · 2, Wachstum, Prägung) | `pruefeBrutpflege` |
| `bereiteSchauVor(stand, drachenId)` | **Schauvorbereitung** für den nächsten Festtag (diese Woche oder später): Schau-Basiswert dort +2 % je Tag, höchstens zwei Tage (`SCHAUVORBEREITUNG`); `Drache.schauvorbereitung`; entfällt nach dem Festtag | `pruefeSchauvorbereitung` (ab halbstark, nicht im Ruhestand, noch nicht genannt) |
| `uebeTechnik(stand, drachenId, technikId)` | **Technik üben:** ein Drittel des Wegs (`TECHNIK.tage` = 3), Erfahrung, etwas Erschöpfung; gelernt → Lebensbuch | `pruefeTechnik` (ab halbstark, höchstens `TECHNIK.maxAktiv` = 4 begonnene oder gelernte) |
| `technikInfo(stand, drachenId)` | **Fenster „Technik üben“:** alle Techniken mit `fortschritt`, `gelernt`, `aktiv`, `anwendungText`, `grund` | |
| `vergesseTechnik(stand, drachenId, technikId)` | Platz für eine neue Technik (kein besonderer Tag) | `pruefeVergessen` |
| `technikWirkung(d, v)`, `technikWirkt(def, v)`, `gelernteTechniken(d)`, `vorbereitungsFaktor(d, v)` | Hilfen (Basiswert) | |

**Techniken** (`TECHNIKEN`, je Disziplin drei): Rennen – Blitzstart (Sprint), Thermikflug (Langstrecke), Steilkurve (Bergpass); Schau – Standhaltung (Artklasse), Flügelfächer (offene Klasse), Hallenauftritt (Schauen im Winter). Eine gelernte Technik hebt den **Basiswert in ihrem Anwendungsfall um 2 %** (`TECHNIK.bonus`); sie steht in `Basiswert.technik` und in den Einflüssen von Startaussicht und Startvorbereitung (`quelle: 'technik'`, `basis: 0.02`, `o: 0`), die Schauvorbereitung als `quelle: 'vorbereitung'`.

### Ausflug (zwei Schritte)

| Funktion | Zweck | Prüfung |
|---|---|---|
| `ausflugsziele(stand, drachenId)` | **Reisekarte:** `[{ id, name, beschreibung, reiten, grund }]` – Wald, Küste, Bergsee, Ruinen; im Flug (ab „Verbunden“, erwachsen, flugfähig) Wolkenkamm und Nebelinseln | `pruefeAusflug(stand, drachenId, zielId)` (ab Jungdrache) |
| `beginneAusflug(stand, drachenId, zielId) → { stand, szene }` | verbraucht den Tag; `AusflugSzene` `{ drachenId, name, ziel, szeneId, titel, text, wahl: [{ index: 0 \| 1, text }] }` | `pruefeAusflug` |
| `laufenderAusflug(stand)` | die Szene erneut (z. B. nach dem Laden), sonst `null` | |
| `waehleImAusflug(stand, wahl) → { stand, ergebnis }` | `AusflugErgebnis` = `TagErgebnis` + `{ wahl, entdeckung, fundstueck }`: Bindung, Stimmung, Eigenheit oder Vorliebe entdecken, etwas Erfahrung, Gold, Futter (als Gold), Fundstück (Lebensbuch `fundstueck`), Lebensbuch `ausflug` | `pruefeAusflugswahl` |

Daten: `AUSFLUGSZIELE`, `AUSFLUG_SZENEN` (17 Szenen, je zwei Wahlmöglichkeiten), `AUSFLUG`, `WESEN_ZUEGE`. Platzhalter `{name}`, `{er}`/`{Er}`, `{ihn}`, `{ihm}` nach dem Geschlecht. Szenen mit `passtZu` (Eigenheiten, Art, Wesenszug aus den Wesen-Genen – `wesenZuege`, `staerksterWesenszug` –, Lieblingsbeschäftigung) kommen bei passenden Drachen öfter (Gewicht 3 je Treffer); die letzten sechs Szenen (`stand.zuwendung.szenen`) werden gemieden, solange es am Ziel andere gibt. Solange die Wahl aussteht, gehen „Weiter“ und weitere besondere Tage nicht.

## Bindungsmomente (ADR 0013)

Erreicht ein Drache zum ersten Mal **„Verbunden“** bzw. **„Seelenband“**, merkt `mitBindung` den Moment vor (`Drache.bindungsmomente`: `{ stufe, woche, briefId }`), und das Spiel schreibt eine kurze Szene als Brief (`art: 'bindungsmoment'`, Absender „Aus dem Lebensbuch“): am Wochenende, nach besonderen Tagen und nach dem selbst geführten Start (`werteStartAus(...).bindungsmomente`, `TagErgebnis.bindungsmomente`). Die Szene passt zum stärksten Wesenszug (`BINDUNGSMOMENTE`, sieben Varianten je Stufe) und nennt die **neue Möglichkeit** (`BINDUNGSMOMENT_MOEGLICHKEIT`): ab „Verbunden“ **Reiten** (weitere Ausflugsziele; bei Jungtieren „sobald erwachsen“), ab „Seelenband“ **begleitet der Drache den Züchter auf dem Hof**. Jeder Moment kommt nur einmal, auch wenn die Bindung fällt und wieder steigt.

| Funktion | Zweck |
|---|---|
| `bindungsmomentInfo(stand, briefId)` | **Fenster:** `{ briefId, drachenId, name, stufe, titel, text, moeglichkeit: 'reiten' \| 'begleiten', reitenMoeglich, aussehen }` |
| `hofbegleiter(stand)` | Drachen mit Seelenband (stärkste Bindung zuerst) – für die Gestütsübersicht |
| `reitGrund(d, woche)`, `istFlugfaehig(d)` | warum (noch) nicht geritten werden kann, bzw. `null` |
| `schreibeBindungsmomente(stand)` | intern; schreibt vorgemerkte Szenen |

## Zucht und Bruthaus

| Funktion | Zweck | Prüfung |
|---|---|---|
| `verpaarungsvorschau(stand, mutter, vater)` | Kreuzbarkeit, erwartete Inzucht, Gelegechance, Eier je Gelege, freie Nester, **`partner`** (`'eigen' \| 'rueckdeckung' \| 'deckrued'`), **`gebuehr`**, Hinderungsgrund – auch mit Deckrüden und Rückdeckern | |
| `verpaareDrachen(stand, mutter, vater) → { stand, ergebnis }` | bei Erfolg 1–3 **ungebrütete** Eier ins Bruthaus; `ergebnis.gebuehr` = bezahlte Deckgebühr | `pruefeVerpaarung` (Mutter: eigenes Weibchen im Stall; Vater: eigenes Männchen, eingetragenes Halter-Männchen oder Deckrüde; Zuchtreife ab 24 Wochen, **Legepause 12 Wochen**, nicht im Ruhestand, Grenzen und Gebühr der Deckdienste, Ritual) |
| `gelegeSpanne(drache)`, `gelegeChance(stand, m, v, k, mitRitual = false)` | Eier je Gelege: Art-Basis (Funkendrache 2, Wyvern 2, Glutdrache 1–2, Lindwurm 1), `CLUTCH` ±1, immer 1–3; Chance auf ein Gelege. Ohne Ritual ist sie bei `k.ritualNoetig` 0 (siehe „Ritual“) | |
| `bruthausInfo(stand)` | `{ temperatur, nester, freieNester, eier: EiInfo[] }` | |
| `eiInfo(stand, eiId)` | **Ei-Fenster**, siehe „Auswahl am Ei“ | |
| `bruteAus(stand, eiId)` | gelagertes Ei in ein freies Nest; Brutdauer und Schlupfchance nach der aktuellen Temperatur | `pruefeAusbrueten` |
| `gibEiAb(stand, eiId) → { stand, erloes, halter }` | **an einen Halter** (Erlös wie bisher: Anteil am Grundwert, mehr bei Eltern mit Titeln, Kontor und Ruf); das Ei schlüpft dort nach zwei Wochen (Schlupfbrief) | `pruefeEiAbgabe`, Preis `eiPreis` |
| `setzeBruttemperatur(stand, °C)` | 26–36 °C für Eier, die ab jetzt ins Nest kommen: Brutdauer 3/2/1 Wochen, ab 32 °C Umkehr zu Weibchen, außerhalb 28–34 °C schlechterer Schlupf | |
| `schlupfchance(ei, temperatur)`, `brutdauer(temperatur)` | Hilfen | |

- **Kein Ei wird verworfen (ADR 0012):** Ungebrütete Eier, die zwei Wochen gelagert haben, gehen in `beendeWoche` von selbst an einen Halter, mit Erlös (Ereignis `eiAbgegeben`, Warnung eine Woche vorher).
- Schlupf zu Hause: Eier im Nest schlüpfen nach der Brutdauer. Der Schlüpfling ist **unbenannt** (`name` „Schlüpfling AS-17“, `benannt: false`), bleibt im Nest, bekommt einen Brief vom Verband (mit Besonderheit) und einen Lebensbuch-Eintrag; die Eltern bekommen „Nachwuchs geschlüpft“. Was die Geräte im Ei gezeigt haben, steht im Drachen als `befund`.
- **Schierlampe** (`GeraetId` `'schierlampe'`, steht im Bruthaus, braucht keinen Laborplatz): `eiInfo(...).schierlampe` = `{ genetischesGeschlecht, temperatur, umkehrWahrscheinlichkeit, weibchenWahrscheinlichkeit, vitalitaet, schlupfchance, element: { element, elemente, name } }`. Ohne Schierlampe `null`.
- **`eiAussehen(ei)`** liefert `EiAussehen` (aus `aussehen.ts`) – eine feste Funktion weniger Gene („Eier lesen“): Element → Schalenfarbe (`EI_SCHALE`, Doppel-Elemente gemischt), Melanin → Helligkeit und Kontrast der Zeichnung, Mustertyp → Musterung (Flecken → gesprenkelt, Streifen → gestreift, Netz → marmoriert), Art → Größe und Form (`EI_FORM`, Mischlinge gemittelt), Schillern → Glanz, Seed = `musterSeed` des Eis. **Albino (a/a) verdeckt das Melanin** wie beim Drachen: fast weiße, glatte Schale – so lässt sich das Lehrgen schon am Ei erkennen.

### Auswahl am Ei (ADR 0012)

Mit der Schierlampe zeigt **jedes vorhandene Gerät, das Gene oder Anlagen liest** (`GERAETE[g].amEi`), seinen Bereich schon im Ei; der Messstand nicht (ein Ei hat noch keine Ausprägung). `geraeteAmEi(stand)` nennt sie. `EiInfo` enthält dafür:

| Feld | Inhalt |
|---|---|
| `geraete` | Geräte, die gerade ins Ei schauen (ohne Schierlampe leer) |
| `gene: EiGenbefund[]` | je Locus von Pigmentprisma (`PIGMENT_LOCI`), Musterlinse (`MUSTER_LOCI`) und Skelettspiegel (`SKELETT_LOCI`): `{ locus, name, allele, alleleNamen, auspraegung, geraet }` – `auspraegung` in Worten („zwischen Bernstein und Zitrin“, „Flecken“) |
| `potenzial` | Potenzial der Leistungsattribute (0–100), nur mit **Knochenleuchte** |
| `erbkrankheiten` | `'frei' \| 'traeger' \| 'krank'` je Erbkrankheit, nur mit Blutprobenkasten |
| `zuchtziele: EiZuchtziel[]` | Zuchtziele des Standards der Art (aus den Eltern): `{ merkmal, name, locus, ideal, idealName, kopien }`, `kopien` 0–2 oder `null` (unbekannt) – zum Vergleichen zweier Eier; leer bei Mischlingen |
| `standardArt` | Art, deren Standard die Zuchtziele zeigen; `null` bei Mischlingen (und Arten ohne Idealstandard) |
| `mutter`, `vater` | `{ id, name, rufname }` |
| `verfaelltWoche` | gelagerte Eier: Woche, mit deren Beginn das Ei von selbst an einen Halter geht (es verdirbt nicht); im Nest `null` |
| `besonderheit` | seltenes Ereignis (`EiBesonderheit`), nur mit Schierlampe |

**Wissen bleibt:** Was die Geräte im Ei gezeigt haben, kommt beim Schlupf (zu Hause oder beim Halter) als `Drache.befund` (Liste der Geräte) zum Tier; `sichtbareInfo`, `bekannteGenotypen`, Prognose, Vorschau und Zuchtbuch nutzen es auch, wenn das Tier nicht im Gestüt lebt. Ebenso bei einer Vermittlung: Alle Gen-Geräte, die das Gestüt dann hat, gehen in den Befund ein (`genGeraete`, `bekannteGeraete`).

**Neue Geräte** (Daten in `GERAETE`, wirken wie in ADR 0001 auch für eigene Drachen): Knochenleuchte (450 G, 2 Stellplätze, Potenzial → `sichtbareInfo.potenzial`), Musterlinse (350 G, 1, `MUSTER_LOCI`), Skelettspiegel (400 G, 2, `SKELETT_LOCI`). Welche Loci ein Gerät als Genotyp zeigt: `GERAET_LOCI`.

## Halter und Schlupfbriefe (ADR 0012)

Neun benannte Halter (`HALTER`: `id`, `name`, `ort`, `profil`, `vorliebe`). Ein abgegebenes Ei geht an einen Halter (fest aus Weltsamen und Ei-ID, `waehleHalter`), brütet dort zwei Wochen bei 30 °C mit der normalen Schlupfchance (`HALTER_BRUT`) und schlüpft. Dann kommt ein **Schlupfbrief** (`BriefArt` `'schlupfbrief'`, Absender der Halter, `drachenId`, `eiId`, `halterId`) – oder die Nachricht, dass das Ei taub war (nur `eiId`). Der Halter gibt den Rufnamen, der Zwingername bleibt („Glimmer vom Aschenhorst“, `benannt: true`).

| Funktion | Zweck | Prüfung |
|---|---|---|
| `schlupfbriefInfo(stand, briefId)` | `{ brief, halter, geschluepft, drache: { id, name, rufname, kennzeichen, geschlecht, aussehenBeimSchlupf, aussehen, lebt, eingetragen } \| null, besonderheit }` – zum Zeichnen des Schlüpflings | |
| `eierBeiHaltern(stand)` | Eier, die gerade bei Haltern brüten (`{ eiId, halter, schlupfWoche }`) | |
| `nachzuchtBeiHaltern(stand)`, `halterDef(id)` | Tiere mit Status `halter`; Halter-Daten | |
| `vermittleDrache(stand, id) → { stand, erloes, rufAenderung, halter }` | eigener Drache jeden Alters (auch aus der Kinderstube) an einen Halter: **80 % des Händlerpreises**, **Ruf +1** (`VERMITTLUNG`), keine Marktsättigung; das Tier bleibt als Nachzucht sichtbar und lässt sich eintragen (wenn aus eigener Zucht) | `pruefeVermittlung`, Preis `vermittlungspreis` |

- **Nachzucht bei Haltern** (`Drache.status === 'halter'`, `Drache.beiHalter = { id, seit, weg: 'ei' \| 'vermittelt' }`) altert und nimmt Abschied wie eigene Drachen (Status `verabschiedet`, Lebensbuch; eingetragene mit Brief des Halters, ohne Ahnengalerie), braucht keine Pflege und kostet nichts außer der Zuchtbuchgebühr. Halter-Tiere werden nicht untereinander verpaart; Halter-Weibchen legen nicht für das Gestüt.
- Der Verkauf beim Händler (`verkaufeDrache`) bleibt wie bisher; das Tier verschwindet aus der Linie.

## Zuchtbuch (ADR 0012)

Höchstens **zwölf** eingetragene Halter-Tiere aus eigener Zucht (`stand.zucht.zuchtbuch`, `ZUCHTBUCH`). Eingetragene Tiere zählen für den Farbschlag, eingetragene Männchen können zurückdecken.

| Funktion | Zweck | Prüfung |
|---|---|---|
| `trageInZuchtbuchEin(stand, id, { ersetzt? })` | eintragen; kostet sofort die Jahresgebühr (15 Gold); bei vollem Buch weicht `ersetzt` | `pruefeEintragung(stand, id, ersetzt?)` |
| `trageAusZuchtbuch(stand, id)` | austragen (keine Erstattung) | `pruefeAustragung` |
| `zuchtbuch(stand) → LinienEintrag[]` | **alle Tiere der eigenen Linie** (Stall, Kinderstube, Sonnenwiese, bei Haltern, verabschiedet; ohne verkaufte und fremde Tiere): `aussehen`, `eltern`, `generation`, `inzucht`, `ort` (`LinienOrt`), `lebt`, `halter`, Alter, `geschlecht`, `eingetragen`, `eintragGrund`, `rueckdecker`, `gene` (nur Bekanntes), `besonderheit` | |
| `istEingetragen`, `freieZuchtbuchPlaetze`, `zuchtbuchGebuehr`, `generation(stand, id)` | Hilfen (Generation: Gründer, Zukäufe, Deckrüden 0; eigene Zucht 1 + jüngerer Elternteil) | |
| `anlagen(drache)`, `erfolgsChance(drache)` | Anlagen 0–100 (Mittel aus den drei besten Leistungspotenzialen und der Standardtreue als Erwachsener); Chance auf einen Erfolgsbrief | |

- **Verbandsgebühr:** 15 Gold je eingetragenem Tier bei der Eintragung und zu jedem Jahresbeginn (im Jahresbeitrag zusammen mit den Zuchttieren im Stall).
- **Briefe der Halter:** In den Wochen 9 und 21 (`ZUCHTBUCH.briefWochen`) hat jedes eingetragene, erwachsene Tier die Erfolgschance aus seinen Anlagen (2–15 %, typisches Wildtier etwa 6 %). Bei Erfolg schreibt der Halter (`BriefArt` `'halterbrief'`: Platz 1–3 in der Dorf- bzw. Regionalliga beim letzten Festtag), **Ruf +1**, Lebensbuch `erfolg`, Ereignis `zuchtbuch`. Fest aus dem Weltsamen.

## Deckdienste: Rückdeckung und Deckkatalog (ADR 0012)

Das Gelege liegt immer zu Hause; die Deckgebühr ist nur bei einem Gelege fällig (`stand.zucht.deckakte`).

- **Rückdeckung** (`RUECKDECKUNG`): eingetragene, zuchtreife Männchen bei Haltern decken ein eigenes Weibchen; höchstens **zwei je Spieljahr** für das ganze Gestüt (`rueckdeckungenImJahr`), **40 Gold**.
- **Deckkatalog des Verbands** (`DECKKATALOG`, ab dem ersten Jahr): je Jahreszeit vier bis fünf Rüden aus den Arten des Slice, fest aus dem Weltsamen (ohne den Zufallszustand zu verbrauchen), aus den Rivalen-Gestüten, mit 2–5 Ideal-Allelen ihrer Art (je zu 65 % reinerbig). Deckgebühr **80–250 Gold** nach Güte (`qualitaet` 0,50 → 80, 0,72 → 250; gemessen 5 % / Median / 95 %: 100 / 160 / 220). **Ein Gelege je Rüde und Jahreszeit** (`deckruedGenutzt`). Nach dem ersten Gelege steht der Rüde als fremdes Tier (`status: 'fremd'`, `deckkatalog`) in Spielstand und Stammbaum.

| Funktion | Zweck |
|---|---|
| `deckkatalog(stand) → DeckruedInfo[]` | **was man sieht:** `{ id, name, rufname, art, artId, artanteile, alterWochen, aussehen, zertifikate, gebuehr, genutzt, bisWoche }` – kein Genom; `art` ist die grobe Bezeichnung, `artId` die Hauptart (`null` bei Mischlingen) |
| `partnerArt(stand, vaterId)`, `partnerGebuehr`, `pruefePartner` | Vater-Kategorie, Gebühr, Grund (von `pruefeVerpaarung` mitgeprüft) |
| `mitPartner(stand, vaterId)` | Spielstand mit dem Deckrüden im Stammbaum (für eigene Abfragen, z. B. `erwarteteInzucht(mitPartner(stand, v).stammbaum, m, v)`); `verpaarungsvorschau`, `prognose` und `nachwuchsVorschau` nutzen es selbst |
| `deckruedenDerSaison(seed, woche)`, `deckruedAusKatalog(seed, id)`, `istDeckrued`, `deckgebuehr`, `saisonVon` | Rohdaten und Hilfen (nicht anzeigen) |

`prognose` rechnet beim Deckrüden nur mit seinen Zertifikaten (und dem, was das Notizbuch aus seinem Aussehen erschließt), beim Rückdecker mit dem früheren Befund.

## Kinderstube (ADR 0012)

Ein zu Hause geschlüpftes Jungtier zieht beim Verlassen des Nests (Jungdrache, Woche 2) in die Kinderstube, wenn ein Platz frei ist (`Drache.kinderstube`), und belegt bis zur Entscheidung keine Box. Ein Platz, mit dem Brutgewölbe zwei. Wird es erwachsen (zwölf Wochen nach dem Schlupf), verlangt das Spiel die Entscheidung (Ereignis `kinderstube`, `offeneEntscheidungen`): **behalten** (braucht eine Box, sonst Notunterbringung), **an einen Halter vermitteln** (`vermittleDrache`) oder **beim Händler verkaufen** (`verkaufeDrache`). Ohne Entscheidung zieht es nach der Bedenkzeit von zwei Wochen (`KINDERSTUBE.bedenkzeitWochen`) in den Stall.

| Funktion | Zweck | Prüfung |
|---|---|---|
| `behalteJungtier(stand, id)` | aus der Kinderstube in den Stall (geht auch vorher, um den Platz frei zu machen) | `pruefeBehalten` |
| `kinderstubeInfo(stand)` | `{ plaetze, frei, tiere: [{ drachenId, name, lebensphase, alterWochen, wochenBisErwachsen, entscheidungFaellig, entscheidungBis, vermittlungspreis, verkaufspreis, boxFrei, vermittlungGrund }] }` | |
| `kinderstubeEntscheidungBis(d)`, `ERWACHSEN_AB_WOCHE` | Hilfen | |

## Gründerpaar (Lehrgen)

`GRUENDERPAAR` (ADR 0012), Startwerte `GRUENDER_START` (Alter 48–78 Wochen, **Bindung 20–24** – knapp über „Vertraut“, mit regelmäßiger Zuwendung nach etwa einem halben bis einem Jahr „Verbunden“ –, Erfahrung 8–18, Trainingsstand 0,1): beide **mischerbig am Grundton Bernstein/Zitrin** (intermediär: der Nachwuchs spaltet 1 : 2 : 1 in Bernstein, Gold-ähnlich und Zitrin, je etwa 12° Farbton auseinander), beide **verdeckte Albino-Träger**, sichtbar verschieden in **Musterung** (Netz / Flecken), **Kopfkamm** (keiner / hoch) und **Helligkeit** (hell / dunkel). Zusammen fehlen ihnen die Ideal-Allele **Quaste** und **Streifen** des Funkendrachen-Standards; die übrigen Gene sind wild. In der Dorfliga sind sie von Anfang an oft Podestkandidaten (erster Festtag, Dorfschau: etwa die Hälfte „Podestkandidat“ oder „Favorit“).

## Seltene Ereignisse (ADR 0012, Vorschlag 6)

`SELTENE_EREIGNISSE`: Die Mutationsrate je Locus bleibt; dazu je Ei mit **5 %** eine **bemerkenswerte Mutation** – ein sichtbares, in der Art seltenes Allel aus `BEMERKENSWERTE_MUTATIONEN` (Kristallschuppen, Schwärzling, Opalschimmer, Prachtkamm) auf einem Strang, nur wenn es das Aussehen ändert, nie ein Defekt (`bemerkenswerteMutation`). **Hybrid-Fixierung 0,1 je Keimzelle** mischerbiger Hybrid-Element-Träger (statt 0,01; nur im Spiel, der Genetik-Standard bleibt). Beides steht als `EiBesonderheit` `{ art: 'mutation' \| 'hybrid', locus, allel, name, text }` am Ei und später am Drachen; `eiInfo` (mit Schierlampe), der Verbandsbrief beim Schlupf zu Hause, der Schlupfbrief und das Ereignis `mutation` erwähnen sie.

## Farbschlag (ADR 0011)

Erste Stufe der Anerkennung (`FARBSCHLAG`): mindestens **3 lebende Tiere aus eigener Zucht** (Stall, Sonnenwiese oder eingetragen im Zuchtbuch) aus mindestens **2 Generationen**, alle **reinerbig** für dieselbe sichtbare Mendel-Ausprägung, die vom Standard der Art abweicht (weder Ideal noch häufigster Wildtyp, z. B. Albino), **Inzucht jedes Tiers unter 25 %**. Anmeldung beim Verband: **100 Gold Prüfgebühr** (auch bei Ablehnung fällig), Name vom Spieler; bei Anerkennung Urkunde, **Ruf +10** (unter dem Deckel für Zucht und Handel), Eintrag auf der Standardtafel (`stand.zucht.farbschlaege`).

**Wissen und Prüfung:** Vor der Anmeldung zählt nur, was der Spieler weiß – `farbschlagFortschritt` und `pruefeFarbschlag` nutzen Geräte, Befund, Zertifikate und Zuchtnotizbuch, nie den echten Genotyp. Erst `meldeFarbschlagAn` lässt den Verband am echten Erbgut prüfen: Anerkennung oder Ablehnung mit Bescheid (Brief `verband`, Grund, nicht reinerbige Tiere beim Namen); die Prüfgebühr ist in beiden Fällen bezahlt.

| Funktion | Zweck | Prüfung |
|---|---|---|
| `farbschlagKandidaten(art)` | Ausprägungen, die in Frage kommen (`{ art, locus, allel, merkmal, auspraegung }`) | |
| `farbschlagFortschritt(stand)` | je Kandidat der Arten der eigenen Zucht: `tiere` (nach Wissen des Spielers reinerbig), `inzuchtZuHoch`, `generationen`, `traeger`, `erfuellt`, `bereit`, `anerkannt`, `fehlt` (Texte, Inzucht als Prozent: „ab 25 %“) – **nur Bekanntes** | |
| `meldeFarbschlagAn(stand, { art, locus, allel, name }) → FarbschlagBescheid` | Anmeldung: `{ stand, farbschlag (oder null), ablehnung (Grund oder null), gebuehr, rufAenderung, rufGedeckelt }` – Prüfgebühr immer, Verbandsprüfung am **echten** Genotyp | `pruefeFarbschlag` – **nach dem Wissen des Spielers** (Kandidat, Name, `bereit`, Geld für die Prüfgebühr) |
| `anerkannteFarbschlaege(stand, art?)` | für Standardtafel und Kontor | |

## Nachwuchs-Vorschau (Erbfolge-Abakus)

`nachwuchsVorschau(stand, mutter, vater, anzahl = 4) → { kinder: [{ geschlecht, aussehen, auspraegungen }], unbekannt, bekannteLoci, grundlage }` – nur mit Erbfolge-Abakus (`Spielfehler` `keinAbakus`). Gezogen wird nur aus Genen, die bei beiden Eltern bekannt sind (`PROGNOSE_LOCI`: Farbe, Muster, Bauplan, Kopf); alle übrigen Loci kommen vom typischen Vertreter der Art, nicht von den Eltern. `unbekannt` nennt die Bereiche des Bildes mit unbekannten Genen (`'farbe' | 'muster' | 'kopf' | 'koerper' | 'fluegel'`, `NACHWUCHS_VORSCHAU.bereiche`) – dort zeichnet die App Fragezeichen. Deterministisch aus Weltsamen, Eltern und Woche, ohne den Zufallszustand zu verbrauchen; der Vater kann Rückdecker oder Deckrüde sein.

### Ritual (nach 1.0, im Spiel gesperrt)

Regel (arten-und-hybride.md, `RITUAL` in `daten/verwandtschaft.ts`): Ein Ritual wirkt **je Verpaarung**. Es macht Kreuzungen mit `ritualNoetig` (Distanz ab 5, Element-Gegensatz) möglich und hebt **für dieses Gelege** die Unfruchtbarkeit der Eltern auf, die selbst aus einer Ritual-Kreuzung stammen: `elternFruchtbarkeit(drache, mitRitual)` zählt dann `RITUAL.fruchtbarkeitMitRitual` (1) statt ihres `fruchtbarkeitsFaktor` (0,05 bzw. 0,02). Ohne Ritual bleiben sie praktisch steril; fern gekreuzte Hybride ohne Ritual (Distanz 4, Faktor 0,1) gewinnen nichts. Erkannt wird die Herkunft am Feld **`Drache.ausRitual`** (`Ei.ausRitual`, gesetzt von `legeEier`, wenn die Kreuzung ein Ritual braucht; der Schlüpfling erbt es). Ältere Stände brauchen keine Migration: Ohne Ritual gab es nie eine solche Kreuzung. Das spätere Ritual muss nur `gelegeChance(…, mitRitual = true)` setzen; `pruefeVerpaarung` sperrt die Aktion weiter („nur mit einem Ritual (noch nicht verfügbar)“).

Gemessen (Woche 0 = Frühling, Hybrid-Fixierung 0,1 je Keimzelle): Kreuzung Glutdrache × Lindwurm mit Ritual 0,24, Funkendrache × Himmelsdrache 0,18. Zwei Ritual-F1 untereinander ohne Ritual 0,0019 bzw. 0,0003, mit Ritual 0,75 bzw. 0,83. Bis zu einem Ei mit fixiertem Hybrid-Allel braucht gezielte Zucht im Mittel 3,7 Gelege (Magma, F1-Mutter mit 1–2 Eiern; Median 3) bzw. 2,9 (Polarlicht, 2 Eier; Median 2). Eine F1-Mutter mit nur einem Ei je Gelege bräuchte für Magma ≈ 5,3 Gelege. Ihre Kinder (F2) sind untereinander wieder fruchtbar (≈ 0,9–0,95).

## Offene Entscheidungen

`offeneEntscheidungen(stand) → OffeneEntscheidung[]` `{ art, text, bezug, frist, dringend }`, dringende zuerst. „Weiter“ hält bei jedem Eintrag einmal (siehe „Zeit im Fluss“; das legebereite Weibchen einmal je Legepause):

| `art` | Wann | `bezug` / `frist` |
|---|---|---|
| `eiLagert` | ungebrütetes Ei (ins Nest oder an einen Halter) | Ei-ID; letzte Woche vor der automatischen Abgabe |
| `namenGeben` | unbenannter Schlüpfling | Drachen-ID |
| `kinderstube` | erwachsenes Jungtier in der Kinderstube | Drachen-ID; letzte Woche der Bedenkzeit |
| `verpaarung` | legebereites Weibchen mit mindestens einem möglichen Partner (eigen, Rückdeckung, Deckrüde) | Drachen-ID |
| `zuchtbuch` | ungelesener Schlupfbrief eines lebenden, nicht eingetragenen Schlüpflings | Brief-ID |
| `farbschlag` | Farbschlag nach dem Wissen des Spielers anmeldbar | „Art:Locus:Allel“ |

Festtage sind keine Entscheidung im Sinne dieser Liste (siehe `naechsterFesttag`, `anschlagbrett`); als Halt kommen sie aus `haltInfo`.

## Rassestandard und Standardtafel (ADR 0011)

Der Standard einer Art beschreibt ein **Ideal**: drei Artmerkmale (Körperbau, Hörner, Rumpflänge – erfüllt fast jedes Wildtier der Art, sie halten die Arten in der offenen Klasse auseinander) und **sieben Zuchtziele**, deren Ideal-Allele im Wildbestand nur 10–30 % häufig sind. Wildtiere erreichen 50 / 56 / 64 % Standardtreue (5 % / Median / 95 %, ein Test prüft das je Art), eine durchgezüchtete Linie nahe 100 %. Daten: `IDEALSTANDARD` (Ideal-Allele, Gewichte, Toleranzen je Art), `STANDARD_MERKMALE` (Anzeigename, Messung, Toleranz, Locus), `STANDARD_REIHENFOLGE`, `STANDARD_ERFUELLT` (0,9) / `STANDARD_NAH` (0,5). Lindwurm und Himmelsdrache haben noch keinen Idealstandard (`DURCHSCHNITTSSTANDARD`: der typische Vertreter).

| Art | Zuchtziele (rezessiv kursiv) |
|---|---|
| Funkendrache | Grundton Bernstein, *Rücken glatt*, *Quaste*, *Streifen*, Spannweite groß, Schnauze lang, Kontrast mittel |
| Glutdrache | Grundton Karmin, *Keulenschwanz*, *Streifen*, Spannweite weit, Schnauze fein, Kontrast stark, Muster grob |
| Wyvern | Grundton Jade, *Rücken glatt*, *Netzmuster*, Spannweite riesig, Schnauze lang, Kontrast grell, Prachtkamm |

Intermediäre Zuchtziele sind bei Mischerbigen halb sichtbar, rezessive nur reinerbig (dafür braucht man das Labor). Albinos (farblos) treffen keinen Grundton.

| Funktion | Zweck |
|---|---|
| `rassestandard(art)` | **Standardtafel**: `{ art, name, ideal: Aussehen, idealstandard, merkmale: StandardEintrag[] }`. `ideal` ist das Aussehen des Idealdrachen (typischer Vertreter, Ideal-Allele reinerbig) zum Zeichnen; je Merkmal `{ merkmal, name, gewicht, zuchtziel, ideal (Text, z. B. „Bernstein“), erbgang: 'dominant' \| 'intermediaer' \| 'rezessiv' \| null }` (`ERBGANG_NAMEN`) |
| `standardvergleich(stand, drachenId, art?)` | eigener Drache im Vergleich, je Merkmal `{ …StandardEintrag, wert (Text, z. B. „zwischen Bernstein und Gold“), treffer 0–1, stufe: 'erfuellt' \| 'nah' \| 'abweichend' }`, dazu `standardtreue`, `erfuellt` / `zuchtziele` („5 von 7“). **Nur das Aussehen zählt** – ein verdeckter Träger sieht aus wie ein Nicht-Träger. Ohne `art`: Hauptart, bei Mischlingen der best passende Standard |
| `vergleicheAussehen(aussehen, art)` | derselbe Vergleich für ein beliebiges Aussehen (Händlerangebot, Zuchtbuch) |
| `standardtreue(aussehen, klasse)` | 0–100; offene Klasse: bester Standard der Slice-Arten |
| `idealPhaenotyp(art)`, `schauIdealwert(art)` | Phänotyp des Idealdrachen; sein Schau-Basiswert (Grundlage der NPC-Felder) |

## Wettbewerbe (ADR 0002, 0011, 0013, 0014)

### Saisonkalender: Festtage und Ligen

- **Acht Festtage je Jahr** (`FESTTAGE`): Wochen 2 Frühlingsfest, 5 Blütenfest, 8 Mittsommerfest, 11 **Meisterschaft**, 14 Erntefest, 17 Herbstmarkt, 20 Lichterfest, 23 Wintersonnwende. An jedem Festtag gibt es **je Liga Schau und Rennen**. Die Schau wechselt zwischen **Artklassen** (Wochen 2, 8, 14, 20) und offener Klasse, das Rennen das Streckenprofil.
- **Artklassen für jede Art:** An einem Artklassen-Festtag hat jede Art aus `ARTKLASSEN` (Funkendrache, Glutdrache, Wyvern) ihre eigene Schau je Liga (`J1-W2-dorf-schau-glutdrache`, „Frühlingsfest: Dorfschau (Glutdrache)“, Feld nur aus dieser Art) – zusammen 12 Veranstaltungen, an Festtagen der offenen Klasse 6. Jeder reinrassige Drache (Hauptart ab 75 %) startet in der Klasse **seiner** Art; so hat er an jedem Festtag eine Schau. Mischlinge starten nur in der offenen Klasse. `Festtag.klasse` ist `'art' | 'offen'`, `Festtag.artklassen` die Arten; `artklasse(festtag, liga, art)` und `veranstaltungFuer(stand, festtagId, liga, disziplin, drachenId)` liefern die passende Schau (`null` für Mischlinge an Artklassen-Festtagen). Alte Stände: Ergebnisse, offene Starts und Begegnungen mit der früheren ID `J1-W2-dorf-schau` bekommen beim Laden die ID der damaligen Artklasse.
- **Drei Ligen** (`LIGEN`, `LIGA_REIHENFOLGE`), alle ganzjährig:

| Liga | Ruf ab | Ruf bis (`rufBis`) | Startgebühr | Preisgeld 1–3 | Ruf 1–3 | Meistertitel |
|---|---|---|---|---|---|---|
| Dorf | 0 | 25 | 15 (wird bei leerer Truhe angeschrieben) | 190 / 110 / 70 | 1 / 1 / 0 | Dorfmeister |
| Regional | 25 | 60 | 40 | 320 / 190 / 110 | 1 / 0 / 0 | Regionalmeister |
| Königlich | 60 | 100 | 70 | 480 / 290 / 170 | 1 / 0 / 0 | Königlicher Meister |

- **Ruf-Deckel je Liga:** Platzierungen und Jahres-Ehrungen einer Liga bringen nur Ruf, solange der Ruf unter `rufBis` liegt, und höchstens bis dahin (`ligaRuf(ruf, liga, punkte)`). **Je Festtag zählt für den Ruf nur der beste eigene Platz** (was an diesem Festtag schon vergeben ist, wird abgezogen; `StartErgebnis.rufAmFesttagVergeben`, Text `RUF_JE_FESTTAG_TEXT`) – so macht ein Stall voller Spitzentiere nicht dreimal so schnell bekannt. Schluckt der Deckel Ruf, steht das im Ergebnis (`StartErgebnis.rufGedeckelt`, `Ehrung.rufGedeckelt`), in den Folgen von Urkunde, Ehrung und Einladung („Kein Ruf mehr aus der Dorfliga“) und am Anschlagbrett (`AnschlagEintrag.rufHinweis`, Zustand `rufDeckelText(ruf, liga)`: „Die Dorfliga bringt dir keinen Ruf mehr.“; die Grenze selbst erklärt die App).
- **Ruf aus Zucht und Handel** (Halterbriefe, Vermittlung, Verkauf, Farbschlag) reicht nur bis zum Deckel der höchsten Liga, in der das Gestüt schon auf dem Podest stand – ohne Podest bis 25 (`zuchtRufDeckel`, `zuchtRuf(stand, punkte)`, Zustand `zuchtRufText`: „Für mehr Ruf aus der Zucht fehlt ein Podestplatz in der Regionalliga.“). So hebt die Zucht ein Gestüt nicht an der Leiter vorbei. Rufverlust (Verkauf schlechter Tiere, Gönner) gilt immer. `vermittleDrache` liefert dazu `rufGedeckelt`.

- **Meisterschaft** (Woche 11): Preisgeld mal 1,5 (`MEISTERSCHAFT`), der Sieger bekommt zusätzlich den Titel „Dorfmeister Schau, Jahr 1“ usw. (`meistertitel(liga, disziplin)`), Lebensbuch und Urkunde erwähnen ihn. `Veranstaltung.meisterschaft`, `Pokal.meisterschaft`.

| Funktion | Zweck |
|---|---|
| `festtagInWoche(woche)` | `Festtag \| null`: `{ id, woche, jahr, wocheImJahr, jahreszeit, name, meisterschaft, klasse, strecke, veranstaltungen }` |
| `festtag(id)`, `festtageImJahr(jahr)`, `naechsterFesttag(woche)`, `festtagVorschau(stand, anzahl = 3)` | Kalender und Vorschau (ab der aktuellen Woche) |
| `veranstaltungenInWoche(woche)`, `kalenderVorschau(stand, wochen)`, `veranstaltung(id)` | wie bisher; `Veranstaltung` hat neu `festtag` und `meisterschaft` |
| `anschlagbrett(stand)` | **Anschlagbrett**: Festtag dieser Woche bzw. der nächste (`heute`), je Veranstaltung `{ veranstaltung, zugang (Ruf-Grund oder null), rufHinweis (Ruf-Deckel oder null), genannt }`, dazu `nennungen` |
| `nennungen(stand, festtagId)` | eigene Starts des Festtags `{ startId, drachenId, veranstaltungId, fuehrung, gewertet }`, `frei`, `selbstGefuehrt` (Drachen-ID) |
| `festtagNennbar(stand, festtagId)`, `offenerSelbstStart(stand, festtagId)`, `festtagErledigt(stand, festtagId)` | ob noch ein eigener Drache nennbar ist; Start-ID des selbst geführten Starts, der noch auf das Minispiel wartet (oder `null`); beides zusammen ergibt „erledigt“ für den Halt |

### Nennen, selbst führen, auswerten

1. **Nennungen:** höchstens **drei Starts je Festtag** (`NENNUNGSLIMIT`, über alle Ligen und Disziplinen), **je Drache ein Start**.
2. **Ein selbst geführter Start je Festtag** (`SELBST_GEFUEHRT_JE_FESTTAG`, ADR 0014): Diesen führt der Züchter im Minispiel (oder im Assistenzmodus mit p = 0,5), und nur er stärkt die Bindung. Alle übrigen Starts führt das **Personal**: der beste Coach der Disziplin, sonst der Stallbursche. Erwartungswert des p: **0,40 + 0,05 · Skill** (`COACH`, `erwartungP(skill)`; Stallbursche 0,40, Coach der Stufe 3: 0,55).
3. `bereiteStartVor(stand, veranstaltungId, drachenId, { fuehrung? }) → { stand, vorbereitung }` – Prüfung `pruefeStart` (Halbstarke und älter, keine Ruheständler, Woche, Ruf, Artklasse, je Drache einmal je Festtag, drei je Festtag, Geld außer in der Dorfliga). `fuehrung`: `'selbst'` oder `'personal'`; ohne Angabe selbst, solange an diesem Festtag noch keiner selbst geführt wird, sonst Personal. Selbst führen, wenn schon vergeben, wirft `selbstGefuehrtVergeben` – vorher prüfen mit `pruefeSelbstFuehren(stand, festtagId)` bzw. `startaussicht(...).selbstMoeglich`.
4. `setzeFuehrung(stand, startId, fuehrung)` – Prüfung `pruefeFuehrung(stand, startId, fuehrung)`: einen offenen Start umstellen (z. B. doch einen anderen Drachen selbst führen).
5. `werteStartAus(stand, startId, p) → { stand, ergebnis, bindungsmomente }`: `p ∈ [0, 1]` **nur beim selbst geführten Start** (sonst `Spielfehler` `personalFuehrt`), `'coach'` lässt das Personal führen (auch einen selbst geführten Start, der dann nicht mehr als selbst geführt zählt). Danach wie bisher Erfahrung, Bindung (nur selbst geführt), Lebensbuch, Titel, Urkunde; neu Meistertitel und die **Begegnungen** mit den Rivalen-Gestüten.

Nicht ausgewertete Starts führt `beendeWoche` mit dem Personal zu Ende (Ereignis „… (Personal)“).

`Startvorbereitung` (auch `startvorbereitung(stand, startId)`): wie bisher `start` (neu mit `fuehrung`, `festtag`), `veranstaltung`, `drache`, `werte`, `basiswert`, `korridor`, `einfluesse`; **geändert:** `gegner: GegnerAnzeige[]` (ohne Zahlen), `personal: { name, skill, erwartungP } | null` statt `coach`; neu `fuehrung`, `gemessen`; `assistenzmodus` ist nur beim selbst geführten Start `true`.

### Startaussicht (ADR 0001, 0014)

`startaussicht(stand, veranstaltungId, drachenId) → Startaussicht` – reine Abfrage, auch wenn die Nennung nicht geht (`grund` wie `pruefeStart`):

- **Immer:** `einschaetzung` (`'favorit' | 'podium' | 'aussenseiter' | 'chancenlos'`, `EINSCHAETZUNG_NAMEN`), `text`, `einfluesse` (Bindung, Eigenheiten als Text; Techniken und Schauvorbereitung mit `basis`), `gegner: GegnerAnzeige[]` = `{ name, gestuet, art, bekannt: Begegnung | null, bekanntText }`, `teilnehmer`, `startgebuehr`, `gestundet`, `selbstMoeglich`, `assistenzmodus`.
- **Ohne Messstand** (`gemessen: false`): `zahlen: null`, Text nur in Worten („Podestkandidat.“).
- **Mit Messstand oder Talentspäher der Stufe 3** (`startzahlenSichtbar(stand)`, `gemessen: true`): `zahlen = { basiswert, korridor, bestenfalls, schlechtestenfalls, stufen (p = 0,3 / 0,5 / 0,8, Daten AUSSICHT_STUFEN), personal }`, Text mit Plätzen („Podestkandidat: je nach Spiel Platz 1 bis 5 von 8.“; die App zeigt den Teil nach dem Doppelpunkt).
- **Zahlen zu Gegnern nur aus früheren Begegnungen:** `stand.wettbewerb.begegnungen` merkt je Rivalen-Gestüt, Liga und Disziplin die letzte Begegnung (`Begegnung` = `{ gestuet, liga, disziplin, woche, veranstaltungId, veranstaltung, drache, art, platz, teilnehmer, ergebnis, unserPlatz }`). `letzteBegegnung(stand, gestuet, liga, disziplin)`, `begegnungsText(b)` („Frühling, Jahr 1: Funkel Platz 2 von 9 mit 71,4 – hat uns geschlagen (wir: Platz 3)“).

Gerechnet wird ohne das kleine Rauschen und ohne die verborgene Tagesform der Gegner; gewertete eigene Starts derselben Veranstaltung zählen mit.

### Basiswert, Korridor, Garantie

- Basiswert B = Attribute · Tagesform (Erschöpfung · Stimmung) · (1 + 0,08 · Erfahrung/100) · **Altersfaktor** · **Techniken** (+2 % je passender Technik, `Basiswert.technik`) · **Schauvorbereitung** (nur Schau am vorbereiteten Festtag, `Basiswert.vorbereitung`) – der Altersfaktor auch in der Schau (`Basiswert.alter`; im Rennen steckt er wie bisher in der Ausprägung). `schauwert(werte, praesentation)` ist die gemeinsame Schau-Formel. Gewichte (`SCHAU`): Standardtreue 0,65, Glanz 0,15, Symmetrie 0,1, Seltenheit und Gelassenheit je 0,05, dazu der Präsentationsbonus – die Schau richtet sich vor allem nach dem Standard, damit gezielte Zucht sichtbar Ertrag bringt.
- Korridor `[B · (1 − u), B · (1 + o)]`; Bindung und Eigenheiten verschieben nur o (unverändert).
- **Verborgene Tagesform der Gegner:** je Gegner und Veranstaltung fest, etwa ± 3 % (`NPC_TAGESFORM`), wirkt erst in der Wertung. `Gegner.erwartet` ist das Ergebnis ohne sie (damit rechnet die Einschätzung), `Gegner.ergebnis` das in der Wertung. **Nicht vor dem Start anzeigen** – `gegnerfeld` ist für Wertung, Tests und Werkzeuge.
- **Garantie (ADR 0002) – exakt:** Jedes Ergebnis, eigenes wie fremdes, wird auf den Korridor seines Drachen begrenzt; Rauschen und Tagesform verschieben nur die Lage *im* Korridor. Liegt die Untergrenze eines Drachen über der Obergrenze eines anderen, ist die Reihenfolge deshalb unabhängig von p, Rauschen und Tagesform (Tests: eigene Drachen gegen das Feld und alle NPC-Paare).

### NPC-Felder: Rivalen-Gestüte

- Acht Rivalen-Gestüte (`RIVALEN`: Name, Lieblingsart, Stärke ± 2 %); **je Veranstaltung schicken sieben von ihnen je einen Drachen.** In der offenen Klasse und im Rennen schicken sie mit 50 % (`RIVALE_SCHWERPUNKT`) ihre Lieblingsart.
- **Schau aus dem Standard abgeleitet:** NPC-B = `schauIdealwert(art)` · Anteil der Liga (`NPC_FELD[liga].schau`: Dorf 0,57 ± 0,11 – ein gemischtes Feld –, Regional 0,75 ± 0,03, Königlich 0,86 ± 0,025, normalverteilt) · Stärke des Gestüts · Erfahrungsfaktor (offene Klasse +2 %). Der Idealwert ist der Schau-Basiswert des Idealdrachen bei Rivalen-Haltung (`NPC_SCHAU_HALTUNG`): Funkendrache 95,5, Glut und Wyvern 94,2.
- **Rennen:** Rennwerte der Art (`NPC_ARTWERTE[art].rennen`) · Niveau der Liga (`NPC_FELD[liga].rennen`: 0,8 / 1,05 / 1,18; im Dorf haben so auch Funkendrachen eine Chance); höhere Ligen locken mehr Wyvern an.
- Erfahrung, Coach-Skill und Bindungsstufen der NPCs steigen mit der Liga (`NPC_FELD`).
- Startwerte (abgestimmt mit der Langzeit-Probe): Die Gründer sind in der Dorfliga von Anfang an oft Podestkandidaten (etwa die Hälfte „Podestkandidat“ oder „Favorit“ beim ersten Festtag), trainiert gewinnen sie dort etwa ein Drittel ihrer Starts, in der Regionalliga kommen sie auch nach einem Jahr Training kaum aufs Podest (unter 10 % bei durchschnittlichem Spiel).

### Jahreswertung der Gestüte (ADR 0013)

Je Liga und Disziplin bekommen das eigene Gestüt und die Rivalen bei jeder Veranstaltung Punkte für Platz 1–4 (5 / 3 / 2 / 1, `JAHRESWERTUNG.punkte`). An Artklassen-Festtagen zählt je Gestüt nur sein **bester Platz in einer der Artklassen** (so bringt ein Festtag jedem Gestüt höchstens einmal Punkte je Liga und Disziplin). Die NPC-Plätze stehen fest, auch ohne eigenen Start.

| Funktion | Zweck |
|---|---|
| `jahreswertung(stand, jahr?)` | `{ jahr, gewertet, ausstehend, tabellen }`, je Tabelle (Liga × Disziplin) die `rangliste` aller neun Gestüte `{ gestuet, eigen, punkte, plaetze: [1., 2., 3., 4.], rang }`; gewertet sind Festtage vergangener Wochen |
| `wertungsRangliste(stand, veranstaltung)` | vollständige Rangliste einer Veranstaltung (Gegner mit Tagesform, eigene Starts) |
| `wertungsTitel(liga, disziplin)` | „Gestüt des Jahres – Dorfliga Schau“ |

**Ehrung am Ende der Woche 24** (in `beendeWoche`): Brief des Verbands (`art: 'ehrung'`) mit den drei Besten jeder Wertung. Ist das eigene Gestüt darunter, gibt es Preisgeld und Ruf (`JAHRESWERTUNG.ehrung`: Dorf 200 / 120 / 60 Gold und Ruf 1 / 0 / 0, Regional 400 / 240 / 120 und 1 / 0 / 0, Königlich 600 / 360 / 180 und 1 / 0 / 0; Ruf nur unter dem Deckel der Liga), gemerkt in `stand.wettbewerb.ehrungen` (`Ehrung` = `{ jahr, liga, disziplin, rang, punkte, preisgeld, ruf, rufGedeckelt? }`).

### Archiv der Ergebnisse

Im Wochenablauf (und beim Laden eines Version-4-Stands) kürzt `archiviereWettbewerb` die `rangliste` jedes Ergebnisses, das mindestens ein Spieljahr alt ist (`ERGEBNIS_ARCHIV = { nachWochen: 24, podest: 3 }`): Es bleiben die ersten drei Plätze und die eigenen Drachen, jeweils mit **`Platzierung.platz`** (Platz in der vollständigen Liste). Platz, Teilnehmerzahl, Pokale, Titel, Begegnungen (`letzteBegegnung`) und Jahreswertung hängen nicht an der vollständigen Liste. **Anzeige:** `ranglistenZeilen(ergebnis) → { zeilen: [{ platz, eintrag, lueckeDavor }], gekuerzt, lueckeDanach }` – nie `index + 1` annehmen. Einzeln: `archivierteRangliste(rangliste)`, `archiviereErgebnisse(ergebnisse, woche)`.

### Pokale

**`pokale(stand, drachenId?)`** → `Pokal[]` `{ veranstaltungId, veranstaltung, disziplin, liga, meisterschaft, drachenId, drache, platz, woche, art: 'gold' | 'silber' | 'bronze' }` für die Rosetten (Boxtür) und als Grundlage der Trophäen – aus den gespeicherten Ergebnissen (`StartErgebnis` hat jetzt `veranstaltung`, `liga`, `disziplin`, `festtag`, `meisterschaft`, `fuehrung`).

### Trophäen: Stapel und Auswahl (`trophaeen.ts`)

Das Regal im Kontor zeigt höchstens `TROPHAEEN.regalPlaetze` (8) Stücke. Gleiche Pokale und Rosetten bilden einen **Stapel**, besondere Erfolge sind **Einzelstücke**.

| Funktion | Zweck | Prüfung |
|---|---|---|
| `trophaeen(stand)` | alle Stücke, wertvollste zuerst: `Trophaee` = `{ schluessel, art, name, liga, disziplin, platz, stufe, anzahl, einzelstueck, woche, drachen }` | |
| `ausgestellteTrophaeen(stand)` | die Stücke im Regal: die Wahl des Spielers, sonst die ersten 8 aus `trophaeen` | |
| `trophaeenGewaehlt(stand)` | ob der Spieler selbst gewählt hat | |
| `stelleTrophaeenAus(stand, schluessel[] \| null)` | Regal bestücken; `null` = wieder automatisch (Feld entfällt). `Spielfehler` `trophaeenAuswahl` | `pruefeTrophaeenAuswahl(stand, schluessel)`: höchstens 8, keine Doppelten, nur vorhandene Schlüssel |

- **Stapel** (`art` `'pokal'` bei Platz 1, sonst `'rosette'`): je Liga × Disziplin × Platz, Schlüssel `stapel:<liga>:<disziplin>:<platz>`, `anzahl` = wie oft gewonnen, `drachen` = Namen ohne Doppelte, neueste zuerst.
- **Einzelstücke:** Sieg einer Meisterschaft (`'meisterpokal'`, `meister:<veranstaltungId>`, „Dorfmeister Schau, Jahr 1“; zählt nicht zusätzlich im Stapel), jede Ehrung der Jahreswertung (`'ehrenteller'`, `ehrung:<jahr>:<liga>:<disziplin>`, Rang 1 „Gestüt des Jahres – …“, `platz` = Rang), jeder anerkannte Farbschlag (`'urkunde'`, `farbschlag:<id>`).
- **Wert:** Einzelstücke zuerst, dann Königlich vor Regional vor Dorf (Farbschlag ohne Liga zuletzt unter den Einzelstücken), Platz 1 vor 2 vor 3, dann das jüngere.
- **Spielstand:** `stand.wettbewerb.ausgestellt?: string[]` – optional; fehlt es (auch bei allen älteren Ständen), gilt die automatische Wahl. Keine neue Spielstand-Version. Stücke einer Wahl, die es nicht mehr gibt, fallen beim Anzeigen still heraus.

## Post

`stand.post: Brief[]` (neueste zuletzt, höchstens `POST_MAX` = 200; davon höchstens `ZEITRAUM_BRIEFE_MAX` = 30 Berichte über einen Zeitraum – ältere, zuerst gelesene, fallen heraus; beide Startwerte in `daten/post.ts`): `{ id, woche, absender, betreff, ton?, text, folgen?, art, gelesen, drachenId?, veranstaltungId?, festtagId?, eiId?, halterId? }`. Absätze im Text durch Leerzeilen, Aufzählungen mit „– “ (nur der Bericht über den Zeitraum); **einfache Zeilenumbrüche innerhalb eines Absatzes sind echte Zeilen** (Briefschluss `briefschluss(gruss, name)`: „Herzliche Grüße aus Heiligenbronn“, darunter „Pfarrer Anselm“) – die Anzeige muss sie umbrechen.

**Folgen (`folgen?: readonly string[]`, ADR 0016):** Was ein Brief für das Spiel bedeutet, steht nicht im Brieftext, sondern als kurze Zeilen in `folgen` – z. B. „Preisgeld 190 Gold“, „Ruf +1“, „Kein Ruf mehr aus der Dorfliga“, „Jahresbeitrag 60 Gold“. Die App zeigt sie unter dem Brief. Briefe ohne Folgen (und ältere Spielstände) haben kein Feld.

| Art | Wann | `folgen` |
|---|---|---|
| `zeitraum` | **bei jedem Halt** vom Stallburschen: höchstens sechs kurze Zeilen über die Zeit seit dem letzten Halt, Wichtiges zuerst (Warnungen, Abschied, Schlupf, Bindung, Ergebnisse …, zuletzt Notizbuch und Händler), Gleichartiges zusammengefasst, der Rest als „Dazu N kleinere Neuigkeiten.“; ohne Ereignisse „Eine ruhige Woche im Gestüt.“ Was jetzt ansteht, zeigt `haltInfo` | Ausgaben, Truhe |
| `wochenbrief` | nur noch in alten Spielständen | – |
| `bindungsmoment` | Szene beim ersten Erreichen von „Verbunden“ bzw. „Seelenband“ (`drachenId`); Darstellung über `bindungsmomentInfo` | neue Möglichkeit (Reiten, Ziele, Begleiten) |
| `einladung` | in jeder Festtagswoche (`festtagId`): kurze Einladung mit Art der Schau und Strecke des Rennens; nach einem Spieljahr (`EINLADUNG_AUFBEWAHREN_WOCHEN` = 24) räumt der Wochenablauf sie fort (`raeumeEinladungenAuf`) | je Liga Startgebühr und Siegprämie bzw. „ab Ruf 25“, „kein Ruf mehr“; Artklassen |
| `urkunde` | bei jedem Sieg; Anerkennung eines Farbschlags | Preisgeld, angeschriebenes Nenngeld, Ruf bzw. warum er ausbleibt |
| `verband` | Eintragung eines Schlüpflings (mit Besonderheit), Jahresbeitrag, Bescheid über einen abgelehnten Farbschlag (mit Grund im Text) | Jahresbeitrag und Zahl der Tiere; einbehaltene Prüfgebühr |
| `schlupfbrief` | ein Ei ist beim Halter geschlüpft (`drachenId`, `eiId`, `halterId`) oder war taub (nur `eiId`); Darstellung über `schlupfbriefInfo` | – |
| `halterbrief` | Erfolg eines eingetragenen Halter-Tiers | Ruf +1 (unter dem Deckel für Zucht und Handel) |
| `ehrung` | Jahreswertung der Gestüte (Woche 24); nur die eigene Ehrung, die Ranglisten liefert `jahreswertung` | je Ehrung Preisgeld und Ruf |
| `abschied` | Abschied eines Drachen (bei Haltern nur eingetragene, Absender der Halter) | Porträt, freier Schwerpunkt bzw. freier Platz im Zuchtbuch |
| `mitteilung` | Willkommensbrief | – |

**Ton (`ton?: BriefTon`, `'amtlich' | 'alltag'`; [Texte und Hilfen](../../../../design/oberflaeche/texte-und-hilfen.md#ton-der-briefe)):** Sehr offizielle Briefe siezen und sind gehoben formuliert (`amtlich`: „Der Verband beehrt sich, Ihnen …“, Höflichkeitsformen groß, Grußformel `AMTLICHER_GRUSS` „Mit vorzüglicher Hochachtung“). Alltägliche Post duzt schlicht und freundlich (`alltag`). In keinem Brief steht Umgangssprache. Der Ton steht **nur** in `BRIEF_TON` (`daten/post.ts`, je Briefart mit Begründung); `schreibeBrief` setzt ihn an jeden neuen Brief, `BriefEntwurf` hat kein Feld dafür. Briefe aus älteren Spielständen haben kein Feld und gelten als `alltag` (`briefTon(brief)`); eine neue Spielstand-Version ist dafür nicht nötig. Die Zeilen in `folgen` sind Zustände ohne Anrede.

| Ton | Briefarten | Absender |
|---|---|---|
| `amtlich` | `urkunde`, `ehrung`, `verband` | Festkomitee (Siegerurkunde), Verband (Farbschlag-Urkunde und -Bescheid, Eintragung, Jahresbeitrag, Jahreswertung) |
| `alltag` | `einladung`, `schlupfbrief`, `halterbrief`, `abschied`, `zeitraum`, `wochenbrief`, `mitteilung`, `bindungsmoment` | Festkomitee (Einladung), Halter, Stallbursche Jost, „Aus dem Lebensbuch“ |

**Textregeln (ADR 0016, [Texte und Hilfen](../../../../design/oberflaeche/texte-und-hilfen.md)):** Der Kern liefert Zustände, Gründe, Beschriftungen und Erzählung, aber keine Regel-Erklärungen – die stehen im Erklär-Katalog der App. Briefe erzählen in höchstens etwa 60 Wörtern, ohne Regeln und Zahlenkolonnen; Halt-Texte und Gründe sind ein Satz mit höchstens zwölf Wörtern und sagen, was ansteht bzw. was fehlt („Kein freies Nest.“); Beschreibungen in den Daten sagen in einem Satz, was etwas ist oder tut; Ausflugsszenen höchstens etwa 80 Wörter, Wahlen höchstens fünf, Ergebnisse höchstens etwa 30. Anrede „du“, in Briefen nach ihrem Ton; feste Begriffe aus „Texte und Hilfen“. `test/spiel/texte.test.ts` hält die Grenzen fest (mit etwas Luft) und prüft den Ton: Jeder Brief hat seinen Ton aus `BRIEF_TON`, amtliche Briefe enthalten keine du-Formen und sprechen mit großgeschriebenem „Sie“, „Ihr“ oder „Ihnen“ an, Alltagsbriefe enthalten keine Sie-Anrede, und kein Brief enthält ein Wort aus der Liste umgangssprachlicher Wörter.

`markiereGelesen(stand, briefId)`, `markiereAlleGelesen(stand)`, `ungelesenePost(stand)` (Höhe des Poststapels, Zahl am Postsymbol).

## Markt, Labor, Personal

| Funktion | Zweck | Prüfung |
|---|---|---|
| `angebotsInfo(stand, angebotId)` | was man vor dem Kauf sieht: Aussehen, grobe Art, Alter, Zertifikate, Preis | |
| `kaufeDrache(stand, angebotId)` | braucht Geld und **eine freie Box** | `pruefeKauf` |
| `verkaufspreis(stand, id)`, `verkaufeDrache(stand, id) → { stand, erloes, rufAenderung }` | Preisformel mit Marktsättigung, Erfahrung, Kontor- und **Ruf-Aufschlag**; Lebensbuch „Abgabe“. Marktwert = Grundwert · (`MARKT.qualitaetSockel` 0,68 + `qualitaet`) · …: Der Sockel (vorher 0,5) gleicht aus, dass `qualitaet` seit dem Idealstandard die Standardtreue am Ideal misst (typisches Wildtier ≈ 0,52 statt 0,70) – das Preisniveau typischer Tiere ist wie vorher | |
| `rufFaktor(ruf)` | Ruf-Aufschlag auf Verkaufserlöse (Drachen und Eier): +0,25 % je Punkt über 20, bei Ruf 100 also 1,2 (Daten `RUF`) | |
| `kaufeGeraet(stand, geraet)` | Geräte (`GERAETE` mit Preis, `ort`, `stellplaetze`) | `pruefeGeraetekauf` (Laborplatz, Geld) |
| `belegteStellplaetze(stand)` | belegte Labor-Stellplätze | |
| `personalKandidaten(stand)`, `stellePersonalEin`, `entlassePersonal` | Coaches (Rennen/Schau) und Wissenschaftler (Talentspäher, Tierärztin). Coaches führen die Starts, die der Züchter nicht selbst führt; Gehälter so, dass sich ein Coach der Stufe 3 (15 Gold/Woche) mit zwei regelmäßigen Startern trägt, Stufe 6: 30 | |
| `prognose(stand, mutter, vater)` | nur mit Erbfolge-Abakus und nur für Loci, die bei beiden Eltern bekannt sind (jetzt auch Muster-, Bauplan- und Kopfgene, `PROGNOSE_LOCI`; Parameter-Loci mit Ausprägung „zwischen …“); Vater auch Rückdecker oder Deckrüde | |
| `nachwuchsVorschau(stand, mutter, vater)` | gezeichnete mögliche Kinder (siehe oben) | |

**Ruf im Slice:** Regionalliga ab 25, Königliche Liga ab 60 (`LIGEN[liga].rufMindestens`); Ruf bringen Platzierungen und Ehrungen nur unter dem Deckel ihrer Liga (`rufBis`: 25 / 60 / 100), Zucht und Handel bis zum Deckel der höchsten Liga mit Podest, höchstens 60 (`RUF.zuchtHoechstens`, siehe „Wettbewerbe“); Ehrung der Jahreswertung, Verkaufserlöse über `rufFaktor`, und ab `RUF.namhafteZuchtAb` (50) bietet der Händler bei jeder Auffrischung ein zusätzliches Tier einer namhaften Zucht an (immer das letzte Angebot: Züchtertier, ausgewachsen, gut ausgebildet, mit Erfahrung und zwei Zertifikaten).

## Datenquellen für die Raumansichten

| Raum | Daten |
|---|---|
| Übersicht | `stand.gebaeude`, `gebaeudeInfo(stand, g)` (Gebäudestufe; Ausbau in den Bauplänen im Kontor), `ruhestaendler` (Sonnenwiese), **Hofbegleiter** `hofbegleiter(stand)` (Seelenband), `ungelesenePost` (Postbote), `kalender(stand.woche).jahreszeit`, Knöpfe „Weiter“ / „Nur eine Woche“ (`weiter`, `naechsteWoche`, `pruefeWeiter`) |
| Stall | `unterbringung(stand).boxen` und `.notunterbringung`; je Drache `sichtbareInfo` (Name, Stimmung, Zustand, Pokale), `planVon` (Trog), `aussehenVon` |
| Boxansicht | `sichtbareInfo` (Steckbrief, Lebensbuch, Eigenheiten, Vorlieben, Bindung, Techniken, Schwerpunkte, `reitbar`), `moeglicheZuwendung` (Schwerpunkte und besondere Tage mit Grund), `benenneDrache` (Namensschild) |
| Bruthaus | `bruthausInfo`, `unterbringung(stand).nester` und `.gelagerteEier`, Schierlampe = `stand.geraete.includes('schierlampe')`, Thermometer `setzeBruttemperatur`, Eier bei Haltern `eierBeiHaltern` |
| **Ei-Fenster** | `eiInfo` (Schale, Schierlampe, `geraete`, `gene`, `potenzial`, `erbkrankheiten`, `zuchtziele` zum Vergleichen, `besonderheit`), Knöpfe `bruteAus` / `pruefeAusbrueten` und `gibEiAb` / `pruefeEiAbgabe` (Erlös `eiPreis`), Brutpflege `pflegeBrut` / `pruefeBrutpflege` (`moeglicheZuwendung`) |
| **Kinderstube** (beim Bruthaus) | `unterbringung(stand).kinderstube`, `kinderstubeInfo` (Entscheidung, Erlöse), Knöpfe `behalteJungtier` / `pruefeBehalten`, `vermittleDrache` / `pruefeVermittlung`, `verkaufeDrache` |
| Labor | `stand.geraete`, `GERAETE[g].stellplaetze`, `GERAETE[g].amEi`, `gebaeudeInfo(stand, 'labor')`, `stand.personal`; Abakus: `prognose`, `nachwuchsVorschau` |
| Kontor | `stand.post`, `ausgestellteTrophaeen(stand)` (Regal) und `trophaeen(stand)` (Trophäenfenster), Bautisch: `gebaeudeInfo`/`pruefeAusbau` je Gebäude, Kalender (`festtagVorschau`, `kalenderVorschau`), Finanzen (`bericht.finanzen`), Jahreswertung (`jahreswertung(stand)`, `stand.wettbewerb.ehrungen`), Standardtafel (siehe unten) |
| **Schlupfbrief** (Post) | `schlupfbriefInfo(stand, briefId)` (Bild beim Schlupf bzw. taubes Ei, Halter, Besonderheit), Knopf „ins Zuchtbuch“ `trageInZuchtbuchEin` / `pruefeEintragung` |
| **Zuchtbuch** (Kontor) | `zuchtbuch(stand)` (Porträts mit `aussehen`, Stammbaum über `eltern`/`generation`, Inzucht, Halter, Eintrag, bekannte Gene), `HALTER` (Profile), `freieZuchtbuchPlaetze`, Knöpfe `trageInZuchtbuchEin` (mit `ersetzt`), `trageAusZuchtbuch` |
| **Deckkatalog** (Verbandshaus) | `deckkatalog(stand)` (Aussehen, Zertifikate, Gebühr, genutzt), `verpaarungsvorschau(stand, w, rüde)`, `prognose` / `nachwuchsVorschau` (mit Abakus), Knopf `verpaareDrachen` / `pruefeVerpaarung`; Rückdecker aus `zuchtbuch(stand)` (`rueckdecker`), `rueckdeckungenImJahr` |
| **Farbschlag** (Standardtafel, Verbandshaus) | `farbschlagFortschritt(stand)`, `anerkannteFarbschlaege(stand, art)`, Knopf `meldeFarbschlagAn` / `pruefeFarbschlag` (Name vom Spieler) |
| **Anschlagbrett** | `anschlagbrett(stand)` (Festtag, Veranstaltungen je Liga, Zugang nach Ruf, eigene Nennungen), je Drache und Veranstaltung `startaussicht` (Einschätzung, Gegner mit letzter Begegnung, mit Messstand die Zahlen), `nennungen` / `pruefeSelbstFuehren` für „Wen führe ich selbst?“, Vorschau `festtagVorschau(stand)` |
| **Standardtafel** (Verbandshaus, Kontor) | `rassestandard(art)` (Idealdrache als `Aussehen` zum Zeichnen, Merkmale mit Anzeigenamen und Erbgang), `standardvergleich(stand, drachenId)` (eigener Drache je Merkmal), `SLICE_ARTEN` |
| Ahnengalerie | `ahnengalerie(stand)`, `sichtbareInfo(stand, drachenId)` |
| **Halt** (nach „Weiter“) | `haltInfo(stand)` (Art, Text, `ort`, IDs, `erledigt`), `WeiterErgebnis.bericht` (Zeitraum), Brief `bericht.briefId`; offene Entscheidungen `offeneEntscheidungen(stand)` |
| **Jahreszeit-Plan** | `zuwendungsplan(stand)` (Plätze, Hinweise, je Drache, besondere Tage), Knöpfe `setzeSchwerpunkt` / `pruefeSchwerpunkt`, `setzeZuwendung` / `pruefeZuwendung`, `bestaetigeZuwendung`; Auswahl je Drache `moeglicheZuwendung` |
| **Besondere Tage** | `besondereTage(stand)` (übrig, genutzt, verfällt nach `letzteWoche`), `moeglicheZuwendung(stand, id).besondereTage`, Ergebnisfenster `TagErgebnis` |
| **Ausflug** | Reisekarte `ausflugsziele`, Szene `beginneAusflug` / `laufenderAusflug`, Wahl `waehleImAusflug` / `pruefeAusflugswahl`; Daten `AUSFLUGSZIELE`, `AUSFLUG_SZENEN` |
| **Techniken** | `technikInfo(stand, id)`, Knöpfe `uebeTechnik` / `pruefeTechnik`, `vergesseTechnik` / `pruefeVergessen`; in `sichtbareInfo(...).techniken` und den Einflüssen der Startaussicht |
| **Schauvorbereitung, Brutpflege** | `bereiteSchauVor` / `pruefeSchauvorbereitung`, `pflegeBrut` / `pruefeBrutpflege` |
| **Bindungsmoment** (Fenster) | Brief `art: 'bindungsmoment'`, `bindungsmomentInfo(stand, briefId)`; neu: `sichtbareInfo(...).reitbar`, `.begleiter`, `hofbegleiter` |

## Werkzeuge: Langzeit-Probe und vorbereitete Spielstände

Beide laufen mit `node` (Node 26 führt TypeScript direkt aus) und nutzen denselben **simulierten Spieler** (`werkzeuge/spieler.ts`): Er handelt nur an Halten und drückt dann „Weiter“, und er weiß nur, was das Spiel zeigt (Standardvergleich, Einschätzung der Startaussicht – Zahlen erst mit Messstand –, Geräte am Ei, Zuchtnotizbuch, Deckkatalog, Inzucht der Vorschau, Farbschlag-Fortschritt). Er plant die Zuwendung je Jahreszeit, nutzt die besonderen Tage gemischt (Brutpflege, Schauvorbereitung für den selbst geführten Schaustart, gegen Ende der Jahreszeit Techniken und Ausflüge), nennt am Festtag bis zu drei Drachen nach Aussicht (höchste Liga mit Podestchance), führt einen selbst (Minispiel als p ≈ Profil ± 0,15), verpaart mit eigenen Tieren, Rückdeckern und Deckrüden mit Blick auf den Standard und die Inzucht (unter 0,13), wählt am Ei, entscheidet in der Kinderstube, trägt ins Zuchtbuch ein, verfolgt einen Farbschlag (meist Albino), kauft Geräte und baut aus, stellt einen Coach ein und schickt Alte in den Ruhestand. Zwei Haltungen: **bindungsorientiert** (gibt Erwachsene ungern ab) und **zuchtorientiert** (gibt bereitwillig an Halter ab).

| Werkzeug | Aufruf | Ergebnis |
|---|---|---|
| Langzeit-Probe | `node packages/kern/werkzeuge/langzeit-probe.ts [--seeds 12] [--jahre 15] [--haltung bindung\|zucht] [--p 0.55] [--alle] [--profile zucht:0.55,bindung:0.3] [--ohne-coach] [--json datei] [--knapp]` | je Spieljahr Halte („Weiter“) nach Anlass, Minispiele und Starts, Siege und Podest je Liga, Ruf (mit Quellen), Wirtschaft, Eier, Schlupfbriefe, Kinderstube, Zuchtbuch, Generationen, Zuchtfortschritt (Schau-Potenzial je Generation und Schlupfjahr), Bindung, Techniken, Ruhestand und Abschiede; am Ende die Balancing-Ziele mit „erreicht“. `--alle`: beide Haltungen mit p = 0,3 / 0,55 / 0,85 parallel (12 Seeds × 15 Jahre ≈ 10 Minuten) |
| Spielstände | `node packages/kern/werkzeuge/spielstaende.ts [--seed 3] [--ziel …] [--nur-pruefen \| --neu-schreiben]` (`--neu-schreiben`: vorhandene Stände laden, migrieren und in der heutigen Speicherform zurückschreiben, ohne neu zu spielen) | `packages/app/public/spielstaende/`: `jahr-3-fruehling.json`, `jahr-8-fruehling.json`, `vor-dem-abschied.json` (Format von `serialisiere`, jeweils am Halt, bevor der Spieler handelt) und `index.json` (`[{ datei, titel, beschreibung, jahr, jahreszeit, woche }]`); jeder Stand wird mit `deserialisiere` geladen und muss ein „Weiter“ überstehen |
| Balancing-Probe | `node packages/kern/werkzeuge/balancing-probe.ts` | kürzere Probe mit einfachem Spieler (sieht Startzahlen wie mit Messstand) |

„Schau-Potenzial“ ist eine Messgröße der Probe: der Schau-Basiswert bei voller Pflege und Ausbildung, ohne Erfahrung, Alter und Tagesform, mit der Standardtreue des ausgewachsenen Aussehens.

## Nachbesserungen vor dem Spieltest (Version bleibt 4)

| Bisher | Neu |
|---|---|
| Artklasse eines Festtags wechselte durch die Arten (`ARTKLASSEN_FOLGE`), `Festtag.klasse: SchauKlasse` | je Art eine Schau (`ARTKLASSEN`, ID `…-schau-<art>`), `Festtag.klasse: 'art' \| 'offen'`, `Festtag.artklassen`, `artklasse`, `veranstaltungFuer`; Jahreswertung: bester Platz je Festtag; alte IDs werden beim Laden umbenannt |
| Ruf aus jeder Platzierung und Ehrung | Ruf-Deckel je Liga (`LigaDef.rufBis`, `ligaRuf`, `rufDeckelText`, `StartErgebnis.rufGedeckelt`, `Ehrung.rufGedeckelt`, `AnschlagEintrag.rufHinweis`); Zucht und Handel `zuchtRuf`, `zuchtRufDeckel`, `zuchtRufText`, `RUF.zuchtHoechstens`; je Festtag Ruf nur für den besten eigenen Platz (`StartErgebnis.rufAmFesttagVergeben`, `RUF_JE_FESTTAG_TEXT`); Königliche Liga Ruf 1 / 0 / 0 (vorher 2 / 1 / 0), Ehrung der Königlichen Liga Ruf 1 / 0 / 0 (vorher 2 / 1 / 0) |
| Startbindung der Gründer 30–42 im Code | `GRUENDER_START` (Bindung 20–22, Alter, Erfahrung, Trainingsstand) |
| Halt „Festtag“ erledigt erst bei drei Nennungen | `festtagErledigt` (= nicht `festtagNennbar` und kein `offenerSelbstStart`) |
| `pruefeFarbschlag` prüfte am echten Genotyp; `meldeFarbschlagAn → { stand, farbschlag }` | `pruefeFarbschlag` nur nach dem Wissen des Spielers; `meldeFarbschlagAn → FarbschlagBescheid` (`farbschlag` oder `ablehnung`, Prüfgebühr immer); Fehlt-Text mit Prozent |
| `vermittleDrache → { stand, erloes, rufAenderung, halter }` | zusätzlich `rufGedeckelt` |
| `DeckruedInfo` ohne Art-Kennung, `EiInfo.mutter/vater` `{ id, name }` | `DeckruedInfo.artId`, `.artanteile`; `EiInfo.mutter/vater.rufname`, `EiInfo.standardArt` |
| `POST_MAX`, `ZEITRAUM_BRIEFE_MAX` in `post.ts` | in `daten/post.ts` (weiter über `@drachen/kern`) |
| Briefschluss „Grüße aus Ort“ und Name ohne Trennung in der Anzeige | `briefschluss(gruss, name)`; einfache Zeilenumbrüche im Absatz sind echte Zeilen |
| Fehlversuch beim Verpaaren: „kein Gelege diesmal“ | Text nennt Gebühr (keine), Legepause (keine) und den nächsten Versuch (ab nächster Woche) |
| Dorfliga Schau 0,57 ± 0,09; Dorfliga Ruf 1 / 0 / 0 | 0,57 ± 0,11 (gemischteres Feld: Siegquote der ersten zwei Jahre wieder um 35–40 %); Ruf 1 / 1 / 0 (mit „je Festtag einmal“ bleibt Ruf 25 im zweiten bis dritten Jahr) |
| Königliche Liga Schau 0,84, Rennen 1,15 | 0,86 bzw. 1,18 (das erste Königlich-Podest kommt nicht gleich mit Ruf 60) |

## Nachbesserungen nach dem Spieltest 2026-11-13 (Version bleibt 5)

| Bisher | Neu |
|---|---|
| Pokalschrank zeigt alle `pokale(stand)` | Trophäen mit Stapeln und Einzelstücken (`trophaeen`, `ausgestellteTrophaeen`, `trophaeenGewaehlt`, `stelleTrophaeenAus`, `pruefeTrophaeenAuswahl`, `Trophaee`, `TrophaeenArt`, `TROPHAEEN`); optionales Feld `stand.wettbewerb.ausgestellt` |

## Änderungen in Version 5 (verdichtete Spielstände, Ritual-Regel)

| Bisher | Neu |
|---|---|
| `SPIELSTAND_VERSION` = 4 | 5; `MIGRATIONEN[4]` archiviert alte Ranglisten und entfernt alte Einladungen |
| Genome ausführlich in der Datei (`{ id, herkunft }` je Locus, ≈ 4,3 kB je Genom) | kompakte Zeile nach dem `genschema` der Hülle (≈ 0,5 kB); im Speicher unverändert `Genom` |
| `StartErgebnis.rangliste` immer vollständig | nach einem Spieljahr Podest und eigene Drachen mit `Platzierung.platz`; Anzeige über `ranglistenZeilen` |
| Einladungen bleiben bis `POST_MAX` | nach einem Spieljahr entfernt |
| `gelegeChance(stand, m, v, k)` | `gelegeChance(stand, m, v, k, mitRitual = false)`, 0 bei `ritualNoetig` ohne Ritual; `elternFruchtbarkeit`, `RITUAL`, `Drache.ausRitual`, `Ei.ausRitual` |

Größe der vorbereiteten Spielstände: Jahr 3 199 → 128 kB, Jahr 8 593 → 340 kB, Jahr 14 (vor dem Abschied) 1107 → 621 kB; ein Stand wächst danach um etwa 40 kB je Spieljahr (vorher ≈ 75 kB; die Post ist ohnehin auf 200 Briefe begrenzt).

## Änderungen in Version 4 (Block Wettbewerbe: ADR 0011, 0013, 0014; Block Zucht: ADR 0012, Farbschlag aus 0011; Block Zeit und Zuwendung: ADR 0013)

Für die App-Anpassung. Die App kompiliert mit diesem Stand nicht mehr (`AnschlagbrettFenster.svelte`, `ErgebnisFenster.svelte`; mit dem Block Zucht auch `EiFenster.svelte`, `EierkisteFenster.svelte`, Geräte-Tabellen über `GeraetId`; mit dem Block Zeit alles, was Tagewerke plant oder `beendeWoche` aufruft).

**Block Zeit und Zuwendung** (Version bleibt 4, unveröffentlicht):

| Bisher | Neu |
|---|---|
| Knopf „Woche beenden“: `beendeWoche(stand)` | **„Weiter“** `weiter(stand)` bzw. **„Nur eine Woche“** `naechsteWoche(stand)` → `WeiterErgebnis` `{ stand, bericht: Zeitraumbericht, halte, halt }`; `pruefeWeiter`; `haltInfo(stand)` (`HaltInfo`, `HaltEintrag`); Typen `Halt`, `HaltArt`, `HaltOrt`, `Zeitraum`, `ZeitraumEreignis`, `Finanzen`; Daten `HALTE`, `HALT_TEXTE`. `beendeWoche` bleibt als Rechenschritt (Tests, Werkzeuge) |
| – | `stand.zeit` (`Zeitstand`: `gesehen`, `halte`, `zeitraum`), `stand.zuwendung` (`Zuwendungsstand`: `schwerpunkte`, `bestaetigt`, `frei`, `tage`, `ausflug`, `szenen`, `stimmung`) |
| `stand.tagewerke` (`geplant`, `vorwoche`) | **entfällt**; die Migration macht aus den Tagewerken (laufende Woche, sonst Vorwoche) Schwerpunkte, soweit trainieren, pflegen, spielen |
| `planeTagewerk`, `pruefeTagewerk`, `entferneTagewerk`, `wieLetzteWoche`, `freieTagewerke`, `verplanteTagewerke`, `moeglicheTagewerke`, `MoeglichesTagewerk`, `TAGEWERKE_JE_WOCHE`, `tagewerke.ts` | **entfallen**. Neu: `setzeSchwerpunkt`, `pruefeSchwerpunkt`, `pruefeSchwerpunktZiel`, `setzeZuwendung`, `pruefeZuwendung`, `bestaetigeZuwendung`, `zuwendungsplan`, `moeglicheZuwendung`, `schwerpunktText`, `SCHWERPUNKTE_JE_JAHRESZEIT`; Typen `Schwerpunkt`, `SchwerpunktArt`, `FreierSchwerpunkt`, `Zuwendungsplan`, `ZuwendungsPlatz`, `MoeglicheZuwendung`, `MoeglicherSchwerpunkt`, `MoeglicherTag` |
| Brutpflege als Tagewerk (+1 je Tagewerk) | besonderer Tag `pflegeBrut` / `pruefeBrutpflege` (wirkt wie drei Tagewerke; auch für Jungtiere in der Kinderstube) |
| `technik`, `ausflug` angelegt, nicht planbar | besondere Tage: `besondereTage`, `pruefeBesondererTag`; Techniken `uebeTechnik`, `pruefeTechnik`, `technikInfo`, `vergesseTechnik`, `pruefeVergessen`, `technikWirkung`, `technikWirkt`, `gelernteTechniken`, `TECHNIKEN`, `TECHNIK`; Schauvorbereitung `bereiteSchauVor`, `pruefeSchauvorbereitung`, `vorbereitungsFaktor`, `SCHAUVORBEREITUNG`; Ausflug `ausflugsziele`, `pruefeAusflug`, `beginneAusflug`, `laufenderAusflug`, `pruefeAusflugswahl`, `waehleImAusflug`, `AUSFLUGSZIELE`, `AUSFLUG_SZENEN`, `AUSFLUG`, `WESEN_ZUEGE`; `TagErgebnis`, `TAG_TEXTE`, `BRUTPFLEGE_TAG`, `BESONDERE_TAGE`, `DISZIPLIN_NAMEN` |
| `TaetigkeitDef.tagewerke`, `.verfuegbar` | `TaetigkeitDef.art` (`'schwerpunkt' \| 'besondererTag'`); `Taetigkeit` zusätzlich `'schauvorbereitung'`; der Typ `Tagewerk` entfällt (`Schwerpunkt`) |
| Wochenbrief jede Woche (`BriefArt` `'wochenbrief'`) | Brief über den Zeitraum bei jedem Halt (`'zeitraum'`, höchstens `ZEITRAUM_BRIEFE_MAX` = 30 gespeichert); `'wochenbrief'` nur in alten Ständen. Neu `'bindungsmoment'` |
| Stufe „Verbunden“/„Seelenband“ nur Korridor | Bindungsmomente: `Drache.bindungsmomente` (`BindungsmomentEintrag`), `bindungsmomentInfo`, `hofbegleiter`, `reitGrund`, `istFlugfaehig`, `schreibeBindungsmomente`, `BINDUNGSMOMENTE`, `BINDUNGSMOMENT_MOEGLICHKEIT`; `SichtbareInfo.reitbar`, `.begleiter` |
| `Drache` | zusätzlich optional `techniken`, `schauvorbereitung`, `bindungsmomente` |
| `SichtbareInfo` | zusätzlich `techniken`, `schauvorbereitung`, `schwerpunkte`, `reitbar`, `begleiter` |
| `Basiswert` | zusätzlich `technik`, `vorbereitung` (Faktoren) |
| `KorridorEinfluss.quelle` `'bindung' \| 'eigenheit'` | zusätzlich `'technik'`, `'vorbereitung'` mit `basis` (Anteil am Basiswert, `o` = 0) |
| `werteStartAus → { stand, ergebnis }` | `→ { stand, ergebnis, bindungsmomente }` |
| `Wochenbericht.finanzen` (eingebettet) | Typ `Finanzen`; `summeFinanzen` |
| `EreignisArt`, `LebensbuchArt`, `Aufdeckquelle` | zusätzlich `besondererTag`; `ausflug`, `fundstueck`, `technik`; `'ausflug'` |
| Ereignis „Deine Tagewerke: …“ | „Zuwendung: …“ (`art: 'tagewerk'`) |
| `neuesSpiel` ohne Tagewerke | mit Vorschlag für den ersten Plan und Halt „Jahreszeit“; Willkommensbrief erklärt Schwerpunkte, besondere Tage und „Weiter“ |
| `schickeInRuhestand` entfernte geplante Trainings-Tagewerke | gibt Trainings-Schwerpunkte frei (Hinweis); Verkauf, Vermittlung und Abschied geben alle Schwerpunkte frei |
| `offeneEntscheidungen` „für ADR 0013“ | unverändert; „Weiter“ nutzt sie (je Anlass einmal) |

**Block Zucht** (Version bleibt 4, unveröffentlicht):

| Bisher | Neu |
|---|---|
| `Spielstand` ohne Zucht-Bereich | `stand.zucht = { halterEier, zuchtbuch, deckakte, farbschlaege }`; `MIGRATIONEN[3]` ergänzt ihn leer, ebenso `deserialisiere` bei Version-4-Ständen aus dem Block Wettbewerbe |
| `Drache.status` `'stall' \| 'ruhestand' \| 'verkauft' \| 'verabschiedet'` | zusätzlich `'halter'` (Nachzucht bei Haltern) und `'fremd'` (Deckrüde im Stammbaum); neue optionale Felder `beiHalter`, `kinderstube`, `befund`, `besonderheit`, `deckkatalog` |
| `gibEiAb(stand, eiId) → { stand, erloes }` (Ei verschwindet) | `→ { stand, erloes, halter }`; das Ei schlüpft beim Halter (Schlupfbrief). `gibEiAb` kommt jetzt aus `halter.ts` (über `@drachen/kern` unverändert importierbar) |
| ungebrütete Eier verderben nach zwei Wochen (`eiVerfallen`) | gehen nach zwei Wochen mit Erlös an einen Halter (`eiAbgegeben`); Warnung „geht nächste Woche an einen Halter“ |
| `verpaareDrachen`, `pruefeVerpaarung`, `verpaarungsvorschau` in `zucht.ts`, nur eigene Tiere | in `verpaarung.ts`; Vater auch Rückdecker oder Deckrüde; `Verpaarungsvorschau.partner`, `.gebuehr`; `Verpaarungsergebnis.gebuehr` |
| – | Deckkatalog: `deckkatalog`, `DeckruedInfo`, `mitPartner`, `partnerArt`, `partnerGebuehr`, `pruefePartner`, `rueckdeckungenImJahr`, `deckruedGenutzt`, `DECKKATALOG`, `RUECKDECKUNG` |
| – | Halter: `HALTER`, `HALTER_BRUT`, `schlupfbriefInfo`, `eierBeiHaltern`, `nachzuchtBeiHaltern`, `vermittleDrache`, `pruefeVermittlung`, `vermittlungspreis`, `VERMITTLUNG`; `BriefArt` `'schlupfbrief'`, `'halterbrief'`; `Brief.eiId`, `.halterId` |
| – | Zuchtbuch: `zuchtbuch`, `LinienEintrag`, `trageInZuchtbuchEin`, `trageAusZuchtbuch`, Prüfungen, `generation`, `anlagen`, `erfolgsChance`, `ZUCHTBUCH`; Jahresbeitrag enthält die Zuchtbuchgebühr |
| Jungtiere ab Woche 2 in einer Box | Kinderstube: `Unterbringung.kinderstube`, `kinderstubenPlaetze`, `kinderstubenTiere`, `freieKinderstubenPlaetze`, `kinderstubeInfo`, `behalteJungtier`, `pruefeBehalten`, `KINDERSTUBE`; `boxDrachen` ohne Kinderstuben-Tiere; `SichtbareInfo.ort` mit `'kinderstube'` und `'halter'` |
| `GeraetId` mit fünf Geräten | zusätzlich `'knochenleuchte'`, `'musterlinse'`, `'skelettspiegel'`; `GeraetDef.amEi`; `MUSTER_LOCI`, `SKELETT_LOCI`, `GERAET_LOCI`; `geraeteAmEi`, `bekannteGeraete`, `genGeraete` |
| `EiInfo` mit Schale und Schierlampe | zusätzlich `geraete`, `gene` (`EiGenbefund`), `potenzial`, `erbkrankheiten`, `zuchtziele` (`EiZuchtziel`), `besonderheit` |
| `SichtbareInfo` | zusätzlich `halter`, `besonderheit`, `potenzial` |
| `prognose` für Farb- und Notizbuch-Loci | auch Muster-, Bauplan- und Kopfgene (`PROGNOSE_LOCI`), Deckrüden und Rückdecker; `phaenotypLabel` exportiert |
| – | `nachwuchsVorschau`, `NACHWUCHS_VORSCHAU`; `offeneEntscheidungen`; Farbschlag (`farbschlagKandidaten`, `farbschlagFortschritt`, `pruefeFarbschlag`, `meldeFarbschlagAn`, `anerkannteFarbschlaege`, `FARBSCHLAG`, `AnerkannterFarbschlag`) |
| Gründer: zufällige Funkendrachen mit Albino A/a | `GRUENDERPAAR`: Grundton Bernstein/Zitrin, Albino A/a, Netz/Flecken, Kamm keiner/hoch, hell/dunkel, ohne Quaste und Streifen; Willkommensbrief erwähnt Farbe und Halter |
| keine seltenen Ereignisse im Spiel | `SELTENE_EREIGNISSE`, `BEMERKENSWERTE_MUTATIONEN`, `bemerkenswerteMutation`, `Ei.besonderheit` / `Drache.besonderheit` (`EiBesonderheit`); Hybrid-Fixierung im Spiel 0,1 je Keimzelle |
| `marktwert` = Grundwert · (0,5 + Qualität) · … | `MARKT.qualitaetSockel` 0,68 (Preisniveau typischer Tiere wie vor dem Idealstandard) |
| `EreignisArt` | zusätzlich `eiAbgegeben`, `schlupfbrief`, `kinderstube`, `zuchtbuch`, `mutation`; `LebensbuchArt` zusätzlich `kinderstube`, `zuchtbuch`, `erfolg` |

**Block Wettbewerbe:**

| Bisher | Neu |
|---|---|
| `SPIELSTAND_VERSION` = 3, `MIGRATIONEN[2]` | 4; `MIGRATIONEN[3]` migriert Version-3-Stände nach bestem Bemühen: Ergebnisse bekommen `veranstaltung` (ungefährer Name, z. B. „Dorfschau (Jahr 1, Woche 5)“), `liga`, `disziplin`, `festtag`, `meisterschaft: false`, `fuehrung`; offene Starts des alten Kalenders entfallen, ihre Startgebühr wird erstattet; `begegnungen = {}`, `ehrungen = []` |
| `Liga` = `'dorf' \| 'regional'` | zusätzlich `'koeniglich'`; `LIGEN[liga]` hat neu `schau`, `rennen` (Namen), `meister`; Regional ab Ruf 25 (vorher 20), Preisgeld Regional 320/190/110, Königlich 520/310/180 (Ruf 60, Startgebühr 70) |
| `KALENDER` (Schau- und Rennwochen, Regionalwochen), `SOMMER_PREISFAKTOR` | `FESTTAGE` (acht je Jahr), `ARTKLASSEN_FOLGE`, `MEISTERSCHAFT` (Preisgeld · 1,5 in Woche 11); alle Ligen an jedem Festtag |
| Veranstaltungs-ID `J1-W8-schau` | `J1-W8-dorf-schau`; `Veranstaltung` neu mit `festtag`, `meisterschaft`; Namen „Frühlingsfest: Dorfschau (Funkendrache)“ |
| – | `festtagInWoche`, `festtag`, `festtageImJahr`, `naechsterFesttag`, `festtagVorschau`, `anschlagbrett`, Typen `Festtag`, `Anschlagbrett`, `AnschlagEintrag` |
| `NENNUNGSLIMIT` 3 je Veranstaltung | 3 je **Festtag**, je Drache ein Start je Festtag; in einer Artklasse nur Drachen der Art |
| jeder Start ein Minispiel; `werteStartAus(…, p)` immer erlaubt | ein selbst geführter Start je Festtag: `Start.fuehrung` (`'selbst' \| 'personal'`), `bereiteStartVor(…, { fuehrung })`, `setzeFuehrung` / `pruefeFuehrung`, `pruefeSelbstFuehren`, `nennungen`; `werteStartAus` mit Zahl nur beim selbst geführten Start (`Spielfehler` `personalFuehrt`), sonst `'coach'` |
| Assistenzmodus für jeden Start | nur für den selbst geführten Start (`vorbereitung.assistenzmodus`) |
| `COACH` 0,30 + 0,06 · Skill; Coach-Gehälter 18 / 40 | 0,40 + 0,05 · Skill (`erwartungP`); Gehälter 15 (Stufe 3) / 30 (Stufe 6) |
| `Startvorbereitung.coach`, `.gegner: Gegner[]` | `.personal: PersonalFuehrung \| null`, `.gegner: GegnerAnzeige[]`, neu `.fuehrung`, `.gemessen` |
| `Startaussicht.basiswert`, `.korridor`, `.bestenfalls`, `.schlechtestenfalls`, `.stufen`, `.coach`, `.gegner: Gegner[]` | `.zahlen: AussichtZahlen \| null` (nur mit Messstand bzw. Talentspäher Stufe 3, `.gemessen`, `startzahlenSichtbar`) mit `basiswert`, `korridor`, `bestenfalls`, `schlechtestenfalls`, `stufen`, `personal`; `.gegner: GegnerAnzeige[]` (Gestüt, Art, letzte Begegnung); neu `.selbstMoeglich`; Text ohne Messstand nur in Worten |
| `Gegner.ergebnis` (ohne Tagesform) | `Gegner.erwartet` (ohne Tagesform) und `Gegner.ergebnis` (mit verborgener Tagesform ± 3 %, `NPC_TAGESFORM`); alle Ergebnisse im Korridor begrenzt |
| `RIVALEN_GESTUETE` (8 Namen, zufällig je NPC) | `RIVALEN` (Name, Lieblingsart, Stärke), je Veranstaltung sieben von acht Gestüten; `RIVALEN_GESTUETE` bleibt als Namensliste |
| – | `stand.wettbewerb.begegnungen` (`Begegnung`), `letzteBegegnung`, `begegnungsSchluessel`, `begegnungsText` |
| – | Jahreswertung: `jahreswertung`, `wertungsRangliste`, `wertungsTitel`, `ehreGestuete`; `stand.wettbewerb.ehrungen` (`Ehrung`), `JAHRESWERTUNG`, `BriefArt` `'ehrung'` |
| `Platzierung` `{ name, gestuet, ergebnis, eigen }` | zusätzlich `art?`, `drachenId?` |
| `StartErgebnis` | zusätzlich `veranstaltung` (Name), `liga`, `disziplin`, `festtag`, `meisterschaft`, `fuehrung` |
| `Pokal` | zusätzlich `meisterschaft` |
| `Brief` | zusätzlich `festtagId?`; Einladung zu jedem Festtag statt zu Regionalturnieren |
| Rassestandard = typisches Aussehen (`REFERENZ_AUSSEHEN`), `STANDARD_MERKMALE` in `daten/wettbewerb.ts` | Idealstandard: `IDEALSTANDARD`, `STANDARD_MERKMALE` (neu aufgebaut), `DURCHSCHNITTSSTANDARD` in `daten/standard.ts`; Logik in `standard.ts`: `rassestandard` (neu `merkmale`, `idealstandard`), `standardvergleich`, `vergleicheAussehen`, `idealPhaenotyp`; `SLICE_ARTEN` und `standardtreue` kommen aus `standard.ts` |
| `NPC_ARTWERTE[art].schau`, `NPC_FELD[liga].niveau` | Schau aus dem Idealstandard: `schauIdealwert(art)` · `NPC_FELD[liga].schau`, `NPC_SCHAU_HALTUNG`; Rennen `NPC_FELD[liga].rennen`; `NPC_ARTWERTE[art]` nur noch `rennen` |
| Schau-Basiswert ohne Altersfaktor | mit Altersfaktor (`Basiswert.alter`), `schauwert` |
| `schickeInRuhestand` behielt den Plan | setzt `planId = null` (Standardplan) |
| Ahnengalerie Gold: Champion oder „Sieger Sommer…“ | Champion, Meister oder Sieg in Regional- bzw. Königlicher Liga |
| Allelfrequenzen | Glutdrache `TAIL` Keule 5 → 12 %, Wyvern `CREST` Prachtkamm 5 → 12 % (Ideal-Allele mäßig häufig) |

## Änderungen in Version 3 (Balancing nach der Probe)

| Bisher | Neu |
|---|---|
| `SPIELSTAND_VERSION` = 2, `MIGRATIONEN` = `{}` | 3; `MIGRATIONEN[2]` migriert Version-2-Stände |
| `Praegung` `{ zuwendung, abwechslung }` | zusätzlich `futter` (Portionen je Futtersorte in der Jugend) |
| `NPC_STAERKE`, `NPC_SKILL` | `NPC_ARTWERTE`, `NPC_FELD`, `NPC_OFFENE_KLASSE`; `Gegner` mit `erfahrung` und `bindungsstufe` |
| – | `startaussicht`, `AUSSICHT_STUFEN`, `EINSCHAETZUNG_NAMEN`, Typen `Startaussicht`, `Aussichtsstufe`, `Einschaetzung` |
| `pruefeStart`: ohne Geld nie | in der Dorfliga erlaubt (Nenngeld angeschrieben): `gestundeteGebuehr`, `Start.gestundet`, `StartErgebnis.einbehalten`, `LIGEN[..].nenngeldStunden` |
| Verkaufserlöse: Kontor | Kontor · Ruf (`rufFaktor`, `RUF`); Händler ab Ruf 50 mit einem Tier mehr |
| Lieblingsfutter nur vererbt, jederzeit aufdeckbar | Prägung beim Halbstarken (`VORLIEBEN_PRAEGUNG`, `istGepraegt`); vorher nicht aufdeckbar |
| Dorf-Preisgelder 140/80/50 | 190/110/70 |

## Geänderte und entfallene API (Version 2)

| Bisher | Neu |
|---|---|
| `stand.gestuet.stallplaetze`, `baueStallplatz`, `stallplatzPreis` | `stand.gebaeude`, `baueAus(stand, 'stall')`, `ausbauPreis`, `kapazitaet(stand, 'stall')` |
| `belegteStallplaetze` | `belegteBoxen` |
| `stand.brutkammer.temperatur`, `brutkammerInfo` | `stand.bruthaus.temperatur`, `bruthausInfo(stand).eier` (`EiInfo.mutter`/`.vater` sind jetzt `{ id, name }`) |
| `Ei.schlupfchance` | `Ei.vitalitaet` + `schlupfchance(ei, temperatur)`; Ei hat `zustand`, `schlupfWoche` ist bei gelagerten Eiern `null` |
| `istZuchtreif(phase)` | `istZuchtreif(drache, woche)` |
| `auspraegung(d, ph?)` | `auspraegung(d, woche, ph?)` |
| `sichtbareInfo(...).bindung: WertAnzeige` | `BindungsAnzeige` `{ wert, stufe, name, naechsteStufeAb }` |
| `BINDUNG_KORRIDOR` (linear) | `BINDUNGSSTUFEN[..].korridorO` |
| `stallDrachen` (alle eigenen) | ohne Ruheständler; alle eigenen: `eigeneDrachen` |
| 5 Gründer, 1500 Gold, 6 Plätze | Funkendrachen-Paar + Ei, 1200 Gold, 3 Boxen |
