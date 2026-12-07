# 0031 – Spielstart: Gründungsurkunde, Gründerwerkstatt mit Punktesystem, Gründungsmarkt, Voreinstellungen

- Status: angenommen (alle Wahlen unter „Vorläufig, abzunehmen“ vom Auftraggeber am 2026-12-07 abgenommen; was spätere ADRs ändern, gilt dort. Vorher: Richtung vom Auftraggeber entschieden: Werkstatt in 1.0, Ideal-Allele erlaubt, wenn die Punkte reichen, drei Voreinstellungen Schwer, Normal, Sandbox; Punktwerte und Schwierigkeit im laufenden Spiel vom Auftraggeber am 2026-11-17 entschieden: „6. Vorschlag ist gut. 7. klingt auch gut.“ – Namen und Texte vorläufig, abzunehmen)
- Datum: 2026-11-17
- Ergänzt: [ADR 0011](0011-zucht-mit-ertrag.md) (Nachtrag: „nie alle Ideal-Allele“ gilt für erzeugte Gründer, nicht für die Werkstatt), [ADR 0012](0012-jedes-ei-erzaehlt.md) (klassischer Start bleibt das Lehrpaar), [ADR 0017](0017-lindwurm-als-vierte-art.md) und [ADR 0029](0029-himmelsdrache-als-fuenfte-art.md) (seltene Arten bei der Gründung nur in der Sandbox), [ADR 0023](0023-trophaeenzimmer-im-kern.md) (neues Wandstück)
- Betrifft: [Spielstart](../systeme/spielstart.md), Kern-README „Stellwerte“ und „Gründung“, [Balancing](../balancing.md)

## Kontext

Der Entwurf [Spielstart](../systeme/spielstart.md) sieht eine Gründungsurkunde, Schwierigkeitsgrade und drei Startvarianten vor: klassisch, Startdrachen wählen (Gründungsmarkt), selbst erschaffen (Gründerwerkstatt mit Punktesystem). Der Auftraggeber hat am 2026-11-17 entschieden: „ich möchte die Gründerwerkstatt in 1.0. Idealallele dürfen eingebaut werden, wenn die Punkte dafür ausreichen. Es soll 3 Presets geben für Start-Punktewerte: Schwer, normal und Sandbox (wo alles erlaubt ist)“. Offen war, ob diese drei Voreinstellungen zugleich die Schwierigkeitsgrade des laufenden Spiels sind (Startgold, Preise, Gegner); entschieden am 2026-11-17 (Vorlage unten). Die Stellwerte dafür laufen seit dem Umbau F13 über eine Stelle (`stellwerte.ts`).

## Entscheidung

1. **Eine Aufzählung.** `Schwierigkeit` hat drei Werte: `schwer`, `ausgewogen` (Name „Normal“) und `sandbox`. `ausgewogen` bleibt als Kennung, weil der Grad schon vorher so hieß; „Ausgewogen“ des Entwurfs und „Normal“ des Auftraggebers sind derselbe Grad. Je Grad gibt es
   - eine Zeile in `SCHWIERIGKEITEN` (Startgold, Preise, Gegnerniveau, Führungsdeckel): **Schwer 0,75 / 1,1 / 1,05 / 1**, Normal und Sandbox 1 / 1 / 1 / 1 (vom Auftraggeber am 2026-11-17 entschieden, Variante 2 der Vorlage unten).
   - eine Zeile in `GRUENDUNG_JE_GRAD`: Gründungspunkte und ob Seltenes erlaubt ist.
