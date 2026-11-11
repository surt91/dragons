#!/usr/bin/env python3
"""
Variante D: kopiert packages/kern/src nach d/kern und ändert dort genau zwei Stellen in spiel/wettbewerb.ts,
die sich nicht per Daten-Override umsetzen lassen:

1. Schau-Ligen parallel: Ist `KALENDER.ligaSchau` gesetzt (z. B. { regional: [5, 8, …], koeniglich: [8, 14, …] }),
   findet in jeder Schauwoche eine Dorfschau statt und in den genannten Wochen zusätzlich je eine Schau der
   höheren Liga (eigene ID mit Liga-Suffix). Ohne `ligaSchau` bleibt alles wie im Original.
2. Altersfaktor auch auf den Schau-Basiswert, wenn `SCHAU.altert` gesetzt ist.

Die Daten (Rassestandard, NPC-Felder, dritte Liga, Kalender) setzt d/overrides.ts zur Laufzeit.
Aufruf (aus dem Verzeichnis langzeit/): python3 d/erzeuge-kern-d.py
"""
import pathlib, shutil, subprocess

hier = pathlib.Path(__file__).resolve().parent
quelle = hier.parents[4] / 'packages' / 'kern' / 'src'
ziel = hier / 'kern'
if ziel.exists():
    shutil.rmtree(ziel)
shutil.copytree(quelle, ziel)

datei = ziel / 'spiel' / 'wettbewerb.ts'
t = datei.read_text()

def ersetze(alt, neu):
    global t
    assert alt in t, alt[:80]
    t = t.replace(alt, neu, 1)

# Altersfaktor importieren
ersetze("  aussehenVon, auspraegung, eigenerDrache,", "  altersfaktor, aussehenVon, auspraegung, eigenerDrache,")

# 1. Kalender: Schau-Ligen parallel
ersetze("""  if ((KALENDER.schauWochen as readonly number[]).includes(wocheImJahr)) {
    const klassen: readonly SchauKlasse[] = ['offen', ...SLICE_ARTEN];
    const klasse = klassen[(jahr + wocheImJahr) % klassen.length]!;
    const ort = jahreszeit === 'winter' ? 'Hallenschau' : liga === 'regional' ? 'Sommerschau' : 'Dorfschau';
    ergebnis.push({
      id: `J${jahr}-W${wocheImJahr}-schau`, woche, disziplin: 'schau', liga, klasse,
      name: `${ort} (${klasse === 'offen' ? 'offene Klasse' : ARTEN[klasse].name})`,
      startgebuehr: l.startgebuehr, preisgeld, rufMindestens: l.rufMindestens,
    });
  }""", """  const ligaSchau = (KALENDER as unknown as { ligaSchau?: Readonly<Record<string, readonly number[]>> }).ligaSchau;
  if ((KALENDER.schauWochen as readonly number[]).includes(wocheImJahr)) {
    const klassen: readonly SchauKlasse[] = ['offen', ...SLICE_ARTEN];
    const klasse = klassen[(jahr + wocheImJahr) % klassen.length]!;
    const schauLiga: Liga = ligaSchau ? 'dorf' : liga;
    const ls = LIGEN[schauLiga];
    const ort = jahreszeit === 'winter' ? 'Hallenschau' : schauLiga === 'regional' ? 'Sommerschau' : 'Dorfschau';
    ergebnis.push({
      id: `J${jahr}-W${wocheImJahr}-schau`, woche, disziplin: 'schau', liga: schauLiga, klasse,
      name: `${ort} (${klasse === 'offen' ? 'offene Klasse' : ARTEN[klasse].name})`,
      startgebuehr: ls.startgebuehr, preisgeld: ls.preisgeld.map((x) => Math.round(x * faktor)), rufMindestens: ls.rufMindestens,
    });
    for (const [hoehere, wochen] of Object.entries(ligaSchau ?? {})) {
      if (!wochen.includes(wocheImJahr) || !(hoehere in LIGEN)) continue;
      const lh = LIGEN[hoehere as Liga];
      ergebnis.push({
        id: `J${jahr}-W${wocheImJahr}-schau-${hoehere}`, woche, disziplin: 'schau', liga: hoehere as Liga, klasse,
        name: `${lh.name}e Schau (${klasse === 'offen' ? 'offene Klasse' : ARTEN[klasse].name})`,
        startgebuehr: lh.startgebuehr, preisgeld: lh.preisgeld.map((x) => Math.round(x * faktor)), rufMindestens: lh.rufMindestens,
      });
    }
  }""")
ersetze("""  const m = /^J(\\d+)-W(\\d+)-(schau|rennen)$/.exec(id);""", """  const m = /^J(\\d+)-W(\\d+)-(schau|rennen)(-\\w+)?$/.exec(id);""")

# 2. Altersfaktor auf die Schau
ersetze("""    basiswert: runde(Math.max(1, b * tagesform * erfahrung * (1 + SCHAU.praesentationBonus * d.praesentation))),""",
        """    basiswert: runde(Math.max(1, b * tagesform * erfahrung * (1 + SCHAU.praesentationBonus * d.praesentation)
      * ((SCHAU as unknown as { altert?: boolean }).altert ? altersfaktor(d, woche, phaenotyp) : 1))),""")

datei.write_text(t)
diff = subprocess.run(['diff', '-u', str(quelle / 'spiel' / 'wettbewerb.ts'), str(datei)], capture_output=True, text=True).stdout
(hier / 'kern-d.diff').write_text(diff)
print(f'Kopie in {ziel}, Diff in {hier / "kern-d.diff"} ({diff.count(chr(10))} Zeilen)')
