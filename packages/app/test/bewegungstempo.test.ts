import { describe, expect, it } from 'vitest';
import { Bewegungstempo, STUFEN } from '../src/lib/bewegungstempo.ts';

/** Spielt `sekunden` mit festem Bildabstand (ms) ab und gibt die Zeit am Ende zurück. */
function spiele(t: Bewegungstempo, ab: number, sekunden: number, abstand: number, laedt = false): number {
  let jetzt = ab;
  while (jetzt < ab + sekunden * 1000) t.bild((jetzt += abstand), laedt);
  return jetzt;
}

describe('Tempo der Drachen im Raum', () => {
  it('bleibt bei flüssigen Bildern schnell', () => {
    const t = new Bewegungstempo();
    spiele(t, 0, 60, 16);
    expect(t.takt).toBe(STUFEN[0]);
  });

  it('wird stufenweise langsamer, bis die Drachen stehen', () => {
    const t = new Bewegungstempo(), gesehen = [t.takt];
    for (let jetzt = 0; jetzt < 20_000; jetzt += 100) {
      t.bild(jetzt, false);
      if (t.takt !== gesehen.at(-1)) gesehen.push(t.takt);
    }
    expect(gesehen).toEqual([...STUFEN]);
  });

  it('zählt das Laden der Drachenbilder nicht', () => {
    const t = new Bewegungstempo();
    const jetzt = spiele(t, 0, 30, 200, true);
    // solange es stockt, zeichnen die fertigen Drachen seltener, danach sofort wieder schnell
    expect(t.takt).toBeLessThan(STUFEN[0]);
    expect(t.takt).toBeGreaterThan(0);
    spiele(t, jetzt, 3, 16);
    expect(t.takt).toBe(STUFEN[0]);
  });

  it('zählt eine Pause nicht als langsames Bild', () => {
    const t = new Bewegungstempo();
    let jetzt = 0;
    for (let i = 0; i < 6; i++) {
      jetzt = spiele(t, jetzt, 1.5, 16) + 30_000;
      t.neuMessen();
    }
    expect(t.takt).toBe(STUFEN[0]);
  });

  it('wird wieder schneller, wenn es flüssig läuft', () => {
    const t = new Bewegungstempo();
    const jetzt = spiele(t, 0, 2.5, 100);
    expect(t.takt).toBe(STUFEN[1]);
    spiele(t, jetzt, 40, 16);
    expect(t.takt).toBe(STUFEN[0]);
  });

  it('wird auch wieder schnell, wenn der Browser nur 30 Bilder je Sekunde zeigt', () => {
    const t = new Bewegungstempo();
    const jetzt = spiele(t, 0, 2.5, 100);
    expect(t.takt).toBe(STUFEN[1]);
    spiele(t, jetzt, 40, 1000 / 30);
    expect(t.takt).toBe(STUFEN[0]);
  });

  it('lässt stehende Drachen wieder anfangen und wartet nach jedem Rückfall länger', () => {
    const t = new Bewegungstempo();
    let jetzt = spiele(t, 0, 12, 100);
    expect(t.takt).toBe(0);
    const pause = t.pause;
    t.wiederVersuchen();
    expect(t.takt).toBeGreaterThan(0);
    jetzt = spiele(t, jetzt + pause, 4, 100);
    expect(t.takt).toBe(0);
    expect(t.pause).toBeGreaterThan(pause);
  });
});
