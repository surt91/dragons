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

/**
 * Nähte der Hintergrundkacheln (Trophäenzimmer aus Abschnitten, Labor mit Werkecke): Bei skalierter Bühne und
 * gebrochenem Blick stießen zwei Kacheln mit halbdurchsichtig geglätteten Kanten aneinander, und der dunkle Grund schien
 * als senkrechte Linie durch (2026-11-17, Trophäenzimmer Stufe 3 bei 1920 × 1080). Geprüft wird im Bildschirmfoto an
 * jeder sichtbaren Grenze (`data-kachel`): Keine Spalte nahe der Grenze ist in einem großen Teil der Zeilen deutlich
 * dunkler als die Spalten drei Pixel links und rechts davon.
 */
async function nahtLinien(page: Page): Promise<{ x: number; anteil: number }[]> {
  const grenzen = await page.evaluate(() => {
    const b = document.querySelector('[data-buehne]')!.getBoundingClientRect();
    const xs = [...document.querySelectorAll('[data-buehne] [data-kachel]')]
      .filter((k) => k.getAttribute('data-kachel') !== '0')
      .map((k) => k.getBoundingClientRect().left)
      .filter((x) => x > b.left + 8 && x < b.right - 8);
    return { xs: [...new Set(xs.map((x) => Math.round(x * 4) / 4))], oben: b.top + b.height * 0.12, unten: b.top + b.height * 0.9 };
  });
  if (grenzen.xs.length === 0) return [];
  const bild = (await page.screenshot({ type: 'png' })).toString('base64');
  return page.evaluate(async ({ bild, grenzen }) => {
    const img = new Image();
    img.src = `data:image/png;base64,${bild}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0);
    const f = img.naturalWidth / window.innerWidth;
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    const hell = (x: number, y: number): number => {
      const i = (y * c.width + x) * 4;
      return (d[i]! + d[i + 1]! + d[i + 2]!) / 3;
    };
    const y0 = Math.round(grenzen.oben * f);
    const y1 = Math.round(grenzen.unten * f);
    return grenzen.xs.map((gx) => {
      let anteil = 0;
      for (let x = Math.round(gx * f) - 2; x <= Math.round(gx * f) + 2; x++) {
        let dunkel = 0;
        for (let y = y0; y < y1; y++) if (hell(x, y) < (hell(x - 3, y) + hell(x + 3, y)) / 2 - 15) dunkel++;
        anteil = Math.max(anteil, dunkel / (y1 - y0));
      }
      return { x: gx, anteil };
    });
  }, { bild, grenzen });
}

/** So viel der Zeilen darf eine Spalte an einer Grenze dunkler sein: Linien im Bild sind kurz, die Lücke lief durch. */
const NAHT_LINIE_GRENZE = 0.5;

test.describe('Nähte der Hintergrundkacheln', () => {
  for (const gross of [false, true]) {
    test(`ohne durchscheinende Linie (${gross ? 'große' : 'normale'} Schrift)`, async ({ page }) => {
      const s = new Spieler(page);
      test.setTimeout(s.ms(600_000));
      await s.einrichten();
      const befunde: string[] = [];
      let geprueft = 0;
      for (const [b, h] of [[1280, 720], [1600, 900], [1920, 1080], [2560, 1080]] as const) {
        await page.setViewportSize({ width: b, height: h });
        for (const [raum, stufe] of [['trophaeenzimmer', 'kontor:1'], ['trophaeenzimmer', 'kontor:2'], ['trophaeenzimmer', 'kontor:3'], ['labor', 'labor:2']] as const) {
          for (const blick of [0, 0.29, 0.63, 1]) {
            // eigene Adresse je Lauf: Ein reiner Wechsel des Hash lädt nicht neu, der Blick bliebe stehen
            await s.gehe(`/?demo=start&stufen=${stufe}&lauf=${b}-${blick}#/${raum}?blick=${blick}`);
            await page.evaluate((g) => (document.documentElement.dataset['schrift'] = g ? 'gross' : 'normal'), gross);
            await buehneBereit(page);
            await expect(page.locator('[data-bild="laedt"]')).toHaveCount(0, { timeout: s.ms(30_000) });
            await s.ruhe();
            for (const n of await nahtLinien(page)) {
              geprueft++;
              if (n.anteil > NAHT_LINIE_GRENZE) befunde.push(`${b}×${h} ${raum} ${stufe} Blick ${blick}: Linie bei x ${n.x} (${(n.anteil * 100).toFixed(0)} % der Zeilen)`);
            }
          }
        }
      }
      expect(geprueft, 'geprüfte Nähte').toBeGreaterThan(20);
      expect(befunde, 'durchscheinende Linien an Kachelgrenzen').toEqual([]);
    });
  }
});
