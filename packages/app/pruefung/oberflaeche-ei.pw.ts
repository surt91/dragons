/**
 * Entscheidung über ein Ei (läuft mit der Oberflächenprüfung): Im Ei-Fenster sind beide Knöpfe jedes Eis beim Öffnen
 * ohne Bildlauf zu sehen und bleiben beim Scrollen stehen, in drei Fenstergrößen und mit großer Schrift, bei einem Ei,
 * zwei Eiern und dem größten Gelege. Der stehende Kopf lässt der Tabelle mehr als die Hälfte der Sicht, springt beim
 * Kleinerwerden nicht und verdeckt nichts, was den Fokus hat; nach der Entscheidung bleibt der Fokus beim Ei.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BRUT, deserialisiere, type Ei, serialisiere, stallDrachen, verpaareDrachen } from '@drachen/kern';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';
import { Spieler } from './spieler.ts';
import { APP } from './umgebung.ts';

const GROESSEN = [[1280, 720], [1440, 900], [1920, 1080]] as const;
const SCHMAL = [700, 900] as const;
const KOERPER = '[data-fensterschicht] [data-schnitt]';

/** Ein Spielstand mit dem größten möglichen Gelege: Die Eier mehrerer Würfe eines Paars liegen als eines in der Kiste. */
function groesstesGelege(): { stand: string; ei: string } {
  const gelesen = deserialisiere(readFileSync(join(APP, 'public/spielstaende/jahr-8-fruehling.json'), 'utf8'));
  // nach der Legepause des Weibchens
  const s = { ...gelesen, woche: gelesen.woche + BRUT.legepause };
  const mutter = stallDrachen(s).find((d) => d.geschlecht === 'weiblich')!;
  const vater = stallDrachen(s).find((d) => d.geschlecht === 'maennlich')!;
  const eier: Ei[] = [];
  for (let wurf = 0; eier.length < BRUT.gelegeMax && wurf < 30; wurf++) {
    const t = { ...s, zufall: { ...s.zufall, zaehler: s.zufall.zaehler + wurf } };
    eier.push(...verpaareDrachen(t, mutter.id, vater.id).ergebnis.eier);
  }
  const gelege = eier.slice(0, BRUT.gelegeMax).map((e, i) => ({ ...e, id: `E${9001 + i}` }));
  return { stand: serialisiere({ ...s, eier: Object.fromEntries(gelege.map((e) => [e.id, e])) }), ei: gelege[0]!.id };
}

interface Lage {
  /** Sicht des Fensterkörpers (Bildschirm-y) und seine Höhe */
  readonly oben: number;
  readonly hoehe: number;
  /** Bildlauf bis ans Ende möglich */
  readonly weg: number;
  readonly scroll: number;
  /** Unterkante und volle Höhe des Kopfs */
  readonly kopfUnten: number;
  readonly kopfHoehe: number;
  readonly inhalt: number;
  /** Knöpfe im Kopf und wie viele davon ganz zu sehen und zu treffen sind */
  readonly knoepfe: number;
  readonly frei: number;
}

function lage(page: Page): Promise<Lage> {
  return page.evaluate((sel) => {
    const k = document.querySelector<HTMLElement>(sel)!;
    const kopf = k.querySelector<HTMLElement>('[data-ei-kopf]')!;
    const r = k.getBoundingClientRect();
    const knoepfe = [...kopf.querySelectorAll('button')];
    const frei = knoepfe.filter((b) => {
      const q = b.getBoundingClientRect();
      // die Hülle fängt bei gesperrten Knöpfen den Zeiger
      const treffer = document.elementFromPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2);
      return q.top >= r.top && q.bottom <= r.bottom && !!treffer && (b.contains(treffer) || b.parentElement === treffer);
    });
    return {
      oben: r.top, hoehe: k.clientHeight, weg: k.scrollHeight - k.clientHeight, scroll: k.scrollTop,
      kopfUnten: kopf.getBoundingClientRect().bottom, kopfHoehe: kopf.offsetHeight, inhalt: k.scrollHeight,
      knoepfe: knoepfe.length, frei: frei.length,
    };
  }, KOERPER);
}

async function scrolle(s: Spieler, y: number): Promise<void> {
  await s.page.evaluate(([sel, ziel]) => document.querySelector(sel)!.scrollTo({ top: ziel, behavior: 'instant' }), [KOERPER, y] as const);
  await s.ruhe();
}

/** Öffnet das Ei-Fenster; mit `stand` als gespeicherter Einzelstand statt eines Vorführstands. */
async function oeffne(page: Page, adresse: string, eier: number, stand?: string): Promise<Spieler> {
  const s = new Spieler(page);
  await page.setViewportSize({ width: GROESSEN[0][0], height: GROESSEN[0][1] });
  if (stand) await page.addInitScript((t) => localStorage.setItem('drachengestuet.spielstand.v1', t), stand);
  await s.gehe(adresse);
  await expect(page.locator('[data-ei-spalte]')).toHaveCount(eier, { timeout: s.ms(60_000) });
  await s.bilderFertig();
  return s;
}

const gelege = groesstesGelege();
const FAELLE: readonly (readonly [name: string, adresse: string, eier: number, stand?: string])[] = [
  ['ein Ei', '/?demo=lindwurm#/bruthaus?fenster=ei:gelege', 1],
  ['zwei Eier', '/?demo=zucht#/bruthaus?fenster=ei:gelege', 2],
  ['größtes Gelege', `/#/bruthaus?fenster=ei:${gelege.ei}`, BRUT.gelegeMax, gelege.stand],
];

test.use({ konsoleIgnorieren: /Download the Svelte|GPU stall|WebGL/, trace: 'off' });

