# Spike: Kiefergelenk

> **Umgesetzt am 2026-11-15** für alle fünf Kopfformen: Werkzeuge in [`werkzeuge/teile/`](../../../werkzeuge/teile/README.md), Renderer und Gliederfigur in `packages/darstellung` (Abnahme: Demo `demo/kiefer.html`). Dieser Ordner ist Archiv und Beleg; die Teile in `teile/` liefert das Spiel nicht aus.

Frage des Auftraggebers (2026-11-14, [Beobachtungen](../../../design/beobachtungen/drachen-darstellung.md)): „Sollten wir die Drachenköpfe noch so modifizeren, dass es ein Kiefergelenk gibt, damit Drachen beim Fressen und Feuerspucken den Mund öffnen können?“

Der Spike zeigt es an **einer Kopfform** (`kopf-kraeftig`, Glutdrache) und liefert die Grundlage für die Entscheidung. Er ändert das Spiel nicht: `packages/darstellung` wird nur importiert.

**Ausprobieren** (aus dem Projektwurzelverzeichnis):

```bash
npx vite prototypen/spikes/kiefergelenk
```

Regler für den Kiefer (0–25°), Abläufe Fressen, Feuerspucken, Gähnen, Maulinneres gemalt / von Hand / aus, Kopf nah oder ganzer Drache. Vergleichsbogen: `?bogen=vergleich`, beide Maulinneren: `?bogen=wege`, Abweichung in Ruhe sichtbar: `?bogen=diff`. Alle Parameter im Kopf von `main.ts`. Aufnahmen (nicht im Repo, Ordner `aufnahmen/`): `python3 -I prototypen/spikes/kiefergelenk/aufnehmen.py` bei laufendem Server auf Port 5207.

## Verfahren

1. **Teilen** (`teilen.py`). Je Kopfform stehen ein paar Wegpunkte von Hand in einer Tabelle (Mundwinkel, Punkte auf dem Maulstrich, Maulspitze; Kieferunterkante; Hinterkante des Kiefers; Drehpunkt). Zwischen zwei Wegpunkten sucht das Skript den dunkelsten Weg durch die Zeichnung (Dijkstra, Kosten = Helligkeit²): Der Schnitt läuft mitten durch den Tuschestrich, Ober- und Unterlippe behalten je eine halbe Linie. Daraus entstehen drei binäre Masken: **Oberkopf** (Schädel, Auge, Hörner, Wangenstacheln, Hals), **Unterkiefer**, **Kehle** (Haut unter dem Kiefer, die stehen bleibt). Die Fassung mit geschlossenem Auge wird mit denselben Masken geteilt (`oberkopf-zu`; Kiefer und Kehle sind in beiden Fassungen gleich, geprüft).
   Für eine weitere Kopfform: Wegpunkte in `KOEPFE` eintragen, `teilen.py --zeigen` aufrufen, die Überlagerung `aufnahmen/<kopf>-linien.png` ansehen, nachsetzen. Am Glutdrachen brauchte es drei Durchgänge: Gemalte Fangzähne hängen unter dem Maulstrich und brauchen je drei Wegpunkte unter dem Zahn, sonst schneidet der Weg sie an; die Hinterkante braucht enge Wegpunkte, sonst wandert sie in die Wangenstacheln; die Kieferunterkante darf nicht der gemalten Linie bis zum Kinn folgen (siehe Fallen).
