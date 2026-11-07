# Spielzustand und Spielregeln (zweiter Vertical Slice)

Reine, deterministische Logik ohne DOM. Alles wird über `@drachen/kern` exportiert. Grundlage: [ADR 0007](../../../../design/entscheidungen/0007-wenige-drachen-tiefe-bindung.md) (wenige Drachen, tiefe Bindung), [Drachenleben](../../../../design/systeme/drachenleben.md), [Raumansichten](../../../../design/oberflaeche/raumansichten.md). Alle Zahlen sind Startwerte in `daten/` (Balancing ohne Codeänderung).

## Grundprinzip

- Der `Spielstand` ist reines JSON (Versionsfeld `version` = 3, Zufallszustand `zufall: { seed, zaehler }`).
- **Jede Aktion ist eine reine Funktion**: `aktion(stand, …) → neuer stand` (oft mit Zusatzergebnis `{ stand, … }`). Der alte Stand wird nie verändert – die App ersetzt ihn einfach in einem `$state.raw`.
- Unzulässige Aktionen werfen `Spielfehler` (`code` für die Logik, `message` auf Deutsch für die Anzeige). **Für jeden Knopf gibt es eine Prüffunktion**, die den Grund liefert oder `null` (siehe Tabellen, Spalte „Prüfung“).
- Zeit: absolute Woche `stand.woche` (0 = Jahr 1, Woche 1). `kalender(woche)` → `{ jahr, wocheImJahr, jahreszeit }`, 24 Wochen je Jahr.
- **Der Spieler sieht nicht alles:** Für Anzeigen immer `sichtbareInfo` (Drachen) und `eiInfo`/`bruthausInfo` (Eier) verwenden, nicht die Rohdaten in `stand.drachen` bzw. `stand.eier`. Eigenheiten, Vorlieben, Gene und Geschlecht im Ei sind verborgen, bis sie aufgedeckt sind.
- IDs: Drachen und Eier `D17` (ein Ei behält beim Schlupf seine ID), Starts `S…`, Pläne `P…`, Briefe `B<woche>-<n>`.

## Spielstart, Woche, Speichern

| Funktion | Zweck |
|---|---|
| `neuesSpiel(seed, { gestuetName? })` | Start-Gestüt: ein Paar Funkendrachen (beide Albino-Träger A/a, Lehrgen), ihr erstes Ei im Nest (schlüpft sicher nach 2 Wochen), 1200 Gold, alle Gebäude in Stufe 1 (3 Boxen, 2 Nester, 6 Labor-Stellplätze, Stube, Sonnenwiese mit 2 Plätzen), Stallbursche, Willkommensbrief, Händlerangebot. Die Mutter hat Legepause bis Woche 13. |
| `beendeWoche(stand) → { stand, bericht }` | Reihenfolge: offene Starts (Coach) → **Tagewerke** → Fütterung/Wachstum/Training → Bindung, Stimmung, Phasenwechsel, Eigenheiten (beim Halbstarken), Entdeckungen → Kosten → neue Woche: Schlupf, Verfall gelagerter Eier → Abschied am Lebensende → Jahreswechsel (Verbandsgebühr) → Markt → Abrechnung (Gönner) → Zuchtnotizbuch → **Post** (Wochenbrief, Einladungen). `bericht.ereignisse` (Text, `art`, `drachenId`) und `bericht.finanzen` bleiben wie bisher. |
| `serialisiere(stand)` / `deserialisiere(text)` | Speichern/Laden mit Formatprüfung, Version und `MIGRATIONEN`. **Version-2-Stände werden beim Laden migriert** (`MIGRATIONEN[2]`: ergänzt `praegung.futter = {}` bei allen Drachen und Händlertieren). **Version-1-Stände werden abgelehnt** mit `Spielfehler.code === 'veralteterSpielstand'` (Meldung: „… früheren Spielversion … Bitte beginne ein neues Spiel.“) – die App zeigt dann „Neues Spiel nötig“. `AELTESTE_LADBARE_VERSION` = 2. |
| `setzeAssistenzmodus(stand, an)` | Barrierefreiheit: Spieler-p ist immer 0,5 |

