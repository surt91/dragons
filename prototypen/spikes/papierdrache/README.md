# Spike: Papierdrache als Gliederfigur

Experiment zum Stil „Papiertheater“ ([Stil-Kandidaten](../../../design/grafik/stil-kandidaten.md), gewählt in [ADR 0015](../../../design/entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md)), 2026-11-11. Fragen:

1. Wirkt ein Spieldrache lebendig, wenn man ihn als Papierfigur nur an den Gelenken dreht?
2. Was bringen zusätzliche Morphs?
3. Wie sehen Schnittkante, Schatten und Klammern aus, und wie der Drache im gewählten Druckbild?
4. Wie sehen Himmelsdrache und Lindwurm in überarbeiteter Form aus?

**Ansehen ohne Server:** [aufnahmen.html](aufnahmen.html) im Browser öffnen (animierte Bilder).

**Ausprobieren mit Schaltern** (aus dem Projektwurzelverzeichnis):

```bash
npx vite prototypen/spikes/papierdrache
```

Voreingestellt ist die gewählte Fassung: die Teile des Pakets (seit Arbeitspaket 2 die Federzeichnung 5c), Papier-Einfärbung, keine Schnittkante, leichter Schatten. `?teile=gemalt` zeigt die bisherigen gemalten Teile, `?ei=1` das Ei der Art neben dem Drachen, `?eier=gross|raum|klein` eine Eiertafel (alle Parameter im Kopf von `main.ts`).

**Stand 2026-11-13: Die Gliederfigur ist in die Darstellung übernommen** (`packages/darstellung/src/figur/`, mit Tests in `packages/darstellung/test/figur.test.ts`). Der Spike ist seitdem nur noch ihre Bühne zum Ausprobieren: Er hält Schalter, Hintergründe, Entwürfe, den umgezeichneten Teilesatz und die Aufnahmen. Seit Arbeitspaket 3 zeichnet die App alle Drachen in Räumen und Minispielen als Papierfiguren.

## Verfahren

Die Schritte 1 bis 6 stehen heute im Paket: `gliederung.ts` (Schritte 1 bis 4 als Daten: Ebenen und Schnittformen), `papierfigur.ts` (Zeichnen, Schneiden, Zusammensetzen, Schatten und Klammern), `stellung.ts` und `bewegung.ts` (Schritt 5).

1. **Zeichnen in Ebenen.** Der vorhandene Renderer zeichnet den stehenden Drachen Ebene für Ebene mit gefiltertem Zeichenplan: je Flügel und je Bein eine Ebene, dazu Leib und Kopf, der Kopf ein zweites Mal mit geschlossenen Augen (`zeichenplan()` → `befehle` nach Namen gefiltert → `zeichnePlan()` mit fester Kamera).
2. **Schneiden an den Gelenken.** Aus der Geometrie (`bauen()`) entstehen Masken: Der Leib wird nach Bogenlänge in Schwanz-, Rumpf- und Halsglieder geteilt, Beine in Oberschenkel, Unterschenkel und Fuß, der Flügel in Innenteil (Arm, innere Haut) und Hand (Finger mit Haut). Nachbarn überlappen sich am Gelenk mit einer runden Lasche.
3. **Der Kopf kommt ohne Halsstück.** Das gemalte Kopfbild bringt einen Halsstumpf mit, der im Stand weich in den Hals übergeht. Am drehbaren Kopf stünde er als weich abgeschnittener Rest hinter dem Kopf, gut sichtbar beim Fressen. Der Spike zeichnet Hals und Kopf deshalb wie beim „Ansatz von hinten“ des Renderers: Der Halsstreifen reicht bis unter den Hinterkopf, der Kopf deckt das Halsende.
4. **Rückenkamm und Schwanzspitze werden nicht geschnitten.** Stacheln, Platten und Mähne eines Leibglieds bilden zusammen ein eigenes Papierteil, das hinter den Leib geklebt ist; jedes Element gehört ganz zu einem Glied. Die Schwanzspitze (Quaste, Spaten, Keule, Stachel) ist ein eigenes Teil mit Gelenk am Schwanzende. Eine Maske brauchen diese Teile nicht. Der Renderer zeichnet jede Ebene in ein eng gefasstes Bild, nicht mehr in ein Bild von der Größe des ganzen Drachen.
5. **Bewegen in 2D.** Eine Stellung (im Paket so genannt, weil „Pose“ im Kern schon die Haltung meint) ist ein kleiner Satz Zahlen: Rumpflage, Winkel je Glied, Fußziele, Morphs. Hals, Kopf und Schwanz sind Ketten am Rumpf; die Beine werden rückwärts gelöst, damit die Füße am Boden bleiben. Posen lassen sich linear mischen, daraus entstehen die Übergänge.
6. **Papier.** Schnittkante, Schatten zwischen den Teilen und Musterklammern zeichnet die Bühne, nicht das Bildmodell. Gewählt ist: keine Kante, leichter Schatten, keine Klammern (als Schalter erhalten).
7. **Einfärbung.** Der Renderer kennt zwei Fassungen (`einfaerbung` in den Zeichenoptionen): „gemalt“ legt wie bisher einen Farbverlauf über die Graustufen-Malerei und schattiert weich. „papier“ legt die Farbe als Aquarell-Lasur über eine Federzeichnung: Linien bleiben Tinte, in den hellen Flächen scheint das Papier durch, Rundung und Glanz entfallen, Kanten sind hart. Dafür müssen die Teile Zeichnungen sein (helles Papier, dunkle Linien).

