# Grauschwinge-Questlinie: Überarbeitung der Bannstücke & des Gewölbes

Status: **Entwurf, abzunehmen** · Stand: 2026-12-12 · Anlass: Rückmeldung des Auftraggebers beim Bergen der Windharfe (2026-12-12) · Baut auf: [ADR 0032](../entscheidungen/0032-abenteuer-fuer-1-0-horn-bannstuecke-szenenbilder.md), [Abenteuer](abenteuer.md), [Abenteuer-Katalog](abenteuer-katalog.md), [Texte und Hilfen](../oberflaeche/texte-und-hilfen.md).

## 1. Anlass und Gestaltungsprinzipien

Im bisherigen Stand (ADR 0032, Nachtrag 2026-11-29) weisen die sechs Bannstück-Abenteuer und die Entdeckung des alten Gewölbes drei wiederkehrende Schwächen auf:

1. **Zufällige Zutaten direkt neben dem Fund:** Beim Bergen der Windharfe liegen unversehrte Messingsaiten direkt im Kästchen am Fuß. Dasselbe Muster wiederholt sich bei allen sechs Stücken (Glockenspeise löst sich am Heimweg, Laternenkappe an der Laterne, Sattelfett neben dem Handschuh, Polierkreide neben dem Namensband, Herdasche direkt im Horst). Das nimmt dem Lösen an der Werkbank das Gewicht.
2. **Konstruierte Schnitzeljagd-Ritzungen:** Auf der Windharfe ist ein Verweis auf den Handschuh eingeritzt, im Handschuh steckt eine Zeichnung der sieben Eichen, auf dem Namensband steht der Wachgrat, im Horst das Burgtor. Die Kette wirkt mechanisch statt erzählt.
3. **Beiläufiges Freischalten des Gewölbes:** Sobald das allererste Bannstück geborgen wird (egal welches), meldet ein automatischer Brief einfach, der Drache habe hinter der Vertäfelung des Trophäenzimmers das alte Gewölbe entdeckt.

Für die Überarbeitung der gesamten Questlinie gelten fünf verallgemeinerte Leitprinzipien:

1. **Keine Werkbank-Zutat liegt neben dem Bannstück.** Jedes Material zum Lösen hat eine eigene, glaubwürdige Herkunft: Metallurgie bei Odila oder Schmiedin Gerda, Imkerei bei Imker Bode, Küstenharz/Kräuter bei Hanne Hollerbusch oder an den Klippen, reine Schlämmkreide, echte Meilerasche. Oft verlangt das Material einen kleinen Gefallen oder eine eigene Aufgabe.
2. **Spuren kommen von Menschen, Chroniken und Beobachtungen – nie von eingeritzten Wegweisern.** Odila vom Bergsee ist der erzählerische Anker. Wer ein geborgenes Bannstück zu ihr bringt, erfährt, *warum* es Grauschwinge bindet, *wie* es gelöst wird und welche Spur als Nächstes aus ihrer Chronik oder der Erinnerung der Gegend auftaucht.
3. **Jedes Bannstück erzählt ein Kapitel von Grauschwinges Leben.** Der Skelettdrache ist kein Bösewicht, sondern ein Wächter, der nicht Abschied nehmen kann (ADR 0032). Jedes Stück steht für eine Erinnerung an seinen Reiter und seine Pflicht.
4. **Abwechslungsreiche, epische Struktur.** Nicht alle sechs Linien laufen nach demselben Muster ab. Mal steht Odilas Rat *vor* dem Bergen (Glocke), mal folgt nach dem Fund die Rückkehr zu Odila (Windharfe), mal beginnt die Materialbeschaffung bei einem Halter der Welt (Imker Bode, Schmiedin Gerda, Pfarrer Anselm, Kapitänin Wiebke, Hanne Hollerbusch).
5. **Das Gewölbe verdient eine eigene Questreihe.** Es öffnet sich nicht zufällig beim ersten Bannstück, sondern durch eine eigenständige Geschichte, die beim ersten Gespräch mit Odila beginnt.

---

## 2. Gesamtstruktur und Dramaturgie

```mermaid
flowchart TD
    Einstieg["Erste Spuren in der Welt<br/>(Dohlen, Strandgut, Lied, Einsiedelei)"] --> Odila1["Odilas Einsiedelei<br/>(Erstgespräch am Bergsee)"]
    Odila1 --> Gewoelbe["Questreihe: Das vergessene Gewölbe<br/>(schaltet Wächterhalle im Trophäenzimmer frei)"]
    Odila1 --> Ring1["Erste Spur-Welle:<br/>1. Stumme Glocke · 2. Kaltes Licht · 3. Windharfe"]
    Ring1 -->|"Rückkehr zu Odila /<br/>Weltfiguren & Gefallen"| Loesen1["Materialbeschaffung & Werkbank<br/>(Glocke, Laterne, Harfe gelöst)"]
    Ring1 -->|"Odila liest bei Anblick der Harfe<br/>weiter in der Chronik"| Ring2["Tiefe Spur-Welle:<br/>4. Reiterhandschuh → 5. Namensband → 6. Steinei"]
    Ring2 -->|"Gefallen für Halter & Orte<br/>(Bode, Kreideklippen, Köhlerin)"| Loesen2["Materialbeschaffung & Werkbank<br/>(Handschuh, Namensband, Steinei gelöst)"]
    Odila1 -.->|"Frühe Warnung (optional früh wagbar)"| Gruft["Finale: Die Ruhe des Fahlen<br/>(Gruft unter den Ruinen → Holzkugel & Epilog)"]
    Loesen2 --> Gruft
```

