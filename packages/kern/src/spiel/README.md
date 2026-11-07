# Spielzustand und Spielregeln (Vertical Slice)

Reine, deterministische Logik ohne DOM. Alles wird über `@drachen/kern` exportiert.

## Grundprinzip

- Der `Spielstand` ist reines JSON (Versionsfeld `version`, Zufallszustand `zufall: { seed, zaehler }`).
- **Jede Aktion ist eine reine Funktion**: `aktion(stand, …) → neuer stand` (oft mit Zusatzergebnis). Der alte Stand wird nie verändert – die App kann ihn einfach in einem `$state` ersetzen.
- Unzulässige Aktionen werfen `Spielfehler` (`code` für die Logik, `message` auf Deutsch für die Anzeige). Für Buttons gibt es Prüffunktionen, die den Grund liefern oder `null`: `pruefeVerpaarung`, `pruefeStart`.
- Zeit: absolute Woche `stand.woche` (0 = Jahr 1, Woche 1). `kalender(woche)` → `{ jahr, wocheImJahr, jahreszeit }`, 24 Wochen je Jahr.
- Der Spieler sieht nicht alles: Für Anzeigen immer `sichtbareInfo` verwenden, nicht die Rohdaten in `stand.drachen`.

## Spielstart, Woche, Speichern

| Funktion | Zweck |
|---|---|
| `neuesSpiel(seed, { gestuetName? })` | Start-Gestüt: 5 Gründer (Glutdrache ♀♂, Wyvern ♂, Funkendrache ♀♂ mit Lehrgen Albino A/a), 1500 Gold, 6 Stallplätze, Stallbursche, Händlerangebot |
| `beendeWoche(stand) → { stand, bericht }` | Offene Starts (Coach), Fütterung/Wachstum/Training, Kosten, Schlupf, Jahreszeit, Markt; `bericht.ereignisse` (Text + `art` + `drachenId`) und `bericht.finanzen` |
| `serialisiere(stand)` / `deserialisiere(text)` | Speichern/Laden mit Formatprüfung, Version und `MIGRATIONEN` |
| `setzeAssistenzmodus(stand, an)` | Barrierefreiheit: Spieler-p ist immer 0,5 |

## Drachen anzeigen

| Funktion | Zweck |
|---|---|
| `stallDrachen(stand)` | eigene Tiere (Verkaufte bleiben mit `status: 'verkauft'` im Zuchtbuch) |
| `sichtbareInfo(stand, id, notizbuch?)` | alles Sichtbare: Aussehen (mit Wachstum), Attribute als `WertAnzeige` (`stufe` 1–5, `spanne` oder `exakt`), Wesen/Zucht in Stufen, Eltern/Großeltern, Inzucht, Trägerstatus, bekannte Genotypen (`quelle`: Gerät, Zertifikat, erschlossen), Titel, Ergebnisse, Plan |
| `zuchtnotizbuch(stand)` | erschlossene Mendel-Genotypen (ALB, HORN, PAT, DORS, TAIL); bei vielen Tieren einmal berechnen und an `sichtbareInfo` übergeben |
| `aussehenVon(drache, woche)` | `Aussehen` für die Darstellung (Jungtiere kleiner, Futter-Pigmente) |
| `lebensphase(drache, woche)`, `belegteStallplaetze(stand)`, `brutkammerInfo(stand)` | Hilfen für Listen |

## Zucht und Aufzucht

| Funktion | Zweck |
|---|---|
| `verpaarungsvorschau(stand, mutter, vater)` | Kreuzbarkeit, erwartete Inzucht, Gelegechance, Eier je Gelege, Hinderungsgrund |
| `verpaareDrachen(stand, mutter, vater) → { stand, ergebnis }` | Gelege in die Brutkammer (`ergebnis.erfolg`, `ergebnis.text`) |
| `setzeBruttemperatur(stand, °C)` | 26–36 °C: Brutdauer (3/2/1 Wochen), ab 32 °C Umkehr zu Weibchen, außerhalb 28–34 °C schlechterer Schlupf |
| `legePlanAn`, `aenderePlan`, `weisePlanZu(stand, planId \| null, ids)`, `setzeStandardplan(stand, phase, planId)`, `entfernePlan` | Futter- und Trainingspläne pro Drache oder Gruppe; ohne eigenen Plan gilt der Standardplan der Lebensphase |
| `versorgung(plan, phase, jahreszeit)` | Deckung je Nährstoff und Kosten – für eine Plananzeige |
| Daten: `FUTTER`, `TRAINING`, `START_PLAENE` | 5 Futtersorten (Nährstoffvektor, Preis, Saisonfaktor), Training Rennen/Schau |

## Wettbewerbe (ADR 0002)

1. `veranstaltungenInWoche(stand.woche)` bzw. `kalenderVorschau(stand, wochen)`.
2. `bereiteStartVor(stand, veranstaltungId, drachenId) → { stand, vorbereitung }`: zahlt die Startgebühr, prüft das Nennungslimit (3). Die `vorbereitung` enthält alles fürs Minispiel: `drache.aussehen`, `werte` (z. B. Geschwindigkeit, Wendigkeit, Ausdauer, Masse bzw. Standardtreue, Glanz, Gelassenheit), `basiswert`, `korridor`, `gegner` (7 NPCs mit Art, Basiswert und Ergebnis), `coach` (Name, Skill, erwartetes p), `assistenzmodus`.
   `startvorbereitung(stand, startId)` liefert dieselbe Vorbereitung für einen offenen Start später erneut (z. B. nach dem Neuladen der App).
3. `werteStartAus(stand, startId, p)` mit `p ∈ [0, 1]` aus dem Minispiel oder `'coach'` → `{ stand, ergebnis }` mit Platz, Rangliste, Preisgeld und Ruf.

Nicht ausgewertete Starts löst `beendeWoche` mit dem besten Coach auf.

## Markt, Labor, Personal

| Funktion | Zweck |
|---|---|
| `angebotsInfo(stand, angebotId)` | was man vor dem Kauf sieht: Aussehen, grobe Art, Alter, Zertifikate, Preis |
| `kaufeDrache(stand, angebotId)` | braucht Geld und einen freien Stallplatz |
| `pruefeKauf(stand, angebotId)` | Grund, warum ein Kauf nicht geht, oder `null` (für Knöpfe) |
| `verkaufspreis(stand, id)`, `verkaufeDrache(stand, id) → { stand, erloes, rufAenderung }` | Preisformel mit Marktsättigung |
| `baueStallplatz(stand)`, `stallplatzPreis(stand)` | Ausbau der Stallungen |
| `kaufeGeraet(stand, 'messstand' \| 'pigmentprisma' \| 'blutprobenkasten' \| 'erbfolgeAbakus')` | Geräte (`GERAETE` mit Preisen) |
| `personalKandidaten(stand)`, `stellePersonalEin`, `entlassePersonal` | Coaches (Rennen/Schau) und Wissenschaftler (Talentspäher, Tierärztin; Stufe 1–2 → Spannen, 3 → exakt) |
| `prognose(stand, mutter, vater)` | nur mit Erbfolge-Abakus und nur für Loci, die bei beiden Eltern bekannt sind; sonst in `unbekannteLoci` („?“) |
