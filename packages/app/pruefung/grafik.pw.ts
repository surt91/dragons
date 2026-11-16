/**
 * Grafik: Verlust des WebGL-Kontexts im laufenden Spiel (ohne WebGL von Anfang an: grafik-ohne-webgl.pw.ts).
 *
 * - Verlust mit Rückkehr: Im laufenden Spiel verliert der gemeinsame Renderer seinen Kontext (`?grafikprobe`,
 *   `WEBGL_lose_context`). Was danach gezeichnet werden soll (Figuren der Bühne, Köpfe und Bilder im Zuchtbuch), wartet;
 *   nach der Rückkehr ist alles gezeichnet, ohne dass der Spieler etwas tut – und nicht leer.
 * - Verlust ohne Rückkehr: Nach der Frist der Darstellung (Seitenuhr, keine echte Wartezeit) zeigt die App den
 *   Grafikhinweis, die Bühne Platzhalter, die Fenster „Bild nicht verfügbar“; „Erneut versuchen“ malt alles neu.
 * - Bewegung hinter Fenstern: Solange ein Fenster offen ist, ruht die Bewegung der Figuren (`data-figur-bewegung`).
 *
 * Gewartet wird auf Haken (`data-grafik`, `data-bereit`, `data-bild`, `data-raum`, `data-fenster`), nie auf Zeiten.
 * Fotos der Zustände mit `AUFNAHMEN=1` unter screenshots/grafik/.
 */
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';
import { OHNE_GRAFIK, type Probe, alleGemalt, buehne, buehneBereit, fensterBilder, foto, grafikZustand, raum, zuchtbuchOeffnen } from './grafik.ts';
import { Spieler } from './spieler.ts';

async function start(page: Page): Promise<Spieler> {
  const s = new Spieler(page);
  await s.einrichten();
  await s.gehe('/?demo=zucht&grafikprobe#/bruthaus');
  await expect(page.locator('html')).toHaveAttribute('data-grafikprobe', 'bereit');
  await buehneBereit(page);
  return s;
}


test.describe('Verlust des WebGL-Kontexts', () => {
  test('mit Rückkehr: Bühne und Fenster zeichnen von selbst neu', async ({ page }) => {
    await start(page);

    // Bühne: neuer Raum, während der Kontext fehlt
    await page.evaluate(() => (window as unknown as Probe).grafikprobe.verlieren());
    await raum(page, 'stall');
    await expect.poll(() => grafikZustand(page)).toBe('unterbrochen');
    await expect(buehne(page)).toHaveAttribute('data-bereit', 'nein');
    await expect(page.locator('[data-grafikhinweis]')).toHaveCount(0);
    await foto(page, 'verlust-buehne');
    await page.evaluate(() => (window as unknown as Probe).grafikprobe.zurueckgeben());
    await buehneBereit(page);
    await expect.poll(() => grafikZustand(page)).toBe('bereit');
    await alleGemalt(page);

    // Fenster: zweiter Verlust, Köpfe und Bilder im Zuchtbuch warten, nach der Rückkehr sind sie fertig
    await page.evaluate(() => (window as unknown as Probe).grafikprobe.verlieren());
    await zuchtbuchOeffnen(page);
    await expect.poll(() => grafikZustand(page)).toBe('unterbrochen');
    expect(await fensterBilder(page), 'Bilder warten auf den Kontext').toContain('laedt');
    await foto(page, 'verlust-fenster');
    await page.evaluate(() => (window as unknown as Probe).grafikprobe.zurueckgeben());
    await expect.poll(() => fensterBilder(page).then((b) => b.every((x) => x === 'fertig')), { timeout: 30_000 }).toBe(true);
    await expect.poll(() => grafikZustand(page)).toBe('bereit');
  });

  test.describe(() => {
    test.use({ konsoleIgnorieren: OHNE_GRAFIK });

    test('ohne Rückkehr: Hinweis und Platzhalter, „Erneut versuchen“ malt neu', async ({ page }) => {
      await page.clock.install();
      await start(page);
      const frist = await page.evaluate(() => (window as unknown as Probe).grafikprobe.frist);

      await page.evaluate(() => (window as unknown as Probe).grafikprobe.verlieren());
      await raum(page, 'stall');
      await expect.poll(() => grafikZustand(page)).toBe('unterbrochen');
      await page.clock.fastForward(frist + 1000);
      await expect.poll(() => grafikZustand(page)).toBe('fehlt');
      await expect(page.locator('[data-grafikhinweis]')).toBeVisible();
      // Bühne bleibt bedienbar: Platzhalter statt Figuren, alle Ziele treffbar
      await buehneBereit(page);
      await expect(page.locator('[data-buehne] [data-figur-fehlt]').first()).toBeVisible();
      await foto(page, 'ohne-rueckkehr-buehne');

      // Fenster: kein ewiges „wird gemalt …“
      await zuchtbuchOeffnen(page);
      await expect.poll(() => fensterBilder(page).then((b) => b.every((x) => x === 'fehler'))).toBe(true);
      await foto(page, 'ohne-rueckkehr-fenster');
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-raum][data-fenster]')).toHaveAttribute('data-fenster', '');

      // Erneut versuchen: neuer Kontext, alles gemalt
      await page.locator('[data-grafikhinweis]').getByRole('button', { name: 'Erneut versuchen' }).click();
      await expect(page.locator('[data-grafikhinweis]')).toHaveCount(0);
      await expect(page.locator('[data-buehne] [data-figur-fehlt]')).toHaveCount(0, { timeout: 30_000 });
      await buehneBereit(page);
      await expect.poll(() => grafikZustand(page)).toBe('bereit');
      await alleGemalt(page);
    });
  });
});

test.describe('Bewegung der Bühne hinter Fenstern', () => {
  // Leistungsmessung 2026-11-16: Mit offenem Steckbrief lief die Bewegung der Box mit 60 Bildern je Sekunde weiter.
  // Entscheidung des Auftraggebers 2026-11-17: Solange ein Fenster offen ist, ruht sie; danach läuft sie weiter.
  test('ruht, solange ein Fenster offen ist, und läuft nach dem Schließen weiter', async ({ page }) => {
    const s = new Spieler(page);
    await s.einrichten();
    await s.gehe('/?demo=ausgebaut#/box/D3');
    await buehneBereit(page);
    const figur = buehne(page).locator('[data-figur-bewegung]');
    const fenster = page.locator('[data-raum][data-fenster]');
    await expect(figur).toHaveAttribute('data-figur-bewegung', 'laeuft');

    await page.keyboard.press('m');
    await expect(fenster).toHaveAttribute('data-fenster', 'menue');
    await expect(figur).toHaveAttribute('data-figur-bewegung', 'ruht');

    await page.keyboard.press('Escape');
    await expect(fenster).toHaveAttribute('data-fenster', '');
    await expect(figur).toHaveAttribute('data-figur-bewegung', 'laeuft');
  });
});
