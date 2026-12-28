/**
 * Smartphones im Querformat (ADR 0065; läuft mit der Oberflächenprüfung). Größen: sichtbare Fläche im Browser, vom
 * kleinsten geprüften Gerät bis zu einem großen. Geprüft wird, was dort knapp ist: Die Leiste passt neben die Bühne,
 * Fenster lassen Platz zum Lesen und ragen nirgends hinaus, Minispiele haben Bild und Steuerung zugleich im Blick.
 */
import type { CDPSession, Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';
import { Spieler } from './spieler.ts';
import { BROWSER } from './umgebung.ts';

const FORMATE = [[667, 331], [734, 340], [844, 390], [915, 412]] as const;
const KLEINSTES = { width: 667, height: 331 };

test.use({ hasTouch: true, viewport: KLEINSTES, konsoleIgnorieren: /Download the Svelte|GPU stall|WebGL/, trace: 'off' });
test.skip(BROWSER !== 'chromium', 'Nur Chromium ahmt den Finger als einzigen Zeiger nach');

const buehneBereit = (page: Page) => expect(page.locator('[data-buehne][data-bereit="ja"]')).toBeVisible();

for (const [breite, hoehe] of FORMATE) {
  test(`Leiste bei ${breite} × ${hoehe}: neben der Bühne, ganz zu sehen und groß genug für den Finger`, async ({ page }) => {
    const s = new Spieler(page);
    await page.setViewportSize({ width: breite, height: hoehe });
    await s.gehe('/?demo=ausgebaut&stufen=schiessstand:1#/stall');
    await buehneBereit(page);
    const lage = await page.evaluate(() => {
      const buehne = document.querySelector('[data-buehnenflaeche]')!.getBoundingClientRect();
      const knoepfe = [...document.querySelectorAll('[data-leiste] button')].map((e) => e.getBoundingClientRect()).filter((k) => k.width > 0);
      return {
        anzahl: knoepfe.length,
        draussen: knoepfe.filter((k) => k.left < 0 || k.top < 0 || k.right > innerWidth + 1 || k.bottom > innerHeight + 1).length,
        aufDerBuehne: knoepfe.filter((k) => k.right > buehne.left + 1 && k.left < buehne.right - 1).length,
        kleinster: Math.min(...knoepfe.map((k) => Math.min(k.width, k.height))),
        buehnenhoehe: buehne.height,
      };
    });
    expect(lage.anzahl).toBeGreaterThan(10);
    expect(lage).toMatchObject({ draussen: 0, aufDerBuehne: 0, buehnenhoehe: hoehe });
    expect(lage.kleinster).toBeGreaterThanOrEqual(30);
  });
}

/** Je Rahmen und Aufbau ein Fenster: Buch mit Daumenregister, Buch ohne, Blatt, Tabelle, Karte, Pergament. */
const FENSTER = [
  ['Steckbrief', '/?demo=ausgebaut#/box/D3?fenster=steckbrief:D3'],
  ['Zuchtbuch', '/?demo=ausgebaut#/kontor?fenster=zuchtbuch'],
  ['Notizbuch', '/?demo=ausgebaut#/kontor?fenster=notizbuch'],
  ['Vergleich', '/?demo=ausgebaut#/box/D3?fenster=vergleich:D3'],
  ['Einstieg', '/?demo=ausgebaut#/hof?fenster=einstieg'],
  ['Kinderstube', '/?demo=ausgebaut#/bruthaus?fenster=kinderstube'],
  ['Karte', '/?demo=ausgebaut#/hof?fenster=karte'],
  ['Menü', '/?demo=ausgebaut#/hof?fenster=menue'],
] as const;

for (const [name, adresse] of FENSTER) {
  test(`Fenster ${name}: Platz zum Lesen, nichts ragt hinaus, „Weiter“ bleibt frei`, async ({ page }) => {
    const s = new Spieler(page);
    await s.gehe(adresse);
    await buehneBereit(page);
    await expect(page.locator('[data-fensterschicht] [data-fensterart]').first()).toBeVisible();
    await s.ruhe();
    const lage = await page.evaluate(() => {
      const fenster = document.querySelector('[data-fensterschicht] [data-fensterart]')!;
      const f = fenster.getBoundingClientRect();
      const koerper = fenster.querySelector('[data-schnitt]')!;
      const stand = document.querySelector('[data-leiste] [data-datum]')!.getBoundingClientRect();
      return {
        // Kurze Fenster sind so hoch wie ihr Inhalt
        genugHoehe: koerper.scrollHeight <= koerper.clientHeight + 1 || koerper.clientHeight / innerHeight > 0.5,
        draussen: f.left < -1 || f.top < -1 || f.right > innerWidth + 1 || f.bottom > innerHeight + 1,
        // Das Daumenregister ragt mit Absicht über die Seite
        seitlich: [...koerper.querySelectorAll('[data-fensterinhalt] :is(p, table, button, h3, li)')].filter((e) => {
          const k = e.getBoundingClientRect();
          return k.width > 1 && !e.closest('[data-daumenregister]') && (k.right > f.right + 1 || k.left < f.left - 1);
        }).length,
        verdecktStand: f.right > stand.left + 1,
      };
    });
    expect(lage).toEqual({ genugHoehe: true, draussen: false, seitlich: 0, verdecktStand: false });
  });
}

const MINISPIELE = [
  ['Schau', '/?demo=ausgebaut#/stadt?fenster=minispiel:erster&test=gut&halt=18'],
  ['Rennen', '/?demo=lindwurm#/stadt?fenster=minispiel:erster&test=gut&halt=12'],
  ['Zielschießen', '/?demo=zielschiessen#/stadt?fenster=minispiel:erster&test=gut&halt=8'],
  ['Bänderkampf', '/?demo=kampf#/stadt?fenster=minispiel:erster&test=gut&halt=1.7'],
  ['K.-o.-Kampf', '/?demo=kampf#/trainingsplatz?fenster=uebungslauf:D5:kampf-ko~D4&test=mittel&halt=6'],
  ['K.-o.-Kampf zu zweit', '/?demo=kampf#/trainingsplatz?fenster=uebungslauf:D5:kampf-ko~D4~selbst&test=mittel&halt=6'],
] as const;

for (const [name, adresse] of MINISPIELE) {
  test(`${name}: Bild und Steuerung zugleich im Blick`, async ({ page }) => {
    const s = new Spieler(page);
    await s.gehe(adresse);
    await expect(page.locator('[data-minispiel][data-angehalten]')).toBeAttached({ timeout: s.ms(30_000) });
    const lage = await page.locator('[data-minispiel]').evaluate((spiel) => {
      const bild = spiel.querySelector('canvas')!.getBoundingClientRect();
      const knoepfe = [...spiel.querySelectorAll('button')].map((e) => e.getBoundingClientRect()).filter((k) => k.width > 0);
      const kreuz = document.querySelector('[data-fensterart] [aria-label^="Schließen"]')?.getBoundingClientRect();
      return {
        anteil: bild.width / innerWidth,
        draussen: knoepfe.filter((k) => k.left < -1 || k.top < -1 || k.right > innerWidth + 1 || k.bottom > innerHeight + 1).length,
        unterDemKreuz: kreuz ? knoepfe.filter((k) => k.right > kreuz.left + 2 && k.left < kreuz.right && k.top < kreuz.bottom - 6 && k.bottom > kreuz.top).length : -1,
      };
    });
    expect(lage).toMatchObject({ draussen: 0, unterDemKreuz: 0 });
    expect(lage.anteil).toBeGreaterThan(name.endsWith('zu zweit') ? 0.45 : 0.65);
  });
}

test('Rennen: Halten neben dem Bild hält den Sprint, Loslassen beendet ihn', async ({ page }) => {
  const s = new Spieler(page);
  await s.gehe('/?demo=start#/minispiele?spiel=rennen&seed=2');
  await page.locator('[data-minispiel-start]').first().tap();
  const spiel = page.locator('[data-minispiel="rennen"]');
  await expect(spiel).toBeVisible({ timeout: s.ms(20_000) });
  const k = (await spiel.locator('button:has-text("halten")').boundingBox())!;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: k.x + k.width / 2, y: k.y + k.height / 2 }] });
  await expect(spiel.locator('[data-zustand="sprint"][data-an]')).toBeVisible();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(spiel.locator('[data-zustand="sprint"][data-an]')).toHaveCount(0);
});

