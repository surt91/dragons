/**
 * Spiel ohne WebGL (Browser mit abgeschaltetem WebGL; eigene Datei, weil die Startschalter des Browsers für alle Tests
 * einer Datei gelten): Das Vorladen endet, der Grafikhinweis steht, Bühne und Fenster sind bedienbar. Siehe grafik.pw.ts.
 */
import { expect, test } from './fixtures.ts';
import { OHNE_GRAFIK, buehneBereit, fensterBilder, foto, grafikZustand, zuchtbuchOeffnen } from './grafik.ts';
import { Spieler } from './spieler.ts';
import { BROWSER, CHROMIUM_SCHALTER, grafik } from './umgebung.ts';

test.use({
  ohneWebGL: true,
  konsoleIgnorieren: OHNE_GRAFIK,
  launchOptions: BROWSER === 'firefox'
    ? { firefoxUserPrefs: { 'webgl.disabled': true } }
    : { args: [...CHROMIUM_SCHALTER[grafik()], '--disable-3d-apis'] },
});

test('ehrlicher Zustand, Spiel bedienbar', async ({ page }) => {
  const s = new Spieler(page);
  await s.einrichten();
  // Das Vorladen endet trotz fehlender Grafik (gehe() wartet auf „bereit“ bzw. „fertig“, „fehler“ wäre rot)
  await s.gehe('/?demo=zucht#/stall');
  await expect.poll(() => grafikZustand(page)).toBe('fehlt');
  await expect(page.locator('[data-grafikhinweis]')).toBeVisible();
  await buehneBereit(page);
  const platzhalter = page.locator('[data-buehne] [data-figur-fehlt]');
  await expect(platzhalter.first()).toBeVisible();
  await expect(page.locator('#ladebildschirm')).toHaveCount(0);
  await foto(page, 'ohne-webgl');

  // Ein Platzhalter ist ein Ziel wie die Figur: Klick führt weiter
  const woher = await page.locator('[data-raum][data-fenster]').getAttribute('data-raum');
  const box = (await platzhalter.first().boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect.poll(async () => `${await page.locator('[data-raum][data-fenster]').getAttribute('data-raum')}|${await page.locator('[data-raum][data-fenster]').getAttribute('data-fenster')}`)
    .not.toBe(`${woher}|`);

  // Fenster mit Bildern zeigen „Bild nicht verfügbar“ statt „wird gemalt …“
  await page.keyboard.press('Escape');
  await zuchtbuchOeffnen(page);
  await expect.poll(() => fensterBilder(page).then((b) => b.every((x) => x === 'fehler'))).toBe(true);
  await foto(page, 'ohne-webgl-fenster');
});