Ereignisarten (`EreignisArt`): `schlupf`, `taubesEi`, `eiVerfallen`, `phasenwechsel` (auch „zuchtreif“), `jahreszeit`, `neuesJahr`, `markt`, `wettbewerb`, `warnung`, `mangel`, `insolvenz`, `notizbuch`, `kosten`, `tagewerk`, `entdeckung`, `bindung`, `abschied`.

## Gebäude und Unterbringung

Jedes Gebäude hat sichtbare Ausbaustufen (`stand.gebaeude[g]`, 1 = Grundstufe). Daten: `GEBAEUDE` (Name, Einheit, Stufen mit Name, Kapazität, Preis, Beschreibung).

| Gebäude | Stufen (Kapazität) | Wirkung |
|---|---|---|
| `stall` | Holzstall 3 → Fachwerkstall 5 (1400 G) → Steinstall 8 Boxen (3600 G) | Boxen; Stufe 2/3 heben die Stimmung leicht |
| `bruthaus` | Brutschuppen 2 → Bruthaus 4 (700 G) → Brutgewölbe 6 Nester (1800 G) | Nester für Eier in Brut und Schlüpflinge |
| `labor` | Laborkammer 6 → Werkstatt 10 (900 G) → Turmlabor 14 Stellplätze (2400 G) | Stellplätze für Geräte (Messstand 2, Pigmentprisma 2, Blutprobenkasten 1, Erbfolge-Abakus 2) |
| `kontor` | Stube → Arbeitszimmer (800 G) → Bibliothek (2000 G) | Verkaufserlöse (Drachen, Eier) +5 % je Stufe über 1 (dazu der Ruf, siehe Markt); Pokalschrank, Post |
| `sonnenwiese` | 2 → 4 Plätze (500 G) | Ruheständler |

| Funktion | Zweck | Prüfung |
|---|---|---|
| `baueAus(stand, g)` | nächste Ausbaustufe bauen | `pruefeAusbau(stand, g)` |
| `ausbauPreis(stand, g)` | Preis der nächsten Stufe oder `null` (voll ausgebaut) | |
| `gebaeudeInfo(stand, g)` | Stufe, Stufenname, Beschreibung, Kapazität, Belegung, nächste Stufe, `ausbauGrund` – für Übersicht und Bauplatz-Schilder | |
| `gebaeudeStufe(stand, g)`, `kapazitaet(stand, g)` | Kurzabfragen | |
| `unterbringung(stand)` | **Wer wohnt wo** (für Raumansichten): `boxen` (je Box Drachen-ID oder `null`), `notunterbringung`, `nester` (je Nest `{ art: 'ei' \| 'schluepfling', id }` oder `null`), `gelagerteEier`, `sonnenwiese` | |
| `belegteBoxen`, `freieBoxen`, `boxDrachen`, `schluepflinge`, `belegteNester`, `freieNester`, `freieWiesenplaetze` | Hilfen | |

**Überbelegung (Entscheidung):** Schlüpflinge bleiben in ihrem Nest im Bruthaus und brauchen keine Box. Ab dem Jungdrachen braucht jeder Drache im Stall eine Box; wer keine hat, kommt in die **Notunterbringung** (20 Gold je Tier und Woche, Warnung im Bericht, −1 Stimmung). Boxen werden nach Ankunft (ID) vergeben, damit sie stabil bleiben, solange niemand auszieht. Kauf vom Händler braucht eine freie Box. Ruheständler brauchen keine Box.

## Drachen anzeigen

| Funktion | Zweck |
|---|---|
| `stallDrachen(stand)` | Drachen im Stall bzw. als Schlüpfling im Bruthaus (ohne Ruheständler) |
| `eigeneDrachen(stand)`, `ruhestaendler(stand)`, `istEigen(d)` | alle eigenen bzw. die auf der Sonnenwiese |
| `sichtbareInfo(stand, id, notizbuch?)` | **alles Sichtbare** – siehe unten |
| `aussehenVon(drache, woche)` | `Aussehen` für die Darstellung (Jungtiere kleiner, Futter-Pigmente) |
| `lebensphase(d, woche)` | Schlüpfling (0) → Jungdrache (2) → Halbstarker (6) → Adult (12) → Alt (10–16 Jahre nach `LIFE`) |
| `lebensabschnitt(d, woche)` | `jugend` \| `bluete` (bis 7 Jahre) \| `veteran` (ab 8) \| `alt` |
| `istZuchtreif(d, woche)` | **ab 24 Wochen Lebensalter** (geändert: nimmt jetzt Drache und Woche) |
| `auspraegung(d, woche)` | Ausprägung mit **Altersfaktor** (geändert: Woche ist jetzt Pflicht); `altersfaktor(d, woche)`: Plateau bis 7 Jahre, dann 1,5 %/Jahr, ab „Alt“ zusätzlich 5 %/Jahr (Masse und Panzerung bleiben) |
| `altAbWochen(lebensdauer)`, `lebensendeAlter(d)`, `alterInJahren(d, woche)` | „Alt“ ab 10–16 Jahren, Lebensende etwa 14–22 Jahre |
| `zuchtnotizbuch(stand)` | erschlossene Mendel-Genotypen; bei vielen Tieren einmal berechnen und an `sichtbareInfo` übergeben |

