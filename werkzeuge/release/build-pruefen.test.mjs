/** `node --test werkzeuge/release/build-pruefen.test.mjs` */
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { test } from 'node:test';
import { GRENZEN, pruefe } from './build-pruefen.mjs';

/** Wie der Build: Die Dateiliste nennt jede Datei in `assets/`, außer `mehr` bringt eine eigene mit. */
const build = (mehr = {}) => mitListe({
  'index.html': '<script type="application/json" id="dateigroessen">{"rest-1.webp":1}</script><script type="module" src="./assets/index-1.js"></script>',
  'sw.js': 'const PRUEFSUMMEN = {"index.html":"0","dateien.json":"0"}',
  'assets/index-1.js': '"sw.js";new Worker(new URL(new URL(`werk-1.js`,import.meta.url).href,``+import.meta.url));"bild-1.webp"',
  'assets/werk-1.js': 'self.onmessage=()=>{}',
  'assets/bild-1.webp': 'x',
  ...mehr,
});
const mitListe = (dateien) => new Map(Object.entries({
  'dateien.json': JSON.stringify({ start: Object.keys(dateien).filter((n) => n.startsWith('assets/')).map((n) => [n, 1]) }),
  ...dateien,
}).map(([n, i]) => [n, Buffer.from(i)]));

test('ein sauberer Build besteht', () => assert.deepEqual(pruefe(build()), []));

test('Manifest und Symbole für den Startbildschirm gehören dazu, solange etwas auf sie verweist', () => {
  const html = `<link rel="manifest" href="./app.webmanifest">${build().get('index.html')}`;
  const start = { 'index.html': html, 'app.webmanifest': '{"icons":[{"src":"./symbol-192.png"}]}', 'symbol-192.png': 'x' };
  assert.deepEqual(pruefe(build(start)), []);
  assert.match(pruefe(build({ ...start, 'symbol-64.png': 'x' })).join(), /symbol-64\.png: nichts verweist/);
});

test('fremde Dateien, Herkunftsangaben und Unbenutztes fallen auf', () => {
  assert.match(pruefe(build({ 'spielstaende/index.json': '[]' })).join(), /gehört nicht/);
  assert.match(pruefe(build({ 'assets/index-1.js.map': '{}' })).join(), /gehört nicht/);
  assert.match(pruefe(build({ 'assets/index-1.js': 'new Worker(new URL(`werk-1.js`));"bild-1.webp",{quelle:`werkzeuge/raeume/insitu.py`}' })).join(), /Bildpipeline/);
  // nur in der Größenliste genannt
  assert.match(pruefe(build({ 'assets/rest-1.webp': 'x' })).join(), /rest-1\.webp: nichts verweist/);
});

test('die Dateiliste für das Spiel ohne Netz ist vollständig', () => {
  assert.match(pruefe(build({ 'dateien.json': '{"start":[["assets/weg-1.js",1]]}' })).join(), /bild-1\.webp: fehlt in dateien\.json.*weg-1\.js, die Datei gibt es nicht/);
  const ohne = build();
  ohne.delete('sw.js');
  assert.match(pruefe(ohne).join(), /Service Worker oder Dateiliste fehlt/);
});

test('ein schwerer Start und ein schwerer Worker fallen auf', () => {
  assert.match(pruefe(build({ 'assets/werk-1.js': 'x'.repeat(GRENZEN.worker * 1000 + 1000) })).join(), /Worker mit/);
  const index = `new Worker(new URL(\`werk-1.js\`));"bild-1.webp";"${randomBytes(GRENZEN.startGzip * 1100).toString('base64')}"`;
  assert.match(pruefe(build({ 'assets/index-1.js': index })).join(), /des Starts wiegen/);
});