2. **Gründungsurkunde.** Name des Gestüts (zugleich Zwingername), Name des Züchters (freiwillig), Kürzel der Kennzeichen (zwei Buchstaben, Vorschlag aus dem Namen), Wappen aus Feld- und Figurenfarbe und einem von sechs Symbolen, Voreinstellung, Startweg. Das Wappen zeichnet das Programm (kein gemaltes Bild); es steht auf der Urkunde, im Kopf amtlicher Briefe und im Menü. Die Urkunde hängt als Wandstück im Trophäenzimmer (vorhandenes Modell, ein Eintrag in `WANDSTUECKE`). Nicht gebaut: Weltsamen als Feld (der Samen kommt zufällig bzw. aus `?seed=`), Optionen (Assistenzmodus steht im Menü), Banner, Siegel und Rosetten mit dem Wappen in den Räumen (brauchten Bilder).
3. **Startwege.** Ohne Angabe ist der Start **klassisch und Zug für Zug wie vorher** (Langzeit-Probe byte-gleich, Durchspieltest unverändert). Werkstatt und Markt bauen die Gründer aus Entwürfen; ein erstes Ei liegt im Nest, wenn ein Paar derselben Art dabei ist.
4. **Gründerwerkstatt** (ein Paar derselben Art, Weibchen und Männchen). Ausgangspunkt ist der Wildtyp der Art (0 Punkte). Kosten je Allelkopie werden aus Katalog und Häufigkeiten berechnet (`WERKSTATT_KOSTEN`):
   - Merkmale des Aussehens und Körperbaus: `runde(4 · log2(häufigstes / gewähltes))`, reinerbig doppelt; Ideal-Allele +4 je Kopie.
   - Anlagen mit Stufen (Leistung, Wesen, Zucht): `4 · Δ²` je Kopie über dem Wildtyp; Stufen darunter geben 2 je Stufe zurück. Höher, als die Art in der Wildbahn trägt, geht es nicht (Obergrenze etwa Art + 2 Stufen, +28 im Attribut).
   - Erbkrankheiten geben 3, verdeckte Lasten 1 je Kopie zurück; die Rückgabe ist **je Paar auf 20 gedeckelt** (Entwurf: „höchstens +20“).
   - Wählbar ist, was die Art in der Wildbahn trägt; Mutationen und Hybrid-Elemente nie, Ur-Allele (Urschwinge) nur in der Sandbox.
   - Ideal-Allele sind erlaubt, wenn die Punkte reichen; die Regel „nie alle“ aus ADR 0011 gilt hier nicht (Nachtrag dort).
5. **Gründungsmarkt** aus dem Weltsamen: acht junge Erwachsene, abwechselnd Weibchen und Männchen, Zuchttiere mit Ideal-Allelen und ein bis zwei Zertifikaten, Wildfänge ohne; die letzten beiden sind ein kostenloses Wildfang-Paar derselben Art. Zwei oder drei wählen, mindestens ein Weibchen und ein Männchen, im Rahmen der Gründungspunkte. Preis in Gründungspunkten: `0,3 · (Wert − 40)`, nie unter 0. Wert = Ideal-Allele wie in der Werkstatt, Leistungsstufen linear in beide Richtungen, Nachteile als Rückgabe. Der Werkstattpreis passt hier nicht: Ein Wildtier trägt viele seltene, aber wertneutrale Allele und streut nach oben wie unten; ein zufälliges Gründerpaar kostete in der Werkstatt im Median 465 Punkte.
6. **Arten.** In Schwer und Normal nur die verbreiteten Arten (es gilt die Rufschwelle der seltenen, ADR 0017/0029; der Gründungsmarkt ist ein Händler zu Beginn), in der Sandbox alle fünf.
7. **Spielstand:** nur optionale Felder mit festgelegter Bedeutung (Kern-Regel 5), kein Versionssprung: `gestuet.zuechter` (fehlt: keiner), `gestuet.wappen` (fehlt: rot mit goldenem Ei), `gruendung.weg` (fehlt: klassisch), `schwierigkeit` (fehlt: Normal).

## Punktwerte der Voreinstellungen (vom Auftraggeber am 2026-11-17 entschieden)

| Voreinstellung | Gründungspunkte | Arten | Ur-Allele |
|---|---|---|---|
| Schwer | 0 | verbreitete | nein |
| Normal | 25 | verbreitete | nein |
| Sandbox | ohne Grenze | alle | ja |

**Was man sich leisten kann** (Funkendrache; Rückgabe von 20 durch verdeckte Lasten mitgezählt):

