/**
 * Kontaktbogen der Porträts (H2, 2026-12-07): (1) jeder Anzeigeort mit seinem Porträt, so wie das Spiel ihn zeigt;
 * (2) alle Porträts im Rahmen eines Fensters, in normaler Größe und im kleinen Rahmen der Ausflugsbegegnung – dafür
 * werden Bild und Ausschnitt (`portraetAusschnitt`) in den Rahmen des Verbandshauses eingesetzt.
 * Ergebnis: `screenshots/portraets/kontaktbogen.png` und `orte.png`.
 *
 * Nur zum Ansehen und zur Abnahme des Ausschnitts (`PORTRAET_KOPF`), daher nur auf ausdrücklichen Aufruf (App-Regel 11):
 *
 *   PORTRAETS=1 npx playwright test portraets
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { portraetAusschnitt } from '../src/raeume/portraets.ts';
import { expect, test } from './fixtures.ts';
import { APP, ERGEBNIS } from './umgebung.ts';

const ZIEL = join(ERGEBNIS, 'portraets');
const BILDER = join(APP, 'src', 'raeume', 'bilder');

const ORTE: [string, string][] = [
  ['Person', '?demo=ausgebaut#/stall?fenster=person:stallbursche'],
  ['Person (Schießmeister)', '?demo=zielschiessen#/stall?fenster=person:schiessmeister-konrad'],
  ['Lehrauftrag', '?demo=trainingsplatz#/trainingsplatz?fenster=lehrauftrag:flugjockey-wendel'],
  ['Gesindebörse', '?demo=ausgebaut#/stadt?fenster=gesinde'],
  ['Krämer', '?demo=abenteuer#/stadt?fenster=kraemer'],
  ['Gerätehändler', '?demo=zucht#/stadt?fenster=geraetehaendler'],
  ['Drachenhändlerin', '?demo=ausgebaut#/haendlerhof?fenster=haendler'],
  ['Rivale', '?demo=rivalen#/kontor?fenster=rivale:ammerland'],
  ['Rivale (Wolkenweid)', '?demo=rivalen#/kontor?fenster=rivale:wolkenweid'],
  ['Rivalen-Vorstellung', '?demo=rivalen#/kontor?fenster=rivalenVorstellung:ammerland'],
  ['Verbandshaus', '?demo=zucht#/stadt?fenster=verbandshaus'],
  ['Atelier', '?demo=ausgebaut#/stadt?fenster=atelier'],
  ['Menü', '?demo=ausgebaut#/hof?fenster=menue'],
];

async function bogen(page: Page, kacheln: { titel: string; bild: string }[], datei: string, spalten: number, breite: number): Promise<void> {
  const html = `<link rel="icon" href="data:,"><body style="margin:0;background:#eee;font:13px sans-serif"><div style="display:grid;grid-template-columns:repeat(${spalten},${breite}px);gap:6px;padding:6px;align-items:end">${kacheln
    .map((k) => `<figure style="margin:0"><img style="max-width:${breite}px;display:block" src="data:image/png;base64,${k.bild}"><figcaption>${k.titel}</figcaption></figure>`)
    .join('')}</div></body>`;
  await page.setViewportSize({ width: spalten * (breite + 6) + 6, height: 900 });
  await page.setContent(html);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  await page.screenshot({ path: join(ZIEL, datei), fullPage: true });
}

/** Bilder geladen und das Fenster fertig eingeblendet. */
async function fertig(page: Page): Promise<void> {
  await page.waitForFunction(() => [...document.querySelectorAll<HTMLImageElement>('[data-portraet] img')].every((i) => i.complete && i.naturalWidth > 0)
    && document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity));
}

/** Frisch laden: Ein reiner Wechsel des Hash öffnet kein neues Fenster. */
async function oeffne(page: Page, url: string): Promise<void> {
  await page.goto('about:blank');
  await page.goto(url);
}

test.use({ konsoleIgnorieren: /Download the Svelte|GPU stall|WebGL/, trace: 'off' });

test('Kontaktbogen der Porträts an allen Anzeigeorten', async ({ page }) => {
  test.skip(process.env['PORTRAETS'] !== '1', 'nur mit PORTRAETS=1');
  test.setTimeout(10 * 60_000);
  mkdirSync(ZIEL, { recursive: true });
  const orte: { titel: string; bild: string }[] = [];
  for (const [ort, url] of ORTE) {
    await oeffne(page, url);
    await expect(page.locator('[data-fensterschicht] > *').first()).toBeVisible();
    const figuren = page.locator('[data-fensterschicht] [data-portraet]');
    const n = await figuren.count();
    if (n === 0) {
      await fertig(page);
      orte.push({ titel: `${ort}: kein Porträt`, bild: (await page.screenshot({ scale: 'css' })).toString('base64') });
      continue;
    }
    await fertig(page);
    for (let i = 0; i < n; i++) {
      const f = figuren.nth(i);
      orte.push({ titel: `${ort}: ${(await f.getAttribute('data-portraet')) || 'Platzhalter'}`, bild: (await f.screenshot()).toString('base64') });
    }
  }
  await bogen(page, orte, 'orte.png', 7, 220);

  // Alle Porträts im Rahmen des Verbandshauses, normal und im kleinen Rahmen (Ausflugsbegegnung 5,8 × 7 rem)
  const manifest = JSON.parse(readFileSync(join(BILDER, 'manifest.json'), 'utf8')) as Record<string, { datei: string; breite: number; hoehe: number }>;
  const ids = Object.keys(manifest).filter((k) => k.startsWith('portraets/') && !k.endsWith('-schatten')).sort();
  const alle: { titel: string; bild: string }[] = [];
  for (const klein of [false, true]) {
    await oeffne(page, '?demo=zucht#/stadt?fenster=verbandshaus');
    const figur = page.locator('[data-fensterschicht] [data-portraet]').first();
    await expect(figur).toBeVisible();
    await fertig(page);
    for (const id of ids) {
      const e = manifest[id]!;
      const lage = portraetAusschnitt(id, e);
      const daten = `data:image/webp;base64,${readFileSync(join(BILDER, e.datei), 'base64')}`;
      await figur.evaluate((f, [src, l, k]) => {
        const r = f.querySelector<HTMLElement>('[data-portraet-rahmen]')!;
        if (k) Object.assign(r.style, { width: '5.8rem', height: '7rem' });
        const img = r.querySelector('img')!;
        img.src = src;
        Object.assign(img.style, { width: `${l.breite * 100}%`, left: `${l.links * 100}%`, top: `${l.oben * 100}%` });
      }, [daten, lage, klein] as const);
      await fertig(page);
      alle.push({ titel: `${id.replace('portraets/', '')}${klein ? ' (klein)' : ''}`, bild: (await figur.locator('[data-portraet-rahmen]').screenshot()).toString('base64') });
    }
  }
  await bogen(page, alle, 'kontaktbogen.png', 8, 160);
  expect(alle.length).toBe(2 * ids.length);
});
