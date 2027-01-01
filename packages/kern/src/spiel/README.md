# Spielzustand und Spielregeln

Reine, deterministische Logik ohne DOM. Alles wird über `@drachen/kern` exportiert. Grundlage: [ADR 0007](../../../../design/entscheidungen/0007-wenige-drachen-tiefe-bindung.md) (wenige Drachen, tiefe Bindung), für die Zucht [ADR 0012](../../../../design/entscheidungen/0012-jedes-ei-erzaehlt.md) und den Farbschlag aus [ADR 0011](../../../../design/entscheidungen/0011-zucht-mit-ertrag.md), für die Wettbewerbe ADR 0011 (Idealstandard, Ligen), [ADR 0013](../../../../design/entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md) (Festtage, Jahreswertung, „Weiter“ bis zum nächsten Halt, Zuwendung je Jahreszeit, besondere Tage, Bindungsmomente) und [ADR 0014](../../../../design/entscheidungen/0014-ein-selbst-gefuehrter-start-je-veranstaltung.md) (ein selbst geführter Start), dazu [Drachenleben](../../../../design/systeme/drachenleben.md) und [Raumansichten](../../../../design/oberflaeche/raumansichten.md).

**Zahlen stehen nicht hier.** Preise, Schwellen, Kapazitäten, Wahrscheinlichkeiten und Texte liegen in `daten/` (Balancing ohne Codeänderung); diese Datei nennt nur die Konstante. Die Änderungsgeschichte steht in git und in den ADRs.

## Grundprinzip

- Der `Spielstand` ist reines JSON (Versionsfeld `version` = `SPIELSTAND_VERSION`, Zufallszustand `zufall: { seed, zaehler }`).
- **Jede Aktion ist eine reine Funktion**: `aktion(stand, …) → neuer stand` (oft mit Zusatzergebnis `{ stand, … }`). Der alte Stand wird nie verändert – die App ersetzt ihn einfach in einem `$state.raw`.
- Unzulässige Aktionen werfen `Spielfehler` (`code` für die Logik, `message` auf Deutsch für die Anzeige). **Für jeden Knopf gibt es eine Prüffunktion**, die den Grund liefert oder `null` (siehe Tabellen, Spalte „Prüfung“).
- Zeit: absolute Woche `stand.woche` (0 = Jahr 1, Woche 1). `kalender(woche)` → `{ jahr, wocheImJahr, jahreszeit }`, `WOCHEN_JE_JAHR` Wochen je Jahr.
- **Der Spieler sieht nicht alles:** Für Anzeigen immer `sichtbareInfo` (Drachen), `eiInfo`/`bruthausInfo` (Eier), `zuchtbuch` (Linie), `deckkatalog` (Deckrüden), `schlupfbriefInfo`, `farbschlagFortschritt` und `nachwuchsVorschau` verwenden, nicht die Rohdaten in `stand.drachen`, `stand.eier` bzw. `stand.zucht`. Eigenheiten, Vorlieben, Gene und Geschlecht im Ei sind verborgen, bis sie aufgedeckt sind.
- IDs: Drachen und Eier `D17` (ein Ei behält beim Schlupf seine ID, auch beim Halter), Deckrüden des Katalogs `K1F2` (Jahr, Jahreszeit F/S/H/W, Nummer), Starts `S…`, Pläne `P…`, Briefe `B<woche>-<n>`, Festtage `J1-W2` (Jahr, Woche im Jahr), Veranstaltungen `J1-W2-dorf-schau` (Festtag, Liga, Disziplin; das Bodenrennen mit `-boden`; gespeichert, die Bedeutung steht im Feld `rennklasse`), Farbschläge `F1`.

## Spielbare Arten (ADR 0017, 0029)

Genau eine Liste: `SPIEL_ARTEN` (`daten/arten.ts`, Typ `SpielArt`), dazu `SPIEL_ART[art].verbreitung`. Jede Tabelle je Art im Spiel ist ein vollständiges `Record<SpielArt, …>` (`IDEALSTANDARD`, `NPC_ARTWERTE`, `NPC_FELD[liga].rennArten`); fehlt ein Eintrag, meldet es der Compiler. Seit dem Himmelsdrachen sind alle Arten des Genetik-Katalogs (`ARTEN`, `ArtId`) im Spiel; `istSpielArt(art)` bleibt die Grenze für künftige Arten, `idealstandardVon(art)` und `standardArtVon(artanteile)` liefern `null` außerhalb des Spiels (und für Mischlinge).

- **Verbreitete Arten** (`VERBREITETE_ARTEN`, Reihenfolge = Reihenfolge der Zufallsauswahl, nicht umstellen): gemischtes Händlerangebot, Deckkatalog, Lieblingsarten der Rivalen, Schaufeld der NPCs.
- **Seltene Arten** (`SELTENE_ARTEN`, mit `abRuf`): Ab diesem Ruf bringt der Händler bei jeder Auffrischung **zusätzlich** ein Tier der Art (eigener fester Zufallsstrom je Art und Woche, vor dem Tier der namhaften Zucht), und der Deckkatalog führt je Jahreszeit **zusätzlich** einen Rüden der Art aus ihrer Heimat (`deckruedZugaenglich`). Das übrige Angebot bleibt dasselbe. Welche Arten selten sind und ab welchem Ruf, steht in `SPIEL_ART`; ihre Heimat in `GAST_GESTUETE`.

## Spielstart, Zeit, Speichern

| Funktion | Zweck |
|---|---|
| `neuesSpiel(seed, { gestuetName?, schwierigkeit?, kuerzel?, zuechter?, wappen?, gruender? })` | Start-Gestüt nach `START` (`daten/wirtschaft.ts`), Startgold nach dem Grad (`startgeld`, siehe „Stellwerte“): die Gründer nach dem Startweg (siehe „Gründung“; ohne `gruender` das klassische Gründerpaar `GRUENDERPAAR`, siehe „Gründerpaar“), ihr erstes Ei im Nest (schlüpft sicher; bei Markt und Werkstatt, wenn ein Paar derselben Art dabei ist), Startgeld, alle Gebäude in ihrer Startstufe (`GEBAEUDE[g].start`: Stufe 1, die Anlagen des Trainingsplatzes 0), Stallbursche, Willkommensbrief, Händlerangebot. Die Mutter hat Legepause. **Vorschlag für den ersten Plan der Zuwendung:** beide Gründer spielen und pflegen. Das Spiel steht am **Halt „Jahreszeit“** (`haltInfo`): Die App zeigt zuerst den Plan des Frühlings. |
| `weiter(stand, { maxWochen? }) → WeiterErgebnis` | **„Weiter“** (ADR 0013): schließt Wochen nacheinander ab, bis ein Halt erreicht ist (siehe „Zeit im Fluss“). |
| `naechsteWoche(stand) → WeiterErgebnis` | **„Nur eine Woche weiter“** (Einzelschritt); hält ebenso, wenn ein neuer Anlass entsteht. |
| `beendeWoche(stand) → { stand, bericht }` | Der **Rechenschritt** einer Woche (für Tests und Werkzeuge; die App nimmt `weiter`/`naechsteWoche`). Reihenfolge: offene Starts (Personal) → in der letzten Woche des Jahres **Ehrung der Jahreswertung** → **Pflege durch das Personal und Vorhaben** (Stimmungspunkte besonderer Tage dieser Woche zählen mit) → Fütterung/Wachstum/Training → Bindung, Stimmung, Phasenwechsel (**Kinderstube**: Einzug, Erwachsenwerden, Bedenkzeit), Eigenheiten (beim Halbstarken), Entdeckungen → Kosten → neue Woche: Schlupf zu Hause → **Halter** → Abschied am Lebensende (eigene und bei Haltern; ein Vorhaben mit ihnen entfällt) → Jahreswechsel (Verbands- und Zuchtbuchgebühr) → **Briefe der Halter** → Markt → Abrechnung (Gönner) → Zuchtnotizbuch → **Bindungsmomente** (Briefe) → Einladung zum Festtag → **Briefe der Rivalen** (`rivalenPost`) → neue Jahreszeit: neue besondere Tage → Archiv (alte Ranglisten, alte Einladungen) → **Zeitraum** fortschreiben (`stand.zeit.zeitraum`). Wirft `ausflugLaeuft`, solange ein Ausflug auf die Wahl wartet. `bericht.ereignisse`, `bericht.finanzen` (`Finanzen`). |
| `serialisiere(stand)` / `deserialisiere(text)` | Speichern/Laden mit Formatprüfung, Version und `MIGRATIONEN` (siehe „Spielstand und Migrationen“). |
| `setzeAssistenzmodus(stand, an)` | Barrierefreiheit: Beim selbst geführten Start gilt `ASSISTENZ_P` (ersetzt das Minispiel, Bindungszuwachs bleibt). |

Ereignisarten (`EreignisArt`): `besondererTag` (nur im Zeitraum), `schlupf`, `taubesEi` (zu Hause oder beim Halter), `eiAbgegeben` (gelagertes Ei geht von selbst an einen Halter), `schlupfbrief`, `kinderstube`, `zuchtbuch` (Erfolgsbrief eines Halters), `mutation` (Besonderheit beim Schlupf), `phasenwechsel` (auch „zuchtreif“), `jahreszeit`, `neuesJahr`, `markt`, `wettbewerb`, `warnung`, `mangel`, `insolvenz`, `notizbuch`, `kosten`, `tagewerk` (Zusammenfassung der Zuwendung der Woche), `entdeckung`, `bindung`, `abschied`, `lehrauftrag` (Meistertechnik gelernt oder Lehrauftrag beendet). `eiVerfallen` kommt nicht mehr vor (bleibt im Typ für alte Berichte).

### Spielstand und Migrationen

- **Speicherform:** Die Hülle `{ format, version, genschema, stand }` trägt das Genschema (Locus-IDs je Autosom und Z); im Stand steht jedes Genom als eine Textzeile (`speicherform.ts`). Gelesen wird nach dem Schema der Datei, nicht nach dem heutigen Katalog. `deserialisiere(serialisiere(stand))` ergibt denselben Stand. Hilfen: `genschema()`, `kompaktesGenom(genom, schema)`, `leseKompaktesGenom(zeile, schema)`.
- **Gestalt:** Nach den Migrationen prüft das Laden, ob der Stand alle Felder des Typs `Spielstand` in der richtigen Art hat (`spielstand-form.ts`, Bausteine in `form.ts`). Fehlt etwas, lädt er nicht, und die Meldung nennt die Stelle. Die Beschreibung ist an die Typen gebunden: Ein neues Feld in `typen.ts` ist hier ein Typfehler, bis es beschrieben ist.
- **Kompatibilitäts-Schnitt vor 1.0 (ADR 0038):** Bis zur Veröffentlichung von 1.0 bleibt die Version bei 7, `MIGRATIONEN` ist leer, und Änderungen an der Form brauchen keine Migration. Stände unter `AELTESTE_LADBARE_VERSION` werden mit `Spielfehler.code === 'veralteterSpielstand'` abgelehnt – die App bietet dann ein neues Spiel an. Mit 1.0 wird der Stand zum Anker; danach bringt `MIGRATIONEN[v]` Version `v` auf `v + 1`, auf rohem JSON mit eigenen, eingefrorenen Konstanten, ohne heutigen Fachcode.
- **Aufzählungen wachsen ohne Migration:** Felder je Disziplin (`Drache.erfahrung`) und die Stufe je Gebäude füllt das Laden auf (`ergaenzeAufzaehlungen`, fehlende Disziplin = 0, fehlendes Gebäude = Startstufe). Tests entfernen im Teststand eine Disziplin bzw. Gebäude und prüfen das Auffüllen.
- **Unbekanntes beim Laden:** Unbekannte Genome, Wappen, Schwierigkeitsgrade und Startwege sind ein Fehler (`ungueltigerSpielstand`). IDs, die nur Erinnerung oder Besitz sind (erlebte Szenen, Gerüchte, Gegenstände, besondere Fundstücke, Glücksbringer, Hort-Kennungen), entfernt `ohneUnbekannteIds` still. Ein Test prüft, dass jede im Teststand gespeicherte ID im heutigen Katalog steht.
- **Bedeutung statt Text:** Titel stehen als `DrachenTitel` (Sieger einer Veranstaltungsart ohne Jahr – `VeranstaltungsArt` –, Meister, Champion; Text: `titelName`), Hort-Funde im Lebensbuch als `LebensbuchEintrag.hort` (`HortQuelle`, Andenken aus `HORTSTUECKE`; Text: `hortName`). Die übrigen Lebensbuch-Texte, Briefe und Erinnerungen sind geschriebener Text und werden nie ausgewertet.
- **Teststände:** Zu jeder ladbaren Version liegt eine echte Datei unter `test/spiel/staende/` (Herkunft in der README dort). Sie wird geladen und weitergespielt.
- Optionale Felder haben eine festgelegte Bedeutung, wenn sie fehlen (z. B. `Brief.rivale`, `Drache.ausRitual`, `Drache.blessur`); Bereiche wie `trophaeenzimmer`, `werkbank`, `expeditionen`, `auftraege`, `schwierigkeit` und `gruendung` sind Pflichtfelder, die `neuesSpiel` anlegt.

### Stellwerte: was ein Schwierigkeitsgrad verstellt (Code-Review F13)

