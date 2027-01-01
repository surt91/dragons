# Trophäenzimmer

Status: Entwurf · Ideen, noch nicht entschieden, außer wo „entschieden“ steht (Auftraggeber, 2026-11-15); Kern gebaut, Einzelheiten vorläufig ([ADR 0023](../entscheidungen/0023-trophaeenzimmer-im-kern.md)); überarbeitet nach der Rückmeldung vom 2026-11-17 ([ADR 0026](../entscheidungen/0026-trophaeenzimmer-abschnitte-ehrenplaetze.md)) · Getrennt aus [Abenteuer](abenteuer.md) am 2026-11-15 · Verwandt: [Abenteuer](abenteuer.md) (Fundstücke, Besitz der Gegenstände), [Hort](drachenleben.md#hort), [Künstler](kuenstler.md) (Malerin), [Ahnengalerie](drachenleben.md#alter-abschied-und-vermächtnis)

Was ins Trophäenzimmer kommt und wem es gehört, steht unter [Besitz der Gegenstände](abenteuer.md#entschieden). Zeitplan und Umfang für 1.0 stehen in [Abenteuer](abenteuer.md#entschieden) und in der [Roadmap](../roadmap.md).

## Trophäenzimmer als Ort

Bisher ist „Trophäenzimmer“ nur der Name der Ansicht, in der man die Trophäen des Pokalschranks im Kontor auswählt. Mit Vitrine und Truhe wird daraus ein Ort (Wunsch des Auftraggebers, 2026-11-15: Es soll episch wirken).

- **Am Anfang fast leer.** Alles, was dort steht oder hängt, hat man im Spiel bekommen. ~~Leere Haken, Sockel und helle Stellen an der Wand zeigen, dass hier etwas hingehört, ohne zu verraten, was.~~ Ersetzt (Auftraggeber, 2026-11-17): Leere Plätze sind nicht zu sehen – „Es reicht, wenn beim Hovern ein Indikator erscheint.“ Wand, Schrank und Vitrine sehen leer einfach leer aus; freie Plätze zeigen sich beim Zeigen und beim Ziehen.
- **Arten von Plätzen:** der Pokalschrank (Trophäen aus Wettbewerben, zieht aus dem Kontor um; frei angeordnet, siehe [Pokalschrank](#pokalschrank)), die Vitrine (Fundstücke im Raster, frei angeordnet), **Ehrenplätze** (Podeste für jedes Stück, siehe [Ehrenplätze](#ehrenplätze)), die Truhe (was gerade nicht ausgestellt ist) und **Plätze an den Wänden** für Einzelstücke.
- **Wandstücke** sind Einzelstücke mit festem Platz, jedes an seiner Stelle ins Raumbild gemalt (wie die Trophäen im Pokalschrank): Schild und Schwert, ein Drachenhorn, eine Urkunde für einen Wettkampfsieg oder einen Zuchterfolg, ein Dankschreiben des Königs für einen Auftrag. Sie kommen aus allen Teilen des Spiels, nicht nur aus Abenteuern – Meistertitel, Kampf, Zucht (erster eigener Farbschlag, hohe Standardtreue), Aufträge, Schatzsuchen.
- **Gedenktafeln** (entschieden 2026-11-15): An verstorbene Drachen erinnert eine Tafel mit Namen, Bild und ihren größten Erfolgen, kein Körperteil. Ein Drachenhorn oder Ähnliches ist ein Fundstück aus einem Abenteuer (das Horn eines uralten Wilddrachen), kein Andenken an ein eigenes Tier.
- **Erinnerungswand** (entschieden 2026-11-15, alle sechs Arten von Erinnerungen): ein Teil der Wand mit einer festen Zahl von Rahmen; der Spieler entscheidet, was hängt. Damit die Wand nicht jahrelang leer bleibt, nimmt ein Rahmen mehr auf als Gedenktafeln – alles Erinnerungen an Drachen und Gestüt, alles im Spiel erworben, alles aus vorhandenen Daten gezeichnet (Bildnis aus dem Renderer, Rahmen, Schildchen), ohne gemaltes Bild je Stück:
  - **Bildnis eines lebenden Drachen** (Liebling, Champion, Stammtier). Stirbt er, wird daraus von selbst seine Gedenktafel.
    - Hat die [Malerin](kuenstler.md) ein Porträt dieses Drachen gemalt, hängt ihr Gemälde im Rahmen statt des gezeichneten Bildnisses; wie überall bei ihr lässt es sich jederzeit durch das Original ersetzen. Die Wand muss ohne Malerin vollständig funktionieren, denn sie ist ein Zusatz für Spieler mit eigenem Bildserver. Die Erinnerungswand ist zugleich der Ort der dort geplanten Ahnengalerie.
  - **Ein Moment:** ein Bindungsmoment oder eine Ausflugsszene als kleines Bild mit Datum („Der Tag am Bergsee“).
  - **Die erste Schleife:** der erste Sieg des Gestüts, eines Drachen oder in einer Disziplin.
  - **Ein Zuchterfolg:** der erste eigene Farbschlag, eine Ahnentafel der Gründertiere.
  - **Ein Brief:** das Dankschreiben eines Halters oder Gönners.
  - **Das Jahresbild:** das Gestüt am Tag der Ehrung im Winter, eines je Jahr.
  - **Regeln der Wand (entschieden 2026-11-15):**
    - Die Zahl der Rahmen wächst mit den Ausbaustufen des Kontors, wie Vitrine und Pokalschrank.
    - Nur der Spieler hängt auf. Das Spiel schlägt nichts vor und füllt nichts von selbst; die Wand bleibt leer, bis er etwas wählt.
    - Stirbt ein Drache mit Meister- oder Championtitel, entsteht von selbst seine Gedenktafel (sie liegt bereit, aufgehängt wird sie vom Spieler). Jedem anderen verstorbenen Drachen kann der Spieler eine widmen.
    - Alle Rahmen sind gleich groß. Freies Anordnen mit verschiedenen Größen kann später nachgerüstet werden.
    - Ein Moment zeigt den Drachen in passender Pose vor dem Hintergrund des Ausflugsziels, aus vorhandenen Bildern gezeichnet. Die Malerin kann denselben Moment auf Wunsch malen; ihr Bild ersetzt dann das gezeichnete.
    - Ein Klick auf einen Rahmen öffnet eine kleine Karte mit den größten Erfolgen und einem Verweis ins Zuchtbuch.
    - Das Jahresbild entsteht jedes Jahr von selbst und wird aufbewahrt.
    - Was nicht hängt, wird aufbewahrt und lässt sich jederzeit tauschen (Ort: siehe „Zwei Möbel zum Aufbewahren“).
- **Zwei Möbel zum Aufbewahren** (entschieden 2026-11-15), nach Art der Stücke getrennt:
  - Die **Truhe** nimmt Gegenständliches auf: Fundstücke, die nicht in der Vitrine stehen, und Pokale, die nicht im Schrank stehen.
  - Der **Schubladenschrank** (flach, dunkles Holz, unter der Erinnerungswand) nimmt Flaches auf: Bildnisse, Momente, Jahresbilder, Gedenktafeln, Urkunden und Briefe, die nicht hängen. Der Ehrenplatz auf seiner Platte ist in den Ehrenplätzen aufgegangen ([ADR 0026](../entscheidungen/0026-trophaeenzimmer-abschnitte-ehrenplaetze.md)).
  - Die **Truhe steht an der Wand** (Auftraggeber, 2026-11-17), nicht frei im Raum.
- **Der Raum wächst** mit den Ausbaustufen des Kontors (mehr Regalplätze, größere Vitrine, mehr Ehrenplätze). Er darf dabei **anders aussehen und immer epischer werden**, auch mit anderer Tapete; schon die erste Stufe soll eine „Grund-Epicness“ haben; das tiefe Rot gefällt (Auftraggeber, 2026-11-17).
- **Der Raum besteht aus Abschnitten**, die nahtlos aneinander anschließen („kachelbar“, Auftraggeber 2026-11-17), damit später ganze Abschnitte angebaut werden können (siehe [Ideen für später](#ideen-für-später)).
- Die Karte der Gegend hängt nicht hier, sondern im Kontor (entschieden 2026-11-15, siehe [Karte im Kontor](abenteuer.md#karte-im-kontor)).

**Zugang (entschieden 2026-11-15): ein eigener Raum hinter einer Tür.** Im Kontor ist an der bisher freien rechten Wand eine Tür; ein Klick führt in das Trophäenzimmer mit eigenem Raumbild. Das Betreten macht den Raum besonders, und das Bild kann ganz auf Wände, Schrank und Vitrine hin gemalt werden. Verworfen: ein Zimmer im Kontor-Panorama mit einer Wand quer durch das Bild.

## Pokalschrank

Der Pokalschrank wird wie die Vitrine frei eingeräumt (entschieden 2026-11-15); beide nutzen denselben Baustein, ein Raster mit Stücken verschiedener Größe.

- **Größe nach Bedeutung:** Die meisten Trophäen brauchen einen Platz. Große Stücke – Meistertitel ab der Regionalliga, Championtitel aus Meisterschaften ab der Regionalliga (niedrigste Liga der drei, Auftraggeber 2026-12-11) und alles aus der Königlichen Liga (entschieden 2026-11-15; der Meisterpokal der Dorfliga ist klein und je Disziplin eigen, Auftraggeber im Spieltest 2, Nr. 26) – sind zwei Plätze breit und so hoch, dass sie nur ins oberste Fach passen. Die Größe gehört zur Trophäe und steht in ihren Daten.
- **Das oberste Fach ist doppelt so hoch** und nimmt große Pokale auf (entschieden 2026-11-17: „Ich hätte gerne, dass das oberste Regal im Schrank Pokale der Höhe 2 aufnehmen kann.“). Ein großer Pokal passt im Schrank nur dort, sonst auf einen Ehrenplatz.
- **Jeder Pokal hat seine eigene Größe** (entschieden 2026-11-17: „Wenn ein kleiner Pokal oben steht, bleibt er klein. Ein großer Pokal passt nur oben.“). Ein Stück wird überall gleich groß gezeichnet, auch auf einem Ehrenplatz.
- **Wer nicht einräumen mag, muss nicht:** Ohne Wahl des Spielers stehen wie heute die wertvollsten Stücke im Schrank, große oben.
- Stapel gleicher Trophäen bleiben ein Stück.

## Ehrenplätze

„Zusätzlich dürfen aber auch Ehrenplätze existieren. Vielleicht auch mehr bei höheren Stufen“ (Auftraggeber, 2026-11-17).

- Podeste frei im Raum (Abschnitt „Ehrenhalle“); ihre Zahl wächst mit der Kontor-Stufe (vorläufig, `TROPHAEENZIMMER_STUFEN`).
- Auf einem Ehrenplatz darf jedes Stück stehen: jeder Pokal, groß oder klein, und jedes Fundstück, in seiner eigenen Größe. Das Podest hebt hervor, nicht ein größeres Bild.
- Solange der Spieler den Pokalschrank nicht selbst eingeräumt hat, stehen die wertvollsten großen Trophäen von selbst auf den freien Ehrenplätzen.

## Vitrine

Eine Vitrine im Trophäenzimmer für besondere Fundstücke, getrennt von den Regalplätzen der Pokale: Ein Schatz verdrängt keinen Pokal.

- **Seltenheit bestimmt die Größe** (Idee des Auftraggebers): vier Stufen, die in einem Raster verschieden viel Platz brauchen – von einem Feld für das Ungewöhnliche bis zu einem großen Stück für das Sagenhafte (etwa 1×1, 1×2, 2×2, 2×3). So sieht man der Vitrine an, was ein Gestüt erlebt hat.
- **Die Stufe gehört zum Fundstück** und steht in seinen Daten, nicht in der Vitrine.
- **Truhe zum Tauschen** (entschieden 2026-11-15): Der Platz ist begrenzt. Was nicht in die Vitrine passt, liegt in einer Truhe und lässt sich jederzeit gegen ein ausgestelltes Stück tauschen. Nichts geht verloren. Die Truhe ist eine eigene, die bei Vitrine und Pokalschrank steht – nicht die vorhandene Truhe links im Kontor.
- **Die Stufen heißen** ungewöhnlich, selten, kostbar, sagenhaft (entschieden 2026-11-15).
- **Freies Anordnen** (entschieden 2026-11-15): Der Spieler stellt die Stücke selbst ins Raster. Das ist das erste Ziehen und Ablegen im Spiel; es braucht auch einen Weg über die Tastatur (Stück wählen, Feld wählen).
- **Vitrine und Pokalschrank wachsen mit dem Ausbau** (entschieden 2026-11-15). Beide stehen im Kontor – der Pokalschrank heute schon –, also hängt ihre Größe an den Ausbaustufen des Kontors (`GEBAEUDE.kontor`), nicht an einem eigenen Gebäude. Die Regalplätze der Trophäen (`TROPHAEEN.regalPlaetze`) werden dafür ein Wert je Stufe.

## Im Kern festgelegt (vorläufig, abzunehmen)

Der Kern ist gebaut ([ADR 0023](../entscheidungen/0023-trophaeenzimmer-im-kern.md); Funktionen in der [README des Kerns](../../packages/kern/src/spiel/README.md#trophäenzimmer-adr-0023)). Wo der Entwurf etwas offen ließ, gilt bis zur Abnahme:

- **Größen je Kontor-Stufe** stehen in `TROPHAEENZIMMER_STUFEN`: Pokalschrank, Vitrine und Zahl der Rahmen wachsen mit jeder Stufe, nie zurück. Stufe 1 hat im Pokalschrank so viele Plätze wie das Regal im Kontor.
- **Seltenheitsgrößen** als Höhe × Breite gelesen: ungewöhnlich 1×1, selten 1 hoch und 2 breit, kostbar 2×2, sagenhaft 2 hoch und 3 breit (`SELTENHEIT`).
- **Championtitel** (drei gewonnene Meisterschaften eines Drachen, [ADR 0072](../entscheidungen/0072-champion-nach-drei-meisterschaften.md)) sind eine eigene Trophäe (Championpokal). Sie ist groß, wenn alle drei mindestens in der Regionalliga gewonnen wurden; ist eine Dorfmeisterschaft dabei, bleibt sie klein (Auftraggeber, 2026-12-11). Die Herkunft nennt alle drei.
- **Die Urkunde eines Farbschlags** ist flach: kein Stück für Pokalschrank oder Truhe, sondern die Erinnerung „Zuchterfolg“. Jeder anerkannte Farbschlag ist ein Zuchterfolg.
- **Ehrenplätze:** Zahl je Stufe in `TROPHAEENZIMMER_STUFEN` (`ehrenplaetze`); eine Trophäe oder ein Fundstück jeder Größe je Platz. Ist er belegt, muss das Stück erst ins Lager; was die Automatik dort hingestellt hat, weicht. Stufe 3 hat einen Rahmen weniger als vorher (ADR 0026).
- **Neue Fundstücke** stellen sich von selbst in die Vitrine, solange ein Platz groß genug ist, auch wenn der Spieler sie schon eingeräumt hat (Auftraggeber, 2026-12-26); vorhandene Stücke rücken nie, und was in die Truhe gelegt wurde, bleibt dort. Ohne Platz liegen sie in der Truhe. Bannstücke bleiben ausgenommen: Sie stehen in der Halle des Wächters.
- **Neue Trophäen** liegen im Lager. Solange der Spieler den Pokalschrank nicht selbst eingeräumt hat, steht dort automatisch das Wertvollste (auch eine Wahl aus dem bisherigen Regal); danach kommen neue Trophäen in die Truhe.
- **Bildnisse** gibt es von jedem benannten Drachen, der im Gestüt gelebt hat und noch lebt, auch verkauft oder vermittelt. Ein aufgehängtes Bildnis bleibt beim Abschied als Gedenktafel; mit Meister- oder Championtitel liegt die Tafel von selbst bereit, sonst widmet der Spieler sie.
- **Momente:** jeder Bindungsmoment und jeder Ausflug aus dem Lebensbuch. **Erste Schleifen:** der erste Sieg des Gestüts, jedes Drachen und je Disziplin. **Jahresbild:** eines je Jahr, dessen Ehrung vorbei ist.
- **Briefe:** aufhängbar ist heute nur der Halterbrief. Ein aufgehängter Brief wird aufbewahrt und fällt nicht mehr aus dem Poststapel; der Schubladenschrank fasst eine feste Zahl Briefe.
- „Das Spiel schlägt nichts vor“ heißt im Kern: Es gibt eine Liste aller vorhandenen Erinnerungen (`erinnerungen`), aber nichts wird von selbst aufgehängt.
- **Malerin:** Nur der Zustand „gemalt“ ist vorbereitet (für Bildnis und Moment).
- **Wandstücke** (`WANDSTUECKE`, Bedingungen `WandstueckBedingung`): Gründungsurkunde, Urkunde des ersten Meistertitels, Schild und Schwert (erster gewonnener Kampf) und Urkunde für hohe Standardtreue (erster im Gestüt geschlüpfter Drache über der Schwelle in `WANDSTUECKE`, sobald er erwachsen ist), entschieden vom Auftraggeber 2026-12-10. Das Dankschreiben des Königs (erster erfüllter Lieferauftrag) kommt erst mit den Königlichen Aufträgen nach 1.0 (Auftraggeber 2026-12-10). **Zuchterfolg:** der Farbschlag und die Ahnentafel der Gründertiere, verdient mit dem ersten im Gestüt geschlüpften Enkel eines Gründertiers (`ahnentafel`, entschieden 2026-12-10). **Besondere Fundstücke:** bisher nur das Horn eines uralten Wilddrachen (kostbar); eine Szene vergibt es, nicht der Spieler.

## In der App (vorläufig, abzunehmen)

Seit [ADR 0026](../entscheidungen/0026-trophaeenzimmer-abschnitte-ehrenplaetze.md); die Wahlen zur Abnahme stehen in [Drachenleben und Abenteuer](../beobachtungen/drachenleben-und-abenteuer.md#trophäen), die Bilder, die noch fehlen, mit der genauen Bildliste in [Räume und Bilder](../beobachtungen/raeume-und-bilder.md#platzhalter-und-fehlende-bilder).

- **Tür im Kontor** an der rechten Seitenwand des Bauwinkels; „Zurück“ führt ins Kontor. Die Trophäen stehen nur hier: Seit [ADR 0030](../entscheidungen/0030-kontor-arbeitswand-pinnwand-aktenschrank.md) zeigt das Kontor keinen Blick mehr auf den Pokalschrank, an der Stelle des Schranks steht die Arbeitswand (Pinnwand und Aktenschrank).
- **Raum aus vier Abschnitten** (`ABSCHNITTE` in `raeume/daten/trophaeenzimmer.ts`): Eingang (Tür, Pokalschrank), Ehrenhalle (Podeste, darüber das Wandstück), Vitrine, Erinnerungen (Erinnerungswand über dem Schubladenschrank, daneben die Truhe an der Wand). Je Abschnitt und Kontor-Stufe ein eigenes Bild; bis zum Malen Platzhalter-Skizzen. Ein fünfter Abschnitt mit dem Tor zur **Halle des Wächters** kommt dazu, sobald ein Bannstück gefunden ist ([ADR 0032](../entscheidungen/0032-abenteuer-fuer-1-0-horn-bannstuecke-szenenbilder.md#nachtrag-2026-11-29-vollständige-skelettdrachen-quest-und-halle-des-wächters-in-10)); die Halle ist ein eigener Raum mit sieben Sockeln für die Bannstücke und nach dem Finale Grauschwinges Skelett.
- **Ansehen und Umräumen** (Spieltest 2, Nr. 25): Ein Klick auf ein Stück zeigt es groß mit seiner Geschichte – wann, bei welcher Veranstaltung, mit welchem Drachen. Umgestellt wird nur im Modus „Umräumen“ (Schalter im Raum); alles Folgende gilt in diesem Modus.
- **Zeigen:** Ein freier Platz zeigt sich, wenn man auf ihn oder auf sein Möbel zeigt (auch mit dem Tastaturfokus); beim Ziehen und solange ein Stück gewählt ist, zeigen sich alle möglichen Plätze, am Ziel der Umriss des Stücks.
- **Ziehen im Raum** (Maus, Finger, Stift): Stücke aus Schrank, Vitrine und von Ehrenplätzen an einen anderen Platz oder in die Truhe; Erinnerungen von Rahmen zu Rahmen oder auf den Schubladenschrank; aus den Leisten von Truhe und Schubladenschrank in den Raum.
- **Antippen und Antippen:** ein Stück antippen (gewählt, die Leiste der Truhe geht auf), dann einen Platz. Einen freien Platz antippen öffnet die passende Leiste; ein Stück darin antippen stellt es dorthin.
- **Leisten** von Truhe und Schubladenschrank am rechten Rand der Bühne; „Liste“ öffnet das Fenster.
- **Fenster** für Liste und Tastatur: Einräumen (Pokalschrank, Vitrine: Raster mit Truhe; Ziehen mit Zeigerereignissen, Antippen, Tastatur mit Eingabe und Pfeilen; „Von selbst einräumen“ nach Rückfrage), Truhe (Ehrenplätze, aufstellen, Tausch nach Rückfrage), Schubladenschrank (Rahmen wählen, aufhängen, Briefe freigeben, Gedenktafel widmen), Erinnerung groß.
- Der Text eines Moments folgt aus dem Drachen, nicht aus dem Brief: Er bleibt, wenn der Brief aus dem Poststapel fällt.

## Offene Fragen

- ~~**Trophäenzimmer:** welche Wandstücke es gibt und wofür~~ Entschieden 2026-12-10, siehe oben „Wandstücke“; das Drachenhorn hängt als Fundstück an einem Wandplatz.
- ~~**Zuchterfolg:** wann die „Ahnentafel der Gründertiere“ verdient ist.~~ Entschieden 2026-12-10: mit dem ersten Enkel der Gründertiere (siehe oben).
- **Vitrine:** wo die Vitrine im Raumbild steht (Größen siehe oben, vorläufig).
- **Hort oder Trophäenzimmer:** siehe [Abenteuer](abenteuer.md#offene-fragen).

## Ideen für später

Idee des Auftraggebers vom 2026-11-17, in seinen Worten (inzwischen als Quest um Grauschwinge mit der Halle des Wächters gebaut, siehe oben und [Abenteuer](abenteuer.md#zuschnitt-für-10-horn-bannstücke-szenenbilder-adr-0032)):

> „Und als Idee: Ich könnte mir später für die Abenteuer epische Abenteuer vorstellen, bei denen man am Ende bspw. einen bösen Skelettdrachen besiegt (vermutlich in einem langen Quest, wo man erst Hinweise findet, ihn sieht aber flieht, seine Magie schwächt indem man 7 Phylakterien von ihm sammelt, untersucht und zerstört oder anderweitig von ihm trennt, die in anderen Abenteuern zu finden sind – vielleicht trifft man auf einem Abenteuer einen Weisen/Magier, der das erklären kann). Dann könnte man als Belohnung das Trophäenzimmer breiter machen und einen Abschnitt hinzufügen, in dem das Skelett ausgestellt wird. Dafür müsste man den Hintergrund ‚kachelbar‘ machen, sodass solche Anbaue nahtlos anschließen und man später möglicherweise ein weiteres episches Abenteuer mit einem ganzen Trophäenabschnitt hinzufügen kann.“

Angebaut wurde sie als Abschnitt mit Bedingung ([ADR 0026](../entscheidungen/0026-trophaeenzimmer-abschnitte-ehrenplaetze.md)).
