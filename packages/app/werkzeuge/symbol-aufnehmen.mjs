/**
 * App-Symbol aus der Demo der Darstellung (packages/darstellung/demo/symbol.ts) nach packages/app/public/symbol-<g>.png,
 * mit der Grafikkarte über CDP.
 *
 *   node packages/app/werkzeuge/symbol-aufnehmen.mjs [--bogen <datei.png>]
 *
 * `--bogen` legt statt der Symbole nur den Vergleichsbogen aller Fassungen ab.
 * Umgebung: PORT (Vite-Server der Demo, Standard 4283), CDP_PORT (Standard 9493), GRAFIK (siehe cdp.mjs).
 */
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { starteBrowser, starteVite } from './cdp.mjs';

const hier = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT ?? 4283);
const bogen = process.argv[2] === '--bogen' ? resolve(process.argv[3]) : null;
/** 32: Reiter des Browsers, 180: iPhone, 192 und 512: Manifest. */
const GROESSEN = [32, 180, 192, 512];
const auftraege = bogen ? [[bogen, '', 1000, 1800]] : GROESSEN.map((g) => [join(hier, '..', 'public', `symbol-${g}.png`), `?groesse=${g}`, g, g]);

const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));
const server = await starteVite({ port, cwd: resolve(hier, '..', '..', '..'), argumente: ['packages/darstellung'], pfad: '/demo/symbol.html' });
const b = await starteBrowser({ breite: 1000, hoehe: 900, port: Number(process.env.CDP_PORT ?? 9493) });
try {
  for (const [datei, seite, width, height] of auftraege) {
    await b.sende('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await b.gehe(`http://127.0.0.1:${port}/demo/symbol.html${seite}`, 300);
    for (let i = 0; !(await b.auswerten(`document.body.dataset.fertig === '1'`)); i++) {
      if (i > 120) throw new Error(`${seite || 'Bogen'} wird nicht fertig: ${b.konsole.slice(-5).join(' | ')}`);
      await warte(250);
    }
    await b.foto(datei);
    console.log(datei);
  }
} finally {
  await b.schliessen();
  server.beenden();
}