2. **Drehpunkt**: von Hand am Bild, knapp hinter und unter dem Mundwinkel unter dem Wangenpanzer (`kiefer.json`). Die Wangenstacheln bleiben am Oberkopf und decken beim Öffnen die Naht an der Wange.
3. **Maulinneres** (`maulinneres.py`, Herkunft je Teil in `teile/*.json`). Der Kopf wird aus den Teilen mit 25° offenem Kiefer zusammengesetzt, der Spalt dunkel gefüllt und vom lokalen Bildserver (Qwen-Image 2.1 Turbo, Bearbeitung) **nur im Spalt** neu gezeichnet (Inpainting über `SetLatentNoiseMask`; außerhalb der Maske weicht das Ergebnis im Mittel 3 Graustufen von der Vorlage ab). Aus dem Ergebnis wird der Spalt geschnitten und geteilt: `maul-oben` (Rachen, Gaumen, obere Zähne; 0–14°, hängt am Oberkopf) und `maul-unten` (Zunge, untere Zähne; 11–25°, hängt am Kiefer). Wo das Modell vorn zwischen den Zahnreihen Hintergrund stehen lässt (Luft vor dem Maul), wird das Teil durchsichtig. Eingefärbt wird es in der Bühne mit einer einfachen Schleimhaut-Lasur.
4. **Bühne** (`main.ts`). Die **echte Gliederfigur des Pakets**: `papierfigur()` zerlegt den Drachen wie im Spiel. Für jedes Kopfstück legt die Bühne einen eigenen `DrachenRenderer` an, in dem das Teil `kopf-kraeftig` gegen das Stück getauscht ist (`DrachenRenderer.erzeugen(quellen)`), und zeichnet nur den Befehl `kopf` im Fenster des Kopfteils. So durchlaufen die Stücke dieselbe Gitterverformung, Lasur und Musterung wie der ganze Kopf. Je Bild setzt die Bühne den Kopf zusammen – Hörner und Kamm dahinter, Maulinneres (auf den Keil zwischen Maullinie und gedrehter Maullinie beschnitten), Kehle, um das Gelenk gedrehter Unterkiefer, Oberkopf, Wangenstacheln und nahes Horn davor – und reicht ihn über die Option `teilbild` an `zeichneFigur`. Das ist ein zusätzliches Glied am Kopf, ohne dass die Gliederfigur davon weiß; im vollen Umbau wird es ein echtes Glied (siehe Aufwand).
5. **Abläufe**: Fressen nimmt die Bewegung des Pakets (Kopf senken, Kauen) und öffnet das Maul vor dem ersten Bissen weit, dann im Takt des Kauens. Feuerspucken: Kopf zurück und einatmen, dann vor, Maul 25° auf, Flamme (Platzhalter aus weichen Kreisen). Gähnen: Kopf hoch, Maul langsam 25° auf, Augen zu, wieder zu.

## Ergebnisse

- **In Ruhe deckungsgleich.** Auf Bildebene ergeben Oberkopf, Kiefer und Kehle übereinander das Original bis auf höchstens 5 Stufen Alpha (4291 Pixel; so viel kostet der Überlapp unter fast deckenden Pixeln, siehe Fallen) – ohne Überlapp waren es genau 0, mit sichtbarer Fuge nach dem Rendern. **Gerendert an der Figur** (4 px je Welt-Einheit, verglichen mit dem Kopfteil der Figur, vormultipliziert, 8-Bit): mittlere Abweichung **0,07**, 162 von 86 471 Pixeln weichen um mehr als 8 Stufen ab, höchstens 63. Die Reste liegen an den Schnittkanten im halbdurchsichtigen Saum des Umrisses (Kehle unten); in der Bühne ist nichts zu sehen. Mit geschlossenem Auge gleich (158 Pixel über 8).
- **Das Gelenk trägt.** Bis etwa 15° wirkt das Öffnen ganz natürlich, bei 25° deutlich weit (Brüllen, Feuer). Die gemalten Fangzähne bleiben am Oberkopf, das gemalte Maulinnere passt im Strich zur Federzeichnung und schiebt sich beim Schließen hinter die Oberlippe. In Raumgröße (1,75 px je Einheit) ist das offene Maul gut lesbar.
- **Abläufe.** Fressen, Feuerspucken und Gähnen lesen sich in der Bühne als solche (Bildfolgen in `aufnahmen/`). Beim Fressen zeigt die Schnauze fast senkrecht zum Boden; das Maul öffnet sich zur Brust hin und bleibt sichtbar. Im Umbau muss die Prüfung „nichts unter dem Boden“ den Kiefer einschließen.
- **Maulinneres gemalt schlägt Vektor.** Der Bildserver trifft Strich und Licht; die Formen von Hand (Verlauf, Zahndreiecke, Zunge) wirken wie Aufkleber. Ohne Maske verschob das Modell aber in allen 8 Versuchen (zwei Prompt-Fassungen, `--fassung grau|fest`) den Unterkiefer deutlich nach oben (kleinerer Öffnungswinkel) – der ausgeschnittene Spalt war dann zur Hälfte Hintergrund. Erst das Inpainting traf deckungsgleich. Vektor bleibt der Rückfall, wenn eine Kopfform am Bildserver scheitert.
- **Rückfall „Maul offen“ als ganzes Bild** (wie das geschlossene Auge, `maulinneres.py rueckfall`): Das Modell öffnet das Maul glaubhaft, zeichnet dabei aber den ganzen Kopf neu. Im Oberkopf, der unverändert bleiben müsste, weicht es im Mittel 38–45 Graustufen vom Original ab (auch nach bester Verschiebung): Beim Umschalten springen Schuppen, Kontur und Hals. Der offene Kiefer ragt außerdem unter die Bildkante und unter die Schnittlinie, an der die Figur den Halsstumpf abschneidet – ein Kopf „Maul offen“ braucht ein höheres Bild, eigenes Alpha und eigene Metadaten (Umriss, Kehle). Und er kennt nur zu und offen: Kauen wäre ein Flackern.

