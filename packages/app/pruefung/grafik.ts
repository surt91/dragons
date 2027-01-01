/**
 * Bausteine der Grafik-Prüfungen (grafik.pw.ts, grafik-ohne-webgl.pw.ts): Haken lesen, Bilder auf deckende Pixel prüfen.
 */
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect } from './fixtures.ts';
import { AUFNAHMEN, ERGEBNIS } from './umgebung.ts';

/** Meldungen, die ohne Grafik erwartet sind (App-Regel 3: Fehler stehen auch in der Konsole). */
export const OHNE_GRAFIK = /Drachen und Eier lassen sich nicht malen|Renderer der Drachen nicht verfügbar|Drache bleibt beim Standbild/;

export type Probe = { grafikprobe: { verlieren(): Promise<void>; zurueckgeben(): void; frist: number } };

export async function foto(page: Page, name: string): Promise<void> {
  if (AUFNAHMEN) await page.screenshot({ path: join(ERGEBNIS, 'grafik', `${name}.png`) });
}

export const grafikZustand = (page: Page): Promise<string | undefined> => page.evaluate(() => document.documentElement.dataset['grafik']);
export const buehne = (page: Page) => page.locator('[data-buehne]');

/** Wartet, bis die Bühne treffbar ist und keine Figur mehr auf ihr Bild wartet. */
export async function buehneBereit(page: Page): Promise<void> {
  await expect(buehne(page)).toHaveAttribute('data-bereit', 'ja', { timeout: 30_000 });
}

/** Zahl der Figuren auf der Bühne und wie viele davon sichtbar gemalt sind (deckende Pixel im Bild bzw. in der Leinwand). */
function figurenGemalt(page: Page): Promise<{ figuren: number; gemalt: number }> {
  return page.evaluate(async () => {
    const elemente = [...document.querySelectorAll<HTMLElement>('[data-buehne] [data-figur]:not([data-figur-fehlt])')];
    let gemalt = 0;
    for (const f of elemente) {
      const quelle = f.querySelector<HTMLImageElement | HTMLCanvasElement>('canvas.bewegt, img.bild');
      if (!quelle) continue;
      if (quelle instanceof HTMLImageElement) await quelle.decode().catch(() => {});
      const b = quelle instanceof HTMLImageElement ? quelle.naturalWidth : quelle.width;
      const h = quelle instanceof HTMLImageElement ? quelle.naturalHeight : quelle.height;
      if (!b || !h) continue;
      const c = document.createElement('canvas');
      c.width = b;
      c.height = h;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(quelle, 0, 0);
      const d = ctx.getImageData(0, 0, b, h).data;
      let deckend = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i]! > 128) deckend++;
      if (deckend > 50) gemalt++;
    }
    return { figuren: elemente.length, gemalt };
  });
}

export async function alleGemalt(page: Page): Promise<void> {
  const z = await figurenGemalt(page);
  expect(z.figuren, 'Figuren auf der Bühne').toBeGreaterThan(0);
  expect(z.gemalt, 'jede Figur ist sichtbar gemalt, keine leer').toBe(z.figuren);
}

/** Bilder im obersten Fenster: Zustände der Haken `data-bild`, ohne die noch nicht ins Blickfeld gerollten (`wartet`). */
export const fensterBilder = (page: Page): Promise<string[]> =>
  page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-fensterschicht] [data-bild]')].map((e) => e.dataset['bild'] ?? '').filter((b) => b !== 'wartet'));

export async function zuchtbuchOeffnen(page: Page): Promise<void> {
  await page.keyboard.press('z');
  await expect(page.locator('[data-raum][data-fenster]')).toHaveAttribute('data-fenster', 'zuchtbuch');
  await expect.poll(() => fensterBilder(page).then((b) => b.length), { message: 'Bilder im Zuchtbuch' }).toBeGreaterThan(0);
}

export async function raum(page: Page, ziel: string): Promise<void> {
  await page.evaluate((h) => (location.hash = h), `#/${ziel}`);
  await expect(page.locator('[data-raum][data-fenster]')).toHaveAttribute('data-raum', ziel);
}
