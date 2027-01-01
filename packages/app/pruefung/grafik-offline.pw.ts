/**
 * Spiel ohne Netz (ADR 0069), im echten Service Worker: Start ohne Netz nach dem ersten Besuch, Herunterladen im Menü und
 * die Übernahme einer neuen Fassung. Ein eigener kleiner Server liefert die gebaute App aus, damit das Netz wirklich
 * wegfallen und eine neue Fassung erscheinen kann. `?offline` meldet den Service Worker im gewöhnlichen Build an.
 * Der Name beginnt mit `grafik`, damit der gleichnamige Schritt der Abschlussprüfung die Datei mitnimmt.
 */
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';
import { Spieler } from './spieler.ts';
import { APP } from './umgebung.ts';

const ORDNER = process.env['AUSGABE'] ?? join(APP, 'dist');
const ART: Record<string, string> = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', json: 'application/json', woff2: 'font/woff2' };

/** `an: false` lässt jede Anfrage scheitern; `ersatz` überdeckt Dateien des Builds. */
async function server() {
  const stand = { an: true, ersatz: new Map<string, string>(), abrufe: [] as string[] };
  const dienst = createServer((anfrage, antwort) => {
    const name = decodeURIComponent(new URL(anfrage.url ?? '/', 'http://x').pathname).slice(1) || 'index.html';
    if (!stand.an) return void anfrage.socket.destroy();
    stand.abrufe.push(name);
    try {
      const inhalt = stand.ersatz.get(name) ?? readFileSync(join(ORDNER, name));
      antwort.writeHead(200, { 'content-type': ART[name.split('.').pop() ?? ''] ?? 'application/octet-stream', 'cache-control': 'no-store' });
      antwort.end(inhalt);
    } catch {
      antwort.writeHead(404);
      antwort.end();
    }
  });
  await new Promise<void>((ok) => dienst.listen(0, '127.0.0.1', ok));
  return { stand, basis: `http://127.0.0.1:${dienst.address().port}`, schliesse: () => dienst.close() };
}

/** Der Service Worker läuft, und was der erste Besuch geladen hat, liegt in der Ablage. */
const eingerichtet = (page: Page) => page.waitForSelector('html[data-offline="bereit"][data-vorladen="fertig"]', { state: 'attached' });

// Ohne Netz melden Browser und Vorladen jede fehlende Datei; das ist hier gewollt
test.use({ konsoleIgnorieren: /GPU stall|WebGL|Failed to (load|fetch)|ERR_|NetworkError|Vorladen: |ServiceWorker/, trace: 'off' });

test('Start ohne Netz nach dem ersten Besuch, dann eine neue Fassung', async ({ page }) => {
  const s = new Spieler(page);
  const { stand, basis, schliesse } = await server();
  try {
    const adresse = `${basis}/?offline&demo=ausgebaut#/hof`;
    await s.gehe(adresse);
    await eingerichtet(page);

    stand.an = false;
    await page.goto('about:blank');
    await s.gehe(adresse);
    await expect(page.locator('.raumbuehne')).toBeVisible();

    // Fehlt ein Bild, geht es auf Wunsch ohne weiter
    await page.evaluate(async () => {
      const ablage = await caches.open('drachen-dateien');
      for (const r of await ablage.keys()) if (/\/hof-/.test(r.url)) await ablage.delete(r);
    });
    await page.goto('about:blank');
    await page.goto(adresse);
    await page.getByRole('button', { name: 'Trotzdem spielen' }).click();
    await expect(page.locator('.raumbuehne [data-kachel].leer').first()).toBeVisible();
    stand.an = true;

    // Neue Fassung: eine andere index.html samt passender Prüfsumme im Service Worker
    const html = readFileSync(join(ORDNER, 'index.html'), 'utf8').replace('<html ', '<html data-fassung="2" ');
    const summe = await page.evaluate(async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join(''), html);
    stand.ersatz.set('index.html', html);
    stand.ersatz.set('sw.js', readFileSync(join(ORDNER, 'sw.js'), 'utf8').replace(/("index\.html":")[0-9a-f]+/, `$1${summe}`).replace(/(VORSATZ \+ ")[0-9a-f]+/, '$1zwei'));
    await page.evaluate(async () => void (await (await navigator.serviceWorker.getRegistration())!.update()));
    await page.waitForFunction(async () => (await navigator.serviceWorker.getRegistration())!.waiting !== null);
    // Mitten im Spiel bleibt die alte Fassung, der nächste Start nimmt die neue
    await expect(page.locator('html[data-fassung="2"]')).toHaveCount(0);
    stand.abrufe.length = 0;
    await page.reload();
    await expect(page.locator('html[data-fassung="2"][data-vorladen="fertig"]')).toHaveCount(1, { timeout: s.ms(60_000) });
    expect(await page.evaluate(async () => (await caches.keys()).sort())).toEqual(['drachen-dateien', 'drachen-seite-zwei']);
    expect(stand.abrufe.filter((n) => /\.(js|css|woff2)$/.test(n) && n !== 'sw.js'), 'Unverändertes lädt nicht neu').toEqual([]);
  } finally {
    schliesse();
  }
});

