/**
 * Kontaktbögen der Räume und Rennstrecken zum Prüfen der Bilder: jede Ausbaustufe und Jahreszeit im Spiel, mit Requisiten,
 * Drachen und Schatten darauf, breite Räume an beiden Enden, Rennen zu mehreren Zeitpunkten. Je Gruppe ein Bogen:
 * `screenshots/raumansichten/<gruppe>.jpg`, dazu jede Aufnahme einzeln und groß in `<gruppe>/<name>.jpg`.
 *
 * Nur zum Ansehen (Skill `bilder-pruefen`), daher nur auf ausdrücklichen Aufruf (App-Regel 11):
 *
 *   RAUMANSICHTEN=1 npx playwright test raumansichten            # alles
 *   RAUMANSICHTEN=1 npx playwright test raumansichten -g hof     # eine Gruppe, etwa auch -g rennen
 *
 * Eine neue Ansicht ist ein Eintrag in `GRUPPEN`.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { bereitFuerFoto } from './bereit.ts';
import { expect, test } from './fixtures.ts';
import { Spieler } from './spieler.ts';
import { ERGEBNIS } from './umgebung.ts';

type Ansicht = readonly [name: string, adresse: string];

const ZIEL = join(ERGEBNIS, 'raumansichten');
/** Breiter als die Bühne, damit auch die Bildränder zu sehen sind. */
const FORMAT = { width: 2300, height: 1000 };
const RENNFORMAT = { width: 1600, height: 900 };

const STUFEN = [1, 2, 3] as const;
/** Jahreszeit und eine Woche darin (`?woche=`). */
const JAHRESZEITEN = [['fruehling', 2], ['sommer', 8], ['herbst', 17], ['winter', 21]] as const;
/** Blick ans linke und rechte Ende (`?blick=`). */
const ENDEN = [['links', 0], ['rechts', 1]] as const;

const jeStufe = (gebaeude: string, raum = gebaeude, demo = 'ausgebaut'): Ansicht[] =>
  STUFEN.flatMap((n) => ENDEN.map(([ende, blick]): Ansicht => [`${raum}-${n}-${ende}`, `/?demo=${demo}&stufen=${gebaeude}:${n}#/${raum}?blick=${blick}`]));
const jeJahreszeit = (raum: string, demo = 'ausgebaut'): Ansicht[] =>
  JAHRESZEITEN.flatMap(([zeit, woche]) => ENDEN.map(([ende, blick]): Ansicht => [`${raum}-${zeit}-${ende}`, `/?demo=${demo}&woche=${woche}#/${raum}?blick=${blick}`]));
const strecke = (name: string, ausflug: string): Ansicht[] =>
  [1, 6, 11].map((halt): Ansicht => [`${name}-${halt}s`, `/?demo=proben&ausflug=D3:${ausflug}#/box/D3?fenster=probe:0&test=gut&halt=${halt}`]);

