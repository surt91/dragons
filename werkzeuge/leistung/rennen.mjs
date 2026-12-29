// Feldrennen mit acht Startern: Bildrate und Skriptzeit je Bild in Firefox und Chromium (mit/ohne GPU, sichtbar oder
// headless), mehrere Builds abwechselnd. Builds: werkzeuge/leistung/bauen.sh (der Parameter `feld=` gibt es ab d07b451b).
//   node werkzeuge/leistung/rennen.mjs vorher=<app> nachher=<app> [--wdh 3] [--sek 10] [--spiel rennen|bodenrennen]
//        [--nur firefox-sichtbar,chromium-gl] [--vorab '<js>']   # --vorab: Skript vor dem Laden der Seite (Schalter)
// Je Lauf ein Foto der Rennfläche nach packages/darstellung/demo/screenshots/ – ansehen; Läufe ohne Bild verwerfen
// (im sichtbaren Chromium zeichnet --use-angle=vulkan die Rennfläche nicht).
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const WURZEL = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(join(WURZEL, 'package.json'));
const { chromium, firefox } = require('@playwright/test');

const argv = process.argv.slice(2);
const wert = (n, s) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : s; };
const WDH = Number(wert('wdh', '3')), SEK = Number(wert('sek', '10')), SPIEL = wert('spiel', 'rennen');
const NUR = wert('nur', ''), VORAB = wert('vorab', '');
const apps = argv.filter((a, i) => a.includes('=') && !a.startsWith('--') && !argv[i - 1]?.startsWith('--')).map((a) => { const [name, pfad] = a.split('='); return { name, pfad: resolve(pfad) }; });
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
let port = 6290;
for (const a of apps) {
  a.port = port++;
  await new Promise((ok) => createServer((q, r) => {
    let p = join(a.pfad, decodeURIComponent(q.url.split('?')[0]));
    if (!existsSync(p) || statSync(p).isDirectory()) p = join(a.pfad, 'index.html');
    r.writeHead(200, { 'content-type': TYP[extname(p)] ?? 'application/octet-stream' }); r.end(readFileSync(p));
  }).listen(a.port, ok));
}

const AUFBAU = () => {
  const z = (window.__rennen = { bilder: [], skript: [], an: false, laufend: 0 });
  const raf = window.requestAnimationFrame.bind(window);
  let letzte = -1;
  window.requestAnimationFrame = (f) => raf((t) => {
    const a = performance.now();
    try { f(t); } finally {
      if (z.an) {
        const d = performance.now() - a;
        if (t !== letzte) { z.bilder.push(t); z.skript.push(d); letzte = t; } else z.skript[z.skript.length - 1] += d;
      }
    }
  });
};

