# Vorschlag: Animationssystem der Drachen

- Stand: B umgesetzt (2026-12-09, ADR 0015 Punkt 7); L3 entschieden (D); L7 entschieden: C vor 1.0 (Roadmap „Einheitliche Drachen“). Vorschlag vom 2026-12-08, Anlass: Bitte des Auftraggebers vom 2026-12-08
- Bezug: [ADR 0015](../entscheidungen/0015-optik-papiertheater-in-kolorierter-federzeichnung.md) (Drachen als Gliederfiguren), [ADR 0019](../entscheidungen/0019-kiefergelenk.md), Beobachtungen in [drachen-darstellung.md](../beobachtungen/drachen-darstellung.md)
- Machbarkeitsbeleg: Demo-Seite `packages/darstellung/demo/haut.html` (heute | Prototyp, mit Lupen auf Hals und Schwanz und grober Zeitmessung)

## Ist-Stand

Alles beginnt bei **einer** prozeduralen Quelle: `bauen(Aussehen, Pose)` legt Skelett und Röhren, `zeichenplan` macht daraus Netze mit gemalten Texturen (Leib als Textur entlang der Mittellinie, Kopf per Gitterverformung, Beine als Röhren entlang der IK-Kurve), WebGL rendert. Davon gehen **zwei Wege** ab:

1. **Feste Posenbilder** (Porträt, Boxtür, Stall-Hals, Posen-Demo): Plan je Pose, einmal gerendert. Nahtlos, weil das Netz der Geometrie der Pose folgt.
2. **Gliederfigur** (Räume, Kampf, Rennen, „Hinlegen und schlafen“): Plan einmal in Ruhelage, nach Ebenen gerendert und mit Schnittformen und Laschen zerschnitten (Leib: 7 Schwanz-, 1 Rumpf-, 5 Halsteile; Schlangen 9/5/5). Zur Laufzeit dreht `loese` jedes Teil starr, `zeichneFigur` setzt Bilder mit Canvas2D zusammen. Sehr billig (rund 0,3 ms je Figur und Bild), unabhängig vom WebGL-Kontext, sobald die Teilbilder stehen.

**Stil-Anspruch:** ADR 0015 will die Gliederfigur als Technik, nicht als sichtbares Motiv: Schnittkanten und Musterklammern werden bewusst nicht gezeigt. Gelenke sind also kein gewollter Stilakzent, sie sollen verschwinden.

**Wo die sichtbaren Fehler entstehen:** (a) Starre Teile mit Laschen geben ab etwa 15° Beugung Stufen an Bauchplatten und Schuppen, an der Außenkurve Kerben, an der Innenkurve Überstände (Schwanz im Liegen, Hals im Kampf). (b) Der Kopf dreht starr am Halsende; der gemalte Halsstumpf wird deshalb abgeschnitten (`ansatz: 'hinten'`), der Übergang Kopf/Hals bleibt eine Kante. (c) Beine sind im Ruhebild gerenderte Röhren, zerschnitten in drei Teile; das Knie knickt statt sich zu beugen. (d) Posen sind doppelt gepflegt (Geometrie-Pose und Stellung der Figur) und laufen auseinander.

## Varianten

**A – Papiertheater verfeinert.** Gelenke bleiben; über jede Teilgrenze kommt ein gemaltes Deckteil (Halskrause, Schulterplatte, Knieschuppe, Schwanzring), als Daten je Gelenk, einheitlich für Hals, Beine, Flügel. Kopf/Hals bekommt eine Krause, Beine Kappen am Knie, Flügel eine Schulterplatte; Posenwechsel unverändert. Bleibt: alles. Grenze: Hals und Schwanz haben zusammen zwölf Grenzen – zwölf Kappen machen den Drachen zur Ritterrüstung; die Stufen an Bauch und Schuppen zwischen den Kappen bleiben.

**B – 2D-Skinning des Leibes (empfohlen).** Die Leibebene wird einmal in Ruhelage gerendert wie heute, aber nicht zerschnitten: Jede Stelle der Mittellinie folgt einer gewichteten Mischung der Lagen der beiden benachbarten Leibglieder (Überblendung über einen halben Leibdurchmesser). Stellungen, Bewegungen, `loese`, Kampf und Bänder bleiben **unverändert**; nur das Zeichnen des Leibes ändert sich. Beine im zweiten Schritt ebenso (Gewichte am Knie und Fußgelenk). Flügel bleiben starre Papierteile – die Flughaut ist flach, dort passt das Papier. Der Kopf bleibt ein gemaltes Teil; weil das Halsende jetzt weich in die Kopfrichtung einschwenkt, kann der Halsstumpf des gemalten Kopfes zurückkommen.