## Probleme und Grenzen

1. **Kehle und Hals.** Was unter dem Kiefer liegt, bleibt stehen. Folgt der Schnitt der gemalten Kieferlinie bis zum Kinn, hängt der Hautlappen darunter im offenen Maul; er muss zum Kiefer (Schnitt bei x ≈ 430 senkrecht zum Umriss). Bei 25° fällt der Kiefer vor den gelben Bauch des Halses, zwischen Kiefer und Hals bleibt ein Stück gestreifte Kehlhaut mit gerader Schnittkante sichtbar. Je Kopfform muss man entscheiden, wo der Kiefer endet; bei `kopf-wurm` gehen Kiefer und Hals ohne Linie ineinander über.
2. **Naht an der Wange.** Beim Öffnen gleitet die Hinterkante des Kiefers unter den Oberkopf; sichtbar bleibt dessen Schnittkante quer durch die Schuppen. Beim Glutdrachen decken die Wangenstacheln sie fast ganz. Köpfe ohne Wangenpanzer (`kopf-schlank`, `kopf-himmel`) zeigen sie offen; dort hilft eine gezeichnete Falte am Mundwinkel (Inpainting wie beim Maulinneren).
3. **Was über die Maullinie ragt.** Hörner, Kamm und Wangenstacheln sitzen am Oberkopf und stören nicht. Gemalte Zähne über der Linie brauchen Wegpunkte (s. o.). Kritisch sind Teile, die quer über den Kiefer laufen: die gemalten Barthaare des Himmelsdrachen hängen von der Oberlippe über die Unterkieferregion hinaus – mit einer Flächenmaske gingen sie mit dem Kiefer mit. Sie brauchen eine eigene Strichmaske für den Oberkopf.
4. **Silhouette.** Der Kiefer dreht starr; der Umriss am Kinn bleibt das gemalte Kinn eines geschlossenen Mauls (Unterlippe ohne Lippenwulst). Bis 25° fällt das nicht auf. Mehr als 25° ist nicht sinnvoll: Die Kehle müsste sich dehnen.
5. **Verformungsgitter.** Der Renderer verzerrt den Kopf nach den Genen (Schnauze ab `schnauzeAb` gestreckt, Höhe zu Länge). Beim Referenz-Glutdrachen ist die Abbildung eine reine Ähnlichkeit (Schnauze 1, Höhe/Länge genau wie gemalt); bei anderen Tieren nicht. Der Kiefer dreht im Bildraum der Figur, also nach der Verzerrung – das bleibt richtig. Das Maulinnere zeichnet die Bühne dagegen mit einer angepassten affinen Abbildung; bei gestreckter Schnauze passt es dann nicht mehr genau in den Keil. Im vollen Umbau läuft es deshalb wie die anderen Stücke durch das Kopfnetz des Renderers.
6. **Tiere ohne Zähne.** Der Renderer dämpft gemalte Zähne (`zahnMaske`), wenn das Aussehen keine hat. Das Maulinnere zeigt immer Zähne; im Umbau braucht es eine zahnlose Fassung oder dieselbe Dämpfung.
7. Die Flamme ist ein Platzhalter. Die Hörner drehen beim Fressen mit dem Kopf nach vorn (schon bekannt, [Beobachtungen](../../../design/beobachtungen/drachen-darstellung.md)).

## Bekannte Fallen

- **Grau unter Alpha 0 nicht schwärzen.** Der Renderer filtert die Teile ohne vormultipliziertes Alpha: Ein schwarzer Grund unter der Maske zieht an jeder Schnittkante einen dunklen Strich ins Bild (gerendert bis 223 Stufen Abweichung). Der Grauwert bleibt 12 Pixel um jedes Stück wie im Original.
- **Überlapp unter Alpha 254.** Die Teile im Papierstil haben innen meist Alpha 254, nicht 255. Ein Überlapp „nur unter voll deckenden Pixeln“ fand deshalb fast keine Pixel und ließ eine Fuge. Jetzt: unter Alpha ≥ 250, 6 Pixel an Hinterkante und Kehle, nur 2 an der Maullinie (mehr zeigt sich beim Öffnen als Streifen Oberlippe auf der Unterlippe).
- **Ohne Maske verschiebt das Bildmodell den Kiefer**, auch mit „do not move the jaws“. Inpainting nehmen.
- **`destination-in` je Befehl**: Jeder Zeichenbefehl in diesem Modus löscht alles außerhalb seiner Form; Füllen und dann Umranden ließ nur den Rand übrig. Die Maske in ein eigenes Bild zeichnen und einmal anwenden.