Ein Grad ändert den Rahmen, nicht die Regeln ([Spielstart](../../../../design/systeme/spielstart.md#schwierigkeitsgrade)). Die Grundwerte bleiben in ihren Tabellen (`START`, `GERAETE`, `NPC_FELD` …). Ein Grad setzt je Stellgröße nur einen Faktor darauf: `SCHWIERIGKEITEN` in `daten/schwierigkeit.ts`, vollständig über `STELLGROESSEN`. Die Grade sind die Voreinstellungen der Gründung: `ausgewogen` („Normal“) und `sandbox` (`SCHWIERIGKEIT_NAME`). Die Grade wirken auf die Gründung (`GRUENDUNG_JE_GRAD`); im laufenden Spiel spielen beide mit den Grundwerten („Schwer“ ist gestrichen, ADR 0031, Nachtrag 2026-12-07). Der Grad steht im optionalen Feld `stand.schwierigkeit`; fehlt es, gilt „Normal“. Ein gespeichertes `schwer` lädt als „Normal“, ein unbekannter Grad lädt nicht.

Wer einen dieser Werte braucht, liest ihn über `stellwerte(stand)` und die Abfragen in `stellwerte.ts`, nie direkt aus der Tabelle:

| Stellgröße | Abfrage | Lesestellen |
|---|---|---|
| `startgeld` | `startgeld(w)` | `neuesSpiel` (einmalig) |
| `preise` | `preisNachGrad(w, grundpreis)`, `futterpreis(w, …)`, `geraetPreis(stand, g)` | Händlerangebot (`markt.ts`, Preis steht danach im Angebot), Ausrüstung, Geräte, `ausbauPreis`/`gebaeudeInfo`, Personal (`personalKandidaten`, Handgeld; das Gehalt steht beim Einstellen im Stand), Futter (`versorgung`) |
| `gegnerNiveau` | `gegnerStaerke(w, liga, disziplin)` | `gegnerfeld` (Mittel, Streuung und Grenzen des Niveaus) |
| `gegnerFuehrung` | `gegnerFuehrungHoechstens(w)` | `gegnerfeld` in Rennen und Zielschießen |

So verstellt ein Grad einen Wert: seine Zeile in `SCHWIERIGKEITEN` ändern. Ein neuer Grad kommt als Wert von `Schwierigkeit` (`typen.ts`) dazu; dann verlangt der Compiler seine Zeile hier, in `GRUENDUNG_JE_GRAD` und `SCHWIERIGKEIT_NAME`. Beim Start `neuesSpiel(seed, { schwierigkeit: 'sandbox' })`. Eine neue Stellgröße kommt in `STELLGROESSEN`; dann verlangt der Compiler ihren Faktor in jedem Grad und ihre Prüfung im Test `stellwerte.test.ts`, der mit künstlichen Graden zeigt, dass jede Stellgröße an ihren Lesestellen wirkt. Die Zufallszüge hängen nicht am Grad.

## Zeit im Fluss: „Weiter“ bis zum nächsten Halt (ADR 0013)

Die Woche bleibt die Recheneinheit, aber nicht die Zugeinheit. **Ablauf eines Spielerzugs aus Sicht der App:**

1. **Halt ansehen:** `haltInfo(stand)` → `{ woche, halte, halt, zeitraum }`. `halte` sind die Anlässe des letzten Anhaltens (wichtigste zuerst, `HALTE.rang`), jeweils mit `erledigt`; `halt` ist der wichtigste noch offene. Über `ort` und die IDs (`drachenId`, `eiId`, `festtagId`, `briefId`) führt die App an den richtigen Ort. Nach dem Laden liefert `haltInfo` dasselbe.
2. **Entscheiden:** am Anschlagbrett nennen und starten, Ei wählen, Namen geben, Kinderstube, Vorhaben der Jahreszeit (`waehleVorhaben`), besondere Tage …
3. **„Weiter“:** `weiter(stand)` → `WeiterErgebnis` `{ stand, bericht, halte, halt }`. „Nur eine Woche“: `naechsteWoche(stand)`. Vorher `pruefeWeiter(stand)` (Grund: ein begonnener Ausflug wartet auf die Wahl).

| Funktion | Zweck | Prüfung |
|---|---|---|
| `weiter(stand, { maxWochen? })` | Wochen abschließen bis zum ersten Halt (höchstens `HALTE.maxWochen`; spätestens die nächste Jahreszeit hält). Genau eine Folge von `naechsteWoche`-Schritten – deterministisch dasselbe Ergebnis. | `pruefeWeiter` |
| `naechsteWoche(stand)` | eine Woche; gibt es danach einen neuen Anlass, hält es (Brief über den Zeitraum, `halte`). Ohne Halt: kein Brief, der Zeitraum wächst weiter. | `pruefeWeiter` |
| `haltInfo(stand)` | warum gerade gehalten wird (`HaltInfo`, `HaltEintrag` = `Halt` + `erledigt`) | |
| `starteZeit(stand)`, `leererZeitraum(woche, geld)` | intern (Spielstart, Laden alter Stände) | |

**`Halt`** = `{ art, text, schluessel, ort, entscheidung, dringend, drachenId?, eiId?, festtagId?, briefId? }`. `entscheidung: false` heißt Nachricht (z. B. Schlupf, Phasenwechsel); `erledigt` gibt es nur für Entscheidungen. Texte: `HALT_TEXTE`.

| `art` | Wann | `ort` | Anlass (`schluessel`) |
|---|---|---|---|
| `jahreszeit` | erste Woche jeder Jahreszeit (Vorhaben wählen) | `jahreszeitplan` | je Saison; erledigt mit `waehleVorhaben` |
| `festtag` | Festtagswoche, wenn ein eigener Drache starten kann (oder schon genannt ist) | `anschlagbrett` | je Festtag; erledigt (`festtagErledigt`), wenn kein weiterer eigener Drache mehr nennbar ist und kein selbst geführter Start mehr auf das Minispiel wartet |
| `verpaarung` | legebereites Weibchen mit möglichem Partner (aus `offeneEntscheidungen`) | `box` | je Weibchen **und Legepause** (`letztesGelege`) – also nicht jede Woche |
| `gelege` | ungebrütetes Ei wartet | `bruthaus` | je Ei |
| `schlupf` | Schlupf zu Hause | `bruthaus` | je Drache |
| `namenGeben` | unbenannter Schlüpfling | `bruthaus`/`kinderstube`/`box` | je Drache; erledigt mit `benenneDrache` |
| Phasenwechsel, Erwachsen, Zuchtreife | halten seit ADR 0037 nicht (Routine, steht im Wochenbericht) | – | – |
| `kinderstube` | erwachsenes Jungtier in der Kinderstube | `kinderstube` | je Drache (einmal, auch über die Bedenkzeit) |
| `brief` | ungelesener Schlupfbrief: ins Zuchtbuch?; Merles Frage von unterwegs | `post` | je Brief |
| `farbschlag` | Farbschlag anmeldbar | `verbandshaus` | je Ausprägung |
| `warnung` | Geld reicht nur noch wenige Wochen (`HALTE.geldWochen`); Notunterbringung; Gesundheit (Überanstrengung, Verdauung, Mangel, Speck); Gönner | `kontor`/`stall`/`box` | Geld, Notunterbringung und Gönner je Saison, Gesundheit je Drache und Saison |
| `abschied` | ein eigener Drache nimmt Abschied (Text nennt ein entfallenes Vorhaben) | `post` | je Drache |
| `bindungsmoment` | neuer Bindungsmoment (Brief) | `post` | je Brief |

**Derselbe Anlass hält nur einmal:** Was beim Druck auf „Weiter“ schon ansteht, gilt als gesehen (`stand.zeit.gesehen`, Schlüssel → Woche; Anlässe, die nicht mehr bestehen, vergisst das Spiel nach `HALTE.gedaechtnisWochen`). Dringende Fristen (Ei, Kinderstube) halten nicht noch einmal; `offeneEntscheidungen(stand)` zeigt sie weiter mit `dringend`.

**`Zeitraumbericht`** (`WeiterErgebnis.bericht`) = `{ von, bis, wochen, ereignisse: ZeitraumEreignis[] (mit Woche), finanzen: Finanzen (Summen, Kontostand am Ende), wochenberichte: Wochenbericht[] (dieses Aufrufs), briefId }` – die Zeit **seit dem letzten Halt** (auch Einzelschritte davor). Beim Halt schreibt das Spiel daraus den **Brief über den Zeitraum** (`art: 'zeitraum'`, `briefId`) und beginnt einen neuen Zeitraum (`stand.zeit.zeitraum`).

## Gebäude und Unterbringung

Jedes Gebäude (`stall`, `bruthaus`, `labor`, `kontor`, `sonnenwiese`, `werkbank` und die Anlagen des Trainingsplatzes, siehe unten) hat sichtbare Ausbaustufen (`stand.gebaeude[g]`, 1 = Grundstufe, 0 = nicht gebaut); mit welcher Stufe es zu Beginn dasteht, sagt `GEBAEUDE[g].start` (das Labor wird erst gebaut, ADR 0031 Nachtrag Startgebäude). Fehlt ein Gebäude in einem geladenen Stand, ergänzt das Laden es mit Stufe 0 (`ergaenzeAufzaehlungen`). Namen, Kapazitäten, Preise und Beschreibungen je Stufe: `GEBAEUDE` (`daten/wirtschaft.ts`). Der Stall gibt Boxen (höhere Stufen heben die Stimmung), das Bruthaus Nester für Eier in Brut und Schlüpflinge und Plätze in der **Kinderstube** (`KINDERSTUBE`), das Labor Stellplätze für Geräte (`GERAETE[g].stellplaetze`), das Kontor einen Aufschlag auf Verkaufserlöse (`KONTOR_VERKAUFSBONUS`), die Sonnenwiese Plätze für Ruheständler.

| Funktion | Zweck | Prüfung |
|---|---|---|
| `baueAus(stand, g)` | nächste Ausbaustufe bauen (mit `GEBAEUDE[g].braucht` erst ab der Stufe eines anderen Gebäudes: die Werkbank ab der Werkstatt) | `pruefeAusbau(stand, g)` |
| `ausbauPreis(stand, g)` | Preis der nächsten Stufe oder `null` (voll ausgebaut) | |
| `gebaeudeInfo(stand, g)` | Stufe, Stufenname, Beschreibung, Kapazität, Belegung, nächste Stufe, `ausbauGrund` – für die Baupläne am Bautisch im Kontor | |
| `gebaeudeStufe(stand, g)`, `kapazitaet(stand, g)` | Kurzabfragen | |
| `unterbringung(stand)` | **Wer wohnt wo** (für Raumansichten): `boxen` (je Box Drachen-ID oder `null`), `notunterbringung`, `nester` (je Nest `{ art: 'ei' \| 'schluepfling', id }` oder `null`), `gelagerteEier`, `kinderstube` (je Platz Drachen-ID oder `null`), `sonnenwiese` | |
| `belegteBoxen`, `freieBoxen`, `boxDrachen`, `schluepflinge`, `belegteNester`, `freieNester`, `freieWiesenplaetze`, `kinderstubenPlaetze`, `kinderstubenTiere`, `freieKinderstubenPlaetze` | Hilfen (Kinderstuben-Tiere belegen keine Box) | |


### Gründung: Urkunde, Werkstatt, Gründungsmarkt (ADR 0031)

Ein neues Spiel beginnt mit der Gründungsurkunde (`neuesSpiel` mit `kuerzel`, `zuechter`, `wappen`, `schwierigkeit`, `gruender`; Prüfung `pruefeNeuesSpiel`, `pruefeUrkunde`). Im Stand stehen nur optionale Felder mit festgelegter Bedeutung: `gestuet.zuechter` (fehlt: keiner), `gestuet.wappen` (fehlt: `WAPPEN_VORGABE`), `gruendung.weg` (fehlt: klassisch), `schwierigkeit` (fehlt: Normal). `urkundeVon(stand)` liefert alles mit den Vorgaben. Die Urkunde hängt als Wandstück `gruendungsurkunde` von Woche 0 an (`wandstuecke`).

- **Startwege** (`Gruenderwahl`): `klassisch` (ohne Angabe Zug für Zug wie vor der Gründung: Durchspieltest und Langzeit-Probe bleiben gleich), `markt` (IDs aus `gruendungsmarkt(seed, grad, wuerfe)`), `werkstatt` (ein `GruenderPaar` aus Entwürfen). Ein Start-Ei (sicher, im Nest) gibt es nur auf Wegen mit `GRUENDUNG_START_EI` (nur `klassisch`); sonst sind die Gründer sofort verpaarbar.
- **Werkstatt:** Ein Entwurf (`GruenderEntwurf`) ist Art, Geschlecht, Muster und die Abweichungen vom Wildtyp der Art (`erzeugeReferenztier`, 0 Punkte). Kosten je Allel: `allelKosten` aus dem Katalog und den Häufigkeiten der Art (`wildFrequenzen`, gekoppelte Gene aus den Haplotypen), Regeln und Zahlen in `WERKSTATT_KOSTEN`; `punktestand` deckelt die Rückgabe je Paar. Wählbar ist, was die Art in der Wildbahn trägt (`istWaehlbar`); Ur-Allele und die seltenen Arten nur mit `GRUENDUNG_JE_GRAD[grad].seltenes`. Ideal-Allele sind erlaubt, wenn die Punkte reichen. `werkstattGene` liefert die Gene mit Wahl für die Oberfläche, mit Erbweise (`erbweise`, über die wählbaren Allele), Wirkung je Allel bzw. je Stufe und Epistasie; Last-Gene sind dort sichtbar und wählbar wie alle anderen (kein Gerät nötig), `zufallsPaar` „Überrasch mich“. Die Gründer übernehmen Genom und Muster des Entwurfs (`drachAusIndividuum`).
- **Gründungsmarkt:** `GRUENDUNGSMARKT.angebote` Tiere aus dem Weltsamen (eigener fester Strom `gruendungsmarkt`), die letzten beiden ein kostenloses Wildfang-Paar derselben Art; Preis `marktPreis` (Wert der Anlagen über einem Freibetrag), nie über den Gründungspunkten (zu teure Angebote werden als Wildfang neu gezogen). Jeder Platz hat einen eigenen festen Strom aus Samen, Platz und Wurf; `neuGewuerfelt` zählt die Würfe aller nicht gewählten Plätze hoch („Neu würfeln“), die gewählten bleiben unverändert. `pruefeMarktwahl`: zwei oder drei Tiere, Weibchen und Männchen, in den Punkten.
- **Probe:** `werkzeuge/gruenderpaare.ts` und `langzeit-probe.ts --gruendung werkstatt:<grad>:<profil>` bzw. `markt:<grad>`.
### Trainingsplatz (ADR 0022)

Je Disziplin eine **Anlage** (`ANLAGEN`: Präsentationsring, Flugparcours, Schießstand) in zwei Stufen, beim Spielstart nicht gebaut; gebaut wird wie jedes Gebäude (`baueAus`, Preise in `TRAININGSANLAGE`). Welche Anlage zu welcher Disziplin gehört, steht vollständig in `ANLAGE_DER_DISZIPLIN`; Flug- und Bodenrennen teilen sich den Flugparcours. Stufe 1 beschleunigt das **Training** der Disziplin (`anlagenTrainingsFaktor`, im Wochenlauf neben Coach, Eigenheiten und Mentoren), Stufe 2 beschleunigt es stärker (`TRAININGSANLAGE.trainingsFaktor`, ADR 0037) und erlaubt **Lehraufträge** für die Meistertechnik. Keine Anlage hebt eine Obergrenze. Training ohne Anlage geht wie zuvor.

| Funktion | Zweck | Prüfung |
|---|---|---|
| `trainingsplatz(stand)` | `{ sichtbar, anlagen: AnlagenInfo[] }`: je Anlage Stufe, Disziplinen, Trainingsfaktor, Meistertechniken (Name, Wirkung) und die Coaches, die dort stehen; `sichtbar` erst mit der ersten gebauten Anlage | |
| `uebungslauf(stand, drachenId, ziel, lauf?)` | **Übungslauf**, reine Abfrage: Aufgabe des Minispiels mit dem Bezug des Drachen (`Minispielaufgabe`), Werte, Basiswert, Korridor (Schau) und Einflüsse; `ziel` = `{ disziplin: 'schau' }`, `{ disziplin: 'rennen', strecke }`, `{ disziplin: 'zielschiessen', zielbahn }` oder `{ disziplin: 'kampf', art?, gegnerId }` (zweiter eigener Drache); `lauf` wählt eine andere Strecke bzw. andere Ziele. Kein Gegnerfeld, kein Start, ändert den Stand nicht | `pruefeUebungslauf` (`pruefeUebenden` für den Drachen: Anlage gebaut, eigener Drache im Stall, ab halbstark; im Kampf dasselbe für den Gegner) |
| `uebungsErgebnis(lauf, ausfuehrung)` | eigenes Ergebnis in der Einheit der Disziplin und die Führungsgüte p, ohne Platz und ohne Lohn (Schau: p; Rennen: `{ zeit }`; Zielschießen: `{ punkte }`; Kampf: `{ zuege }`, dazu `gegner`) | wie `werteStartAus` (`pruefeRennzeit`, `pruefePunkte`) |
| `beginneLehrauftrag(stand, coachId, drachenId, technikId)` | Ein Coach der Disziplin lehrt dem Drachen nebenher eine Meistertechnik (`Personal.lehrauftrag`); nach `LEHRAUFTRAG.wochen` Wochen gelernt (Wochenlauf: Lebensbuch, Bericht, Ereignis `lehrauftrag`) | `pruefeLehrauftrag` (kein Stallbursche, Coach der Disziplin, Anlage in der nötigen Stufe, Coach lehrt niemanden sonst, Drache wie beim Üben: ab halbstark, Rennklasse, nicht schon gelernt) |
| `brecheLehrauftragAb(stand, coachId)` | Abbruch, der Fortschritt verfällt | `pruefeLehrauftragAbbruch` |
| `lehrauftraege(stand)` | laufende Aufträge `{ coach, drache, technik, wochen, gesamt, fertigInWoche }` | |

Ein Coach lehrt einen Drachen zur Zeit. Die Zahl der Techniken je Drache ist nicht begrenzt (ADR 0060). Er endet ohne Technik, wenn der Coach entlassen wird (der Auftrag hängt am Coach) oder der Drache den Stall verlässt (Verkauf, Vermittlung, Ruhestand, Abschied); das meldet der Wochenlauf. Ein fehlendes `lehrauftrag` heißt „lehrt nichts“ (auch in älteren Ständen).

**Überbelegung:** Schlüpflinge bleiben in ihrem Nest im Bruthaus und brauchen keine Box, Jungtiere in der Kinderstube auch nicht. Ab dem Jungdrachen braucht jeder übrige Drache im Stall eine Box; wer keine hat, kommt in die **Notunterbringung** (Kosten `KOSTEN.notunterbringung`, Warnung, Stimmungsabzug). Boxen werden nach Ankunft (ID) vergeben, damit sie stabil bleiben, solange niemand auszieht. Kauf vom Händler braucht eine freie Box. Ruheständler brauchen keine Box. Eine laufende Expedition, die ein Tier heimbringen kann, hält eine Box frei (`reservierteBoxen`): `freieBoxen` zieht sie ab, ein Kauf füllt sie nicht.

## Drachen anzeigen

| Funktion | Zweck |
|---|---|
| `stallDrachen(stand)` | Drachen im Stall bzw. als Schlüpfling im Bruthaus (ohne Ruheständler) |
| `eigeneDrachen(stand)`, `ruhestaendler(stand)`, `istEigen(d)` | alle eigenen bzw. die auf der Sonnenwiese |
| `sichtbareInfo(stand, id, notizbuch?)` | **alles Sichtbare** – siehe unten |
| `aussehenVon(drache, woche)` | `Aussehen` für die Darstellung (Jungtiere kleiner, Futter-Pigmente) |
| `lebensphase(d, woche)` | Schlüpfling → Jungdrache → Halbstarker → Adult (`LEBENSPHASEN`) → Alt (nach der Lebensdauer-Anlage, `LEBEN`) |
| `lebensabschnitt(d, woche)` | `jugend` \| `bluete` \| `veteran` \| `alt` (Grenzen in `LEBEN`) |
| `istZuchtreif(d, woche)` | ab `LEBEN.zuchtreifAbWochen` Lebensalter |
| `auspraegung(d, woche)` | Ausprägung mit **Altersfaktor** `altersfaktor(d, woche)`: Plateau, dann langsamer Abbau, ab „Alt“ schneller (Masse und Panzerung bleiben; Werte in `LEBEN`) |
| `altAbWochen(lebensdauer)`, `lebensendeAlter(d)`, `alterInJahren(d, woche)` | Altersgrenzen aus der Lebensdauer-Anlage |
| `zuchtnotizbuch(stand)` | erschlossene Mendel-Genotypen; bei vielen Tieren einmal berechnen und an `sichtbareInfo` übergeben |

`SichtbareInfo` enthält Aussehen, Attribute (`WertAnzeige`), Wesen, Zucht, Eltern/Großeltern, Inzucht, Trägerstatus, Genotypen, Zertifikate, Titel, Ergebnisse, Plan, Quellen und:

- `rufname`, `benannt` (Schlüpflinge `false` → Namensschild „Namen geben“), `kennzeichen` (z. B. „AS-17“)
- `ort`: `'box' | 'notunterbringung' | 'bruthaus' | 'kinderstube' | 'sonnenwiese' | 'halter' | null` (`null`: verkauft, verabschiedet, fremd)
- `halter`: `{ id, name, ort, seit, eingetragen } | null` (Nachzucht bei Haltern), `besonderheit` (seltenes Ereignis aus dem Ei)
- `potenzial`: genetisches Potenzial der Leistungsattribute – nur mit Knochenleuchte (bzw. früherem Befund), sonst `null`
- `genotyp`: auch Mustergene (Musterlinse) und Bauplan-/Kopfgene (Skelettspiegel); bei Tieren außerhalb des Gestüts nur, was Geräte früher gezeigt haben (`Drache.befund`). Jeder `BekannterGenotyp` (ebenso `EiGenbefund`) trägt `auspraegung` in Worten, verdeckte Gene als „verdeckt: Segelflügel“, und `auspraegungArt` (`'offen' | 'verdeckt' | 'zwischenform'`, `auspraegungImTier`) für die Anzeige
- `art` (Art, benannter Hybrid wie „Kriechwyvern“ oder „Mischling“, `artBezeichnung`) und `mischung` („Wyvern × Lindwurm“, `artMischung`, `null` bei einer Art); ebenso in Händlerangebot, Deckkatalog, Ei und Zuchtbuch. Hybridnamen: `HYBRIDE`, `hybridVon`
- `lebensabschnitt`, `alterJahre`, `zuchtreif`, `legepauseBis` (Weibchen: erste Woche, in der sie wieder legen kann)
- `bindung: { wert, stufe, name, naechsteStufeAb }`, `stimmung: { stufe, name }` – für Pose und Symbole im Stall
- `erfahrung`: je Disziplin 0–100 (`Record<Disziplin, number>`)
- `eigenheiten: { bekannt: [{ id, name, beschreibung, wirkung }], unbekannt, festgelegt }` – nur Aufgedecktes; `festgelegt: false` vor dem Halbstarken
- `vorlieben: { lieblingsfutter, abneigung, beschaeftigung, unbekannt }` – `null` = noch unbekannt
- `lebensbuch: LebensbuchEintrag[]` (`{ woche, art, text, bezug? }`), `pokale` (Plätze 1–3 für die Boxtür)
- `techniken` (`{ id, name, anwendungText, fortschritt, gelernt }`), `vorhaben` (Name des Vorhabens, das ihm gilt, oder `null`), `reitbar` (ab „Verbunden“, erwachsen, flugfähig), `begleiter` (Seelenband)

## Drachenleben

### Bindung (0–100)

Vier Stufen Scheu, Vertraut, Verbunden, Seelenband (`BINDUNGSSTUFEN`: Bereich, Verschiebung der Korridor-Obergrenze). `bindungsstufe(wert)`, `bindungsstufeDef(wert)`, Stellwerte in `BINDUNG`.

- Zuwachs durch Vorhaben, besondere Tage und den selbst geführten Start (nicht durch das Personal): Grundwert · Phasenfaktor (Jungtiere schneller) · (1 − Bindung/100)².
- **Sockel „Vertraut“:** Das Personal hebt scheue Tiere langsam bis zur Stufe „Vertraut“. Erwachsene ohne Zuwendung verlieren etwas, nie unter diesen Sockel.
- Lieblingsfutter im Plan, Mentoren auf der Sonnenwiese und Beschützer im Stall geben kleine Boni. Eine neue, höhere Stufe kommt ins Lebensbuch (Ereignis `bindung`).

### Stimmung

`missmutig | ruhig | zufrieden | uebermuetig`, wöchentlich neu aus: Lieblingsfutter bzw. Abneigung im Plan, Zuwendung der Woche, Erschöpfung bzw. Übertraining, Erbkrankheit, Verdauungsprobleme, allein im Stall, Notunterbringung, Stallausbau, Sonnenwiese, Eigenheiten. Wirkt auf die Tagesform im Wettbewerb. Daten: `STIMMUNGEN`, `STIMMUNG`, `stimmungDef(s)`.

### Eigenheiten und Vorlieben

- Katalog `EIGENHEITEN`: wirksame und rein charmante Eigenheiten. Jede Definition hat `name`, `satz` („ist ein Angeber“), `beschreibung`, `wirkung` (Text oder `null`), `bereich`.
- **Zuweisung** (Stellwerte in `daten/drachenleben.ts`) beim Übergang zum Halbstarken, deterministisch aus Wesen-Genen, Aufzucht (Zuwendung, Abwechslung im Futter) und einem festen Zufallsstrom je Spiel und Drache. Unverträgliche schließen sich aus. Zugekaufte und Gründer haben sie von Anfang an.
- **Vorlieben:** Lieblingsfutter und Abneigung (teilweise von den Eltern geerbt, `VORLIEBEN_ERBGANG`), Lieblingsbeschäftigung (nach dem Wesen; wirkt beim Spielen, wenn bekannt).
- **Prägung des Lieblingsfutters:** Bis zum Halbstarken summiert `drache.praegung.futter` die Portionen je Futtersorte aus dem Plan. Beim Übergang zum Halbstarken wird das Lieblingsfutter mit `VORLIEBEN_PRAEGUNG.chance` eines dieser Futter, gewichtet nach Portionen – nie die Abneigung, nie ein schon aufgedecktes. Bis dahin ist es nicht festgelegt und lässt sich nicht aufdecken. `istGepraegt(drache)` = Eigenheiten und Lieblingsfutter stehen fest.
- **Aufdecken:** Spielen, Ausflüge (Quelle `'ausflug'`), Zeit im Gestüt (Lieblingsfutter bzw. Abneigung im Plan fallen eher auf), Wettbewerbe (beteiligte Wettbewerbs-Eigenheit). Die Verhaltensforscherin (Phase 5) ist als `Aufdeckquelle` `'forscherin'` vorgesehen. `verborgenes(drache)` listet Unbekanntes (nur für Logik/Tests, nicht anzeigen).

### Erfahrung, Lebensbuch, Namen

- Erfahrung je Disziplin 0–100 aus Starts (mit Platzbonus), Training (`Drache.training`, ADR 0039) und Technik-Tagen, jeweils abnehmend zur Obergrenze (`ERFAHRUNG`). Wirkt auf den Basiswert über `erfahrungsFaktor`.
- Lebensbuch (`drache.lebensbuch`, in `sichtbareInfo`): Schlupf, Ankunft, Namensgebung, Phasenwechsel, Zuchtreife, Eigenheit/Vorliebe entdeckt, Bindungsstufe, erster Start, Siege, Titel, Nachkommen, Abgabe, Ruhestand, Abschied, Ausflug, Fundstück, Technik.
- `benenneDrache(stand, id, name)` – Prüfung `pruefeName(stand, id, name)`: Länge und erlaubte Zeichen, kein zweiter gleicher Rufname im Gestüt. Eigene Zucht und Gründer bekommen den Zwingernamen („Funkel vom Aschenhorst“). Erneutes Benennen ist möglich (Lebensbuch: „Heißt jetzt …“).
- `namensvorschlaege(stand, id)` – freie Rufnamen aus `RUFNAMEN` (`daten/namen.ts`) nach Art und Geschlecht, Mischlinge gewichtet nach Artanteil; je Drache fest aus dem Weltsamen.

### Ruhestand, Abschied, Ahnengalerie

| Funktion | Zweck | Prüfung |
|---|---|---|
| `schickeInRuhestand(stand, id)` | Veteran oder „Alt“ auf die Sonnenwiese: keine Box, kein Training, keine Starts, geringerer Unterhalt, eigener Plan entfällt (`planId = null`, Standardplan der Lebensphase); Mentor-Bonus für Jungtiere | `pruefeRuhestand(stand, id)` |
| `ahnengalerie(stand)` | Einträge `{ drachenId, name, geschluepft, verabschiedet, titel, siege, rahmen: 'holz' \| 'silber' \| 'gold' }`; das Lebensbuch liefert `sichtbareInfo(stand, drachenId)` | |

`schickeInRuhestand` lässt ein laufendes Vorhaben mit dem Drachen bestehen. Am Lebensende nimmt ein Drache in `beendeWoche` Abschied (ein Vorhaben mit ihm entfällt): `status: 'verabschiedet'`, Brief (`art: 'abschied'`), Lebensbuch, Eintrag in der Ahnengalerie (Gold für Champions, Meister und Sieger in der Regional- oder Königlichen Liga, Silber für Sieger).

## Zuwendung je Jahreszeit (ADR 0013, ADR 0062)

Je Jahreszeit gibt es **ein Vorhaben** und `BESONDERE_TAGE` **besondere Tage**. Die tägliche Pflege macht das Personal (`ZUWENDUNG.personal…`).

### Vorhaben

`stand.zuwendung.vorhaben`: `{ id, saison, ziel, woche }` oder `null`. Zur Wahl stehen zwei feste und zwei der Jahreszeit. Was jedes tut, steht als Daten in `VORHABEN` (`daten/vorhaben.ts`): für wen es gilt (`fuer`), Wirkung je Woche, Zusatzwirkungen (Training, Spurensuche, Ruf, zusätzlicher besonderer Tag), Lieblingsbeschäftigung und Abschluss. Ein neues Vorhaben ist ein Eintrag dort und in `VORHABEN_TEXTE`.

| Funktion | Zweck | Prüfung |
|---|---|---|
| `jahreszeitplan(stand)` | **Fenster „Plan der Jahreszeit“:** `{ jahreszeit, vorhaben, festGrund, angebot, entfallen, rueckblick, besondereTage }`; `angebot` nennt je Vorhaben Grund und Kandidaten (`gern`: Lieblingsbeschäftigung) | |
| `waehleVorhaben(stand, id, ziel?)` | Vorhaben wählen; in der Woche der Wahl noch änderbar | `pruefeVorhaben`; Ziel allein: `pruefeVorhabenZiel` |
| `vorhabenFuer(stand, drachenId)` | Name des laufenden Vorhabens, wenn es diesem Drachen gilt | |
| `moeglicheTage(stand, zielId)` | **Boxansicht / Plan der Jahreszeit:** besondere Tage mit Name, Beschreibung und Grund; am Ei leer | |

**Abschluss:** Am Ende der Jahreszeit schreibt der Stallbursche einen Brief (`art: 'vorhaben'`), „Kennenlernen“ deckt dabei etwas auf. **Entfallen:** Verlässt der gewählte Drache das Gestüt oder bricht er zu einer Expedition auf, entfällt das Vorhaben (`gibZuwendungFrei`, `stand.zuwendung.entfallen`), und der Spieler darf neu wählen.

### Besondere Tage

Einzeln eingesetzt, **sie verfallen am Ende der Jahreszeit** (kein Ansparen). Jeder Tag liefert eine kurze Szene: `TagErgebnis` `{ art, zielId, titel, text, wirkungen: string[], bindungsmomente: Brief[] }` (Texte aus `TAG_TEXTE`, `TECHNIKEN[..].lernweg.uebung`, `AUSFLUG_SZENEN`). Er zählt als Zuwendung der Woche (Stimmungspunkte `stand.zuwendung.stimmung`) und steht im Brief über den Zeitraum.

| Funktion | Zweck | Prüfung |
|---|---|---|
| `besondereTage(stand)` | `{ saison, jahreszeit, gesamt, uebrig, genutzt: GenutzterTag[], letzteWoche, ausflugLaeuft }` | `pruefeBesondererTag` (Tag übrig, kein Ausflug offen) |
| `uebeTechnik(stand, drachenId, technikId)` | **Technik üben:** ein Teil des Wegs (`TECHNIK.tage` Tage bis gelernt, mit Mentor `TECHNIK.tageMitMentor`), Erfahrung, etwas Erschöpfung; gelernt → Fortschritt `TECHNIK.tage` und Lebensbuch | `pruefeTechnik` (nur die Kampftechniken mit `lernweg.weg: 'uebung'`; ab halbstark, nicht während eines Lehrauftrags); ob überhaupt eine geht: `pruefeTechnikUeben(stand, drachenId)` |
| `technikInfo(stand, drachenId)` | **Fenster „Technik üben“:** alle Techniken mit `lernart` (`uebung` oder `lehrauftrag`), `wirkungText` (Meistertechniken), `fortschritt`, `tage`, `mentor`, `gelernt`, `aktiv`, `anwendungText`, `grund` | |
| `technikMentor(stand, d, technikId)`, `technikTage(stand, d, technikId)` | **Mentor:** ein Ruheständler, der die Technik beherrscht und vor dem Drachen geschlüpft ist; mit ihm reichen `TECHNIK.tageMitMentor` Übungstage | |
| `technikWirkung(d, v)`, `technikWirkt(def, v)`, `gelernteTechniken(d)`, `vorbereitungsFaktor(d, v)` | Hilfen (Basiswert und Handhabung) | |

**Techniken** (`TECHNIKEN`, jede mit einem Anwendungsfall: Strecke und Rennklasse, Schauklasse, Zielbahn oder Jahreszeit; Techniken einer Rennklasse lernt nur, wer dort startet). Zwei Arten, unterschieden durch `lernweg` und `wirkung` (ADR 0022):
- **Kampftechniken** (`lernweg.weg: 'uebung'`: `rammstoss`, `kurzerAtem`, `schweiffinte`) lernt man an besonderen Tagen; sie ändern in jedem Kampf (Liga und K. o.) die Handhabung (`KAMPF_TECHNIK`) und stehen in den Einflüssen von Startaussicht und Startvorbereitung (`quelle: 'technik'`). Die früheren Basiswert-Übungstechniken und die Schauvorbereitung sind mit ADR 0037 entfallen; alte Technik-IDs im Spielstand ignoriert `gelernteTechniken` still.
- **Meistertechniken** (`lernweg.weg: 'lehrauftrag'`, je Schau, Rennklasse und Zielschießen eine, auf jeder Strecke und Bahn der Disziplin) lehrt ein Coach (siehe Trainingsplatz). Sie ändern einen sichtbaren Stellwert der **Handhabung** im Minispiel (`wirkung.art: 'handhabung'`, `Handhabung` in `daten/minispiele.ts`, Werte in `MEISTERTECHNIK`): Sog im Windschatten (`Fahrwerte.sog`), Energie je Sprint (`Fahrwerte.sprintKosten`), Haltezeit der Ladung (`Zielfuehrung.haltezeit`), in der Schau die Korridor-Obergrenze. Der Basiswert bleibt; `Basiswert.handhabung` trägt sie in `startbedingungen`, also in Minispiel, Bezugsläufe, Personal, Assistenzmodus, Startaussicht und Übungslauf gleichermaßen. In den Einflüssen stehen sie mit `handhabung` (Text) und in der Schau mit `o`. Gegner haben keine Techniken.

### Ausflug (zwei Schritte)

| Funktion | Zweck | Prüfung |
|---|---|---|
| `ausflugsziele(stand, drachenId)` | **Reisekarte:** `[{ id, name, beschreibung, reiten, grund }]`; Ziele mit `reiten` nur im Flug (ab „Verbunden“, erwachsen, flugfähig) | `pruefeAusflug(stand, drachenId, zielId)` (ab Jungdrache) |
| `beginneAusflug(stand, drachenId, zielId) → { stand, szene }` | verbraucht den Tag; `AusflugSzene` `{ drachenId, name, ziel, szeneId, titel, text, wahl: [{ index: 0 \| 1, text, moeglich }] }` | `pruefeAusflug` |
| `laufenderAusflug(stand)` | die Szene erneut (z. B. nach dem Laden), sonst `null` | |
| `waehleImAusflug(stand, wahl) → { stand, ergebnis }` | `AusflugErgebnis` = `TagErgebnis` + `{ wahl, entdeckung, fundstueck }`: Bindung, Stimmung, Eigenheit oder Vorliebe entdecken, etwas Erfahrung, Gold, Fundstück (Lebensbuch `fundstueck`), Lebensbuch `ausflug` | `pruefeAusflugswahl` |

**Karte im Kontor:** siehe „Abenteuer, Schatzsuchen und Abenteuerbuch“.

Daten: `AUSFLUGSZIELE`, `AUSFLUG_SZENEN` (je zwei Wahlmöglichkeiten; die alltäglichen `ALLTAGSSZENEN` und die Schritte der Schatzsuchen), `AUSFLUG`, `WESEN_ZUEGE`. Platzhalter `{name}`, `{er}`/`{Er}`, `{ihn}`, `{ihm}` nach dem Geschlecht. Szenen mit `passtZu` (Eigenheiten, Art, Wesenszug – `wesenZuege`, `staerksterWesenszug` –, Lieblingsbeschäftigung) kommen bei passenden Drachen öfter; zuletzt gesehene Szenen (`stand.zuwendung.szenen`) werden gemieden, solange es am Ziel andere gibt. Solange die Wahl aussteht, gehen „Weiter“ und weitere besondere Tage nicht.

**Erlebte Szenen und Voraussetzungen:** Mit der Wahl vermerkt das Gestüt die Szene dauerhaft in `stand.ausfluege.erlebt` (`ErlebteSzene` `{ anzahl, ersteWoche, ersterDrache, gewaehlt, abgeschlossen? }`). Szenen und Wahlen können `voraussetzungen` (`AusflugVoraussetzung`: Szene erlebt, Szene abgeschlossen, Gerücht bekannt, Gegenstand vorhanden; `voraussetzungen.ts`) tragen; eine Wahl, deren Ergebnis `schliesstAb` hat, schließt die Szene ab, danach kommt sie nicht wieder. Die Auswahl nimmt nur Szenen, die möglich sind (`szeneMoeglich`); eine Wahl ohne erfüllte Voraussetzungen ist `moeglich: false` (mit `fehlt`: fehlende Gegenstände) und wird von `pruefeAusflugswahl` abgelehnt. Ein Ergebnis kann ein Gerücht (`geruecht`) oder einen Gegenstand (`gegenstand`) bringen; beides landet ohne Doppelte in `stand.ausfluege.geruechte` bzw. `.gegenstaende`. Invariante: Jedes Ziel hat mindestens eine alltägliche Szene ohne Voraussetzungen, die nichts abschließt. `stand.ausfluege` wächst nur mit den Katalogen, nicht mit der Spielzeit.

## Abenteuer, Schatzsuchen und Abenteuerbuch (ADR 0024)

[Entwurf](../../../../design/systeme/abenteuer.md). Daten: `GEGENSTAENDE`, `GERUECHTE`, `ABENTEUER_TEXTE` (`daten/abenteuer.ts`), `SCHATZSUCHEN` (`daten/schatzsuchen.ts`), `PROBEN_KULISSEN`, `PROBE`, `KARTE_LESEN`, `GELAENDE`, `LANDMARKEN` (`daten/minispiele.ts`).

- **Schatzsuche = Tabelleneintrag:** Gerücht, Schritte, Karte, Schatz. `schatzsucheSzenen` macht daraus Ausflugsszenen: Schritt 1 verlangt das Gerücht, jeder weitere den vorigen abgeschlossen, dazu `braucht`. Je Schritt schließt genau eine Wahl ab; nach der Grabung (Probe `karte`) folgt am selben Tag der Schlussschritt (`amSelbenTag`, C3), dessen Wahlen das besondere Fundstück bringen. `SCHATZSUCHE_DER_SZENE` ordnet Schritte zu. Ist am Ziel ein Schritt möglich, kommt er vor allen anderen Szenen (`waehleSzene`).
- **Invarianten (Tests):** jedes Gerücht gehört zu genau einer Schatzsuche und kommt aus einer Szene; Fund-Gegenstände gibt es nur in Szenen, Händlerware hat einen Preis; aus jedem erreichbaren Stand ist jede Schatzsuche abschließbar (auch nach misslungenen Proben); kein Kreis; ein misslungenes Ergebnis schließt nie ab; je Schatzsuche höchstens eine Probe in einer Disziplin; die Schätze decken alle Seltenheiten ab.

| Funktion | Zweck | Prüfung |
|---|---|---|
| `ausflugsProbe(stand, wahl)` | **Probe** der Wahl im laufenden Ausflug, sonst `null`: Disziplin (`DisziplinProbe`: Rennen mit `strecke`, `fahrwerte`, `bezug`; Zielschießen mit `aufgabe`, `bezug`, `seed`; dazu `schwelle`, `schwierigkeit`, `einschaetzung` leicht/machbar/schwer, `versuch`) oder Karte (`KartenProbe`: `karte` = `KartenAufgabe`, `quellen` je Hinweis). Fest je Spiel, Szene und Versuch | |
| `waehleImAusflug(stand, wahl, ausfuehrung?)` | mit Probe: `{ zeit }`, `{ punkte }`, `{ gefallen }` (Proben „alle Ziele“, ADR 0045: Zahl der gefallenen Ziele), `{ grabung: Lage }` oder `'allein'` (Standard); `ergebnis.probe` = `ProbenErgebnis` `{ art, name, allein, gelungen, disziplin, ergebnis, schwelle, mass, kulisse, gegraben }`; misslungen gilt `misslungen` der Wahl | `pruefeAusflugswahl` (Gültigkeit von Zeit, Punkten, Stelle: wirft beim Auswerten) |
| `abenteuerbuch(stand)` | `{ seiten, neu, mehrText }`; Seite `{ ziel, name, besucht, eintraege, mehrZuEntdecken, neu }`; Einträge `SzenenEintrag` (erlebt/abgeschlossen, `erstesMal`, `anzahl`) und `SchatzsucheEintrag` (Zustand geruecht/erlebt/abgeschlossen, `geruechte` (Texte), `schritte`, `funde`, `naechste` (Liste `{ ziel, titel, ort, fehlt }`, bei einer ungeordneten Gruppe mehrere) samt `naechsteText`, `schatz` mit Finder); Reihenfolge: offene Schatzsuchen, abgeschlossene, Szenen nach dem ersten Mal | |
| `abenteuerbuchSeite(stand, ziel)` | eine Seite oder `null` | |
| `liesAbenteuerbuchSeite(stand, ziel)` | Einträge der Seite nicht mehr neu (`stand.ausfluege.gelesen`: Schlüssel → Signatur) | `pruefeAbenteuerbuchSeite` |
| `karte(stand)` | **Karte im Kontor:** je Ziel `KartenOrt` `{ zustand: 'unbekannt' \| 'besucht' \| 'abgeschlossen', angeboten, gehoben, offen, expeditionen }` aus demselben Stand wie das Buch; `angeboten` nennt die Ziele der Reisekarte (`angeboteneZiele`, dieselbe Quelle wie `ausflugsziele`) | |
| `gegenstandsAngebot(stand)`, `ausruestung(stand)` | Händlerware mit Preis und Grund; was das Gestüt besitzt | |
| `kaufeGegenstand(stand, id)` | Händlerware kaufen (gehört dem Gestüt, wird nie verbraucht) | `pruefeGegenstandkauf` |
| `kraemerGesuch(stand)`, `kraemerAnkauf(stand)` | was Krämer Kaspar in dieser Jahreszeit sucht (Ware, Ort, Portionen, Preis; ADR 0055); was zum Verkauf bereitliegt. Die Portionen bringt `waehleImAusflug` am gesuchten Ort nebenbei mit | |
| `verkaufeFunde(stand)` | alle mitgebrachten Portionen verkaufen; ändert nur Gold und `stand.kraemer` | `pruefeFundverkauf` |
| `schatzkarte(seed, id)`, `sichereHinweise(def)` | Karte einer Schatzsuche (nur Kern und Tests), Zahl der Hinweise, die die Kette sicher mitbringt | |

**Proben:** Schwelle = Ergebnis eines Bezugsdrachen mit allen Werten gleich der Schwierigkeit bei `P_SAUBER`; gelungen, wenn das eigene Ergebnis mindestens so gut ist. Allein: Lauf bei `ASSISTENZ_P`. Schwierigkeit sinkt bei früheren Versuchen gedeckelt bis `PROBE.maxErleichterung` (`probenSchwierigkeit`; bei Kulissen mit `versuchsErleichterung: false`, etwa `gruft`/Grauschwinge, kein Nachlass). Die kurzen Aufgaben: Rennen auf den ersten Sekunden einer Strecke, Zielschießen mit wenigen Zielen.

**„Karte lesen“** (`kartelesen` im Index, `minispiele/kartelesen.ts`): `erzeugeSchatzkarte`, `kartenAufgabe` (bekannte Hinweise, Ausschlüsse; ohne Schatz), `kandidaten`, `moeglicheStellen`, `hinweisText`, `spuernase`, `trifft`, `grabeAllein`; Zustand `Grabung` mit `starteGrabung`, `bewegeZeiger`, `zeigeAuf`, `notiere`, `pruefeGrabung`, `grabe`. Ausschluss = Spürnase (Intelligenz) + Versuche · `KARTE_LESEN.ausschlussJeVersuch`; der Schatz bleibt immer übrig.

**Spielstand:** kein Versionssprung; `GeruechtId`, `GegenstandId` sind Aufzählungen, `ausfluege.gelesen` ist optional (fehlt = nichts gelesen) und wächst nur mit den Katalogen.

## Abenteuer mit Stationen, geöffnete Wahlen, Folgeszenen, Beinamen (ADR 0032)

Daten: `ABENTEUER` (`daten/abenteuerketten.ts`, je Abenteuer eine Datei in `daten/abenteuerketten/`, z. B. `wilddrachenhorn` am Wolkenkamm), `BEINAMEN` (`daten/abenteuer.ts`), `WERT_OEFFNET_TEXTE` (`daten/ausfluege.ts`). Zugriff über `abenteuerDef(id)` bzw. `beinameDef(id)`.

- **Szene mit zwei bis vier Wahlen** (`AusflugWahlen`, Stelle `WahlIndex`; `wahlAn(def, i)`). `AusflugSzene.wahl` nennt je Wahl ihren `index`; gewählt wird mit dem Index, nicht mit der Stelle in der Liste.
- **Geöffnete Wahl:** `oeffnetDurch` (Wesenszug oder Wert ab Schwelle). `wahlOffen(stand, drache, wahl)` → `{ offen, vermerk }`; die Szene zeigt sie nur, wenn offen, mit `geoeffnet` („Weil Funkel mutig ist.“). Jede Szene hat mindestens eine Wahl ohne Öffner; nur die zählen für `szeneMoeglich`. `andererWeg(def, erlebt)`: ein geöffneter Weg blieb ungegangen (abgeleitet aus `gewaehlt`); das Buch nennt ihn nach dem Abschluss (`andererWeg` an Szenen- und Abenteuer-Eintrag, Text `andererWegText`).
- **Folgeszene:** `AusflugErgebnisDef.folge` nennt die nächste Szene desselben Tags. Sie ersetzt die Szene im laufenden Ausflug (gespeicherte Form unverändert), wenn sie möglich ist; sonst endet der Tag. `ergebnis.folge` liefert sie der App. Die Bindung des Ausflugs selbst kommt nicht noch einmal (Szenen, die ein Ergebnis als Folge nennt).
- **Ausklang (K9):** `ausklang` an einer Station bzw. einem Schritt mit Probe mitten in der Kette (`ProbenAusklang`, `mitAusklang` in `daten/ausfluege.ts`): Gelingen und Misslingen nennen ihn als Folgeszene; sein Text richtet sich nach `abgeschlossen` der Station (`textJe`). Gehört nicht zur Kette, kommt nur als Folge (`nurUeberSpur`), keine Wahl schließt ab (Test). Heute: Windscharte, Burgkeller, Klamm. Fehlt `gelungen`, gibt es ihn nur nach dem Misslingen; gelungen geht es direkt zur nächsten Station. Jede misslungene Probe einer Kette hat einen Ausklang, kein Tag bricht mitten in der Geschichte ab (Test). `ProbenAusklang.bild` nennt das Bild, das er zeigt (Vorgabe wäre sonst ein eigenes).
- **Abenteuer = Tabelleneintrag:** Ziel, Gerücht, Stationen. `abenteuerSzenen` macht daraus Ausflugsszenen mit `vorrang`: Station 1 verlangt das Gerücht, jede weitere die vorige abgeschlossen, dazu `braucht`; eine Station mit `amSelbenTag` ist Folgeszene jeder abschließenden Wahl davor. Endet eine Kette mit einer Probe, folgt eine Schlussstation am selben Tag, die Fundstück, Beiname, Brief und Gerücht bringt (C3; Test, außer `stummeGlocke` und `ruheDesFahlen`). Stationen mit `nebenDerVorigen` bilden mit der vorigen eine ungeordnete Gruppe (`abenteuerAbschnitte`, C1): Alle verlangen dasselbe und stehen zugleich offen, die Station danach verlangt alle der Gruppe; eine Folgeszene nach der Gruppe spielt am Ziel des laufenden Ausflugs. Invariante (Test): Stationen einer Gruppe liegen an verschiedenen Zielen, keine Gruppe am Ende. `ABENTEUER_DER_SZENE`, `abenteuerAbgeschlossen`, `AbenteuerEintrag` im Buch (wie eine Schatzsuche, einschließlich `fund` für ein vergebenes besonderes Fundstück), auf der Pinnwand wie eine Schatzsuche und auf der Wandkarte `karte(stand)` (`offen` bzw. `abgeschlossen`).
- **Bekannte Gegend** (`gegendBekannt`): erfüllt, wenn das Gestüt in einer früheren Jahreszeit schon eine Szene an diesem Ziel erlebt hat. Invariante (Test): Jede freie Szene mit einem Gerücht der Questreihe um Grauschwinge verlangt sie.
- **Erzählwissen** (`abenteuer-graph.ts`, `daten/erzaehlwissen.ts`, [ADR 0065](../../../../design/entscheidungen/0065-erzaehlwissen-und-graph.md)): `erreichbar(ohne)` rechnet aus den Tabellen, was ohne bestimmte Szenen oder Wahlen je eintreten kann, `wissensluecken()` nennt jeden Text, der etwas voraussetzt, das man dort noch nicht wissen kann, `verbindungen()` die Kanten des Graphen. Nur für Tests und Werkzeuge. Invarianten (Test): keine Lücke; jede Szene, jedes Gerücht ist zu erreichen. Neue Figuren und Geheimnisse der Abenteuer bekommen einen Eintrag in `ERZAEHLWISSEN`.
- **Wegweiser** (`WEGWEISER_SZENEN`): freie Szenen mit Vorrang, solange ein Gerücht fehlt, zu dem das Gestüt schon eine Vermutung hat (`WARTET_AUF`). Für „mehr zu entdecken“ zählen sie nicht.
- **Vorrang** ist ein Feld der Szene (`vorrang`): Schritte der Schatzsuchen, Stationen der Abenteuer, die Szene hinter dem Schlüssel.
- **Gerüchte:** wozu eines gehört, sagt `geruechtBezuege(g)` (abgeleitet aus Schatzsuchen, Expeditionen, Abenteuern; Test: genau einer).
- **Gerücht nachgehen** (`geruecht-spur.ts`, Spieltest 2, Nr. 31): `geruechtSpuren(stand, drachenId)` – je ankündigendem Gerücht einer Schatzsuche oder eines Abenteuers, das bekannt und nicht erledigt ist, `{ geruecht, text, name, ziel, grund }` je offener Szene der Kette mit ihrem Ziel (`offeneSzenenDerKette`; bei einer ungeordneten Gruppe mehrere). `geheGeruechtNach(stand, drachenId, geruecht, ziel)` bricht genau in die offene Szene an diesem Ziel auf (`brichAuf`, wie `beginneAusflug`, aber ohne Wahl unter den Szenen mit Vorrang); `pruefeGeruechtNachgehen`: Grund des Ausflugs, fehlende Ausrüstung (`fehltText`), unbekannt, erledigt, Hinweis der Karte, Expedition. Invariante (Test): kommt über viele Seeds immer in die nächste Szene.
- **Wohin ein Gerücht führt** (`geruecht-folge.ts`, Spieltest 10, Nr. 18): `geruechtBezuege` (Schatzsuche, Expedition, Abenteuer), `offeneSzenenDesGeruechts` (offene Szenen der Kette oder Grund: unbekannt, Hinweis, Expedition, erledigt, „führt erst später weiter“) und `geruechtSperre` (dazu fehlende Ausrüstung, ohne Drache und Tag; frei, sobald eine offene Szene möglich ist). Kommt ein Gerücht neu dazu, nennt die Wirkung „… – ihr könnt ihm nachgehen“ oder den Grund (`neuesGeruechtZeile`, Ausflug und Expedition). Freie Szenen (ohne Vorrang) mit schon bekanntem Gerücht zieht `waehleSzene` nicht mehr, außer am Ziel bliebe sonst keine (Test über Seeds). Wartet eine Station auf eine andere Kette (`nachStationen` aus `WARTET_AUF`), nennt der Grund, was vorher zu tun ist; dasselbe steht im Abenteuerbuch als nächster Schritt.
- **Wahlen:** Jede Szene hat mindestens zwei Wahlen, die jedem Drachen offenstehen (ohne `oeffnetDurch` und Flug; Test).
- **Aufgeben in der Probe:** Sie ist misslungen. Im K.-o.-Kampf schlägt sich der Drache allein durch, und eine Blessur richtet sich nach diesem Ende (ADR 0046).
- **Gerücht im Ergebnis** (Nr. 30): `AusflugErgebnis.geruechte` sind die Texte der mit der Wahl neu gehörten Gerüchte: zuerst das, von dem die Szene selbst erzählt (`AusflugSzeneDef.erzaehlt`), dann das der Wahl; schon bekannte fehlen. Invariante (Test): jede Wahl, die ein Gerücht bringt, nennt es.
- **Beiname:** `AusflugErgebnisDef.beiname` vergibt ihn; `Drache.beiname` (Kennung, optional), der erste bleibt (`mitBeiname`); Text `beinameVon(d)` nach dem Geschlecht, in `sichtbareInfo` als `beiname`; Lebensbuch-Art `beiname`.
- **Spielstand:** kein Versionssprung. `Drache.beiname` ist optional (fehlt = kein Beiname), `beiname` ist ein neuer Wert von `LebensbuchArt`, der laufende Ausflug behält seine Form (nur `szene` wechselt).

## Werkbank und Expeditionen (ADR 0025)

[Entwurf](../../../../design/systeme/abenteuer.md#gebaut-in-teil-3-werkbank-und-expeditionen). Daten: `REZEPTE`, `WERKBANK_TEXTE`, `WERKBANK_SZENEN` (`daten/werkbank.ts`), `EXPEDITIONEN`, `EXPEDITION`, `EXPEDITION_TEXTE` (`daten/expeditionen.ts`); das Gebäude `werkbank` in `GEBAEUDE` (Voraussetzung `braucht`: Labor-Stufe 2).

- **Rezept = Tabelleneintrag:** Zutaten (die erste ist der Ausgangsgegenstand; alle werden umgearbeitet), Gold, `esse` (ein Drache mit Odem heizt; ohne Odem: nicht), Ergebnis Gegenstand (`herkunft: werkbank`), Fundstück für die Vitrine oder Bannstück (die beiden nur mit Esse, im Typ erzwungen). Jedes einmal; sichtbar mit dem Ausgangsgegenstand. Gefertigt wird sofort (ADR 0037).
- **Expedition = Tabelleneintrag:** Region, Kette `bekannt` (Ausflugs-Voraussetzungen), `braucht`, `reiten`, `wochen`, `kosten`, `probe` (Werte, Wesenszüge, Schwierigkeit), Briefe, Erfolg (Gegenstände, Gerücht, besonderes Fundstück). Gelungen = abgeschlossen. Je Expedition ein Drache, mehrere zugleich.
- **Abwesenheit** (`unterwegs.ts`): `abwesenheitsGrund(stand, id)` fragen alle Prüfungen, an denen ein Drache handelt (Start, Verpaarung, Ausflug, Vorhaben, Technik, Übungslauf, Lehrauftrag, Verkauf, Vermittlung, Ruhestand); der Wochenlauf trainiert ihn nicht; ein Vorhaben mit ihm entfällt beim Aufbruch; Hofbegleiter ist er nicht. Wer eine neue solche Stelle baut, fragt hier. Daneben steht die **Schonung** nach einer Blessur (`schonungsGrund`): Körperliche Einsätze (Start, Übungslauf, Expedition, körperliche Ausflugs-Proben) fragen `einsatzGrund`, das beide bündelt; Training fragt `schonungsGrund`.
- **Wochenlauf** (`expeditionenImWochenwechsel`): zur Halbzeit (aufgerundet) Brief `unterwegs`; nach der Dauer die Rückkehr: Ausgang und Güte aus `festerZufall(seed, 'expedition:<id>:<versuch>')` gegen die Chance (`EXPEDITION`), Bindung, Erschöpfung, Lebensbuch, Funde, bei glänzendem Ausgang die Zugabe (`glanz`), ein Wildfang (`erfolg.wildfang`), Brief `rueckkehr` mit Ausgang und „woran es lag“, Halt `rueckkehr` (`zeit.ts`). Hat der Drache das Gestüt verlassen, endet die Expedition ohne Ergebnis.
- **Aussicht** = Summe der `EinflussPosten` (Werte gegen Schwierigkeit, Wesen, Dauer, frühere Versuche gedeckelt bei `EXPEDITION.maxVersuchsBonus`); Chance 0,5 + Summe / `spanne`. Güte: glänzend, knapp oder gelungen aus derselben Zufallszahl.
- **Frage von unterwegs** (`reisefrage.ts`, ADR 0071): Zur Halbzeit gehört zum Brief `unterwegs` eine Frage (`ExpeditionDef.frage`) mit zwei Antworten (`REISE_ANTWORTEN`: Wochen, Punkte, Anteil glänzend). Gespeichert ist nur `LaufendeExpedition.antwort`; fehlt sie, gilt der Plan. Wann der Drache zurück ist, sagt überall `rueckkehrWoche`.
- **Wildfang-Reisen** (`ExpeditionDef.wiederholbar`, ADR 0051): Expeditionen, die immer wieder gehen; Regeln in `WILDFANGREISE`. Bekannt nach den wilden Weiden, Ruf der Händlerin für seltene Arten, Trainingsstand des Begleiters, Pause nach jeder Rückkehr (`ErlebteExpedition.zuletzt`), keine Hilfe durch frühere Versuche. Im Buch nie `abgeschlossen`. Das Tier kommt aus dem Strom `wildfang:<id>:<versuch>` mit `selteneAllele` je Güte und trägt `Drache.hoechsterloes`, den `verkaufspreis` überall begrenzt. Invariante (Test): Weder Verkauf, Vermittlung noch der höchste Goldlohn eines Lieferauftrags decken die Reisekosten.
- **Glücksbringer** (`GLUECKSBRINGER`, `gluecksbringer.ts`): im Hort (`Drache.gluecksbringer`) oder beim Gestüt (`expeditionen.gluecksbringer`). Seit ADR 0037 reine Andenken ohne Wirkung; eine Ausflugsszene vergibt sie über `AusflugErgebnisDef.gluecksbringer`.
- **Szenen hinter der Werkbank** (`WERKBANK_SZENEN`, Teil von `AUSFLUG_SZENEN`): stehen im Buch als bekannt (`SzenenEintrag` mit `zustand: 'geruecht'`, `erstesMal: null`), sobald ihr Schlüssel da ist, und haben Vorrang wie Schritte einer Schatzsuche.
- **Invarianten (Tests):** aus jedem erreichbaren Stand lassen sich alle Expeditionen und Rezepte noch erledigen (auch nach misslungenen Expeditionen); jeder gefertigte Gegenstand wird von einer Szene, Expedition oder einem Rezept gebraucht; Rezepte und Expeditionen haben keine Felder, die Werte ändern; die Wettbewerbsaussicht ist mit und ohne alle Gegenstände gleich; überall abwesend; gleicher Stand, gleicher Ausgang; starke Drachen schaffen es öfter, schwache nach einigen Versuchen.

| Funktion | Zweck | Prüfung |
|---|---|---|
| `werkbank(stand)` | `{ gebaut, rezepte }`; Rezept `RezeptInfo` mit `zustand` (offen/gefertigt), `zutaten` (`vorhanden`, `woher`), `gold`, `esse`, `esseDrachen` (je Drache `grund`), `ergebnis`, `grund`, `gefertigt` | |
| `fertige(stand, rezeptId, drachenId?)` | fertigt (mit dem Drachen an der Esse); `{ stand, text, zeilen }` | `pruefeFertigen` |
| `expeditionen(stand)` | bekannte Expeditionen: `zustand` (bekannt/versucht/gelungen), `braucht` (`vorhanden`, `werkbank`), `wochen`, `kosten`, `versuche`, `erlebt`, `unterwegs`, `grund` | |
| `expeditionsPlanung(stand, id, wochen?)` | je eigenem Drachen im Stall `grund`, `einschaetzung` (leicht/machbar/schwer), `hilft`; dazu `werte`, `wesen` in Worten | wirft bei Unbekanntem |
| `brecheAuf(stand, id, drachenId, wochen)` | Kosten, ein Vorhaben mit ihm entfällt, der Drache ist unterwegs | `pruefeExpedition` |
| `reisefrage(stand, briefId)`, `offeneReisefragen(stand)` | Frage, Knopftexte mit Folge, `gewaehlt`, `zurueck`; `null`, wenn der Brief keine (mehr) hat | |
| `beantworteReisefrage(stand, briefId, antwort)` | merkt die Antwort, der Brief nennt die neue Rückkehr | `pruefeReiseantwort` |
| `unterwegs(stand)`, `istUnterwegs`, `abwesenheitsGrund`, `expeditionDes` | wer wohin bis wann (`zurueckText`, `halbzeit`) | |
| `pruefeVerkauf(stand, id)` | Verkauf an den Händler: eigen, nicht genannt, nicht unterwegs | |

**Spielstand:** kein Versionssprung; `stand.werkbank` (`gefertigt` je Rezept) und `stand.expeditionen` (`unterwegs`, `erlebt` je Expedition) wachsen nur mit den Katalogen; neue Aufzählungswerte (Gebäude `werkbank`, Gegenstände, Gerüchte, Fundstück `gletscherkristall`, Brief- `unterwegs`/`rueckkehr`, Halt- `rueckkehr`, Ereignis- `expedition`/`werkbank`, Lebensbuch-Arten `expedition`/`werkbank`).

## Bindungsmomente (ADR 0013)

Erreicht ein Drache zum ersten Mal **„Verbunden“** bzw. **„Seelenband“**, merkt das Spiel den Moment vor (`Drache.bindungsmomente`: `{ stufe, woche, briefId }`) und schreibt eine kurze Szene als Brief (`art: 'bindungsmoment'`, Absender `BINDUNGSMOMENT_ABSENDER`): am Wochenende, nach besonderen Tagen und nach dem selbst geführten Start (`werteStartAus(...).bindungsmomente`, `TagErgebnis.bindungsmomente`). Die Szene passt zum stärksten Wesenszug (`BINDUNGSMOMENTE`) und nennt die **neue Möglichkeit** (`BINDUNGSMOMENT_MOEGLICHKEIT`): ab „Verbunden“ **Reiten** (weitere Ausflugsziele; bei Jungtieren „sobald erwachsen“), ab „Seelenband“ **begleitet der Drache den Züchter auf dem Hof**. Jeder Moment kommt nur einmal, auch wenn die Bindung fällt und wieder steigt.

| Funktion | Zweck |
|---|---|
| `bindungsmomentInfo(stand, briefId)` | **Fenster:** `{ briefId, drachenId, name, stufe, titel, text, moeglichkeit: 'reiten' \| 'begleiten', reitenMoeglich, aussehen }` |
| `bindungsmomentSzene(drache, stufe)` | Titel und Szene eines Bindungsmoments, allein aus dem Drachen (Wesen aus Genom und Musterkeim) und der Stufe – derselbe Text wie im Brief, auch wenn der Brief längst aus dem Poststapel gefallen ist (Erinnerungswand) |
| `hofbegleiter(stand)` | Drachen mit Seelenband (stärkste Bindung zuerst) – für die Gestütsübersicht |
| `reitGrund(d, woche)`, `istFlugfaehig(d)` | warum (noch) nicht geritten werden kann, bzw. `null` |
| `schreibeBindungsmomente(stand)` | intern; schreibt vorgemerkte Szenen |

## Zucht und Bruthaus

| Funktion | Zweck | Prüfung |
|---|---|---|
| `verpaarungsvorschau(stand, mutter, vater)` | Kreuzbarkeit, erwartete Inzucht, Gelegechance, Eier je Gelege, freie Nester, `partner` (`'eigen' \| 'rueckdeckung' \| 'deckrued'`), `gebuehr`, Hinderungsgrund | |
| `verpaareDrachen(stand, mutter, vater) → { stand, ergebnis }` | bei Erfolg **ungebrütete** Eier ins Bruthaus; `ergebnis.gebuehr` = bezahlte Deckgebühr | `pruefeVerpaarung` (Mutter: eigenes Weibchen im Stall; Vater: eigenes Männchen, eingetragenes Halter-Männchen oder Deckrüde; Zuchtreife, Legepause `BRUT.legepause`, nicht im Ruhestand, Grenzen und Gebühr der Deckdienste, Ritual) |
| `gelegeSpanne(drache)`, `gelegeChance(stand, m, v, k, mitRitual = false)` | Eier je Gelege (Art-Basis und Gelege-Gen, immer mindestens eins); Chance auf ein Gelege. Ohne Ritual ist sie bei `k.ritualNoetig` 0 (siehe „Ritual“) | |
| `bruthausInfo(stand)` | `{ brutmodus, nester, freieNester, eier: EiInfo[] }` | |
| `eiInfo(stand, eiId)` | **Ei-Fenster**, siehe „Auswahl am Ei“ | |
| `bruteAus(stand, eiId)` | gelagertes Ei in ein freies Nest; Brutdauer und Schlupfchance nach der aktuellen Temperatur | `pruefeAusbrueten` |
| `gibEiAb(stand, eiId) → { stand, erloes, halter }` | **an einen Halter** (Erlös nach Grundwert, Titeln der Eltern, Kontor und Ruf); das Ei schlüpft dort (Schlupfbrief) | `pruefeEiAbgabe`, Preis `eiPreis` |
| `setzeBrutmodus(stand, modus)` | Brutmodus Normal oder Warm (`BRUT.modi`, ADR 0037) für Eier, die ab jetzt ins Nest kommen: bestimmt Brutdauer und Temperatur-Umkehr zu Weibchen. Der Stand speichert den Modus (`bruthaus.modus`, `ei.brutmodus`); die Gradzahl steht nur in `BRUT.modi` | |
| `schlupfchance(ei)`, `brutdauer(modus)` | Hilfen | |

- **Kein Ei wird verworfen (ADR 0012):** Ungebrütete Eier, die zu lange gelagert haben, gehen in `beendeWoche` von selbst an einen Halter, mit Erlös (Ereignis `eiAbgegeben`, Warnung eine Woche vorher).
- Schlupf zu Hause: Eier im Nest schlüpfen nach der Brutdauer. Der Schlüpfling ist **unbenannt** (`name` „Schlüpfling AS-17“, `benannt: false`), bleibt im Nest, bekommt einen Brief vom Verband (mit Besonderheit) und einen Lebensbuch-Eintrag; die Eltern bekommen „Nachwuchs geschlüpft“. Was die Geräte im Ei gezeigt haben, steht im Drachen als `befund`.
- **Schierlampe** (`GeraetId` `'schierlampe'`, steht im Bruthaus, braucht keinen Laborplatz): `eiInfo(...).schierlampe` = `{ genetischesGeschlecht, brutmodus, umkehrWahrscheinlichkeit, weibchenWahrscheinlichkeit, vitalitaet, schlupfchance, element: { element, elemente, name } }`. Ohne Schierlampe `null`.
- **`eiAussehen(ei)`** liefert `EiAussehen` – eine feste Funktion weniger Gene („Eier lesen“): Element → Schalenfarbe (`EI_SCHALE`, Doppel-Elemente gemischt), Melanin → Helligkeit und Kontrast der Zeichnung, Mustertyp → Musterung (`EI_MUSTER`), Art → Größe und Form (`EI_FORM`, Mischlinge gemittelt), Schillern → Glanz, Seed = `musterSeed` des Eis. **Albino (a/a) verdeckt das Melanin** wie beim Drachen: fast weiße, glatte Schale – so lässt sich das Lehrgen schon am Ei erkennen.

### Auswahl am Ei (ADR 0012)

Mit der Schierlampe zeigt **jedes vorhandene Gerät, das Gene oder Anlagen liest** (`GERAETE[g].amEi`), seinen Bereich schon im Ei; der Messstand nicht (ein Ei hat noch keine Ausprägung). `geraeteAmEi(stand)` nennt sie. `EiInfo` enthält dafür:

| Feld | Inhalt |
|---|---|
| `geraete` | Geräte, die gerade ins Ei schauen (ohne Schierlampe leer) |
| `gene: EiGenbefund[]` | je Locus von Pigmentprisma (`PIGMENT_LOCI`), Musterlinse (`MUSTER_LOCI`) und Skelettspiegel (`SKELETT_LOCI`): `{ locus, name, allele, alleleNamen, auspraegung, geraet }` – `auspraegung` in Worten („zwischen Bernstein und Zitrin“, „Flecken“, „Stummelflügel“); durch Epistasie verdeckte Gene als „verdeckt: Segelflügel“ (`verdecktIm(genom, locus)`, z. B. die Flügelform eines Lindwurms) |
| `potenzial` | Potenzial der Leistungsattribute (0–100), nur mit **Knochenleuchte** |
| `erbkrankheiten` | `'frei' \| 'traeger' \| 'krank'` je Erbkrankheit, nur mit Blutprobenkasten |
| `zuchtziele: EiZuchtziel[]` | Zuchtziele des Standards der Art (aus den Eltern): `{ merkmal, name, locus, ideal, idealName, kopien }`, `kopien` 0–2 oder `null` (unbekannt) – zum Vergleichen zweier Eier; leer bei Mischlingen |
| `standardArt` | Art, deren Standard die Zuchtziele zeigen; `null` bei Mischlingen (und Arten ohne Idealstandard) |
| `mutter`, `vater` | `{ id, name, rufname }` |
| `verfaelltWoche` | gelagerte Eier: Woche, mit deren Beginn das Ei von selbst an einen Halter geht (es verdirbt nicht); im Nest `null` |
| `besonderheit` | seltenes Ereignis (`EiBesonderheit`), nur mit Schierlampe |

**Wissen bleibt:** Was die Geräte im Ei gezeigt haben, kommt beim Schlupf (zu Hause oder beim Halter) als `Drache.befund` (Liste der Geräte) zum Tier; `sichtbareInfo`, `bekannteGenotypen`, Prognose, Vorschau und Zuchtbuch nutzen es auch, wenn das Tier nicht im Gestüt lebt. Ebenso bei einer Vermittlung: Alle Gen-Geräte, die das Gestüt dann hat, gehen in den Befund ein (`genGeraete`, `bekannteGeraete`).

**Geräte** (`GERAETE`: Preis, Ort, Stellplätze, `amEi`; wirken wie in ADR 0001 auch für eigene Drachen). Welche Loci ein Gerät als Genotyp zeigt: `GERAET_LOCI`.

## Halter und Schlupfbriefe (ADR 0012)

Benannte Halter (`HALTER`: `id`, `name`, `ort`, `profil`, `vorliebe`). Ein abgegebenes Ei geht an einen Halter (fest aus Weltsamen und Ei-ID, `waehleHalter`; vor der Entscheidung abfragbar über `halterFuerEi` bzw. `halterFuerVermittlung`), brütet dort nach `HALTER_BRUT` mit der normalen Schlupfchance und schlüpft. Dann kommt ein **Schlupfbrief** (`BriefArt` `'schlupfbrief'`, Absender der Halter, `drachenId`, `eiId`, `halterId`) – oder die Nachricht, dass das Ei taub war (nur `eiId`). Der Halter gibt den Rufnamen, der Zwingername bleibt („Glimmer vom Aschenhorst“, `benannt: true`).

| Funktion | Zweck | Prüfung |
|---|---|---|
| `schlupfbriefInfo(stand, briefId)` | `{ brief, halter, geschluepft, drache: { id, name, rufname, kennzeichen, geschlecht, aussehenBeimSchlupf, aussehen, lebt, eingetragen } \| null, besonderheit }` – zum Zeichnen des Schlüpflings | |
| `eierBeiHaltern(stand)` | Eier, die gerade bei Haltern brüten (`{ eiId, halter, schlupfWoche }`) | |
| `nachzuchtBeiHaltern(stand)`, `halterDef(id)` | Tiere mit Status `halter`; Halter-Daten | |
| `vermittleDrache(stand, id) → { stand, erloes, rufAenderung, rufGedeckelt, halter }` | eigener Drache jeden Alters (auch aus der Kinderstube) an einen Halter: Anteil am Händlerpreis und etwas Ruf (`VERMITTLUNG`), keine Marktsättigung; das Tier bleibt als Nachzucht sichtbar und lässt sich eintragen (wenn aus eigener Zucht) | `pruefeVermittlung`, Preis `vermittlungspreis` |

- **Nachzucht bei Haltern** (`Drache.status === 'halter'`, `Drache.beiHalter = { id, seit, weg: 'ei' \| 'vermittelt' }`) altert und nimmt Abschied wie eigene Drachen (Status `verabschiedet`, Lebensbuch; eingetragene mit Brief des Halters, ohne Ahnengalerie), braucht keine Pflege und kostet nichts außer der Zuchtbuchgebühr. Halter-Tiere werden nicht untereinander verpaart; Halter-Weibchen legen nicht für das Gestüt.
- Beim Verkauf an den Händler (`verkaufeDrache`) verschwindet das Tier aus der Linie.

## Zuchtbuch (ADR 0012)

Eine begrenzte Zahl eingetragener Halter-Tiere aus eigener Zucht (`stand.zucht.zuchtbuch`, Grenze und Gebühren in `ZUCHTBUCH`). Eingetragene Tiere zählen für den Farbschlag, eingetragene Männchen können zurückdecken.

| Funktion | Zweck | Prüfung |
|---|---|---|
| `trageInZuchtbuchEin(stand, id, { ersetzt? })` | eintragen; kostet sofort die Jahresgebühr; bei vollem Buch weicht `ersetzt` | `pruefeEintragung(stand, id, ersetzt?)` |
| `trageAusZuchtbuch(stand, id)` | austragen (keine Erstattung) | `pruefeAustragung` |
| `zuchtbuch(stand) → LinienEintrag[]` | **alle Tiere der eigenen Linie** (Stall, Kinderstube, Sonnenwiese, bei Haltern, verabschiedet; ohne verkaufte und fremde Tiere): `aussehen`, `eltern`, `generation`, `inzucht`, `ort` (`LinienOrt`), `lebt`, `halter`, Alter, `geschlecht`, `eingetragen`, `eintragGrund`, `rueckdecker`, `gene` (nur Bekanntes), `besonderheit` | |
| `istEingetragen`, `freieZuchtbuchPlaetze`, `zuchtbuchGebuehr`, `generation(stand, id)` | Hilfen (Generation: Gründer, Zukäufe, Deckrüden 0; eigene Zucht 1 + jüngerer Elternteil) | |
| `anlagen(drache)`, `erfolgsChance(drache)` | Anlagen 0–100 (aus den besten Leistungspotenzialen und der Standardtreue als Erwachsener); Chance auf einen Erfolgsbrief | |

- **Verbandsgebühr** je eingetragenem Tier bei der Eintragung und zu jedem Jahresbeginn (im Jahresbeitrag zusammen mit den Zuchttieren im Stall).
- **Briefe der Halter:** In den Wochen `ZUCHTBUCH.briefWochen` hat jedes eingetragene, erwachsene Tier die Erfolgschance aus seinen Anlagen. Bei Erfolg schreibt der Halter (`BriefArt` `'halterbrief'`: Podestplatz beim letzten Festtag), Ruf (unter dem Deckel für Zucht und Handel), Lebensbuch `erfolg`, Ereignis `zuchtbuch`. Fest aus dem Weltsamen.

## Deckdienste: Rückdeckung und Deckkatalog (ADR 0012)

Das Gelege liegt immer zu Hause; die Deckgebühr ist nur bei einem Gelege fällig (`stand.zucht.deckakte`).

- **Rückdeckung** (`RUECKDECKUNG`: Zahl je Spieljahr für das ganze Gestüt, Gebühr): eingetragene, zuchtreife Männchen bei Haltern decken ein eigenes Weibchen (`rueckdeckungenImJahr`).
- **Deckkatalog des Verbands** (`DECKKATALOG`): je Jahreszeit einige Rüden aus den verbreiteten Arten, fest aus dem Weltsamen (ohne den Zufallszustand zu verbrauchen), aus den Rivalen-Gestüten, mit Ideal-Allelen ihrer Art; dazu je seltener Art ein Rüde, den `deckkatalog` und `pruefePartner` erst ab ihrem Ruf zeigen bzw. zulassen. Deckgebühr nach Güte. **Ein Gelege je Rüde und Jahreszeit** (`deckruedGenutzt`). Nach dem ersten Gelege steht der Rüde als fremdes Tier (`status: 'fremd'`, `deckkatalog`) in Spielstand und Stammbaum.
- **Zuchttausch mit Rivalen** (ADR 0053, `zuchttausch.ts`, Zahlen in `TAUSCH`): `tauschangebot(stand, rivale)` zeigt Schale, Art und Eltern der angebotenen Eier (kein Genom), fest aus Weltsamen, Rivale und Spieljahr; `tauschGrund` sagt, warum es keines gibt, `gegengaben` prüft die eigenen Eier. `pruefeZuchttausch`/`tauscheEi` tauschen. Erst dann kommen die Eltern als fremde Tiere in den Stand und die Linie der Aushängeschilder in den Stammbaum.

| Funktion | Zweck |
|---|---|
| `deckkatalog(stand) → DeckruedInfo[]` | **was man sieht:** `{ id, name, rufname, art, artId, artanteile, alterWochen, aussehen, zertifikate, gebuehr, genutzt, bisWoche }` – kein Genom; `art` ist die grobe Bezeichnung, `artId` die Hauptart (`null` bei Mischlingen) |
| `partnerArt(stand, vaterId)`, `partnerGebuehr`, `pruefePartner` | Vater-Kategorie, Gebühr, Grund (von `pruefeVerpaarung` mitgeprüft) |
| `mitPartner(stand, vaterId)` | Spielstand mit dem Deckrüden im Stammbaum (für eigene Abfragen, z. B. `erwarteteInzucht(mitPartner(stand, v).stammbaum, m, v)`); `verpaarungsvorschau`, `prognose` und `nachwuchsVorschau` nutzen es selbst |
| `deckruedenDerSaison(seed, woche)`, `deckruedAusKatalog(seed, id)`, `istDeckrued`, `deckgebuehr`, `saisonVon` | Rohdaten und Hilfen (nicht anzeigen) |

`prognose` rechnet beim Deckrüden nur mit seinen Zertifikaten (und dem, was das Notizbuch aus seinem Aussehen erschließt), beim Rückdecker mit dem früheren Befund.

## Kinderstube (ADR 0012)

Ein zu Hause geschlüpftes Jungtier zieht beim Verlassen des Nests (Jungdrache) in die Kinderstube, wenn ein Platz frei ist (`Drache.kinderstube`), und belegt bis zur Entscheidung keine Box. Wird es erwachsen (`ERWACHSEN_AB_WOCHE`), verlangt das Spiel die Entscheidung (Ereignis `kinderstube`, `offeneEntscheidungen`): **behalten** (braucht eine Box, sonst Notunterbringung), **an einen Halter vermitteln** (`vermittleDrache`) oder **beim Händler verkaufen** (`verkaufeDrache`). Ohne Entscheidung zieht es nach der Bedenkzeit (`KINDERSTUBE.bedenkzeitWochen`) in den Stall.

| Funktion | Zweck | Prüfung |
|---|---|---|
| `behalteJungtier(stand, id)` | aus der Kinderstube in den Stall (geht auch vorher, um den Platz frei zu machen) | `pruefeBehalten` |
| `kinderstubeInfo(stand)` | `{ plaetze, frei, tiere: [{ drachenId, name, lebensphase, alterWochen, wochenBisErwachsen, entscheidungFaellig, entscheidungBis, vermittlungspreis, verkaufspreis, boxFrei, vermittlungGrund }] }` | |
| `kinderstubeEntscheidungBis(d)`, `ERWACHSEN_AB_WOCHE` | Hilfen | |

## Gründerpaar (Lehrgen)

`GRUENDERPAAR` (ADR 0012), Startwerte `GRUENDER_START` (Alter, Bindung knapp über „Vertraut“, Erfahrung, Trainingsstand): beide **mischerbig am intermediären Grundton** (der Nachwuchs spaltet 1 : 2 : 1), beide **verdeckte Albino-Träger**, sichtbar verschieden in Musterung, Kopfkamm und Helligkeit. Zusammen fehlen ihnen einige Ideal-Allele des Funkendrachen-Standards; die übrigen Gene sind wild. In der Dorfliga sind sie von Anfang an oft Podestkandidaten.

## Seltene Ereignisse (ADR 0012)

`SELTENE_EREIGNISSE`: Die Mutationsrate je Locus bleibt; dazu je Ei mit kleiner Chance eine **bemerkenswerte Mutation** – ein sichtbares, in der Art seltenes Allel aus `BEMERKENSWERTE_MUTATIONEN` auf einem Strang, nur wenn es das Aussehen ändert, nie ein Defekt (`bemerkenswerteMutation`). Dazu eine im Spiel erhöhte **Hybrid-Fixierung** je Keimzelle mischerbiger Hybrid-Element-Träger (der Genetik-Standard bleibt). Beides steht als `EiBesonderheit` `{ art: 'mutation' \| 'hybrid', locus, allel, name, text }` am Ei und später am Drachen; `eiInfo` (mit Schierlampe), der Verbandsbrief beim Schlupf zu Hause, der Schlupfbrief und das Ereignis `mutation` erwähnen sie.

## Farbschlag (ADR 0011)

Erste Stufe der Anerkennung (Bedingungen und Gebühren in `FARBSCHLAG`): genug **lebende Tiere aus eigener Zucht** (Stall, Sonnenwiese oder eingetragen im Zuchtbuch) aus mehreren **Generationen**, alle **reinerbig** für dieselbe sichtbare Mendel-Ausprägung, die vom Standard der Art abweicht (weder Ideal noch häufigster Wildtyp, z. B. Albino), **Inzucht jedes Tiers unter der Grenze**. Anmeldung beim Verband mit Prüfgebühr (auch bei Ablehnung fällig), Name vom Spieler; bei Anerkennung Urkunde, Ruf (unter dem Deckel für Zucht und Handel), Eintrag auf der Standardtafel (`stand.zucht.farbschlaege`).

**Wissen und Prüfung:** Vor der Anmeldung zählt nur, was der Spieler weiß – `farbschlagFortschritt` und `pruefeFarbschlag` nutzen Geräte, Befund, Zertifikate und Zuchtnotizbuch, nie den echten Genotyp. Erst `meldeFarbschlagAn` lässt den Verband am echten Erbgut prüfen: Anerkennung oder Ablehnung mit Bescheid (Brief `verband`, Grund, nicht reinerbige Tiere beim Namen); die Prüfgebühr ist in beiden Fällen bezahlt.

| Funktion | Zweck | Prüfung |
|---|---|---|
| `farbschlagKandidaten(art)` | Ausprägungen, die in Frage kommen (`{ art, locus, allel, merkmal, auspraegung }`) | |
| `farbschlagFortschritt(stand)` | je Kandidat der Arten der eigenen Zucht: `tiere` (nach Wissen des Spielers reinerbig), `inzuchtZuHoch`, `generationen`, `traeger`, `erfuellt`, `bereit`, `anerkannt`, `fehlt` (Texte) – **nur Bekanntes** | |
| `meldeFarbschlagAn(stand, { art, locus, allel, name }) → FarbschlagBescheid` | Anmeldung: `{ stand, farbschlag (oder null), ablehnung (Grund oder null), gebuehr, rufAenderung, rufGedeckelt }` – Prüfgebühr immer, Verbandsprüfung am **echten** Genotyp | `pruefeFarbschlag` – **nach dem Wissen des Spielers** (Kandidat, Name, `bereit`, Geld für die Prüfgebühr) |
| `anerkannteFarbschlaege(stand, art?)` | für Standardtafel und Kontor | |

## Nachwuchs-Vorschau (Erbfolge-Abakus)

`nachwuchsVorschau(stand, mutter, vater, anzahl?) → { kinder: [{ geschlecht, aussehen, auspraegungen }], unbekannt, bekannteLoci, grundlage }` – nur mit Erbfolge-Abakus (`Spielfehler` `keinAbakus`). Gezogen wird nur aus Genen, die bei beiden Eltern bekannt sind (`PROGNOSE_LOCI`: Farbe, Muster, Bauplan, Kopf); alle übrigen Loci kommen vom typischen Vertreter der Art, nicht von den Eltern. `unbekannt` nennt die Bereiche des Bildes mit unbekannten Genen (`NACHWUCHS_VORSCHAU.bereiche`) – dort zeichnet die App Fragezeichen. Deterministisch aus Weltsamen, Eltern und Woche, ohne den Zufallszustand zu verbrauchen; der Vater kann Rückdecker oder Deckrüde sein.

### Ritual (nach 1.0, im Spiel gesperrt)

Regel ([Arten und Hybride](../../../../design/systeme/arten-und-hybride.md), `RITUAL` in `daten/verwandtschaft.ts`): Ein Ritual wirkt **je Verpaarung**. Es macht Kreuzungen mit `ritualNoetig` (große Distanz, Element-Gegensatz) möglich und hebt **für dieses Gelege** die Unfruchtbarkeit der Eltern auf, die selbst aus einer Ritual-Kreuzung stammen: `elternFruchtbarkeit(drache, mitRitual)` zählt dann `RITUAL.fruchtbarkeitMitRitual` statt ihres `fruchtbarkeitsFaktor`. Ohne Ritual bleiben sie praktisch steril; fern gekreuzte Hybride ohne Ritual gewinnen nichts. Erkannt wird die Herkunft am Feld **`Drache.ausRitual`** (`Ei.ausRitual`, gesetzt beim Legen, wenn die Kreuzung ein Ritual braucht; der Schlüpfling erbt es). Das spätere Ritual muss nur `gelegeChance(…, mitRitual = true)` setzen; `pruefeVerpaarung` sperrt die Aktion bis dahin.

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
| `reisefrage` | unbeantwortete Frage von einer Expedition | Brief-ID; letzte Woche vor der Rückkehr |

Festtage sind keine Entscheidung im Sinne dieser Liste (siehe `naechsterFesttag`, `anschlagbrett`); als Halt kommen sie aus `haltInfo`.

## Pinnwand im Kontor (ADR 0030, `pinnwand.ts`)

`pinnwand(stand) → { eintraege, gruppen, imRaum, neu }`: reine Abfrage über alles, was gerade läuft. Je Art (`PinnwandArt`) genau eine Quelle (`QUELLEN`, vollständig); Gruppe, Zettelform und Grunddringlichkeit stehen in `PINNWAND_ART`, die Stellgrößen in `PINNWAND`, die Texte in `PINNWAND_TEXTE` und `AUSSCHNITT_TEXTE`.

- **Einträge** mit Art, Gruppe, Form, Schlüssel und Signatur, Dringlichkeit (Grundwert plus `fristBonus` je Woche, die eine Frist näher rückt), Titel, Zeilen und Ziel (`PinnwandZiel`: Abenteuerbuch, Steckbrief, Anschlagbrett, Lehrauftrag, Ei, Brief, Dossier, Farbschlag, Ehrengast). Dringendste zuerst; `gruppen` in fester Reihenfolge, nie leer; `imRaum` sind die ersten `PINNWAND.imRaum`.
- **Aufträge** (`auftrag`): angenommene Lieferaufträge mit Frist und dem Vermerk, ob ein passender Drache bereitsteht (`angenommeneLieferauftraege`, `passendeDrachenFuerAuftrag`); Ziel ist der Brief.
- **Nächstes Ziel** (`ziel`, `naechstesZiel(stand)` in `naechstes-ziel.ts`): höchstens ein Zettel – nächste Liga, Farbschlag oder Ehrengast, je erst ab `ZIEL_AB`; es gewinnt der größte erfüllte Anteil, bei Gleichstand die Reihenfolge `ZIEL_ARTEN`. Ein anmeldbarer Farbschlag steht zurück, solange ein anderer in Arbeit oder eine Liga offen ist. Niedrigste Dringlichkeit; die Signatur nennt nur das Ziel, nicht den Zahlenstand.
- **Zeitungsausschnitte** `zeitungsausschnitte(stand)`: Sieg eines Aushängeschilds in einer Veranstaltung (aus der eigenen Rangliste, sonst aus `gegnerfeld` allein), Abschied nach dem letzten Festtag, Vorstellung des Nachfolgers zu Jahresbeginn – nur von Rivalen, denen das Gestüt begegnet ist (`rivaleBegegnet`, dieselbe Regel wie für die Briefe), je `PINNWAND.ausschnittWochen` lang. Kein Zufallszug.
- **Neu:** `stand.pinnwand.gesehen` (optional; fehlt es, ist alles neu) merkt Schlüssel → Signatur der zuletzt gezeigten Einträge. `sehePinnwandAn(stand)` ersetzt die Merkliste ganz durch die heutigen Einträge; sie ist also nie länger als die Pinnwand.

## Rassestandard und Standardtafel (ADR 0011)

Der Standard einer Art beschreibt ein **Ideal**: einige Artmerkmale (erfüllt fast jedes Wildtier der Art, sie halten die Arten beim Vergleich mit dem bestpassenden Standard auseinander) und **Zuchtziele**, deren Ideal-Allele im Wildbestand selten sind. Wildtiere erreichen eine mittlere Standardtreue (ein Test prüft die Spanne je Art), eine durchgezüchtete Linie nahe 100 %. Daten (`daten/standard.ts`): `IDEALSTANDARD` (Ideal-Allele, Gewichte, Toleranzen je Art), `STANDARD_MERKMALE` (Anzeigename, Messung, Toleranz, Locus), `STANDARD_REIHENFOLGE`, `STANDARD_ERFUELLT` / `STANDARD_NAH`. Arten ohne Idealstandard nutzen `DURCHSCHNITTSSTANDARD` (den typischen Vertreter).

Intermediäre Zuchtziele sind bei Mischerbigen halb sichtbar, rezessive nur reinerbig (dafür braucht man das Labor). Albinos (farblos) treffen keinen Grundton.

| Funktion | Zweck |
|---|---|
| `rassestandard(art)` | **Standardtafel**: `{ art, name, ideal: Aussehen, idealstandard, merkmale: StandardEintrag[] }`. `ideal` ist das Aussehen des Idealdrachen (typischer Vertreter, Ideal-Allele reinerbig) zum Zeichnen; je Merkmal `{ merkmal, name, gewicht, zuchtziel, ideal (Text, z. B. „Bernstein“), erbgang: 'dominant' \| 'intermediaer' \| 'rezessiv' \| null }` (`ERBGANG_NAMEN`) |
| `standardvergleich(stand, drachenId, art?)` | eigener Drache im Vergleich, je Merkmal `{ …StandardEintrag, wert (Text), treffer 0–1, stufe: 'erfuellt' \| 'nah' \| 'abweichend' }`, dazu `standardtreue`, `erfuellt` / `zuchtziele`. **Nur das Aussehen zählt** – ein verdeckter Träger sieht aus wie ein Nicht-Träger. Ohne `art`: Hauptart, bei Mischlingen der best passende Standard |
| `vergleicheAussehen(aussehen, art)` | derselbe Vergleich für ein beliebiges Aussehen (Händlerangebot, Zuchtbuch) |
| `standardtreue(aussehen, massstab)` | 0–100; `'offen'` (Mischlinge in der Schau): bester Standard der spielbaren Arten (`SPIEL_ARTEN`) |
| `idealPhaenotyp(art)`, `schauIdealwert(art)` | Phänotyp des Idealdrachen; sein Schau-Basiswert (Grundlage der NPC-Felder) |

## Wettbewerbe (ADR 0002, 0011, 0013, 0014, 0018, 0021)

Stellwerte: `daten/wettbewerb.ts`, für die Minispiele `daten/minispiele.ts`. Der Code:

- `minispiele/` – Logik der direkt gewerteten Minispiele ohne DOM: `rennlauf.ts` (Strecke, Flugphysik, Piloten, Bezugszeiten), `schiessstand.ts` (Ziele, Fadenkreuz, Schuss, Schützen, Bezugspunkte), `ringvorfuehrung.ts` (Programm, Eingaben und Wertung der Schau), `fuehrung.ts` (Führungsgüte p, `pAusLeistung`/`leistungBeiP`). Die App zeichnet nur und nimmt Eingaben an (Index: `rennlauf.*`, `schiessstand.*`, `ringvorfuehrung.*`). Die Schichten: Daten → `minispiele/` → `wettbewerb-einheit.ts` → `wettbewerb-leistung.ts` → `wertung/` → `wettbewerb-wertung.ts` → `wettbewerb-lauf.ts` → `wettbewerb.ts` → `wettbewerb-anzeige.ts`, `jahreswertung.ts`.
- `wettbewerb-einheit.ts` – Ergebnisse in der Einheit ihrer Disziplin (`WERTUNG`): runden, vergleichen (`besserAls`, `ordnung`, `platzUnter`), Texte (`ergebnisText`, `abstandText`), alte Ergebnisse (`inHeutigerEinheit`, `gespeichertesErgebnisText`).
- `wettbewerb-leistung.ts` – direkte Wertung: gemeinsame Aufgabe (`rennstrecke`, `schiessaufgabe`), Bezugsläufe (`rennbezug`, `schiessbezug`, zwischengespeichert), Ergebnis bei einer Führungsgüte (`ergebnisBeiP`) und umgekehrt (`pAusErgebnis`), Prüfung der Minispiel-Ergebnisse.
- `wertung/` – was je Disziplin verschieden ist: ein Modul je Disziplin (`schau.ts`, `rennen.ts`, `zielschiessen.ts`, `kampf.ts`) mit der Schnittstelle `Disziplinwertung` (`schnittstelle.ts`), zusammengeführt in der vollständigen Tabelle `DISZIPLINWERTUNG` (`disziplinen.ts`). `feld.ts` stellt das Gegnerfeld auf und reicht es den Disziplinen hinein; sie kennen `feld.ts` nicht.
- `wettbewerb-wertung.ts` – Eingang der Wertung für alle anderen Module: Basiswert, Einflüsse auf den Korridor, `startbedingungen` eigener Drachen, direktes Ergebnis.
- `wettbewerb-lauf.ts` – der ganze Lauf eines Starts, den Personal oder Assistenzmodus führt (ADR 0067), samt Finalring, Cuts und Scheibenduell; die App zeigt beim Zuschauen denselben.
- `wettbewerb.ts` – Ablauf: Nennung, Führung, Auswertung, Ruf, Archiv. `wettbewerb-anzeige.ts` – Startaussicht, Anschlagbrett, Pokale, Ranglisten, Worte zum Ergebnis.

**Disziplinen** (`DISZIPLINEN`, Typ `Disziplin`): Was je Disziplin verschieden ist, steht in vollständigen Tabellen – `DISZIPLIN` (Genus für die Texte, Berufsbezeichnung des Coaches, Eigenheit mit Wirkung auf die Korridor-Obergrenze, Modus, Name der Meisterschaft), `DISZIPLIN_NAMEN`, `WERTUNG` (Einheit, Richtung, Stellen, direkt oder Korridor), `NPC_NIVEAU_GRENZEN`, die Namen der Veranstaltungen in `LIGEN`, das Niveau der NPCs in `NPC_FELD`, `TRAINING` – oder in einem `switch` mit `never`-Prüfung (Basiswert, Art und Grundwert der NPCs, Veranstaltungen eines Festtags). Eine neue Disziplin meldet sich so an jeder Stelle mit einem Typfehler.

### Saisonkalender: Festtage und Ligen

- **Festtage** (`FESTTAGE`): feste Wochen im Jahr. Je Disziplin ist genau ein Festtag ihre **Meisterschaft** (`FesttagDef.meisterschaft: Disziplin`, ADR 0041; jeweils der zweite Festtag einer Jahreszeit, `meisterschaftsWoche`, `naechsteMeisterschaft`); dort hat nur die Veranstaltung dieser Disziplin `Veranstaltung.meisterschaft` (Preisgeld mal `MEISTERSCHAFT.preisgeldFaktor`, Meistertitel), die übrigen laufen wie an jedem Festtag. An jedem Festtag gibt es **je Liga jede Disziplin** (Schau, Rennen, Zielschießen; den Kampf an den sieben übrigen Festtagen als Ligaspieltag, an der Kampfmeisterschaft als K.-o.-Kampfturnier, `FesttagDef.kampf`, `Veranstaltung.modus: Wettbewerbsmodus`). Das Rennen wechselt das Streckenprofil (`STRECKENPROFILE`), das Zielschießen die Zielbahn (`ZIELBAHNEN`). An den Meisterschaften laufen Rennen, Schau und Zielschießen in eigenem Format (`Veranstaltung.rennformat`, `schauformat`, `schiessformat`; lesen über `rennformatVon`, `schauformatVon`, `schiessformatVon`, Tabellen `RENNFORMAT`, `SCHAUFORMAT`, `SCHIESSFORMAT` in `daten/minispiele.ts`): Feldrennen ohne Schrittmacher mit allen Gegnern im Bild (ADR 0042, Gegnerläufe `erzeugeGegnerPilot`/`simuliere` in `rennlauf.ts`), Schau mit Richtergremium und Finalring, Zielschießen mit Ausscheidung und Scheibenduell (ADR 0043). Was das Minispiel zeigt, ist die Wertung.
- **Rennklassen nach Bauplan (ADR 0017):** Je Festtag und Liga gibt es ein Rennen je Rennklasse (`RENNKLASSEN`, `RENNKLASSE_REIHENFOLGE`): das **Flugrennen** (`J1-W2-dorf-rennen`) für Drachen, die fliegen, und das **Bodenrennen** (`J1-W2-dorf-rennen-boden`, „Frühlingsfest: Dorfrennen am Boden (Sprint)“) für die übrigen, auf derselben Strecke. Die Bedeutung steht in `Veranstaltung.rennklasse`, nicht in der ID. Wer wo startet, folgt aus dem Aussehen (`kannFliegen`, `rennklasseVon`), nicht aus der Art: Lindwurm und Kriechwyvern laufen am Boden, ein Lindwurm-Nachkomme mit zurückgekehrten Flügeln fliegt. Vierbeiner dürfen zusätzlich am Boden starten (ADR 0044, `BODENLAEUFER`, `darfInRennklasse`); `veranstaltungenFuer` liefert alle passenden Klassen, die eigene zuerst. Die Bodenstrecke hat keine Tore, sondern Gelände (`Strecke.brocken`, `geroell`, `platten`; Zahlen in `BODENLAUF`, `BODENSTRECKEN`) um eine brockenfreie Gasse entlang der Ideallinie (`Strecke.linie`). Am Boden gelten eigene Gewichte (`RENNKLASSEN.boden.gewichte`: Kraft, Ausdauer, Panzer) und eine höhere Masse-Schwelle, kein Flugabzug. `rennart(v)`, `rennGewichte(v)` (für Anschlagbrett und Minispiel). Das Bodenrennen zählt wie das Rennen der Liga: dieselben Preisgelder, Pokale, Meistertitel, Ruf-Regeln und dieselbe Jahreswertung.
- **Zielschießen (ADR 0018):** je Festtag und Liga eine Veranstaltung (`J1-W2-dorf-zielschiessen`, „Frühlingsfest: Dorfschießen (Scheiben)“) auf der Zielbahn des Festtags (`Festtag.zielbahn`, `Veranstaltung.zielbahn`: Scheiben, Weitziele, Tonkrüge). Keine Klassen: Jede Art startet, auch der Lindwurm. Basiswert aus Präzision, Odem-Reichweite, Odem-Kraft und Gelassenheit, dazu etwas Wendigkeit und Ausdauer; die Gewichte je Bahn stehen in `ZIELBAHNEN` (`zielwert(werte, bahn)`, `zielGewichte(v)`, `zielbahnVon(v)`). Die Gelassenheit ist Wesen (Potenzial) und altert nicht, die übrigen Werte sind Ausprägungen wie im Rennen. Je Bahn eine Technik (`atemruhe`, `hoherBogen`, `volleLadung`), Training am Schießstand (`TRAINING.zielschiessen`, Kost `plan-feuer`, ADR 0039), Coach ist der Schießmeister (`PERSONAL_KANDIDATEN`). Preisgeld, Pokale, Meistertitel, Champion, Ruf-Regeln und Jahreswertung wie bei Schau und Rennen.
- **Eine Schau je Liga** (ADR 0037): Je Festtag und Liga gibt es genau eine Schau für alle Arten. Reinrassige werden gegen ihren eigenen Artstandard gerichtet, Mischlinge gegen den bestpassenden (`standardtreue(…, 'offen')`). `veranstaltungFuer(stand, festtagId, liga, disziplin, drachenId)` liefert die Schau bzw. das Rennen der eigenen Rennklasse; `klassenGrund(drache, v)` sagt, warum ein Drache nicht in die Klasse passt (Rennklasse, auch in `pruefeStart`).
- **Drei Ligen** (`LIGEN`, `LIGA_REIHENFOLGE`: Dorf, Regional, Königlich), alle ganzjährig. Je Liga in `LIGEN`: Ruf ab (`rufMindestens`), Ruf-Deckel (`rufBis`), Startgebühr (in der Dorfliga bei leerer Truhe angeschrieben, `nenngeldStunden`), Preisgeld und Ruf je Platz, Meistertitel.
- **Ruf-Deckel je Liga:** Platzierungen und Jahres-Ehrungen einer Liga bringen nur Ruf, solange der Ruf unter `rufBis` liegt, und höchstens bis dahin (`ligaRuf(ruf, liga, punkte)`). **Je Festtag zählt für den Ruf nur der beste eigene Platz** (`StartErgebnis.rufAmFesttagVergeben`, Text `RUF_JE_FESTTAG_TEXT`) – so macht ein Stall voller Spitzentiere nicht dreimal so schnell bekannt. Schluckt der Deckel Ruf, steht das im Ergebnis (`StartErgebnis.rufGedeckelt`, `Ehrung.rufGedeckelt`), in den Folgen von Urkunde und Ehrung und am Anschlagbrett (`AnschlagEintrag.rufHinweis`, Zustand `rufDeckelText(ruf, liga)`).
- **Ehrengäste** (ADR 0047, `ehrengast.ts`, Zahlen in `EHRENGAST`): `ehrengastWeg(stand, drache)` nennt je Bedingung Ist und Soll und die Woche der Einladung. Eingeladene starten königlich im Feld ohne den nötigen Ruf (`istEhrengastBei`, in `pruefeStart` berücksichtigt); `veranstaltungsGrund(stand, v)` sagt, ob eine Veranstaltung dem ganzen Gestüt verschlossen ist. Die Einladung schreibt der Wochenlauf als Brief `ehreneinladung`.
- **Eigenes Hoffest** (ADR 0049, `eigenes-fest.ts`): `pruefeEigenesFest`/`richteFestAus` mit einer `Ausschreibung` (Stufe, Art, Gäste). Danach ist es ein Festtag wie jeder andere: `festtagDerWoche(stand, woche)`, `naechsterFesttagFuer(stand)` und `festtagVorschau` kennen es, `festtagInWoche(woche)` nur den Kalender. `festtag(id)` und `veranstaltung(id)` bauen es allein aus der Kennung (Tabelle `AUSSCHREIBUNGEN`), auch Jahre später. Nach der Woche bringt `beendeEigenesFest` Ruf, Verhältnis und einen Brief.
- **Ruf aus Zucht und Handel** (Halterbriefe, Vermittlung, Verkauf, Farbschlag) reicht nur bis zum Deckel der höchsten Liga, in der das Gestüt schon auf dem Podest stand, höchstens bis `RUF.zuchtHoechstens` (`zuchtRufDeckel`, `zuchtRuf(stand, punkte)`, Zustand `zuchtRufText`). So hebt die Zucht ein Gestüt nicht an der Leiter vorbei. Rufverlust (Verkauf schlechter Tiere, Gönner) gilt immer.
- **Meisterschaft:** Preisgeld mal `MEISTERSCHAFT`, der Sieger bekommt zusätzlich den Meistertitel (`meistertitel(liga, disziplin)`), Lebensbuch und Urkunde erwähnen ihn. `Veranstaltung.meisterschaft`, `Pokal.meisterschaft`.

| Funktion | Zweck |
|---|---|
| `festtagInWoche(woche)` | `Festtag \| null`: `{ id, woche, jahr, wocheImJahr, jahreszeit, name, meisterschaft, strecke, zielbahn, kampf, veranstaltungen }` |
| `festtag(id)`, `festtageImJahr(jahr)`, `naechsterFesttag(woche)`, `festtagVorschau(stand, anzahl?)` | Kalender und Vorschau (ab der aktuellen Woche) |
| `veranstaltungenInWoche(woche)`, `kalenderVorschau(stand, wochen)`, `veranstaltung(id)` | Veranstaltungen (`Veranstaltung` mit `festtag` und `meisterschaft`) |
| `anschlagbrett(stand)` | **Anschlagbrett**: Festtag dieser Woche bzw. der nächste (`heute`), je Veranstaltung `{ veranstaltung, zugang (Ruf-Grund oder null), rufHinweis (Ruf-Deckel oder null), genannt }`, dazu `nennungen` |
| `nennungen(stand, festtagId)` | eigene Starts des Festtags `{ startId, drachenId, veranstaltungId, fuehrung, gewertet }`, `frei` |
| `festtagNennbar(stand, festtagId)`, `offenerSelbstStart(stand, festtagId)`, `festtagErledigt(stand, festtagId)` | ob noch ein eigener Drache nennbar ist; Start-ID des nächsten selbst geführten Starts, der noch auf das Minispiel wartet (oder `null`); beides zusammen ergibt „erledigt“ für den Halt |

### Kampf (ADR 0028), Kampfliga (ADR 0033), Kampfturnier (ADR 0034) und K.-o.-Kampf in Echtzeit (ADR 0036, 0061)

- **Veranstaltung und Modus:** je Spieltag und Liga ein Ligakampf (`Veranstaltung.modus = 'liga'`, `J1-W2-dorf-kampf`; Ringregeln gibt es seit ADR 0037 nicht mehr), an der Kampfmeisterschaft ein K.-o.-Kampfturnier (`Veranstaltung.modus = 'turnier'`, `Festtag.kampf = 'turnier'`, `LIGEN[liga].kampfturnier`). Die gemeinsamen Modus-Regeln (`belegtNennung`, `einerJeGestuet`, `inLigatabelle`, `inJahreswertung`, `tagessiegAusschnitt`, `ko`) stehen zentral in `WETTBEWERBSMODUS`: sowohl Ligakampf als auch Kampfturnier belegen keine der drei Feld-Nennungen, erlauben höchstens einen Starter je Gestüt.
- **Ein Bänderkampf** (`minispiele/kampf.ts`, im Index als `kampf`): `Kampfaufgabe` = Seed, `art: 'baender'`, eigener `Kaempfer` (antwortet) und Gegner (sagt an, mit `Neigung` und Führung). `kampfVerlauf(aufgabe, zuege)` spielt die Kommandos des Spielers nach und liefert den Stand mit der **Ansage** des nächsten Gangs (grobes und feines Zeichen, nie die Absicht); `blickMitAuge` zeigt mit dem Ruhigen Auge einmal die Absicht. Jeder gewonnene Gang bringt ein Band (`KAMPF.baender`, höchstens `KAMPF.gaenge` Gänge). Auflösung je Gang: `AUFLOESUNG`, Vorteil `KAMPF.vorteil`, Patt `KAMPF.patt`, Kraft und Mut (`KAMPF`). Finte und feine Zeichen: `ANSAGE`, Köder aus der Tafel (`koeder`). Invariante: gleiche Aufgabe und Züge → gleicher Kampf; je Gang zieht der Gegner gleich viele Zufallszahlen.
- **Ein K.-o.-Kampf** (`minispiele/echtzeitkampf.ts`, im Index als `echtzeitkampf`; Turnier, Proben `steinkreis`/`gruft`, wahlweise Übungskampf): `Echtzeitaufgabe` (`art: 'ko'`), gerechnet in festen Schritten (`KAMPF_ECHTZEIT.schritteJeSekunde`) ohne Bezug zur Bildrate. `echtzeitSchritt` ist eine reine Funktion; `spieleNach(aufgabe, eingaben)` prüft und spielt die Eingaben des Spielers mit ihrem Zeitschritt nach (`Ausfuehrung` `{ eingaben }`), den Gegner führt `gegnerPilot`. Im Zweispieler-Kampf (`zweispieler: true`, `alsZweispieler`) tragen die Eingaben der rechten Seite `gegner: true`. Dieselbe Wertung für beide Kampfarten: `kampfAusEingaben` und `kampfBeiP` liefern einen `Kampfausgang`. Alle Zahlen stehen in `KAMPF_ECHTZEIT`, die Reflexe leitet `wettbewerb-kampf.ts` ab.
- **Kampfturnier** (`kampfturnier.ts`, an der Kampfmeisterschaft nach allen sieben Spieltagen): 8er-K.-o.-Baum (`TURNIERRUNDEN`: `viertelfinale` → `halbfinale` → `finale`), gesetzt aus `ligatabelleBisWoche` nach `TURNIER_PAARUNGEN` (1–8, 4–5, 2–7, 3–6). Jede Runde beginnt mit voller Kraft und vollen LP als K.-o.-Kampf (`art: 'ko'`) und wird einzeln über `werteTurnierRundeAus` mit gespeichertem Zwischenstand in `Start.turnier` gespielt; bei Ausscheiden oder Finalsieg simuliert `schliesseTurnierRunde` den übrigen Baum und schließt auf `StartErgebnis.turnier` (Plätze 1/2/3/5, `lp`/`lpMax`/`dauer` optional) ab. Platz 1 verleiht den **`turnierpokal`** und den Meistertitel im Kampf, Plätze 2/3 Rosetten und Ruf; `turnierStatusImJahr` simuliert das Turnier nach dem Turniertag auch ohne eigenen Start (mit Gastkämpfer auf Platz 8) für Spielplan und Zeitungsausschnitt (`'turnier'`).
- **Wertung** (`WERTUNG.kampf`, Einheit `kampf`): gespeichert bleibt eine Zahl = `KAMPF_PUNKTE.sieg` beim Sieg + Punkte (Bänder, Deutlichkeit, eigene Bänder am Ende); sie misst nur noch die Führung (`kampfFuehrung`) und wird nicht gezeigt (`ergebnisText` sagt „Sieg“). Der **Ausgang** eines Ligakampfs folgt aus den Bändern (`ligaausgangAus`: mehr = Sieg, gleich = Unentschieden) und steht am Ergebnis (`StartErgebnis.ligakampf`, mit dem Gegner); Punkte `KAMPFLIGA.punkte`, Siegprämie `KAMPFLIGA.siegpraemie`. Ein Ligakampf hat **keinen Platz** (`StartErgebnis.platz` fehlt); Ehren liest jeder nur über `ehrenplatz`.
- **Spielplan** (`kampfliga-plan.ts`): `ligaMitglieder(seed, jahr, liga)` (sieben Rivalen, Strom `kampfliga:<jahr>:<liga>`; `istGesetztImKampf` hält ein Gestüt mit Kampf-Aushängeschild in seiner Liga), `ligaPaarungen(…, runde)` (Kreisverfahren, das eigene Gestüt antwortet immer), `spieltagIndex`. Das Gegnerfeld eines Spieltags sind die sieben Kämpfer der Saison (`kampfliga-kaempfer:<jahr>:<liga>:<id>`), ihre Ergebnisse und Bänder aus den Paarungen (`ligaFeld`, `Gegner.ligakampf`); der Gegner des eigenen Gestüts (`kampfgegnerIndex`, `kampfgegner`) kämpft ohne eigenen Start gegen einen Gastkämpfer. `gegnerImFeld(stand, v)`: Das gespeicherte `StartErgebnis.zweikampf.gegnerErgebnis` ersetzt das des Gegners; solange der eigene Start offen ist, fehlt er.
- **Anzeige:** `Startvorbereitung.kampfgegner` und `Startaussicht.kampfgegner` (der Gegner laut Spielplan bzw. Viertelfinal-Los), `AnschlagEintrag.kampf` (`KampfAushang` für Liga oder Turnier über `kampfAushang`). Die Startaussicht rechnet ohne die verborgene Tagesform des Gegners; ihre Siegquote zählt Siege nach Bändern.
- **Blessur** (`blessur.ts`): nach einem Kampf (oder Turnier-Ausscheiden mit Platz > 1) ab mindestens `BLESSUR.abRueckstand` Bändern Rückstand mit `blessurChance` (eigener Strom `blessur:<startId>`); `Drache.blessur = { seit, bis }`, `StartErgebnis.blessurBis`, Lebensbuch `blessur`, Ereignis `blessur`; der Wochenlauf heilt (`heileBlessuren`). Schonung: `schonungsGrund(stand, id)`; `einsatzGrund` = Abwesenheit oder Schonung für Start, Übungslauf und Expedition; Wochentraining und Technik üben fragen `schonungsGrund`.
- **Kampfring, Arenameister, Techniken:** Anlage `kampfring` (vierter Stellplatz), Training `TRAINING.kampf` (Kost `plan-kraft`, ADR 0039), Coach `arenameister-bruno`; Kampftechniken `rammstoss`, `kurzerAtem`, `schweiffinte` (in jedem Kampf, Handhabung: Kraftkosten nach `KAMPF_TECHNIK`) und Meistertechnik `ruhigesAuge` (`Handhabung.ruhigesAuge`), Übungskampf gegen einen zweiten eigenen Drachen (`Uebungsziel.gegnerId`, `uebungsgegner`, `pruefeUebenden`; als Gegner `Kampfgegnerwahl` `eigen`: seine Werte, Techniken, Tagesform, Neigung aus seinem Wesen über `neigungMitWesen`, geführt wie der Gastkämpfer der Liga).

### Nennen, selbst führen, auswerten

1. **Nennungen:** höchstens `NENNUNGSLIMIT` Starts je Festtag (über alle Ligen und Disziplinen), **je Drache ein Start**.
2. **Selbst führen oder Personal** (ADR 0014, 0068): Jeden Start führt der Züchter im Minispiel (oder im Assistenzmodus) oder überlässt ihn dem **Personal**: dem besten Coach der Disziplin, sonst dem Stallburschen. Nur selbst geführte Starts stärken die Bindung. Erwartungswert des p steigt mit dem Skill (`COACH`, `erwartungP(skill)`).
3. `bereiteStartVor(stand, veranstaltungId, drachenId, { fuehrung? }) → { stand, vorbereitung }` – Prüfung `pruefeStart` (Halbstarke und älter, keine Ruheständler, Woche, Ruf, Rennklasse, je Drache einmal je Festtag, Nennungslimit, Geld außer in der Dorfliga). `fuehrung`: `'selbst'` oder `'personal'`; ohne Angabe `vorgeschlageneFuehrung(stand, festtagId)`: selbst, solange an diesem Festtag noch keiner selbst geführt wird, sonst Personal.
4. `setzeFuehrung(stand, startId, fuehrung)` – Prüfung `pruefeFuehrung(stand, startId)`: einen offenen Start umstellen, solange er nicht angetreten ist.
5. `werteStartAus(stand, startId, ausfuehrung) → { stand, ergebnis, bindungsmomente }` mit `Ausfuehrung = { zeit } | { punkte } | p | 'coach'`: das Ergebnis des Minispiels (Rennzeit, Punkte; der Kern prüft es mit `pruefeRennzeit`/`pruefePunkte`), in der Schau p; eine Zahl p geht in jeder Disziplin (simulierte Spieler, Vorführstände). Nur **beim selbst geführten Start** (sonst `Spielfehler` `personalFuehrt`); `'coach'` lässt das Personal führen (auch einen selbst geführten Start, der dann nicht mehr als selbst geführt zählt). Danach Erfahrung, Bindung (nur selbst geführt), Lebensbuch, Titel, Meistertitel, Urkunde und die **Begegnungen** mit den Rivalen-Gestüten.

Nicht ausgewertete Starts führt `beendeWoche` mit dem Personal zu Ende (Ereignis „… (Personal)“).

`Startvorbereitung` (auch `startvorbereitung(stand, startId)`): `start` (mit `fuehrung`, `festtag`), `veranstaltung`, `drache`, `werte`, `basiswert`, `korridor` (nur Schau), `aufgabe: Minispielaufgabe` (Rennen: Strecke, Fahrwerte, Bezug; Zielschießen: Aufgabe, Bezug, Seed des Schießstands), `feld` (die anderen Starter mit ihrem Ergebnis, Bester zuerst), `rauschen` (für die Richterpunkte der Schau, `schauErgebnis`), `einfluesse`, `gegner: GegnerAnzeige[]` (ohne Zahlen), `personal: { name, skill, erwartungP } | null`, `fuehrung`, `gemessen`; `assistenzmodus` ist nur beim selbst geführten Start `true`.

**Minispiel des Zielschießens:** `zielschiessAufgabe(stand, startId) → { bahn, ziele, wind, fuehrung }` für einen offenen Start (aus `startvorbereitung`). `ziele` (Entfernung, Seite, Größe je Ziel) und `wind` (`zielwind`: Stärke nach Jahreszeit, Richtung, Böen) sind fest je Spiel und Veranstaltung und für alle Starter gleich; `fuehrung` (`zielfuehrung(werte)`) sagt, wie sich der Drache führen lässt: Zittern und Tempo des Fadenkreuzes, Aufladezeit, Haltezeit, Reichweite, Schwenkzeit, Abdrift im Wind. Stellwerte in `ZIELSCHIESSEN` und `SCHIESSSTAND`. Das Minispiel meldet die Punkte an `werteStartAus` (ADR 0021).

### Startaussicht (ADR 0001, 0014)

`startaussicht(stand, veranstaltungId, drachenId) → Startaussicht` – reine Abfrage, auch wenn die Nennung nicht geht (`grund` wie `pruefeStart`):

- **Immer:** `einschaetzung` (`'favorit' | 'podium' | 'aussenseiter' | 'chancenlos'`, `EINSCHAETZUNG_NAMEN`), `text`, `einfluesse` (Bindung, Eigenheiten als Text; Techniken mit ihrer Handhabung), `gegner: GegnerAnzeige[]` = `{ name, gestuet, art, bekannt: Begegnung | null, bekanntText }`, `teilnehmer`, `startgebuehr`, `gestundet`, `assistenzmodus`.
- **Ohne Messstand** (`gemessen: false`): `zahlen: null`, Text nur in Worten („Podestkandidat.“).
- **Immer auch:** `zuSchlagen = { sieg, podest }` – bestes und drittbestes erwartetes Ergebnis im Feld, in der Einheit der Disziplin.
- **Mit Messstand oder Talentspäher der höchsten Stufe** (`startzahlenSichtbar(stand)`, `gemessen: true`): `zahlen = { basiswert, korridor (nur Schau), bestenfalls, schlechtestenfalls, stufen (AUSSICHT_STUFEN, je mit erwartetem Ergebnis), personal }`, Text mit Plätzen („Podestkandidat: je nach Spiel Platz 1 bis 5 von 8.“; die App zeigt den Teil nach dem Doppelpunkt).
- **Zahlen zu Gegnern nur aus früheren Begegnungen:** `stand.wettbewerb.begegnungen` merkt je Rivalen-Gestüt, Liga und Disziplin die letzte Begegnung (`Begegnung` = `{ gestuet, liga, disziplin, woche, veranstaltungId, veranstaltung, drache, art, platz, teilnehmer, ergebnis, unserPlatz }`). `letzteBegegnung(stand, gestuet, liga, disziplin)`, `begegnungsText(b)`.

Gerechnet wird ohne das kleine Rauschen und ohne die verborgene Tagesform der Gegner; gewertete eigene Starts derselben Veranstaltung zählen mit.

### Basiswert, Korridor, Garantie

- Basiswert B = Attribute · Tagesform (Erschöpfung · Stimmung) · `erfahrungsFaktor` · **Altersfaktor** – Techniken wirken über die Handhabung im Minispiel (`Basiswert.handhabung`), nicht auf B; der Altersfaktor auch in der Schau (`Basiswert.alter`; im Rennen steckt er in der Ausprägung). `schauwert(werte, praesentation)` ist die gemeinsame Schau-Formel mit den Gewichten aus `SCHAU`; die Standardtreue wiegt am meisten, damit gezielte Zucht sichtbar Ertrag bringt.
- **Schau:** Korridor `[B · (1 − u), B · (1 + o)]` (`KORRIDOR.schau`); Bindung und Eigenheiten verschieben nur o.
- **Rennen und Zielschießen (ADR 0021):** direkt gewertet. Das Grundtempo folgt aus B (Rennwert, `grundtempo`), die Zielwerte werden mit Tagesform, Erfahrung und Techniken skaliert; Bindung und Eigenheiten verschieben Tempo bzw. Werte um ihren Anteil. Ergebnis = Rennzeit bzw. Punkte des Minispiels; Personal und Assistenzmodus: simulierter Lauf ihrer Güte (`wettbewerb-lauf.ts`, ADR 0067), das gespeicherte `p` ist die dabei erreichte Führung; Gegner: `ergebnisBeiP` zwischen den Bezugsläufen ihres Drachen. Gegner höchstens `FUEHRUNG.gegnerHoechstens`. Eigenschaftstest: Mit mittlerer Führung schlägt ein gleich gebauter Drache mit deutlich mehr Rennwert jeden schwächeren mit bester Führung.
- **Ränge:** Gleichstand teilt sich den Platz (`platzUnter`) – für Preisgeld, Ruf, Ranglisten, Archiv und Jahreswertung.
- **Alte Ergebnisse:** Rennen und Schießen ohne `StartErgebnis.direkt` bzw. `Begegnung.direkt` tragen die alte Leistungszahl; sie bleiben lesbar („Wertung 39,7“), werden aber nicht mehr eingereiht.
- **Verborgene Tagesform der Gegner:** je Gegner und Veranstaltung fest (`NPC_TAGESFORM`), wirkt erst in der Wertung. `Gegner.erwartet` ist das Ergebnis ohne sie (damit rechnet die Einschätzung), `Gegner.ergebnis` das in der Wertung. **Nicht vor dem Start anzeigen** – `gegnerfeld` ist für Wertung, Tests und Werkzeuge.
- **Garantie der Schau (ADR 0002) – exakt:** Jedes Ergebnis der Schau, eigenes wie fremdes, wird auf den Korridor seines Drachen begrenzt; Rauschen und Tagesform verschieben nur die Lage *im* Korridor. Liegt die Untergrenze eines Drachen über der Obergrenze eines anderen, ist die Reihenfolge deshalb unabhängig von p, Rauschen und Tagesform (Tests: eigene Drachen gegen das Feld und alle NPC-Paare).

### NPC-Felder: Rivalen-Gestüte

- Rivalen-Gestüte (`RIVALEN`: Name, Lieblingsart, Stärke); **je Veranstaltung schicken die meisten von ihnen je einen Drachen** (`TEILNEHMER`). **Gastgestüte** (`GAST_GESTUETE`, Feld `gast` an `Gegner` und am Eintrag der Rangliste) stellen Starter mit ihrer Lieblingsart, wo die Rivalen sie nicht haben: Im Bodenrennen laufen ab der Regionalliga Lindwurm-Gäste neben den Rivalen mit (`NPC_FELD[liga].rennGaeste`, `RennklasseDef.gastArt`). In Schau, Rennen, Zielschießen und Kampf schicken die Rivalen mit `RIVALE_SCHWERPUNKT` ihre Lieblingsart.
- **Schau aus dem Standard abgeleitet:** NPC-B = `schauIdealwert(art)` · Anteil der Liga (`NPC_FELD[liga].schau`, normalverteilt) · Stärke des Gestüts · Erfahrungsfaktor. Der Idealwert ist der Schau-Basiswert des Idealdrachen bei Rivalen-Haltung (`NPC_SCHAU_HALTUNG`).
- **Rennen und Zielschießen:** Werte der Art (`NPC_ARTWERTE[art]`, eine Tabelle für beide) · Niveau der Liga (`NPC_FELD[liga][disziplin]`, Grenzen `NPC_NIVEAU_GRENZEN`). Im Zielschießen schicken die Rivalen mit `RIVALE_SCHWERPUNKT` ihre Lieblingsart, sonst eine Art nach `NPC_FELD[liga].zielArten` (höhere Ligen: mehr Glut- und Funkendrachen, nie Lindwürmer). Im Rennen kommen die Arten je Rennklasse aus `NPC_FELD[liga].rennArten[rennklasse]`: Im Flugrennen locken höhere Ligen mehr Wyvern und auch Himmelsdrachen an (im Dorf fliegen Himmelsdrachen nur für Zwinger Kaltfurt, dessen Lieblingsart sie sind), im Bodenrennen schicken die Rivalen Vierbeiner, Lindwürmer kommen nur als Gäste.
- Erfahrung, Coach-Skill und Bindungsstufen der NPCs steigen mit der Liga (`NPC_FELD`).
- Ziele des Balancings (abgestimmt mit der Langzeit-Probe): Die Gründer sind in der Dorfliga oft Podestkandidaten, trainiert gewinnen sie dort einen Teil ihrer Starts, in der Regionalliga kommen sie auch nach einem Jahr Training kaum aufs Podest.
- **Wer im Feld steht, ohne Ergebnisse:** `feldBesetzung(seed, v)` liefert je Starter Gestüt, Art und gezogenen Namen aus denselben Zufallszügen wie `gegnerfeld` (schnell, ohne Bezugsläufe; die Züge hängen nicht am Grad).

### Rivalen mit Gesichtern (ADR 0027, `rivalen.ts`, `rivalen-post.ts`)

Fünf der acht Rivalen-Gestüte haben einen Züchter (`ZUECHTER[RivaleId]`, `null` für die drei Feldfüller): Name, Anrede, Charakterzug (`Charakterzug`, je Züchter ein eigener), Beschreibung, Ton, Disziplin und Heimatliga seines Aushängeschilds. **Nichts davon steht im Spielstand**; Stärke, Feldgröße und Jahreswertung bleiben unverändert.

- **Aushängeschild** `aushaengeschild(seed, rivaleId, jahr) → AushaengeschildImJahr | null`: in jedem Spieljahr genau eines je Rivale mit Züchter, fest aus Weltsamen, Gestüt und Jahr. Ein Aushängeschild tritt `AUSHAENGESCHILD.jahre` Jahre an (`LAUFBAHN`: erstes Jahr `jung` eine Liga unter der Heimatliga, dann `hoehe`, im letzten Jahr `abschied`); der Beginn ist je Gestüt aus dem Weltsamen versetzt. Der erste der Linie ist ein Wildtier mit Ideal-Allelen (`erzeugeWildDrache`, `idealAllele` wie beim Deckrüden), jeder Nachfolger ein Nachkomme seines Vorgängers (`erzeugeNachkomme`) mit einem Partner, der mit jeder Generation mehr Ideal-Allele trägt; zeigt er eine Erbkrankheit, wird neu gezogen. Die Laufbahn ändert nur Liga, Erzählung und Aussehen (Farbtiefe, im letzten Jahr etwas blasser), nie die Stärke. `aushaengeschildGeneration`, `fruehereAushaengeschilder`.
- **Im Gegnerfeld** (`aushaengeschilderImFeld(seed, v)`): Steht der Rivale im Feld, passen Liga und Disziplin zur Laufbahn und schickt er einen Drachen der Art des Aushängeschilds, dann ist dieser Starter das Aushängeschild. **Invariante:** Das Feld ändert sich nicht – dieselben Züge, Stärken, Ergebnisse und Plätze (Langzeit-Probe byte-gleich). Gespeicherte Ranglisten und Begegnungen behalten den gezogenen Namen; die Anzeige setzt den Namen ein (`aushaengeschildFuer(seed, veranstaltungId, platzierung)`, `mitAushaengeschildern` für das Feld im Minispiel, `GegnerAnzeige.aushaengeschild`, `begegnungsText(b, seed)`). Je Festtag steht ein Aushängeschild höchstens einmal im Feld (eine Disziplin, eine Liga, eine Art).
- **Gespeichert mit Kennung:** Ranglisten, Begegnungen, Turnierteilnehmer, Ligakampfgegner und Herkunft fremder Deckrüden nennen einen Rivalen nur mit seiner Kennung (`GestuetVerweis` `{ rivale }`, Gastgestüte und das eigene Gestüt `{ gestuetName }`); den Namen holt `gestuetsName` beim Anzeigen aus `RIVALEN`, `rivaleVon` liefert die Kennung. Umbenennen braucht so keine Migration.
- **Bilanz** `rivalenBilanz(stand, rivaleId)`: Begegnungen (Veranstaltungen mit eigenem Start und einem Drachen des Rivalen im Feld), Siege und Niederlagen des besten eigenen Drachen, neueste zuerst. Abgeleitet nur aus `stand.wettbewerb.ergebnisse`: Rangliste, bei archivierten Ergebnissen dazu `archivierteRivalen` (Platz der Rivalen, die beim Archivieren wegfielen), Ligakampf- und Turniergegner. Nichts wird aus dem Gegnerfeld nachgerechnet; Balancing ändert alte Bilanzen nicht. `rivalenKarte(stand, id)`, `rivalenUebersicht(stand)`.
- **Briefe** (`rivalenPost` in `beendeWoche`, Briefart `rivale`, Feld `Brief.rivale = { id, anlass }`): nach einem Festtag mit `RIVALEN_POST.chance` ein Glückwunsch (eigener Sieg in einem Feld mit dem Rivalen) oder eine Stichelei (sein Aushängeschild gewann vor einem eigenen Drachen), gedämpft: höchstens `RIVALEN_POST.jeFesttag` solcher Briefe nach einem Festtag (ausgelost unter den Rivalen, die schreiben würden), höchstens `RIVALEN_POST.jeRivaleUndJahr` je Rivale im Jahr und frühestens `RIVALEN_POST.abstandWochen` nach seinem letzten; nach dem letzten Festtag des Jahres der Abschied des Aushängeschilds, zu Jahresbeginn die Vorstellung des Nachfolgers – beides nur von Rivalen, denen das Gestüt schon begegnet ist. Eigener Strom `festerZufall(seed, 'rivalenpost:…')`. Texte als Daten (`RIVALEN_BRIEFE[charakterzug][anlass]`, je Anlass mehrere Fassungen, der Reihe nach; welche, steht in `Brief.rivale.fassung`, fehlt sie, gilt die erste). Briefe der Rivalen haben eigene Kennungen (`B<Woche>-R<n>`) und eine eigene Grenze (`RIVALEN_POST.aufbewahren`); sie verdrängen keine andere Post und verschieben keine Kennung, ein Spiel verläuft mit ihnen wie ohne sie.
- **Verhältnis** (ADR 0049, `rivalen-verhaeltnis.ts`): `rivalenVerhaeltnis(stand, id)` liefert Punkte, Stufe und was bis zur nächsten fehlt (`null` ohne Begegnung), `verhaeltnisMindestens(stand, id, stufe)` ist die Abfrage für Voraussetzungen, `mitVerhaeltnis` ändert es. Gespeichert sind nur Punkte (`RivalenStand.verhaeltnis`, fehlt = 0).
- **Besuch** (ADR 0054, `besuch.ts`, `daten/besuch.ts`): `besuchImWochenwechsel` kündigt hin und wieder einen Gast an (Zufallsstrom `besuch:W<Woche>`, Briefart `besuch` im eigenen Stapel). `besuchInfo(stand)` liefert Gast, Wunsch, Status, passende Drachen mit Grund und nach dem Zeigen den Moment. Aktionen: `zeigeBesuch` (einmal je Besuch; Bindung, Verhältnis, Lebensbuch) und `sageBesuchAb` (ohne Folgen). Gespeichert ist nur der letzte Besuch (`Spielstand.besuch`, fehlt = noch keiner); `verstrichen` folgt aus der Woche. Er sperrt nichts und hält `weiter` nicht an.
- **Szenario** (ADR 0056, `szenario.ts`, `daten/szenarien.ts`): Startweg `{ weg: 'szenario', szenario }` in `neuesSpiel`, mit dem Weltsamen aus `SZENARIEN`. `szenarioInfo(stand)` liefert Ziel, Frist, Restwochen und Ausgang, sonst `null`; `szenarioKarten()` die Auswahl. `szenarioImWochenwechsel` entscheidet am Wochenende ohne Zufall; der Ausgang hält einmal (Halt `szenario`) und sperrt nichts. Gespeichert sind nur Kennung und Ausgang (`Spielstand.szenario`, fehlt = gewöhnliches Spiel). Lösbarkeit: `werkzeuge/szenarien.ts`.

### Jahreswertung der Gestüte (ADR 0013)

Je Liga und Disziplin bekommen das eigene Gestüt und die Rivalen bei jeder Veranstaltung Punkte für die vorderen Plätze (`JAHRESWERTUNG.punkte`). Je Festtag zählt je Gestüt nur sein **bester Platz in einer Klasse** – in Flug- oder Bodenrennen (so bringt ein Festtag jedem Gestüt höchstens einmal Punkte je Liga und Disziplin, und das Bodenrennen bekommt keine eigene Wertung). Die NPC-Plätze stehen fest, auch ohne eigenen Start.

| Funktion | Zweck |
|---|---|
| `jahreswertung(stand, jahr?)` | `{ jahr, gewertet, ausstehend, tabellen }`, je Tabelle (Liga × Disziplin) die `rangliste` aller Gestüte `{ gestuet, eigen, punkte, plaetze, rang }`; gewertet sind Festtage vergangener Wochen |
| `jahreswertungVorrechnen(stand, jahr)` | Generator: rechnet die Gegnerfelder der Wertung einzeln in den Zwischenspeicher, für den Leerlauf der App |
| `wertungsRangliste(stand, veranstaltung)` | vollständige Rangliste einer Veranstaltung (Gegner mit Tagesform, eigene Starts) |
| `wertungsTitel(liga, disziplin)` | „Gestüt des Jahres – Dorfliga Schau“ |

**Ehrung am Ende des Jahres** (in `beendeWoche`): Brief des Verbands (`art: 'ehrung'`) mit den Besten jeder Wertung. Ist das eigene Gestüt darunter, gibt es Preisgeld und Ruf (`JAHRESWERTUNG.ehrung`; Ruf nur unter dem Deckel der Liga), gemerkt in `stand.wettbewerb.ehrungen` (`Ehrung` = `{ jahr, liga, disziplin, rang, punkte, preisgeld, ruf, rufGedeckelt? }`).

### Gestütschronik: Zahlen je Jahr

Beim Jahreswechsel hält `mitChronikEintrag` im Wochenablauf vor dem Archiv fest, was sich später nicht mehr ableiten lässt: Geburten am Hof und bei Haltern, Abgaben, Ruf und Gold (`Spielstand.chronik`, höchstens `CHRONIK.jahreMax` Jahre, [ADR 0052](../../../../design/entscheidungen/0052-gestuetschronik.md)). Angezeigt wird davon noch nichts.

### Archiv der Ergebnisse

Im Wochenablauf kürzt `archiviereWettbewerb` die `rangliste` jedes Ergebnisses, das mindestens `ERGEBNIS_ARCHIV.nachWochen` alt ist: Es bleiben das Podest (`ERGEBNIS_ARCHIV.podest`) und die eigenen Drachen, jeweils mit **`Platzierung.platz`** (Platz in der vollständigen Liste). Die Starter der Rivalen, die wegfallen, behalten Platz, Name und Art in `StartErgebnis.archivierteRivalen` (für die Bilanz). Platz, Teilnehmerzahl, Pokale, Titel, Begegnungen (`letzteBegegnung`) und Jahreswertung hängen nicht an der vollständigen Liste. **Anzeige:** `ranglistenZeilen(ergebnis) → { zeilen: [{ platz, eintrag, lueckeDavor }], gekuerzt, lueckeDanach }` – nie `index + 1` annehmen. Einzeln: `archivierteRangliste(rangliste)`, `archiviereErgebnisse(ergebnisse, woche)`.

### Pokale

**`pokale(stand, drachenId?)`** → `Pokal[]` `{ veranstaltungId, veranstaltung, disziplin, liga, meisterschaft, drachenId, drache, platz, woche, art: 'gold' | 'silber' | 'bronze' }` für die Rosetten (Boxtür) und als Grundlage der Trophäen – aus den gespeicherten Ergebnissen (`StartErgebnis` mit `veranstaltung`, `liga`, `disziplin`, `festtag`, `meisterschaft`, `fuehrung`).

### Trophäen: Stapel und Einzelstücke (`trophaeen.ts`)

Gleiche Pokale und Rosetten bilden einen **Stapel**, besondere Erfolge sind **Einzelstücke**. Ausgestellt werden sie im Pokalschrank des Trophäenzimmers (unten); das frühere Regal im Kontor ist abgelöst.

| Funktion | Zweck | Prüfung |
|---|---|---|
| `trophaeen(stand)` | alle Stücke, wertvollste zuerst: `Trophaee` = `{ schluessel, art, name, liga, disziplin, platz, stufe, anzahl, einzelstueck, woche, drachen }` | |

- **Stapel** (`art` `'pokal'` bei Platz 1, sonst `'rosette'`): je Liga × Disziplin × Platz, Schlüssel `stapel:<liga>:<disziplin>:<platz>`, `anzahl` = wie oft gewonnen, `drachen` = Namen ohne Doppelte, neueste zuerst.
- **Einzelstücke:** Sieg einer Meisterschaft (`meister:<veranstaltungId>`; zählt nicht zusätzlich im Stapel): die eigene Trophäe der Liga je Meisterschaft (`'turnierpokal'`, `'rennpokal'` (ADR 0042), `'ehrenrosette'`, `'schuetzenpokal'` (ADR 0043), Namen in `LIGEN`), der Ligapokal der Kampfliga (`'ligapokal'` statt des Ehrentellers), jeder Championtitel (`'championpokal'`, `champion:<drachenId>`, ab `CHAMPION_MEISTERSCHAFTEN` gewonnenen Meisterschaften gleich welcher Disziplin und Liga, abgeleitet mit `championtitel`; Fortschritt: `championWeg`), jede Ehrung der Jahreswertung (`'ehrenteller'`, `ehrung:<jahr>:<liga>:<disziplin>`, `platz` = Rang), jeder anerkannte Farbschlag (`'urkunde'`, `farbschlag:<id>`).
- **Wert:** Einzelstücke zuerst, dann Königlich vor Regional vor Dorf (Farbschlag ohne Liga zuletzt unter den Einzelstücken), Platz 1 vor 2 vor 3, dann das jüngere.

## Trophäenzimmer (ADR 0023, ADR 0026)

Raum hinter der Tür im Kontor ([Entwurf](../../../../design/systeme/trophaeenzimmer.md)). Größen, Kataloge und Sperrgründe: `daten/trophaeenzimmer.ts`. Grundsätze: **Verweise statt Kopien** (ein Stück zeigt auf Trophäe, Fundstück, Drache, Ergebnis, Farbschlag, Brief oder Jahr), **gespeichert ist nur, was der Spieler entscheidet** (`stand.trophaeenzimmer?: TrophaeenzimmerStand`, fehlt = leer, Pokalschrank automatisch), **das Lager wird abgeleitet** (Truhe: nicht ausgestellte Trophäen und Fundstücke; Schubladenschrank: nicht aufgehängte Erinnerungen). Gespeicherte Stellen, die nicht (mehr) passen oder auf Unbekanntes zeigen, zählen beim Lesen nicht; das Stück liegt dann im Lager.

- **Möbel:** Pokalschrank (nur Trophäen) und Vitrine (nur besondere Fundstücke) sind Raster (`raster.ts`: `pruefeLage`, `freieLagen`, `gueltigeBelegung`); **Ehrenplätze** (Podeste, `TrophaeenzimmerStand.ehrenplaetze`: Platz und Stück) nehmen je ein Stück jeder Art (`AUSSTELLORT`). Größe je Kontor-Stufe: `TROPHAEENZIMMER_STUFEN` (Raster wachsen nur nach rechts und unten; Rahmen und Ehrenplätze nur mehr; `zimmerMasse`).
- **Größen:** Trophäen einen Platz, große (Meister-, Championpokal, alles aus der Königlichen Liga: `TROPHAEEN_FORM`, `GROSS_IN_LIGA`) zwei Plätze breit und im Schrank nur im obersten Fach, das in der App doppelt so hoch ist (`trophaeenGroesse`); auf einen Ehrenplatz passt jedes Stück. Fundstücke nach Seltenheit (`SELTENHEIT`). Flache Trophäen (die Urkunde eines Farbschlags) stehen nicht im Schrank; sie sind die Erinnerung „Zuchterfolg“.
- **Pokalschrank automatisch** (`pokalschrank: null`): auf den freien Ehrenplätzen die wertvollsten großen Trophäen, im Schrank die übrigen wertvollsten, große zuerst oben; von der Automatik belegte Ehrenplätze gelten beim Aufstellen als frei und werden nicht gespeichert, solange es automatisch bleibt. Die erste Handlung des Spielers an einer Trophäe macht daraus seine eigene Belegung; neue Trophäen liegen dann in der Truhe.
- **Erinnerungswand:** gleich große Rahmen (`zimmerMasse(stand).rahmen`), sechs Arten (`ERINNERUNGSARTEN`, `Erinnerung`): Bildnis (eines benannten Drachen, der im Gestüt gelebt hat; nach dem Abschied seine **Gedenktafel**), Moment (Bindungsmoment, Ausflug im Lebensbuch), erste Schleife (erster Sieg des Gestüts, eines Drachen, je Disziplin), Zuchterfolg (Farbschlag; Ahnentafel der Gründertiere mit dem ersten im Gestüt geschlüpften Enkel eines Gründertiers, `ahnentafel`), Brief (`ERINNERUNGSWUERDIGER_BRIEF`), Jahresbild (je Jahr nach der Ehrung). Nichts hängt von selbst.
- **Gedenktafeln:** Meister und Champions haben sie von selbst (`hatEhrentitel`, aus den Ergebnissen); ein aufgehängtes Bildnis wird beim Abschied zur Tafel (Wochenlauf: `gedenktafelBeimAbschied`, Ereignis `abschied`); sonst widmet der Spieler sie.
- **Briefe** sind die einzige vergängliche Quelle: Ein aufgehängter Brief wird aufbewahrt (`TrophaeenzimmerStand.briefe`, höchstens `ERINNERUNGSWAND.briefeHoechstens`) und fällt nicht mehr aus dem Poststapel (`schreibeBrief`).
- **Besondere Fundstücke** (`BESONDERE_FUNDSTUECKE`, je Stück einmal, mit Finder und Woche) vergibt eine Ausflugswahl mit `besonderesFundstueck` (heute die Schlussschritte der Schatzsuchen und Schlussstationen der Abenteuer) (`nimmFundstueckAuf`, Lebensbuch `fundstueck`, Zeile im Ergebnis); sie kommen auf die erste freie Stelle der Vitrine, solange eine groß genug ist, sonst in die Truhe (Bannstücke immer: Sie stehen in der Halle des Wächters).
- **Malerin** (vorbereitet): `gemalt` je Bildnis bzw. Moment.

| Funktion | Zweck | Prüfung |
|---|---|---|
| `trophaeenzimmer(stand)` | **Raumansicht:** `{ stufe, pokalschrank: { mass, stuecke, automatisch }, vitrine, ehrenplaetze (je Platz Stück oder `null`), truhe, rahmen (je Platz `ErinnerungInfo` oder `null`), schubladenschrank, wandstuecke }` | |
| `ausstellbareStuecke(stand)` | alle Trophäen (ohne flache) und Fundstücke mit `groesse`, `nurOben` und `ort` (`null` = Truhe) | |
| `moeglicheLagen(stand, stueck, 'pokalschrank' \| 'vitrine')` | Stellen, an die das Stück passt (Ziehen und Ablegen, Tastatur) | |
| `moeglicheEhrenplaetze(stand, stueck)` | Ehrenplätze, auf die das Stück kann (freie und der eigene) | |
| `stelleAuf(stand, stueck, platz)` | aufstellen oder umstellen; `platz` = `{ ort: 'pokalschrank' \| 'vitrine', lage }` oder `{ ort: 'ehrenplatz', platz }` | `pruefeAufstellen` (Stück vorhanden, nicht flach, richtiges Möbel, zu groß, belegt, nur oben, Ehrenplatz vorhanden und frei) |
| `legeInsLager(stand, stueck)` | in die Truhe | `pruefeInsLager` |
| `raeumePokalschrankAutomatisch(stand)` | wieder automatisch (Trophäen verlassen auch die Ehrenplätze, Fundstücke bleiben) | |
| `erinnerungen(stand)` | alle Erinnerungen (`ErinnerungInfo`: Art, Titel, `text` (Szene des Bindungsmoments aus Drache und Stufe – auch ohne Brief –, Lebensbuch-Eintrag des Ausflugs, Brief, Anlässe der Schleife; sonst `null`), Woche, Drache, `gedenktafel`, `anlaesse`, `gemalt`, `platz`) | |
| `haengeAuf(stand, erinnerung, platz)`, `nimmAb(stand, platz)` | aufhängen bzw. umhängen; abnehmen in den Schubladenschrank | `pruefeAufhaengen` (Rahmen vorhanden, frei, Erinnerung vorhanden, Schublade für Briefe), `pruefeAbnehmen` |
| `widmeGedenktafel(stand, drachenId)` | Tafel für einen verstorbenen Drachen ohne Titel | `pruefeWidmung` |
| `gibBriefFrei(stand, briefId)` | aufbewahrten Brief zurück in die gewöhnliche Post | `pruefeBriefFreigabe` |
| `setzeGemaelde(stand, erinnerung, gemalt)` | Gemälde statt gezeichnetem Bild | `pruefeGemaelde` |
| `wandstuecke(stand)` | Wandstücke mit festem Platz (`WANDSTUECKE`), `seit` oder `null`, dazu der Anlass; jede Bedingung folgt aus dem Stand (`WandstueckBedingung`), nur der erste erfüllte Lieferauftrag steht als `AuftragsStand.ersterErfuellt` im Stand | |
| `stueckSchluessel`, `erinnerungsSchluessel` | stabile Schlüssel zum Vergleichen und für die Anzeige | |

Sperrgründe: `TROPHAEENZIMMER_GRUENDE`; Aktionen werfen `Spielfehler` `trophaeenzimmer`.

## Post

`stand.post: Brief[]` (neueste zuletzt, höchstens `POST_MAX`; davon höchstens `ZEITRAUM_BRIEFE_MAX` Berichte über einen Zeitraum – ältere, zuerst gelesene, fallen heraus; Einladungen räumt der Wochenablauf nach `EINLADUNG_AUFBEWAHREN_WOCHEN` fort): `{ id, woche, absender, betreff, ton?, text, folgen?, art, gelesen, drachenId?, veranstaltungId?, festtagId?, eiId?, halterId? }`. Absätze im Text durch Leerzeilen, Aufzählungen mit „– “ (nur der Bericht über den Zeitraum); **einfache Zeilenumbrüche innerhalb eines Absatzes sind echte Zeilen** (der Briefschluss steht so: Grußformel, darunter der Name) – die Anzeige muss sie umbrechen.

**Folgen (`folgen?: readonly string[]`, ADR 0016):** Was ein Brief für das Spiel bedeutet, steht nicht im Brieftext, sondern als kurze Zeilen in `folgen` – z. B. Preisgeld, Ruf, „Kein Ruf mehr aus der Dorfliga“, Jahresbeitrag. Die App zeigt sie unter dem Brief. Briefe ohne Folgen haben kein Feld.

| Art | Wann | `folgen` |
|---|---|---|
| `zeitraum` | **bei jedem Halt** vom Stallburschen: wenige kurze Zeilen über die Zeit seit dem letzten Halt, Wichtiges zuerst, Gleichartiges zusammengefasst, der Rest als „Dazu N kleinere Neuigkeiten.“; ohne Ereignisse „Eine ruhige Woche im Gestüt.“ Was jetzt ansteht, zeigt `haltInfo` | Ausgaben, Truhe |
| `bindungsmoment` | Szene beim ersten Erreichen von „Verbunden“ bzw. „Seelenband“ (`drachenId`); Darstellung über `bindungsmomentInfo` | neue Möglichkeit (Reiten, Ziele, Begleiten) |
| `einladung` | in jeder Festtagswoche (`festtagId`): Anfang je Fest (`FesttagDef.einladung`), ein Höhepunkt (je Einladung eine andere Disziplin, der Reihe nach), Schluss und Gruß (`EINLADUNG`) | keine: Zahlen und Zugang stehen am Anschlagbrett |
| `urkunde` | bei jedem Sieg; Anerkennung eines Farbschlags | Preisgeld, angeschriebenes Nenngeld, Ruf bzw. warum er ausbleibt |
| `verband` | Eintragung eines Schlüpflings (mit Besonderheit), Jahresbeitrag, Bescheid über einen abgelehnten Farbschlag (mit Grund im Text) | Jahresbeitrag und Zahl der Tiere; einbehaltene Prüfgebühr |
| `schlupfbrief` | ein Ei ist beim Halter geschlüpft (`drachenId`, `eiId`, `halterId`) oder war taub (nur `eiId`); Darstellung über `schlupfbriefInfo` | – |
| `halterbrief` | Erfolg eines eingetragenen Halter-Tiers | Ruf (unter dem Deckel für Zucht und Handel) |
| `ehrung` | Jahreswertung der Gestüte; nur die eigene Ehrung, die Ranglisten liefert `jahreswertung` | je Ehrung Preisgeld und Ruf |
| `abschied` | Abschied eines Drachen (bei Haltern nur eingetragene, Absender der Halter) | Porträt, entfallenes Vorhaben bzw. freier Platz im Zuchtbuch |
| `mitteilung` | Willkommensbrief | – |
| `auftrag` | Lieferauftrag eines Kunden (`auftragId`, ADR 0035); Darstellung über `auftragInfo` | Lohn bei Lieferung |
| `deckanfrage` | Deckanfrage eines Nachbargestüts für ein eigenes Männchen (`deckanfrageId`); Darstellung über `deckanfrageInfo` | Deckgebühr, eine Woche abwesend |

**Ton (`ton?: BriefTon`, `'amtlich' | 'alltag'`; [Texte und Hilfen](../../../../design/oberflaeche/texte-und-hilfen.md#ton-der-briefe)):** Sehr offizielle Briefe siezen und sind gehoben formuliert (`amtlich`, Grußformel `AMTLICHER_GRUSS`). Alltägliche Post duzt schlicht und freundlich (`alltag`). In keinem Brief steht Umgangssprache. Der Ton je Briefart steht **nur** in `BRIEF_TON` (`daten/post.ts`); jeder neue Brief bekommt ihn beim Schreiben, `BriefEntwurf` hat kein Feld dafür. Briefe ohne Feld gelten als `alltag` (`briefTon(brief)`). Die Zeilen in `folgen` sind Zustände ohne Anrede. Absender: `ABSENDER`.

**Atelier der Malerin (ADR 0010, `atelier.ts`, Texte in `daten/atelier.ts`):** `beauftrageUmdekorieren(stand, raum, ansicht, wunsch)` bucht ab und legt `atelier.auftrag` an (höchstens einer; `pruefeUmdekorieren`). Gemalt wird in der App; sie beendet den Auftrag mit `liefereEntwuerfe(stand, brief)` oder `erstatteUmdekorieren(stand, brief)` (Gold und Vorzustand zurück) und meldet Porträts mit `meldePortraet`. `brief`: ob die Malerin schreibt (`BriefArt` `atelier`, Feld `Brief.atelier` = worum es geht).

**Textregeln (ADR 0016, [Texte und Hilfen](../../../../design/oberflaeche/texte-und-hilfen.md)):** Der Kern liefert Zustände, Gründe, Beschriftungen und Erzählung, aber keine Regel-Erklärungen – die stehen im Erklär-Katalog der App. Briefe, Halt-Texte, Gründe, Beschreibungen und Ausflugsszenen sind kurz; die Grenzen und die Ton-Regeln hält `test/spiel/texte.test.ts` fest. Anrede „du“, in Briefen nach ihrem Ton; feste Begriffe aus „Texte und Hilfen“.

`markiereGelesen(stand, briefId)`, `markiereAlleGelesen(stand)`, `ungelesenePost(stand)` (Höhe des Poststapels, Zahl am Postsymbol).

## Sprachausgabe (ADR 0059, `sprechen.ts`, `sprechtexte.ts`)

Der Kern spielt nichts ab. Er sagt, welche festen Aufnahmen zu einem Text gehören: `Brief.aufnahmen`, `AusflugSzene.aufnahmen`, `AusflugErgebnis.aufnahmen`, `RivalenVorstellung.aufnahmen` `Reisefrage.aufnahmen` (nach dem Brief) und der Moment eines Besuchs, jeweils in der Reihenfolge des Vorlesens. Fehlt das Feld, gibt es keine Aufnahme (Brief über den Zeitraum). Beschreibungen (Rezepte, Fundstücke, Wandstücke, Expeditionen), Preisansage und Szenario-Schluss haben kein Feld: Die App bildet die Kennung mit `aufnahmen(sprichSzene(text))` bzw. `sprichSzenario`.

- **Sprechfassung** (`sprechfassung`): der Text ohne Namen. `{name}` wird „dein Drache“ (`SPRECHWORTE`); wo ein anderer Fall nötig ist, steht er im Platzhalter: `{name|deinem Drachen}`. Was hinter `|` steht, sagt nur die Aufnahme, der Brief zeigt den Namen. Ein Platzhalter ohne Sprechwort ist ein Fehler. Im Code zusammengesetzte Briefe haben eine eigene, allgemeine Fassung in `BRIEF_SPRECHFASSUNG`. Die Anrede wird nicht gesprochen.
- **Kennung** (`aufnahmeId`): Prüfsumme aus Stimme und Sprechfassung, zugleich der Dateiname. Wer einen Text ändert, bekommt eine neue Kennung ohne Datei; der Test der App meldet sie, bis neu aufgenommen ist.
- **`alleSprechtexte()`** ist die Aufnahmeliste. Sie und die Stellen, die Aufnahmen nennen, benutzen dieselben Bausteine (`sprich…`). Invariante (Test): Jede genannte Kennung steht auf der Liste.

## Lieferaufträge und Deckanfragen (ADR 0035, `auftraege.ts`)

Regeln und Texte in `daten/auftraege.ts` (`AUFTRAG_REGELN`, `DECKANFRAGE_REGELN`, `AUFTRAGGEBER`, `DECK_ANFRAGER`, `AUFTRAG_ANDENKEN`, `AUFTRAG_TEXTE`). Stand im optionalen `Spielstand.auftraege` (fehlt es, gilt `KEINE_AUFTRAEGE`); neue Briefe und Anfragen würfelt `auftraegeImWochenwechsel` aus eigenen benannten Zufallsströmen.

- **Lieferaufträge:** wünschen eine Art (optional) und sichtbare Merkmale, geprüft über das Aussehen (`erfuelltAuftrag`, `erfuelltWunsch`); keine Leistungsaufträge. `nehmeAuftragAn` / `pruefeAuftragAnnehmen`, `lehneAuftragAb`, `gebeAuftragAuf`, `liefereAuftrag` / `pruefeAuftragLiefern`. Lohn aus Gold, Ruf und oft einer Dreingabe (Andenken, seltenes Ei, Deckrecht, fehlender Gegenstand; `dreingabeText`, `auftragLohnText`).
- **Deckanfragen:** für ein zuchtreifes eigenes Männchen (`berechneDeckgebuehr`); `nehmeDeckanfrageAn` / `pruefeDeckanfrageAnnehmen`, `lehneDeckanfrageAb`. Die Abwesenheit läuft über `unterwegs.ts`, so greifen alle Prüfungen auf „unterwegs“.
- **Freie Deckrechte:** Solange `deckrechteVon(stand) > 0`, kostet ein Deckrüde des Verbands nichts; verbraucht wird das Recht erst beim Gelege (`verbraucheDeckrecht`).

## Markt, Labor, Personal

Stellwerte: `MARKT`, `RUF`, `GERAETE`, `PERSONAL_KANDIDATEN`, `COACH`, `KOSTEN` (`daten/wirtschaft.ts`).

| Funktion | Zweck | Prüfung |
|---|---|---|
| `angebotsInfo(stand, angebotId)` | was man vor dem Kauf sieht: Aussehen, grobe Art, Alter, Zertifikate, Preis | |
| `kaufeDrache(stand, angebotId)` | braucht Geld und **eine freie Box** | `pruefeKauf` |
| `verkaufspreis(stand, id)`, `verkaufeDrache(stand, id) → { stand, erloes, rufAenderung }` | Preisformel mit Qualität (Standardtreue am Ideal, `MARKT.qualitaetSockel`), Marktsättigung, Erfahrung, Kontor- und **Ruf-Aufschlag**; Lebensbuch „Abgabe“ | |
| `rufFaktor(ruf)` | Ruf-Aufschlag auf Verkaufserlöse (Drachen und Eier, `RUF`) | |
| `kaufeGeraet(stand, geraet)` | Geräte (`GERAETE` mit Preis, `ort`, `stellplaetze`) | `pruefeGeraetekauf` (Laborplatz, Geld) |
| `belegteStellplaetze(stand)` | belegte Labor-Stellplätze | |
| `personalKandidaten(stand)`, `stellePersonalEin`, `entlassePersonal` | Coaches (je Disziplin) und Wissenschaftler (Talentspäher, Tierärztin). Coaches führen die Starts, die der Züchter nicht selbst führt; ein guter Coach soll sich mit zwei regelmäßigen Startern tragen. Entlassen beendet einen Lehrauftrag des Coaches | |
| `chronik(stand, jahr)`, `chronikJahre(stand)` | Gestütschronik (ADR 0052): Seite eines abgeschlossenen Jahres, berechnet; festgehalten werden je Jahr nur Zahlen (`Spielstand.chronik`, im Wochenlauf vor dem Archiv) | |
| `fotoOrte(stand)`, `fotoPosen(drache)`, `macheFoto(stand, id, ort, einstellung)`, `entferneFoto`, `album`, `fotoAnsicht` | Fotomodus und Album (ADR 0063): Ein Foto ist ein Rezept im Stand (`Spielstand.fotos`), gemalt wird in der App. Orte, Posen, Regler und Grenzen: `daten/foto.ts` | `pruefeFotoDrache`, `pruefeFoto` |
| `WUNSCHZIEL_AUSWAHL`, `setzeWunschziel(stand, ziel)`, `loescheWunschziel(stand, art)`, `wunschziele(stand)` | eigene Zuchtziele (ADR 0048), je Merkmal höchstens eines; ändern keine Regel | |
| `wunschzielStand(stand, aussehen)`, `wunschzielStandEi(stand, eiId)` | je Ziel „erfüllt“ oder „offen“, am Ei auch „unbekannt“, solange ein Gerät fehlt | |
| `prognose(stand, mutter, vater)` | nur mit Erbfolge-Abakus und nur für Loci, die bei beiden Eltern bekannt sind (`PROGNOSE_LOCI`; Parameter-Loci mit Ausprägung „zwischen …“; verdeckte Anlagen als „verdeckt: …“, wenn das verdeckende Gen beider Eltern bekannt ist, ohne Kopplung gerechnet); Vater auch Rückdecker oder Deckrüde | |
| `nachwuchsVorschau(stand, mutter, vater)` | gezeichnete mögliche Kinder (siehe oben) | |

**Ruf:** Zugang zu den Ligen nach `LIGEN[liga].rufMindestens`; Ruf bringen Platzierungen und Ehrungen nur unter dem Deckel ihrer Liga, Zucht und Handel bis zum Deckel der höchsten Liga mit Podest (siehe „Wettbewerbe“); Verkaufserlöse steigen über `rufFaktor`, und ab `RUF.namhafteZuchtAb` bietet der Händler bei jeder Auffrischung ein zusätzliches Tier einer namhaften Zucht an (immer das letzte Angebot: Züchtertier, ausgewachsen, gut ausgebildet, mit Erfahrung und Zertifikaten).

## Datenquellen für die Raumansichten

| Raum | Daten |
|---|---|
| Übersicht | `stand.gebaeude`, `gebaeudeInfo(stand, g)` (Gebäudestufe; Ausbau in den Bauplänen im Kontor), `ruhestaendler` (Sonnenwiese), Hofbegleiter `hofbegleiter(stand)` (Seelenband), `ungelesenePost` (Postbote), `kalender(stand.woche).jahreszeit`, Knöpfe „Weiter“ / „Nur eine Woche“ (`weiter`, `naechsteWoche`, `pruefeWeiter`) |
| Stall | `unterbringung(stand).boxen` und `.notunterbringung`; je Drache `sichtbareInfo` (Name, Stimmung, Zustand, Pokale), `planVon` (Trog), `aussehenVon` |
| Boxansicht | `sichtbareInfo` (Steckbrief, Lebensbuch, Eigenheiten, Vorlieben, Bindung, Techniken, Vorhaben, `reitbar`), `moeglicheTage` (besondere Tage mit Grund), `benenneDrache` (Namensschild) |
| Bruthaus | `bruthausInfo`, `unterbringung(stand).nester` und `.gelagerteEier`, Schierlampe = `stand.geraete.includes('schierlampe')`, Thermometer `setzeBrutmodus`, Eier bei Haltern `eierBeiHaltern` |
| **Ei-Fenster** | `eiInfo` (Schale, Schierlampe, `geraete`, `gene`, `potenzial`, `erbkrankheiten`, `zuchtziele` zum Vergleichen, `besonderheit`), Knöpfe `bruteAus` / `pruefeAusbrueten` und `gibEiAb` / `pruefeEiAbgabe` (Erlös `eiPreis`) |
| **Kinderstube** (beim Bruthaus) | `unterbringung(stand).kinderstube`, `kinderstubeInfo` (Entscheidung, Erlöse), Knöpfe `behalteJungtier` / `pruefeBehalten`, `vermittleDrache` / `pruefeVermittlung`, `verkaufeDrache` |
| Labor | `stand.geraete`, `GERAETE[g].stellplaetze`, `GERAETE[g].amEi`, `gebaeudeInfo(stand, 'labor')`, `stand.personal`; Abakus: `prognose`, `nachwuchsVorschau` |
| Kontor | `stand.post`, Blick in den Pokalschrank (`trophaeenzimmer(stand).pokalschrank`), Tür ins Trophäenzimmer, Bautisch: `gebaeudeInfo`/`pruefeAusbau` je Gebäude, Kalender (`festtagVorschau`, `kalenderVorschau`), Finanzen (`bericht.finanzen`), Jahreswertung (`jahreswertung(stand)`, `stand.wettbewerb.ehrungen`), Standardtafel (siehe unten) |
| **Schlupfbrief** (Post) | `schlupfbriefInfo(stand, briefId)` (Bild beim Schlupf bzw. taubes Ei, Halter, Besonderheit), Knopf „ins Zuchtbuch“ `trageInZuchtbuchEin` / `pruefeEintragung` |
| **Zuchtbuch** (Kontor) | `zuchtbuch(stand)` (Porträts mit `aussehen`, Stammbaum über `eltern`/`generation`, Inzucht, Halter, Eintrag, bekannte Gene), `HALTER` (Profile), `freieZuchtbuchPlaetze`, Knöpfe `trageInZuchtbuchEin` (mit `ersetzt`), `trageAusZuchtbuch` |
| **Deckkatalog** (Verbandshaus) | `deckkatalog(stand)` (Aussehen, Zertifikate, Gebühr, genutzt), `verpaarungsvorschau(stand, w, rüde)`, `prognose` / `nachwuchsVorschau` (mit Abakus), Knopf `verpaareDrachen` / `pruefeVerpaarung`; Rückdecker aus `zuchtbuch(stand)` (`rueckdecker`), `rueckdeckungenImJahr` |
| **Farbschlag** (Standardtafel, Verbandshaus) | `farbschlagFortschritt(stand)`, `anerkannteFarbschlaege(stand, art)`, Knopf `meldeFarbschlagAn` / `pruefeFarbschlag` (Name vom Spieler) |
| **Anschlagbrett** | `anschlagbrett(stand)` (Festtag, Veranstaltungen je Liga, Zugang nach Ruf, eigene Nennungen), je Drache und Veranstaltung `startaussicht` (Einschätzung, Gegner mit letzter Begegnung, mit Messstand die Zahlen), `nennungen`, `vorgeschlageneFuehrung` für den hervorgehobenen Knopf, Vorschau `festtagVorschau(stand)` |
| **Standardtafel** (Verbandshaus, Kontor) | `rassestandard(art)` (Idealdrache als `Aussehen` zum Zeichnen, Merkmale mit Anzeigenamen und Erbgang), `standardvergleich(stand, drachenId)` (eigener Drache je Merkmal), `SPIEL_ARTEN` |
| Ahnengalerie | `ahnengalerie(stand)`, `sichtbareInfo(stand, drachenId)` |
| **Halt** (nach „Weiter“) | `haltInfo(stand)` (Art, Text, `ort`, IDs, `erledigt`), `WeiterErgebnis.bericht` (Zeitraum), Brief `bericht.briefId`; offene Entscheidungen `offeneEntscheidungen(stand)` |
| **Jahreszeit-Plan** | `jahreszeitplan(stand)` (Angebot, Wahl, Rückblick, besondere Tage), Knopf `waehleVorhaben`; besondere Tage je Drache `moeglicheTage` |
| **Besondere Tage** | `besondereTage(stand)` (übrig, genutzt, verfällt nach `letzteWoche`), `moeglicheTage(stand, id)`, Ergebnisfenster `TagErgebnis` |
| **Ausflug** | Reisekarte `ausflugsziele`, Szene `beginneAusflug` / `laufenderAusflug`, Probe `ausflugsProbe`, Wahl `waehleImAusflug` / `pruefeAusflugswahl`; Daten `AUSFLUGSZIELE`, `AUSFLUG_SZENEN` |
| **Abenteuerbuch, Karte** | `abenteuerbuch`, `abenteuerbuchSeite`, `liesAbenteuerbuchSeite` / `pruefeAbenteuerbuchSeite`, `karte`; Händler `gegenstandsAngebot`, `kaufeGegenstand` / `pruefeGegenstandkauf`, `ausruestung` |
| **Techniken** | `technikInfo(stand, id)`, Knöpfe `uebeTechnik` / `pruefeTechnik`; in `sichtbareInfo(...).techniken` und den Einflüssen der Startaussicht; laufender Lehrauftrag: `lehrauftraege(stand)` |
| **Trainingsplatz** | `trainingsplatz(stand)` (Anlagen, Coaches, `sichtbar`), Übungslauf: `uebungslauf` / `pruefeUebungslauf`, `uebungsErgebnis`; Lehrauftrag: `beginneLehrauftrag` / `pruefeLehrauftrag`, `brecheLehrauftragAb` / `pruefeLehrauftragAbbruch` |
| **Bindungsmoment** (Fenster) | Brief `art: 'bindungsmoment'`, `bindungsmomentInfo(stand, briefId)`; `sichtbareInfo(...).reitbar`, `.begleiter`, `hofbegleiter` |

## Werkzeuge: Langzeit-Probe und vorbereitete Spielstände

Beide laufen mit `node` (Node führt TypeScript direkt aus) und nutzen denselben **simulierten Spieler** (`werkzeuge/spieler.ts`): Er handelt nur an Halten und drückt dann „Weiter“, und er weiß nur, was das Spiel zeigt (Standardvergleich, Einschätzung der Startaussicht – Zahlen erst mit Messstand –, Geräte am Ei, Zuchtnotizbuch, Deckkatalog, Inzucht der Vorschau, Farbschlag-Fortschritt). Er plant die Zuwendung je Jahreszeit, nutzt die besonderen Tage, nennt am Festtag Drachen nach Aussicht, führt einen selbst (Minispiel als p um sein Profil), verpaart mit Blick auf den Standard und die Inzucht, wählt am Ei, entscheidet in der Kinderstube, trägt ins Zuchtbuch ein, verfolgt einen Farbschlag, kauft Geräte und baut aus, stellt einen Coach ein, schickt Alte in den Ruhestand und verfolgt Schatzsuchen nach dem Abenteuerbuch (Ausrüstung kaufen, wartende Schritte zuerst, Proben wie das Minispiel, „Karte lesen“ allein). Zwei Haltungen: **bindungsorientiert** (gibt Erwachsene ungern ab) und **zuchtorientiert** (gibt bereitwillig an Halter ab). Mit `--art lindwurm` (`Spielerprofil.zielart`) spielt er ein Gestüt dieser Art: Gründerpaar und Start-Ei werden für die Probe zu Wildtieren der Art, und er züchtet und kauft diese Art.

| Werkzeug | Aufruf | Ergebnis |
|---|---|---|
| Langzeit-Probe | `node packages/kern/werkzeuge/langzeit-probe.ts` (Schalter im Kopfkommentar der Datei) | je Spieljahr Halte, Minispiele und Starts, Siege und Podest je Liga (im Vergleich auch je Disziplin und Liga), Ruf (mit Quellen), Wirtschaft, Eier, Zucht, Generationen, Zuchtfortschritt, Bindung, Techniken, Ruhestand und Abschiede; am Ende die Balancing-Ziele mit „erreicht“ |
| Spielstände | `node packages/kern/werkzeuge/spielstaende.ts [--seed …] [--ziel …] [--nur-pruefen \| --neu-schreiben]` (`--neu-schreiben`: vorhandene Stände laden, migrieren und in der heutigen Speicherform zurückschreiben, ohne neu zu spielen) | `packages/app/public/spielstaende/`: vorbereitete Stände im Format von `serialisiere` (jeweils am Halt, bevor der Spieler handelt) und `index.json` (`[{ datei, titel, beschreibung, jahr, jahreszeit, woche }]`); jeder Stand wird mit `deserialisiere` geladen und muss ein „Weiter“ überstehen. Diese Stände sind **nicht** die eingefrorenen Teststände (`test/spiel/staende/`) |
| Balancing-Probe | `node packages/kern/werkzeuge/balancing-probe.ts` | kürzere Probe mit einfachem Spieler (sieht Startzahlen wie mit Messstand) |

„Schau-Potenzial“ ist eine Messgröße der Probe: der Schau-Basiswert bei voller Pflege und Ausbildung, ohne Erfahrung, Alter und Tagesform, mit der Standardtreue des ausgewachsenen Aussehens.
