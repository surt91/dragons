import { describe, expect, it } from 'vitest';
import { Zeichendichte } from '../src/minispiele/zeichendichte.ts';

/** Lässt `sekunden` lang Bilder laufen; der Bildabstand (ms) hängt von der gerade geltenden Dichte ab. */
function laufe(z: Zeichendichte, sekunden: number, abstand: (dichte: number) => number, zaehlt = true): void {
  let t = 0;
  while (t < sekunden * 1000) {
    z.bild(t, zaehlt);
    t += abstand(z.dichte);
  }
}

describe('Zeichendichte der Spielfläche', () => {
  it('bleibt auf flüssigen Geräten voll', () => {
    const z = new Zeichendichte(2);
    laufe(z, 10, () => 17);
    expect(z.dichte).toBe(2);
  });

  it('sinkt nur so weit, bis es flüssig genug läuft', () => {
    const z = new Zeichendichte(2);
    laufe(z, 10, (d) => 16 * d);
    expect(z.dichte).toBe(1.5);
    const maessig = new Zeichendichte(2);
    laufe(maessig, 10, (d) => 20 * d); // 30 ms bei 1,5: noch kein Grund für die gröbste Stufe
    expect(maessig.dichte).toBe(1.5);
    const langsamer = new Zeichendichte(2);
    laufe(langsamer, 10, (d) => 30 * d);
    expect(langsamer.dichte).toBe(1);
  });

  it('kehrt um, wenn weniger Pixel nichts bringen, und bleibt dann dabei', () => {
    const z = new Zeichendichte(2);
    laufe(z, 10, () => 33.3);
    expect(z.dichte).toBe(2);
    laufe(z, 10, (d) => 30 * d);
    expect(z.dichte).toBe(2);
  });

  it('versucht es noch einmal, wenn die erste Messung täuschte', () => {
    const z = new Zeichendichte(2);
    let t = 0;
    const lauf = (bis: number, abstand: (d: number) => number) => { while (t < bis) { z.bild(t, true); t += abstand(z.dichte); } };
    lauf(1100, () => 27);
    expect(z.dichte).toBe(1.5);
    lauf(2300, () => 34); // die Szene wurde voller, während die Dichte sank
    expect(z.dichte).toBe(2);
    lauf(12_000, (d) => 16 * d);
    expect(z.dichte).toBe(1.5);
  });

  it('unterschreitet nie ein Pixel je CSS-Pixel und zählt gebremste Bilder nicht', () => {
    const grob = new Zeichendichte(1);
    laufe(grob, 10, () => 80);
    expect(grob.dichte).toBe(1);
    const laedt = new Zeichendichte(2);
    laufe(laedt, 10, () => 80, false);
    expect(laedt.dichte).toBe(2);
  });
});