- Schwer (0, mit Rückgabe also bis 20): ein Ideal-Allel einmal (Bernstein +13) oder fünf Leistungsstufen; oder Schillern, Kamm und Farbe nach Geschmack.
- Normal (25, mit Rückgabe bis 45): drei Ideal-Kopien (etwa Bernstein in beiden und Streifen einmal) **oder** elf Leistungsstufen (je +7 bzw. +3 im Attribut) – aber kein reinerbiges Lehrmerkmal und keine Spitzenstufe in mehreren Anlagen.
- Ein Paar mit allen sieben Ideal-Allelen reinerbig kostet 372–384 Punkte (Funkendrache 384), dazu alle Leistungsanlagen auf dem Höchsten zusammen 1344 – nur in der Sandbox.

**Messung** (Langzeit-Probe, bindungsorientiert, p ≈ 0,55, 12 Seeds, 5 Jahre; typische Paare aus `werkzeuge/gruenderpaare.ts`; gemessen, als alle Grade noch die Grundwerte spielten – zu Schwer mit den Faktoren siehe unten):

| Start | Dorf-Siegquote Jahre 1–2 | erstes Regional-Podest (Jahr, Median [Spanne], Läufe) | Preisgeld + Ehrung je Jahr (Jahre 3–5) |
|---|---|---|---|
| **klassisch** | **39 %** | **3 [2–4], 12/12** | **4015** |
| Werkstatt Wildtyp (0 Punkte, ohne Rückgabe) | 29 % | 5 [2–5], 9/12 | 3357 |
| Schwer · Schau (1 Ideal-Kopie) | 34 % | 3 [2–5], 11/12 | 3632 |
| Schwer · Leistung (5 Stufen) | 33 % | 4,5 [3–5], 8/12 | 3421 |
| Schwer · Zufall | 28 % | 4 [2–5], 11/12 | 3320 |
| Normal · Schau (3 Ideal-Kopien) | 38 % | 3 [2–3], 12/12 | 3826 |
| Normal · Leistung (11 Stufen) | 46 % | 3 [2–4], 12/12 | 4104 |
| Normal · Zufall | 27 % | 4 [2–5], 9/12 | 3316 |
| zum Vergleich 50 Punkte · Schau / Leistung | 38 % / 48 % | 3 / 3 | 3929 / 4379 |
| zum Vergleich 100 Punkte · Schau / Leistung | 44 % / 49 % | 2,5 / 2 | 4778 / 4131 |
| Sandbox · perfekt (alles Ideal, alle Anlagen oben) | 53 % | 2 [2–2] | 7426 |
| Gründungsmarkt Normal · teuerstes passendes Paar | 54 % | 2 [2–3] | 5518 |
| Gründungsmarkt Schwer · kostenloses Paar | 49 % | 2 [2–3] | 4595 |
| zum Vergleich: klassisch als Wyvern- / Glut-Gestüt | 60 % / 36 % | 2 / 2,5 | 5932 / 3340 |

Begründung: **Normal** liegt mit den beiden gezielten Paaren um den klassischen Start (38–46 % gegen 39 %, Regional-Podest im dritten Jahr wie klassisch, Preisgeld 3826–4104 gegen 4015). **Schwer** liegt spürbar darunter (28–34 %, Regional-Podest ein bis anderthalb Jahre später und nicht in jedem Lauf, Preisgeld 10–17 % weniger), auch wenn man die Rückgabe ausreizt. Wer in der Werkstatt nach Geschmack würfelt („Zufall“: Punkte gehen in Farbe und Form), ist in beiden Voreinstellungen schwächer als klassisch – das ist ehrlich, die Werkstatt belohnt Wissen. Darum der Hinweis „Für dein erstes Spiel genügt der klassische Start.“

**Gründungsmarkt:** Er ist in der Probe stärker als der klassische Start, auch in Schwer. Das liegt an der Art, nicht am Preis: Der Markt bringt Glutdrachen und Wyvern, und ein Wyvern-Gestüt ist schon klassisch viel stärker (60 %). Der simulierte Spieler ist für Funkendrachen geschrieben (Käufe, Zuchtziele). Vorläufig, abzunehmen; Möglichkeiten: in Schwer nur Funkendrachen auf dem Markt, ein Art-Aufschlag im Preis, oder die Arten zuerst untereinander abstimmen.

