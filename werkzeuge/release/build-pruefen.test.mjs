/** `node --test werkzeuge/release/build-pruefen.test.mjs` */
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { test } from 'node:test';
import { GRENZEN, pruefe } from './build-pruefen.mjs';

const build = (mehr = {}) => new Map(Object.entries({
  'index.html': '<script type="application/json" id="dateigroessen">{"rest-1.webp":1}</script><script type="module" src="./assets/index-1.js"></script>',
  'assets/index-1.js': 'new Worker(new URL(new URL(`werk-1.js`,import.meta.url).href,``+import.meta.url));"bild-1.webp"',
  'assets/werk-1.js': 'self.onmessage=()=>{}',
  'assets/bild-1.webp': 'x',
  ...mehr,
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

test('ein schwerer Start und ein schwerer Worker fallen auf', () => {
  assert.match(pruefe(build({ 'assets/werk-1.js': 'x'.repeat(GRENZEN.worker * 1000 + 1000) })).join(), /Worker mit/);
  const index = `new Worker(new URL(\`werk-1.js\`));"bild-1.webp";"${randomBytes(GRENZEN.startGzip * 1100).toString('base64')}"`;
  assert.match(pruefe(build({ 'assets/index-1.js': index })).join(), /des Starts wiegen/);
});