`SichtbareInfo` enthält wie bisher Aussehen, Attribute (`WertAnzeige`), Wesen, Zucht, Eltern/Großeltern, Inzucht, Trägerstatus, Genotypen, Zertifikate, Titel, Ergebnisse, Plan, Quellen – und neu:

- `rufname`, `benannt` (Schlüpflinge `false` → Namensschild „Namen geben“), `kennzeichen` (z. B. „AS-17“)
- `ort`: `'box' | 'notunterbringung' | 'bruthaus' | 'sonnenwiese' | null`
- `lebensabschnitt`, `alterJahre`, `zuchtreif`, `legepauseBis` (Weibchen: erste Woche, in der sie wieder legen kann)
- `bindung: { wert, stufe, name, naechsteStufeAb }` (**geändert**, vorher `WertAnzeige`)
- `stimmung: { stufe, name }` – für Pose und Symbole im Stall
- `erfahrung: { schau, rennen }` (0–100)
- `eigenheiten: { bekannt: [{ id, name, beschreibung, wirkung }], unbekannt, festgelegt }` – nur Aufgedecktes; `festgelegt: false` vor dem Halbstarken
- `vorlieben: { lieblingsfutter, abneigung, beschaeftigung, unbekannt }` – `null` = noch unbekannt
- `lebensbuch: LebensbuchEintrag[]` (`{ woche, art, text, bezug? }`)
- `pokale` – Pokale und Rosetten (Plätze 1–3) für die Boxtür

## Drachenleben

### Bindung (0–100)

| Stufe | Bereich | Korridor-Obergrenze |
|---|---|---|
| Scheu | 0–19 | −2 Prozentpunkte (Kommandos unzuverlässig) |
| Vertraut | 20–49 | ± 0 |
| Verbunden | 50–79 | +2 Prozentpunkte |
| Seelenband | 80–100 | +4 Prozentpunkte |

- `bindungsstufe(wert)`, `bindungsstufeDef(wert)`, Daten `BINDUNGSSTUFEN`, `BINDUNG`.
- Zuwachs durch Tagewerke (und eigene Starts, nicht durch Coaches): Grundwert · Phasenfaktor (Schlüpfling 2,5, Jungdrache 2, Halbstarker 1,5) · Folgefaktor (mehrere Tagewerke für denselben Drachen in einer Woche: 1 · 0,7 · 0,5 …) · (1 − Bindung/100)². Mit etwa zwei Tagewerken je Woche dauert Vertraut → Verbunden einige Monate, das Seelenband über ein Jahr; in der Aufzucht geht es viel schneller.
- **Sockel „Vertraut“ (20):** Das Personal hebt scheue Tiere um 1 je Woche bis 20. Erwachsene ohne Zuwendung in einer Woche verlieren 0,5, nie unter 20.
- Lieblingsfutter im Plan, Mentoren auf der Sonnenwiese und Beschützer im Stall geben kleine Boni. Eine neue, höhere Stufe kommt ins Lebensbuch (Ereignis `bindung`).

### Stimmung

`missmutig | ruhig | zufrieden | uebermuetig`, wöchentlich neu aus: Lieblingsfutter im Plan (+1) bzw. Abneigung (−1), Zuwendung der Woche (pflegen/spielen je +1, selbst trainieren +0,5, höchstens +2), Erschöpfung (−1) bzw. Übertraining (−2), Erbkrankheit (−1), Verdauungsprobleme (−1), allein im Stall (−1), Notunterbringung (−1), Stallausbau (+0,5/+1), Sonnenwiese (+0,5), Eigenheiten. Wirkung auf die Tagesform im Wettbewerb: 0,97 / 1 / 1,01 / 1,02. Daten: `STIMMUNGEN`, `STIMMUNG`, `stimmungDef(s)`.

