/**
 * Füllende Spielbühne (ADR 0058; läuft mit der Oberflächenprüfung): Im Lauf der Ringvorführung, des Rennens und des
 * Zielschießens nimmt die Bühne fast den ganzen Bildschirm ein, Fenstertitel und Leiste ruhen; vor und nach dem Lauf steht der gewohnte Rahmen.
 * Der Kampf behält ihn auch im Lauf.
 */
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';
import { Spieler } from './spieler.ts';

const SCHAU = '/?demo=ausgebaut#/stadt?fenster=minispiel:erster';
const START = '[data-minispiel-start]';

test.use({ konsoleIgnorieren: /Download the Svelte|GPU stall|WebGL/, trace: 'off' });

/** Mindestanteil der Bühne am Bildschirm in Prozent, auch mit großer Schrift. */
const ANTEILE = [
  { breite: 1280, hoehe: 720, mindestens: 75 },
  { breite: 1440, hoehe: 900, mindestens: 85 },
  { breite: 1920, hoehe: 1080, mindestens: 85 },
] as const;

/** Höchste Höhe des unteren Bandes in rem: eine Zeile Steuerung, auch bei der Wahl (Auftraggeber 2026-12-27). */
const BAND_UNTEN = 3.7;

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
      bandOben: oben.height / parseFloat(getComputedStyle(document.documentElement).fontSize),
      bandUnten: unten.height / parseFloat(getComputedStyle(document.documentElement).fontSize),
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
      expect(l.bandUnten, `${wo}: Höhe des unteren Bandes in rem`).toBeLessThanOrEqual(BAND_UNTEN);
      for (const taste of ['1', '2', '3']) {
        await expect(page.locator('[data-band="unten"] kbd').getByText(taste, { exact: true }), `${wo}: Taste ${taste}`).toBeInViewport({ ratio: 1 });
      }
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
  // Mit der Tastatur begonnen und fokussiert, trotzdem kein Rahmen um den ganzen Bildschirm; der Knopf hat seinen Ring
  expect(await spiel.evaluate((e) => {
    const [selbst, davor, danach] = [getComputedStyle(e), getComputedStyle(e, '::before'), getComputedStyle(e, '::after')];
    return { sichtbar: e.matches(':focus-visible'), umriss: selbst.outlineStyle, rand: selbst.borderTopWidth, schatten: selbst.boxShadow, davor: davor.content, danach: danach.content };
  }), 'kein Rahmen um die Bühne').toEqual({ sichtbar: true, umriss: 'none', rand: '0px', schatten: 'none', davor: 'none', danach: 'none' });
  await page.keyboard.press('Tab');
  const pause = page.getByRole('button', { name: 'Pause' });
  await expect(pause).toBeFocused();
  await expect(pause, 'Ring am Knopf').toHaveCSS('outline-style', 'solid');
  const takt = page.getByRole('button', { name: 'Takt' });
  const taktMass = (await takt.boundingBox())!;
  expect(taktMass.height, 'Trefffläche des Takts').toBeGreaterThanOrEqual(44);
  expect(taktMass.width, 'Takt in normaler Breite').toBeLessThan(260);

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

/** Im Rennen etwas weniger als in der Ringvorführung: Unter den Bändern läge sonst der tiefste Lauf (BEDECKBAR in RennSpiel.svelte). */
const ANTEILE_RENNEN = [
  { breite: 1280, hoehe: 720, mindestens: 70 },
  { breite: 1440, hoehe: 900, mindestens: 85 },
  { breite: 1920, hoehe: 1080, mindestens: 80 },
] as const;

/** Höchste Höhe des oberen Bandes im Rennen in rem: eine Zeile Anzeigen. */
const BAND_OBEN_RENNEN = 3.4;

