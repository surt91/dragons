/**
 * Smartphones im Querformat (ADR 0066; läuft mit der Oberflächenprüfung). Größen: sichtbare Fläche im Browser, vom
 * kleinsten geprüften Gerät bis zu einem großen. Geprüft wird, was dort knapp ist: Die Leiste passt neben die Bühne,
 * Fenster lassen Platz zum Lesen und ragen nirgends hinaus, Minispiele haben Bild und Steuerung zugleich im Blick.
 */
import type { CDPSession, Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';
import { Spieler } from './spieler.ts';
import { BROWSER } from './umgebung.ts';

const FORMATE = [[667, 331], [734, 340], [803, 319], [844, 390], [850, 411], [915, 412]] as const;
const KLEINSTES = { width: 667, height: 331 };

test.use({ hasTouch: true, viewport: KLEINSTES, konsoleIgnorieren: /Download the Svelte|GPU stall|WebGL/, trace: 'off' });
test.skip(BROWSER !== 'chromium', 'Nur Chromium ahmt den Finger als einzigen Zeiger nach');

const buehneBereit = (page: Page) => expect(page.locator('[data-buehne][data-bereit="ja"]')).toBeVisible();

for (const [breite, hoehe] of FORMATE) {
  test(`Leiste bei ${breite} × ${hoehe}: neben der Bühne, ganz zu sehen und groß genug für den Finger`, async ({ page }) => {
    const s = new Spieler(page);
    // Wie am Handy: hochkant geladen, dann gedreht
    await page.setViewportSize({ width: hoehe, height: breite });
    await s.gehe('/?demo=ausgebaut&stufen=schiessstand:1#/stall');
    await page.setViewportSize({ width: breite, height: hoehe });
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
        // Der Rahmen eines Knopfs ist 5 px breit; bis dahin darf der Name reichen
        ueberDenRahmen: [...document.querySelectorAll('[data-leiste] [data-ortsname]')].filter((e) => {
          const text = document.createRange();
          text.selectNodeContents(e);
          const [n, k] = [text.getBoundingClientRect(), e.closest('button')!.getBoundingClientRect()];
          return n.left < k.left + 4 || n.right > k.right - 4;
        }).map((e) => e.textContent),
      };
    });
    expect(lage.anzahl).toBeGreaterThan(10);
    expect(lage).toMatchObject({ draussen: 0, aufDerBuehne: 0, buehnenhoehe: hoehe, ueberDenRahmen: [] });
    expect(lage.kleinster).toBeGreaterThanOrEqual(36);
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
  ['Schaumeisterschaft', '/?demo=schaumeisterschaft#/stadt?fenster=minispiel:erster&test=gut&halt=18'],
  ['Rennen', '/?demo=lindwurm#/stadt?fenster=minispiel:erster&test=gut&halt=12'],
  ['Rennen auf der Entwicklerseite', '/?demo=ausgebaut#/minispiele?spiel=rennen&test=gut&feld=8&seed=3&halt=6'],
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
      const kreuz = document.querySelector('[data-minispiel]')!.closest('.fenster')?.querySelector('[aria-label^="Schließen"]')?.getBoundingClientRect();
      return {
        anteil: bild.width / innerWidth,
        draussen: knoepfe.filter((k) => k.left < -1 || k.top < -1 || k.right > innerWidth + 1 || k.bottom > innerHeight + 1).length,
        unterDemKreuz: kreuz ? knoepfe.filter((k) => k.right > kreuz.left + 2 && k.left < kreuz.right && k.top < kreuz.bottom - 6 && k.bottom > kreuz.top).length : -1,
      };
    });
    expect(lage).toMatchObject({ draussen: 0, unterDemKreuz: 0 });
    expect(lage.anteil).toBeGreaterThan(0.65);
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