type Punkt = readonly [number, number];
const finger = (cdp: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd', ...punkte: Punkt[]) =>
  cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punkte.map(([x, y], id) => ({ x, y, id })) });

test('Rennen: Der Steuerknüppel zählt den Weg des Daumens, nicht seinen Ort', async ({ page }) => {
  const s = new Spieler(page);
  await s.gehe('/?demo=lindwurm#/stadt?fenster=minispiel:erster');
  await page.locator('[data-minispiel-start]').first().tap();
  const spiel = page.locator('[data-minispiel="rennen"]');
  await expect(spiel.locator('[data-knueppel="frei"]'), 'lädt vor dem Start ein').toBeVisible({ timeout: s.ms(20_000) });
  await expect(spiel.locator('[data-knueppel]'), 'verschwindet mit dem Start').toHaveCount(0, { timeout: s.ms(20_000) });
  const k = (await spiel.locator('canvas').boundingBox())!;
  const hoehe = async () => Number(await spiel.getAttribute('data-hoehe'));
  const cdp = await page.context().newCDPSession(page);
  // Der Daumen bleibt unten im Bild: Nach seinem Ort müsste der Drache sinken
  const [x, y] = [k.x + k.width * 0.2, k.y + k.height * 0.85];
  const vorher = await hoehe();
  await finger(cdp, 'touchStart', [x, y]);
  await expect(spiel.locator('[data-knueppel="liegt"]')).toBeVisible();
  await finger(cdp, 'touchMove', [x, y - 35]);
  await expect(spiel.locator('[data-knueppel]')).toHaveAttribute('data-richtung', 'hoch');
  await expect.poll(hoehe, { message: 'steigt', timeout: s.ms(15_000) }).toBeLessThan(vorher - 40);
  const oben = await hoehe();
  await finger(cdp, 'touchMove', [x, y + 40]);
  await expect.poll(hoehe, { message: 'sinkt', timeout: s.ms(15_000) }).toBeGreaterThan(oben + 40);
  await finger(cdp, 'touchEnd');
  await expect(spiel.locator('[data-knueppel]')).toHaveCount(0);
});