// Ohne Eingaben fliegt der Drache geradeaus: Nach 22 s steht alles im oberen Band, was dort stehen kann (Hochrechnung,
// verpasste Tore bzw. gestreifte Brocken). `abzeichen` zählt die Abzeichen für Tore und Gelände.
for (const [name, adresse, abzeichen] of [
  ['Flugrennen', '/?demo=himmelsdrache#/stadt?fenster=minispiel:erster&halt=22', 2],
  ['Bodenrennen', '/?demo=lindwurm#/stadt?fenster=minispiel:erster&halt=22', 1],
  ['Renn-Probe', '/?demo=proben&ausflug=D3:wolkenkamm#/box/D3?fenster=probe:0&test=gut&halt=6', 0],
] as const) {
  test(`${name}: Die Bühne füllt den Bildschirm`, async ({ page }) => {
    const s = new Spieler(page);
    await page.setViewportSize({ width: 1280, height: 720 });
    await s.gehe(adresse);
    if (abzeichen > 0) await page.locator(START).click({ timeout: s.ms(60_000) });
    await expect(page.locator('[data-minispiel="rennen"][data-angehalten="ja"]')).toBeVisible({ timeout: s.ms(60_000) });
    await expect(page.locator('[data-leiste]')).toBeHidden();
    await expect(page.locator('[data-hindernis]')).toHaveCount(abzeichen);
    for (const gross of [false, true]) {
      await page.evaluate((g) => (document.documentElement.dataset['schrift'] = g ? 'gross' : 'normal'), gross);
      for (const { breite, hoehe, mindestens } of ANTEILE_RENNEN) {
        const wo = `${breite} × ${hoehe}${gross ? ', große Schrift' : ''}`;
        await page.setViewportSize({ width: breite, height: hoehe });
        await s.ruhe();
        const l = await lage(page);
        expect(l.anteil, `${wo}: Anteil der Bühne`).toBeGreaterThanOrEqual(mindestens);
        expect(l.format, `${wo}: Seitenverhältnis`).toBeCloseTo(960 / 540, 2);
        // Mehr verdeckte Tore, Brocken oder den tiefsten Flug (BEDECKBAR in RennSpiel.svelte)
        expect(l.bedecktOben, `${wo}: oberes Band über dem Bild`).toBeLessThanOrEqual(0.5);
        expect(l.bedecktUnten, `${wo}: unteres Band über dem Bild`).toBeLessThanOrEqual(8.5);
        expect(l.ausserhalb, `${wo}: alles auf dem Bildschirm`).toBeLessThanOrEqual(0.5);
        expect(l.bandOben, `${wo}: Höhe des oberen Bandes in rem`).toBeLessThanOrEqual(BAND_OBEN_RENNEN);
        expect(l.bandUnten, `${wo}: Höhe des unteren Bandes in rem`).toBeLessThanOrEqual(BAND_UNTEN);
        for (const taste of ['↑', '↓', 'Leertaste']) {
          await expect(page.locator('[data-band="unten"] kbd').getByText(taste, { exact: true }), `${wo}: Taste ${taste}`).toBeInViewport({ ratio: 1 });
        }
        for (const haken of ['[data-uhr]', '[data-strecke]', ...(abzeichen > 0 ? ['[data-kurs]', '[data-hindernis]'] : [])]) {
          await expect(page.locator(haken).last(), `${wo}: ${haken}`).toBeInViewport({ ratio: 0.99 });
        }
        const knoepfe = await page.locator('[data-band="unten"] button').evaluateAll((alle) => alle.map((k) => k.getBoundingClientRect().height));
        expect(Math.min(...knoepfe), `${wo}: Trefffläche`).toBeGreaterThanOrEqual(44);
      }
    }
  });
}

test('Rennen: Zustände erscheinen, wenn sie gelten; nichts springt, danach steht der Rahmen wieder', async ({ page }) => {
  const s = new Spieler(page);
  // Je Bild festhalten: sichtbare Zustände und die Lagen von Bild, Uhr, Hochrechnung, erstem Tor-Abzeichen und Zuständen
  await page.addInitScript(() => {
    const w = window as unknown as { __zustaende: Set<string>; __lagen: Record<string, string[]> };
    w.__zustaende = new Set();
    w.__lagen = {};
    const sieh = (): void => {
      if (document.querySelector('[data-minispiel="rennen"]')) {
        const an = [...document.querySelectorAll<HTMLElement>('[data-zustand]')].filter((z) => getComputedStyle(z).visibility === 'visible');
        w.__zustaende.add(an.map((z) => z.dataset['zustand']).join('+'));
        const teile = ['canvas', '[data-uhr]', '[data-kurs]', '[data-hindernis]', '[data-band="oben"]', '[data-band="unten"]', ...an.map((z) => `[data-zustand="${z.dataset['zustand']}"]`)];
        for (const teil of teile) {
          const k = document.querySelector(`[data-minispiel="rennen"] ${teil}`)?.getBoundingClientRect();
          if (!k) continue;
          const lage = `${Math.round(k.x)} ${Math.round(k.y)}`;
          const lagen = (w.__lagen[teil] ??= []);
          if (!lagen.includes(lage)) lagen.push(lage);
        }
      }
      requestAnimationFrame(sieh);
    };
    requestAnimationFrame(sieh);
  });
  await s.gehe('/?demo=himmelsdrache#/stadt?fenster=minispiel:erster&test=gut');
  await expect(page.locator('[data-minispiel="rennen"]')).toBeVisible({ timeout: s.ms(60_000) });
  await expect(page.locator('[data-minispiel="rennen"]')).toHaveCount(0, { timeout: s.ms(100_000) });
  const { zustaende, lagen } = await page.evaluate(() => {
    const w = window as unknown as { __zustaende: Set<string>; __lagen: Record<string, string[]> };
    return { zustaende: [...w.__zustaende], lagen: w.__lagen };
  });
  expect(zustaende, 'zeitweise gilt nichts').toContain('');
  for (const art of ['sprint', 'windschatten', 'thermik']) {
    expect(zustaende.some((z) => z.split('+').includes(art)), `${art} erscheint`).toBe(true);
  }
  for (const [teil, orte] of Object.entries(lagen)) expect(orte, `${teil} bleibt stehen`).toHaveLength(1);
  await rahmenSteht(page, 'nach dem Rennen');
});

