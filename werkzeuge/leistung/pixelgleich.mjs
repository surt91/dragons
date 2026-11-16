#!/usr/bin/env node
/**
 * Pixelgleichheit der Darstellung vor und nach einer Änderung am Zeichnen (`pixel/`): zeichnet einen festen Satz Bilder
 * aus dem Quellstand des Arbeitsbaums und schreibt die Hashes; mit `--vergleich` gegen einen früheren Lauf.
 *
 *   node werkzeuge/leistung/pixelgleich.mjs --grafik swiftshader --speichern /tmp/vorher.json   # vor der Änderung
 *   node werkzeuge/leistung/pixelgleich.mjs --grafik swiftshader --vergleich /tmp/vorher.json   # danach: Rückgabe 1 bei Abweichung
 *
 * Gleich heißt: dieselbe Grafik (Treiber) auf demselben Rechner. Zwischen Grafikkarte und SwiftShader unterscheiden sich
 * die Bilder ohnehin.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { starteVite } from '../../packages/app/werkzeuge/cdp.mjs';

const argv = process.argv.slice(2);
const wert = (n, s) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : s);
const grafik = wert('grafik', 'gpu');
const port = Number(wert('port', '6170'));
const SCHALTER = {
  gpu: ['--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'],
  swiftshader: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
};
const ordner = join(dirname(fileURLToPath(import.meta.url)), 'pixel');
const server = await starteVite({ port, cwd: ordner, argumente: ['.'] });
const browser = await chromium.launch({ channel: 'chromium', args: SCHALTER[grafik] });
let hashes;
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${port}/index.html`);
  await page.waitForFunction(() => document.body.dataset.fertig, null, { timeout: 600_000 });
  const z = await page.evaluate(() => document.body.dataset.fertig);
  if (z !== 'ja') throw new Error(z);
  hashes = await page.evaluate(() => window.__pixel);
} finally {
  await browser.close();
  server.beenden();
}
console.log(`${Object.keys(hashes).length} Bilder`);
if (wert('speichern')) writeFileSync(wert('speichern'), JSON.stringify(hashes, null, 1));
if (wert('vergleich')) {
  const alt = JSON.parse(readFileSync(wert('vergleich'), 'utf8'));
  const anders = Object.keys({ ...alt, ...hashes }).filter((k) => alt[k] !== hashes[k]);
  for (const k of anders) console.log(`anders: ${k}: ${alt[k]} → ${hashes[k]}`);
  console.log(anders.length ? `${anders.length} Bilder weichen ab` : 'pixelgleich');
  process.exitCode = anders.length ? 1 : 0;
}