### Eigenheiten und Vorlieben

- Katalog `EIGENHEITEN` (16): wirksam Angeber, Lampenfieber, Draufgänger, Eitel, Sonnenanbeter, Gesellig, Anhänglich, Eigensinnig, Naschkatze, Lernbegierig, Faulpelz, Beschützer, Fürsorglich; rein charmant Schmetterlingsjäger, Schnarcher, Sternengucker. Jede Definition hat `name`, `satz` („ist ein Angeber“), `beschreibung`, `wirkung` (Text oder `null`), `bereich`.
- **Zuweisung:** 2–3 je Drache beim Übergang zum Halbstarken (Woche 6), deterministisch aus Wesen-Genen (Mut, Aggression, Gelassenheit, Ehrgeiz, Intelligenz, Brutpflege), Aufzucht (Zuwendung, Abwechslung im Futter bis Woche 6) und einem festen Zufallsstrom je Spiel und Drache. Unverträgliche schließen sich aus. Zugekaufte und Gründer haben sie von Anfang an.
- **Vorlieben:** Lieblingsfutter und Abneigung (teilweise von den Eltern geerbt), Lieblingsbeschäftigung (nach dem Wesen; im Slice wirkt sie beim Spielen: bekannt → 1,5-fache Bindung).
- **Prägung des Lieblingsfutters (neu):** Bis zum Halbstarken summiert `drache.praegung.futter` die Portionen je Futtersorte aus dem Plan (`Partial<Record<FutterId, number>>`). Beim Übergang zum Halbstarken (zusammen mit den Eigenheiten) wird das Lieblingsfutter mit `VORLIEBEN_PRAEGUNG.chance` (50 %) eines dieser Futter, gewichtet nach Portionen – nie die Abneigung, nie ein schon aufgedecktes. Bis dahin ist es nicht festgelegt und lässt sich nicht aufdecken. `istGepraegt(drache)` = Eigenheiten und Lieblingsfutter stehen fest (entspricht `sichtbareInfo(...).eigenheiten.festgelegt`).
- **Aufdecken:** Spielen (35 % je Tagewerk), Zeit im Gestüt (5 % je Woche; Lieblingsfutter bzw. Abneigung im Plan fallen mit 25 % je Woche auf), Wettbewerbe (beteiligte Wettbewerbs-Eigenheit mit 50 %). Die Verhaltensforscherin (Phase 5) ist als `Aufdeckquelle` `'forscherin'` vorgesehen. `verborgenes(drache)` listet Unbekanntes (nur für Logik/Tests, nicht anzeigen; das Lieblingsfutter erst nach der Prägung).

### Erfahrung, Lebensbuch, Namen

- Erfahrung je Disziplin 0–100: je Start 3 + Platzbonus (3/2/1,5, obere Hälfte 1), Training nach Plan 0,4 je Woche, selbst trainieren 0,6 – jeweils abnehmend zur Obergrenze. Basiswert · (1 + 0,08 · Erfahrung/100) (`erfahrungsFaktor`).
- Lebensbuch (`drache.lebensbuch`, in `sichtbareInfo`): Schlupf, Ankunft, Namensgebung, Phasenwechsel, Zuchtreife, Eigenheit/Vorliebe entdeckt, Bindungsstufe, erster Start, Siege, Titel, Nachkommen, Abgabe, Ruhestand, Abschied.
- `benenneDrache(stand, id, name)` – Prüfung `pruefeName(stand, id, name)`: 2–20 Zeichen, Buchstaben (mit Umlauten), Leerzeichen, Bindestrich, Apostroph; kein zweiter gleicher Rufname im Gestüt. Eigene Zucht und Gründer bekommen den Zwingernamen („Funkel vom Aschenhorst“). Erneutes Benennen ist möglich (Lebensbuch: „Heißt jetzt …“).

### Ruhestand, Abschied, Ahnengalerie

