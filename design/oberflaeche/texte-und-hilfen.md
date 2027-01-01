# Texte und Hilfen

Status: Entwurf · Grundsatzentscheidung: [ADR 0016](../entscheidungen/0016-kurze-texte-erklaerungen-bei-bedarf.md) · Verwandte Dokumente: [Raumansichten](raumansichten.md), [Forschung und Wissen](../systeme/forschung-und-wissen.md)

Anlass ist die Rückmeldung des Auftraggebers vom 2026-11-11: Die Texte sind oft lang und kompliziert bis unverständlich, und Erklärungen stehen dauerhaft im Bild.

## Leitbild

Der Bildschirm sagt, was ist und was man tun kann. Warum etwas so ist, erfährt man, wenn man danach fragt.

## Fünf Arten von Text

| Art | Aufgabe | Regel | Beispiel |
|---|---|---|---|
| Beschriftung | benennt eine Sache: Überschrift, Feld, Reiter | höchstens drei Wörter | „Deine Anmeldungen“ |
| Handlung | Knopf oder anklickbare Stelle | höchstens drei Wörter, sagt was passiert | „Selbst führen“ |
| Zustand | sagt, was gerade gilt | ein Satz, höchstens zwölf Wörter | „Noch 2 besondere Tage.“ |
| Erklärung | sagt, warum oder wie | nie dauerhaft sichtbar, nur hinter dem Info-Zeichen; höchstens drei kurze Sätze | siehe unten |
| Erzählung | Briefe und Szenen | darf erzählen; Briefe höchstens etwa 60 Wörter, Szenen etwa 80; keine Regeln im Brief | Schlupfbrief |

Hat ein Brief eine Folge für das Spiel, steht sie als eigene kurze Zeile unter dem Brief („Ruf +1“), nicht im Brieftext.

## Sprachregeln

