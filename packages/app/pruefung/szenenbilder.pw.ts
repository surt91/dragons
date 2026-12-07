/**
 * Kontaktbogen der Szenenbilder mit Drachen (H3, ADR 0032 Nachtrag 2026-12-07): öffnet jede Ausflugsszene im
 * Vorführstand, nimmt das Szenenbild mit dem eigenen Drachen davor auf (je gezeigtem Bild einmal, Szenen ohne Drachen
 * ausgenommen; Figur in voller, erwachsener Größe) und legt alle Aufnahmen als einen Bogen ab: `screenshots/szenenbilder/kontaktbogen.png`.
 *
 * Nur zum Ansehen und zur Abnahme der Lage (`SZENENBILD_LAGE`), daher nur auf ausdrücklichen Aufruf (App-Regel 11):
 *
 *   SZENENBILDER=1 npx playwright test szenenbilder
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { AUSFLUG_SZENEN } from '@drachen/kern';
import { expect, test } from './fixtures.ts';
import { ERGEBNIS } from './umgebung.ts';

const ZIEL = join(ERGEBNIS, 'szenenbilder');

test.use({ konsoleIgnorieren: /Download the Svelte|GPU stall|WebGL/, trace: 'off' });

test('Kontaktbogen der Szenenbilder mit Drachen', async ({ page }) => {
  test.skip(process.env['SZENENBILDER'] !== '1', 'nur mit SZENENBILDER=1');
  test.setTimeout(20 * 60_000);
  mkdirSync(ZIEL, { recursive: true });
  const gesehen = new Set<string>();
  const kacheln: { titel: string; bild: string }[] = [];
  for (const szene of AUSFLUG_SZENEN) {
    await page.goto(`/?demo=abenteuer&ausflug=D1:${szene.ziel}:${szene.id}#/box/D1?fenster=ausflug:D1`);
    const figur = page.locator('[data-fensterschicht] [data-szenenbild]');
    await expect(figur).toBeVisible();
    const bildId = (await figur.getAttribute('data-szenenbild')) ?? '';
    const drache = (await figur.getAttribute('data-szenen-drache')) ?? '';
    if (drache === 'ohne' || gesehen.has(bildId)) continue;
    gesehen.add(bildId);
    // Kulisse geladen und Drachenbild fertig (ganze Figur oder Anschnitt)
    await page.waitForFunction(() => {
      const f = document.querySelector('[data-fensterschicht] [data-szenenbild]');
      const k = f?.querySelector<HTMLImageElement>('img.kulisse');
      return !!k?.complete && k.naturalWidth > 0 && !f?.querySelector('[data-bild="laedt"]');
    });
    // Ungünstigster Fall: der Drache in voller Größe (erwachsen), auch wenn der Vorführdrache jünger ist
    await page.addStyleTag({ content: '[data-szenenbild] > div { --skala: 1 !important; }' });
    const seite = (await figur.getAttribute('data-szenen-seite')) ?? '';
    const titel = `${szene.id}${bildId.endsWith(szene.id) ? '' : ` (Bild ${bildId.replace('ausfluege/', '')})`} · ${drache}-${seite}`;
    kacheln.push({ titel, bild: (await figur.screenshot({ type: 'jpeg', quality: 80 })).toString('base64') });
  }
  const html = `<link rel="icon" href="data:,"><body style="margin:0;background:#eee;font:13px sans-serif"><div style="display:grid;grid-template-columns:repeat(6,320px);gap:6px;padding:6px">${kacheln
    .map((k) => `<figure style="margin:0"><img style="width:320px;display:block" src="data:image/jpeg;base64,${k.bild}"><figcaption>${k.titel}</figcaption></figure>`)
    .join('')}</div></body>`;
  await page.setViewportSize({ width: 6 * 326 + 6, height: 900 });
  await page.setContent(html);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  await page.screenshot({ path: join(ZIEL, 'kontaktbogen.png'), fullPage: true });
  writeFileSync(join(ZIEL, 'liste.txt'), kacheln.map((k) => k.titel).join('\n'));
  expect(kacheln.length).toBeGreaterThan(0);
});