- **Welle 1 (offen nebeneinander nach den ersten Hinweisen & Odila):** *Die stumme Glocke* (Ruinen), *Das kalte Licht* (Küste), *Der Wächter am Steinkreis* (Nebelinseln).
- **Welle 2 (erschlossen über Odila und das Fortschreiten der Chronik):** *Der erstarrte Handschuh* (Bergsee), *Der Name im Moos* (Wald), *Das steinerne Ei* (Wolkenkamm).
- **Parallel ab dem ersten Gespräch mit Odila:** *Das vergessene Gewölbe* (schaltet die Pforte im Trophäenzimmer und den Raum `waechterhalle` frei).
- **Finale:** *Die Ruhe des Fahlen* (Ruinen). Wie in C12 entschieden, bleibt die Gruft nach Odilas Warnung früh betretbar (mit klarer Warnung und übermächtigem Grauschwinge), wird aber erst mit den gelösten Bannstücken wirklich bezwingbar und rund.

---

## 3. Eigene Questreihe: „Das vergessene Gewölbe“

**Zweck:** Ersetzt das bisherige automatische Aufploppen der Gewölbepforte beim allerersten Bannstück (`ausflug.ts`). Macht die Entdeckung der Halle des Wächters zu einem eigenen, denkwürdigen Erlebnis.

- **Auslöser:** Beim ersten Besuch in `odila-stube` stutzt Odila über den Namen und die Lage deines Gestüts. In ihrer Chronik steht, dass das alte Herrenhaus auf den Grundmauern einer Nebenwarte der Drachenreiter erbaut wurde – mit einem vergessenen Gewölbe unter der Stube, in dem früher sieben Steinsockel standen. → **Gerücht `gewoelbe`**.
- **Ziel-Verlauf:** Ruinen → Bergsee (oder Wald/Schmiede) → Ruinen/Gestüt (4 Stationen über 2–3 Ausflugstage).
- **Was passiert, wenn jemand ein Bannstück vor Abschluss dieser Quest birgt?** Das Stück landet ganz normal in der Truhe des Trophäenzimmers und lässt sich dort ansehen und an der Werkbank lösen; der Raum `waechterhalle` (und die `waechtertuer` hinter der Vertäfelung) öffnet sich aber erst mit dem Abschluss von *Das vergessene Gewölbe*. Bereits geborgene Stücke stehen ab diesem Moment auf ihren Sockeln.

### Ablauf der Stationen

| Station | Ort & Tag | Inhalt & Wahlen | Drachen-Öffner / Probe | Bildmotiv (3:2) |
|---|---|---|---|---|
| **1. Der alte Grundriss** (`gewoelbe-grundriss`) | Ruinen, Tag 1 | Im verschütteten Archivgewölbe der Burg (oder im Torhaus) liegt die Baurolle der alten Nebenwarte. Man sucht die Stelle, die zum eigenen Herrenhaus passt.<br>• *Staubige Rollen durchsehen* →<br>• *Am Mauerfries das Wappen vergleichen* → | `neugierig`: findet zusätzlich das versteckte Maß für den Wandriegel (Bonus-Bindung + Hinweis auf den Riegelschlüssel) | Halbdunkles Archivgewölbe der Ruine mit steinernen Regalen, vergilbten Baurollen auf einem Tisch, Lichtstrahl durch ein schmales Fenster (`ganz-links` oder `nah-links`) |
| **2. Der Vierkantschlüssel** (`gewoelbe-schluessel`) | Bergsee (oder Wald, Schmiede Eisenbach), Tag 2 | Der alte Wandriegel hinter der Vertäfelung braucht einen schweren Vierkantschlüssel mit Reiterzeichen. **Schmiedin Gerda** (Halterin aus Eisenbach) kann ihn nach dem Grundriss schmieden – doch ihr Blasebalg ist geplatzt, oder der Stahl braucht echte Drachenhitze.<br>• *An Gerdas Esse helfen* (Probe oder sicherer Weg)<br>• *Den Rohling gemeinsam ausglühen* → | **Probe Zielschießen / Odem** (oder `odemKraft >= 35` ohne Probe): gleichmäßige Hitze in Gerdas Esse; sicherer Weg: geduldig mit Handbalg und kurzen Atemstößen (mehr Erschöpfung) | Offene Dorfschmiede in Eisenbach mit glühender Esse, Amboss und Schmiedin Gerda im Lederkittel, rechts freier Vorplatz für den Drachen (`ganz-rechts`) |
| **3. Hinter der Vertäfelung** (`gewoelbe-pforte`) | Ruinen / Gestüt (Ausflugstag 3, startet am eigenen Hof – technisch z. B. Ziel `ruinen` oder eigenes Hof-Ziel, siehe Abschnitt 6), Tag 3 | Zurück im Trophäenzimmer: **Stallbursche Jost** hilft beim Abklopfen der dunklen Eichenvertäfelung. Dein Drache spürt den kühlen Luftzug hinter dem dritten Paneel. Mit Gerdas Schlüssel gibt das verborgene Schloss knirschend nach.<br>• *Das Paneel beiseiteschieben* →<br>• *{name} vorangehen lassen* → | `mutig` oder `vorsichtig`: Drache prüft die alte Steintreppe sicher, kein Staubschreck | Ecke des Trophäenzimmers mit zur Seite geschobener dunkler Holzvertäfelung, dahinter eine schmale, bogenförmige Eichentür mit Eisengitter und kalter Steintreppe (`nah-links` oder `ohne`) |
| **4. Die sieben leeren Sockel** (`gewoelbe-halle`) | am selben Tag | Ihr steigt die Stufen hinab in das weite Sandsteingewölbe unter dem Gestüt. Sieben leere Steinsockel umgeben ein großes, unberührtes Mittelpodest. Die Luft ist kühl, aber friedlich.<br>• *Die Wandfackeln entzünden* →<br>• *Odila Nachricht schicken* → | – (stimmungsvoller Abschluss; schaltet `waechterhalle` dauerhaft frei + kurzer Brief von Odila) | Das leere Sandsteingewölbe der Wächterhalle im warmen Schein der ersten Fackel, die sieben leeren Sockel im Vordergrund (`ganz-links`) |

