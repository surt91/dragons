# Der Künstler: Bilder zur Laufzeit (optional)

Status: Entwurf · Grundsatzentscheidung: [ADR 0010](../entscheidungen/0010-kuenstler-bilder-zur-laufzeit.md) · Verwandte Dokumente: [Raumansichten](../oberflaeche/raumansichten.md), [Drachenleben](drachenleben.md), [Gemalt und individuell](../grafik/gemalt-und-individuell.md) (Option 3 „Porträt pro Individuum“)

## Idee

Wer einen eigenen ComfyUI-Server betreibt und in den Einstellungen einträgt, bekommt Besuch: Eine **Malerin** zieht ins Gestüt und richtet sich ein **Atelier** ein. Es ist ein Haus in der Stadt neben Krämer Kaspar, mit Hotspot zum Atelier-Fenster; der Menüeintrag „Atelier der Malerin“ bleibt als Abkürzung (Auftraggeber 2026-12-04). Bei ihr gibt man Bilder in Auftrag, die zur Laufzeit erzeugt werden:
- Porträts der eigenen Drachen
- schönere Ansichten der Drachen in den Räumen
- Erinnerungsbilder
- neu dekorierte Räume und Gebäude nach eigenen Wünschen

Ohne Server ist das Spiel vollständig: Dann ist die Malerin „Auf Reisen“, und alle Bilder kommen wie gewohnt aus dem Renderer und der mitgelieferten Bibliothek.

## Grundsätze

1. **Rein kosmetisch.** Aufträge kosten Spielgold, geben aber keinen spielerischen Vorteil.
   - Alles, was eine Spielwirkung hat, gibt es auch ohne Künstler. Ein Beispiel ist das Porträt in der Ahnengalerie: Ohne Künstler ist es ein gerendertes Porträt im Rahmen.
   - Kunst ist damit eine freiwillige Geldsenke für wohlhabende Gestüte.
2. **Treu zu den Genen.** Bilder eigener Drachen entstehen immer mit dem gerenderten Drachen als Referenz bzw. Strukturvorlage. Eine automatische Prüfung stellt sicher, dass Silhouette und Farben zum Drachen passen.
3. **Die Spielwelt verdeckt die Wartezeit.** Ein Auftrag wird sofort im Hintergrund gemalt, der Spieler kann das Atelier verlassen und weiterspielen. Sind die Bilder fertig, schreibt die Malerin einen Brief ([ADR 0010](../entscheidungen/0010-kuenstler-bilder-zur-laufzeit.md), Nachtrag 2026-12-27).
4. **Der Spieler behält die Wahl.** Bei vielen Aufträgen legt die Malerin 2–3 Entwürfe vor, und der Spieler wählt einen aus. Jedes Bild lässt sich ablehnen (einmal kostenlos neu malen) und jederzeit durch das Original ersetzen.
5. **Die Simulation bleibt unberührt.** Bilder werden getrennt vom Spielstand gespeichert. Ein Spielstand ohne Bilder bleibt gültig und zeigt dann die Standardbilder.

## Die Malerin

- Eine Figur mit Porträt und Persönlichkeit, etwa eine Wandermalerin, die von Gestüt zu Gestüt zieht.
- Sie kommentiert Aufträge in Briefen und Gesprächen.
- Ist der Server nicht erreichbar oder nicht eingerichtet, hängt am Atelier ein Schild „Auf Reisen“ (Haus und Fenster zeigen die Tür mit dem Schild). Offene Aufträge warten, vorhandene Bilder bleiben.
- Ihr **Atelier** zeigt die fertigen Bilder an der Wand und die laufenden Aufträge auf der Staffelei. Wie jedes Gebäude hat es Ausbaustufen: Dachkammer → Atelier → Galerie. Höhere Stufen erlauben mehr gleichzeitige Aufträge.

## Aufträge

### Grundumfang (Kern-1.0)

