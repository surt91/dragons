/**
 * Tablets im Querformat (ADR 0064; läuft mit der Oberflächenprüfung): mit dem Finger statt der Maus. Antippen und Wischen
 * im Raum, die Leiste in einer Zeile, Bedienhinweise für den Finger und Zielen ohne zu laden. Größen: sichtbare Fläche
 * im Browser, vom kleinsten geprüften Tablet bis zu einem mittleren.
 */
import type { CDPSession, Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';
import { Spieler } from './spieler.ts';
import { BROWSER } from './umgebung.ts';

const FORMATE = [[1024, 680], [1080, 740], [1133, 670], [1180, 746]] as const;
const SIEBEN_ORTE = '/?demo=ausgebaut&stufen=schiessstand:1';

test.use({ hasTouch: true, viewport: { width: 1024, height: 680 }, konsoleIgnorieren: /Download the Svelte|GPU stall|WebGL/, trace: 'off' });
test.skip(BROWSER !== 'chromium', 'Fingergesten kommen über das Chromium-Protokoll');

const buehneBereit = (page: Page) => expect(page.locator('[data-buehne][data-bereit="ja"]')).toBeVisible();

/** Mitte eines Dings im Raum in Bildschirmkoordinaten. */
async function mitte(page: Page, selektor: string): Promise<[number, number]> {
  const k = (await page.locator(selektor).first().boundingBox())!;
  return [k.x + k.width / 2, k.y + k.height / 2];
}

/** Ein Finger zieht waagrecht. */
async function wische(cdp: CDPSession, von: readonly [number, number], weg: number): Promise<void> {
  const punkt = (x: number) => [{ x, y: von[1] }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: punkt(von[0]) });
  for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: punkt(von[0] + (weg * i) / 8) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

const blick = (page: Page) => page.locator('[data-buehne-welt]').evaluate((e) => -new DOMMatrix(getComputedStyle(e).transform).m41);

test('Antippen öffnet, was unter dem Finger liegt', async ({ page }) => {
  const s = new Spieler(page);
  await s.gehe('/?demo=ausgebaut#/box/D3');
  await buehneBereit(page);
  await page.touchscreen.tap(...(await mitte(page, '[data-buehne] [data-id="drache"], [data-buehne] [data-figur]')));
  await expect(page.locator('[data-fensterschicht] [data-fenstertitel]')).toBeVisible();
});

test('Wischen schiebt den Raum und löst nichts aus; danach trifft ein Tippen wieder', async ({ page }) => {
  const s = new Spieler(page);
  await s.gehe('/?demo=ausgebaut#/stall');
  await buehneBereit(page);
  const cdp = await page.context().newCDPSession(page);
  const vorher = await blick(page);
  await wische(cdp, [700, 330], -400);
  await expect.poll(() => blick(page), 'nach links gewischt: mehr von rechts').toBeGreaterThan(vorher + 500);
  await s.ruhe();
  expect(await s.hash(), 'Wischen betritt keine Box').toMatch(/^#\/stall/);
  await expect(page.locator('[data-fensterschicht] [data-fenstertitel]')).toHaveCount(0);
  await wische(cdp, [300, 330], 600);
  await expect.poll(() => blick(page), 'zurück bis zum Anfang').toBeLessThanOrEqual(vorher + 1);
});

for (const [breite, hoehe] of FORMATE) {
  test(`Leiste bei ${breite} × ${hoehe}: eine Zeile, alle Namen lesbar`, async ({ page }) => {
    const s = new Spieler(page);
    await page.setViewportSize({ width: breite, height: hoehe });
    await s.gehe(`${SIEBEN_ORTE}#/stall`);
    await s.ruhe();
    const l = await page.locator('[data-leiste]').evaluate((leiste) => {
      const reihe = leiste.firstElementChild!;
      const teile = [...reihe.children].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 1);
      return {
        einzeilig: teile.every((r, i) => i === 0 || r.left >= teile[i - 1]!.right),
        ueber: reihe.scrollWidth - reihe.clientWidth,
        namen: [...leiste.querySelectorAll('[data-ortsname]')].map((e) => parseFloat(getComputedStyle(e).fontSize)),
        knoepfe: [...leiste.querySelectorAll('button:not([data-statuszeile])')].map((e) => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height); }),
      };
    });
    expect(l.einzeilig).toBe(true);
    expect(l.ueber).toBeLessThanOrEqual(0);
    expect(l.namen).toHaveLength(7);
    expect(Math.min(...l.namen)).toBeGreaterThanOrEqual(12);
    expect(Math.min(...l.knoepfe), 'mit dem Finger zu treffen').toBeGreaterThanOrEqual(32);
  });
}

test('Zielschießen: Ein Finger im Bild zielt nur, geladen wird am Knopf; keine Tastenhinweise', async ({ page }) => {
  const s = new Spieler(page);
  await s.gehe('/?demo=zielschiessen#/stadt?fenster=minispiel:erster');
  await page.locator('[data-minispiel-start]').first().tap();
  const spiel = page.locator('[data-minispiel="zielschiessen"]');
  await expect(spiel).toHaveAttribute('data-phase', 'zielen', { timeout: s.ms(20_000) });
  await expect(spiel.locator('kbd:visible')).toHaveCount(0);
  const cdp = await page.context().newCDPSession(page);
  await wische(cdp, [400, 300], 120);
  await s.ruhe();
  await expect(spiel, 'nichts verschossen').toHaveAttribute('data-phase', 'zielen');
});
