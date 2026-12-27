# 0036 – K.-o.-Kampfmodus mit Lebenspunkten und variablem Schaden (Turnier & Abenteuer)

- Status: umgesetzt (alle Entscheidungen vom Auftraggeber am 2026-12-01 abgenommen und auf `main` implementiert)
- Geändert durch [ADR 0061](0061-echtzeit-kampf.md): Der K.-o.-Kampf läuft in Echtzeit statt in Gängen.
- Datum: 2026-12-01
- Geändert durch: [ADR 0037](0037-mechanik-entschlackung-vor-1-0.md) – was dort entschieden ist, gilt vor diesem ADR
- Ergänzt: [ADR 0028](0028-kampf-baenderkampf.md), [ADR 0032](0032-abenteuer-fuer-1-0-horn-bannstuecke-szenenbilder.md), [ADR 0034](0034-kampfturnier.md)
- Betrifft: [Wettbewerbe](../systeme/wettbewerbe.md#kampf-arena), [Abenteuer](../systeme/abenteuer.md), [Roadmap](../roadmap-archiv.md#phase-6--feinschliff-und-veröffentlichung-erledigte-punkte)

## Kontext

Bisher nutzt jeder Kampf im Spiel die Bänderkampf-Mechanik ([ADR 0028](0028-kampf-baenderkampf.md)): drei Turnierbänder (Hals, Flanke, Schweif) und höchstens sieben Gänge (im Turnier ergänzt um bis zu fünf Verlängerungsgänge bei Gleichstand, [ADR 0034](0034-kampfturnier.md)). In Abenteuern gegen wilde oder übernatürliche Gegner (wilder Wyvern am Steinkreis, Skelettdrache Grauschwinge in der Gruft) wirken bunte Turnierbänder und Bänder-Texte fremd; auch das große K.-o.-Turnier in Woche 11 soll sich spürbar vom sportlichen Liga-Alltag abheben.

Leitentscheidungen des Auftraggebers (2026-12-01):
1. **Zwei Kampfarten:** Die reguläre **Kampfliga** (7 gewöhnliche Festtage je Jahr) bleibt beim sportlichen **Bänderkampf** (`baender`). Das **Kampfturnier in Woche 11** sowie **beide Abenteuer-Kampfproben** (**Grauschwinge in der Gruft** und **wilder Wyvern am Steinkreis**) werden auf einen echten **K.-o.-Kampf ohne Bänder** (`ko`) umgestellt.
2. **Volle Lebenspunkte-Leiste mit variablem Schaden:** Statt fester 3 Bänder hat jeder Drache eine Lebenspunkte-/Standhaftigkeits-Leiste (LP). Jeder gewonnene Gang zieht je nach Überlegenheit variabel LP ab, bis ein Drache K.-o. geht (LP = 0).

### Bestandsaufnahme aller Kampf-Anlässe im Spiel

| Anlass | Ort im Code | Kampfart nach Umbau |
|---|---|---|
| **Kampfliga** (7 Festtage/Jahr) | `wettbewerb-wertung.ts`, `kampfliga.ts` | **`baender`** (bleibt Bänderkampf) |
| **Kampfturnier** (Woche 11, 8er-K.-o.-Baum) | `kampfturnier.ts`, `wettbewerb-wertung.ts` | **`ko`** (HP-Leiste, kein Band) |
| **Abenteuer-Probe „Am Steinkreis bestehen“** (Wilder Wyvern) | `abenteuer-probe.ts` (`steinkreis`) | **`ko`** (HP-Leiste, kein Band, kein Richter) |
| **Abenteuer-Probe „Vor Grauschwinge bestehen“** (Skelettdrache) | `abenteuer-probe.ts` (`gruft`) | **`ko`** (HP-Leiste, kein Band, kein Richter) |
| **Übungskampf am Kampfring** (inkl. Zweispieler) | `trainingsplatz.ts` | Standard `baender`, optional Umschalter `baender` / `ko` (abzunehmen) |
| **Entwicklerseite** (`probeKampfaufgabe`) | `wettbewerb-kampf.ts`, `Minispiele.svelte` | Beide Arten testbar |

Weitere Kampf-Veranstaltungen gibt es im Spiel nicht.

## Geplante Umsetzung

### 1. Kern (`packages/kern`)

1. **Aufzählung & Datentabelle (`id-typen.ts`, `daten/minispiele.ts`):**
   - `export type Kampfart = 'baender' | 'ko';` (Compiler-erzwungene Vollständigkeit über `switch` mit `never`, Kern-Regel 3).
   - Neue Stellwerte-Tabelle `KAMPF_KO` in `packages/kern/src/spiel/daten/minispiele.ts`:
     - `lp: { grund: 80, jeKonstitution: 0.4, jePanzerung: 0.2 }` (ergibt ca. 100–130 LP; zähe Drachen halten spürbar mehr aus).
     - `schaden: { basis: 22, steigung: 32, min: 16, max: 52 }` – Schaden aus dem wirksamen Werteverhältnis `v = siegerWert / verliererWert`: `Math.round(clamp(basis + (v - KAMPF.patt) * steigung, min, max) * kommandoFaktor[k])`. Knapper Sieg ≈ 18–24 LP, klarer Sieg ≈ 28–38 LP, überlegener Sieg ≈ 42–52 LP → durchschnittliche Kampfdauer ~4–7 Gänge.
     - `kommandoFaktor`: leichte Gewichtung je siegreichem Kommando (z. B. `vorstoss: 1.08`, `odem: 1.08`, `abwehr: 0.88`, `ausweichen: 0.96`), sodass offensive Kommandos wuchtiger treffen als defensive Konter.
     - `streifschaden: 0` (bei `standgehalten`; optional 4–5 LP gegen lange Patt-Serien, siehe offene Punkte).
     - `maxGaenge: 15` (Sicherheits-Obergrenze gegen endlose `abwehr`–`abwehr`-Schleifen; danach entscheidet der höhere verbleibende LP-Anteil `lp / lpMax`, dann `wertung`, im Turnier danach Setzplatz).
2. **Aufgabe & Kampfverlauf (`minispiele/kampf.ts`):**
   - `Kampfaufgabe.art?: Kampfart` (Standard `'baender'`, damit bestehende Aufrufer und Alt-Tests unberührt bleiben).
   - `Kaempfer.werte` erhält `lp: number` (aus `kampfwerte()` abgeleitet) bzw. `lpMax` auf `Kaempfer`.
   - `Seite` trägt `lp: number` (und `lpMax` kommt aus `Kaempfer`; im Bänderkampf bleibt `baender` führend, im K.-o.-Kampf `lp`).
   - `Gang` trägt zusätzlich `schaden: { readonly eigen: number; readonly gegner: number }` (0 im Bänderkampf bzw. bei Patt/Abwarten).
   - **Mut-Wirkung im Rückstand (`wirksam`):** Im Bänderkampf wie bisher je verlorenem Band (`andere.baender - seite.baender`); im K.-o.-Kampf proportional zum LP-Rückstand `Math.max(0, andere.lp / andereMax - seite.lp / meinMax) * KAMPF.baender`, damit dieselbe `KAMPF.gehorsam`-Skala wirkt.
   - **Ende & Wertung (`fuehreKampf`, `ergebnisAus`, `koSieger`):**
     - Im K.-o.-Kampf endet der Kampf sofort bei `eigen.lp <= 0 || gegner.lp <= 0` oder nach `KAMPF_KO.maxGaenge`.
     - `ergebnisAus`: Sieger ist, wer noch LP hat (bzw. bei `maxGaenge` den höheren LP-Anteil `lp / lpMax` behält); `KAMPF_PUNKTE.sieg` (100) bleibt als Sieg-Schwelle erhalten, sodass `abenteuer-probe.ts` (`schwelle = KAMPF_PUNKTE.sieg`) und gespeicherte Wertungen bruchfrei weiterarbeiten.
     - `koSieger`: vergleicht bei `art === 'ko'` zuerst Rest-LP-Anteil, dann `wertung`, dann Setzplatz.
   - **Piloten (`gangwert`, `erzeugePilot`, `aufmerksamerZug`):**
     - `gangwert` rechnet im K.-o.-Modus mit dem erwarteten relativen Schaden `(schadenAnGegner / gegnerMax)` minus `(schadenAnMir / eigenMax)`, plus hohem K.-o.-Bonus bzw. K.-o.-Malus, wenn ein Zug den Kampf sofort beendet oder riskiert.
     - `kampf-abstimmung.ts` um einen `--ko`-Lauf erweitern, um Kampfdauer (Ziel 4–7 Gänge), Leselohn (`aufmerksamerZug` vs. `sauber` vs. `zufall`) und Artenbalance im K.-o.-Modus zu verifizieren.
3. **Turnier, Blessur & Abenteuer-Proben (`wettbewerb-wertung.ts`, `wettbewerb-kampf.ts`, `kampfturnier.ts`, `abenteuer-probe.ts`, `blessur.ts`):**
   - `WETTBEWERBSMODUS.turnier`: setzt `art: 'ko'` (statt nur Verlängerungsgänge auf Bändern); auch `npcKampf` im Turnierbaum simuliert mit `art: 'ko'`.
   - `PROBEN_KULISSEN.steinkreis` und `PROBEN_KULISSEN.gruft`: erhalten `art: 'ko'` (und eine neutrale bzw. passende Kampfregel ohne Bänder-Bezug).
   - **Blessur im Turnier (`blessur.ts`, ADR 0034 A1):** Beim Ausscheiden nach deutlicher K.-o.-Niederlage (Gegner behält ≥ 50 % LP, analog zu ≥ 2 Bändern Rückstand); im Abenteuer-Kampf wie bisher ohne Turnier-Blessur.
   - **Spielstand (Kern-Regel 5 – kein Versionssprung nötig):** `TurnierVerlaufEintrag` bekommt optionales `lp?: { readonly eigen: number; readonly gegner: number; readonly eigenMax: number; readonly gegnerMax: number }`; bestehende `baender`-Felder bleiben für Altstände erhalten.

### 2. Darstellung (`packages/darstellung`)

- **K.-o.-Endhaltung (`packages/darstellung/src/figur/kampf.ts`):** Eine neue End-Bewegung `'niedergesunken'` (oder `'ko'`), bei der der besiegte Drache erschöpft zu Boden sinkt und den Kopf ablegt (passt sowohl zum K.-o.-Turnier ohne Gewalt als auch exakt zu Grauschwinges Finaltext *„Friedlich legt er den Kopf ab“*).
- **Bänder-Schalter:** `zeichneFigur` unterstützt `baender: null` bereits vollständig – keine Änderung an `baender.ts` nötig.

### 3. Oberfläche (`packages/app`)

1. **Kampfbühne & Figuren (`KampfSpiel.svelte`, `zeichnen.ts`, `figur.ts`):**
   - Bei `aufgabe.art === 'ko'`:
     - Figuren zeichnen **ohne Bänder** (`baender: null`, keine `abriss`-Animation, keine Bänder im Sand).
     - Kopfleiste zeigt statt der 3 Band-Punkte eine deutliche **Lebenspunkte-Leiste** (`84 / 112 LP`, rot/warm getönt, mit sanftem Übergang beim Treffer) neben der Kraftleiste; Prüf-Haken `data-lp-eigen` und `data-lp-gegner`.
     - Schwebende Schadensanzeige (`−34`) in der Trefferphase auf der Bühne über dem getroffenen Drachen; am Ende sinkt der Verlierer nieder (`niedergesunken`), der Sieger jubelt.
     - Die Gangzahl-Anzeige in der Mitte zeigt schlicht `Gang 3` (ohne „von höchstens 7“ und ohne Verlängerungs-Banner).
2. **Texte & Vorschau (`texte.ts`, `Kampf.svelte`, `TurnierBaumTeil.svelte`, `ErgebnisFenster.svelte`, `katalog.ts`):**
   - Eigene K.-o.-Texte für Gangbericht (*„Treffer für …: Grauschwinge verliert 34 LP.“*), Kampfende (*„K.-o.-Sieg!“* / *„Besiegt – … sinkt erschöpft zu Boden.“*), Vorschau-Hinweise (keine „3 Bänder“-Regelzeile, keine „Bänderjagd“-Beschreibung bei Abenteuer-Kämpfen).
   - `TurnierBaumTeil.svelte` und `ErgebnisFenster.svelte` zeigen bei Turnierrunden mit `lp` den K.-o.-Ausgang (z. B. `K. o. · 42 LP` oder `Gang 5 · K. o.`) und fallen für ältere gespeicherte Spielstände sauber auf `baender` zurück.
   - Katalog (`katalog.ts`): Bänderkampf (Liga) vs. K.-o.-Kampf (Turnier & Abenteuer) kurz erklären.
3. **Prüfungen (`packages/kern/test/`, `packages/app/test/`, `packages/app/pruefung/`):**
   - Unit-Tests für `kampf.ts` im K.-o.-Modus (variabler Schaden steigt mit Überlegenheit, Kampf endet bei `lp <= 0`, `maxGaenge`-Rückfall, Determinismus, Piloten-Qualität `ideal > aufmerksam > sauber > zufall`, Turnierbaum mit LP, Grauschwinge- & Steinkreis-Proben).
   - Oberflächen-/Durchspielprüfung für `?demo=turnier` und `?demo=grauschwinge` am Bildschirmfoto abnehmen.

## Entscheidungen des Auftraggebers (2026-12-01)

| Frage | Entschieden (2026-12-01) |
|---|---|
| Lebenspunkte-Formel | **Attributabhängig (~100–130 LP):** `80 + 0,4·Konstitution + 0,2·Panzerung` |
| Streifschaden bei `standgehalten` | **Skalierter Streifschaden:** richtet sich nach der wirksamen Stärke des Angriffs und dem passenden Verteidigungswert des Ziels (`abwehr` gegen Vorstoß/Odem, `ausweichen` gegen Ausweichen; reine `abwehr` verursacht keinen eigenen Streifschaden) |
| Ringregel im K.-o.-Turnier | **Neutrale Turnierkämpfe ohne Ringregel-Bonus** (`ringregel: null`, genau wie die beiden Abenteuer-Kampfproben) |
| Übungskampf am Kampfring | **Umschalter „Bänderkampf / K.-o.-Kampf“** anbieten (Standard: Bänderkampf; im K.-o.-Modus neutral ohne Ringregel-Bonus) |

## Konsequenzen

- **Positiv:** Abenteuer-Kämpfe (Grauschwinge, wilder Wyvern) wirken atmosphärisch stimmig ohne bunte Turnierbänder; das Woche-11-Turnier bekommt einen eigenständigen dramatischen Charakter gegenüber der Liga; Konstitution und Panzerung werden als Zuchtziele für K.-o.-Kämpfe noch greifbarer; keine Spielstand-Migration nötig.
- **Risiko / Aufwand:** Balancing der Schadenskurve und LP-Skala muss per `kampf-abstimmung.ts` und Grauschwinge-Schwierigkeitskurve (0–6 gelöste Bannstücke) sauber geprüft werden, damit weder One-Shots noch endlose 15-Gänge-Kämpfe entstehen.
