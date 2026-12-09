# Taskliste: Drachen-Feinschliff (2026-12-09)

Quelle: externes Code- und Konzept-Review nach E1–E5 ([Review](vorschlaege/review-drachendarstellung.md), Abschnittsnummern dort; Stellen mit Zeilennummern vom Stand vor E6). Auftraggeber 2026-12-09: als eigene Taskliste vor E7 der [Einheitlichen Drachen](taskliste-einheitliche-drachen.md) abarbeiten, damit Vergleichsbogen und Firefox-Lauf den verbesserten Stand prüfen. Je Task ein Agentenauftrag, Befunde des Reviews erst am Code prüfen (nicht blind übernehmen), Wirkung am Bild bzw. mit Messung belegen. Offenes nach `design/beobachtungen/drachen-darstellung.md`. Datei samt Review löschen, wenn alles erledigt ist.

---

- [x] **F1 · Saum und Alpha im Shader** (Review 1). Teilbilder vormultipliziert hochladen, im Shader ent-multiplizieren; Alpha-Schwelle mit `fwidth` aufweiten. Beleg: kleine Bilder (Medaillon, Rennen) ohne dunklen Saum, feine Striche (Barthaare, Hornspitzen) erhalten.
- [x] **F2 · Leibhaut-Geometrie** (Review 2). Überlappung nur an gemeinsamen Scheibenkanten, Scheibenzahl an Gelenkzahl koppeln, Diagonalknicke bei starker Krümmung beheben, doppelte `hautInStellung` zusammenlegen. Beleg: Lupe an Lindwurm/Himmelsdrache, Prüfbogen `demo/haut.html`; Rennen weiter 60 Bilder/s.
- [x] **F3 · Kopf-Hals-Naht** (Review 5). Rückenkamm bis an den Kopf, Kehlfarbe und Schillern am geschnittenen Kopf ohne Sprung, `lamHinten`-Fehler, Kamm über die Hautabbildung.
- [x] **F4 · Einzelfehler** (Review, Priorität 3, sechs Punkte). Feldgegner-Skala im Rennen, Subpixel-Raster der Raumbewegung, `kopfMitKiefer`-Zwischenleinwände, Gleitflug-Takt, weicher Übergang im Kampf, Gleiten↔Fliegen im Rennen.
- [x] **F5 · Flügelansatz** (Review 6). Hinterer Membranpunkt bleibt am Rumpf in Flug, Liegen und Kampf; `fluegelTief` trennt innen/Hand.
- [x] **F6 · Liegepose** (Review 7). Knöchel am Boden, waagrechte Sohlen, Halsbeugung ohne Kinnknick, Schlangen leicht eingerollt, Wyvern-Rumpf geneigt, Innenkante der Beinhaut.
- [x] **F7 · Boxtür und Übergänge** (Review 8). Fressen mit Türkante am Rücken (853b6c31), `stufen.ts` geprüft (kein Versatz, nur Kommentar), innere Schatten beim Bewegungsstart weich eingeblendet und Rückweg ins Standbild überblendet (501161d5, 2f82687b).
- [ ] **F8 · Ladezeit** (Review 3 und 4). Ziel: Zuchtbuch und Stall nicht langsamer als vor E4/E5 (Werte in den Beobachtungen). Kopfschnitt je Kopf cachen, Gliederfigur je Aussehen teilen, Rücklesen (`maskeAus`, Probe) vermeiden, Gesamtschatten bei 1×, persistente WebGL-Puffer, `ohneKiefer`/`ohneKopfZu` für Standbilder, Kammelemente in einem Durchgang, größere Figur per Mip-Stufe nutzen. Beleg: Messung vorher/nachher, Rennen 60 Bilder/s.
