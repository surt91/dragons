/**
 * Füllende Spielbühne (ADR 0058; läuft mit der Oberflächenprüfung): Im Lauf der Ringvorführung nimmt die Bühne fast den
 * ganzen Bildschirm ein, Fenstertitel und Leiste ruhen; vor und nach dem Lauf steht der gewohnte Rahmen. Die übrigen
 * Minispiele behalten ihn auch im Lauf.
 */
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';
import { Spieler } from './spieler.ts';

const SCHAU = '/?demo=ausgebaut#/stadt?fenster=minispiel:erster';
const START = '[data-minispiel-start]';

test.use({ konsoleIgnorieren: /Download the Svelte|GPU stall|WebGL/, trace: 'off' });

/** Mindestanteil der Bühne am Bildschirm in Prozent (Auftraggeber 2026-12-26). */
const ANTEILE = [
  { breite: 1280, hoehe: 720, mindestens: 60 },
  { breite: 1440, hoehe: 900, mindestens: 60 },
  { breite: 1920, hoehe: 1080, mindestens: 70 },
] as const;

/** Lage des Bildes und der Bänder; `titel` ist die sichtbare Höhe des Fenstertitels. */
function lage(page: Page) {
  return page.evaluate(() => {
    const kasten = (sel: string) => document.querySelector(sel)!.getBoundingClientRect();
    const bild = kasten('[data-minispiel] canvas');
    const [oben, unten] = [kasten('[data-band="oben"]'), kasten('[data-band="unten"]')];
    return {
      anteil: (bild.width * bild.height * 100) / (innerWidth * innerHeight),
      format: bild.width / bild.height,
      bedecktOben: (Math.max(0, oben.bottom - bild.top) * 540) / bild.height,
      bedecktUnten: (Math.max(0, bild.bottom - unten.top) * 540) / bild.height,
      ausserhalb: Math.max(-oben.top, unten.bottom - innerHeight, -bild.left, bild.right - innerWidth),
      titel: kasten('[data-fenstertitel]').height,
    };
  });
}

const rahmenSteht = async (page: Page, wann: string): Promise<void> => {
  await expect(page.locator('[data-leiste]'), `${wann}: Leiste`).toBeVisible();
  await expect(page.locator('[data-band]'), `${wann}: keine Bänder`).toHaveCount(0);
  expect((await page.locator('[data-fenstertitel]').boundingBox())!.height, `${wann}: Fenstertitel`).toBeGreaterThan(10);
};

