/**
 * Tests und Langzeit-Probe unter `node --cpu-prof`: Dauer je Testdatei (ganze Suite, dann die langsamsten einzeln und
 * wiederholt), Eigenzeit je Funktion der langsamsten Dateien und einer kleinen Langzeit-Probe.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join, relative } from 'node:path';
import { alsText, eigenzeiten, eigenzeitenVereinen, prozent, statistik, tabelle } from './auswertung.mjs';

const ZAHL_LANGSAM = 6;

function vitestJson(wurzel, dateien, extra = {}) {
  const ziel = join(extra.ordner ?? '/tmp', `vitest-${process.pid}-${Date.now()}.json`);
  const t0 = Date.now();
  const r = spawnSync('npx', ['vitest', 'run', ...dateien, '--reporter=json', `--outputFile=${ziel}`, ...(extra.argumente ?? [])],
    { cwd: wurzel, encoding: 'utf8', env: { ...process.env, ...(extra.env ?? {}) } });
  const wand = Date.now() - t0;
  if (r.status !== 0) throw new Error(`vitest scheiterte:\n${r.stderr.slice(-2000)}`);
  const j = JSON.parse(readFileSync(ziel, 'utf8'));
  rmSync(ziel, { force: true });
  return { wand, dateien: j.testResults.map((t) => ({ datei: relative(wurzel, t.name), ms: t.endTime - t.startTime })) };
}

/** Profile (`--cpu-prof`) eines Ordners lesen und zusammenfassen; nur Quellen des Repos, nicht vitest selbst. */
function profileLesen(ordner, wurzel) {
  const profile = readdirSync(ordner).filter((f) => f.endsWith('.cpuprofile')).map((f) => JSON.parse(readFileSync(join(ordner, f), 'utf8')));
  // nur Prozesse, die Tests rechneten (der Hauptprozess von vitest sammelt nur)
  return eigenzeitenVereinen(profile.map((p) => eigenzeiten(p, { wurzel })));
}

export async function kernMessen({ wurzel, ausgabe, wiederholungen = 5 }) {
  const ganz = vitestJson(wurzel, []);
  const langsam = [...ganz.dateien].sort((a, b) => b.ms - a.ms).slice(0, ZAHL_LANGSAM);
  const einzeln = [];
  for (const d of langsam) {
    const zeiten = [];
    for (let i = 0; i < wiederholungen; i++) zeiten.push(vitestJson(wurzel, [d.datei], { argumente: ['--maxWorkers=1'] }).dateien[0].ms);
    const ordner = join(ausgabe, `kern-${d.datei.replace(/[/.]/g, '_')}`);
    mkdirSync(ordner, { recursive: true });
    vitestJson(wurzel, [d.datei], { argumente: ['--maxWorkers=1', `--execArgv=--cpu-prof`, `--execArgv=--cpu-prof-dir=${ordner}`, '--execArgv=--cpu-prof-interval=250'] });
    const e = profileLesen(ordner, wurzel);
    einzeln.push({ datei: d.datei, inSuiteMs: d.ms, allein: statistik(zeiten), eigenzeit: { ...e, funktionen: e.funktionen.slice(0, 20), dateien: e.dateien.slice(0, 12) } });
  }
  // Langzeit-Probe, klein
  const probeOrdner = join(ausgabe, 'kern-langzeit-probe');
  mkdirSync(probeOrdner, { recursive: true });
  const probeZeiten = [];
  for (let i = 0; i < wiederholungen; i++) {
    const t0 = Date.now();
    const r = spawnSync(process.execPath, ['packages/kern/werkzeuge/langzeit-probe.ts', '--seeds', '2', '--jahre', '3', '--knapp'], { cwd: wurzel, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`Langzeit-Probe scheiterte: ${r.stderr.slice(-500)}`);
    probeZeiten.push(Date.now() - t0);
  }
  spawnSync(process.execPath, ['--cpu-prof', `--cpu-prof-dir=${probeOrdner}`, '--cpu-prof-interval=250', 'packages/kern/werkzeuge/langzeit-probe.ts', '--seeds', '2', '--jahre', '3', '--knapp'], { cwd: wurzel });
  const probe = profileLesen(probeOrdner, wurzel);

  const zeilen = [`== Kern und Tests (ganze Suite ${Math.round(ganz.wand / 100) / 10} s Wandzeit, ${ganz.dateien.length} Dateien)`,
    tabelle(['Datei', 'in der Suite', 'allein (1 Worker)'], einzeln.map((d) => [d.datei, `${Math.round(d.inSuiteMs)} ms`, alsText(d.allein)]))];
  for (const d of einzeln) {
    zeilen.push(`\n${d.datei}: Eigenzeit (Skript ${Math.round(d.eigenzeit.skriptMs)} ms, GC ${Math.round(d.eigenzeit.gcMs)} ms)`);
    zeilen.push(tabelle(['  Anteil', 'ms', 'Funktion', 'Ort'], d.eigenzeit.funktionen.slice(0, 10).map((f) => [`  ${prozent(f.anteil)}`, Math.round(f.ms), f.funktion, f.ort])));
  }
  zeilen.push(`\nLangzeit-Probe (2 Seeds, 3 Jahre): ${alsText(statistik(probeZeiten))}`);
  zeilen.push(tabelle(['  Anteil', 'ms', 'Funktion', 'Ort'], probe.funktionen.slice(0, 15).map((f) => [`  ${prozent(f.anteil)}`, Math.round(f.ms), f.funktion, f.ort])));
  return {
    suiteWandMs: ganz.wand, suite: ganz.dateien, einzeln,
    probe: { zeiten: statistik(probeZeiten), eigenzeit: { ...probe, funktionen: probe.funktionen.slice(0, 30), dateien: probe.dateien.slice(0, 15) } },
    text: zeilen.join('\n'),
  };
}