**Belohnung:** Freischaltung der **Halle des Wächters** (`waechterhalle` / `waechtertuer`), kurze Notiz/Brief von Odila („Nun haben seine Erinnerungen einen würdigen Ort“), Bindung & Stimmung.

---

## 4. Die sechs Bannstück-Questlinien im Detail

Jede Bannstück-Linie trennt **Bergung** und **Materialbeschaffung / Lösung** sauber voneinander. Wo eine Rückkehr zu Odila oder ein Gefallen für eine Figur der Welt folgt, entsteht eine eigene, erzählerisch motivierte Station (entweder als späterer Abschnitt derselben Kette oder als eigene kleine Folge-Kette über ein neues Gerücht – siehe Abschnitt 6).

---

### Bannstück 1: Die stumme Glocke (Ruinen → Bergsee)

- **Bedeutung für Grauschwinge:** Die Glocke der Burgkapelle rief einst zum Morgenflug der Drachenreiter. Seit sie stumm und ohne Klöppel hängt, wartet Grauschwinge vergebens auf das Zeichen zum Aufbruch.
- **Einstieg (wie bisher):** Gerücht `glocke` aus `ruinen-dohlen`, `horn-geschenk` oder `odila-stube`.
- **Phase 1 – Sichtung & Bergung (überarbeitet):**
  1. `glocke-kapelle` (Ruinen, Tag 1): Glocke entdeckt, Dohlen-Gießerzeichen am Rand.
  2. `glocke-sichtung` (Ruinen, am selben Tag): Grauschwinge auf der Mauer; Flucht; Spur zu Odila (`geruecht: 'odila'`).
  3. `glocke-mittag` (Ruinen, Tag 2, `nachStationen: ['odila-stube']`): Mittagsstunde, Reif mit warmem Atem lösen.
  4. `glocke-schlucht` (Ruinen, am selben Tag): **Renn-Probe** (`nebelschlucht`, Schwierigkeit 38; Alternative: sicherer Randpfad; Öffner: `wendigkeit >= 50`).
  5. `glocke-heimweg` (Ruinen, am selben Tag): **Änderung:** Es löst sich *kein* zufälliges Stück Glockenspeise! Man bringt die stumme, klöppellose Glocke heim (`besonderesFundstueck: 'bannstueckGlocke'`) und erhält das Gerücht `glockenklang` („Odila hat diese Glocke einst gegossen – sie weiß, welches Metall ihren Ton zurückbringt.“).
- **Phase 2 – Der neue Klöppel (neu, 2 Stationen am Bergsee, 1 Ausflugstag):**
  1. **Odilas alte Gießhütte** (`glocke-giesshuette`, Bergsee): Du zeigst Odila die Glocke. Sie erkennt ihre eigene Jugend-Arbeit und erzählt, warum die Glocke Grauschwinge hält. Gewöhnliches Eisen würde die Bronze sprengen – es braucht echte **Glockenspeise** (Zinn-Kupfer-Bronze). Ihr letzter Barren liegt in der verschütteten Gießhütte oberhalb des Bergsee-Bachs, die sie seit Jahrzehnten nicht mehr betreten hat.
     - *Wahlen:* Gemeinsam hinaufsteigen → · `staerke >= 45` (Öffner): die verklemmte Eisentür der Gießhütte mühelos aufstemmen →
  2. **Der letzte Barren** (`glocke-barren`, Bergsee, am selben Tag): In der kühlen, verstaubten Gießhütte ruht die alte Lehmform neben einem grünen Bronzebarren – und eine Fuchsfamilie (oder ein verwilderter Steinmarder) hat sich im Vorraum eingerichtet, oder ein morscher Dachbalken droht nachzugeben.
     - *Wahlen:* Vorsichtig abstützen und den Barren bergen → · `vorsichtig` (Öffner): ohne das Nest/den Balken zu stören den Barren hervorziehen →
     - *Ergebnis:* Gegenstand `glockenbronze` (echter Barren aus Odilas Gießhütte) + Odilas Rat, an der Werkbank im Labor mit Drachenodem den Klöppel zu gießen.
- **Werkbank:** `glockenKloeppel` (braucht `glockenbronze` + Esse mit Drachenodem).
- **Neue Bilder (2):** `glocke-giesshuette` (alte Steinhütte mit vermoostem Schornstein am Bergsee-Bach), `glocke-barren` (Innenraum mit Lehmformen, Tiegel und grün schimmerndem Bronzebarren).

---

### Bannstück 2: Die Laterne mit kaltem Licht (Küste → Wald/Küste)

- **Bedeutung für Grauschwinge:** Das Licht des alten Leuchtturms wies Grauschwinge und seinem Reiter nach Sturmflügen über das Nebelmeer den Heimweg. Seit die Laterne nur noch kalt brennt, findet er die Küste im Herzen nicht mehr zurück.
- **Einstieg (wie bisher):** Gerücht `laterne` aus `kueste-strandgut` (Strandgutsammlerin).
- **Phase 1 – Bergung im Leuchtturm (überarbeitet):**
  1. `laterne-klippe` (Küste, Tag 1): Vereister Leuchtturm.
  2. `laterne-turm` (Küste, am selben Tag): Vereiste Turmkammer.
  3. `laterne-licht` (Küste, am selben Tag): **Zielschießen-Probe** (`laterne`, Schwierigkeit 36; Alternative: mitnehmen; Öffner: `odemKraft >= 35`).
  4. `laterne-heimweg` (Küste, am selben Tag): **Änderung:** Es gibt *keine* „lose Laternenkappe“ als Werkbank-Zutat. Das Glas ist frei, doch der Docht ist verglast und normales Lampenöl gefriert sofort im Behälter. Man birgt `bannstueckLaterne` und erhält das Gerücht `harzoel` („Kapitänin Wiebke in Salzhafen kennt die alten See-Laternen – sie weiß, welches Öl selbst bei Sturm und Frost brennt.“).
