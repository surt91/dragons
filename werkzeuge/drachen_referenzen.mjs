/**
 * Drachen in der Zeichnung des Spiels als Referenzbilder für Bildprompts (`design/grafik/bilder-offen.md`):
 *
 *     node werkzeuge/drachen_referenzen.mjs
 *
 * Schreibt `input/referenzen/<name>.png` (1300 × 820 px, heller Grund). Ein neues Tier ist ein Eintrag in `TIERE`:
 * Art und die reinerbigen Anlagen, die vom typischen Vertreter abweichen.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const TIERE = {
  funkendrache: ['funkendrache', {}],
  glutdrache: ['glutdrache', {}],
  wyvern: ['wyvern', {}],
  lindwurm: ['lindwurm', {}],
  himmelsdrache: ['himmelsdrache', {}],
  'funkendrache-hell': ['funkendrache', { ALB: 'a' }],
  'funkendrache-geweih': ['funkendrache', { HORN: 'geweih', DORS: 'keine' }],
  'funkendrache-hirsch': ['funkendrache', { ALB: 'a', HORN: 'geweih', DORS: 'keine' }],
  'glutdrache-netz': ['glutdrache', { PAT: 'netz', TAIL: 'keule' }],
};

const wurzel = fileURLToPath(new URL('..', import.meta.url));
const ziel = `${wurzel}input/referenzen`;
mkdirSync(ziel, { recursive: true });
const server = await createServer({ root: `${wurzel}packages/darstellung`, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
await server.listen();
const browser = await chromium.launch({ channel: 'chromium' });
try {
  const seite = await browser.newPage();
  await seite.goto(`${server.resolvedUrls.local[0]}demo/symbol.html`);
  const bilder = await seite.evaluate(async ({ tiere, wurzel }) => {
    const kern = await import(/* @vite-ignore */ `/@fs${wurzel}packages/kern/src/index.ts`);
    const d = await import(/* @vite-ignore */ `/@fs${wurzel}packages/darstellung/src/index.ts`);
    const r = await d.DrachenRenderer.erzeugen();
    const passend = { breite: 1300, hoehe: 820 };
    return Object.fromEntries(Object.entries(tiere).map(([name, [art, anlagen]]) => {
      let { genom } = kern.erzeugeReferenztier(art);
      for (const [locus, allel] of Object.entries(anlagen)) genom = kern.setzeGenotyp(genom, locus, [allel, allel], 'referenz');
      const a = kern.berechneAussehen(genom);
      const figur = d.papierfigur(r, a, { aufloesung: d.figurAufloesung(d.schnappschussMassstab(a, { ausschnitt: 'ganz', passend, rand: 24 }), 1, 'bild') });
      const bild = d.figurSchnappschuss(figur, d.loese(figur.glieder, d.standStellung(figur.glieder, d.posenFigur('stehend'))), { ausschnitt: 'ganz', passend, rand: 24 });
      const c = Object.assign(document.createElement('canvas'), { width: passend.breite, height: passend.hoehe });
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#f6f1e6';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(bild.canvas, (c.width - bild.breite) / 2, (c.height - bild.hoehe) / 2, bild.breite, bild.hoehe);
      return [name, c.toDataURL('image/png').split(',')[1]];
    }));
  }, { tiere: TIERE, wurzel });
  for (const [name, png] of Object.entries(bilder)) writeFileSync(`${ziel}/${name}.png`, Buffer.from(png, 'base64'));
  console.log(`${Object.keys(bilder).length} Referenzen in input/referenzen/`);
} finally {
  await browser.close();
  await server.close();
}