/** Im Zielschießen bedecken die Bänder noch weniger: Das Schussbrett reicht fast bis an den unteren Bildrand. */
const ANTEILE_ZIELEN = [
  { breite: 1280, hoehe: 720, mindestens: 70 },
  { breite: 1440, hoehe: 900, mindestens: 84 },
  { breite: 1920, hoehe: 1080, mindestens: 79 },
] as const;

/** Höchste Höhe des oberen Bandes im Zielschießen in rem: eine Zeile Anzeigen. */
const BAND_OBEN_ZIELEN = 3.4;

// `haken`: was außer der Sanduhr im oberen Band stehen muss. Im Finale steht dort die längste Zeile (Wind, Stand, Gegnername).
for (const [name, adresse, haken] of [
  ['Zielschießen', '/?demo=zielschiessen#/stadt?fenster=minispiel:erster&test=gut&halt=8', ['[data-wind]', '[data-punkte]', '[data-stand-im-feld]']],
  ['Firn-Probe', '/?demo=proben&ausflug=D3:wolkenkamm:stern-krater#/box/D3?fenster=probe:1&test=gut&halt=8', ['[data-ziele-stehen]']],
  ['Finale der Schießmeisterschaft', '/?demo=schiessmeisterschaft#/stadt?fenster=minispiel:erster&test=gut&halt=31', ['[data-wind]', '[data-duell-stand]']],
] as const) {
  test(`${name}: Die Bühne füllt den Bildschirm`, async ({ page }) => {
    const s = new Spieler(page);
    await page.setViewportSize({ width: 1280, height: 720 });
    await s.gehe(adresse);
    await expect(page.locator('[data-minispiel="zielschiessen"][data-angehalten="ja"]')).toBeVisible({ timeout: s.ms(90_000) });
    await expect(page.locator('[data-leiste]')).toBeHidden();
    for (const gross of [false, true]) {
      await page.evaluate((g) => (document.documentElement.dataset['schrift'] = g ? 'gross' : 'normal'), gross);
      for (const { breite, hoehe, mindestens } of ANTEILE_ZIELEN) {
        const wo = `${breite} × ${hoehe}${gross ? ', große Schrift' : ''}`;
        await page.setViewportSize({ width: breite, height: hoehe });
        await s.ruhe();
        const l = await lage(page);
        expect(l.anteil, `${wo}: Anteil der Bühne`).toBeGreaterThanOrEqual(mindestens);
        expect(l.format, `${wo}: Seitenverhältnis`).toBeCloseTo(960 / 540, 2);
        // Mehr verdeckte das Schussbrett oder nähme der Hand oben Platz (BEDECKBAR in ZielSpiel.svelte)
        expect(l.bedecktOben, `${wo}: oberes Band über dem Bild`).toBeLessThanOrEqual(0.5);
        expect(l.bedecktUnten, `${wo}: unteres Band über dem Bild`).toBeLessThanOrEqual(4.5);
        expect(l.ausserhalb, `${wo}: alles auf dem Bildschirm`).toBeLessThanOrEqual(0.5);
        expect(l.bandOben, `${wo}: Höhe des oberen Bandes in rem`).toBeLessThanOrEqual(BAND_OBEN_ZIELEN);
        expect(l.bandUnten, `${wo}: Höhe des unteren Bandes in rem`).toBeLessThanOrEqual(BAND_UNTEN);
        for (const taste of ['←', '→', '↑', '↓', 'Umschalt', 'Leertaste']) {
          await expect(page.locator('[data-band="unten"] kbd').getByText(taste, { exact: true }), `${wo}: Taste ${taste}`).toBeInViewport({ ratio: 1 });
        }
        for (const h of ['[data-uhr]', ...haken]) await expect(page.locator(h), `${wo}: ${h}`).toBeInViewport({ ratio: 0.99 });
        const laden = (await page.getByRole('button', { name: 'Halten zum Laden' }).boundingBox())!;
        expect(laden.height, `${wo}: Trefffläche`).toBeGreaterThanOrEqual(44);
        expect(laden.width, `${wo}: Knopf in normaler Breite`).toBeLessThan(260);
        const hinweis = await page.locator('[data-band="unten"] p').evaluate((p) => p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight));
        expect(hinweis, `${wo}: Hinweis in einer Zeile`).toBeLessThan(1.6);
      }
    }
  });
}

