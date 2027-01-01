# Grauschwinge-Questlinie: Überarbeitung der Bannstücke & des Gewölbes

Status: **Entschieden vom Auftraggeber (2026-12-12), umgesetzt und abgenommen am 2026-12-14** ([Roadmap-Archiv](../roadmap-archiv.md)) · Stand: 2026-12-12 · Anlass: Rückmeldung des Auftraggebers beim Bergen der Windharfe (2026-12-12) · Baut auf: [ADR 0032](../entscheidungen/0032-abenteuer-fuer-1-0-horn-bannstuecke-szenenbilder.md), [Abenteuer](abenteuer.md), [Abenteuer-Katalog](abenteuer-katalog.md), [Texte und Hilfen](../oberflaeche/texte-und-hilfen.md).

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
    Welt["Welt & andere Abenteuer<br/>(Alltagsszenen, Schatzsuchen, Katalog-Quests)"] -->|"Kalte Relikte 1–5 auch schon<br/>vor Odila auffindbar (ohne Spoiler)"| Relikte["Bannstücke 1–5 bergen:<br/>1. Glocke · 2. Laterne · 3. Windharfe · 4. Handschuh · 5. Namensband"]
    Welt -->|"Rauch über der Einsiedelei"| Zeichen["Odilas Stube<br/>(ihr Gießerzeichen: Dohle über Welle)"]
    Welt -->|"Dohlen im Glockenstuhl"| Sichtung["Die stumme Glocke & der bleiche Drache<br/>(dasselbe Zeichen am Rand)"]
    Zeichen -->|"beides gesehen"| Odila1["Odilas Geschichte der Glocke<br/>(erklärt den Frost des ‚Fahlen‘ & erkennt das Gestüt)"]
    Sichtung -->|"beides gesehen"| Odila1
    Odila1 --> Gewoelbe["Questreihe: Das vergessene Gewölbe<br/>(Ruinen → Eisenbach → Gespräch am eigenen Hof)"]
    Odila1 -->|"Schaltet Weiterverarbeitung &<br/>Werkbank-Rezepte frei"| Loesen["Material-Folgeketten & Werkbank<br/>(Odila, Wiebke, Gerda, Bode, Kreideklippe)"]
    Relikte --> Loesen
    Loesen -->|"Namensband poliert → enthüllt<br/>erstmals den Namen ‚Grauschwinge‘"| Name["Odila & die Reiterregister<br/>(odila-name → 6. Steinei am Wolkenkamm)"]
    Name -->|"Steinei + Meilerasche gelöst →<br/>Odilas Brief nach dem 6. Stück"| Gruft["Finale: Die Ruhe des Fahlen<br/>(ab offenem Gewölbe betretbar → Holzkugel & Epilog)"]
    Gewoelbe -->|"Voraussetzung für Abstieg & Epilog<br/>(früh vor den 6 Stücken wagbar)"| Gruft