| Auftrag | Ergebnis | Verwendung | Technik |
|---|---|---|---|
| **Porträt** | Ölgemälde von Kopf und Hals bzw. Brustbild | Boxansicht, Steckbrief, Ahnengalerie (die [Erinnerungswand im Trophäenzimmer](trophaeenzimmer.md#trophäenzimmer-als-ort)), Kontor | Bearbeitung mit dem gerenderten Porträt-Ausschnitt als Referenz + Beschreibung aus den Genen (Farben mit Namen, Muster, Hörner) |
| **Veredelte Ansichten** | gemalte Fassung der Raum-Sprites eines erwachsenen Drachen (stehend, liegend, schlafend, fressend) | ersetzt im Raum die gerenderten Bitmaps desselben Drachen | img2img auf den gerenderten Sprite mit geringer Rauschstärke; Silhouetten-Prüfung (IoU ≥ 0,9) wie im Spike „Übermalen“, sonst bleibt der gerenderte Sprite |
| **Umdekorieren** | ein Raum oder ein Gebäude im neuen Stil nach eigener Beschreibung | ersetzt Hintergrund bzw. Gebäude-Sprite | siehe unten |

### Weitere Aufträge (nach 1.0)

- **Siegerbild:** der Drache mit Pokal in der Arena; hängt danach im Kontor.
- **Familienbild:** eine Mutter mit ihrem Gelege oder mit Geschwistern.
- **Jugend- und Altersbildnis:** Das frühere Porträt dient als Referenz („derselbe Drache, jetzt älter“).
- **Abschiedsbild:** der letzte Flug zur Drachenruh; hängt in der Ahnengalerie.
- **Ahnentafel:** Gemälde über drei Generationen einer Linie.
- **Rassetafel:** naturkundliche Bildtafel der eigenen anerkannten Rasse für Verbandsbuch und Codex.
- **Codex-Tafeln:** für entdeckte Hybride, Mutationen und Atavismen.
- **Ausflugsbilder:** Die Szenen der Ausflüge zeigen den eigenen Drachen statt eines allgemeinen Bildes.
- **Drachenkurier:** ein Titelbild der Wochenzeitung, wenn ein eigener Drache Schlagzeilen macht.
- **Postkarten:** Abgegebene Drachen schicken Grüße mit einem Bild aus ihrem neuen Zuhause.
- **Gestütspanorama:** Jubiläumsbild des eigenen Anwesens in seinem aktuellen Ausbauzustand.
- **Wappen:** Die Malerin gestaltet aus Farben und Symbol der Gründungsurkunde ein ausgearbeitetes Wappen.
- **Wappen ändern** (Idee des Auftraggebers, 2026-11-17): Die Malerin bietet einen Dienst an, das Symbol des Wappens zu ändern. Nicht gebaut; Vorbereitung siehe [Spielstart, Ideen für später](spielstart.md#ideen-für-später).
- **Wunschbild:** freie Beschreibung, für alles andere.

## Umdekorieren

Der Spieler beschreibt der Malerin, wie ein Raum oder Gebäude aussehen soll, zum Beispiel:
- „Stall wie eine Bergbauernhütte mit Blumenkästen und rot-weißen Fensterläden“
- „Labor aus Kupfer und buntem Glas“

Vorschläge zum Antippen helfen beim Formulieren: rustikal, elegant, verwunschen, winterlich, festlich, nach Art des Hauptdrachen.

### Was erhalten bleiben muss

Die Räume sind Bühnen mit **Ankerplätzen** für Geräte, Boxen, Tröge und Drachen ([Raumansichten](../oberflaeche/raumansichten.md#technischer-aufbau-kurzfassung)). Die Raumbeschreibung bleibt gleich, nur der Hintergrund ändert sich. Deshalb gilt:

- **Erzeugung als Bearbeitung des Originals:**
  - Der Standard-Hintergrund der Ausbaustufe dient als Referenz. Das Verfahren ist im [Spike](../../prototypen/spikes/raumansicht/README.md) für Ausbaustufen und Jahreszeiten erprobt.
  - Die Anweisung lautet „Aufbau, Perspektive, Lage von Boxen, Tischen und freien Stellflächen beibehalten, nur Materialien, Farben und Dekoration ändern: …“.
  - Der Wunsch des Spielers wird in den Hausstil eingebettet: gemalt, Bilderbuch, Licht von oben links.
- **Automatische Prüfung** jedes Entwurfs:
  - **Struktur:** Kantenbild bzw. Tiefe ähneln dem Original (Schwellenwert).
  - **Ankerzonen:** Die Flächen, auf denen Requisiten und Drachen stehen, bleiben ruhig und frei; es entstehen keine neuen Möbel an Ankerplätzen.
  - **Gebäude:** Die Grundfläche (Alpha-Maske) deckt sich weitgehend mit dem Original, damit Wege und Nachbargebäude passen.
- Der Spike zeigt: Etwa 30–50 % der Bearbeitungen ändern fast nichts. Solche Nieten erkennt schon der Vergleich mit dem Original. Sie werden still verworfen und zählen nicht als Entwurf.
- Entwürfe, die durchfallen, malt sie mit anderem Seed neu, höchstens dreimal. Bleibt es dabei, sagt die Malerin: „Damit bin ich nicht zufrieden“, und das Gold wird erstattet.
- **2–3 Entwürfe zur Auswahl**, danach hängt das Bild. Im **Musterbuch** des Ateliers lassen sich alle früheren Fassungen und das Original wiederherstellen.

### Folgefragen

- **Ausbau:** Wird ein Gebäude ausgebaut, malt die Malerin die neue Stufe mit derselben Beschreibung neu. Das ist im Ausbaupreis enthalten. Bis zur Lieferung gilt der Standard der neuen Stufe.
- **Jahreszeiten:** Außenansichten brauchen Winter- und Herbstfassungen. Diese entstehen als Bearbeitung der eigenen Fassung („dasselbe Gebäude mit Schnee auf dem Dach“) oder über die prozedurale Schneeschicht der Übersicht.
- **Requisiten** (Geräte, Tröge, Hort) bleiben vorerst im Standardstil, damit alles erkennbar bleibt. Passend umlackierte Requisiten sind eine spätere Erweiterung.

## Technik

- **Einstellungen außerhalb des Spielstands:**
  - Server-Adresse, optional ein Zugangs-Header (für einen vorgeschalteten Proxy)
  - Knopf „Verbindung prüfen“
  - Wahl der Workflow-Vorlage
- **Erkennung:**
  - Erreichbarkeit über `GET /system_stats`
  - Fähigkeiten über `GET /object_info`, also vorhandene Knoten und Modelle: Text-zu-Bild, Bearbeitung mit Referenz, img2img, RGBA-Ausgabe
  - Das Atelier erscheint nur, wenn mindestens eine Vorlage vollständig lauffähig ist.
- **Workflow-Vorlagen** werden als Daten mitgeliefert. Zuerst gibt es eine für Qwen-Image 2.1, portiert aus `werkzeuge/comfyui/qwen.py` (Porträts mit Turbo, Umdekorieren seit 2026-12-11 mit dem Grundmodell und cfg 2, `UMDEKORIEREN`). Weitere Vorlagen für andere Modelle lassen sich ergänzen, ohne den Spielcode zu ändern.
- **Eigenes Paket `@drachen/kuenstler`:**
  - reines TypeScript ohne Svelte
  - Funktionen: ComfyUI-Client (`/prompt`, `/history`, `/view`, `/upload/image`, Fortschritt per WebSocket), Prompt-Bau aus `Aussehen`, Prüfungen (Silhouetten-IoU, Strukturvergleich, Ankerzonen)
  - testbar gegen einen nachgebauten Server
- **Speicher:**
  - Bilder als WebP in IndexedDB; der Spielstand hält nur Verweise (Auftrag, Bezug, Prompt, Seed, Datum)
  - Der Export eines Spielstands kann die Bilder optional mitnehmen.
- **Browser-Hürden:**
  - ComfyUI muss mit `--enable-cors-header` laufen.
  - Wenn das Spiel von einer https-Seite aus einen Server im Heimnetz anspricht, greifen die Regeln der Browser für den Zugriff auf private Netze.
  - Empfohlen sind deshalb das lokal gestartete Spiel (localhost) oder die Desktop-Version (Tauri), die keine dieser Hürden hat. Im Entwicklungsbetrieb leitet Vite die Anfragen weiter.
- **Lizenz und Datenschutz:**
  - Das Spiel liefert keine Modellgewichte, sondern nur Prompts und Workflows.
  - Für die verwendeten Modelle ist der Betreiber des Servers verantwortlich; für Qwen-Image 2.1 gilt dessen nicht-kommerzielle Lizenz.
  - Daten gehen ausschließlich an den eingetragenen Server.
