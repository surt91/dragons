/**
 * Service Worker (ADR 0069): lässt das Spiel ohne Netz starten. Der Build setzt die drei Werte in `__…__` ein
 * (`werkzeuge/offline-plugin.ts`) und legt die Datei als `sw.js` neben index.html. Sie darf dort nie verschwinden oder
 * umziehen: Browser mit einer alten Fassung fragen genau diese Adresse nach der neuen.
 *
 * - Einrichten: Seite, Dateiliste, Skripte, Stile und Schriften einer Fassung kommen ganz oder gar nicht. Die Prüfsummen
 *   verhindern, dass während einer Veröffentlichung Teile zweier Fassungen zusammenkommen.
 * - Eine neue Fassung wartet, bis kein Fenster mehr offen ist oder die Seite beim Start `uebernehmen` schickt.
 * - Dateien in `assets/` tragen einen Hash im Namen und ändern sich nie: erst die Ablage, dann das Netz.
 */
const PRUEFSUMMEN = __PRUEFSUMMEN__;
const DATEIEN = __DATEIEN_ABLAGE__;
const VORSATZ = __SEITE_VORSATZ__;
const SEITE = VORSATZ + __FASSUNG__;

const adresse = (name) => new URL(name, self.registration.scope).href;
const hex = (puffer) => [...new Uint8Array(puffer)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function holeSeitendatei(name, summe) {
  const antwort = await fetch(adresse(name), { cache: 'no-cache' });
  if (!antwort.ok) throw new Error(`${name}: ${antwort.status}`);
  const inhalt = await antwort.arrayBuffer();
  if (hex(await crypto.subtle.digest('SHA-256', inhalt)) !== summe) throw new Error(`${name} gehört zu einer anderen Fassung.`);
  // Neu verpackt: Eine weitergeleitete Antwort nimmt der Browser für eine Seite nicht an
  return new Response(inhalt, { headers: { 'content-type': antwort.headers.get('content-type') ?? '' } });
}

async function richteEin() {
  const seite = await caches.open(SEITE);
  const dateien = await caches.open(DATEIEN);
  await Promise.all(Object.entries(PRUEFSUMMEN).map(async ([name, summe]) => seite.put(adresse(name), await holeSeitendatei(name, summe))));
  const { start } = await (await seite.match(adresse('dateien.json'))).json();
  await Promise.all(start.map(async ([name]) => {
    if (!(await dateien.match(adresse(name), { ignoreVary: true }))) await dateien.add(adresse(name));
  }));
}

async function raeumeAuf() {
  const liste = await (await (await caches.open(SEITE)).match(adresse('dateien.json'))).json();
  const gueltig = new Set(Object.values(liste).flat().map(([name]) => adresse(name)));
  const dateien = await caches.open(DATEIEN);
  for (const anfrage of await dateien.keys()) if (!gueltig.has(anfrage.url)) await dateien.delete(anfrage);
  for (const name of await caches.keys()) if (name.startsWith(VORSATZ) && name !== SEITE) await caches.delete(name);
}

async function ausSeite(name, anfrage) {
  const treffer = await (await caches.open(SEITE)).match(adresse(name));
  return treffer ?? fetch(anfrage);
}

async function ausDateien(ereignis, url) {
  const dateien = await caches.open(DATEIEN);
  const treffer = await dateien.match(url, { ignoreVary: true });
  if (treffer) return treffer;
  const antwort = await fetch(ereignis.request);
  if (antwort.status === 200 && antwort.type === 'basic') {
    // Kein Platz mehr ist kein Fehler: Das Bild kommt ja aus dem Netz
    ereignis.waitUntil(dateien.put(url, antwort.clone()).catch((e) => console.warn('Nicht abgelegt:', url, e)));
  }
  return antwort;
}

self.addEventListener('install', (e) => e.waitUntil(richteEin()));
self.addEventListener('activate', (e) => e.waitUntil(raeumeAuf().then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  const wurzel = new URL(self.registration.scope);
  if (url.origin !== wurzel.origin || !url.pathname.startsWith(wurzel.pathname)) return;
  const name = url.pathname.slice(wurzel.pathname.length) || 'index.html';
  if (Object.hasOwn(PRUEFSUMMEN, name)) e.respondWith(ausSeite(name, request));
  else if (name.startsWith('assets/')) e.respondWith(ausDateien(e, adresse(name)));
});

/** `uebernehmen`: nur wenn kein zweites Fenster noch die alte Fassung spielt. Die Antwort sagt, ob der Wechsel kommt. */
self.addEventListener('message', (e) => {
  if (e.data !== 'uebernehmen') return;
  e.waitUntil((async () => {
    const fenster = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const allein = fenster.length <= 1;
    e.ports[0]?.postMessage(allein);
    if (allein) await self.skipWaiting();
  })());
});