## Vorlage: Verstellen die Voreinstellungen auch das laufende Spiel? (vom Auftraggeber am 2026-11-17 entschieden: Variante 2)

Bis zur Entscheidung nicht (alle Faktoren 1). Gemessen mit dem **klassischen** Start und Faktoren nur für den Lauf (`langzeit-probe.ts --faktoren …`, 12 Seeds, 6 Jahre, bindungsorientiert, p ≈ 0,55):

| Variante | Faktoren (Startgold / Preise / Gegnerniveau) | Dorf-Siegquote J. 1–2 | Siegquote J. 3–5 | erstes Regional-Podest | Preisgeld + Ehrung je Jahr (J. 3–6) | niedrigster Kontostand J. 1 (Median, Min) |
|---|---|---|---|---|---|---|
| Normal, Sandbox (bis 2026-11-17 alle Grade) | 1 / 1 / 1 | 39 % | 48 % | 3 [2–4] | 4119 | 437 (307) |
| Schwer A | 0,75 / 1,1 / 1,05 | 32 % | 39 % | 3 [2–6] | 3414 | 335 (106) |
| Schwer B („stärkere Gegner, nicht besser geführte“) | 1 / 1 / 1,08 | 26 % | 35 % | 3 [2–5], 9/12 | 3225 | 367 (135) |
| Schwer C (nur Geld) | 0,75 / 1,1 / 1 | 40 % | 47 % | 3 [2–6] | 4132 | 358 (142) |
| Sandbox A (nur Gold) | 2 / 1 / 1 | 40 % | 48 % | 3 [2–6] | 4080 | 371 (250) |
| Sandbox B | 2 / 0,85 / 0,92 | 51 % | 53 % | 2 [2–3] | 5410 | 386 (259) |

Was die Zahlen sagen: Gold und Preise ändern wenig, solange der Spieler vorsichtig wirtschaftet (der simulierte Spieler hält eine Reserve; Schwer C ist praktisch wie heute, nur der Kontostand wird knapper). Was spürbar wirkt, ist das **Gegnerniveau**: +5 % kostet etwa 7 Punkte Siegquote, +8 % etwa 13. Stärkere Gegnerdrachen statt besser geführter (Führungsdeckel bleibt 1) entspricht dem Vorschlag der Vorlage.

**Nachgemessen mit der Tabelle des Spiels** (2026-11-17, nach der Entscheidung; `langzeit-probe.ts --grad schwer` bzw. ohne Angabe, klassischer Start, sonst wie oben): Schwer Dorf-Siegquote J. 1–2 32 %, J. 3–5 39 %, erstes Regional-Podest 3 [2–6], Preisgeld + Ehrung 3414 je Jahr, niedrigster Kontostand J. 1 335 (106), kein Lauf mit Gönner – die Zeile „Schwer A“ ist damit bestätigt, Zahl für Zahl. Normal (ohne Wahl) gibt Zeichen für Zeichen dieselbe Ausgabe wie vor der Änderung (39 %, 4119).

Schwer mit Werkstatt-Gründern und den Faktoren (`--gruendung werkstatt:schwer:schau` bzw. `:leistung`, 12 Seeds, 5 Jahre): Dorf-Siegquote J. 1–2 26 % bzw. 20 % (ohne die Faktoren 34 % bzw. 33 %), erstes Regional-Podest 4 [3–5] in 6/12 bzw. 4,5 [3–5] in 8/12 Läufen, Preisgeld + Ehrung 3007 bzw. 2792 je Jahr; mit den Leistungs-Gründern brauchte ein Lauf von zwölf im ersten Jahr den Gönner. Beides zusammen ist deutlich härter als klassisch Schwer – im Spieltest beobachten ([Beobachtungen](../beobachtungen/spielgefuehl-und-balancing.md)).

Varianten zur Wahl (entschieden: 2):