test('K.-o.-Kampf: Schieben gibt das Kommando der Richtung, zu zweit jeder in seiner Bildhälfte', async ({ page }) => {
  const s = new Spieler(page);
  await s.gehe('/?demo=kampf#/trainingsplatz?fenster=uebungslauf:D5:kampf-ko~D4~selbst');
  await page.locator('[data-minispiel-start]').first().tap();
  const spiel = page.locator('[data-minispiel="kampf"]');
  await expect(spiel).toHaveAttribute('data-phase', 'kampf', { timeout: s.ms(20_000) });
  const k = (await spiel.locator('canvas').boundingBox())!;
  const cdp = await page.context().newCDPSession(page);
  const y = k.y + k.height / 2;
  const [links, rechts] = [k.x + k.width * 0.25, k.x + k.width * 0.75];
  await finger(cdp, 'touchStart', [links, y], [rechts, y]);
  await expect(spiel.locator('[data-knueppel="liegt"]')).toHaveCount(2);
  // Beide zum Gegner hin: Vorstoß gegen Vorstoß
  await finger(cdp, 'touchMove', [links + 30, y], [rechts - 30, y]);
  await expect(spiel.locator('[data-richtung="rechts"]')).toContainText('Vorstoß');
  await expect(spiel.locator('[data-richtung="links"]')).toContainText('Vorstoß');
  await expect.poll(() => spiel.evaluate((e) => [e.dataset['haltungEigen'], e.dataset['haltungGegner']])).not.toContain('frei');
  await finger(cdp, 'touchEnd');
  await expect(spiel.locator('[data-knueppel]')).toHaveCount(0);
});

test('Lehrjahr: Das Lesezeichen liegt neben dem Schließkreuz, nicht darauf', async ({ page }) => {
  const s = new Spieler(page);
  await s.gehe('/?seed=5&gruenden=1#/hof');
  await page.locator('[data-feld="tutorial"] input').check();
  await page.locator('[data-gruenden-weiter] button').tap();
  await page.locator('[data-siegeln] button').tap();
  await page.getByText('Willkommen im Gestüt').first().waitFor();
  await s.schliesseAlles();
  await page.keyboard.press('j');
  const lesezeichen = page.locator('[data-tutorial-lesezeichen]');
  await lesezeichen.tap();
  await expect(page.locator('[data-tutorial-weiter]')).toBeVisible();
});

test('Startbildschirm: Manifest und Symbole sind da', async ({ page }) => {
  const s = new Spieler(page);
  await s.gehe('/?demo=start#/hof');
  const adresse = await page.locator('link[rel="manifest"]').evaluate((e) => (e as HTMLLinkElement).href);
  const manifest = (await (await page.request.get(adresse)).json()) as { orientation: string; icons: { src: string }[] };
  expect(manifest.orientation).toBe('landscape');
  for (const { src } of manifest.icons) expect((await page.request.get(new URL(src, adresse).href)).ok()).toBe(true);
});
