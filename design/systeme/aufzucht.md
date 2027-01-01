# Aufzucht: Brut, Futter, Training, Pflege

Status: Entwurf · Überarbeitet nach dem [Konzept-Review](../reviews/2026-11-06-konzept-review.md), der Neuausrichtung auf wenige Drachen ([ADR 0007](../entscheidungen/0007-wenige-drachen-tiefe-bindung.md)) und der [Konzept-Überarbeitung](../reviews/2026-11-11-konzept-ueberarbeitung.md) ([ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md), [ADR 0013](../entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md)) · Verwandte Dokumente: [Genetik](genetik.md), [Attribute](attribute.md), [Drachenleben](drachenleben.md)

## Brut

- **Gelegegröße 1–3 Eier** ([ADR 0007](../entscheidungen/0007-wenige-drachen-tiefe-bindung.md)): Art-Basis Funkendrache 2, Wyvern 2, Glutdrache 1–2, Lindwurm 1; das Gen `CLUTCH` verschiebt um höchstens ±1. Jedes Ei ist ein Ereignis.
- **Zuchtreife ab einem Jahr** (24 Wochen), **Legepause 12 Wochen** nach jedem Gelege (höchstens zwei Gelege pro Jahr und Weibchen). Eine Verpaarung gelingt je nach Fruchtbarkeit nicht immer.
- **Partner:** eigene Tiere, ein eingetragenes Männchen aus dem Zuchtbuch (Rückdeckung) oder ein fremder Deckrüde aus dem Deckkatalog des Verbands, ab dem ersten Jahr ([ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md), [Abgeben und Vermitteln](drachenleben.md#abgeben-und-vermitteln)). Das Gelege liegt immer zu Hause.
- **Zuchttausch** ([ADR 0053](../entscheidungen/0053-zuchttausch-mit-rivalen.md)): Ein Züchter, der das Gestüt schätzt, tauscht einmal im Jahr ein Ei seines Aushängeschilds gegen ein ungebrütetes Ei aus eigener Zucht. Eier desselben Züchters gelten als verwandt. Zahlen in `TAUSCH`.
- **Auswahl am Ei** ([ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md)): Eier müssen nicht ausgebrütet werden. Mit der Schierlampe zeigt jedes vorhandene Gerät seinen Bereich schon im Ei ([Forschung und Wissen](forschung-und-wissen.md#geräte-am-ei)). Der Spieler wählt, welches Ei er selbst ausbrütet. Gelagert werden können Eier höchstens zwei Wochen.
- **Kein Ei wird verworfen:** Jedes Ei, das nicht zu Hause ausgebrütet wird, geht an einen benannten Halter und schlüpft dort. Der Spieler bekommt einen **Schlupfbrief** mit dem Bild des Schlüpflings; das kostet nichts und verlangt keine Pflege. Der Erlös für das abgegebene Ei bleibt wie bisher ([Abgeben und Vermitteln](drachenleben.md#abgeben-und-vermitteln)).
- **Bruttemperatur** (geregelt über die Brutkammer; seit [ADR 0037](../entscheidungen/0037-mechanik-entschlackung-vor-1-0.md) nur zwei Modi, `BRUT.modi`):
  - **Normal**: Geschlecht wie vererbt; **Warm**: kehrt einen Teil der genetischen Männchen zu Weibchen um ([Genetik](genetik.md#geschlecht)),
  - verschiebt zusammen mit dem Brutort die Elementausprägung leicht.
- **Feuchtigkeit und Nistmaterial** beeinflussen die Schlupfrate.
- **Brutort**: Habitate (Vulkanhöhle, Eisgrotte …) prägen das Ei.
- **Eier lesen**: Farbe und Muster der Schale sind eine feste, lernbare Funktion weniger Gene (Element, Melanin, Mustertyp). Erfahrene Spieler lesen Schalen wie echte Züchter; dieses Wissen ersetzt kein Gerät. Mit der **Schierlampe** sieht man ins Ei: Geschlecht, Vitalität und Elementanlage ([Forschung und Wissen](forschung-und-wissen.md)).
- **Brutpflege**: Mütter mit hohem Brutpflege-Instinkt verbessern Schlupfrate und Startwerte. Einen eigenen besonderen Tag „Brutpflege“ für den Spieler gibt es nicht mehr ([ADR 0037](../entscheidungen/0037-mechanik-entschlackung-vor-1-0.md)).
- **Schlupf und Namensgebung**: Jeder Schlupf ist eine kleine Szene im Bruthaus, danach benennt der Spieler den Drachen. Das Lebensbuch beginnt.

## Kinderstube

Entschieden in [ADR 0012](../entscheidungen/0012-jedes-ei-erzaehlt.md). Startwerte im Langzeit-Slice:

- Ein Jungtier wächst in der Kinderstube beim Bruthaus auf, ohne eine Box zu belegen: vom Schlupf bis zum Erwachsenwerden nach zwölf Wochen.
- Die Kinderstube hat einen Platz, mit der dritten Stufe des Bruthauses zwei. Mehr nicht, denn ein aufgezogenes Tier ist ein Vielfaches eines Eis wert.
- Wird das Jungtier erwachsen, hält das Spiel an und verlangt die Entscheidung:

  | Wahl | Folge |
  |---|---|
  | behalten | braucht eine Box im Stall |
  | an einen Halter vermitteln | etwa 80 % des Händlerpreises und Ruf +1; das Tier bleibt als Nachzucht sichtbar und lässt sich ins Zuchtbuch eintragen |
  | beim Händler verkaufen | voller Preis; das Tier verschwindet aus der Linie |

- Der Spieler entscheidet also über ein Tier, das er kennt. Die Kinderstube ist ein Angebot: Eier lassen sich weiter direkt abgeben.

## Lebensphasen

| Phase | Dauer (Entwurf) | Schwerpunkt |
|---|---|---|
| Ei | eine Jahreszeit (`BRUT.modi`) | Brutbedingungen, Brutpflege |
| Schlüpfling | 2 Wochen | Ernährung legt den Grundstein für die Endgröße; Bindung wächst am schnellsten |
| Jungdrache | 4 Wochen | kritisches Wachstumsfenster, erstes Training, Eigenheiten bilden sich |
| Halbstarker | 6 Wochen | Hauptphase des Trainings; Jugendwettbewerbe zurückgestellt (ADR 0022) |
| Adult: Blüte | bis zum Ende des Leistungsplateaus (`LEBEN.plateauBisJahre`) | Wettbewerbe, Ausflüge, Zucht ab einem Jahr |
| Adult: Veteran | ab `LEBEN.veteranAbJahre` | körperlich langsam schwächer, Erfahrung hoch; Veteranenklassen zurückgestellt (ADR 0022) |
| Alt | ab 20–32 Jahren (`LIFE`) | Ruhestand auf der Sonnenwiese, Mentor; Abschied mit etwa 28–44 Jahren |

Recheneinheit ist die Spielwoche, ein Spieljahr hat 24 Wochen. Der Spieler beendet aber nicht jede Woche einzeln, sondern lässt die Zeit mit „Weiter“ bis zum nächsten Halt laufen ([ADR 0013](../entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md), [Kalender](wirtschaft-und-progression.md#zeit-und-kalender)). Ein Drache ist nach etwa 14 Wochen erwachsen (zwölf Wochen nach dem Schlupf) und nach einem Jahr zuchtreif. Die Jugend bleibt kurz und dicht, das Erwachsenenleben ist lang ([ADR 0007](../entscheidungen/0007-wenige-drachen-tiefe-bindung.md)).

- **Ziel:** Ein Drache begleitet den Spieler über viele Spielstunden; die Gründer gehen etwa zur Mitte einer Partie in den Ruhestand. Die Lebensdauer in Spieljahren bleibt vorerst unverändert. Wie viele echte Stunden ein Drachenleben dauert, wird nach dem Umbau auf ADR 0013 gemessen ([offene Fragen](../offene-fragen.md)).
- Eine Generation dauert etwa ein Spieljahr. Mit „Weiter“ wird ein Spieljahr in echter Zeit kürzer als die bisher geschätzten 45–75 Minuten; gemessen ist das noch nicht.
- Den frühen Puzzle-Einstieg trägt das **intermediäre Lehrgen**: Beide Gründer sind an einem gut sichtbaren Merkmal mischerbig, der Nachwuchs spaltet 1 : 2 : 1 auf, und jedes Ei ist informativ. Albino bleibt die zweite Lektion; schon das erste Ei der Gründer kann ein Albino sein ([Spielstart](spielstart.md#1--klassischer-start-lehrgang)).
- Dazu kommen die Schlupfbriefe: Auch Eier, die bei Haltern schlüpfen, zeigen dem Spieler ihr Ergebnis.
- Die genauen Werte werden im Prototyp ausbalanciert.

## Futter

### Modell

Jedes Futter liefert einen **Nährstoffvektor**: Protein, Fett, Mineralien, Vitamine/Pigmente, Elementarstoff. Jede Art hat je Lebensphase einen **Bedarfsvektor**. Die Abweichung entscheidet:

- **Bedarf gedeckt** → volles Wachstum, die Ausprägung kann ihr Potenzial erreichen.
- **Mangel** → Wachstum gebremst; im kritischen Fenster bleibt die Endgröße dauerhaft kleiner.
- **Überschuss** → Gewicht ↑ (Masse ↑, Geschwindigkeit ↓); zu viel Elementarstoff führt zu Verdauungsproblemen.

### Futtersorten (Entwurf)

| Futter | Wirkung | Besonderheit |
|---|---|---|
| Hammel, Wild | Protein → Muskeln, Stärke | Standardfutter, saisonal günstig |
| Fisch | Fett → Ausdauer, Schuppenglanz | Leibspeise der Gezeitendrachen |
| Kohle, Schwefel | Elementarstoff Feuer → Odem | anderen Arten liegt es schwer im Magen |
| Eisblüten | Elementarstoff Eis | nur im Winter frisch |
| Erze, Kristalle | Mineralien → Schuppenhärte | färben leicht ein (Kupfer → Grünschimmer) |
| Beeren, Blüten | Pigmente → Farbintensität | wie Karotinoide beim Flamingo |
| Kräuter | Konstitution, Gemüt | Beruhigungskraut vor der Schau |
| Raritäten (Mondmoos, Sternenstaub) | Spezialeffekte | teuer, selten, evtl. leicht erhöhte Mutationsrate |

### Vorlieben

Jeder Drache hat ein Lieblingsfutter und Abneigungen. Das Lieblingsfutter hebt Stimmung und Bindung. Vorlieben sind teilweise erblich.

### Eigene Futterproduktion (später)

Schafweide, Fischteich, Kräutergarten, Kristallmine – als Nebenökonomie im [Gestüt-Ausbau](wirtschaft-und-progression.md#gestüt-ausbau).

## Training

- Trainingsanlagen pro Disziplin auf dem Trainingsplatz ([ADR 0022](../entscheidungen/0022-trainingsplatz-und-meistertechniken.md)): Präsentationsring, Flugparcours (Flug- und Bodenrennen), Schießstand; der Kampfring kommt mit dem Kampf, das Schwimmbecken mit einer Schwimm-Disziplin. Stufe 1 beschleunigt das Training der Disziplin mäßig, Stufe 2 spürbar mehr ([ADR 0037](../entscheidungen/0037-mechanik-entschlackung-vor-1-0.md), `TRAININGSANLAGE.trainingsFaktor`) und erlaubt Lehraufträge für die Meistertechnik. Das Potenzial setzen weiter die Gene. Ohne Anlage trainiert ein Drache die Disziplin nicht (ADR 0039). An einer gebauten Anlage gibt es Übungsläufe des Minispiels, ohne Lohn.
- Training hebt die Ausprägung **bis zum Potenzial**; je näher am Potenzial, desto langsamer.
- Intelligenz bestimmt die Lernrate.
- **Übertraining** → Erschöpfung, Verletzungsrisiko, Stimmung ↓.
  - Das Personal trainiert nach der Wahl im Fenster „Training“ und legt von selbst Ruhewochen ein, bevor ein Drache erschöpft wäre (Spieltest 2026-11-13). Überanstrengen kann ihn nur der Spieler selbst: durch eigenes Training, Technik-Tage und Ausflüge.
- Techniken (Kampfmanöver, Flugfiguren, Posen) lernt ein Drache an besonderen Tagen durch Üben (ein **Mentor**, ein Ruheständler, der sie beherrscht, verkürzt das) oder als Meistertechnik von seinem **Coach** (Lehrauftrag über eine Jahreszeit, [ADR 0022](../entscheidungen/0022-trainingsplatz-und-meistertechniken.md)); bis zu 4 aktive ([Laufbahn](drachenleben.md#laufbahn-und-erfahrung)).
- **So wirkt das Training (Stand 2026-12-04, [ADR 0039](../entscheidungen/0039-training-getrennt-vom-futter.md)):** Die Disziplin steht am Drachen (`Drache.training`), nicht im Futterplan; ab Werk trainiert kein Drache. Eine Disziplin ist erst wählbar, wenn ihre Anlage steht (`anlagenGrund`). Gewählt wird sie im Fenster „Training“ (Trainingstafel am Trainingsplatz, Pinnwand, Menü, Anlagen, Seite „Laufbahn“). Das Personal trainiert jede Woche im Wochenlauf (`entwickleDrache`); ein Coach ist nicht nötig. Beschleunigt wird es durch den besten Coach der Disziplin (auch den Stallburschen, je Stufe), die Ausbaustufe der Anlage, Eigenheiten, Mentoren für Junge und die Talentspäherin. Kein Training gibt es für Schlüpflinge, Ruheständler, Drachen unterwegs oder in Schonung und in Ruhewochen vor zu großer Erschöpfung (`istRuhewoche`); Jungdrachen und alte Drachen lernen halb so schnell. Training hebt die Attribute der Disziplin von der Reife (70 % des Potenzials) bis zum Potenzial und braucht mehr Eiweiß und Fett; ohne Training sinken sie langsam auf 70 % zurück. Der Lehrauftrag ist davon getrennt: Er lehrt eine Meistertechnik, kein Attribut. „Selbst trainieren“ gibt es seit ADR 0037 nicht mehr.

## Pläne und persönliche Zuwendung

- **Futterplan und Training** je Drache laufen automatisch weiter: Das Personal (bzw. am Anfang der Stallbursche) führt sie aus. Im Stall sieht man den Futterplan im Trog ([Raumansichten](../oberflaeche/raumansichten.md#raumkatalog)).
- **Persönliche Zuwendung je Jahreszeit** kommt obendrauf ([ADR 0013](../entscheidungen/0013-zeit-im-fluss-saisonkalender-und-halte.md), [Drachenleben](drachenleben.md#zuwendung-je-jahreszeit)):
  - ein Vorhaben, das jede Woche wirkt ([ADR 0062](../entscheidungen/0062-vorhaben-der-jahreszeit.md)); trainiert wird in der Disziplin, die im Fenster „Training“ gewählt ist ([ADR 0039](../entscheidungen/0039-training-getrennt-vom-futter.md))
  - drei besondere Tage: Ausflug, Technik üben
- Ein **gebündelter Brief** fasst zusammen, was seit dem letzten Halt passiert ist: Schlupf, Phasenwechsel, Krankheit, Richterwechsel, Unwetter, Marktbewegungen und kleine Geschichten der Drachen.

## Pflege

- **Bindung** wächst durch Füttern, Pflege und gemeinsame Zeit. Sie ist nicht genetisch, hat Stufen und wirkt im Wettbewerb ([Drachenleben](drachenleben.md#bindung)).
- **Stimmung**: Futter, Hort, Zuwendung, Gesellschaft, Wetter; sichtbar an Pose und Animation im Stall.
- **Gesundheit**: Krankheiten, Parasiten, Verletzungen; die Tierärztin heilt und beugt vor. Kein Tod durch Krankheit ([Drachenleben](drachenleben.md#gesundheit)).
- **Pflege**: Schuppen polieren und Krallen pflegen übernimmt das Personal (Glanz und Präsentation); mehr davon bringen Vorhaben wie die „Große Schau“. Den besonderen Tag „Schauvorbereitung“ gibt es nicht mehr ([ADR 0037](../entscheidungen/0037-mechanik-entschlackung-vor-1-0.md)).

## Alter und Ruhestand

Siehe [Drachenleben](drachenleben.md#alter-abschied-und-vermächtnis): Veteranen bleiben durch Erfahrung konkurrenzfähig. Auch die Schau altert: Glanz und Kondition lassen im Alter nach ([ADR 0011](../entscheidungen/0011-zucht-mit-ertrag.md)). Alte Drachen gehen auf die Sonnenwiese und werden Mentoren. Am Ende eines langen Lebens nehmen sie würdevoll Abschied und bekommen ein Porträt in der Ahnengalerie.
