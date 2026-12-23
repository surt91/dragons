# Spiel-Review 2026-12-23

> Nachtrag: F1–F11 sind am selben Tag behoben (F11 als Hinweis, Telefon nach 1.0). Lösungen im [Archiv der Beobachtungen](../beobachtungen/archiv/2026-12.md), Vorschläge im [Ideen-Pool](../ideen-pool.md#aus-dem-spiel-review-2026-12-23).

Durchsicht des ganzen Spiels auf Fehler, Lücken und Ideen, im Auftrag des Auftraggebers. Geprüft von Claude Opus 5.6 auf Stand `606a273a`. Am Spielcode wurde nichts geändert.

**Kennzeichnung:** *nachgestellt* = mit einem Skript oder im Browser ausgelöst; *gelesen* = nur aus dem Code geschlossen.

## Urteil

Das Spiel ist reif und stabil. In rund 8.200 simulierten Spielwochen mit zufälligen Aktionen gab es keinen Absturz, „Weiter“ war nie gesperrt, und Speichern und Laden änderte den Verlauf nicht. Es fehlt kein tragender Teil.

Vor 1.0 sollten vier Dinge behoben werden: Eier gehen ohne Halt weg (F1), zwei Tabs überschreiben sich (F2), der letzte Drache ist verkäuflich (F3), und Minispiele lassen sich folgenlos wiederholen (F4, falls nicht gewollt). Die größte inhaltliche Schwäche ist das Spätspiel: Gold hat keine Verwendung mehr, und wer auf Bindung statt Zucht spielt, bleibt beim Ruf stehen.

## Fehler

### Vor 1.0 beheben

**F1 Eier gehen ohne Halt an Halter** (nachgestellt). Wer nach dem Legen „Weiter“ drückt, ohne das Ei zu versorgen, wird nicht mehr angehalten: In 39 von 39 nachgestellten Gelegen waren die Eier weg, ohne dass das Spiel dafür gehalten hätte. Ursache: `naechsteWoche` (`zeit.ts`) merkt den Anlass `ei:<id>` beim ersten „Weiter“ als gesehen. Wird er in der letzten Woche dringend, hat er denselben Schlüssel und hält deshalb nicht. Die Warnung „braucht bis nächste Woche ein Nest“ steht nur im Wochenbericht.
*Vorschlag:* dringende Anlässe unter eigenem Schlüssel führen (`ei:<id>:dringend`). Dass Eier nach zwei Wochen weggehen, kann bleiben.

**F2 Zwei Tabs überschreiben sich** (nachgestellt). Tab A stand auf Woche 4, Tab B noch auf Woche 0. Ein Schritt in B, und gespeichert war Woche 1. Es gibt keine Warnung und keine Sicherungskopie.
*Vorschlag:* auf das `storage`-Ereignis hören und den älteren Tab sperren („Das Spiel ist in einem anderen Tab offen“).

**F3 Der letzte Drache ist verkäuflich** (nachgestellt). `pruefeVerkauf` (`markt.ts`) und `pruefeVermittlung` (`halter.ts`) prüfen das nicht, `pruefeAuftragLiefern` (`auftraege.ts`) schon. Mit leerem Stall und leerer Kasse läuft das Spiel ohne Ausweg weiter (bis Woche 114 simuliert). Meist reicht der Erlös für einen Neukauf, deshalb ist es selten endgültig.
*Vorschlag:* dieselbe Prüfung wie bei Aufträgen, oder ein Notausgang (der Verband leiht ein Tier).

**F4 Minispiele sind folgenlos wiederholbar** (nachgestellt). „Später antreten“ bricht mitten im Lauf ab, danach startet derselbe Lauf mit demselben Zufall neu. Am stärksten wirkt das im Kampf, weil der Gegner jedes Mal gleich handelt: Mit beliebig vielen Neuversuchen waren 34 von 40 Dorfkämpfen gewinnbar; ein mittlerer Spieler (p = 0,55) gewann in der Wertung 9 von 40. Eine Festlegung dazu steht nicht in der Doku.
*Vorschlag:* Abbruch nach dem Start als Ergebnis des Coachs werten, oder die Wiederholung bewusst erlauben und das aufschreiben.

### Klein bis mittel

| Nr. | Befund | Beleg | Vorschlag |
|---|---|---|---|
| F5 | **Ruf-Deckel umgangen:** Aufträge (`auftraege.ts:373`) und Deckanfragen (`:760`) erhöhen den Ruf ohne `zuchtRuf`. In Simulationen lag er damit über der Grenze von 60, obwohl der Hilfetext „höchstens bis 60“ für Zucht-Ruf nennt | nachgestellt | über `zuchtRuf` leiten oder die Ausnahme in ADR 0035 festhalten |
| F6 | **Rufverlust beim Verkauf bleibt ungesagt:** Ein Drache unter Qualität 0,5 kostet 1 Ruf. Weder Nachfrage noch Meldung noch Hilfe erwähnen das | nachgestellt | in der Nachfrage anzeigen, wie bei der Vermittlung |
| F7 | **Beschädigter Spielstand:** Die Sicherung wird angelegt, lässt sich aber nirgends in der Oberfläche ansehen oder zurückholen | nachgestellt | Knopf „Sicherung als Datei speichern“ im Menü |
| F8 | **Verkauf während eines Ausflugs:** Der Ausflug verschwindet stumm, der Tag ist verloren | nachgestellt | Verkauf bis zum Ende des Ausflugs sperren |
| F9 | **Angeschriebene Startgebühr:** Ohne Preisgeld steht die Kasse kurz bei −15 Gold, danach greift der Gönner (Ruf 10 → 2). Als Schuld dokumentiert, für Anfänger hart | nachgestellt | Schuld bis zum nächsten Preisgeld stehen lassen |
| F10 | **Handel mit Wildfängen:** Sofortiger Weiterverkauf bringt bei Kontor 3 und Ruf 100 im Schnitt 102 Gold. Sättigung und Rufverlust bremsen | nachgestellt | beobachten |
| F11 | **Kleine Bildschirme:** Hochformat 390 × 844: „Weiter“ abgeschnitten, Bücher gequetscht. Querformat 844 × 390: Paarungsbuch ohne sichtbaren Inhalt. Bei 1024 × 768 müssen Rennen und Kampf gescrollt werden. Ab 1280 × 720 passt alles Geprüfte | nachgestellt | Mindestgröße festlegen und darunter einen Hinweis zeigen |

## Balance

Simuliert: 20 Jahre, vier Spielerprofile, je drei Seeds. Das ist wenig; die Werte zeigen Richtungen.

- **Gold ohne Verwendung:** Zuchtorientierte Spieler haben nach 20 Jahren rund 45.000 bis 91.000 Gold, Investitionen enden um Jahr 10. Das ist bekannt und vor 1.0 so gewollt, ist aber die größte Lücke im Spätspiel.
- **Bindung führt beim Ruf in eine Sackgasse:** Ein schwacher bindungsorientierter Spieler erreicht nie ein königliches Podest, ein guter in zwei von drei Läufen. Zuchtorientierte schaffen es. Für ein Spiel, das Bindung ins Zentrum stellt, passt das nicht.
- **Zuchtfortschritt unter Ziel:** Ziel sind +3 bis +5 Schau-Potenzial je Generation. Zuchtorientiert waren es etwa +2, bindungsorientiert ging es zurück (−0,9 bis −1,7).
- **Einstieg für Geübte leicht:** Gute Spieler gewinnen in den ersten zwei Jahren rund 62 % der Dorfstarts (Ziel 30–40 %), schwache 35–41 %.
- **Die Dorfliga bleibt Alltag:** Bindungsorientierte bestreiten noch in Jahr 20 rund 20 Dorfstarts im Jahr.

Der simulierte Spieler nutzt Aufträge kaum. F5 und deren Einnahmen fehlen deshalb in allen Balance-Läufen.

## Was noch fehlt

1. **Mehrere Spielstände und automatische Sicherungen.** Es gibt genau einen Stand; „Neues Spiel“ überschreibt ihn. Export als Datei ist vorhanden, verlangt aber Disziplin. Bei einem Spiel über Jahrzehnte ist das die wichtigste Komfortlücke.
2. **Herkunft der Allele.** Im Konzept vorgesehen ([Genetik](../systeme/genetik.md#herkunft-der-allele)), im Kern gespeichert, in den Fenstern habe ich keine Anzeige gefunden.
3. **Barrierefreiheit** ist kaum festgelegt. Reduzierte Bewegung gibt es; zu Farbsehschwäche oder langsameren Minispielen fand ich nichts.

## Vorschläge

Nicht im [Ideen-Pool](../ideen-pool.md) gefunden, nach Nutzen geordnet:

1. **Eigener Festtag auf dem Gestüt.** Einmal im Jahr lädt das Gestüt ein: Disziplin, Preisgeld und Gäste wählen, Rivalen kommen zu Besuch. Verbraucht Gold sinnvoll, gibt dem Spätspiel ein Ziel und nutzt Räume, Rivalen und Minispiele, die es schon gibt.
2. **Ein Weg zur Königlichen Liga über Bindung.** Etwa eine Einladung für einen Drachen mit Seelenband, bestandenen Abenteuern und langer Laufbahn. Behebt die Ruf-Sackgasse, ohne die Zucht abzuwerten.
3. **Spur eines Merkmals im Stammbaum.** Ein Merkmal antippen und sehen, über welche Ahnen es kam. Die Daten sind da, und es macht den Kern des Spiels anschaulich.
4. **Zuchttausch mit Rivalen.** Ein Ei gegen ein Ei, abhängig vom Verhältnis. Frisches Blut mit Geschichte statt aus dem Katalog.
5. **Gestütschronik.** Zum Jahresende eine Doppelseite: beste Momente, Geburten, Abschiede, Siege. Die Angaben stehen großteils schon in den Lebensbüchern.

Aus dem Ideen-Pool würde ich zuerst die **Vergleichsansicht zweier Drachen** und **markierbare Zuchtziele** umsetzen, für das Spätspiel danach die Königlichen Aufträge.

## Reihenfolge

1. F1, F2, F3, F6 und F8: kleine, klar umrissene Korrekturen.
2. F4, F5 und F11 entscheiden, dann umsetzen.
3. Sicherungen und Spielstände (mit F7), bevor mit 1.0 Spielstände dauerhaft gelten.
4. Nach 1.0: eigener Festtag und Bindungsweg.

## Prüfumfang

| Geprüft | Ergebnis |
|---|---|
| `npm test`, `npm run typecheck` | 2118 Tests bestanden, keine Typfehler |
| Build | läuft; zwei große Skriptdateien (1,34 MB und 706 kB), Vite warnt |
| Zufallsaktionen im Kern, 8 Seeds | keine Ausnahme |
| 52 Fensteraufrufe in zwei Vorführständen (1280 × 800) | keine Konsolenfehler, keine fehlenden Dateien |
| Schau, Kampf, Zielschießen | bis zum Ergebnis gelaufen (Testmodus) |
| Rechenzeit | „Weiter“ meist unter 100 ms, einmal 169 ms, auch in einem Stand von 1,6 MB |

**Nicht geprüft:** Firefox und die Abschlussprüfung; Rennen bis zum Ziel, Karte lesen und Kampfturnier; Abenteuerketten von Anfang bis Ende. Kampfliga, Jahreswertung, Rivalen, Trophäenzimmer, Farbschlag und der Zeichencode wurden nicht oder nur in Teilen gelesen. Ob sich die Minispiele gut anfühlen, kann nur ein Mensch beurteilen.