1. **Nur Gründung (heute):** Die Voreinstellungen sind reine Startpunkte. Schwer heißt „schwächere Gründer“, das Spiel danach ist für alle gleich. Einfach zu erklären; Ranglisten und Vergleiche bleiben ehrlich, sobald die Gründer ausgezüchtet sind.
2. **Schwer verstellt auch das Spiel** (Empfehlung): `schwer: { startgeld: 0.75, preise: 1.1, gegnerNiveau: 1.05, gegnerFuehrung: 1 }` (Schwer A). Mit den schwächeren Gründern zusammen liegt Schwer dann deutlich unter Normal, ohne dass das Geld zur Falle wird (kein Lauf brauchte im ersten Jahr den Gönner). Sandbox bleibt bei 1 / 1 / 1: Sie ist ein Baukasten, kein leichteres Spiel – wer ein perfektes Paar baut, ist ohnehin weit vorn (53 % Dorf-Siegquote, Regional-Podest im zweiten Jahr).
3. **Sandbox auch leichter:** `sandbox: { startgeld: 2, preise: 0.85, gegnerNiveau: 0.92, gegnerFuehrung: 1 }` (Sandbox B) – zum Ausprobieren ohne Druck. Dann trennt sich die Sandbox deutlich vom Spiel.

**Bestenlisten und Ehrlichkeit:** Ein Sandbox-Paar mit allen Ideal-Allelen und Spitzenanlagen hebt den ganzen Verlauf (Preisgeld fast doppelt, Regional-Podest im zweiten Jahr). Wenn es je Bestenlisten, Erfolge oder einen Vergleich zwischen Spielständen gibt, sollte die Voreinstellung daneben stehen (sie steht im Stand und auf der Urkunde) und die Sandbox getrennt zählen. Heute gibt es so etwas nicht; die Jahreswertung vergleicht nur mit den Rivalen im eigenen Spiel.

## Konsequenzen

- Der klassische Start bleibt der Lehrgang. Wer das Spiel kennt, baut sich seinen Anfang; er weiß dabei mehr über seine Gründer als über jedes andere Tier.
- Nicht gebaut (Entwurf): Paare und ein Ei auf dem Markt, 1–3 Gründer in der Werkstatt (es ist genau ein Paar), Vorlagen speichern und als Code teilen, Weltsamen als Feld, die Quelle „Gründung“ im Zuchtnotizbuch (der Spieler kennt den Genotyp seiner entworfenen Gründer; heute zeigt das Spiel ihn wie bei jedem Tier nur über Geräte und Zertifikate), Briefe mit dem Namen des Züchters. Stehen in den [Beobachtungen](../beobachtungen/spielgefuehl-und-balancing.md).
- Werkstatt-Gründer haben den Wildtyp als Grundlage: Ihre Gene sind an allen nicht gewählten Stellen gleich (reinerbig). Die Nachkommen spalten dort nicht auf; das ist ehrlich (so hat man sie bestellt), macht die Zucht aber anfangs eintöniger als mit Wildtieren.

## Nachtrag 2026-11-17: Raster für Farben und Figuren, Siegel des Gestüts

Wunsch des Auftraggebers (2026-11-17): „Können wir den Colorpicker so bauen, dass man aus einem gitter von ca. 20 Farben wählt? Und ich hätte gerne mehr Symbole und im Idealfall zeigt das Siegel auch das gewählte Symbol (dafür bräuchten wir dann vermutlich Siegel für jedes Symbol). Für später: vielleicht kann die Malerin einen Dienst anbieten das Symbol zu ändern.“