- Kurze Hauptsätze mit höchstens 15 Wörtern. Ein Gedanke je Satz.
- Anrede: In der Oberfläche immer „du“. Briefe reden nach ihrem Ton an, siehe [Ton der Briefe](#ton-der-briefe).
- Aktiv, Gegenwart.
- Ein Wort je Sache (siehe [feste Begriffe](#feste-begriffe)). Ein Begriff des Spiels steht nie ohne Info-Zeichen in seiner Nähe.
- Keine Klammern, keine Schachtelsätze, keine Aufzählung im Fließtext.
- **Leicht verständlich, auch für jüngere Spieler:** einfache, klare Alltagswörter statt veralteter Fremdwörter oder Behördendeutsch, besonders bei bodenständigen Figuren. Gedankenstriche (`–`) und komplexerer Satzbau bleiben wenigen ausgewählten Figuren vorbehalten (etwa Gräfin Adelheid, Dr. Ottilie, Odila, Verband und Hofmarschallamt); alle anderen sprechen in kurzen, klaren Sätzen mit Punkt und Komma.
- **Altmodisch nur mit Absicht** (Auftraggeber, 2027-01-01): „bevor“ statt „ehe“, „liegt“ statt „ruht“, „brauchst du“ statt „braucht es“. Feierlich klingen dürfen nur Verband, Hofmarschallamt, Urkunden, Gräfin Adelheid, Gräfin Hildegard, Odila und Dr. Ottilie. „Odem“, „Blessur“, „Esse“ und „Handgeld“ sind Begriffe des Spiels und bleiben.
- Zahlen nur, wenn der Spieler damit entscheidet.
- Ein gesperrter Knopf nennt in einem Satz, was fehlt: „Kein freies Nest.“ Der Satz erscheint als Zettel, sobald man über den Knopf fährt, damit gesperrte Knöpfe in der Reihe stehen bleiben (Auftraggeber, 2026-12-11).
- Die Statuszeile bleibt kurz: Sie sagt, was ein Klick tut.

## Ton der Briefe

Entscheidung des Auftraggebers vom 2026-11-13: Sehr offizielle Briefe siezen und sind gehoben formuliert. Alltägliche Post duzt. In Briefen steht nie Umgangssprache.

- **Amtlich:** Sie, gehoben und förmlich, ganze Sätze. Höflichkeitsformen stehen groß: Sie, Ihr, Ihnen. Der Ton darf feierlich und etwas altmodisch klingen, bleibt aber verständlich.
- **Alltag:** du, schlicht und freundlich, kurze Sätze. Auch Halter schreiben gepflegt.
- **Nie:** Umgangssprache wie „super“, „toll“, „okay“ oder „kriegen“. Keine Ketten von Ausrufezeichen.
- Die Zeilen unter dem Brief („Ruf +1“) sind Zustände ohne Anrede. Sie bleiben in beiden Tönen gleich.

Briefe klingen wie Briefe (Spieltest 2, Nr. 15): Sie erzählen und schließen mit Gruß und Unterschrift. Bedienhinweise („Drücke auf ‚Weiter‘“) und Regeln stehen nie darin; was ein Brief für das Spiel bedeutet, steht in den Zeilen darunter, Erklärungen hinter dem Info-Zeichen.

Das Abenteuerbuch spricht mit der Stimme seines Autors (Spieltest 2, Nr. 16): Er schreibt seine Vermutungen hinein („Ich denke, hier gibt es noch mehr zu entdecken.“), keine Spielhinweise. Siehe [ADR 0032, Nachtrag](../entscheidungen/0032-abenteuer-fuer-1-0-horn-bannstuecke-szenenbilder.md).

Der Ton hängt an der Briefart. Er steht an einer Stelle im Kern (`BRIEF_TON` in `packages/kern/src/spiel/daten/post.ts`).

| Briefart | Absender | Ton | Grund |
|---|---|---|---|
| Urkunde | Festkomitee, Verband | amtlich | Sieg oder anerkannter Farbschlag wird beurkundet. |
| Ehrung | Verband | amtlich | Ehrung der Jahreswertung. |
| Bescheid des Verbands | Verband | amtlich | Eintragung, Jahresbeitrag, abgelehnter Farbschlag. |
| Einladung | Festkomitee | Alltag | Einladung zum Fest, herzlich statt förmlich. |
| Schlupfbrief, Erfolg, Abschied | Halter | Alltag | Persönliche Post. |
| Bericht, Abschied, Willkommen | Stallbursche Jost | Alltag | Er gehört zum Hof. |
| Besuch | Züchter, Dorfkinder | Alltag | Ein Gast kündigt sich persönlich an. |
| Bindungsmoment | Aus dem Lebensbuch | Alltag | Eine nahe, persönliche Szene. |
| Von unterwegs, Rückkehr | Kundschafterin Merle | Alltag | Sie begleitet den Drachen auf der Expedition und erzählt; Funde stehen in den Folgen. |

Beispiel amtlich:

> Der Verband beglückwünscht Sie zum Nachwuchs. Das Männchen von Goldfang und Rauchglanz ist unter dem Kennzeichen AS-61 im Zuchtbuch eingetragen.
>
> Den Namen des Tieres erwarten wir mit Interesse.
>
> Mit vorzüglicher Hochachtung\
> Verband der Drachenzüchter

Beispiel Alltag:

> Aus dem Ei von Goldfang und Rauchglanz ist ein Weibchen geschlüpft! Ich nenne sie Mooswind, mit deinem Zwingernamen also Mooswind vom Aschenhorst. Ein Bild liegt bei.
>
> Herzliche Grüße aus Eisenbach\
> Schmiedin Gerda

## Figurenstimmen

Alle wiederkehrenden Figuren sprechen in einer klaren, wiedererkennbaren Stimme – in der Oberfläche und in Alltagsbriefen im „du“-Ton (ohne „Ihrzen“), nur der Verband und amtliche Urkunden siezen gehoben. Die verbindlichen Steckbriefe aller Figuren (Charakter, Aussehen, Sprachstil, Stilgrenzen, Stimmprofil) liegen im [Figurenverzeichnis](../figuren/README.md) (`design/figuren/<id>.json`). Bei neuen Figuren, neuen Textgruppen (Briefserien, Sprüche, Abenteuerketten) und vor neuen Sprachaufnahmen werden alle betroffenen Texte zusammen mit dem Steckbrief einem schreibfreien Prüfunteragenten zur Konsistenz-, Register- und Stilprüfung vorgelegt (Fakten wie Alter/Lebenswelt, Verständlichkeit, Satzbau, Stilgrenzen). Jede Figur hat auch eine hörbare Stimme, und Briefe und Abenteuer werden vorgelesen ([ADR 0059](../entscheidungen/0059-sprachausgabe-stimmen.md)): Texte so schreiben, dass sie laut gelesen gut klingen, und nach einer Änderung neu aufnehmen (Skill `sprachaufnahmen`).

- **Stallbursche Jost:** bodenständig, warm, hilfsbereit („Die Tröge sind voll …“, „Herzliche Grüße aus dem Stall“).
- **Verband der Drachenzüchter & Festkomitee:** amtliche Schreiben gehoben im „Sie“-Ton (`AMTLICHER_GRUSS`); Festtags-Einladungen herzlich im „du“-Ton ohne Regeln oder Zahlen.
- **Die fünf Rivalen (`daten/rivalen.ts`):** Gräfin Adelheid (vornehm, kühl-höflich), Meister Bertram Glutgrund (wortkarg, ehrlich, gibt Ratschläge), Ricarda Kaltfurt (knapp, ehrgeizig, führt Buch), Dr. Ottilie Silberquell (neugierig-gelehrt, fragt nach Linien und Gründen), Jakob Wolkenweid (herzlich, bodenständig, gutmütig).
- **Die neun Halter (`daten/zucht.ts`):** jeder mit eigenem Schlupf-Akzent, Erfolgs-Akzent und Briefgruß passend zu Beruf und Ort (Kräutergarten, Imkerei, Schmiede, Pfarrgarten, Hof Moosgrund, Salzhafen, Schloss Rosenhag, Schule Birkenried, Post Wegscheid).
- **Kundschafterin Merle (`daten/expeditionen.ts`):** trocken-praktisch, scharfblickend, besonnen gegenüber Wetter und Gefahren.
- **Odila vom Bergsee & Autor des Abenteuerbuchs:** Odila ruhig, chronistisch, mit Blick für alte Geschichten; der Buchautor schreibt knappe Vermutungen in der Ich-Form, keine Spielhinweise.
- **Personal & Stadtfiguren (`PersonFenster`, Stadt-Fenster, Atelier):** jedes Mitglied des Personals (alle elf Angestellten), Drachenhändlerin Rieke, Krämer Kaspar, Meister Zahnrad, Vermittlerin Agathe, Frau Siegelmann und Malerin Flora sprechen in je drei bis fünf eigenen, deutlich verschiedenen kurzen Sätzen im „du“-Ton; der Zufall wählt, nie zweimal hintereinander denselben (`lib/sprueche.ts` in der App).

## Erklärungen bei Bedarf: das Info-Zeichen

- **Ein Zeichen überall:** ein kleines „i“ im Kreis, direkt hinter dem Begriff oder der Überschrift, die es erklärt.
- **Der Erklärzettel:** Das Zeichen öffnet einen kleinen Zettel mit Titel und ein bis drei kurzen Sätzen (höchstens 240 Zeichen). Wo es mehr zu sagen gibt, führt ein Verweis ins Handbuch.
- **Bedienung:** Klick, Tippen oder die Eingabetaste öffnen den Zettel; Zeigen mit der Maus öffnet ihn nach kurzer Verzögerung. Escape, Zurück im Browser oder ein Klick daneben schließt ihn. Es ist immer nur ein Zettel offen.
- **Ein Eintrag je Begriff:** Jede Erklärung steht genau einmal in einem Katalog. Dieselbe Sache wird überall mit denselben Worten erklärt.
- **Handbuch:** Alle Erklärungen stehen, nach Themen geordnet, in einem Buch im Kontor und im Menü.
- **Sparsam setzen:** Ein Info-Zeichen bekommt, was ein Begriff des Spiels ist oder eine Regel hat (Standardtreue, Vorhaben, Rückdeckung). Alltagswörter bekommen keines. Je Fenster steht das Zeichen beim ersten Vorkommen des Begriffs.
- **Kein Erklärtext im Fenster:** Hinweisabsätze und Info-Kästen entfallen. Dauerhaft sichtbar bleibt nur, was eine Entscheidung unmittelbar betrifft, als Zustand in einem Satz („Die Prüfgebühr fällt auch bei Ablehnung an.“).

Abgrenzung: Die Statuszeile sagt, was ein Klick tut. Das Info-Zeichen sagt, was etwas bedeutet.

## Feste Begriffe

Ein Wort je Sache. Die Spalte „Erklärung“ ist zugleich der Ausgangstext für den Katalog.

| Begriff | Erklärung |
|---|---|
| Halt | Die Zeit hält an, wenn etwas deine Entscheidung braucht. Danach geht es mit „Weiter“ weiter. |
| Vorhaben | Was du dir für eine Jahreszeit vornimmst, meist mit einem Drachen. Es wirkt jede Woche, und am Ende schreibt dir Jost davon. |
| Besonderer Tag | Ein einzelner Tag für einen Ausflug oder eine Kampftechnik. Du hast drei je Jahreszeit; ungenutzte verfallen. |
| Festtag | Achtmal im Jahr gibt es Schau, Rennen und Zielschießen, an sieben davon auch die Kampfliga. Du meldest bis zu drei Drachen an; der Ligakampf kommt dazu. |
| Anmelden | Du meldest einen Drachen für einen Start an. Die Startgebühr zahlst du dabei. Nicht „nennen“ (Spieltest 2, Nr. 17). |
| Selbst führen | Bei jedem Start wählst du: Du führst deinen Drachen selbst im Minispiel, oder dein Personal führt ihn. Nur wenn du selbst führst, stärkt der Start die Bindung. |
| Einschätzung | Sagt, was dein Drache erwarten kann: Favorit, Podestkandidat, Außenseiter oder chancenlos. Zahlen dazu zeigt der Messstand. |
| Schau | Alle Arten und Mischlinge treten gemeinsam an. Reinrassige werden an ihrem Artstandard gemessen, Mischlinge am passendsten Standard. |
| Liga | Dorf, Regional und Königlich. Höhere Ligen brauchen mehr Ruf und stärkere Drachen. |
| Ruf | Dein Ansehen als Züchter. Jede Liga macht nur bis zu einer Grenze bekannt: Dorf bis 25, Regional bis 60. |
| Standard | Das Ideal einer Art. Je näher dein Drache ihm kommt, desto besser steht er in der Schau. |
| Standardtreue | Wie gut dein Drache zum Standard passt, in Prozent. |
| Zuchtziel | Ein Merkmal des Standards, das du durch Zucht erreichen kannst. |
| Grundton | Die Grundfarbe eines Drachen. Mischerbige Tiere liegen zwischen den Farben ihrer Eltern. |
| Träger | Ein Drache, der eine Anlage verdeckt weitergibt, ohne sie selbst zu zeigen. |
| Halter | Leute aus dem Dorf und der Gegend, die ein Ei oder einen Drachen aus deiner Zucht aufnehmen. Sie schreiben dir, wie es dem Tier geht. |
| Schlupfbrief | Nachricht eines Halters mit Bild: Aus deinem Ei ist ein Drache geschlüpft. |
| Zuchtbuch | Deine Linie in einem Buch. Auch ein Tier bei einem Halter trägt dein Erbgut weiter. Zwölf von ihnen kannst du eintragen; sie zählen für Farbschläge und kommen zur Rückdeckung. |
| Rückdeckung | Ein eingetragenes Männchen aus deiner Zucht deckt ein Weibchen in deinem Stall. Höchstens zweimal im Jahr. |
| Deckrüde | Ein fremdes Männchen aus dem Katalog des Verbands. Es bringt neues Blut gegen eine Gebühr. |
| Inzucht | Entsteht, wenn verwandte Drachen Nachwuchs haben. Viel Inzucht schwächt die Jungen. |
| Kinderstube | Hier wächst ein Jungtier auf, ohne eine Box zu brauchen. Ist es erwachsen, entscheidest du: behalten, vermitteln oder verkaufen. |
| Farbschlag | Eine eigene, anerkannte Farbvariante deiner Zucht. Dafür brauchst du drei reinerbige Tiere aus zwei Generationen. |
| Bindung | Wie nah dir ein Drache steht. Sie wächst durch Zuwendung und hebt, was er im Wettbewerb zeigen kann. |
| Technik | Etwas, das ein Drache gelernt hat. Sie hilft in einem bestimmten Wettbewerb. |
| Potenzial | Die Obergrenze, die ein Drache durch seine Anlagen erreichen kann. |

## Automatische Prüfung

Ein Test hält die Regeln fest, damit sie nicht wieder verwildern:

- Jeder Katalogeintrag hat einen Titel mit höchstens 30 Zeichen und einen Text mit höchstens 240 Zeichen und drei Sätzen.
- Jedes Info-Zeichen verweist auf einen vorhandenen Eintrag, und jeder Eintrag steht im Handbuch.
- Beschriftungen von Knöpfen haben höchstens 24 Zeichen.
- Jeder Brief hat seinen Ton. Amtliche Briefe enthalten keine du-Formen und reden groß mit „Sie“ an. Alltagsbriefe enthalten keine Sie-Anrede. Kein Brief enthält ein Wort aus der Liste der Umgangssprache (`packages/kern/test/spiel/texte.test.ts`).

## Umsetzung in der App

- **Katalog:** `packages/app/src/lib/katalog.ts` – ein Eintrag je Begriff mit Titel, Text, Thema und optionalen Verweisen (`siehe`). Neue Erklärungen kommen nur hierher.
- **Info-Zeichen:** `<Info von="schluessel" />` (`src/lib/komponenten/Info.svelte`) direkt hinter dem Begriff, vor dem Satzzeichen; nie in Knöpfen, Links oder Beschriftungen von Eingabefeldern. Der Zettel öffnet beim Zeigen nach 450 ms, steht unter der Zeile (sonst darüber) und bleibt in der Bühne; Verweise führen ins Handbuch.
- **Handbuch:** Fenster `handbuch` (`src/fenster/HandbuchFenster.svelte`, Suche: `sucheImHandbuch`): oberstes Brett des Regals im Kontor, Menü, Taste B, Verweis „Im Handbuch“ im Zettel.
- **Prüfung:** `packages/app/test/katalog.test.ts` (Katalog, Info-Schlüssel, Handbuch, Knopflängen, keine Hinweiskästen und keine Absätze über 15 Wörter oder mit mehr als einem Satz in Fenstern); `pruefung/durchspiel.pw.ts` (Test „Einstieg“) bedient Info-Zeichen und Handbuch mit Maus und Tastatur.

## Tutorial (geplant für 1.0)

Ein optionales Tutorial führt durch alle wichtigen Funktionen ([Roadmap, Phase 6](../roadmap.md#phase-6--feinschliff-und-veröffentlichung)).

- **Freiwillig:** Beim Spielstart wählbar, im Menü jederzeit abschaltbar und neu startbar.
- **Lernen durch Tun:** Jeder Schritt ist eine Aufgabe in einem Satz. Die Stelle im Raum ist hervorgehoben; der Schritt ist erledigt, wenn man es getan hat.
- **Ein Lehrjahr:** Das Tutorial begleitet das erste Spieljahr und folgt dem natürlichen Ablauf:
  1. Stall und Boxansicht
  2. Plan der Jahreszeit
  3. „Weiter“ und der erste Halt
  4. Festtag: anmelden und selbst führen
  5. Schlupf und Namensgebung
  6. ein besonderer Tag
  7. Post und der erste Schlupfbrief
  8. Standardtafel
  9. Verpaarung und Auswahl am Ei
  10. Zuchtbuch
  11. das erste Gerät im Labor
  12. Kinderstube: behalten oder vermitteln
- **Dieselben Worte:** Das Tutorial nutzt die Erklärungen aus dem Katalog und führt keine zweiten Texte.
- **Im Ton des Spiels:** Die Aufgaben kommen als Lehrbriefe des Verbands; der Stallbursche zeigt, wo etwas ist.
