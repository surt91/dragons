# Drachenleben und Abenteuer

Bindung, Techniken, Halter, Lebenslauf und Abschied, Ausflüge und die Vorbereitung der Abenteuer, Trophäen. Konzept: [Drachenleben](../systeme/drachenleben.md), [Abenteuer](../systeme/abenteuer.md), [Trophäenzimmer](../systeme/trophaeenzimmer.md). Regeln und Status: [README](README.md).

## Bindung, Halter und Lebenslauf

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| „Höchstens vier aktive Techniken“ zählt begonnene mit; Reiten verlangt „Verbunden“, ein erwachsenes Tier und Flugfähigkeit | Kern-Bericht Block 3 | beobachten | – |
| Gründer sind nach etwa neun Wochen „Verbunden“, weil ihre Startbindung (30–42) im Code steht | Zahlen-Abstimmung | beobachten | umgesetzt (510a425, ba9f817); Startbindung 20–22 in den Daten; „Verbunden“ nach 13–14 Wochen, das Seelenband nach etwa 65 Wochen und nur in 8 von 12 Läufen |

## Trophäen

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Trophäen: Plakette mit der Anzahl auf der Bühne sehr klein | Spieltest 2026-11-13 | beobachten | die Truhe für nicht ausgestellte Stücke gibt es seit dem App-Teil des Trophäenzimmers; im Spieltest prüfen, ob man ohne Hinweis versteht, wie man einräumt ([Spieltest-Befunde](../reviews/2026-11-13-spieltest-befunde.md#trophäen-und-hort)) |
| Vorführstand `trophaeenzimmer`: alle Fundstücke des Katalogs (alle vier Seltenheiten) und ein dritter Fund der Königlichen Liga sind nachgetragen (`nachgetragen`, `nimmFundstueckAuf` in `lib/demo.ts`), keine erfundenen Katalogeinträge | ADR 0026, 2026-11-17 | gewollt | neue Fundstücke im Katalog erscheinen von selbst in der Truhe |

## Abenteuer und Lebensbuch

| Punkt | Quelle | Status | Idee |
|---|---|---|---|
| Schritte einer Schatzsuche kommen am Ziel vor allen anderen Szenen, auch gleich wieder nach einem Rückzieher | Kern Teil 2 | beobachten | wenn es im Spieltest stört: Vorrang nur, wenn der Schritt nicht beim letzten Besuch dieses Ziels kam |
| Vorführstände `abenteuer` und `proben` tragen ihre Gerüchte als nachgetragene Daten (sonst kämen sie nur zufällig aus Ausflugsszenen); alles andere ist über Ausflüge und Käufe gespielt. `?ausflug=D1:ruinen` beginnt für Aufnahmen beim Laden einen Ausflug | App Teil 2 2026-11-16 | gewollt | – |
| Wer geht: Vom Auftraggeber am 2026-11-17 entschieden, ein Drache geht mit auf Expedition („Vermutlich ist es besser wenn ein Drache mit auf expedition geht“), die Kundschafterin Merle bleibt als Begleitung; der frühere Entwurf mit Expeditionsleiter ist damit abgelöst | Auftraggeber 2026-11-17 ([ADR 0025](../entscheidungen/0025-werkbank-und-expeditionen.md)) | gewollt | im Spieltest bestätigen, ob es sich besser anfühlt („vermutlich“) |
| Brief von unterwegs ohne Entscheidung (der Entwurf sieht eine vor; das Briefsystem kennt keine Wahl im Brief); Budget als feste Kosten statt Planungsgröße | Kern und App Teil 3 2026-11-16 ([ADR 0025](../entscheidungen/0025-werkbank-und-expeditionen.md)) | geplant | **vor 1.0** (Auftraggeber 2026-12-06): Wahl im Brief erst, wenn Briefe Antworten bekommen |
| Folgeszene: Die Bindung des Ausflugs selbst kommt nicht in Szenen, die ein Ergebnis als Folge nennt – auch nicht, wenn eine solche Station nach einem Scheitern einen neuen Tag beginnt (Station 4 des Horns) | Kern Bauabschnitt 2 2026-11-17 | beobachten | wenn es stört: der laufende Ausflug merkt sich die erste Szene des Tags (Feld, optional) |
| Löst ein Ergebnis mit Folgeszene einen Bindungsmoment aus, führt der Bericht erst zum Moment; danach findet man die Folgeszene über „Weiter“ (die Zeit hält, bis gewählt ist) | App Bauabschnitt 2 2026-11-17 | beobachten | im Spieltest des Horn-Abenteuers ansehen |
| Gerüchte haben kein Feld „gehört zu“: Der Bezug wird aus Schatzsuchen, Expeditionen und Abenteuern abgeleitet (`geruechtBezuege`), weil sie ihr Gerücht schon nennen (eine Wahrheit) | Kern Bauabschnitt 2 2026-11-17 | gewollt | – |
| Der einfache Ausflug zu einem Ziel mit mehreren Szenen mit Vorrang wählt weiter zufällig unter ihnen (Langzeit-Probe unverändert); „sicher“ ist nur der Weg über „Gerücht nachgehen“ | Spieltest 2, Nr. 31 | beobachten | – |
| Szenenbilder mit ganzer Figur: In „Der Hund vom Forsthaus“ (`post-forsthaus`) wirkte der Drache vor dem Lattenzaun zu klein; jetzt vergrößert und nach links gerückt über `SZENENBILD_FIGUR` (`app/…/raeume/ausfluege.ts`: Größe und Abstand vom Rand je Bild; Kopf über dem Zaun, Raum bis zum Hund). Alle Bilder sind für H3 (2026-12-07) am Kontaktbogen auf die Lage durchgesehen, die Größe nur dort, wo sie das Hauptmotiv berührte | Spieltest 2026-12-02 | beobachten | weitere zu kleine Figuren im Spieltest melden und dort einen Faktor eintragen |
| **Begonnenen Ausflug wiederfinden:** Wird die Seite mitten im Ausflug neu geladen, ist das Ausflugsfenster zu; unter „Besondere Tage“ steht nur „⚠ Erst den begonnenen Ausflug zu Ende bringen.“ und „Ziel wählen“ ist gesperrt, ohne Weg zurück. Einziger Weg bisher: „Weiter“ öffnet den laufenden Ausflug (`weiter` → `laufenderAusflug`) – das ist nicht erkennbar | Auftraggeber 2026-12-11 | zur Abnahme | *Behoben 2026-12-11:* Unter „Besondere Tage“ heißt der Knopf bei laufendem Ausflug „Ausflug fortsetzen“ und öffnet ihn, auch im Fenster eines anderen Drachen (`ZuwendungFenster`, `fortsetzbar`). Nicht gebaut: das Fenster nach dem Laden gleich öffnen – nur falls es im Spieltest noch fehlt |