1. **Zwanzig Farben, vierundzwanzig Figuren** (Namen vorläufig, abzunehmen). Kennungen und Namen stehen im Kern (`WAPPEN_FARBEN`, `WAPPEN_SYMBOLE`), die Farbwerte nur als Stilvariablen `--wappen-<kennung>`, die Formen der Figuren in `packages/app/src/lib/wappen.ts` (`WAPPEN_FIGUREN`, vollständig über `WappenSymbol`). Die sieben Tinkturen und sechs Figuren der ersten Fassung bleiben Kennungen; die Vorgabe bleibt rot mit goldenem Ei. Keine Figur wiederholt ein Zeichen der Rivalen; die Krone der ersten Fassung bleibt, ihr Siegel ist bewusst eine schlichte offene Krone (Ammerland: Königskrone mit Kugeln und Juwelen).
2. **Wahl:** drei Reiter (Feld, Figur, Symbol) neben einem Raster – Farben in zwei Zeilen (oben die hellen, unten die dunklen Töne einer Familie), Figuren in drei. Pfeiltasten wählen im Raster, das gewählte Feld trägt Rahmen und Häkchen. Die Urkunde wird dadurch nicht höher als mit der alten Wahl (Reiter links, Raster rechts).
3. **Schwacher Kontrast wird nicht verboten:** Liegen Feld und Figur unter einem Kontrastverhältnis von 2, bekommt die Figur von selbst einen Rand (hell, wenn beide dunkel sind, sonst kräftig dunkel), und unter dem Raster steht „Die Figur bekommt einen Rand.“ mit Info-Zeichen. Gleiche Farben für Feld und Figur sperrt weiter `pruefeUrkunde`.
4. **Das Siegel des Gestüts zeigt die Figur.** Gemeint ist das Siegel, mit dem der Spieler seine Gründungsurkunde siegelt (Gründen, Menü, Wandstück im Trophäenzimmer). Urkunden und Bescheide des Verbands und des Festkomitees behalten rot und gold, Briefe der Rivalen ihr Siegel; Briefe schreibt der Spieler keine.
   - **Gemalt je Figur (Variante a), getönt im Programm.** Je Figur ein Wachssiegel in neutralem Silbergrau mit Bändern in Kobaltblau, über `werkzeuge/siegel/siegel.py` (Tabelle `EIGENE`) auf dem lokalen Bildserver; `liefern` trennt Wachs und Bänder und legt sie grau nach `stil/siegel/`. Die App tönt beide mit einem SVG-Filter: Wachs und linkes Band in der Feldfarbe, rechtes Band in der Figurenfarbe; Glanz, Schatten und Tinte bleiben.
   - **Verworfen: leerer Rohling mit Prägung vom Programm (Variante b).** Im Vergleichsbogen (Brief- und Urkundengröße neben rot, gold und den Rivalen) wirkt die gezeichnete Prägung flach und aufgesetzt; gemalt und getönt stehen die eigenen Siegel gleichwertig neben den vorhandenen. Der Preis: Eine neue Figur braucht ein neues Bild (ein Eintrag in `EIGENE`, etwa vier Versuche), und Figur im Wappen und Prägung im Siegel sind sich ähnlich, nicht gleich.
   - **Laden:** je Figur etwa 45 KB, die Bänder einmal etwa 21 KB. Die Dateien liegen nicht bei den Papiertexturen; das Vorladen holt in Stufe 2 nur das Siegel der gewählten Figur.
5. **Spielstand:** neue Aufzählungswerte, kein Versionssprung. Ältere Stände (sieben Tinkturen, sechs Figuren, ohne Wappen) laden unverändert; ein unbekanntes Wappen lädt weiterhin nicht (Test mit den eingefrorenen Ständen).
6. **Für später, nicht gebaut:** ein Dienst der Malerin, das Symbol zu ändern ([Künstler](../systeme/kuenstler.md)). Das Wappen wird überall aus dem Stand gelesen (`urkundeVon`): Urkunde in Menü und Trophäenzimmer, Kopf amtlicher Briefe und Siegel zeigen immer das aktuelle Wappen, auch in alten Briefen. Eine Kern-Aktion „Wappen ändern“ braucht dann die Aktion, die aus `pruefeUrkunde` herausgezogene Prüfung des Wappens (Feld und Figur verschieden) und einen Preis über die Stellwerte; die Wahl (`WappenWahlTeil`) lässt sich wiederverwenden. Ob die Urkunde das alte Wappen behalten soll (dann ein eigenes Feld im Stand), wäre dabei zu entscheiden.

