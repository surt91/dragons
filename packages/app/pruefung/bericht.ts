/**
 * Bericht der Browser-Prüfungen (Playwright-Reporter): je Datei und Test grün oder ROT mit Dauer, bei Rot die
 * Fehlschläge (auch weiche Prüfungen), dazu Hinweise der Tests (Anmerkungen: veraltete erwartete Befunde, Zähler,
 * Zeichendauer) und oben Browser, Grafik und WebGL-Renderer. Steht am Ende der Ausgabe und in der Datei `datei`
 * (`werkzeuge/abschluss.sh` legt sie nach `screenshots/abschluss/`).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, relative } from 'node:path';
import type { FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter';

type Eintrag = { datei: string; titel: string; status: TestResult['status']; dauer: number; fehler: string[]; hinweise: string[] };

/** Erste Zeile einer Fehlermeldung ohne Farbcodes. */
const zeile = (text: string): string =>
  (text.replace(/\u001b\[[0-9;]*m/g, '').split('\n').find((z) => z.trim())?.trim() ?? text).replace(/^Error: /, '');

export default class Bericht implements Reporter {
  private readonly datei: string;
  private readonly eintraege: Eintrag[] = [];
  private beginn = Date.now();
  private wurzel = '';

  constructor(optionen: { datei: string }) {
    this.datei = optionen.datei;
  }

  onBegin(config: { rootDir: string }): void {
    this.beginn = Date.now();
    this.wurzel = config.rootDir;
  }

  onTestEnd(test: TestCase, ergebnis: TestResult): void {
    const fehler = ergebnis.errors.map((e) => zeile(e.message ?? e.value ?? String(e)));
    const hinweise = test.annotations.filter((a) => a.type !== 'skip').map((a) => `${a.type}: ${a.description ?? ''}`);
    this.eintraege.push({ datei: relative(this.wurzel, test.location.file), titel: test.title, status: ergebnis.status, dauer: ergebnis.duration, fehler, hinweise });
  }

  onEnd(ergebnis: FullResult): void {
    const s = (ms: number): string => `${Math.round(ms / 1000)} s`;
    const zeilen = [
      `Browser-Prüfungen: ${process.env['BROWSER'] ?? 'chromium'} · Grafik ${process.env['GRAFIK_GEWAEHLT'] ?? '?'} · WebGL: ${process.env['WEBGL_RENDERER'] ?? '?'}`,
      `Ergebnis: ${ergebnis.status === 'passed' ? 'grün' : 'ROT'} · ${this.eintraege.length} Tests in ${s(Date.now() - this.beginn)}`,
    ];
    const dateien = [...new Set(this.eintraege.map((e) => e.datei))].sort();
    for (const d of dateien) {
      const tests = this.eintraege.filter((e) => e.datei === d);
      const rot = tests.filter((e) => e.status !== 'passed' && e.status !== 'skipped');
      zeilen.push('', `${d}: ${tests.length - rot.length} grün, ${rot.length} rot (zusammen ${s(tests.reduce((a, e) => a + e.dauer, 0))})`);
      for (const e of tests.sort((a, b) => a.titel.localeCompare(b.titel))) {
        const gruen = e.status === 'passed' || e.status === 'skipped';
        // grüne Tests nur mit Hinweisen nennen, damit Rot auffällt
        if (gruen && e.hinweise.length === 0) continue;
        zeilen.push(`  ${gruen ? 'grün' : 'ROT '}  ${e.titel} (${s(e.dauer)}${gruen ? '' : `, ${e.status}`})`);
        for (const f of e.fehler.slice(0, 12)) zeilen.push(`        Befund: ${f}`);
        for (const h of e.hinweise) zeilen.push(`        ${h}`);
      }
    }
    const text = zeilen.join('\n') + '\n';
    mkdirSync(dirname(this.datei), { recursive: true });
    writeFileSync(this.datei, text);
    console.log(`\n${text}`);
  }

  printsToStdio(): boolean {
    return true;
  }
}