**C – Ein System für alles.** Die festen Posenbilder werden zur Stellung der Gliederfigur (Porträt = Ruhestellung, Boxtür = Halsstellung mit Ausschnitt, Liegen = Stellung von „schlafen“). Eine Wahrheit für Posen, keine Sprünge zwischen Bild und Animation. Setzt B voraus, sonst wandern die Nähte in die heute nahtlosen Standbilder. Offen: Kauen an der Boxtür, Auflösung großer Porträts.

**D – Haut live aus der Geometrie.** Statt ein Ruhebild zu verformen, je Bild `bauen` → `zeichenplan` → WebGL neu rendern; Leib, Beine (IK) und Kopfansatz sind dann exakt wie in den Standbildern. Höchste Güte, ein einziger Weg. Aber: Stellungen (Winkel je Glied) müssten in Geometrie-Parameter übersetzt werden, WebGL wird je Bild und Drache gebraucht (Kontextverlust trifft laufende Animation, schwache Geräte, Rennen mit acht Startern). Vorgerenderte Posen über den Bildserver scheiden wegen der Genvielfalt aus.

| Variante | Nutzen | Aufwand (Agenten-Tage) | Risiko | Bleibt vom Bestehenden |
| --- | --- | --- | --- | --- |
| A Deckteile | verdeckt Kanten, Stufen bleiben | 3–5 (Bilder je Art über den Bildserver, Platzierung) | gering; Stilfrage (Klammern wurden 2026-11-13 bewusst weggelassen) | alles |
| B Skinning Leib, dann Beine | nahtloser Hals/Rumpf/Schwanz, weiches Knie, Kopf mit Halsstumpf | 4–7 (Leib 2, Kamm/Bänder/Kampfzeichen 1, Beine 1–2, Tests/Leistung 1–2) | Leistung bei vielen Drachen; Antialias-Nähte bei starker Beugung | Geometrie, Plan, Renderer, Stellungen, Bewegungen, Kampf |
| C eine Posen-Wahrheit | keine Doppelpflege, Übergänge Bild ↔ Bewegung | 3–5 nach B | Boxtür/Kauen, Porträtauflösung | wie B |
| D Live-Geometrie | beste Güte | 10–15 | WebGL je Bild, Kontextverlust, Leistung, großer Umbau | Geometrie, Plan |

## Machbarkeitsbeleg (B)

`demo/haut.ts` zeichnet den Leib des Glutdrachen als eine Haut aus Scheiben je Stützstelle der Leibröhre (241 beim Glutdrachen), sonst unverändert mit `zeichneFigur`. Bei „Hinlegen und schlafen“ verschwinden die Stufen an Bauchplatten und Schuppen im eingerollten Schwanz und im gebeugten Hals vollständig; Kopf, Beine, Flügel und Kamm sitzen wie heute. Auch der Lindwurm läuft ohne Anpassung. Zeit je Bild (Software-Grafik): heute 0,3 ms, Prototyp 2–3 ms – im Endausbau mit etwa 50 Scheiben statt 241 und ohne zusätzliche Vollbild-Leinwand für den Schatten deutlich weniger. Ohne WebGL ändert sich nichts: Die Haut ist wie die Teile ein fertiges Bitmap, verformt wird in Canvas2D.

Grenzen des Prototyps: Bei sehr starker Beugung (Lindwurm-Hals) zeigen sich feine Antialias-Linien zwischen Scheiben; der Rückenkamm hängt noch starr an den Leibgliedern statt an der Haut; Bänder und Kampfzeichen ebenso. Nebenbefund: Beim schlafenden Lindwurm steht der Kopf in beiden Fassungen sichtbar vom Halsende ab (Stellung, nicht Zeichnen).

## Empfehlung und nächster Schritt