| Funktion | Zweck | Prüfung |
|---|---|---|
| `schickeInRuhestand(stand, id)` | ab 8 Jahren (Veteran) oder „Alt“ auf die Sonnenwiese: keine Box, kein Training, keine Starts, geringerer Unterhalt; Mentor-Bonus für Jungtiere (Bindung, Training +5 % je Mentor, höchstens 2) | `pruefeRuhestand(stand, id)` |
| `ahnengalerie(stand)` | Einträge `{ drachenId, name, geschluepft, verabschiedet, titel, siege, rahmen: 'holz' \| 'silber' \| 'gold' }`; das Lebensbuch liefert `sichtbareInfo(stand, drachenId)` | |

Am Lebensende nimmt ein Drache in `beendeWoche` Abschied: `status: 'verabschiedet'`, Brief (`art: 'abschied'`), Lebensbuch, Eintrag in der Ahnengalerie (Gold für Champions und Regionalsieger, Silber für Sieger).

## Tagewerke

5 je Woche (`TAGEWERKE_JE_WOCHE`), geplant in `stand.tagewerke.geplant`, ausgewertet in `beendeWoche`, danach in `vorwoche` gemerkt. `Tagewerk = { taetigkeit, ziel, disziplin? }`.

| Tätigkeit | Ziel | Wirkung |
|---|---|---|
| `trainieren` (mit `disziplin`) | Drache ab Jungdrache, nicht im Ruhestand | zusätzliche Trainingseinheit mit 0,7 der Wirkung einer Plan-Woche (Coach: 1 + 0,03 · Skill), etwas Erschöpfung, Erfahrung, Bindung |
| `pflegen` | eigener Drache | Glanz +0,05 (Eitel doppelt), Präsentation, Stimmung, Bindung |
| `spielen` | eigener Drache | viel Bindung, Stimmung, Chance zum Aufdecken |
| `brutpflege` | Ei im Nest oder Schlüpfling | Ei: Schlupfchance +3 Prozentpunkte, Startbindung +4 und Startwerte beim Schlupf; Schlüpfling: frühe Bindung, etwas Wachstum |
| `technik`, `ausflug` | – | angelegt (`TAETIGKEITEN[..].verfuegbar === false`, Ausflug kostet 2), erst ab Phase 5 |

| Funktion | Zweck | Prüfung |
|---|---|---|
| `planeTagewerk(stand, tagewerk)` | einplanen | `pruefeTagewerk(stand, tagewerk)` |
| `entferneTagewerk(stand, index)` | aus der Planung nehmen | |
| `wieLetzteWoche(stand)` | Verteilung der Vorwoche übernehmen (Unmögliches entfällt) | |
| `freieTagewerke(stand)`, `verplanteTagewerke(stand)` | Zähler | |
| `moeglicheTagewerke(stand, zielId)` | Tätigkeiten für eine Boxansicht bzw. ein Ei-Fenster mit Name, Beschreibung und `grund` | |

## Zucht und Bruthaus

| Funktion | Zweck | Prüfung |
|---|---|---|
| `verpaarungsvorschau(stand, mutter, vater)` | Kreuzbarkeit, erwartete Inzucht, Gelegechance, Eier je Gelege, freie Nester, Hinderungsgrund | |
| `verpaareDrachen(stand, mutter, vater) → { stand, ergebnis }` | bei Erfolg 1–3 **ungebrütete** Eier ins Bruthaus | `pruefeVerpaarung` (Zuchtreife ab 24 Wochen, **Legepause 12 Wochen** nach einem Gelege, nicht im Ruhestand, Ritual) |
| `gelegeSpanne(drache)` | Eier je Gelege: Art-Basis (Funkendrache 2, Wyvern 2, Glutdrache 1–2, Lindwurm 1), `CLUTCH` ±1, immer 1–3 | |
| `bruthausInfo(stand)` | `{ temperatur, nester, freieNester, eier: EiInfo[] }` | |
| `eiInfo(stand, eiId)` | Eltern, Art, Legewoche, `zustand` (`'gelagert' \| 'nest'`), `verfaelltWoche`, Brutbeginn, Schlupfwoche, Bruttemperatur, Brutpflege, **`aussehen: EiAussehen`**, `schierlampe` | |
| `bruteAus(stand, eiId)` | gelagertes Ei in ein freies Nest; Brutdauer und Schlupfchance nach der aktuellen Temperatur | `pruefeAusbrueten` |
| `gibEiAb(stand, eiId) → { stand, erloes }` | an den Verband (kleiner Erlös, mehr bei Eltern mit Titeln, Kontor-Aufschlag) | `pruefeEiAbgabe`, Preis `eiPreis` |
| `setzeBruttemperatur(stand, °C)` | 26–36 °C für Eier, die ab jetzt ins Nest kommen: Brutdauer 3/2/1 Wochen, ab 32 °C Umkehr zu Weibchen, außerhalb 28–34 °C schlechterer Schlupf | |
| `schlupfchance(ei, temperatur)`, `brutdauer(temperatur)` | Hilfen | |

