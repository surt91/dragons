/**
 * Gemeinsame Bausteine aller Browser-Prüfungen:
 *
 * - `konsole`: sammelt Meldungen der Browser-Konsole und Ausnahmen der Seite; am Ende jedes Tests darf keine einen
 *   Fehler melden (`error`, „Ausnahme“). `konsoleIgnorieren` nimmt bekannte, harmlose Meldungen aus.
 * - `grafikGeprueft` (je Worker): Der Browser des Workers zeichnet mit der Grafik, die die Einrichtung gewählt hat –
 *   ist die Grafikkarte gewählt, aber WebGL meldet Software, bricht der Worker ab, statt still langsam zu prüfen.
 * - Grafik je Test: Am Ende jedes Tests liest der Browser den WebGL-Renderer erneut. Meldet er dann Software, ist der
 *   GPU-Prozess abgestürzt und Chromium zeichnet in Software weiter: Der Test wird rot („Grafikkarte verloren“). Verlust
 *   und Wiederherstellung von WebGL-Kontexten an Leinwänden im Dokument werden gezählt und im Bericht genannt, ebenso
 *   Meldungen der Grafik in der Konsole.
 * - `ohneWebGL` (Option): Der Test startet den Browser absichtlich ohne WebGL (pruefung/grafik.pw.ts). Statt „Grafikkarte
 *   verloren“ wird dann geprüft, dass WebGL wirklich fehlt; für alle anderen Tests bleibt die Prüfung, wie sie ist.
 */
import { test as basis, expect } from '@playwright/test';
import { BROWSER, SOFTWARE } from './umgebung.ts';

export { expect };

/** Meldungen der Grafik, die auf erschöpfte Kontexte oder Speicher hinweisen. */
const GRAFIKMELDUNG = /context lost|CONTEXT_LOST|too many active webgl|out of memory|GPU process|lost context/i;

/**
 * Zählt `webglcontextlost`/`webglcontextrestored` am Dokument (Capture-Phase). Ändert nichts an der Seite; Leinwände
 * außerhalb des Dokuments (Zeichenleinwand der Darstellung) und in Workern erreicht das nicht.
 */
const KONTEXTE_ZAEHLEN = `window.__kontexte = { verloren: 0, wieder: 0 };
document.addEventListener('webglcontextlost', () => window.__kontexte.verloren++, true);
document.addEventListener('webglcontextrestored', () => window.__kontexte.wieder++, true);`;

/** WebGL-Renderer einer frischen Leinwand (der Kontext wird danach freigegeben). */
function renderer(): string {
  const c = document.createElement('canvas');
  const gl = (c.getContext('webgl2') ?? c.getContext('webgl')) as WebGLRenderingContext | null;
  if (!gl) return 'kein WebGL';
  const e = gl.getExtension('WEBGL_debug_renderer_info');
  const r = String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return r;
}

const mitGrafikkarte = (): boolean => BROWSER === 'chromium' && process.env['GRAFIK_GEWAEHLT'] === 'gpu';

export const test = basis.extend<
  { konsole: string[]; konsoleIgnorieren: RegExp | null },
  { grafikGeprueft: string; testsImWorker: { n: number }; ohneWebGL: boolean }
>({
  konsoleIgnorieren: [null, { option: true }],
  ohneWebGL: [false, { option: true, scope: 'worker' }],
  grafikGeprueft: [
    async ({ browser }, use) => {
      const seite = await browser.newPage();
      const r = await seite.evaluate(renderer);
      await seite.close();
      if (mitGrafikkarte() && SOFTWARE.test(r)) throw new Error(`Grafikkarte gewählt, aber der Worker zeichnet mit ${r}`);
      await use(r);
    },
    { scope: 'worker', auto: true },
  ],
  testsImWorker: [{ n: 0 }, { scope: 'worker' }],
  konsole: [
    async ({ page, konsoleIgnorieren, testsImWorker, grafikGeprueft, ohneWebGL }, use, info) => {
      const zeilen: string[] = [];
      page.on('console', (m) => zeilen.push(`${m.type()}: ${m.text()}`));
      page.on('pageerror', (e) => zeilen.push(`Ausnahme: ${e.message}`));
      await page.addInitScript(KONTEXTE_ZAEHLEN);
      const nr = ++testsImWorker.n;
      const beginn = Date.now();
      await use(zeilen);

      // Grafik nach dem Test: in einer frischen Seite desselben Browsers (die geprüfte Seite kann hängen)
      const probe = await page.context().newPage();
      const nachher = await probe.evaluate(renderer).catch((e: Error) => `nicht lesbar: ${e.message}`);
      await probe.close();
      const kontexte = await page
        .evaluate(() => (window as unknown as { __kontexte?: { verloren: number; wieder: number } }).__kontexte ?? null)
        .catch(() => null);
      if (kontexte && (kontexte.verloren || kontexte.wieder)) {
        info.annotations.push({ type: 'WebGL-Kontexte', description: `${kontexte.verloren} verloren, ${kontexte.wieder} wiederhergestellt` });
      }
      // Meldungen der Grafik immer nennen, auch wenn sie als harmlos ignoriert werden
      const grafik = [...new Set(zeilen.filter((z) => GRAFIKMELDUNG.test(z)))];
      if (grafik.length) info.annotations.push({ type: 'Grafikmeldung', description: grafik.slice(0, 3).join(' | ') });
      // Wo ein langsamer Fenstertest lief (Worker und wievielter Test darin); die Abläufe des Durchspiels sind von sich aus lang
      if (info.file.includes('oberflaeche') && Date.now() - beginn > 30_000) info.annotations.push({ type: 'Ablauf', description: `Worker ${info.parallelIndex}, ${nr}. Test darin` });

      const fehler = zeilen.filter((z) => /error|Ausnahme/i.test(z) && !konsoleIgnorieren?.test(z));
      expect.soft(fehler, 'keine Fehler in der Browser-Konsole').toEqual([]);
      if (ohneWebGL) {
        expect.soft(nachher, 'WebGL ist wie verlangt abgeschaltet').toBe('kein WebGL');
      } else if (mitGrafikkarte()) {
        const verloren = SOFTWARE.test(nachher) || nachher.startsWith('nicht lesbar') || nachher === 'kein WebGL';
        expect.soft(verloren, `Grafikkarte verloren: Am Ende des Tests zeichnet der Browser mit „${nachher}“ statt „${grafikGeprueft}“`).toBe(false);
      }
    },
    { auto: true },
  ],
});