const VARIANTEN = {
  'chromium-gpu': { typ: chromium, args: ['--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] },
  'chromium-gpu-x4': { typ: chromium, args: ['--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'], drossel: 4 },
  'chromium-ohne-gpu': { typ: chromium, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-rasterization'] },
  'chromium-ohne-gpu-x4': { typ: chromium, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-rasterization'], drossel: 4 },
  'chromium-gl': { typ: chromium, args: ['--enable-gpu', '--ignore-gpu-blocklist'] },
  'chromium-gl-2d-sw': { typ: chromium, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--disable-accelerated-2d-canvas'] },
  'chromium-gl-sichtbar': { typ: chromium, args: ['--enable-gpu', '--ignore-gpu-blocklist'], sichtbar: true },
  'chromium-gpu-sichtbar': { typ: chromium, args: ['--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'], sichtbar: true },
  'firefox': { typ: firefox, prefs: {} },
  'firefox-sichtbar': { typ: firefox, prefs: {}, sichtbar: true },
  'firefox-ohne-gpu': { typ: firefox, env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1' }, prefs: { 'layers.acceleration.disabled': true, 'gfx.webrender.software': true, 'webgl.force-enabled': false, 'gfx.canvas.accelerated': false } },
};

const q = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const mittel = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

let nr = 0;
async function lauf(app, v, vn) {
  const b = await v.typ.launch({ ...(v.typ === chromium ? { channel: 'chromium' } : {}), args: v.args, env: v.env, firefoxUserPrefs: { 'webgl.sanitize-unmasked-renderer': false, ...v.prefs }, headless: !v.sichtbar });
  try {
    const kontext = await b.newContext({ viewport: { width: 1280, height: 800 } }); const page = await kontext.newPage();
    if (v.drossel) { const c = await page.context().newCDPSession(page); await c.send('Emulation.setCPUThrottlingRate', { rate: v.drossel }); }
    await page.addInitScript(AUFBAU);
    if (VORAB) await page.addInitScript(VORAB);
    await page.goto(`http://localhost:${app.port}/?demo=ausgebaut#/minispiele?spiel=${SPIEL}&test=gut&feld=8&seed=3`);
    await page.waitForSelector('canvas', { timeout: 120_000 });
    await page.waitForTimeout(1500); // Start, Sprites geladen
    await page.evaluate(() => { window.__rennen.an = true; });
    await page.waitForTimeout(SEK * 1000);
    const { bilder, skript } = await page.evaluate(() => { window.__rennen.an = false; return window.__rennen; });
    const foto = `${WURZEL}/packages/darstellung/demo/screenshots/rennen-${vn}-${app.name}-${nr++}.png`;
    await page.locator('canvas').first().screenshot({ path: foto });
    console.error('  Foto:', foto);
    const renderer = await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl');
      if (!gl) return 'kein WebGL';
      const e = gl.getExtension('WEBGL_debug_renderer_info');
      return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    });
    let wr = '';
    if (v.typ === firefox) {
      const s2 = await kontext.newPage();
      try {
        await s2.goto('about:support'); await s2.waitForTimeout(1500);
        const t = await s2.textContent('body');
        const m = t.match(/Compositing\s*([^\n]{0,40})/); const c = t.match(/(Canvas|2D)[^\n]{0,10}Backend\s*([^\n]{0,30})/i);
        wr = `${m ? m[1].trim() : '?'} / Canvas ${c ? c[2].trim() : '?'}`;
      } catch (f) { wr = ''; }
      await s2.close();
    }
    console.error('  Renderer:', renderer, wr);
    const abst = bilder.slice(1).map((t, i) => t - bilder[i]);
    return { renderer: renderer + (wr ? ` | ${wr}` : ''), skript50: q(skript, 0.5), fps: (bilder.length - 1) / ((bilder.at(-1) - bilder[0]) / 1000), abstand95: q(abst, 0.95), skriptMittel: mittel(skript), skript95: q(skript, 0.95), ueber20: abst.filter((x) => x > 20).length / abst.length };
  } finally { await b.close(); }
}

const ergebnis = {};
for (const [vn, v] of Object.entries(VARIANTEN)) {
  if (NUR && !NUR.split(',').includes(vn)) continue;
  for (let w = 0; w < WDH; w++) {
    const reihe = w % 2 ? [...apps].reverse() : apps;
    for (const a of reihe) {
      const r = await lauf(a, v, vn);
      ((ergebnis[vn] ??= {})[a.name] ??= []).push(r);
      console.error(vn, a.name, JSON.stringify(Object.fromEntries(Object.entries(r).map(([k, x]) => [k, typeof x === 'number' ? +x.toFixed(2) : x]))));
    }
  }
}
console.log(`\n${SPIEL}, 8 Starter, ${SEK} s, ${WDH} Wdh. (Median): fps | Bildabstand p95 ms | Skript/Bild p50 ms | Skript p95 ms | Anteil Bilder > 20 ms | Renderer`);
const med = (xs) => q(xs, 0.5);
for (const [vn, je] of Object.entries(ergebnis)) for (const [an, rs] of Object.entries(je)) {
  console.log(`${vn.padEnd(22)} ${an.padEnd(10)} ${med(rs.map((r) => r.fps)).toFixed(1).padStart(6)} ${med(rs.map((r) => r.abstand95)).toFixed(1).padStart(7)} ${med(rs.map((r) => r.skript50)).toFixed(2).padStart(7)} ${med(rs.map((r) => r.skript95)).toFixed(2).padStart(7)} ${(100 * med(rs.map((r) => r.ueber20))).toFixed(1).padStart(6)} %  ${rs[0].renderer}`);
}
process.exit(0);