test('Zielschießen: Nichts springt, wenn Punkte und Platz sich ändern, danach steht der Rahmen wieder', async ({ page }) => {
  const s = new Spieler(page);
  await page.addInitScript(() => {
    const w = window as unknown as { __werte: Record<string, string[]>; __lagen: Record<string, string[]> };
    w.__werte = {};
    w.__lagen = {};
    const merke = (wo: Record<string, string[]>, teil: string, wert: string): void => {
      const liste = (wo[teil] ??= []);
      if (!liste.includes(wert)) liste.push(wert);
    };
    const sieh = (): void => {
      for (const teil of ['canvas', '[data-uhr]', '[data-wind]', '[data-punkte]', '[data-stand-im-feld]', '[data-band="oben"]', '[data-band="unten"]']) {
        const e = document.querySelector<HTMLElement>(`[data-minispiel="zielschiessen"] ${teil}`);
        if (!e) continue;
        const k = e.getBoundingClientRect();
        merke(w.__lagen, teil, `${Math.round(k.x)} ${Math.round(k.y)}`);
        merke(w.__werte, teil, e.textContent ?? '');
      }
      requestAnimationFrame(sieh);
    };
    requestAnimationFrame(sieh);
  });
  await s.gehe('/?demo=zielschiessen#/stadt?fenster=minispiel:erster&test=gut');
  await expect(page.locator('[data-minispiel="zielschiessen"]')).toBeVisible({ timeout: s.ms(60_000) });
  await expect(page.locator('[data-minispiel="zielschiessen"]')).toHaveCount(0, { timeout: s.ms(100_000) });
  const { werte, lagen } = await page.evaluate(() => {
    const w = window as unknown as { __werte: Record<string, string[]>; __lagen: Record<string, string[]> };
    return { werte: w.__werte, lagen: w.__lagen };
  });
  for (const teil of ['[data-punkte]', '[data-stand-im-feld]']) expect(werte[teil]!.length, `${teil} ändert sich`).toBeGreaterThan(1);
  for (const [teil, orte] of Object.entries(lagen)) expect(orte, `${teil} bleibt stehen`).toHaveLength(1);
  await rahmenSteht(page, 'nach dem Zielschießen');
});

test('Schießmeisterschaft: Die Zwischenwertung ist ganz zu sehen und mit der Tastatur zu bedienen', async ({ page }) => {
  const s = new Spieler(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  // Hält kurz nach der ersten Etappe an; dann wartet die Zwischenwertung auf den Spieler
  await s.gehe('/?demo=schiessmeisterschaft#/stadt?fenster=minispiel:erster&test=gut&halt=15');
  const wertung = page.locator('[data-schiess-cut="1"]');
  await expect(wertung).toBeVisible({ timeout: s.ms(90_000) });
  for (const schrift of ['normal', 'gross']) {
    await page.evaluate((x) => (document.documentElement.dataset['schrift'] = x), schrift);
    await s.ruhe();
    const [bild, titel, knopf] = [await wertung.boundingBox(), await wertung.getByRole('heading').boundingBox(), await wertung.getByRole('button').boundingBox()];
    expect(titel!.y, `${schrift}: Überschrift im Bild`).toBeGreaterThan(bild!.y);
    expect(knopf!.y + knopf!.height, `${schrift}: Knopf im Bild`).toBeLessThan(bild!.y + bild!.height - 4);
  }
  await expect(wertung.locator('li')).toHaveCount(8);
  await expect(page.locator('[data-etappe-weiter]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(wertung).toHaveCount(0);
  await expect(page.locator('[data-minispiel="zielschiessen"]')).toBeFocused();
});

test('Schaumeisterschaft: Esc führt von der Zwischenwertung in den Finalring', async ({ page }) => {
  const s = new Spieler(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  // Hält kurz nach der Vorrunde an; dann wartet die Zwischenwertung auf den Spieler
  await s.gehe('/?demo=schaumeisterschaft#/stadt?fenster=minispiel:erster&test=gut&halt=37');
  const wertung = page.locator('[data-schau-cut="weiter"]');
  await expect(wertung).toBeVisible({ timeout: s.ms(120_000) });
  await expect(page.locator('[data-finalring-start]')).toBeFocused();
  await expect(page.locator('[data-finalring-start]')).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');
  await expect(wertung).toHaveCount(0);
  await expect(page.locator('[data-minispiel="schau"]')).toContainText('Finalring');
});

test('Kampf behält den Rahmen im Lauf', async ({ page }) => {
  const s = new Spieler(page);
  await s.gehe('/?demo=kampf#/stadt?fenster=minispiel:erster&test=gut&halt=1.7');
  await expect(page.locator('[data-minispiel][data-angehalten="ja"]')).toBeVisible({ timeout: s.ms(60_000) });
  await rahmenSteht(page, 'Kampf');
});
