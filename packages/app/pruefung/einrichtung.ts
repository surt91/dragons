/**
 * Einrichtung vor allen Tests (globalSetup): entscheidet die Grafik und hält den WebGL-Renderer fest.
 *
 * Chromium startet zur Probe mit den Schaltern für die Grafikkarte. Meldet WebGL dann Software (SwiftShader, llvmpipe),
 * gibt es keine nutzbare Grafikkarte: Bei `GRAFIK=auto` geht es mit SwiftShader weiter (deutliche Meldung), bei
 * `GRAFIK=gpu` bricht der Lauf ab. Das Ergebnis geht über die Umgebung an die Worker (`GRAFIK_GEWAEHLT`) und an den
 * Bericht (`WEBGL_RENDERER`).
 */
import { chromium, firefox } from '@playwright/test';
import { BROWSER, CHROMIUM_SCHALTER, type Grafik, SOFTWARE, grafikVerlangt } from './umgebung.ts';

function renderer(): string | null {
  const c = document.createElement('canvas');
  const gl = (c.getContext('webgl2') ?? c.getContext('webgl')) as WebGLRenderingContext | null;
  if (!gl) return null;
  const e = gl.getExtension('WEBGL_debug_renderer_info');
  return String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
}

async function probe(grafik: Grafik | null): Promise<string> {
  const b = grafik === null ? await firefox.launch() : await chromium.launch({ channel: 'chromium', args: CHROMIUM_SCHALTER[grafik] });
  try {
    const seite = await b.newPage();
    return (await seite.evaluate(renderer)) ?? 'kein WebGL';
  } finally {
    await b.close();
  }
}

export default async function einrichtung(): Promise<void> {
  if (BROWSER === 'firefox') {
    // Firefox wählt die Grafik selbst und meldet den Renderer nur vergröbert („… or similar“)
    process.env['GRAFIK_GEWAEHLT'] = 'Firefox wählt selbst';
    process.env['WEBGL_RENDERER'] = await probe(null);
  } else {
    const verlangt = grafikVerlangt();
    let gewaehlt: Grafik = verlangt === 'swiftshader' ? 'swiftshader' : 'gpu';
    let r = await probe(gewaehlt);
    if (gewaehlt === 'gpu' && (r === 'kein WebGL' || SOFTWARE.test(r))) {
      const grund = `keine nutzbare Grafikkarte (WebGL-Renderer: ${r})`;
      if (verlangt === 'gpu') throw new Error(`GRAFIK=gpu verlangt, aber ${grund}`);
      console.error(`\n*** Achtung: ${grund} – Rückfall auf SwiftShader (langsam). GRAFIK=swiftshader schaltet diese Meldung ab. ***\n`);
      gewaehlt = 'swiftshader';
      r = await probe(gewaehlt);
    }
    process.env['GRAFIK_GEWAEHLT'] = gewaehlt;
    process.env['WEBGL_RENDERER'] = r;
  }
  console.log(`Browser: ${BROWSER} · Grafik: ${process.env['GRAFIK_GEWAEHLT']} · WebGL: ${process.env['WEBGL_RENDERER']}`);
}
