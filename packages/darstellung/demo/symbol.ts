/**
 * App-Symbol: Porträt eines Glutdrachen. `packages/app/werkzeuge/symbol-aufnehmen.mjs` legt es unter `packages/app/public/` ab.
 * - ohne Parameter – alle Fassungen, dazu klein und rund beschnitten, wie Startbildschirme sie zeigen
 * - `?groesse=512&grund=<name>` – ein Symbol, bildfüllend und ohne Rahmen
 * Wenn alles gezeichnet ist, steht `data-fertig="1"` am <body>.
 */
import { type Aussehen, REFERENZ_AUSSEHEN } from '@drachen/kern';
import { DrachenRenderer, type Papierfigur, SCHATTEN_LEICHT, auf, loese, papierfigur, ruheStellung, skaliert, zeichneFigur } from '../src/index.ts';

const param = new URLSearchParams(location.search);
const inhalt = document.getElementById('inhalt')!;
const GLUT: Aussehen = REFERENZ_AUSSEHEN.glutdrache;

/** Hintergründe: hell innen, dunkler außen, damit der Kopf auch klein absteht. */
const GRUENDE = {
  pergament: ['#fdf4da', '#ecd6a4', '#cfa968'],
  moos: ['#a9b98a', '#5f7a45', '#33481f'],
  nacht: ['#7fa3ad', '#2f6072', '#173744'],
  glut: ['#ffe2a0', '#e8963f', '#a8401c'],
} as const;
type Grund = keyof typeof GRUENDE;

/** So viele Kopflängen passen in die Breite; ganz klein (Reiter des Browsers) zählt nur das Gesicht. */
const naehe = (g: number): number => (g < 48 ? 1.4 : 2.05);
const UEBERABTASTUNG = 3;

function symbol(figur: Papierfigur, g: number, grund: Grund): HTMLCanvasElement {
  const gross = document.createElement('canvas');
  gross.width = gross.height = g * UEBERABTASTUNG;
  const k = gross.getContext('2d')!;
  // nur Rumpf, Hals und Kopf: angeschnittene Flügel und Beine wären in diesem Ausschnitt nur Reste
  const ohne = new Set(figur.glieder.teile.flatMap((t, i) => (t.gruppe === 'fluegel' || t.gruppe === 'bein' ? [i] : [])));
  const kopf = figur.bilder[figur.glieder.kopf]!;
  const [x, y] = auf(figur.rasterZuWelt, [kopf.x + kopf.bild.width * 0.5, kopf.y + kopf.bild.height * 0.5]);
  const m = gross.width / (naehe(g) * GLUT.kopfLaenge);
  zeichneFigur(k, figur, loese(figur.glieder, ruheStellung(figur.glieder)), {
    abbildung: [m, 0, 0, -m, gross.width * 0.49 - x * m, gross.width * 0.56 + y * m], schatten: skaliert(SCHATTEN_LEICHT, m / 2.5), ohne,
  });

  const c = document.createElement('canvas');
  c.width = c.height = g;
  const ctx = c.getContext('2d')!;
  const verlauf = ctx.createRadialGradient(g * 0.48, g * 0.4, g * 0.05, g * 0.5, g * 0.5, g * 0.72);
  GRUENDE[grund].forEach((f, i, alle) => verlauf.addColorStop(i / (alle.length - 1), f));
  ctx.fillStyle = verlauf;
  ctx.fillRect(0, 0, g, g);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(gross, 0, 0, g, g);
  return c;
}

const r = await DrachenRenderer.erzeugen();
const figur = papierfigur(r, GLUT, { aufloesung: 4 });
const groesse = Number(param.get('groesse') ?? 0);
if (groesse) {
  document.body.replaceChildren(symbol(figur, groesse, (param.get('grund') ?? 'pergament') as Grund));
  document.body.style.margin = '0';
} else {
  for (const grund of Object.keys(GRUENDE) as Grund[]) {
    const zeile = document.createElement('div');
    zeile.style.cssText = 'display:flex;gap:16px;align-items:end;margin:12px';
    for (const [g, rund] of [[384, '22%'], [180, '22%'], [180, '50%'], [60, '22%'], [32, '0']] as const) {
      const c = symbol(figur, g, grund);
      c.style.borderRadius = rund;
      zeile.append(c);
    }
    inhalt.append(zeile);
  }
}
document.body.dataset['fertig'] = '1';
