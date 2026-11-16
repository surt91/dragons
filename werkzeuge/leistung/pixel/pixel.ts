/**
 * Pixelprobe der Darstellung: zeichnet einen festen Satz Bilder über die öffentlichen Wege des Renderers (eingepasst,
 * Raumbild mit Zuschnitt, Porträt fest, Ei, Papierfigur als Standbild), in wechselnden Größen, und legt je Bild einen
 * Hash der Pixel in `window.__pixel` ab. Gleicher Code, gleiche Hashes; nach einer Änderung am Zeichnen müssen sie
 * gleich bleiben (`pixelgleich.mjs` vergleicht zwei Stände).
 */
import { type Aussehen, type EiAussehen, type Pose, REFERENZ_AUSSEHEN } from '../../../packages/kern/src/index.ts';
import { DrachenRenderer, figurBild, loese, papierfigur, posenFigur, standStellung } from '../../../packages/darstellung/src/index.ts';

async function hash(c: HTMLCanvasElement): Promise<string> {
  const daten = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  const h = await crypto.subtle.digest('SHA-256', daten);
  return `${c.width}x${c.height}:${[...new Uint8Array(h).slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}

const EI: EiAussehen = {
  schale: { h: 30, s: 0.4, l: 0.7 }, zeichnung: { h: 20, s: 0.6, l: 0.3 }, muster: 'gesprenkelt', kontrast: 0.7, groesse: 60, form: 0.72, glanz: 0.3, seed: 7,
};

async function lauf(): Promise<Record<string, string>> {
  const r = await DrachenRenderer.erzeugen();
  const aus: Record<string, string> = {};
  const arten = Object.keys(REFERENZ_AUSSEHEN) as (keyof typeof REFERENZ_AUSSEHEN)[];
  const posen: Pose[] = ['stehend', 'liegend', 'fliegend', 'boxtuer'];
  // Größen wechseln absichtlich: groß, klein, mittel – der Renderer muss in jeder Folge dasselbe liefern
  const groessen = [[900, 600], [150, 96], [420, 270]] as const;
  for (const [i, art] of arten.entries()) {
    const a: Aussehen = REFERENZ_AUSSEHEN[art];
    const [b, h] = groessen[i % groessen.length]!;
    aus[`${art}|zeichne|${b}x${h}`] = await hash(r.zeichne(a, { breite: b, hoehe: h }));
    for (const [j, pose] of posen.entries()) {
      const bild = r.bild(a, { pose, massstab: 1.2 + 0.3 * j, dichte: 1 + (j % 2), rand: 2 });
      aus[`${art}|bild|${pose}`] = await hash(bild.canvas);
    }
    aus[`${art}|portraet`] = await hash(r.bild(a, { ausschnitt: 'portraet', passend: { breite: 180, hoehe: 180 }, fest: true, dichte: 2, rand: 0 }).canvas);
    const pf = posenFigur('stehend');
    const figur = papierfigur(r, a, { haltung: pf.haltung, aufloesung: 2.4 });
    aus[`${art}|papierfigur`] = await hash(figurBild(figur, loese(figur.glieder, standStellung(figur.glieder, pf)), { massstab: 1.2, dichte: 2 }).canvas);
  }
  aus['ei|klein'] = await hash(r.eiBild(EI, { massstab: 1, dichte: 1, rand: 2 }).canvas);
  aus['ei|gross'] = await hash(r.eiBild(EI, { massstab: 3, dichte: 2, rand: 2 }).canvas);
  return aus;
}

lauf().then(
  (h) => {
    (window as unknown as { __pixel: Record<string, string> }).__pixel = h;
    document.body.dataset['fertig'] = 'ja';
  },
  (f: unknown) => {
    document.body.dataset['fertig'] = `fehler: ${String(f)}`;
  },
);