- **Phase 2 – Das Bernstein-Harzöl (neu, 2 Stationen: Küste → Wald, 2 Tage oder 1 Tag Küste):**
  1. **Bei Kapitänin Wiebke am Kai** (`laterne-wiebke`, Küste, Tag 1): **Kapitänin Wiebke Strand** (Halterin aus Salzhafen) dreht die Laterne in den Händen und erkennt das alte Zeichen der Küstenwache. „Gewöhnliches Öl tut es nicht. Die Reiter brannten **goldenes Kiefernharzöl mit Bernsteinsplittern** – das löscht kein Gischt und kein Frost.“ Hanne Hollerbusch kann es sieden, wenn man ihr frischen **Küstenbernstein** von der gefährlichen Brandungsbank bei Ebbe holt.
     - *Wahlen:* Mit dem Drachen bei Ebbe zur Brandungsbank hinaus → · `art: 'wyvern'` oder `eigenheit: 'wasserratte'` (Öffner): kennt die Strömung und findet rasch die ruhige Bucht →
  2. **Die Bernsteinbank bei Ebbe** (`laterne-bernstein`, Küste, am selben Tag): Zwischen nassen Basaltrippen schimmern goldene Bernsteinstücke im Tang, während die Flut schon zurückdrängt.
     - *Wahlen:* **Renn-/Flugprobe** (`brandung`, Schwierigkeit 38): rasch die größten Stücke vor der Flut einsammeln → · Am oberen Saum sicher suchen (etwas Erschöpfung, gelingt immer) → · `geschwindigkeit >= 52` (Öffner): blitzschnell ohne Probe →
     - *Ergebnis:* Gegenstand `bernsteinoel` (ersetzt `laternenkappe`, von Wiebke/Hanne fertig in ein kleines Fläschchen gesotten oder als Rohbernstein-Harz für die Werkbank) + stimmungsvoller Hinweis auf die Werkbank.
- **Werkbank:** `laterneEntzuenden` (braucht `bernsteinoel` + Esse mit Drachenodem).
- **Neue Bilder (2):** `laterne-wiebke` (Hafensteg in Salzhafen, Kapitänin Wiebke im Ölzeug begutachtet die Laterne), `laterne-bernstein` (nasse Basaltfelsen bei Ebbe mit goldenen Bernsteinsplittern im Tang und heranziehender Brandung).

---

### Bannstück 3: Die Windharfe (Nebelinseln → Bergsee → Schmiede/Odila) *(Kern-Anlass!)*

- **Bedeutung für Grauschwinge:** Auf der windigen Terrasse der Drachenwarte hing die Windharfe. Immer wenn Grauschwinge nach einem langen Flug landete, sang der Wind durch ihre Saiten und beruhigte ihn. Jetzt hängen ihre Saiten zerrissen und bereift.
- **Einstieg (wie bisher):** Gerücht `windharfe` aus `odila-stube` oder `nebelinseln-lied`.
- **Phase 1 – Steinkreis & Bergung (überarbeitet):**
  1. `steinkreis-nebel` (Nebelinseln, Tag 1): Menhire im Nebel.
  2. `steinkreis-waechter` (Nebelinseln, am selben Tag): **Kampfprobe** gegen den wilden Wyvern (`steinkreis`, Schwierigkeit 42; Alternative: ruhig verharren; Öffner: `mutig`).
  3. `steinkreis-harfe` (Nebelinseln, am selben Tag): **Änderung:** *Keine* unversehrten Messingsaiten im Kästchen am Fuß und *kein* eingeritzter Hinweis auf den Handschuh! Die Harfe ist stumm, die meisten Saiten sind gerissen und von Frost zerfressen. Man birgt `bannstueckWindharfe` und erhält das Gerücht `odilaHarfe` („Die Windharfe ist stumm und ihre Saiten sind gerissen. Odila am Bergsee kennt sich mit altem Metall und den Bannstücken aus – ich sollte sie ihr zeigen.“).
- **Phase 2 – Rückkehr zu Odila & neue Messingsaiten (neu, 2–3 Stationen):**
  1. **Die stumme Harfe bei Odila** (`odila-harfe`, Bergsee, Tag 1): Odila streicht behutsam über das Treibholz der Harfe. Sie erzählt, wie das Instrument einst auf der Brüstung der Drachenwarte klang und Grauschwinge in den Schlaf sang.
     - **Saiten-Erklärung:** „Einfacher Draht reißt im ersten Frost. Man muss reines Glockenmessing dünn durch ein Zieheisen ziehen.“ Als frühere Glockengießerin kennt Odila die Kunst – *Entscheidungsoption für den Auftraggeber (siehe Abschnitt 7):*
       - **Variante A (Odila selbst, mit kleiner Aufgabe):** Odila hat ihr altes Drahtzieheisen noch, doch ihr kleiner Schmelzofen ist kalt und ihr fehlt **reines Seemessing** (z. B. ein alter Schiffsbeschlag aus einer Bucht oder von Schmiedin Gerda). Dein Drache hilft ihr beim Anheizen oder holt das reine Messing bei Gerda/an der Küste.
       - **Variante B (Gerücht zu Schmiedin Gerda / Instrumentenbauer):** Odila schickt dich mit einer Skizze zu **Schmiedin Gerda** in Eisenbach (oder einem alten Zithermacher im Wald), der die Saiten zieht, wenn du ihm einen Gefallen tust (z. B. ein schweres Gebälk richten / ein verirrtes Fohlen bzw. Kiste aus einer Klamm holen / die Esse gleichmäßig auf Temperatur halten).
     - **Spur zum Handschuh (gleichzeitig hier!):** Während Odila in ihrer Chronik nach der Stimmung der Harfe blättert, stößt sie auf das nächste Kapitel: den **Reiterhandschuh** des letzten Drachenreiters. Sie erklärt, warum er so wichtig ist – Grauschwinge spürte durch dieses Leder jeden sanften Druck der Hand seines Reiters – und wo der Reiter bei einem Wintersturm am Nordufer des Bergsees in eine Spalte stürzte. → **Erst hier entsteht das Gerücht `handschuh`!**
     - *Wahlen:* Nach dem Handschuh fragen → · `neugierig` (Öffner): die alten Saitenmaße in Odilas Skizzenbuch vergleichen →
  2. **Das feine Messing** (`harfe-saiten`, Bergsee oder Wald/Eisenbach, Tag 2 – je nach gewählter Variante A oder B):
     - *In Variante A (empfohlen, direkt bei Odila mit Metallurgie-Fokus):* Hinter Odilas Hütte steht ihr alter, kleiner Zugofen. Man zieht gemeinsam das glühende Messing durch drei immer feinere Löcher des Zieheisens. **Drachen-Aufgabe:** gleichmäßige, milde Wärme halten, ohne das dünne Messing zu schmelzen (`odemKraft >= 38` oder `gelassen` öffnet eine mühelose Wahl; alternativ eine kurze **Zielschießen-/Wärme-Probe** oder geduldiges Nachheizen mit etwas Erschöpfung).
     - *In Variante B:* Kleiner Gefallen für den Handwerker / Schmiedin Gerda, die im Gegenzug ein Bündel fein gezogener Messingsaiten mit Stimmwirbeln anfertigt.
     - *Ergebnis:* Gegenstand `harfensaiten` („Fein gezogene Messing-Harfensaiten“).