**B**, beginnend mit dem Leib: größter sichtbarer Gewinn bei kleinstem Eingriff, denn alle Bewegungsdaten bleiben, und der Stil (gemalte Teile, Papierschatten) ändert sich nicht – der Drache verliert nur die Nähte, die ADR 0015 ohnehin verbergen will. A nur punktuell, wo Papier sichtbar bleiben darf (Flügelansatz). C nach B neu bewerten, D nicht verfolgen.

Nächster Schritt bei Zustimmung: Taskliste „Leibhaut“ mit (1) Haut als Dreiecksstreifen mit zwei Gewichten je Ecke in `zeichneFigur`, Kamm, Bänder und Kampfzeichen an der Hautlage ausrichten, Eigenschaftstests (Gewichte summieren zu 1, benachbarte Scheiben stoßen ohne Lücke an); Abnahme mit Bogen aller Arten liegend und im Kampf. (2) Kopf mit Halsstumpf an der Haut. (3) Beine mit Knie-Gewichten. (4) Leistungsprobe im Rennen mit acht Startern in Firefox. Danach ADR-Nachtrag zu 0015 (Punkt 4: Leib als verformte Haut) und Entscheidung über C.

## Probe D (2026-12-08)

Auf Wunsch des Auftraggebers wurde D für einen Drachen prototypisch umgesetzt (Zweig `worktree-agent-a90e46046fad2f78d`, `demo/live.html`, nicht zusammengeführt). Ergebnis: Beim Posenwechsel springt die Figur, weil `bauen` nur feste Posen kennt (Schwanzende bis 214 px). Ein Drache kostet 2,3 ms je Bild auf der GPU, acht Renner 18–19 ms (GPU), 71–75 ms (gedrosselte CPU), 118 ms (Software-Grafik). Texturen rund 101 MB statt 8,5 MB; ein Kontextverlust friert die Figur 0,5–0,7 s ein. Aufwand realistisch 25–40 Agenten-Tage. Verworfen; höchstens als Zusatz für Nahaufnahmen denkbar. Entscheidung: B mit Option auf C (Taskliste Leibhaut, erledigt).


## L3 Vergleich (2026-12-09)

**Status: entschieden – Auftraggeber 2026-12-09: D** („der Kopf scheint besser ausgerichtet zu sein“). Umgesetzt als Voreinstellung: Im Liegen (wach) und Schlafen samt Hinlegen beugt `halsBeugen` den Hals mit dem Aufbiegen `Haltungsprofil.liegeHals` (Anteil 1 − aufbiegen · k/(n−1) je Halsglied); der Winkel wird wie bisher so gesucht, dass die Schnauze auf ihre Höhe kommt. Vierbeiner und Lindwurm 1,6 wie im Bogen; Wyvern und Himmelsdrache 1,0 (das letzte Glied bleibt gerade): Mit 1,6 bekam der lange Wyvernhals eine Senke vor dem Kopf und der Himmelsdrache einen Buckel am Halsgrund. Der Kopf dreht im Schlaf gegen das letzte Halsglied etwa halb so weit wie vorher (Vierbeiner, Lindwurm), bei Wyvern und Himmelsdrache rund ein Viertel weniger. Das Skelett beugt weiter gleichmäßig (keine Haut am Kopfgelenk; seine kurzen Laschen vertragen die stärkeren Knicke am Halsgrund nicht). Halsstumpf (B, C, E), Gliederoption `halsstumpf` und Vergleichsbogen sind entfernt; die Beschreibung unten bleibt als Beleg.

Vergleichsbogen war `packages/darstellung/demo/kopfhals.html` (entfernt; Bilder nie im Repo). Je Art und Variante liegen, Hinlegen (schlafen t = 1 und 1,8), schlafen 3,2, Kampfstand, Vorstoß, Abwehr, niedergesunken, darunter eine dreifache Lupe auf das Kopfgelenk; `?ganz=0&varianten=A,B,D` gibt die Übersicht zum Vorlegen. Die Varianten setzt die Demo selbst zusammen (Gliederoption `halsstumpf`, Spanne der Hautgewichte, umgebogener Schlafhals); die Paketschnittstelle bleibt unverändert. Nach der Entscheidung wird die Seite samt `halsstumpf` entfernt (Regel 6 der Darstellung).

