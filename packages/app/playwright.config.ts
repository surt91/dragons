/**
 * Browser-Prüfungen der App mit Playwright (`pruefung/`): Durchspieltest und Oberflächenprüfung als einzelne Tests,
 * die parallel laufen. Einstieg für die Abschlussprüfung ist `werkzeuge/abschluss.sh`; direkt im Paket:
 *
 *   npx playwright test                         # Chromium, baut die App selbst (oder AUSGABE=<gebaute App>)
 *   npx playwright test oberflaeche -g 36-      # einzelne Tests
 *   BROWSER=firefox npx playwright test         # Firefox-Kontrolle (nur auf ausdrücklichen Aufruf)
 *
 * Es gibt je Lauf genau ein Projekt: Chromium, oder mit `BROWSER=firefox` Firefox. WebKit wird nie eingerichtet.
 * Umgebung und Grafik: `pruefung/umgebung.ts`.
 */
import { defineConfig } from '@playwright/test';
import { APP, AUFNAHMEN, BASIS, BROWSER, CHROMIUM_SCHALTER, ERGEBNIS, PORT, grafik, langsam } from './pruefung/umgebung.ts';

const ausgabe = process.env['AUSGABE'];
const vorschau = `npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort${ausgabe ? ` --outDir '${ausgabe}'` : ''}`;

export default defineConfig({
  testDir: './pruefung',
  testMatch: /\.pw\.ts$/,
  outputDir: `${ERGEBNIS}/playwright/ergebnisse`,
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: 0,
  // WORKERS: Zahl oder Anteil der Kerne („50%“)
  workers: /^\d+$/.test(process.env['WORKERS'] ?? '') ? Number(process.env['WORKERS']) : (process.env['WORKERS'] || '50%'),
  timeout: 120_000 * langsam(),
  expect: { timeout: 10_000 * langsam() },
  globalSetup: './pruefung/einrichtung.ts',
  reporter: [
    [process.env['CI'] ? 'line' : 'list'],
    ['./pruefung/bericht.ts', { datei: `${ERGEBNIS}/abschluss/playwright-bericht.txt` }],
    ['html', { open: 'never', outputFolder: `${ERGEBNIS}/playwright/bericht` }],
  ],
  use: {
    baseURL: BASIS,
    viewport: { width: 1600, height: 900 },
    deviceScaleFactor: 1,
    locale: 'de-DE',
    // Prüfbilder nur bei Fehlschlag; die Spur (Trace) des ersten Fehlschlags zum Nachsehen
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'off',
    actionTimeout: 15_000 * langsam(),
    navigationTimeout: 60_000 * langsam(),
  },
  projects: [
    BROWSER === 'firefox'
      ? { name: 'firefox', use: { browserName: 'firefox' } }
      : {
          name: 'chromium',
          use: {
            browserName: 'chromium',
            // Kanal `chromium`: das volle Chromium im neuen Headless-Modus (die Headless-Shell kennt die Grafikkarte nicht)
            channel: 'chromium',
            // BROWSER_PROTOKOLL=1: ausführliches Protokoll des Browsers (mit DEBUG=pw:browser in die Ausgabe), zur Fehlersuche
            launchOptions: { args: [...CHROMIUM_SCHALTER[grafik()], ...(process.env['BROWSER_PROTOKOLL'] === '1' ? ['--enable-logging=stderr', '--v=1'] : [])] },
          },
        },
  ],
  webServer: {
    command: ausgabe ? vorschau : `npx vite build --logLevel error && ${vorschau}`,
    cwd: APP,
    url: `${BASIS}/`,
    // Ein belegter Port heißt: ein liegengebliebener Server eines anderen Laufs. Abbrechen statt still mit ihm prüfen.
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
  metadata: { aufnahmen: AUFNAHMEN },
});