- **Werkbank:** `windharfeStimmen` (braucht `harfensaiten` + Esse mit Drachenodem).
- **Neue Bilder (2):** `odila-harfe` (Odilas Steinstube oder vor ihrer Hütte: Odila betrachtet die bereifte Windharfe neben ihrer aufgeschlagenen Chronik, die schwarze Dohle auf dem Fensterbrett), `harfe-saiten` (kleiner Metallurgie-Zugofen / Drahtzieheisen mit glänzendem Messingdraht, Funken in der kühlen Bergluft).

---

### Bannstück 4: Der Reiterhandschuh (Bergsee → Wald/Imkerei)

- **Bedeutung für Grauschwinge:** Der linke Lederhandschuh seines Reiters, in dem Grauschwinge die Schnauze barg, wenn er Angst oder Frost spürte. Steif gefroren hält er die Erinnerung an den Abschied fest.
- **Einstieg (überarbeitet):** Gerücht `handschuh` kommt **ausschließlich** aus `odila-harfe` (nicht mehr von einer Kerbe in der Harfe).
- **Phase 1 – Bergung in der Kristallspalte (überarbeitet):**
  1. `handschuh-ufer` (Bergsee, Tag 1): Reif am Nordufer.
  2. `handschuh-spalte` (Bergsee, am selben Tag): **Flug-Probe** (`kristallspalte`, Schwierigkeit 38; Alternative: am Sims entlangtasten; Öffner: `wendigkeit >= 50`).
  3. `handschuh-fund` (Bergsee, am selben Tag): **Änderung:** *Keine* Zinnkruke mit Sattelfett daneben und *kein* Zettel mit sieben Eichen im Futter! Der Handschuh ist hart wie Eis; versucht man ihn zu biegen, droht das Leder zu brechen. Man birgt `bannstueckHandschuh` und erhält das Gerücht `bienenwachs` („Für so brüchiges Leder taugt kein gewöhnliches Fett. Imker Bode in Lindenau am Waldrand macht das beste Bienenwachs-Sattelfett der Gegend.“).
- **Phase 2 – Imker Bodes Bienenschwarm (neu, 2 Stationen am Wald, 1 Ausflugstag):**
  1. **Imker Bodes Bienenstand** (`handschuh-bode`, Wald): **Imker Bode** (bereits etablierter Halter aus Lindenau!) mustert den gefrorenen Handschuh. „Bienenwachs und ein Tropfen Lavendelöl machen selbst hundertjähriges Leder wieder weich – aber ich habe gerade alle Hände voll zu tun: Mein stärkstes Volk ist geschwärmt und hängt hoch in einer alten Linde über dem Bach!“
     - *Wahlen:* Dem Imker beim Einfangen helfen → · `gelassen` oder `vorsichtig` (Öffner): dein Drache bleibt so ruhig, dass sich keine einzige Biene schreckt →
  2. **Der Schwarm in der Linde** (`handschuh-schwarm`, Wald, am selben Tag): Hoch im Geäst summt die goldene Schwarmtraube. Mit ruhiger Führung lässt sich der Korb hinaufheben, ohne die Bienen aufzuscheuchen.
     - *Wahlen:* Den Korb sanft auf dem Drachenrücken hinauftragen → · **Flug-/Geschick-Probe** (oder sanfte Wahl ohne Probe, die Zeit und Konzentration kostet; Öffner: `beschaeftigung` / `gelassen` / `wendigkeit >= 48`) →
     - *Ergebnis:* Gegenstand `sattelfett` (Bodes echtes Bienenwachs-Sattelfett). **Spur zum Namensband:** Beim Abschied erwähnt Bode (oder ein Brief von **Pfarrer Anselm**, dem Bode vom Fund erzählt), dass im stillen Teil des Waldes sieben alte Eichen stehen, in denen nie ein Vogel singt – dort habe man einst das **Namensband** des Reiters begraben. → **Gerücht `namensband`!**
- **Werkbank:** `handschuhWaermen` (braucht `sattelfett` + Esse mit Drachenodem).
- **Neue Bilder (2):** `handschuh-bode` (sonniger Bienenstand mit geflochtenen Strohkörben am Waldrand, Imker Bode mit Hut und Raucher), `handschuh-schwarm` (hohe blühende Linde über einem Waldbach mit goldener Bienentraube an einem Ast).

---

### Bannstück 5: Das Namensband mit Messingschild (Wald → Küste → Bergsee)