| Variante | Vorteil | Nachteil |
|---|---|---|
| A heute (geschnittener Kopf, Haut ±25°) | Übergang in allen Stellungen sauber, keine Doppelkanten; Hals läuft in Fell und Schuppen des Leibes bis unter den Kopf | Nacken wirkt etwas dünner als im Gemälde; im Schlaf und bei Abwehr knickt der Hals unter dem Kinn sichtbar ab (Kopf 95–137° gegen das letzte Halsglied) |
| B gemalter Halsstumpf, Haut wie heute | Glutdrache und Wyvern im Stand und Liegen mit vollerem, gemaltem Nacken (Stachelkamm des Kopfbildes läuft weiter) | Stumpf ist ein zweites Stück Hals mit eigener Zeichnung: Funkendrache mit weißem Kehlfleck unter dem Kiefer in allen Stellungen, Lindwurm mit hellerem, feiner geschupptem Band zwischen Leib und Kopf, Glutdrache/Wyvern im Schlaf, bei Abwehr und niedergesunken mit verwischter Schnittkante unter dem Kinn; Köpfe stehen weiter vorn und wirken größer |
| C wie B, Haut ±70° | Hals folgt dem Kopf in Abwehr und Schlaf etwas weiter | im Bild kaum von B zu unterscheiden; die Fehler von B kommen vom gemalten Stumpf selbst, nicht vom Einschwenken (auch im Kampfstand bei kleinem Winkel) |
| D heute, flacherer Schlafhals (Grund gebeugt, vorn aufgebogen, Schnauze gleich tief) | Kopf dreht gegen das letzte Halsglied deutlich weniger; Glutdrache und Funkendrache im Schlaf mit etwas weicherem Kehlbogen | Gewinn klein; Wyvern bekommt eine Senke im Hals, der Himmelsdrache einen Buckel hinter dem Kopf; Hinlegen (t ≤ 1,8) und wach liegen fast unverändert |
| E Stumpf + flacher Schlafhals | Schnittkante im Schlaf etwas kleiner als bei B | Stumpffehler von B bleiben in Kampf und Abwehr |

**Empfehlung:** A beibehalten (geschnittene Köpfe, Haut ±25°), den Schalter `halsstumpf` und die Demo danach entfernen. Der Halsstumpf lohnt nicht: Er bringt Zeichnung mit, die nicht zum Leib passt, und das stärkere Einschwenken behebt das nicht. Den Schlafhals nicht pauschal umbiegen; der Knick unter dem Kinn im Schlaf bleibt als Beobachtung (Leibhaut L2) offen und wäre, falls er stört, eine Aufgabe der Choreografie je Bauplan (etwa weniger tiefe Schnauze statt anderer Beugeverteilung).

## L7 Vergleich (2026-12-09)

**Entscheidung des Auftraggebers (2026-12-09): C wird umgesetzt, vollständig (auch Boxtür), vor 1.0.** Standbilder und bewegte Figur wirken zu verschieden – im Rennen darf kein anderer Drache laufen, als im Stall steht. Maßstab ist die Güte der heutigen Standbilder; dafür ist viel Aufwand gerechtfertigt, und ein anderer technischer Ansatz ist ausdrücklich erlaubt. Die zweistufige Empfehlung oben ist damit überholt; der Ansatz wird erst nach einer Ursachen- und Ansatzanalyse gewählt (Roadmap „Einheitliche Drachen“).

**Status: entschieden.** Vergleichsbogen `packages/darstellung/demo/posen-c.html` (mit E6 entfernt) (Bilder nicht im Repo; aufnehmen mit `demo/screenshots/foto-haut.mjs`, `?faelle=…` wählt Fälle, `?gross=0` ohne Porträtteil). Je Fall (fünf Referenzarten, Mischling Glut × Wyvern, Grauschwinge) und je fester Pose, die die App noch aus dem Zeichenplan zeigt: links das Standbild auf dem Weg der App, rechts die nächstliegende Stellung der Gliederfigur im selben Maßstab und Ausschnitt (Teilbilder wie in der App mit Auflösung = Maßstab · Dichte); rot umrandet, wo keine passende Stellung existiert. Darunter das Box-Porträt in Bühnendichte 2,5 mit Zeit und Speicher.

**Wo die App heute noch Standbilder zeigt.** Liegen, Schlafen, Fressen, Gehen und Fliegen in Räumen kommen schon aus der Figur (`posenFigur`/`standStellung`, `figur/raum.ts`) – dieser Teil von C ist erledigt. Aus dem Zeichenplan kommen nur noch: `DrachenBild` in allen Fenstern (ganzer Drache stehend, mini bis Bühne), das Porträt (Box, Trophäenzimmer, `DrachenKopf`), die Boxtür im Stall (wach, dösen, fressen samt Kauen) und der Rückfall-Sprite in Rennen und Ringvorführung.