test('Ringvorführung: Die Bühne füllt den Bildschirm', async ({ page }) => {
  const s = new Spieler(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await s.gehe(`${SCHAU}&test=gut&halt=18`);
  await expect(page.locator('[data-minispiel="schau"][data-angehalten="ja"]')).toBeVisible({ timeout: s.ms(60_000) });
  await expect(page.locator('[data-leiste]')).toBeHidden();
  for (const gross of [false, true]) {
    await page.evaluate((g) => (document.documentElement.dataset['schrift'] = g ? 'gross' : 'normal'), gross);
    for (const { breite, hoehe, mindestens } of ANTEILE) {
      const wo = `${breite} × ${hoehe}${gross ? ', große Schrift' : ''}`;
      await page.setViewportSize({ width: breite, height: hoehe });
      await s.ruhe();
      const l = await lage(page);
      expect(l.anteil, `${wo}: Anteil der Bühne`).toBeGreaterThanOrEqual(mindestens);
      expect(l.format, `${wo}: Seitenverhältnis`).toBeCloseTo(960 / 540, 2);
      // Mehr verdeckte Hut, Schild oder Taktleiste (BEDECKBAR in SchauSpiel.svelte)
      expect(l.bedecktOben, `${wo}: oberes Band über dem Bild`).toBeLessThanOrEqual(20.5);
      expect(l.bedecktUnten, `${wo}: unteres Band über dem Bild`).toBeLessThanOrEqual(12.5);
      expect(l.ausserhalb, `${wo}: alles auf dem Bildschirm`).toBeLessThanOrEqual(0.5);
      expect(l.titel, `${wo}: Fenstertitel nur für Bildschirmleser`).toBeLessThanOrEqual(1);
      for (const knopf of ['Pause', 'Aufgeben', 'Schließen (Esc)']) {
        await expect(page.getByRole('button', { name: knopf }), `${wo}: ${knopf}`).toBeInViewport({ ratio: 1 });
      }
    }
  }
});

test('Ringvorführung: Fokus, Pause und Aufgeben auf der füllenden Bühne', async ({ page }) => {
  const s = new Spieler(page);
  await s.gehe(SCHAU);
  await expect(page.locator(START)).toBeFocused({ timeout: s.ms(60_000) });
  await rahmenSteht(page, 'Einführung');

  await page.keyboard.press('Enter');
  const spiel = page.locator('[data-minispiel="schau"]');
  await expect(spiel).toBeFocused();
  await expect(page.locator('[data-leiste]')).toBeHidden();

  // Esc hält nur an, noch einmal Esc spielt weiter
  await page.keyboard.press('Escape');
  await expect(spiel.getByText('Pausiert')).toBeVisible();
  await expect(page.locator('[data-aufgeben-frage]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(spiel).toBeFocused();

  // × fragt nach und nennt die Folge
  await page.getByRole('button', { name: 'Schließen (Esc)' }).click();
  await expect(page.locator('[data-aufgeben-frage]')).toContainText('schwacher Lauf');
  await expect(page.locator('[data-leiste]')).toBeHidden();
  await page.getByRole('button', { name: 'Weiterspielen' }).click();
  await expect(spiel).toBeFocused();

  await page.locator('[data-ausstieg]').click();
  await page.locator('[data-aufgeben]').click();
  await expect.poll(async () => (await s.zustand()).fenster).not.toBe('minispiel');
  await expect(page.locator('[data-leiste]')).toBeVisible();
});

test('Ringvorführung: Die Bühne springt im Lauf nicht, danach steht der Rahmen wieder', async ({ page }) => {
  const s = new Spieler(page);
  // Je Bild festhalten: Lagen der Leinwand im Lauf, und den Abschluss, der nur kurz steht
  await page.addInitScript(() => {
    const w = window as unknown as { __lagen: Set<string>; __abschluss: { leiste: string; titel: number; baender: number; fokus: boolean } | null };
    w.__lagen = new Set();
    w.__abschluss = null;
    const sieh = (): void => {
      const bild = document.querySelector('[data-minispiel] canvas')?.getBoundingClientRect();
      if (bild) w.__lagen.add([bild.x, bild.y, bild.width, bild.height].map(Math.round).join(' '));
      const abschluss = document.querySelector('[data-abschluss]');
      if (abschluss && !w.__abschluss) {
        w.__abschluss = {
          leiste: getComputedStyle(document.querySelector('[data-leiste]')!).visibility,
          titel: document.querySelector('[data-fenstertitel]')!.getBoundingClientRect().height,
          baender: document.querySelectorAll('[data-band]').length,
          fokus: abschluss.contains(document.activeElement),
        };
      }
      requestAnimationFrame(sieh);
    };
    requestAnimationFrame(sieh);
  });
  await s.gehe(`${SCHAU}&test=gut`);
  await page.waitForFunction(() => (window as unknown as { __abschluss: unknown }).__abschluss !== null, null, { timeout: s.ms(110_000) });
  const { lagen, abschluss } = await page.evaluate(() => {
    const w = window as unknown as { __lagen: Set<string>; __abschluss: { leiste: string; titel: number; baender: number; fokus: boolean } };
    return { lagen: [...w.__lagen], abschluss: w.__abschluss };
  });
  expect(lagen, 'eine Lage im ganzen Lauf').toHaveLength(1);
  expect(abschluss).toMatchObject({ leiste: 'visible', baender: 0, fokus: true });
  expect(abschluss.titel, 'Fenstertitel wieder da').toBeGreaterThan(10);
});

for (const [name, adresse] of [
  ['Kampf', '/?demo=kampf#/stadt?fenster=minispiel:erster&test=gut&halt=1.7'],
  ['Rennen', '/?demo=lindwurm#/stadt?fenster=minispiel:erster&test=gut&halt=4'],
] as const) {
  test(`${name} behält den Rahmen im Lauf`, async ({ page }) => {
    const s = new Spieler(page);
    await s.gehe(adresse);
    await expect(page.locator('[data-minispiel][data-angehalten="ja"]')).toBeVisible({ timeout: s.ms(60_000) });
    await rahmenSteht(page, name);
  });
}