test('Zielschießen: Der Steuerknüppel schiebt das Kreuz, der andere Daumen lädt', async ({ page }) => {
  const s = new Spieler(page);
  await s.gehe('/?demo=zielschiessen#/stadt?fenster=minispiel:erster');
  await page.locator('[data-minispiel-start]').first().tap();
  const spiel = page.locator('[data-minispiel="zielschiessen"]');
  await expect(spiel).toHaveAttribute('data-phase', 'zielen', { timeout: s.ms(20_000) });
  await expect(spiel.locator('[data-knueppel="frei"]'), 'lädt ein').toBeVisible();
  const kreuz = async () => (await spiel.getAttribute('data-kreuz'))!.split(' ').map(Number) as [number, number];
  const k = (await spiel.locator('canvas').boundingBox())!;
  const l = (await spiel.getByRole('button', { name: 'Halten zum Laden' }).boundingBox())!;
  const cdp = await page.context().newCDPSession(page);
  // Der Daumen liegt links unten: Nach seinem Ort müsste das Kreuz dorthin springen
  const [x, y] = [k.x + k.width * 0.15, k.y + k.height * 0.8];
  const vorher = await kreuz();
  await finger(cdp, 'touchStart', [x, y]);
  await expect(spiel.locator('[data-knueppel="liegt"]')).toBeVisible();
  expect(await kreuz(), 'Aufsetzen allein bewegt nichts').toEqual(vorher);
  await finger(cdp, 'touchMove', [x + 40, y]);
  await expect(spiel.locator('[data-knueppel]')).toHaveAttribute('data-richtung', 'rechts');
  await expect.poll(async () => (await kreuz())[0], { message: 'nach rechts', timeout: s.ms(15_000) }).toBeGreaterThan(vorher[0] + 20);
  // Zurück in die Mitte, dann mit dem zweiten Finger laden: Beides geht zugleich
  await finger(cdp, 'touchMove', [x, y]);
  await finger(cdp, 'touchStart', [x, y], [l.x + l.width / 2, l.y + l.height / 2]);
  await expect(spiel).toHaveAttribute('data-phase', 'laden', { timeout: s.ms(15_000) });
  await expect(spiel.locator('[data-knueppel="liegt"]')).toBeVisible();
  await finger(cdp, 'touchEnd');
  await expect(spiel, 'loslassen schießt').not.toHaveAttribute('data-phase', 'laden');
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

test('Hochkant: Ein Drache bittet ums Drehen, das Minispiel wartet so lange', async ({ page }) => {
  const s = new Spieler(page);
  await s.gehe('/?demo=lindwurm#/stadt?fenster=minispiel:erster');
  const hinweis = page.locator('[data-dreh-hinweis]');
  await page.locator('[data-minispiel-start]').first().tap();
  await expect(page.locator('[data-minispiel="rennen"]')).toBeVisible({ timeout: s.ms(20_000) });
  await expect(hinweis).toHaveCount(0);
  await page.setViewportSize({ width: 375, height: 667 });
  await expect(hinweis).toBeVisible();
  await expect(hinweis.locator('[data-bild="fertig"]'), 'der Drache ist gemalt').toBeVisible({ timeout: s.ms(20_000) });
  await page.setViewportSize(KLEINSTES);
  await expect(hinweis).toHaveCount(0);
  await expect(page.locator('[data-minispiel="rennen"]').getByRole('button', { name: 'Weiter' }).first(), 'steht auf Pause').toBeVisible();
});

/** Pixel 7 Pro in Firefox quer (am Gerät gemessen), Pixel 8a und als App ohne Leisten. */
const PIXEL = [[803, 319], [863, 340], [915, 412]] as const;
/** Siegel, Bücher mit und ohne Register, Listen mit Knöpfen am rechten Rand unter dem Kreuz. */
const RANDVOLL = [
  ['Gründungsurkunde', '/?gruenden=urkunde#/hof'],
  ['Gründerwerkstatt', '/?gruenden=werkstatt#/hof'],
  ['Szenario-Wahl', '/?gruenden=szenario#/hof'],
  ['Steckbrief', '/?demo=ausgebaut#/box/D3?fenster=steckbrief:D3'],
  ['Zuchtbuch', '/?demo=ausgebaut#/kontor?fenster=zuchtbuch'],
  ['Ausflug', '/?demo=ausgebaut#/box/D3?fenster=ausflug:D3'],
] as const;

for (const [breite, hoehe] of PIXEL) {
  test(`Pixel bei ${breite} × ${hoehe}: Siegel und Schließkreuz verdecken beim Rollen keinen Text, kein Bild schrumpft weg`, async ({ page }) => {
    await page.setViewportSize({ width: breite, height: hoehe });
    for (const [name, adresse] of RANDVOLL) {
      await new Spieler(page).gehe(adresse);
      await expect(page.locator('[data-fensterart]').first(), name).toBeVisible();
      const verdeckt = await page.evaluate(async () => {
        const fenster = [...document.querySelectorAll('[data-fensterart]')].at(-1)!;
        const rollbar = [...fenster.querySelectorAll<HTMLElement>('*')].filter((e) => e.scrollHeight > e.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(e).overflowY));
        const funde = new Set<string>();
        /** Was die Rollbereiche von einem Element gerade zeigen: Nur das kann verdecken oder verdeckt sein. */
        const ausschnitt = (e: Element) => {
          const sicht = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
          for (let x: Element | null = e; x; x = x.parentElement) {
            const stil = getComputedStyle(x);
            if (stil.overflowX === 'visible' && stil.overflowY === 'visible') continue;
            const k = x.getBoundingClientRect();
            sicht.left = Math.max(sicht.left, k.left);
            sicht.top = Math.max(sicht.top, k.top);
            sicht.right = Math.min(sicht.right, k.right - (stil.textOverflow === 'ellipsis' ? parseFloat(stil.paddingRight) : 0));
            sicht.bottom = Math.min(sicht.bottom, k.bottom);
          }
          return sicht;
        };
        for (const e of fenster.querySelectorAll('[data-bild]')) if (e.checkVisibility() && e.getBoundingClientRect().width < 20) funde.add('Bild ohne Breite');
        for (let stand = -1; ;) {
          const decken = [...fenster.querySelectorAll('[data-siegel], button[aria-label^="Schließen"]')].map((e) => ({ e, r: e.getBoundingClientRect(), sicht: ausschnitt(e.parentElement!) }));
          const texte = document.createTreeWalker(fenster, NodeFilter.SHOW_TEXT);
          for (let t = texte.nextNode(); t; t = texte.nextNode()) {
            const text = t.textContent!.trim();
            const e = t.parentElement!;
            if (!text || !e.checkVisibility({ visibilityProperty: true })) continue;
            const sicht = ausschnitt(e);
            const bereich = document.createRange();
            bereich.selectNodeContents(t);
            for (const r of bereich.getClientRects()) {
              for (const d of decken) {
                if (d.e.contains(e)) continue;
                const b = Math.min(r.right, sicht.right, d.r.right, d.sicht.right) - Math.max(r.left, sicht.left, d.r.left, d.sicht.left);
                const h = Math.min(r.bottom, sicht.bottom, d.r.bottom, d.sicht.bottom) - Math.max(r.top, sicht.top, d.r.top, d.sicht.top);
                if (b > 2 && h > r.height * 0.4) funde.add(text.slice(0, 40));
              }
            }
          }
          for (const e of rollbar) e.scrollTop += e.clientHeight * 0.25;
          const neu = rollbar.reduce((n, e) => n + e.scrollTop, 0);
          if (neu <= stand) return [...funde];
          stand = neu;
          await new Promise(requestAnimationFrame);
        }
      });
      expect(verdeckt, name).toEqual([]);
    }
  });
}

test('Szenenbild eines Ausflugs: ganz im Fenster, Seiten 3 : 2, neben dem Text', async ({ page }) => {
  for (const [width, height] of PIXEL) {
    await page.setViewportSize({ width, height });
    await new Spieler(page).gehe('/?demo=abenteuer&ausflug=D1:ruinen:ruinen-turm#/box/D1?fenster=ausflug:D1');
    const wahl = page.locator('[data-ausflug-wahl]');
    await expect(wahl).toBeVisible();
    const bild = (await page.locator('[data-szenenbild]').boundingBox())!;
    const fenster = (await page.locator('[data-fensterart]').boundingBox())!;
    expect(bild.y).toBeGreaterThanOrEqual(fenster.y);
    expect(bild.y + bild.height).toBeLessThanOrEqual(fenster.y + fenster.height);
    expect(bild.width / bild.height).toBeCloseTo(1.5, 1);
    expect(bild.width / fenster.width, 'mehr als die Hälfte der Breite').toBeGreaterThan(0.5);
    expect((await wahl.boundingBox())!.x).toBeGreaterThan(bild.x + bild.width);
  }
});

test('Bildschirm bleibt an: am Handy von selbst, nach dem Wiederkommen erneut, bis der Schalter aus ist', async ({ page }) => {
  await page.addInitScript(() => {
    const zaehler = { gehalten: 0, angefordert: 0 };
    const sperren: { released: boolean; release(): Promise<void> }[] = [];
    Object.assign(window, { bildschirmProbe: zaehler, bildschirmSperren: sperren });
    Object.defineProperty(navigator, 'wakeLock', {
      value: {
        request: async () => {
          zaehler.angefordert++;
          zaehler.gehalten++;
          const sperre = { released: false, release: async () => { if (!sperre.released) zaehler.gehalten--; sperre.released = true; } };
          sperren.push(sperre);
          return sperre;
        },
      },
    });
  });
  const probe = () => page.evaluate(() => ({ ...(window as unknown as { bildschirmProbe: { gehalten: number; angefordert: number } }).bildschirmProbe }));
  await new Spieler(page).gehe('/?demo=ausgebaut#/hof?fenster=menue');
  await expect.poll(probe).toEqual({ gehalten: 1, angefordert: 1 });
  // Der Browser nimmt die Sperre beim Weggehen selbst zurück
  await page.evaluate(async () => {
    for (const s of (window as unknown as { bildschirmSperren: { release(): Promise<void> }[] }).bildschirmSperren) await s.release();
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(probe).toEqual({ gehalten: 1, angefordert: 2 });
  await page.getByRole('tab', { name: 'Einstellungen' }).tap();
  const schalter = page.locator('[data-einstellung="bildschirmAn"] input');
  await expect(schalter).toBeChecked();
  await schalter.uncheck();
  await expect.poll(probe).toEqual({ gehalten: 0, angefordert: 2 });
});

test('Vollbild: ab dem ersten Tippen; wer es verlässt, behält die Leisten, bis er den Schalter umlegt', async ({ page }) => {
  await new Spieler(page).gehe('/?demo=ausgebaut#/hof?fenster=menue');
  const imVollbild = () => page.evaluate(() => document.fullscreenElement !== null);
  expect(await imVollbild()).toBe(false);
  const reiter = page.getByRole('tab', { name: 'Einstellungen' });
  await reiter.tap();
  await expect.poll(imVollbild).toBe(true);
  // vom Spieler verlassen: Tippen holt es nicht zurück
  await page.evaluate(() => document.exitFullscreen());
  await expect.poll(imVollbild).toBe(false);
  await reiter.tap();
  const schalter = page.locator('[data-einstellung="vollbild"] input');
  await expect(schalter).toBeChecked();
  expect(await imVollbild()).toBe(false);
  await schalter.uncheck();
  await schalter.check();
  await expect.poll(imVollbild).toBe(true);
  await schalter.uncheck();
  await expect.poll(imVollbild).toBe(false);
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