Nach dem einmaligen Zeichnen der Teile braucht eine Bewegung keinen Renderdurchgang mehr. Die Zahl der beweglichen Teile, Gelenke und aufgeklebten Stücke zeigt die Statuszeile der Bühne je Drache.

## Dateien

| Datei | Zweck |
|---|---|
| `packages/darstellung/src/figur/` | die Gliederfigur selbst: Glieder und Schnittformen, Teile zeichnen, Stellungen mischen und lösen, Bewegungen (Ruhe, Gehen, Flügelschlag, Fressen, Hinlegen und Schlafen, Abfolge; Schlängeln der langen Drachen) |
| `figur.ts` | Schnittkanten zum Vergleich (gewählt ist: keine Kante) |
| `entwuerfe.ts` | Formen von Himmelsdrache und Lindwurm als Zahlen: Stand vor der Überarbeitung und je eine Alternative |
| `main.ts`, `index.html` | Bühne, Schalter, URL-Parameter für Aufnahmen, zum Ausprobieren von Formwerten und für Jungtiere (`reife=0…1`) |
| `teile_umzeichnen.py` | die 19 Drachen-Teile per Bearbeitung in ein Druckbild übertragen → `teile/<ordner>/`; bei den Papier-Stilen wird die weiche Schattierung herausgerechnet, damit eine Zeichnung übrig bleibt |
| `teile/federaquarell/` | Teilesatz im gewählten Druckbild 5c als Federzeichnung (Graustufe + Alpha, deckungsgleich mit den Originalen). Seit Arbeitspaket 2 (2026-11-13) mit dem Ei aus `teile/federzeichnung/` nach `packages/darstellung/assets/teile/` geliefert; die gemalten Originale liegen dort in `assets/teile-gemalt/`. Die Sätze für 5a und 5b liegen nicht im Repo; sie lassen sich mit `teile_umzeichnen.py` neu erzeugen. |
| `grund_umzeichnen.py`, `grund/` | die Box der App, in die Druckbilder 5a, 5b und 5c umgezeichnet |
| `leitbilder.py`, `leitbilder/` | Leitbilder für Himmelsdrache und Lindwurm im Druckbild 5c (Entwurfsziele, keine Spielgrafik) |
| `aufnehmen.py`, `aufnahmen/`, `aufnahmen.html` | Aufnahmen als animiertes WebP und als Standbilder |
| `aufnahmen/teile-ap2/` | Abnahme der gelieferten Teile (Arbeitspaket 2): alle Arten, Mischling, Schlüpfling, Bewegung, Flug, Eier, Schlüpfling neben Ei, Nahaufnahmen; Übersicht `index.html`, neu erzeugen mit `aufnehmen.py ap2` |