const GRUPPEN: Readonly<Record<string, readonly Ansicht[]>> = {
  hof: JAHRESZEITEN.map(([zeit, woche]): Ansicht => [`hof-${zeit}`, `/?demo=ausgebaut&woche=${woche}#/hof`]),
  stadt: jeJahreszeit('stadt'),
  haendlerhof: jeJahreszeit('haendlerhof'),
  trainingsplatz: jeJahreszeit('trainingsplatz', 'trainingsplatz'),
  // Alle Anlagen je Ausbaustufe; der Winter zeigt Säume am deutlichsten
  anlagen: [1, 2].flatMap((n) => [8, 21].flatMap((woche) => ENDEN.map(([ende, blick]): Ansicht =>
    [`anlagen-${n}-woche${woche}-${ende}`, `/?demo=trainingsplatz&woche=${woche}&stufen=praesentationsring:${n},flugparcours:${n},schiessstand:${n},kampfring:${n}#/trainingsplatz?blick=${blick}`]))),
  kontor: jeStufe('kontor'),
  // „ausgebaut“ hat keine Werkbank, „expedition“ schon
  labor: [...jeStufe('labor'), ...STUFEN.map((n): Ansicht => [`labor-${n}-werkbank`, `/?demo=expedition&stufen=labor:${n}#/labor?blick=1`])],
  stall: jeStufe('stall'),
  bruthaus: jeStufe('bruthaus'),
  // Das Trophäenzimmer richtet sich nach der Stufe des Kontors; es ist so breit, dass die Mitte dazugehört
  trophaeenzimmer: STUFEN.flatMap((n) => [0, 0.5, 1].map((blick): Ansicht =>
    [`trophaeenzimmer-${n}-${blick}`, `/?demo=trophaeenzimmer&trophaeen=viele&stufen=kontor:${n}#/trophaeenzimmer?blick=${blick}`])),
  boxwiese: JAHRESZEITEN.map(([zeit, woche]): Ansicht => [`boxwiese-${zeit}`, `/?demo=ausgebaut&woche=${woche}&ruhestand=D1#/box/D1`]),
  // Je Rennen eine Gruppe: Sie laufen in Echtzeit und so wenigstens nebeneinander
  'rennen-klamm': strecke('klamm', 'wolkenkamm'),
  'rennen-kristallspalte': strecke('kristallspalte', 'bergsee:handschuh-spalte'),
  'rennen-windscharte': strecke('windscharte', 'wolkenkamm:horn-windscharte'),
  'rennen-nebelschlucht': strecke('nebelschlucht', 'ruinen:glocke-schlucht'),
};

test.use({ konsoleIgnorieren: /Download the Svelte|GPU stall|WebGL/, trace: 'off' });

for (const [gruppe, ansichten] of Object.entries(GRUPPEN)) {
  test(`Kontaktbogen ${gruppe}`, async ({ page }) => {
    test.skip(process.env['RAUMANSICHTEN'] !== '1', 'nur mit RAUMANSICHTEN=1');
    test.setTimeout(10 * 60_000);
    const s = new Spieler(page);
    const rennen = gruppe.startsWith('rennen-');
    const ordner = join(ZIEL, gruppe);
    rmSync(ordner, { recursive: true, force: true });
    mkdirSync(ordner, { recursive: true });
    const kacheln: { name: string; bild: string }[] = [];
    await page.setViewportSize(rennen ? RENNFORMAT : FORMAT);
    for (const [name, adresse] of ansichten) {
      // Ein bloßer Wechsel hinter dem # lädt nicht neu: jede Ansicht beginnt auf einer leeren Seite
      await page.goto('about:blank');
      await s.gehe(adresse);
      if (rennen) await expect(page.locator('[data-minispiel][data-angehalten="ja"]'), `${name}: steht beim Halt`).toBeVisible({ timeout: s.ms(60_000) });
      expect(await bereitFuerFoto(s, 60_000), `${name}: bereit für das Foto`).toBeNull();
      const bild = await page.screenshot({ type: 'jpeg', quality: 88 });
      writeFileSync(join(ordner, `${name}.jpg`), bild);
      kacheln.push({ name, bild: bild.toString('base64') });
    }
    const html = `<link rel="icon" href="data:,"><body style="margin:0;background:#eee;font:14px sans-serif"><div style="display:grid;grid-template-columns:repeat(2,900px);gap:6px;padding:6px">${kacheln
      .map((k) => `<figure style="margin:0"><img style="width:900px;display:block" src="data:image/jpeg;base64,${k.bild}"><figcaption>${k.name}</figcaption></figure>`)
      .join('')}</div></body>`;
    await page.setViewportSize({ width: 2 * 906 + 6, height: 900 });
    await page.setContent(html);
    await page.waitForFunction(() => [...document.images].every((i) => i.complete));
    await page.screenshot({ path: join(ZIEL, `${gruppe}.jpg`), type: 'jpeg', quality: 88, fullPage: true });
  });
}
