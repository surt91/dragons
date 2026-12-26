/**
 * Ebenen-Sätze der Rennen (P8, Q3, Q5/Q6): Jedes Bild eines Satzes – Ebenen, Start- und Zielstück, beim Bodenrennen
 * das Gelände – steht im Manifest, der Festtag folgt im Winter der Jahreszeit, und der Satz eines Probenorts passt zur Rennklasse seiner Probe.
 */
import { describe, expect, it } from 'vitest';
import { type Jahreszeit, PROBEN_KULISSEN, type ProbenKulisse, type Rennklasse } from '@drachen/kern';
import MANIFEST from '../src/raeume/bilder/manifest.json';
import { BRANDUNG, type EbenenBild, type EbenenSatz, FESTTAG_EBENEN, kachelEbenen, satzBilder } from '../src/minispiele/rennen/ebenen.ts';
import { bild } from '../src/raeume/bilder.ts';
import type { BildId } from '../src/raeume/typen.ts';
import { PROBEN_STRECKE, rennHintergrund } from '../src/minispiele/proben.ts';

const SAETZE: readonly [string, EbenenSatz][] = [
  ...Object.entries(FESTTAG_EBENEN).flatMap(([k, je]) => Object.entries(je).map(([j, s]): [string, EbenenSatz] => [`festtag-${k}-${j}`, s])),
  ...Object.entries(PROBEN_STRECKE).flatMap(([k, s]): [string, EbenenSatz][] => (s ? [[`probe-${k}`, s]] : [])),
];

describe('Ebenen-Sätze der Rennen', () => {
  it.each(SAETZE)('%s: alle Bilder stehen im Manifest', (_, satz) => {
    expect(satzBilder(satz).filter((id) => !(id in MANIFEST))).toEqual([]);
  });

  describe.each(Object.keys(FESTTAG_EBENEN) as Rennklasse[])('Festtag, %s', (klasse) => {
    const satz = (j: Jahreszeit): EbenenSatz => rennHintergrund(null, klasse, j).ebenen;

    it('Herbst und Sommer zeigen dieselben Bilder wie der Frühling, nur der Winter eigene', () => {
      expect(satz('sommer')).toBe(satz('fruehling'));
      expect(satz('herbst')).toBe(satz('fruehling'));
      const gruen = satzBilder(satz('fruehling'));
      expect(gruen.filter((id) => id.endsWith('-winter'))).toEqual([]);
      for (const [i, id] of satzBilder(satz('winter')).entries()) expect([gruen[i], `${gruen[i]}-winter`]).toContain(id);
    });

    it('Winterbilder sind deckungsgleich mit ihrem Grundbild und laden nur bei Bedarf', () => {
      const winter = satzBilder(satz('winter')).filter((id) => id.endsWith('-winter'));
      expect(winter.length).toBeGreaterThan(0);
      for (const id of winter) {
        const { breite, hoehe, fuss } = bild(id.slice(0, -'-winter'.length) as BildId);
        expect(bild(id), id).toMatchObject({ breite, hoehe, fuss, vorladen: 'bedarf' });
      }
    });
  });

  it.each(Object.entries(PROBEN_STRECKE).filter(([, s]) => s !== null))('probe-%s: Satz passt zur Rennklasse der Probe', (k, satz) => {
    const aufgabe = PROBEN_KULISSEN[k as ProbenKulisse].aufgabe;
    expect(aufgabe.disziplin === 'rennen' ? aufgabe.rennklasse : null).toBe(satz?.klasse);
  });

  it('Brandung (Q9): vordere Wasserkachel erscheint erst, nachdem der Strand das Bild verlassen hat, und schließt nahtlos an', () => {
    const strand = BRANDUNG.start![0]!;
    const vorne = BRANDUNG.ebenen.find((e) => e.vorne)!;
    expect(vorne.anfang).toBeDefined();

    const aufrufe: Array<{ img: unknown; x: number; w: number }> = [];
    const ctx = {
      getTransform: () => ({ a: 1.5 }),
      drawImage(img: unknown, x: number, _y: number, w: number) {
        aufrufe.push({ img, x, w });
      },
    } as unknown as CanvasRenderingContext2D;
    const kachelImg = { name: 'kachel' } as unknown as HTMLImageElement;
    const anfangImg = { name: 'anfang' } as unknown as HTMLImageElement;
    const bilder: EbenenBild[] = BRANDUNG.ebenen.map((e) => (e.anfang ? { bild: kachelImg, anfang: anfangImg } : { bild: kachelImg }));

    const breite = 960;
    const dracheX = 270;
    // Solange der Sand des Startstücks (ca. erste 60 % von `brandung-strand`) im Bild ist, darf keine Wasserkachel erscheinen.
    const sandEndeDist = (dracheX + strand.versatz - strand.b / 2 + strand.b * 0.6) / strand.faktor;
    for (const dist of [0, 500, 1000, sandEndeDist]) {
      aufrufe.length = 0;
      kachelEbenen(ctx, BRANDUNG, bilder, dist - dracheX, 0, breite, (e) => e.vorne === true);
      expect(aufrufe.some((a) => a.img === kachelImg)).toBe(false);
      expect(aufrufe.some((a) => a.img === anfangImg)).toBe(true);
    }

    // Beim Übergang schließt die erste Wasserkachel exakt am rechten Rand des Anfangsstücks an.
    const endeWelt = vorne.anfang!.ab + vorne.anfang!.b;
    const kameraBeimWechsel = (endeWelt - 500) / vorne.faktor;
    aufrufe.length = 0;
    kachelEbenen(ctx, BRANDUNG, bilder, kameraBeimWechsel, 0, breite, (e) => e.vorne === true);
    const anfangAufruf = aufrufe.find((a) => a.img === anfangImg)!;
    const kachelAufrufe = aufrufe.filter((a) => a.img === kachelImg);
    expect(anfangAufruf).toBeDefined();
    expect(kachelAufrufe.length).toBeGreaterThan(0);
    expect(kachelAufrufe[0]!.x).toBeCloseTo(anfangAufruf.x + anfangAufruf.w, 6);

    // Weit hinter dem Anfangsstück wird nur noch die Wasserkachel nahtlos über die ganze Breite gezeichnet.
    aufrufe.length = 0;
    kachelEbenen(ctx, BRANDUNG, bilder, 8000, 0, breite, (e) => e.vorne === true);
    expect(aufrufe.every((a) => a.img === kachelImg)).toBe(true);
    expect(aufrufe[0]!.x).toBeLessThanOrEqual(0);
    expect(aufrufe[aufrufe.length - 1]!.x + aufrufe[aufrufe.length - 1]!.w).toBeGreaterThanOrEqual(breite);
  });
});