| Pose | Befund | Einschätzung |
|---|---|---|
| Ganzbild (`DrachenBild`) ↔ Ruhe t = 0 | bei allen Fällen deckungsgleich bis auf die Atemlage; Grauschwinge ebenso | passt |
| Porträt ↔ Ruhe im Porträtausschnitt | Kopf steht in der Ruhe einige Prozent tiefer und weiter vorn als im Standbild; ferne Vorderklaue ragt rechts ins Bild (das Standbild-Porträt lässt sie weg); bei großem Bild ist die Naht Kopf/Hals sichtbar (siehe L3) | Abweichung: Ausschnitt muss aus der Figur bestimmt werden, ferne Beine im Porträt ausblenden |
| Boxtür wach ↔ Ruhe ab Türkante | Figur hält den Hals schräg nach vorn, Flügel und Rücken stehen über der Türkante; das Standbild zeigt nur den aufgerichteten Hals | fehlt (eigene Stellung „über die Tür“) |
| Boxtür dösen ↔ schlummern | Schlafstellung liegt ganz unter der Türkante | fehlt (Kopf auf der Tür) |
| Boxtür fressen ↔ fressen | Kopf am Boden statt vor der Tür in der Raufe | fehlt |

**Kauen an der Boxtür.** Technisch kein Hindernis: Der Unterkiefer ist in der Figur ein Glied (`Stellung.kiefer`, `kopfMitKiefer`), die Bewegung `fressen` kaut bereits. Es fehlen die Türstellungen selbst (Hals senkrecht über der Kante, Rumpf verdeckt) und die Platzierungsdaten, die die App heute aus dem Zeichenplan bekommt (`tuerkante`, `halsBreite`, Schnauzenspitze). Die heutigen fünf Kaubilder je Drache entfielen; gezeichnet würde je Bild mit `zeichneFigur`.

**Auflösung großer Porträts.** Unkritisch. Das Box-Porträt (lichte Weite 152 × 205 in Dichte 2,5) braucht eine Figur mit 2,2–3,6 px je Welt-Einheit; Aufbau 50–110 ms, Leinwände 2,5–9 MB je Figur (bei Raumauflösung 1,8–4,4 MB), ein Bild 1–2 ms (Himmelsdrache 25 ms). Zwischen Raum- und Porträtauflösung ist im Bogen kaum ein Unterschied zu sehen; beide wirken eine Spur weicher als das Standbild. Ein Porträt bräuchte also eine eigene, höher aufgelöste Figur (Cache-Schlüssel mit Auflösung, wie heute schon in Räumen); für die Fensterbilder (`klein` bis `buehne`) gilt dasselbe. Das Standbild kostet 2–4 ms und keinen bleibenden Speicher.

**Aufwand für C nach heutigem Stand (Agenten-Tage, grob).** Ganzbild und Porträt aus der Ruhestellung (Porträtausschnitt aus Kopf- und Halslage, ferne Glieder ausblenden, `drachenbilder.ts`/`raum-bitmaps.ts` auf `figurBild`, Grauschwinge, Tests): 1–1,5. Boxtür als drei Stellungen samt Kauen, Türkante, Halsbreite und Schnauzenpunkt aus der Lösung, Abgleich der Stallmasken: 2–3. Danach Posen und Boxtür aus `bauen`/`zeichenplan` entfernen (Haltungsprofile, Posen-Demo, Tests; Regel 6): 1–2. Zusammen etwa 4–6.

**Empfehlung.** C in zwei Stufen. Zuerst Ganzbild und Porträt auf die Ruhestellung umstellen, sobald L3 entschieden ist (die Kopfnaht ist im großen Porträt der sichtbarste Unterschied). Die Boxtür bleibt bis dahin Standbild; ihre Umstellung lohnt erst, wenn der Stall eine Bewegung an der Tür bekommen soll (Kopf heben, Schnauben), weil sie drei neue Stellungen braucht und heute nahtlos funktioniert. Erst danach entfallen die festen Posen im Zeichenplan; bis dahin bleiben zwei Wege.