## Befunde

- **Drehen an den Gelenken trägt.** Ruhe, Gehen, Fressen, Flügelschlag und Hinlegen sind als Bewegung lesbar, auch beim zweibeinigen Wyvern, beim Mischling und bei den schlangenförmigen Arten.
- **Posen werden Daten.** Liegen, Fressen oder Schlafen sind Gelenkwinkel statt eigener Geometrien. Übergänge zwischen Bewegungen kosten nichts außer einer Überblendung.
- **Der Aufwand verschiebt sich.** Heute kostet jede Bildfolge neun Zeichenpläne und Renderdurchgänge je Drache ([Beobachtungen, Archiv](../../../design/beobachtungen/archiv/2026-11.md)), und sie zeigt nur diese eine Bewegung. Hier fallen die Durchgänge einmal je Drache an (Ebenen plus je ein kleines Bild für Rückenkamm-Stücke und Schwanzspitze), danach ist jede Bewegung 2D. Gemessen (Glutdrache, 2,5 Pixel je Welt-Einheit, AMD Radeon 780M): Das Zeichnen der 20 Ebenen und das Schneiden kosten zusammen rund 0,1 s je Figur. Dazu kommen einmal je Muster rund 0,3 s für die Musterberechnung, die auch jedes bisherige Drachenbild braucht. Ohne Grafikkarte waren es zusammen rund 0,5 s. Die Zeit steht in der Statuszeile der Bühne.
- **Morphs helfen dort, wo Papier allein steif wirkt:** Atmen, das Stauchen des Flügels im Schlag und Blinzeln. Ohne Stauchung klappt der Flügel nur wie ein Scharnier.
- **Fliegen braucht eine zweite Figur.** Im Flug sind die Flügel gespreizt, die Beine angezogen, der Leib gestreckt; aus den Teilen des Standes lässt sich das nicht drehen. Die Flugfigur wird aus der Flugpose geschnitten. Der Flügelschlag kippt die Flügel um die Längsachse: Ihre Spannweite staucht sich und schlägt unter den Rumpf durch, das Papierteil wird dabei gespiegelt. Der Lindwurm hebt nicht ab; er kriecht auch in der Flugpose.
- **Lange Drachen brauchen eine Welle.** Himmelsdrache und Lindwurm schlängeln: Eine Biegewelle läuft vom Kopf zum Schwanzende durch die Leibglieder. Die Quaste schwingt als eigenes Teil nach.
- **Starke Biegungen zeigen die Glieder.** Beim Fressen fächert der Hals in fünf Laschen auf. Das passt zur Papierfigur, sieht aber grob aus, wenn Bauchplatten und Schuppen an der Lasche versetzt aufeinandertreffen. Beim Lindwurm senkt sich deshalb der Vorderkörper mit, statt nur den kurzen Hals zu beugen.
- **Schnittkante:** Ohne Kante bleibt die Figur in Ruhe nahtlos, erst die Bewegung und der Schatten zeigen die Teile. Die feine Tuschelinie zeichnet jedes Glied nach. Die breite weiße Kante zerlegt den Drachen in Aufkleber. Gewählt ist: keine Kante, leichter Schatten.
- **Umzeichnen der Teile gelingt deckungsgleich**, Auge, Hornansatz und Schuppenreihen bleiben an ihrem Platz. Mit der alten Einfärbung änderte das am fertigen Drachen wenig, weil der Renderer weich schattierte und über einen Farbverlauf einfärbte.
- **Jungtiere tragen.** Schlüpflinge und Jungdrachen aller Baupläne lassen sich gliedern und bewegen (`reife=0…1`). Beim Fressen knickt der kurze Hals des Schlüpflings stark; der große Kopf liegt dann vor der Brust.
- **Die Papier-Einfärbung bringt den Drachen in den gezeichneten Raum.** Zwei Dinge waren nötig: die Lasur im Renderer und Teile, die wirklich Zeichnungen sind. Das Bildmodell behielt bei Körper und Kopf die weiche Schattierung der Vorlage; erst das Herausrechnen der Schattierung (jeder Bildpunkt relativ zum Mittel seiner Umgebung) ergab helles Papier mit dunklen Linien. Kräftige Farbschläge wie der Glutdrache wirken sofort wie eine kolorierte Zeichnung, blasse wie Funken- und Himmelsdrache bleiben zart.