```

- **Kein Quest-Automat bei Odila & kein Namens-Spoiler:** Bis das Namensband an der Werkbank blank poliert ist, kennt niemand mehr seinen wahren Namen – überall (auch bei Odila) heißt er nur **„der Fahle“** bzw. **„der letzte Wächter“**. Odila zählt beim Erstgespräch keine Liste fremder Fundorte auf, sondern erklärt das Wesen des Frosts, erkennt die von ihr selbst gegossene **Glocke** und entdeckt in der Chronik das **vergessene Gewölbe** unter dem Gestüt.
- **Bannstücke 1–5 organisch in der Welt (vor Odila bergbar, erst ab Odila lösbar):** Spuren zu Laterne, Windharfe, Handschuh und Namensband kommen aus Alltagsszenen, Schatzsuchen und Katalog-Abenteuern (Handschuh und Namensband sind zu Fuß parallel erreichbar, nicht hinter die Flug-Windharfe gesperrt). Wer eines dieser Stücke vor `odila-stube` findet, birgt ein rätselhaft kaltes Fundstück ohne „Bannstück“-Spoiler; erst `odila-stube` schaltet die Material-Folgeketten und Werkbank-Rezepte frei.
- **Bannstück 6 als krönendes Geheimnis:** Erst das an der Werkbank polierte Namensband legt den Namen **„Grauschwinge“** frei, öffnet `odila-name` und führt über die alten Reiterregister zum letzten Horst am Wolkenkamm (`steinernesEi`).
- **Langsamer Einstieg (Auftraggeber 2026-12-28):** Szenen freier Ausflüge, die ein Gerücht der Questreihe bringen, verlangen `gegendBekannt`: Das Gestüt war schon in einer früheren Jahreszeit dort. So stößt kein erster Ausflug in eine Gegend auf die Reihe und niemand in der ersten Jahreszeit auf den Fahlen. Den Namen „der Fahle“ nennt erst Odila.
- **Zwei Wege zu Odilas Geschichte (Auftraggeber 2026-12-28, [ADR 0065](../entscheidungen/0065-erzaehlwissen-und-graph.md)):** Bei Odila gilt die Reihenfolge ankommen (`odila-pfad`), ihr Zeichen sehen (`odila-zeichen`), Grundlagen (`odila-stube`, erst nach `glocke-sichtung`), Gewölbe und Warnung vor der Gruft (`odila-chronik`). Wer die Glocke schon kennt, erlebt alles an einem Tag; wer Odila zuerst trifft, kommt nach der Glocke wieder. Das Zeichen führt nicht mehr von selbst zu ihr: Das Abenteuerbuch äußert nur eine Vermutung, und wer ihr folgt, trifft auf einen Wegweiser (`bergsee-dohle`, `ruinen-glockenstuhl`).
- **Gewölbe mit Hof-Gespräch & sauberer Finale-Reihenfolge:** *Das vergessene Gewölbe* endet auf dem eigenen Hof (`ziel: 'gestuet'`, verbraucht keinen der 3 besonderen Tage). Die Gruft (`ruheDesFahlen`) setzt das geöffnete Gewölbe voraus, bleibt danach aber weiterhin früh (auch vor dem Lösen aller 6 Stücke) betretbar. Nach dem 6. gelösten Bannstück schickt Odila einen kurzen Aufbruchs-Brief.

---

## 3. Eigene Questreihe: „Das vergessene Gewölbe“

**Zweck:** Ersetzt das bisherige automatische Aufploppen der Gewölbepforte beim allerersten Bannstück (`ausflug.ts`). Macht die Entdeckung der Halle des Wächters zu einem eigenen, denkwürdigen Erlebnis.

- **Auslöser:** Am Ende des ersten Besuchs, in `odila-chronik` (nach den Grundlagen in `odila-stube`), stutzt Odila über den Namen und die Lage deines Gestüts. In ihrer Chronik steht, dass das alte Herrenhaus auf den Grundmauern einer Nebenwarte der Drachenreiter erbaut wurde – mit einem vergessenen Gewölbe unter der Stube, in dem früher sieben Steinsockel standen. → **Gerücht `gewoelbe`**.
- **Ziel-Verlauf:** Ruinen → Wald (Eisenbach) → **eigenes Gestüt** (`ziel: 'gestuet'`, kostet keinen der 3 besonderen Tage; direkt über Abenteuerbuch oder Wandkarte startbar).
- **Was passiert, wenn jemand ein Bannstück vor Abschluss dieser Quest birgt?** Das Stück landet ganz normal in der Truhe des Trophäenzimmers (vor `odila-stube` als rätselhaft kaltes Fundstück ohne „Bannstück“-Spoiler); der Raum `waechterhalle` (und die `waechtertuer` hinter der Vertäfelung) öffnet sich mit dem Abschluss von *Das vergessene Gewölbe*. Bereits geborgene Stücke stehen ab diesem Moment auf ihren Sockeln. Die Gruft des Fahlen (`gruft-abstieg`) verlangt das geöffnete Gewölbe, damit der Epilog in der Wächterhalle nie vor der Entdeckung der Halle spielt.

### Ablauf der Stationen

| Station | Ort & Tag | Inhalt & Wahlen | Drachen-Öffner / Probe | Bildmotiv (3:2) |
|---|---|---|---|---|
| **1. Der alte Grundriss** (`gewoelbe-grundriss`) | Ruinen, Tag 1 | Im verschütteten Archivgewölbe der Burg (oder im Torhaus) liegt die Baurolle der alten Nebenwarte. Man sucht die Stelle, die zum eigenen Herrenhaus passt.<br>• *Staubige Rollen durchsehen* →<br>• *Am Mauerfries das Wappen vergleichen* → | `neugierig`: findet zusätzlich das versteckte Maß für den Wandriegel (Bonus-Bindung + Hinweis auf den Riegelschlüssel) | Halbdunkles Archivgewölbe der Ruine mit steinernen Regalen, vergilbten Baurollen auf einem Tisch, Lichtstrahl durch ein schmales Fenster (`ganz-links` oder `nah-links`) |
| **2. Der Vierkantschlüssel** (`gewoelbe-schluessel`) | Bergsee (oder Wald, Schmiede Eisenbach), Tag 2 | Der alte Wandriegel hinter der Vertäfelung braucht einen schweren Vierkantschlüssel mit Reiterzeichen. **Schmiedin Gerda** (Halterin aus Eisenbach) kann ihn nach dem Grundriss schmieden – doch ihr Blasebalg ist geplatzt, oder der Stahl braucht echte Drachenhitze.<br>• *An Gerdas Esse helfen* (Probe oder sicherer Weg)<br>• *Den Rohling gemeinsam ausglühen* → | **Probe Zielschießen / Odem** (oder `odemKraft >= 35` ohne Probe): gleichmäßige Hitze in Gerdas Esse; sicherer Weg: geduldig mit Handbalg und kurzen Atemstößen (mehr Erschöpfung) | Offene Dorfschmiede in Eisenbach mit glühender Esse, Amboss und Schmiedin Gerda im Lederkittel, rechts freier Vorplatz für den Drachen (`ganz-rechts`) |
| **3. Hinter der Vertäfelung** (`gewoelbe-pforte`) | **Eigenes Gestüt** (`ziel: 'gestuet'`, 0 besondere Tage) | Zurück im Trophäenzimmer: **Stallbursche Jost** hilft beim Abklopfen der dunklen Eichenvertäfelung. Dein Drache spürt den kühlen Luftzug hinter dem dritten Paneel. Mit Gerdas Schlüssel gibt das verborgene Schloss knirschend nach.<br>• *Das Paneel beiseiteschieben* →<br>• *{name} vorangehen lassen* → | `mutig` oder `vorsichtig`: Drache prüft die alte Steintreppe sicher, kein Staubschreck | Ecke des Trophäenzimmers mit zur Seite geschobener dunkler Holzvertäfelung, dahinter eine schmale, bogenförmige Eichentür mit Eisengitter und kalter Steintreppe (`ganz-links`) |
| **4. Die sieben leeren Sockel** (`gewoelbe-halle`) | am selben Tag | Ihr steigt die Stufen hinab in das weite Sandsteingewölbe unter dem Gestüt. Sieben leere Steinsockel umgeben ein großes, unberührtes Mittelpodest. Die Luft ist kühl, aber friedlich.<br>• *Die Wandfackeln entzünden* →<br>• *Odila Nachricht schicken* → | – (stimmungsvoller Abschluss; schaltet `waechterhalle` dauerhaft frei + kurzer Brief von Odila) | Das leere Sandsteingewölbe der Wächterhalle im warmen Schein der ersten Fackel, die sieben leeren Sockel im Vordergrund (`ganz-links`) |

**Belohnung:** Freischaltung der **Halle des Wächters** (`waechterhalle` / `waechtertuer`), kurze Notiz/Brief von Odila („Nun haben seine Erinnerungen einen würdigen Ort“), Bindung & Stimmung.

---

## 4. Die sechs Bannstück-Questlinien im Detail

Jede Bannstück-Linie trennt **Bergung** und **Materialbeschaffung / Lösung** sauber voneinander. Wo eine Rückkehr zu Odila oder ein Gefallen für eine Figur der Welt folgt, entsteht eine eigene, erzählerisch motivierte Station (entweder als späterer Abschnitt derselben Kette oder als eigene kleine Folge-Kette über ein neues Gerücht – siehe Abschnitt 6).

---

### Bannstück 1: Die stumme Glocke (Ruinen → Bergsee)

- **Bedeutung für Grauschwinge:** Die Glocke der Burgkapelle rief einst zum Morgenflug der Drachenreiter. Seit sie stumm und ohne Klöppel hängt, wartet Grauschwinge vergebens auf das Zeichen zum Aufbruch.
- **Einstieg (wie bisher):** Gerücht `glocke` aus `ruinen-dohlen`, `horn-geschenk` oder, wenn man Odila schon kennt, sicher aus `ruinen-glockenstuhl`.
- **Phase 1 – Sichtung & Bergung (überarbeitet):**
  1. `glocke-kapelle` (Ruinen, Tag 1): Glocke entdeckt, Dohlen-Gießerzeichen am Rand (wer in Odilas Stube war, erkennt es).
  2. `glocke-sichtung` (Ruinen, am selben Tag): Grauschwinge auf der Mauer; Flucht; das Zeichen bleibt ein Rätsel (kein Gerücht).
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
- **Einstieg (wie bisher):** Gerücht `windharfe` aus `nebelinseln-lied` oder der Schatzsuche der Nebelkrone.
- **Phase 1 – Steinkreis & Bergung (überarbeitet):**
  1. `steinkreis-nebel` (Nebelinseln, Tag 1): Menhire im Nebel.
  2. `steinkreis-waechter` (Nebelinseln, am selben Tag): **Kampfprobe** gegen den wilden Wyvern (`steinkreis`, Schwierigkeit 42; Alternative: ruhig verharren; Öffner: `mutig`).
  3. `steinkreis-harfe` (Nebelinseln, am selben Tag): **Änderung:** *Keine* unversehrten Messingsaiten im Kästchen am Fuß und *kein* eingeritzter Hinweis auf den Handschuh! Die Harfe ist stumm, die meisten Saiten sind gerissen und von Frost zerfressen. Man birgt `bannstueckWindharfe` und erhält das Gerücht `odilaHarfe` (ohne Odila zu nennen, denn man kennt sie hier vielleicht noch nicht).
- **Phase 2 – Rückkehr zu Odila & neue Messingsaiten (neu, 2–3 Stationen):**
  1. **Die stumme Harfe bei Odila** (`odila-harfe`, Bergsee, Tag 1): Odila streicht behutsam über das Treibholz der Harfe. Sie erzählt, wie das Instrument einst auf der Brüstung der Drachenwarte klang und Grauschwinge in den Schlaf sang.
     - **Saiten-Erklärung (entschieden 2026-12-12, Variante B):** „Einfacher Draht reißt im ersten Frost. Man muss reines Glockenmessing dünn durch ein Zieheisen ziehen.“ Odila kennt als frühere Glockengießerin das Verfahren, hat aber keinen eigenen Zugofen mehr – sie schickt dich per Gerücht zu **Schmiedin Gerda** in Eisenbach (bereits etablierte Halterin), die die Saiten ziehen kann, wenn du ihr einen kleinen Gefallen tust.
     - **Spur zum Handschuh (gleichzeitig hier!):** Während Odila in ihrer Chronik nach der Stimmung der Harfe blättert, stößt sie auf das nächste Kapitel: den **Reiterhandschuh** des letzten Drachenreiters. Sie erklärt, warum er so wichtig ist – Grauschwinge spürte durch dieses Leder jeden sanften Druck der Hand seines Reiters – und wo der Reiter bei einem Wintersturm am Nordufer des Bergsees in eine Spalte stürzte. → **Erst hier entsteht das Gerücht `handschuh`!**
     - *Wahlen:* Nach dem Handschuh fragen → · `neugierig` (Öffner): die alten Saitenmaße in Odilas Skizzenbuch vergleichen →
  2. **Das feine Messing bei Schmiedin Gerda** (`harfe-saiten`, Wald/Eisenbach, Tag 2): **Schmiedin Gerda** prüft Odilas Saitenmaße. Sie zieht gern ein Bündel feiner Messingsaiten mit Stimmwirbeln, wenn dein Drache ihr vorher bei einer fälligen Arbeit hilft (z. B. ein schweres, klemmendes Schleusenrad am Hammerbach lösen oder den Rohling an ihrer Esse gleichmäßig auf Temperatur halten: `staerke >= 46` / `odemKraft >= 38` als Öffner; sicherer Weg mit etwas Erschöpfung gelingt immer).
     - *Ergebnis:* Gegenstand `harfensaiten` („Fein gezogene Messing-Harfensaiten“).
- **Werkbank:** `windharfeStimmen` (braucht `harfensaiten` + Esse mit Drachenodem).
- **Neue Bilder (2):** `odila-harfe` (Odilas Steinstube oder vor ihrer Hütte: Odila betrachtet die bereifte Windharfe neben ihrer aufgeschlagenen Chronik, die schwarze Dohle auf dem Fensterbrett), `harfe-saiten` (Schmiedin Gerda am Drahtzieheisen in Eisenbach mit glänzendem Messingdraht und fertigem Saitenbündel).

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
- **Spur zur Gruft:** Weiterhin durch Odilas frühe Warnung (`odila-chronik`, sodass mutige Spieler früh absteigen und die Warnung spüren können) – und zusätzlich als feierlicher Hinweis in einem kurzen Brief von Odila, sobald **alle sechs Bannstücke gelöst** sind („Die Kälte weicht aus den Mauern der Burg. Jetzt ist die Stunde gekommen.“).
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
| Windharfe | `harfe-saiten` | Schmiedin Gerda am Drahtzieheisen in Eisenbach mit glänzendem Messingdraht | `ganz-rechts` |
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

## 7. Entscheidungen des Auftraggebers (2026-12-12)

Alle offenen Punkte (einschließlich der Vertiefung aus dem **Quest-Review vom 2026-12-12**, umgesetzt in R1–R7, [Roadmap-Archiv](../roadmap-archiv.md)) sind am **2026-12-12** entschieden:

1. **Messingsaiten für die Windharfe:** **Variante B** – Odila schickt einen per Gerücht zu **Schmiedin Gerda** in Eisenbach (Gefallen am Schleusenrad mit `seil` bzw. Stärke-Öffner gegen die gezogenen Messingsaiten).
2. **Umfang & Zeitpunkt:** **Vollständig noch vor 1.0** – eigene Gewölbe-Questreihe, alle sechs Bannstücke mit je eigener Material-Folgekette, Sockel-Hover-Bug, dazu Bereinigung der **3 Alt-Fundbilder** (`handschuh-fund` ohne Zinnkruke, `namensband-fund` ohne Kreidesäckchen, `steinkreis-harfe` mit gerissenen Saiten) und die 6 noch ausstehenden neuen 3:2-Szenenbilder.
3. **Odila als Schlüssel statt Quest-Liste & vorzeitiges Finden:** Stücke 1–5 bekommen organische Spuren in der Welt und in Nachbar-Abenteuern (`kueste-strandgut` / `netzdieb`, `nebelinseln-lied` / `nebelkrone`, `drachenreiter` / `geroellEi`, `wald-vogelsang` / `bienenwachs`) und dürfen schon **vor** `odila-stube` ohne „Bannstück“-Spoiler geborgen werden. Ihre Bedeutung, Material-Folgeketten und Werkbank-Rezepte schalten sich erst durch `odila-stube` frei.
4. **Enthüllung des Namens „Grauschwinge“:** Vor dem Polieren des Namensbands heißt er überall nur „der Fahle“. `odila-name` öffnet sich erst, **nachdem** `namensbandPolieren` an der Werkbank gefertigt wurde, und enthüllt über Odilas Reiterregister das 6. Stück (`steinernesEi`).
5. **Materialketten & Finale-Brief:** Kapitänin Wiebke siedet das Bernstein-Harzöl selbst in Salzhafen (kein Ortsbruch mit Hanne Hollerbusch in Kaltfurt), `laterne-bernstein` erhält die Brandungs-Probe (`brandung`), 1–2 Ketten nutzen Ausrüstung (`seil`), und nach dem 6. gelösten Bannstück schickt Odila einen kurzen Aufbruchs-Brief (aufbewahrbar im Trophäenzimmer).
6. **Hof-Gespräche & Finale-Zugang:** `gewoelbe-pforte` / `gewoelbe-halle` laufen als Gespräch/Szene am eigenen Hof (`ziel: 'gestuet'`, 0 besondere Tage, direkt aus Abenteuerbuch und Wandkarte startbar). Die Gruft (`gruft-abstieg`) verlangt das geöffnete Gewölbe (`gewoelbe-halle`) und bleibt danach weiterhin früh (vor allen 6 gelösten Bannstücken) betretbar.