for (const [name, adresse, eier, stand] of FAELLE) {
  test(`Ei: Entscheidung oben und beim Scrollen zu sehen: ${name}`, async ({ page }) => {
    const s = await oeffne(page, adresse, eier, stand);
    for (const gross of [false, true]) {
      for (const [breite, hoehe] of GROESSEN) {
        const wo = `${name} ${breite} × ${hoehe}${gross ? ', große Schrift' : ''}`;
        await page.setViewportSize({ width: breite, height: hoehe });
        await page.evaluate((g) => (document.documentElement.dataset['schrift'] = g ? 'gross' : 'normal'), gross);
        await scrolle(s, 0);
        const oben = await lage(page);
        expect(oben.knoepfe, `${wo}: zwei Knöpfe je Ei`).toBe(2 * eier);
        expect(oben.frei, `${wo}: beim Öffnen alle Knöpfe zu sehen`).toBe(2 * eier);
        expect(oben.weg, `${wo}: der Inhalt scrollt`).toBeGreaterThan(200);
        for (const y of [30, 90, 200, oben.weg]) {
          await scrolle(s, y);
          const l = await lage(page);
          expect(l.frei, `${wo}, ${y} px gescrollt: alle Knöpfe zu sehen`).toBe(2 * eier);
          expect([l.kopfHoehe, l.inhalt], `${wo}, ${y} px gescrollt: nichts springt`).toEqual([oben.kopfHoehe, oben.inhalt]);
          if (y >= 200) expect((l.kopfUnten - l.oben) / l.hoehe, `${wo}, ${y} px gescrollt: Anteil des Kopfs an der Sicht`).toBeLessThan(0.4);
        }
      }
    }
  });
}

test('Ei: schmales Fenster scrollt Kopf und Spalten gemeinsam', async ({ page }) => {
  const s = await oeffne(page, `/#/bruthaus?fenster=ei:${gelege.ei}`, BRUT.gelegeMax, gelege.stand);
  await page.setViewportSize({ width: SCHMAL[0], height: SCHMAL[1] });
  await s.ruhe();
  const versatz = await page.evaluate((sel) => {
    const k = document.querySelector<HTMLElement>(sel)!;
    k.scrollTo({ top: 300, left: 10_000, behavior: 'instant' });
    const zellen = [...k.querySelectorAll('[data-ei-kopf] th')].map((z) => z.getBoundingClientRect().left);
    const zeile = [...k.querySelectorAll('tbody tr')].find((z) => z.children.length === zellen.length)!;
    return { quer: k.scrollLeft, abstand: Math.max(...[...zeile.children].map((z, i) => Math.abs(z.getBoundingClientRect().left - zellen[i]!))) };
  }, KOERPER);
  expect(versatz.quer, 'das Fenster scrollt waagrecht').toBeGreaterThan(0);
  expect(versatz.abstand, 'Kopf und Spalten ausgerichtet').toBeLessThan(1);
});

test('Ei: Tastatur – Reihenfolge je Ei, nichts unter dem Kopf, Fokus bleibt nach der Entscheidung', async ({ page }) => {
  const s = await oeffne(page, '/?demo=zucht#/bruthaus?fenster=ei:gelege', 2);
  const fokus = () => page.evaluate((sel) => {
    const e = document.activeElement as HTMLElement;
    const k = document.querySelector<HTMLElement>(sel)!;
    const kopf = k.querySelector('[data-ei-kopf]')!;
    const spalte = e.closest('[data-ei-spalte]');
    const inTabelle = k.contains(e) && !kopf.contains(e) && !!e.closest('table');
    return {
      ei: spalte ? [...k.querySelectorAll('[data-ei-spalte]')].indexOf(spalte) + 1 : 0,
      text: e.textContent!.trim(),
      inTabelle,
      verdeckt: inTabelle && e.getBoundingClientRect().top < kopf.getBoundingClientRect().bottom,
    };
  }, KOERPER);

  await page.locator(`${KOERPER} input[type="checkbox"]`).focus();
  const reihe: string[] = [];
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Tab');
    const f = await fokus();
    reihe.push(`${f.ei} ${f.text}`);
  }
  expect(reihe).toEqual(['1 Selbst ausbrüten', '1 An einen Halter', '2 Selbst ausbrüten', '2 An einen Halter']);

  // durch die ganze Tabelle und zurück
  let tabs = 0;
  for (const taste of ['Tab', 'Shift+Tab']) {
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press(taste);
      await s.ruhe();
      const f = await fokus();
      if (!f.inTabelle) break;
      tabs++;
      expect(f.verdeckt, `${taste} ${i + 1}: Fokus unter dem Kopf`).toBe(false);
    }
    // vom Fuß wieder in die Tabelle
  }
  expect(tabs, 'Info-Zeichen in der Tabelle erreicht').toBeGreaterThan(10);

  const [erstes, zweites] = [page.locator('[data-ei-spalte]').nth(0), page.locator('[data-ei-spalte]').nth(1)];
  await erstes.getByRole('button', { name: 'Selbst ausbrüten' }).focus();
  await page.keyboard.press('Enter');
  await expect(erstes.locator('[data-ei-entschieden]')).toHaveText('Liegt im Nest');
  await expect(erstes.locator('[data-ei-entschieden]')).toBeFocused();
  await expect(erstes.getByRole('button')).toHaveCount(0);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(zweites.getByRole('button', { name: 'An einen Halter' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(zweites.locator('[data-ei-entschieden]')).toHaveText(/Ging an .+ in .+/);
  await expect(zweites.locator('[data-ei-entschieden]')).toBeFocused();
});