## Nachtrag 2026-11-17: Startgebäude (Spieltest 2, Nr. 9)

Entscheidung des Auftraggebers (Spieltest 2): Zu Spielbeginn stehen nur **Kontor, Stall, Bruthaus und Sonnenwiese**; alles andere wird erst gebaut. Das gilt für alle Startwege (klassisch, Markt, Werkstatt), weil alle über `GEBAEUDE[g].start` gehen.

1. **Was sich ändert:** Nur das Labor stand bisher zusätzlich (Trainingsanlagen und Werkbank standen nie). Es hat jetzt `start: 0`; die Laborkammer kostet **400 Gold** (vorläufig, abzunehmen; so viel wie die Werkbank, weniger als eine Trainingsanlage). Das Trophäenzimmer hängt am Kontor und bleibt.
2. **Ohne Labor** sperrt `pruefeGeraetekauf` Laborgeräte mit „Für … brauchst du erst ein Labor.“ (Code `keinLabor`, vorher wurde der Code aus dem Text abgeleitet); die Schierlampe steht im Bruthaus und geht weiter. Übersicht, Leiste (Taste 4) und Menü zeigen das Labor erst nach dem Bau; der Feinmechaniker sagt „Noch kein Labor gebaut“.
3. **Übersicht:** Der Briefkasten entfällt samt Bildern – Briefe liegen im Kontor auf dem Schreibtisch (Poststapel, schon so). Die Sonnenwiese hat kein Schild mehr; ihr Hotspot bleibt.

**Wirkung** (Langzeit-Probe, 12 Seeds, 6 Jahre, p ≈ 0,55; vorher → nachher):

| Profil | Dorf-Siegquote J. 1–2 | Preisgeld + Ehrung je Jahr (J. 3–6) | niedrigster Kontostand J. 1 (Median, Min) | erster Regional-Start |
|---|---|---|---|---|
| klassisch, bindungsorientiert | 44 % → 40 % | 4133 → 3684 | 366 (250) → 338 (125) | Jahr 3 → Jahr 3 |
| klassisch, zuchtorientiert | 41 % → 41 % | 4617 → 4374 | 332 (59) → 308 (141) | Jahr 3 → Jahr 3 |
| Gründungsmarkt Normal | 58 % → 56 % | 5332 → 5216 | 376 (270) → 299 (257) | Jahr 2 → Jahr 2 |

Den Rückgang beim klassischen Start macht nicht der Preis: Mit einer Laborkammer für 0 bzw. 200 Gold lag das Preisgeld bei 3806 bzw. 3851. Er kommt vom anderen Ablauf (der simulierte Spieler baut erst das Labor, die Geräte kommen später, die Läufe laufen auseinander) und liegt im Rahmen dessen, was zwölf Seeds streuen. Ein Lauf brauchte im fünften Jahr eine Woche den Gönner, keiner im ersten Jahr. Der Durchspieltest nutzt das Labor nur über Vorführstände, die es bauen.

## Nachtrag 2026-12-07: „Schwer“ gestrichen

Der Auftraggeber hat am 2026-12-06 entschieden: „wir streichen schwer“. Es bleiben Normal (`ausgewogen`) und Sandbox; die Aufzählung `Schwierigkeit` hat nur noch diese zwei Werte. Damit entfallen die Gründungspunkte von „Schwer“ und die Variante „Schwer A“ (weniger Startgold, höhere Preise, stärkere Gegner) aus der Vorlage oben. Beide Grade spielen im laufenden Spiel mit den Grundwerten; die Stellgrößen (`SCHWIERIGKEITEN`) bleiben als Ort für einen künftigen Grad. Spielstände mit `schwer` laden still als Normal, statt abgelehnt zu werden (eine Zeile in `deserialisiere`; bis 1.0 dürften sie nach ADR 0038 auch brechen) – abgenommen vom Auftraggeber 2026-12-07; mit dem Kompatibilitäts-Schnitt 1.0 (ADR 0038) entfernen, falls keine solchen Stände mehr zählen.
