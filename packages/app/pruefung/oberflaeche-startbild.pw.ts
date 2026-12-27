/**
 * Startbild der Minispiele (läuft mit der Oberflächenprüfung): Der Startknopf ist beim Öffnen ohne Bildlauf zu sehen,
 * in drei Fenstergrößen und mit großer Schrift, gleich wie lang die Einführung ist. Er steht genau einmal da und hat
 * den Fokus; die Eingabetaste startet das Spiel. Im Kampf sind auch beide Drachen gleich zu sehen, und der Spickzettel
 * ist eingeklappt.
 */
import { expect, test } from './fixtures.ts';
import { Spieler } from './spieler.ts';

const GROESSEN = [[1280, 720], [1440, 900], [1920, 1080]] as const;
const START = '[data-minispiel-start]';

/** Name → Adresse und Text des Startknopfs. */
const STARTBILDER: readonly (readonly [name: string, adresse: string, knopf: string])[] = [
  ['kampf', '/?demo=kampf#/stadt?fenster=minispiel:erster', 'Kampf beginnen'],
  ['schau', '/?demo=ausgebaut#/stadt?fenster=minispiel:erster', 'Vorführung beginnen'],
  ['flugrennen', '/?demo=himmelsdrache#/stadt?fenster=minispiel:erster', 'Rennen starten'],
  ['bodenrennen', '/?demo=lindwurm#/stadt?fenster=minispiel:erster', 'Rennen starten'],
  ['zielschiessen', '/?demo=zielschiessen#/stadt?fenster=minispiel:erster', 'Schießen beginnen'],
  ['probe-ranken', '/?demo=proben&ausflug=D1:ruinen#/box/D1?fenster=probe:0', 'Schießen beginnen'],
  ['probe-schlucht', '/?demo=proben&ausflug=D3:wolkenkamm#/box/D3?fenster=probe:0', 'Losfliegen'],
  ['probe-gruft', '/?demo=grauschwinge&ausflug=D1:ruinen:gruft-begegnung#/hof?fenster=probe:0', 'Kampf beginnen'],
  ['karte-lesen', '/?demo=abenteuer&ausflug=D1:ruinen#/box/D1?fenster=probe:0', 'Karte aufschlagen'],
  ['uebungslauf', '/?demo=trainingsplatz#/trainingsplatz?fenster=uebungslauf:D1:rennen-sprint', 'Rennen starten'],
  ['uebungskampf', '/?demo=kampf#/trainingsplatz?fenster=uebungslauf:D5:kampf-baender~D4', 'Kampf beginnen'],
];

test.use({ konsoleIgnorieren: /Download the Svelte|GPU stall|WebGL/, trace: 'off' });

for (const [name, adresse, knopf] of STARTBILDER) {
  test(`Startknopf ohne Bildlauf: ${name}`, async ({ page }) => {
    const s = new Spieler(page);
    await page.setViewportSize({ width: GROESSEN[0][0], height: GROESSEN[0][1] });
    await s.gehe(adresse);
    const start = page.locator(START);
    await expect(start).toHaveText(knopf, { timeout: s.ms(60_000) });
    await expect(start).toBeFocused();
    const kampf = (await page.locator('[data-spickzettel-einfuehrung]').count()) > 0;
    if (kampf) await expect(page.locator('[data-spickzettel]')).toBeHidden();

    for (const gross of [false, true]) {
      for (const [breite, hoehe] of GROESSEN) {
        const lage = `${name} ${breite} × ${hoehe}${gross ? ', große Schrift' : ''}`;
        await page.setViewportSize({ width: breite, height: hoehe });
        await page.evaluate((g) => (document.documentElement.dataset['schrift'] = g ? 'gross' : 'normal'), gross);
        await s.ruhe();
        await expect(start, `${lage}: ein Startknopf`).toHaveCount(1);
        await expect(start, `${lage}: Startknopf ganz im Bild`).toBeInViewport({ ratio: 1 });
        const frei = await start.evaluate((e) => {
          const r = e.getBoundingClientRect();
          return e.contains(document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2));
        });
        expect(frei, `${lage}: Startknopf nicht verdeckt`).toBe(true);
        if (kampf) {
          const drachen = page.locator('[data-kampfpaar] [data-bild]');
          await expect(drachen, `${lage}: beide Drachen`).toHaveCount(2);
          for (const i of [0, 1]) await expect(drachen.nth(i), `${lage}: Drache ${i + 1} ganz im Bild`).toBeInViewport({ ratio: 1 });
        }
      }
    }

    await page.keyboard.press('Enter');
    await expect(page.locator('[data-minispiel]'), `${name}: Eingabe startet das Spiel`).toBeVisible();
    await expect(start, `${name}: kein Startknopf im laufenden Spiel`).toHaveCount(0);
  });
}
