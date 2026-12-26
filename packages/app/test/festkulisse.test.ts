/** Kulissen der Schau, des Kampfs und der Schießbahnen je Jahreszeit (minispiele/festkulisse.ts). */
import { describe, expect, it } from 'vitest';
import { FESTTAGE, JAHRESZEIT_NAMEN, type Jahreszeit, kalender } from '@drachen/kern';
import { FESTKULISSEN, type Festkulisse, festkulisse } from '../src/minispiele/festkulisse.ts';
import { bild, gibtBild } from '../src/raeume/bilder.ts';

const KULISSEN = Object.keys(FESTKULISSEN) as Festkulisse[];

describe('Festkulissen je Jahreszeit', () => {
  it('jede Kulisse hat für jeden Festtag des Jahres ein vorhandenes 16:9-Bild, das nur bei Bedarf lädt', () => {
    for (const kulisse of KULISSEN) {
      for (const tag of FESTTAGE) {
        const id = festkulisse(kulisse, kalender(tag.wocheImJahr).jahreszeit);
        expect(gibtBild(id), id).toBe(true);
        expect(bild(id), id).toMatchObject({ breite: 1920, hoehe: 1080, vorladen: 'bedarf' });
      }
    }
  });

  it('eine offene Fassung zeigt das Grundbild; Herbst und Winter haben sonst ihr eigenes', () => {
    for (const kulisse of KULISSEN) {
      const grund = `minispiele/kulisse-${kulisse}`;
      expect(festkulisse(kulisse, 'fruehling')).toBe(grund);
      for (const jz of Object.keys(JAHRESZEIT_NAMEN) as Jahreszeit[]) {
        const { bild: id, offen } = FESTKULISSEN[kulisse][jz];
        if (offen) expect(id).toBe(grund);
        else if (jz === 'herbst' || jz === 'winter') expect(id).toBe(`${grund}-${jz}`);
        else expect([grund, `${grund}-${jz}`]).toContain(id);
      }
    }
  });
});
