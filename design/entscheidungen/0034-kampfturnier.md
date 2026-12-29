# 0034 – Kampfturnier in Woche 11: K.-o.-Baum, Verlängerungsgang und Turnierpokal

- Status: angenommen (alle Wahlen unter „Vorläufig, abzunehmen“ vom Auftraggeber am 2026-12-07 abgenommen; was spätere ADRs ändern, gilt dort. Vorher: Kernentscheidungen A1–A4 vom Auftraggeber am 2026-11-24 entschieden; die übrigen Wahlen unter „Vorläufig, abzunehmen“)
- Datum: 2026-11-24
- Ändert: [ADR 0033](0033-kampfliga.md) (Woche 11 von `frei` auf `turnier`; Skizze „Schritt 2“ umgesetzt; `Wettbewerbsmodus` von der Disziplin an die Veranstaltung verlagert)
- Geändert durch: [ADR 0041](0041-meisterschaften-ueber-das-jahr.md) (das Kampfturnier läuft an der Kampfmeisterschaft in Woche 23 nach allen sieben Spieltagen; Woche 11 ist ein Spieltag), [ADR 0068](0068-jeden-start-selbst-fuehren.md) (jeder Start selbst führbar)
- Ergänzt: [ADR 0028](0028-kampf-baenderkampf.md), [ADR 0023](0023-trophaeenzimmer-im-kern.md) (`turnierpokal`), [ADR 0014](0014-ein-selbst-gefuehrter-start-je-veranstaltung.md) (`SELBST_GEFUEHRT_JE_FESTTAG`), [ADR 0027](0027-rivalen-mit-gesichtern.md)
- Betrifft: [Wettbewerbe](../systeme/wettbewerbe.md#kampf-arena), [Beobachtungen](../beobachtungen/wettbewerbe.md#kampfliga-adr-0033)

## Kontext

Mit [ADR 0033](0033-kampfliga.md) entstand die Kampfliga an den sieben gewöhnlichen Festtagen; Woche 11 (Meisterschaft) blieb vorläufig frei (`FesttagDef.kampf: 'frei'`), weil das Turnier zur Jahresmitte samt eigenem Pokal als **Schritt 2** geplant war.

Am 2026-11-24 hat der Auftraggeber die vier offenen Leitentscheidungen getroffen (mit Datum markiert):

- **A1 (Kraft und Blessur zwischen den Turnierrunden, Auftraggeber 2026-11-24):** Jede Runde (`viertelfinale`, `halbfinale`, `finale`) startet wieder mit voller Kraft und drei Bändern. Eine Blessur wird nur nach einem Ausscheiden ab mindestens zwei Bändern Rückstand (`BLESSUR.abRueckstand`) gewürfelt – nicht nach einem gewonnenen Finale und nicht bei knapper Niederlage.
- **A2 (Nennung und Selbstführen, Auftraggeber 2026-11-24):** Wie die Kampfliga belegt das Kampfturnier keinen der drei Festtags-Nennplätze (`NENNUNGSLIMIT`) und darf **zusätzlich** zu einem selbst geführten Start im Feld selbst gekämpft werden (`SELBST_GEFUEHRT_JE_FESTTAG = { feld: 1, kampf: 1 }`). Weiterhin gilt: höchstens ein Starter je Gestüt (`einerJeGestuet`) und höchstens ein Start je Drache am selben Festtag.
- **A3 (Gleichstand im K.-o.-Kampf, Auftraggeber 2026-11-24):** Steht es nach `KAMPF.gaenge` (7 Gängen) nach Bändern unentschieden, geht der Kampf im K.-o.-Modus (`ko: true`) in den **Verlängerungsgang** (Sudden Death): Das nächste abgerissene Band entscheidet sofort. Nach höchstens `KAMPF.verlaengerungMax = 5` Verlängerungsgängen greift als Rückfall `wertung` und danach der höhere Setzplatz (`koSieger`).
- **A4 (Turnierpokal, Auftraggeber 2026-11-24):** Jede Ligastufe erhält ihren eigenen Turnierpokal (`dorf`, `regional`, `koeniglich`), der sich sichtbar von Ligapokal und Meisterpokal unterscheidet (erzeugt via Nano Banana / `image-generator` nach Freigabe vom 2026-11-22).

## Entscheidung

1. **`Wettbewerbsmodus`-Umbau:** `DisziplinDef.modus` wird zu `Jahreswertungsmodus` (`'feld' | 'liga'`) verengt, weil die Jahreswertung je Disziplin gerechnet wird. Die jeweilige **Veranstaltung** trägt `Veranstaltung.modus: Wettbewerbsmodus` (`'feld' | 'liga' | 'turnier'`). Alle gemeinsamen Modus-Regeln stehen an einer Stelle in `WETTBEWERBSMODUS` (`packages/kern/src/spiel/daten/wettbewerb.ts`): `belegtNennung`, `einerJeGestuet`, `selbstGruppe`, `inLigatabelle`, `inJahreswertung`, `tagessiegAusschnitt`, `ko`. Die doppelte Regel für Kampf-Aushängeschilder liegt als `istGesetztImKampf` in `kampfliga-plan.ts`.
2. **Woche 11 (`FesttagDef.kampf: 'turnier'`):** An jedem elften Festtag im Jahr entstehen je Liga ein Kampfturnier (`LIGEN[liga].kampfturnier`), geerbt mit `meisterschaft: true` und dem 1,5-fachen Preisgeld der Meisterschaft (`MEISTERSCHAFT`). `SPIELTAG_WOCHEN` bleibt bei den sieben übrigen Festtagen; `ligatabelleBisWoche(stand, liga, jahr, vorWoche)` liefert den Tabellenstand vor Woche 11 als Setzliste (bei 7 gewerteten Spieltagen davor genau die 4 vorher liegenden Spieltage der Hinrunde).
3. **K.-o.-Baum und Rundenfortschritt (`kampfturnier.ts`):** Acht Starter (eigenes Gestüt + sieben Ligamitglieder aus `ligaMitglieder`) werden nach Setzplatz gepaart (`TURNIER_PAARUNGEN`: 1–8, 4–5, 2–7, 3–6). `neuesTurnier` legt das Viertelfinale auf `Start.turnier`. Gespielt wird Runde für Runde über `werteTurnierRundeAus(stand, startId, ausfuehrung)`:
   - Bei Sieg im Viertel- oder Halbfinale (`weiter: true`) speichert der offene `Start` den fortgeschriebenen Baum (`Start.turnier`); das Spiel kann zwischen den Runden jederzeit verlassen und später weitergeführt werden.
   - Bei Niederlage oder im Finale (`weiter: false`) werden alle übrigen NPC-Paarungen des Baums deterministisch zu Ende simuliert (`simuliereNpcTurnierMatch`, eigener Zufallsstrom), der Start über `schliesseStartAb` abgeschlossen und `StartErgebnis.turnier` gespeichert.
   - Ohne eigenen Start simuliert `turnierStatusImJahr` nach Woche 11 einen Baum der sieben Ligamitglieder mit einem Gastkämpfer auf Setzplatz 8 (für Spielplan-Anzeige und Zeitungsausschnitt).
4. **Verlängerungsgang (`minispiele/kampf.ts`, `wettbewerb-kampf.ts`, `KampfSpiel.svelte`):** Über `Kampfaufgabe.ko = true` laufen bei Bandgleichstand nach Gang `KAMPF.gaenge` weitere Gänge bis zum ersten Bandunterschied bzw. höchstens `KAMPF.gaenge + KAMPF.verlaengerungMax`. `npcKampf` nutzt dieselbe Logik. Im Minispiel zeigt ein Banner den Verlängerungsgang deutlich an.
5. **Preise, Titel, Rivalen und Pinnwand:**
   - Turnier-Plätze nach Runden: Turniersieg = Platz 1, Finalniederlage = Platz 2, Halbfinalniederlage = Platz 3, Viertelfinalniederlage = Platz 5.
   - Platz 1 verleiht den **`turnierpokal`** (`TrophaeenArt`, Schlüssel `turnier:<veranstaltungId>`, groß ab `regional`, Bild `trophaee-turnierpokal-<liga>.webp` + `-schatten.webp`) sowie den Meistertitel im Kampf; Plätze 2 und 3 geben wie im Feld eine Rosette, Ruf (über `platzRufBerechnen`, Bestplatz je Festtag) und `zuchtRufDeckel`. Championtitel zählt Meistersiege bzw. Ligapokale wie gehabt.
   - Kämpfe in `StartErgebnis.turnier` lösen `zweikampf`-Begegnungen (`rivalen.ts`) und zählen für alle direkt bestrittenen Runden; gewinnt ein bereits begegneter Rivale mit Gesicht das Turnier, hängt ein Zeitungsausschnitt (`AusschnittAnlass 'turnier'`) an der Pinnwand.
6. **Spielstand:** Kein Versionssprung nötig. Neue Felder sind optional (`Start.turnier`, `StartErgebnis.turnier`, `TurnierVerlaufEintrag.verlaengerung`, `Pokal.turnier`), dazu der neue `TrophaeenArt`-Wert `'turnierpokal'` und `AusschnittAnlass 'turnier'`. Eingefrorene Altstände wie `version-6-kampfrangliste.json` (`turnier === undefined`) behalten ihren `'meisterpokal'` und laden weiter.
7. **Oberfläche:** `AnschlagbrettFenster.svelte` zeigt auf dem Kampf-Plakat der Meisterschaft Setzplatz, Erstrundengegner und Turnierpreisgeld, `KampfligaTeil.svelte` markiert Woche 11 (`data-turniertag`) mit Turniersieger oder aktuellem Stand. `MinispielFenster.svelte` blendet vor jeder Turnierrunde die K.-o.-Baum-Übersicht (`TurnierBaumTeil.svelte`) ein; `ErgebnisFenster.svelte` zeigt nach Turnierende den vollständigen K.-o.-Baum mit Bandständen und Verlängerungsgängen (`n. V.`).

## Vorläufig, abzunehmen

| Frage | Wahl | Begründung |
|---|---|---|
| Setzbaum-Paarung | 1–8 / 4–5 (oben) und 2–7 / 3–6 (unten) | Üblicher 8er-K.-o.-Baum; Nr. 1 und Nr. 2 treffen frühestens im Finale aufeinander |
| Basis der Setzliste | `ligatabelleBisWoche(..., v.woche)` | Spiegelt die aktuelle Form aus den bereits absolvierten Spieltagen vor Woche 11 |
| Platzierungen und Preisgeld | 1 / 2 / 3 / 5; Preisgeld 1,5× der Liga (`MEISTERSCHAFT`) | Konsistent zu den übrigen Meisterschaften der Woche 11; beide Halbfinalisten teilen Rang 3 ohne Spiel um Platz 3 |
| Auszeichnung Plätze 2 und 3 | Rosette und Ruf über `platzRufBerechnen`, `zuchtRufDeckel` | Gleichlaufend zu Schau/Rennen/Zielschießen; nur Platz 1 bekommt den neuen `turnierpokal` |
| Größe des Turnierpokals | `grossAb: 'regional'` (Dorf normal, Regional und Königlich groß im oberen Fach) | Entspricht der Aufstellung von Regional- und Königlichen Einzelstücken |
| Verlängerungsgang-Cap | `KAMPF.verlaengerungMax = 5`, danach `wertung`, dann Setzplatz | Verhindert endlose Patt-Schleifen im Minispiel und bei Simulationen (`abwehr` vs. `abwehr`) |
| Turnier ohne eigenen Start | NPC-Turnier der 7 Ligamitglieder + Gastkämpfer auf Platz 8 (`turnierStatusImJahr`) | Spielplan und Zeitungsausschnitt zeigen auch dann einen echten Turniersieger |
| Texte und Katalog | `kampfturnier`, `turnierpokal`, `AUSSCHNITT_TEXTE.turnier`, `startAusgangText` | Knapp und zustandsbezogen nach `texte-und-hilfen.md` |
