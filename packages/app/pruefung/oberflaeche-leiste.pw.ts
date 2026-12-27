/**
 * Leiste mit allen sieben Orten (läuft mit der Oberflächenprüfung): In jeder Breite ab 1280 px steht sie in einer Zeile
 * und nennt jeden Ort beim Namen – lesbar, nicht abgeschnitten, ohne einen Nachbarn zu berühren. Dazu die Ortsschilder
 * der Übersicht (Taste H).
 */
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';
import { Spieler } from './spieler.ts';

const SIEBEN_ORTE = '/?demo=ausgebaut&stufen=schiessstand:1';
const ORTE = ['Übersicht', 'Stall', 'Bruthaus', 'Labor', 'Kontor', 'Stadt', 'Trainingsplatz'];
const FORMATE = [[1280, 720], [1440, 900], [1600, 900], [1920, 1080]] as const;
/** Kleinste Schrift der Ortsnamen in CSS-Pixeln. */
const KLEINSTE_SCHRIFT = 12;

test.use({ konsoleIgnorieren: /Download the Svelte|GPU stall|WebGL/, trace: 'off' });

/** Maße der Leiste und ihrer Ortsnamen in CSS-Pixeln. */
function messeLeiste(page: Page) {
  return page.evaluate(() => {
    const leiste = document.querySelector<HTMLElement>('[data-leiste]')!;
    const reihe = leiste.firstElementChild!;
    const kasten = (e: Element | Range) => { const { left, right, top, bottom } = e.getBoundingClientRect(); return { left, right, top, bottom }; };
    return {
      teile: [...reihe.children].filter((e) => e.getBoundingClientRect().width > 1).map(kasten),
      rechts: reihe.scrollWidth - reihe.clientWidth,
      status: kasten(leiste.querySelector('[data-statuszeile]')!),
      orte: [...leiste.querySelectorAll<HTMLElement>('[data-ortsname]')].map((e) => {
        const text = document.createRange();
        text.selectNodeContents(e);
        return { name: e.textContent, sichtbar: e.checkVisibility(), schrift: parseFloat(getComputedStyle(e).fontSize), text: kasten(text), knopf: kasten(e.closest('button')!) };
      }),
    };
  });
}

for (const [breite, hoehe] of FORMATE) {
  test(`Leiste mit sieben Orten bei ${breite} × ${hoehe}: einzeilig, alle Namen`, async ({ page }) => {
    const s = new Spieler(page);
    await page.setViewportSize({ width: breite, height: hoehe });
    await s.gehe(`${SIEBEN_ORTE}#/stall`);
    await s.ruhe();
    const { teile, rechts, status, orte } = await messeLeiste(page);
    expect(orte.map((o) => o.name)).toEqual(ORTE);
    expect(rechts, 'nichts ragt hinaus').toBeLessThanOrEqual(0);
    for (const [i, t] of teile.entries()) if (i) expect(t.left, 'einzeilig: jeder Teil rechts vom vorigen').toBeGreaterThanOrEqual(teile[i - 1]!.right);
    expect(status.right - status.left, 'Statuszeile brauchbar').toBeGreaterThan(140);
    for (const [i, o] of orte.entries()) {
      expect(o.sichtbar, o.name!).toBe(true);
      expect(o.schrift, o.name!).toBeGreaterThanOrEqual(KLEINSTE_SCHRIFT);
      expect(o.text.left, `${o.name} im Knopf`).toBeGreaterThanOrEqual(o.knopf.left);
      expect(o.text.right, `${o.name} im Knopf`).toBeLessThanOrEqual(o.knopf.right);
      expect(o.text.bottom, `${o.name} im Bild`).toBeLessThanOrEqual(hoehe);
      if (i) expect(o.knopf.left, `${o.name} neben ${orte[i - 1]!.name}`).toBeGreaterThanOrEqual(orte[i - 1]!.knopf.right);
    }
    // Zugängliche Namen: sichtbarer Text einmal, keine Verdopplung
    const nav = page.getByRole('navigation', { name: 'Schnellnavigation' });
    await expect(nav.getByRole('button', { name: /^Stadt\s?, Taste 6$/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /^1 Woche weiter$/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Zurück$/ })).toBeVisible();
  });
}

test('Übersicht: Ortsschilder nur mit Taste H, lesbar und ohne Überdeckung', async ({ page }) => {
  const s = new Spieler(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await s.gehe(`${SIEBEN_ORTE}#/hof`);
  await s.ruhe();
  const schilder = page.locator('[data-buehne-schild^="ort-"]');
  await expect(schilder).toHaveCount(0);
  await page.keyboard.press('h');
  await expect(schilder).toHaveText(['Stall', 'Bruthaus', 'Labor', 'Kontor', 'Trainingsplatz', 'Sonnenwiese', 'Stadt']);
  const kaesten = await page.locator('[data-buehne-schild^="ort-"], [data-buehne-titel]').evaluateAll((alle) => alle.map((e) => {
    const r = e.getBoundingClientRect();
    return { name: e.textContent!.trim(), schrift: parseFloat(getComputedStyle(e).fontSize) * (r.width / (e as HTMLElement).offsetWidth), x0: r.left, y0: r.top, x1: r.right, y1: r.bottom };
  }));
  for (const [i, a] of kaesten.entries()) {
    expect(a.schrift, a.name).toBeGreaterThanOrEqual(12);
    for (const b of kaesten.slice(i + 1)) expect(a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0, `${a.name} / ${b.name}`).toBe(true);
  }
  await page.keyboard.press('h');
  await expect(schilder).toHaveCount(0);
});
