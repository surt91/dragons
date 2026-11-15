/**
 * Gemeinsame Bausteine aller Browser-Prüfungen:
 *
 * - `konsole`: sammelt Meldungen der Browser-Konsole und Ausnahmen der Seite; am Ende jedes Tests darf keine einen
 *   Fehler melden (`error`, „Ausnahme“). `konsoleIgnorieren` nimmt bekannte, harmlose Meldungen aus.
 * - `grafikGeprueft` (je Worker): Der Browser des Workers zeichnet mit der Grafik, die die Einrichtung gewählt hat –
 *   ist die Grafikkarte gewählt, aber WebGL meldet Software, bricht der Worker ab, statt still langsam zu prüfen.
 */
import { test as basis, expect } from '@playwright/test';
import { BROWSER, SOFTWARE } from './umgebung.ts';

export { expect };

export const test = basis.extend<{ konsole: string[]; konsoleIgnorieren: RegExp | null }, { grafikGeprueft: string }>({
  konsoleIgnorieren: [null, { option: true }],
  grafikGeprueft: [
    async ({ browser }, use) => {
      const seite = await browser.newPage();
      const r = await seite.evaluate(() => {
        const gl = (document.createElement('canvas').getContext('webgl2') ?? document.createElement('canvas').getContext('webgl')) as WebGLRenderingContext | null;
        if (!gl) return 'kein WebGL';
        const e = gl.getExtension('WEBGL_debug_renderer_info');
        return String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      });
      await seite.close();
      if (BROWSER === 'chromium' && process.env['GRAFIK_GEWAEHLT'] === 'gpu' && SOFTWARE.test(r)) {
        throw new Error(`Grafikkarte gewählt, aber der Worker zeichnet mit ${r}`);
      }
      await use(r);
    },
    { scope: 'worker', auto: true },
  ],
  konsole: [
    async ({ page, konsoleIgnorieren }, use) => {
      const zeilen: string[] = [];
      page.on('console', (m) => zeilen.push(`${m.type()}: ${m.text()}`));
      page.on('pageerror', (e) => zeilen.push(`Ausnahme: ${e.message}`));
      await use(zeilen);
      const fehler = zeilen.filter((z) => /error|Ausnahme/i.test(z) && !konsoleIgnorieren?.test(z));
      expect.soft(fehler, 'keine Fehler in der Browser-Konsole').toEqual([]);
    },
    { auto: true },
  ],
});