- **Ungebrütete Eier verderben nach 2 Wochen** (Warnung eine Woche vorher, Ereignis `eiVerfallen`).
- Schlupf: Eier im Nest schlüpfen nach der Brutdauer. Der Schlüpfling ist **unbenannt** (`name` „Schlüpfling AS-17“, `benannt: false`), bleibt im Nest, bekommt einen Brief vom Verband und einen Lebensbuch-Eintrag; die Eltern bekommen „Nachwuchs geschlüpft“.
- **Schierlampe** (`GeraetId` `'schierlampe'`, steht im Bruthaus, braucht keinen Laborplatz): `eiInfo(...).schierlampe` = `{ genetischesGeschlecht, temperatur, umkehrWahrscheinlichkeit, weibchenWahrscheinlichkeit, vitalitaet, schlupfchance, element: { element, elemente, name } }`. Ohne Schierlampe `null`.
- **`eiAussehen(ei)`** liefert `EiAussehen` (aus `aussehen.ts`) – eine feste Funktion weniger Gene („Eier lesen“): Element → Schalenfarbe (`EI_SCHALE`, Doppel-Elemente gemischt), Melanin → Helligkeit und Kontrast der Zeichnung, Mustertyp → Musterung (Flecken → gesprenkelt, Streifen → gestreift, Netz → marmoriert), Art → Größe und Form (`EI_FORM`, Mischlinge gemittelt), Schillern → Glanz, Seed = `musterSeed` des Eis. **Albino (a/a) verdeckt das Melanin** wie beim Drachen: fast weiße, glatte Schale – so lässt sich das Lehrgen schon am Ei erkennen.

## Wettbewerbe (ADR 0002)

1. `veranstaltungenInWoche(stand.woche)` bzw. `kalenderVorschau(stand, wochen)`.
   **Vor der Nennung (neu):** `startaussicht(stand, veranstaltungId, drachenId) → Startaussicht` – reine Abfrage, auch wenn die Nennung (noch) nicht geht. Enthält `grund` (wie `pruefeStart`, sonst `null`), `basiswert`, `korridor`, `einfluesse`, das feste Gegnerfeld `gegner` (dieselben Gegner wie nach der Nennung), `teilnehmer`, `bestenfalls`/`schlechtestenfalls` (Platz bei p = 1 bzw. 0), `stufen` (je `{ p, name, platz, preisgeld }` für schwach 0,3 / durchschnittlich 0,5 / geübt 0,8, Daten `AUSSICHT_STUFEN`), `coach` (dasselbe mit dem Erwartungs-p des besten Coaches oder `null`), `startgebuehr`, `gestundet` (siehe unten), `assistenzmodus`, `einschaetzung` (`'favorit' | 'podium' | 'aussenseiter' | 'chancenlos'`, Anzeigenamen `EINSCHAETZUNG_NAMEN`) und `text`, einen fertigen Satz, z. B. „Podestkandidat: bei schwachem Spiel Platz 5, bei durchschnittlichem Spiel Platz 3, bei geübtem Spiel Platz 1 von 8.“ Gerechnet wird wie in `werteStartAus` ohne das kleine Rauschen; bereits gewertete eigene Starts derselben Veranstaltung zählen mit. Gedacht fürs Anschlagbrett, z. B. im Auswahlfeld je Drache.
