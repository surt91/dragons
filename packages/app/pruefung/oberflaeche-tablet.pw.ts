/**
 * Tablets im Querformat (ADR 0064; läuft mit der Oberflächenprüfung): mit dem Finger statt der Maus. Antippen und Wischen
 * im Raum, die Leiste in einer Zeile, Bedienhinweise für den Finger, jedes Minispiel und das Ziehen in Trophäenzimmer und
 * Fotomodus. Größen: sichtbare Fläche im Browser, vom kleinsten geprüften Tablet bis zu einem mittleren.
 */
import type { CDPSession, Locator, Page } from '@playwright/test';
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

type Punkt = readonly [number, number];

/** Was gerade auf dem Glas liegt: ein Punkt je Finger, keiner beim Loslassen. */
const finger = (cdp: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd', ...punkte: Punkt[]) =>
  cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punkte.map(([x, y], id) => ({ x, y, id })) });

/** Ein Finger zieht von einem Punkt zum anderen; `halten` läuft, solange er noch liegt. */
async function ziehe(cdp: CDPSession, von: Punkt, nach: Punkt, halten?: () => Promise<void>): Promise<void> {
  await finger(cdp, 'touchStart', von);
  for (let i = 1; i <= 12; i++) await finger(cdp, 'touchMove', [von[0] + ((nach[0] - von[0]) * i) / 12, von[1] + ((nach[1] - von[1]) * i) / 12]);
  await halten?.();
  await finger(cdp, 'touchEnd');
}

