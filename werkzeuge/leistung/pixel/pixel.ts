/**
 * Pixelprobe der Darstellung: zeichnet einen festen Satz Bilder über die öffentlichen Wege (Papierfigur als Standbild
 * je Pose, Schnappschuss ganz und als Porträt, Boxtür, Ei), in wechselnden Größen, und legt je Bild einen
 * Hash der Pixel in `window.__pixel` ab. Gleicher Code, gleiche Hashes; nach einer Änderung am Zeichnen müssen sie
 * gleich bleiben (`pixelgleich.mjs` vergleicht zwei Stände).
 */
import { type Aussehen, type EiAussehen, REFERENZ_AUSSEHEN } from '../../../packages/kern/src/index.ts';
import {
  BOXTUER_OHNE, DrachenRenderer, figurBild, figurBoxtuerSchritte, figurSchnappschuss, loese, papierfigur, posenFigur, standStellung,
} from '../../../packages/darstellung/src/index.ts';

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
  const posen = ['stehend', 'liegend', 'fliegend'] as const;
  // Größen wechseln absichtlich: groß, klein, mittel – die Figur muss in jeder Folge dasselbe liefern
  const groessen = [[900, 600], [150, 96], [420, 270]] as const;
  for (const [i, art] of arten.entries()) {
    const a: Aussehen = REFERENZ_AUSSEHEN[art];
    const [b, h] = groessen[i % groessen.length]!;
    for (const [j, pose] of posen.entries()) {
      const pf = posenFigur(pose)!;
      const figur = papierfigur(r, a, { haltung: pf.haltung, aufloesung: 2.4 });
      const l = loese(figur.glieder, standStellung(figur.glieder, pf));
      aus[`${art}|bild|${pose}`] = await hash(figurBild(figur, l, { massstab: 1.2 + 0.3 * j, dichte: 1 + (j % 2) }).canvas);
      if (pose !== 'stehend') continue;
      aus[`${art}|ganz|${b}x${h}`] = await hash(figurSchnappschuss(figur, l, { ausschnitt: 'ganz', passend: { breite: b, hoehe: h }, rand: 24 }).canvas);
      aus[`${art}|portraet`] = await hash(figurSchnappschuss(figur, l, { ausschnitt: 'portraet', passend: { breite: 180, hoehe: 180 }, dichte: 2 }).canvas);
    }
    const tuer = papierfigur(r, a, { aufloesung: 2.4, ohneGruppen: BOXTUER_OHNE });
    const schritte = figurBoxtuerSchritte(tuer, { variante: 'wach', massstab: 1.5 });
    let s = schritte.next();
    while (!s.done) s = schritte.next();
    aus[`${art}|boxtuer`] = await hash(s.value.canvas);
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