- **Bedeutung für Grauschwinge:** Das schwere Lederband mit Messingschild, das einst seinen Namen trug. Unter dickem Grünspan ist der Name unleserlich geworden – solange niemand seinen Namen kennt und ausspricht, bleibt er nur „der Fahle“.
- **Einstieg (überarbeitet):** Gerücht `namensband` kommt aus `handschuh-schwarm` (Imker Bode / Hinweis auf den stummen Baumring) – nicht mehr aus einem Zettel im Handschuh.
- **Phase 1 – Unter den sieben Eichen (überarbeitet):**
  1. `namensband-lichtung` (Wald, Tag 1): Der stumme Baumring.
  2. `namensband-wurzel` (Wald, am selben Tag): **Zielschießen-Probe** (`eiche`, Schwierigkeit 40; Alternative: Ranken geduldig lösen; Öffner: `staerke >= 48`).
  3. `namensband-fund` (Wald, am selben Tag): **Änderung:** *Kein* Säckchen Polierkreide daneben und *keine* Ritzung auf der Rückseite! Das Messingschild ist völlig von Grünspan überkrustet; man spürt Buchstaben darunter, kann sie aber nicht lesen. Man birgt `bannstueckNamensband` und erhält das Gerücht `kreideklippe` („Grober Sand würde die Schrift zerkratzen. Nur feine weiße Schlämmkreide von den Kreideklippen an der Küste legt das Messing behutsam frei.“).
- **Phase 2 – Die weiße Ader & der Name (neu, 2 Stationen: Küste → Bergsee, 2 Tage):**
  1. **Die weißen Kreideklippen** (`namensband-kreide`, Küste, Tag 1): An einer steilen, hellen Steilküste schimmert eine reine Ader feinster weißer Kreide hoch über der Gischt. Ein alter Steinmetz (oder man selbst mit dem Drachen) sucht eine Stelle, an der kein Kies die Kreide verunreinigt.
     - *Wahlen:* An der Klippe entlangklettern und reine Kreide lösen → · **Flug-/Windprobe** (`schlucht` oder `brandung`, Schwierigkeit 40) → · `staerke >= 48` oder `praezi­sion >= 48` (Öffner): die reine Ader sauber ausbrechen →
     - *Ergebnis:* Gegenstand `polierkreide` (echte weiße Schlämmkreide von der Küste).
  2. *(Nach dem Polieren an der Werkbank – oder optional direkt nach dem Fund über Odila):* **Der Name in der Chronik** (`odila-name`, Bergsee, `nachStationen: ['namensband-fund']`, idealerweise nachdem `namensbandPolieren` den Namen „Grauschwinge“ freigelegt hat – siehe Abschnitt 6): Du zeigst Odila das blanke Schild mit dem Namen **„Grauschwinge“**. Zum ersten Mal spricht sie seinen vollen Namen laut aus. Gerührt schlägt sie die letzte Seite der Chronik auf: Grauschwinge zog nie eigene Junge groß – hoch auf dem Wachgrat am Wolkenkamm bewahrte er in einem leeren Horst ein **steinernes Ei**, als hätte er auf ein Gelege gewartet, das nie schlüpfte. → **Erst hier entsteht das Gerücht `steinei`!**
     - *Wahlen:* Nach dem Wachgrat fragen → · `fuersorglich` (Eigenheit, Öffner) oder `gelassen`: dein Drache legt den Kopf still auf Odilas Knie →
- **Werkbank:** `namensbandPolieren` (braucht `polierkreide` + Esse mit Drachenodem).
- **Neue Bilder (2):** `namensband-kreide` (strahlend weiße Kreideklippen über blaugrünem Meer mit feiner Kreideader und kreisenden Möwen), `odila-name` (oder Textfassung mit `odila-stube`: Odila hält das blanke Messingschild ins Fensterlicht über der offenen Chronik).

---

### Bannstück 6: Das steinerne Ei (Wolkenkamm → Wald/Wolkenkamm)

- **Bedeutung für Grauschwinge:** Das traurigste aller Bannstücke – ein spiegelglattes Steinei, das er hoch über den Wolken in einem alten Horst hütete, als Symbol für die Zukunft, die ihm nach dem Verlust seines Reiters verwehrt blieb.
- **Einstieg (überarbeitet):** Gerücht `steinei` kommt aus `odila-name` (Odilas letzte Chronikseite) – nicht mehr aus einer Ritzung im Namensband.
- **Phase 1 – Der vereiste Horst (überarbeitet):**
  1. `steinei-grat` (Wolkenkamm, Tag 1): Der Reifgrat.
  2. `steinei-firn` (Wolkenkamm, am selben Tag): **Zielschießen-Probe** (`firn`, Schwierigkeit 42; Alternative: Firn vorsichtig abtragen; Öffner: `odemKraft >= 45`).
  3. `steinei-fund` (Wolkenkamm, am selben Tag): **Änderung:** *Keine* Herdasche direkt im selben Horst und *kein* eingeritztes Burgtor! Das Steinei ist schwer und eisig bis in den Kern; direktes Feuer würde den kalten Stein sprengen. Man birgt `bannstueckSteinei` und erhält das Gerücht `meilerasche` („Direkte Glut würde das gefrorene Steinei zersprengen. Es braucht feine, wärmehaltende Asche aus einem tiefen Kohlenmeiler im Wald.“).
- **Phase 2 – Die Asche des alten Meilers (neu, 2 Stationen am Wald, 1 Ausflugstag):**
  1. **Der rauchende Meiler** (`steinei-meiler`, Wald): Tief im Bergwald raucht ein großer, halbrunder Kohlenmeiler. Ein alter Köhler (Verwandter/Nachfolger der Köhlerin aus der Schatzsuche!) wacht allein darüber, dass der Wind keinen Funken durch die Lehmdecke reißt. „Reine Buchenasche aus dem Herz des Meilers hält Wärme drei Tage lang – wenn du mir hilfst, die Windseite zu sichern, bekommst du einen ganzen Sack voll.“
     - *Wahlen:* Dem Köhler beim Abdichten der Windseite helfen → · `konstitution >= 45` oder `eigenheit: 'beschuetzer'` (Öffner): dein Drache schirmt den Meiler mit den Schwingen gegen die Böen ab →
  2. **Im warmen Aschebett** (`steinei-asche`, Wald, am selben Tag): Der Meiler ist sicher, und der Köhler schaufelt feine, silbergraue, noch milde warme Buchenasche in einen Leinenbeutel. Beim Abschied spricht er von der seltsamen Stille über den Ruinen – als warte dort unten endlich jemand auf Besuch.
     - *Wahlen:* Den Aschebeutel sicher verstauen → · Noch einen Augenblick am warmen Meiler rasten →
     - *Ergebnis:* Gegenstand `glutasche` („Feine Meilerasche“ – Name/Beschreibung entsprechend angepasst).