2. `bereiteStartVor(stand, veranstaltungId, drachenId) → { stand, vorbereitung }` – Prüfung `pruefeStart` (Halbstarke und älter, keine Ruheständler, Nennungslimit 3, Ruf, Geld – in der Dorfliga nicht mehr, siehe Nenngeld). Die `vorbereitung` enthält wie bisher `drache.aussehen`, `werte`, `basiswert`, `korridor`, `gegner`, `coach`, `assistenzmodus` – neu `drache.bindungsstufe`, `drache.stimmung`, `drache.erfahrung` und **`einfluesse`** (`{ quelle: 'bindung' | 'eigenheit', text, o }`; unbekannte Eigenheiten heißen „unbekannte Eigenheit“). `startvorbereitung(stand, startId)` liefert sie später erneut.
3. `werteStartAus(stand, startId, p)` mit `p ∈ [0, 1]` oder `'coach'` → `{ stand, ergebnis }` (neu `ergebnis.erfahrung`). Danach: Erfahrung, Bindung (+, nur wenn nicht der Coach spielt), Lebensbuch (erster Start, Sieg, Titel), bei Sieg Titel „Sieger …“ und Urkunde (Brief `art: 'urkunde'`); nach `CHAMPION_SIEGE` (3) Siegen in einer Disziplin Titel „Champion Schau/Rennen“.

- Basiswert B = Attribute (mit Altersfaktor) · Tagesform (Erschöpfung · Stimmung) · (1 + 0,08 · Erfahrung/100).
- Korridor `[B · (1 − u), B · (1 + o)]`; `korridor(disziplin, b, bindung, zusatzO = 0)`, `korridorFuer(stand, drache, veranstaltung, b)`, `korridorEinfluesse(...)`. Bindungsstufe und Eigenheiten (Angeber +2 in der Schau, Draufgänger +2 im Rennen, Lampenfieber −3 bei den ersten zwei Starts einer Jahreszeit, Eigensinnig +1 ab Verbunden) verschieben **nur o**. Die Garantie bleibt: Liegt die Untergrenze eines Drachen über der Obergrenze eines anderen, ist die Reihenfolge unabhängig von p.
- **`pokale(stand, drachenId?)`** → `Pokal[]` `{ veranstaltungId, veranstaltung, disziplin, liga, drachenId, drache, platz, woche, art: 'gold' | 'silber' | 'bronze' }` für Pokalschrank (Kontor) und Rosetten (Boxtür).

- **NPC-Felder (geändert):** `gegnerfeld(seed, veranstaltung)` ist weiter fest je Spiel und Veranstaltung, aber an die Art gekoppelt. `NPC_ARTWERTE` (je Art Schau-Basiswert im eigenen Standard und Rennattribute eines gut gehaltenen Vertreters) und `NPC_FELD` (je Liga: Niveau-Faktor, Erfahrung, Coach-Skill, Anteile der Bindungsstufen, Arten im Rennen) ersetzen `NPC_STAERKE` und `NPC_SKILL`. Schau-Artklasse: nur diese Art; offene Klasse: alle Arten mit Aufschlag `NPC_OFFENE_KLASSE`; Rennen: Artenmix nach Liga. `Gegner` hat neu `erfahrung` (0–100, bereits im `basiswert` enthalten) und `bindungsstufe` (verschiebt wie bei eigenen Drachen nur die Obergrenze). `rennwert(werte, strecke)` ist die gemeinsame Formel für den Renn-Basiswert.
- **Angeschriebenes Nenngeld (neu):** In Ligen mit `LIGEN[liga].nenngeldStunden` (Dorf) darf man auch ohne Geld nennen. Dann zahlt `bereiteStartVor` nichts, der `Start` trägt `gestundet` (die Gebühr), und `werteStartAus` behält sie vom Preisgeld ein (`ergebnis.einbehalten`; Urkunde: „abzüglich … angeschriebenes Nenngeld“). Ohne Preisgeld wird der Kontostand negativ; am Wochenende übernimmt dann der Gönner. `gestundeteGebuehr(stand, veranstaltung)` sagt vorher, ob angeschrieben würde (auch in `startaussicht(...).gestundet`). Die App kann beim Nennen `vorbereitung.start.gestundet` zeigen.

Nicht ausgewertete Starts löst `beendeWoche` mit dem besten Coach auf.

## Post

`stand.post: Brief[]` (neueste zuletzt, höchstens `POST_MAX` = 200): `{ id, woche, absender, betreff, text, art, gelesen, drachenId?, veranstaltungId? }`. Absätze im Text durch Leerzeilen, Aufzählungen mit „– “.

