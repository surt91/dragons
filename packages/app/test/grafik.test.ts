import { GrafikFehler } from '@drachen/darstellung';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UNTERBRECHUNGEN_HOECHSTENS, grafik, grafikErneutVersuchen, mitGrafik } from '../src/lib/grafik.ts';

/** Auftrag, der nacheinander die gegebenen Ausgänge liefert (Fehler werden geworfen). */
function auftrag<T>(...ausgaenge: (T | GrafikFehler | Error)[]): { f: () => Promise<T>; aufrufe: () => number } {
  let n = 0;
  return {
    f: async () => {
      const a = ausgaenge[Math.min(n++, ausgaenge.length - 1)];
      if (a instanceof Error) throw a;
      return a as T;
    },
    aufrufe: () => n,
  };
}

const unterbrochen = (): GrafikFehler => new GrafikFehler('unterbrochen', 'Kontext verloren');
const fehlt = (): GrafikFehler => new GrafikFehler('fehlt', 'kein WebGL2');

describe('Zeichenaufträge bei Verlust des WebGL-Kontexts', () => {
  afterEach(() => {
    grafikErneutVersuchen();
    vi.restoreAllMocks();
  });

  it('Verlust → Rückkehr: Der Auftrag beginnt von vorn und liefert dann sein Bild', async () => {
    const a = auftrag('bild', unterbrochen());
    const b = auftrag<string>(unterbrochen(), 'bild');
    expect(await mitGrafik(a.f)).toBe('bild');
    expect(a.aufrufe()).toBe(1);
    expect(await mitGrafik(b.f)).toBe('bild');
    expect(b.aufrufe()).toBe(2);
    expect(grafik.zustand).toBe('bereit');
  });

  it('Kein WebGL: Der Auftrag scheitert sofort, der Zustand heißt „fehlt“ und steht in der Konsole', async () => {
    const konsole = vi.spyOn(console, 'error').mockImplementation(() => {});
    const a = auftrag<string>(fehlt());
    await expect(mitGrafik(a.f)).rejects.toMatchObject({ art: 'fehlt' });
    expect(a.aufrufe()).toBe(1);
    expect(grafik.zustand).toBe('fehlt');
    // ein zweiter Auftrag ohne Grafik meldet nicht noch einmal
    await expect(mitGrafik(auftrag<string>(fehlt()).f)).rejects.toMatchObject({ art: 'fehlt' });
    expect(konsole).toHaveBeenCalledTimes(1);
  });

  it('„Erneut versuchen“: Zustand wieder bereit, gescheiterte Bilder fragen neu an (versuch steigt)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(mitGrafik(auftrag<string>(fehlt()).f)).rejects.toBeInstanceOf(GrafikFehler);
    const vorher = grafik.versuch;
    grafikErneutVersuchen();
    expect(grafik.zustand).toBe('bereit');
    expect(grafik.versuch).toBe(vorher + 1);
  });

  it('Immer wieder unterbrochen: nach der Höchstzahl gilt die Grafik als fehlend, statt endlos neu zu beginnen', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const a = auftrag<string>(unterbrochen());
    await expect(mitGrafik(a.f)).rejects.toMatchObject({ art: 'fehlt' });
    expect(a.aufrufe()).toBe(UNTERBRECHUNGEN_HOECHSTENS);
    expect(grafik.zustand).toBe('fehlt');
  });

  it('Andere Fehler gehen unverändert durch und ändern den Zustand nicht', async () => {
    const a = auftrag<string>(new Error('Teile nicht geladen'));
    await expect(mitGrafik(a.f)).rejects.toThrow('Teile nicht geladen');
    expect(a.aufrufe()).toBe(1);
    expect(grafik.zustand).toBe('bereit');
  });
});