- **Werkbank:** `steineiWaermen` (braucht `glutasche` + Esse mit Drachenodem).
- **Neue Bilder (2):** `steinei-meiler` (großer, lehmbedeckter Kohlenmeiler auf einer Waldlichtung mit dünnen Rauchfahnen und einem Köhler mit Schaufel), `steinei-asche` (warme, silbergraue Asche in einer hölzernen Schale neben dem ruhigen Meiler im Abendlicht).

---

### Finale: Die Ruhe des Fahlen (Ruinen)

Die bestehende Finalkette (`ruhe-des-fahlen.ts`: `gruft-abstieg` → `gruft-begegnung` mit Grauschwinge-Kampf → `gruft-ruhe` mit Holzkugel → `gruft-epilog` in der Halle des Wächters) bleibt in ihrer starken Struktur erhalten, profitiert aber enorm von zwei Anpassungen:
- **Spur zur Gruft:** Weiterhin durch Odilas frühe Warnung (`odila-pfad`, sodass mutige Spieler früh absteigen und die Warnung spüren können) – und zusätzlich als feierlicher Hinweis in einem kurzen Brief von Odila, sobald **alle sechs Bannstücke gelöst** sind („Die Kälte weicht aus den Mauern der Burg. Jetzt ist die Stunde gekommen.“).
- **Epilog-Voraussetzung:** Falls jemand die Gruft löst, bevor *Das vergessene Gewölbe* abgeschlossen ist, weist `gruft-epilog` entweder darauf hin oder schaltet die Halle spätestens dann mit Odila gemeinsam frei (siehe Abschnitt 7).

---

## 5. Übersicht: Neue Szenenbilder & Proben

### Neue Szenenbilder (3:2, Nano Banana, 1500 × 1000 px WebP)

| Bereich | Schlüssel | Motiv (kurz) | Vorgesehene `SZENENBILD_LAGE` |
|---|---|---|---|
| Gewölbe | `gewoelbe-grundriss` | Halbdunkles Archivgewölbe der Burg mit Baurollen auf Steintisch | `ganz-links` |
| Gewölbe | `gewoelbe-schluessel` | Schmiede in Eisenbach, Schmiedin Gerda an glühender Esse | `ganz-rechts` |
| Gewölbe | `gewoelbe-pforte` | Ecke des Trophäenzimmers mit offener Holzvertäfelung und Eisengitter-Pforte | `nah-links` oder `ohne` |
| Gewölbe | `gewoelbe-halle` | Leere Wächterhalle im ersten Fackelschein, sieben leere Sockel | `ganz-links` |
| Glocke | `glocke-giesshuette` | Verlassene Steinhütte mit vermoostem Schornstein am Bergsee-Bach | `ganz-links` |
| Glocke | `glocke-barren` | Staubige Gießhütte innen, Lehmformen und grüner Bronzebarren | `nah-links` |
| Laterne | `laterne-wiebke` | Hafensteg Salzhafen, Kapitänin Wiebke begutachtet die Laterne | `ganz-rechts` |
| Laterne | `laterne-bernstein` | Nasse Basaltfelsen bei Ebbe, goldener Bernstein im Tang, Brandung | `ganz-links` |
| Windharfe | `odila-harfe` | Odila mit der bereiften Windharfe und aufgeschlagener Chronik | `ohne` oder `nah-rechts` |
| Windharfe | `harfe-saiten` | Kleiner Metallurgie-Zugofen und Drahtzieheisen mit feinem Messingdraht | `ganz-rechts` |
| Handschuh | `handschuh-bode` | Bienenstand mit Strohkörben am Waldrand, Imker Bode mit Raucher | `ganz-rechts` |
| Handschuh | `handschuh-schwarm` | Hohe Linde über Waldbach, goldene Bienentraube am Ast | `ganz-links` |
| Namensband | `namensband-kreide` | Weiße Kreideklippen über dem Meer mit heller Kreideader | `ganz-links` |
| Namensband | `odila-name` | *(optional: eigenes Bild oder Fassung von `odila-stube`)* Odila mit blankem Messingschild | `ohne` |
| Steinei | `steinei-meiler` | Rauchender Kohlenmeiler auf Waldlichtung mit altem Köhler | `ganz-rechts` |
| Steinei | `steinei-asche` | Warme, silbergraue Meilerasche im Abendlicht neben dem Meiler | `ganz-links` |

**Gesamtumfang Bilder:** **15–16 neue 3:2-Szenenbilder** (alle über Nano Banana, freier Vordergrundstreifen gemäß ADR 0032 / H3).

### Proben-Verteilung über die gesamte Questlinie

Alle vier Disziplinen bzw. Abenteuer-Probenarten bleiben ausgewogen vertreten; **jede** Probe behält einen alternativen Weg ohne Probe sowie einen passenden Drachen-Öffner (`oeffnetDurch`):