## Dateien

| Datei | Zweck |
|---|---|
| `teilen.py` | Kopf entlang der Maullinie teilen (Wegpunkte je Kopfform als Tabelle), Prüfung in Ruhe |
| `maulinneres.py` | Maulinneres per Inpainting am lokalen Bildserver; `rueckfall`: ganzer Kopf „Maul offen“ zum Vergleich |
| `teile/` | geteilte Stücke von `kopf-kraeftig` (Oberkopf offen und zu, Unterkiefer, Kehle), Maulinneres (oben, unten) mit Herkunft, `kopf-kraeftig-kiefer.json` (Linien, Drehpunkt, Prüfwerte) |
| `main.ts`, `index.html`, `vite.config.ts` | Bühne |
| `aufnehmen.py` | Vergleichsbogen, beide Maulinneren, Abläufe, Rückfall-Bogen nach `aufnahmen/` (nicht im Repo) |

## Aufwand für den vollen Umbau

Schätzung in Arbeitstagen einer Sitzung, mit Prüfen und Ansehen.

| Baustein | Aufwand | Was |
|---|---|---|
| Teile je Kopfform | 2–3 h je Form, 1–1,5 Tage für alle fünf | Wegpunkte, Überlagerung prüfen, Maulinneres mit 3–4 Seeds, Sichtprüfung an der Figur. `kopf-himmel` (Barthaare, Mähne) und `kopf-wurm` (Kiefer und Hals ohne Linie) eher am oberen Ende |
| Werkzeug | 0,5–1 Tag | `teilen.py` und `maulinneres.py` nach `werkzeuge/teile/` (Aufträge als Daten, Herkunft, Lieferung nach `assets/teile/`), Drehpunkt und Maullinie in `daten.generiert.ts` |
| Renderer und Plan | 1–1,5 Tage | Kopf als vier Befehle mit demselben Netz (Oberkopf, Kiefer, Kehle, Maulinneres mit eigener Schleimhaut-Lasur im Shader), Kiefer im Plan um den Drehpunkt gedreht (`kieferWinkel`), Zahnmaske für das Maulinnere, Tests (gültige Netze, Determinismus) |
| Gliederfigur | 1,5–2 Tage | Kiefer als echtes Glied am Kopf mit Winkel in der Stellung (mischen, lösen), Ebenen und Reihenfolge, Abschneiden des Maulinneren vorn, Bewegungen Fressen mit Maul, neu Feuerspucken und Gähnen, Tests (Gelenk verbunden, Winkelgrenzen) |
| Standbilder, Boxtür | 0,5 Tag | Boxtür ist ein gerendertes Standbild: „fressen“ mit offenem Maul über `kieferWinkel`; Porträts bleiben zu |
| App | 0,5–1 Tag, plus Feuer | Wo das offene Maul gezeigt wird (Box beim Füttern, Ruhebewegung Gähnen). Feuerspucken hat im Spiel noch keinen Anlass; eine Flamme braucht ein eigenes Bild oder die Flammen des Bruthauses (+1 Tag) |
| Abnahme | 1 Tag | alle Arten, Mischlinge, Jungtiere, extreme Gene (Schnauze, Kopfhöhe), Raumgröße |

**Insgesamt etwa 6–8 Tage** (ohne Feuer-Effekt und ohne Anlass im Spiel). Der Rückfall „Maul offen“ als ganzes Bild spart nur beim Gliederfigur-Teil: ein drittes Kopfbild je Form (wie `KOPF_ZU`), dazu eines mit offenem Maul und geschlossenen Augen für das Gähnen, ein höheres Bild mit neuem Alpha und Metadaten, und die Schnittlinie am Hals muss den offenen Kiefer durchlassen – etwa 4–5 Tage, für nur zwei Zustände.

## Empfehlung

**Gelenk.** Es ist in Ruhe deckungsgleich, lässt jeden Winkel zu (Kauen, Gähnen, Brüllen) und bleibt im Strich der Teile, weil nur der Spalt neu gezeichnet wird. Der Rückfall ist kaum billiger, kennt nur zwei Zustände und zeichnet den ganzen Kopf neu (sichtbarer Sprung beim Umschalten). Gar nicht: nur, wenn das Spiel keinen Anlass bekommt, das Maul zu zeigen – Fressen in der Box allein trägt den Aufwand kaum.

Vorgeschlagene Reihenfolge, wenn der Auftraggeber zustimmt: nach Arbeitspaket 7 als eigenes Paket, zuerst Renderer und Gliederfigur am Glutdrachen (die Teile hier sind fertig), dann die übrigen vier Kopfformen, zuletzt Anlass und Flamme in der App.