test('Startskript lädt nicht: Meldung statt endlosem Laden, „Erneut versuchen“ hilft', async ({ page }) => {
  const s = new Spieler(page);
  const { basis, schliesse } = await server();
  try {
    let kaputt = true;
    const abgelehnt: string[] = [];
    await page.route(/\/assets\/disclose-version-.*\.js$/, (r) => {
      // Wie in Safari: Als Modul scheitert die Datei, bis sie einmal am Cache vorbei geholt wurde
      if (r.request().resourceType() === 'fetch') kaputt = false;
      if (!kaputt) return r.continue();
      abgelehnt.push(r.request().url());
      return r.abort();
    });
    await page.goto(`${basis}/?demo=ausgebaut#/hof`);
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Trotzdem spielen' })).toBeHidden();
    expect(abgelehnt.length).toBeGreaterThan(0);
    await page.setViewportSize({ width: 667, height: 331 });
    await expect(page.getByRole('button', { name: 'Erneut versuchen' }), 'passt auf ein Smartphone im Querformat').toBeInViewport({ ratio: 1 });
    await page.getByRole('button', { name: 'Erneut versuchen' }).click();
    await expect(page.locator('.raumbuehne')).toBeVisible({ timeout: s.ms(30_000) });
  } finally {
    schliesse();
  }
});

test('Herunterladen im Menü: danach ist jede Datei auf dem Gerät', async ({ page }) => {
  const s = new Spieler(page);
  const { stand, basis, schliesse } = await server();
  try {
    await s.gehe(`${basis}/?offline&demo=ausgebaut#/hof?fenster=menue`);
    await eingerichtet(page);
    await page.getByRole('tab', { name: 'Einstellungen' }).click();
    for (const paket of ['bilder', 'stimmen', 'musik']) {
      const zeile = page.locator(`[data-offline-paket="${paket}"]`);
      await zeile.getByRole('button', { name: 'Herunterladen' }).click();
      await expect(zeile).toHaveAttribute('data-vollstaendig', 'true', { timeout: s.ms(60_000) });
    }
    stand.an = false;
    const fehlt = await page.evaluate(async () => {
      const liste = (await (await fetch('dateien.json')).json()) as Record<string, [string, number][]>;
      const ablage = await caches.open('drachen-dateien');
      const da = new Set((await ablage.keys()).map((r) => new URL(r.url).pathname.slice(1)));
      return Object.values(liste).flat().map(([n]) => n).filter((n) => !da.has(n));
    });
    expect(fehlt).toEqual([]);
    await page.goto('about:blank');
    await s.gehe(`${basis}/?offline&demo=ausgebaut#/stadt`);
    await expect(page.locator('.raumbuehne')).toBeVisible();
  } finally {
    schliesse();
  }
});