| Quest | Probe | Kulisse | Disziplin | Alternative & Öffner |
|---|---|---|---|---|
| Das vergessene Gewölbe | Esse gleichmäßig heizen *(optional)* | `laterne` oder neue Kulisse `esse` | Zielschießen (Odem) | Handbalg / `odemKraft >= 35` |
| 1. Stumme Glocke | Durch die Nebelschlucht | `nebelschlucht` | Rennen | Randpfad / `wendigkeit >= 50` |
| 2. Kaltes Licht | Funken an die Laterne + Bernstein vor der Flut | `laterne` + `brandung` | Zielschießen + Rennen | Mitnehmen / oberer Saum / `odemKraft >= 35`, `geschwindigkeit >= 52` |
| 3. Windharfe | Wilder Wyvern am Steinkreis | `steinkreis` | Kampf | Ruhig verharren / `mutig` |
| 4. Reiterhandschuh | Durch die Kristallspalte | `kristallspalte` | Rennen | Am Sims tasten / `wendigkeit >= 50` |
| 5. Namensband | Dornenranken wegbrennen | `eiche` | Zielschießen | Ranken lösen / `staerke >= 48` |
| 6. Steinei | Den Firn schmelzen | `firn` | Zielschießen | Firn abtragen / `odemKraft >= 45` |
| Finale: Gruft | Grauschwinge stellen | `gruft` | Kampf | Fliehen / Skalierung über gelöste Bannstücke |

---

## 6. Technische Einordnung (Kern & App)

Fast die gesamte Überarbeitung lässt sich mit der bestehenden Daten-Architektur (`ABENTEUER`, `GERUECHTE`, `GEGENSTAENDE`, `REZEPTE`) umsetzen. Nur **drei kleine, saubere Erweiterungen** sind nötig:

1. **Freischaltung der Wächterhalle über Quest statt erstem Bannstück:**
   - Bisher: `ausflug.ts` prüft `erstesBannstueckGefunden`, und `trophaeenzimmer.ts` (App) zeigt `waechtertuer`, sobald ein Bannstück in `stand.trophaeenzimmer.fundstuecke` liegt.
   - Neu: Eine Kern-Abfrage `waechterhalleOffen(stand)` prüft `stand.ausfluege.erlebt['gewoelbe-halle']?.abgeschlossen === true` (oder `grauschwingeZurRuhe(stand)` als Fallback). Der automatische Entdeckungsbrief in `ausflug.ts` entfällt.
2. **Voraussetzung „Bannstück gelöst“ für einzelne Stationen (optional, für `odila-name`):**
   - `AusflugVoraussetzung` kennt bisher `{ art: 'bannstuecke', mindestens: n }`, aber nicht „genau dieses Bannstück ist gelöst“. Für `odila-name` (erst nachdem das Namensband an der Werkbank poliert wurde, damit der Name „Grauschwinge“ wirklich lesbar ist!) wäre ein sauberer neuer Zweig `{ art: 'bannstueckGeloest', fundstueck: FundstueckId }` (oder `{ art: 'rezept', rezept: RezeptId }`) sehr elegant und erzwingt per Compiler Vollständigkeit.
   - Alternativ kann man `odila-name` auch über `nachStationen: ['namensband-kreide']` auslösen, wenn der Kern nicht erweitert werden soll.
3. **Aufteilung der Materialbeschaffung (zweite Kette vs. Stationen derselben Kette):**
   - **Empfehlung:** Die Materialbeschaffung jeweils als **eigene kurze Folge-Kette** in `ABENTEUER` anlegen (z. B. `glockenklang`, `harzoel`, `odilaHarfe`, `bienenwachs`, `kreideklippe`, `meilerasche`), die durch das Abschluss-Gerücht der Bergung freigeschaltet wird. Vorteil:
     - Das Abenteuerbuch trennt sauber „Bergung“ (abgeschlossen, mit Fundstück) und „Reparatur/Spur“ (offen am neuen Ziel).
     - „Gerücht nachgehen“ führt direkt ans richtige Ziel (z. B. nach der Windharfe auf den Nebelinseln direkt zum Bergsee zu Odila).
     - Keine langen 6-Stationen-Monolithen mit Ortswechseln, die die Buchseite überfrachten.
   - **Ziel für `gewoelbe-pforte` / `gewoelbe-halle`:** Die Ausflugsziele sind die 6 Gebiete der Karte. Entweder läuft das Öffnen der Pforte als Folgeszene am selben Tag nach der Rückkehr von der Schmiede (`ziel: 'bergsee'` oder `'ruinen'`, „Zurück auf dem Gestüt“), oder das Gestüt bekommt kein eigenes Karten-Ziel, sondern die Station steht auf der Ruinen-Seite des Buchs (so wie `gruft-epilog` heute schon `ziel: 'ruinen'` trägt, obwohl die Szene in der Halle des Wächters spielt!). Das spart jedes Umbauen der Wandkarte.

---

## 7. Offene Entscheidungen für den Auftraggeber

Vor der Umsetzung bitten wir um kurze Rückmeldung zu vier Punkten:

1. **Messingsaiten für die Windharfe (Variante A vs. B):**
   - *Variante A (empfohlen):* Odila zieht die Saiten selbst als frühere Glockengießerin an ihrem alten Zugofen am Bergsee (mit Hilfe deines Drachen an der Hitze).
   - *Variante B:* Odila gibt ein Gerücht zu Schmiedin Gerda (oder einem Instrumentenbauer), für die man erst einen Gefallen erledigt.
2. **Umfang der Materialbeschaffung je Bannstück:**
   - Alle 6 Bannstücke mit je einer eigenen 2-Stationen-Folgekette wie oben entworfen (15–16 neue Szenenbilder), oder für 1.0 erst einmal kleiner starten (z. B. Gewölbe-Quest + Windharfe/Odila) und die übrigen 5 direkt danach?
3. **Zeitpunkt der Umsetzung:**
   - Noch vor 1.0 einbauen oder als erstes großes Inhalts-Update direkt nach 1.0 (mit `version-7.json` / Spielstand-Kompatibilität beachten)?
4. **Spur zur Gruft:**
   - Weiterhin früh betretbar nach dem ersten Gespräch mit Odila (mit Warnung, wie in C12 entschieden), oder erst, wenn mindestens ein / alle Bannstücke gelöst sind?