/** Ein Finger zieht waagrecht. */
const wische = (cdp: CDPSession, von: Punkt, weg: number) => ziehe(cdp, von, [von[0] + weg, von[1]]);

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
  // Der Browser darf das erste Tippen nach dem Wischen nicht verschlucken
  await page.touchscreen.tap(...(await mitte(page, '[data-buehne] [data-id="drache-D1"]')));
  await expect.poll(() => s.hash(), 'das erste Tippen danach').toMatch(/^#\/box\//);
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

/** Öffnet ein Spiel auf der Entwicklerseite und startet es mit dem Finger; prüft, dass keine Tastenhinweise dastehen. */
async function starte(page: Page, adresse: string, spiel: string): Promise<{ s: Spieler; spiel: Locator; cdp: CDPSession }> {
  const s = new Spieler(page);
  await s.gehe(adresse);
  // „Karte lesen“ beginnt ohne Startbildschirm
  if (spiel !== 'kartelesen') await page.locator('[data-minispiel-start]').first().tap();
  const ort = page.locator(`[data-minispiel="${spiel}"]`);
  await expect(ort).toBeVisible({ timeout: s.ms(20_000) });
  await expect(ort.locator('kbd:visible')).toHaveCount(0);
  return { s, spiel: ort, cdp: await page.context().newCDPSession(page) };
}

test('Rennen: im Bild ziehen steuert, der Knopf hält den Sprint', async ({ page }) => {
  const { s, spiel, cdp } = await starte(page, '/?demo=ausgebaut#/minispiele?spiel=rennen&seed=2', 'rennen');
  const k = (await spiel.locator('canvas').boundingBox())!;
  const hoehe = async () => Number(await spiel.getAttribute('data-hoehe'));
  const [x, oben, unten] = [k.x + k.width / 2, k.y + k.height * 0.2, k.y + k.height * 0.8];
  await ziehe(cdp, [x, unten], [x, oben], async () => {
    await expect.poll(hoehe, { message: 'nach oben geschoben steigt der Drache', timeout: s.ms(15_000) }).toBeLessThan(160);
  });
  await ziehe(cdp, [x, oben], [x, unten], async () => {
    await expect.poll(hoehe, { message: 'und nach unten', timeout: s.ms(15_000) }).toBeGreaterThan(280);
  });
  await finger(cdp, 'touchStart', await mitte(page, '[data-minispiel="rennen"] button:has-text("halten")'));
  await expect(spiel.locator('[data-zustand="sprint"][data-an]')).toBeVisible();
  await finger(cdp, 'touchEnd');
  await expect(spiel.locator('[data-zustand="sprint"][data-an]')).toHaveCount(0);
});

test('Ringvorführung: Takt mit dem Finger im Bild, Wahl durch Antippen', async ({ page }) => {
  const { s, spiel } = await starte(page, '/?demo=ausgebaut#/minispiele?spiel=schau&seed=2', 'schau');
  const [x, y] = await mitte(page, '[data-minispiel="schau"] canvas');
  // Jeder gewertete Druck zählt als Treffer oder Fehltritt
  await expect(async () => {
    await page.touchscreen.tap(x, y);
    expect(await spiel.getAttribute('data-takte')).not.toBe('0');
  }).toPass({ timeout: s.ms(20_000) });
  const option = spiel.locator('[data-option]:enabled').first();
  await option.waitFor({ timeout: s.ms(40_000) });
  await option.tap();
  await expect(spiel.locator('[data-option][aria-pressed="true"]')).toHaveCount(1);
});

test('Bänderkampf: Kommandos antippen, ein Tippen ins Bild überspringt die Bewegung', async ({ page }) => {
  const { s, spiel } = await starte(page, '/?demo=start#/minispiele?spiel=kampf&drache=ref:glutdrache&gegner=wyvern&seed=2&auge=1', 'kampf');
  for (const gang of ['1', '2']) {
    await expect(spiel).toHaveAttribute('data-gang', gang, { timeout: s.ms(20_000) });
    await expect(spiel).toHaveAttribute('data-phase', 'wahl', { timeout: s.ms(20_000) });
    await spiel.locator('[data-kommando]').first().tap();
    await expect(spiel).not.toHaveAttribute('data-phase', 'wahl');
    await page.touchscreen.tap(...(await mitte(page, '[data-minispiel="kampf"] canvas')));
  }
});

test('Kampf zu zweit an einem Tablet: beide Finger zugleich wirken', async ({ page }) => {
  const { s, spiel, cdp } = await starte(page, '/?demo=kampf#/trainingsplatz?fenster=uebungslauf:D5:kampf-ko~D4~selbst', 'kampf');
  await expect(spiel).toHaveAttribute('data-phase', 'kampf', { timeout: s.ms(20_000) });
  const taste = (seite: string) => mitte(page, `[data-kreuz="${seite}"] [data-kommando="vorstoss"]`);
  const [links, rechts] = [await taste('eigen'), await taste('gegner')];
  await finger(cdp, 'touchStart', links, rechts);
  await expect.poll(() => spiel.evaluate((e) => [e.dataset['haltungEigen'], e.dataset['haltungGegner']])).not.toContain('frei');
  await finger(cdp, 'touchEnd');
});

test('Karte lesen: Feld antippen, durchstreichen, graben', async ({ page }) => {
  const { spiel } = await starte(page, '/?demo=abenteuer#/minispiele?spiel=karte-wrack', 'kartelesen');
  const feld = spiel.locator('[data-feld]').nth(9);
  const name = (await feld.getAttribute('data-feld'))!;
  await feld.tap();
  await expect(spiel.locator('[data-gewaehlt]')).toHaveAttribute('data-gewaehlt', name);
  await spiel.getByRole('button', { name: 'Durchstreichen' }).tap();
  await expect(feld).toHaveAttribute('data-notiert', '');
  await spiel.getByRole('button', { name: 'Hier graben' }).tap();
  await expect(page.locator(`[data-gegraben="${name}"]`).or(page.getByText(new RegExp(`^${name}: `))).first()).toBeVisible();
});

test('Fotomodus: Griff und Drache mit dem Finger ziehen', async ({ page }) => {
  const s = new Spieler(page);
  await s.gehe('/?demo=ausgebaut#/box/D3?fenster=foto:D3');
  const foto = page.locator('[data-foto]');
  await expect.poll(async () => Number(await foto.getAttribute('data-foto-gemalt')), { timeout: s.ms(60_000) }).toBeGreaterThan(0);
  await page.locator('[data-foto-schritt="fein"]').tap();
  const hals = page.locator('[data-foto-regler="hals"]');
  const vorher = Number(await hals.inputValue());
  const [x, y] = await mitte(page, '[data-foto-griff="kopf"]');
  const cdp = await page.context().newCDPSession(page);
  await ziehe(cdp, [x, y], [x, y + 40]);
  expect(Number(await hals.inputValue()), 'Ziehen am Kopf senkt den Hals').toBeLessThan(vorher - 0.1);
});

test('Trophäenzimmer: Umräumen mit dem Finger zieht das Stück, nicht den Raum', async ({ page }) => {
  const s = new Spieler(page);
  await s.gehe('/?demo=trophaeenzimmer#/trophaeenzimmer');
  await buehneBereit(page);
  const einlage = page.locator('[data-tz-einlage]');
  await einlage.locator('[data-tz-bearbeiten]').tap();
  await expect(einlage).toHaveAttribute('data-tz-modus', 'umraeumen');
  const cdp = await page.context().newCDPSession(page);
  // Wischen neben den Stücken schiebt auch hier den Raum: bis Vitrine und Truhe beide im Bild sind
  for (let i = 0; i < 2; i++) await wische(cdp, [900, 120], -640);
  await s.ruhe();
  await einlage.locator('[data-ablage="truhe"]').tap();
  const eintrag = '[data-tz-leiste="truhe"] [data-eintrag="fundstueck:nebelkrone"]';
  await page.locator(eintrag).scrollIntoViewIfNeeded();
  const vorher = await blick(page);
  await ziehe(cdp, await mitte(page, eintrag), await mitte(page, '[data-ablage="raster:vitrine:3,1"]'));
  const krone = '[data-tz-einlage] [data-griff="fundstueck:nebelkrone"]';
  await expect(page.locator(krone), 'steht in der Vitrine').toBeVisible();
  await expect(page.locator(eintrag)).toHaveCount(0);
  await ziehe(cdp, await mitte(page, krone), await mitte(page, '[data-tz-leiste="truhe"]'));
  await expect(page.locator(eintrag), 'liegt wieder in der Truhe').toBeVisible();
  expect(await blick(page), 'der Raum bleibt stehen').toBe(vorher);
});

test.describe('Mit der Maus', () => {
  test.use({ hasTouch: false });
  test('bleibt bei gleicher Fenstergröße alles beim Alten: Schriftgröße und Tastenhinweise', async ({ page }) => {
    const s = new Spieler(page);
    await s.gehe(`${SIEBEN_ORTE}#/stall`);
    await s.ruhe();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe('16px');
    await s.gehe('/?demo=zielschiessen#/stadt?fenster=minispiel:erster');
    await expect(page.locator('[data-fensterschicht] kbd:visible').first()).toBeVisible();
    await expect(page.locator('[data-fensterschicht]').getByText('Zum Zielen den Finger ins Bild legen')).toBeHidden();
  });
});