| Art | Wann |
|---|---|
| `wochenbrief` | jede Woche vom Stallburschen: Ereignisse, Ausgaben, Termine der neuen Woche, Belegung |
| `einladung` | in Wochen mit Regionalturnier (mit Startgebühr, Preisgeldern, Ruf-Hinweis) |
| `urkunde` | bei jedem Sieg |
| `verband` | Eintragung eines Schlüpflings, Jahresbeitrag |
| `abschied` | Abschied eines Drachen |
| `mitteilung` | Willkommensbrief |

`markiereGelesen(stand, briefId)`, `markiereAlleGelesen(stand)`, `ungelesenePost(stand)` (Höhe des Poststapels, Zahl am Postsymbol).

## Markt, Labor, Personal

| Funktion | Zweck | Prüfung |
|---|---|---|
| `angebotsInfo(stand, angebotId)` | was man vor dem Kauf sieht: Aussehen, grobe Art, Alter, Zertifikate, Preis | |
| `kaufeDrache(stand, angebotId)` | braucht Geld und **eine freie Box** | `pruefeKauf` |
| `verkaufspreis(stand, id)`, `verkaufeDrache(stand, id) → { stand, erloes, rufAenderung }` | Preisformel mit Marktsättigung, Erfahrung, Kontor- und **Ruf-Aufschlag**; Lebensbuch „Abgabe“ | |
| `rufFaktor(ruf)` | Ruf-Aufschlag auf Verkaufserlöse (Drachen und Eier): +0,25 % je Punkt über 20, bei Ruf 100 also 1,2 (Daten `RUF`) | |
| `kaufeGeraet(stand, geraet)` | Geräte (`GERAETE` mit Preis, `ort`, `stellplaetze`) | `pruefeGeraetekauf` (Laborplatz, Geld) |
| `belegteStellplaetze(stand)` | belegte Labor-Stellplätze | |
| `personalKandidaten(stand)`, `stellePersonalEin`, `entlassePersonal` | Coaches (Rennen/Schau) und Wissenschaftler (Talentspäher, Tierärztin) | |
| `prognose(stand, mutter, vater)` | nur mit Erbfolge-Abakus und nur für Loci, die bei beiden Eltern bekannt sind | |

**Ruf im Slice:** Regionalliga ab 20 (`LIGEN.regional.rufMindestens`), Verkaufserlöse über `rufFaktor`, und ab `RUF.namhafteZuchtAb` (50) bietet der Händler bei jeder Auffrischung ein zusätzliches Tier einer namhaften Zucht an (immer das letzte Angebot: Züchtertier, ausgewachsen, gut ausgebildet, mit Erfahrung und zwei Zertifikaten).

## Datenquellen für die Raumansichten

| Raum | Daten |
|---|---|
| Übersicht | `stand.gebaeude`, `gebaeudeInfo(stand, g)` (Bauplatz-Schild: `naechsteStufe`, `ausbauGrund`), `ruhestaendler` (Sonnenwiese), Seelenband-Drachen (`bindungsstufe`), `ungelesenePost` (Postbote), `kalender(stand.woche).jahreszeit` |
| Stall | `unterbringung(stand).boxen` und `.notunterbringung`; je Drache `sichtbareInfo` (Name, Stimmung, Zustand, Pokale), `planVon` (Trog), `aussehenVon` |
| Boxansicht | `sichtbareInfo` (Steckbrief, Lebensbuch, Eigenheiten, Vorlieben, Bindung), `moeglicheTagewerke`, `benenneDrache` (Namensschild) |
| Bruthaus | `bruthausInfo`, `unterbringung(stand).nester` und `.gelagerteEier`, `eiInfo` (Ei-Fenster), Schierlampe = `stand.geraete.includes('schierlampe')`, Thermometer `setzeBruttemperatur` |
| Labor | `stand.geraete`, `GERAETE[g].stellplaetze`, `gebaeudeInfo(stand, 'labor')`, `stand.personal` |
| Kontor | `stand.post`, `pokale(stand)`, Kalender (`kalenderVorschau`), Finanzen (`bericht.finanzen`) |
| Ahnengalerie | `ahnengalerie(stand)`, `sichtbareInfo(stand, drachenId)` |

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