## Schwanzende und neue Formen (vierte Runde)

- **Schwanzende.** Zwei Fehler lagen im Renderer und sind dort behoben: Ohne Schwanzspitze läuft der Schwanz jetzt in eine runde Spitze aus statt in einen verwaschenen Stummel, und das gemalte Schwanzstück vor Quaste oder Spaten ragt nicht mehr aus einem eingerollten Ende. Der dritte lag im Zuschnitt des Spikes: Das Teil der Schwanzspitze nahm ein Stück des darüberliegenden Schwanzes mit.
- **Himmelsdrache und Lindwurm** haben im Spiel neue Formen (Leib- und Kopfformen im Kern, Haltungsprofile in der Darstellung): der Himmelsdrache schlank in drei Bögen, der Lindwurm lang in zwei Bögen. `entwuerfe.ts` hält den Stand davor und je eine Alternative fest; die Bühne zeigt sie in der Auswahl „Drache“ als „Entwurf: …“.
- **Formwerte ausprobieren** geht ohne Codeänderung über die Adresse, zum Beispiel `?art=himmelsdrache&aendern=rumpfDicke:14,halsLaenge:90` (Werte des Aussehens) oder `?art=lindwurm&stand={"rumpf":0.6}` (Werte des Haltungsprofils).
- **Leitbilder** in `leitbilder/` zeigen beide Arten als Gliederfigur im Druckbild 5c. Das Bildmodell hat sie frei gemalt; sie sind Ziel für die Papier-Einfärbung, nicht deren Ergebnis.

## Grenzen

- Die Papier-Einfärbung war zunächst eine Option des Renderers; das Spiel zeichnet seit Arbeitspaket 3 alles mit `papier`. Am 2026-11-15 hat der Auftraggeber entschieden: Die Einfärbung `gemalt` ist aus dem Renderer entfernt, die Vergleiche mit `einfaerbung=gemalt` in `aufnehmen.py` lassen sich nicht mehr nachstellen. Die alten Teile bleiben als Vorlage der Werkzeuge in `packages/darstellung/assets/teile-gemalt/` (`?teile=gemalt` zeigt sie, jetzt mit Papier-Lasur).
- Die Linien der Teile sind bleistiftgrau. Die Lasur lässt die Tinte deshalb früh einsetzen, damit auch feine Schuppenlinien braun werden. Echte Schraffur fehlt weiter; sie kommt erst mit Teilen, die mit kräftiger Tintenlinie umgezeichnet sind.
- Eier und Schlüpflinge in der Papier-Einfärbung: geprüft in `aufnahmen/teile-ap2/` (Befunde dort in `index.html`).
- Die Kopfteile enthalten Hörner, Kamm und Barthaare. Ein beweglicher Kiefer fehlt, weil der Kopf ein gemaltes Bild ist. Der Auftraggeber wünscht sich ein Kiefergelenk für Fressen und Feuerspucken (2026-11-14); geplant als eigenes Paket nach Arbeitspaket 7, zuerst ein Spike an einer Kopfform.
- Der Lindwurm liegt schon im Stand in Bögen am Boden, „Hinlegen“ ändert bei ihm wenig.
- Zwischen Stand- und Flugfigur gibt es keinen Übergang (Abheben und Landen fehlen); die Bühne wechselt die Figur.
- Im Liegen überkreuzen sich eingeklappte Beine; das Fußziel weicht nur waagrecht aus.
- Beim Schlängeln taucht der Leib des Lindwurms an der tiefsten Stelle leicht in den Boden.
- Die Boxtür-Pose bleibt in der App ein gerendertes Standbild, keine Figur. `?standbild=1` zeigt das Standbild, das die Räume unter die laufende Bewegung legen.
