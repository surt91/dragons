import { describe, expect, it } from 'vitest';
import { KOPF_NAMEN, KOPF_ZU, TEILE, istKopf } from '../src/index.ts';

const BILDER = import.meta.glob<string>('../assets/teile/kopf-*.png', { eager: true, query: '?inline', import: 'default' });
const HERKUNFT = import.meta.glob<Record<string, unknown>>('../assets/teile/kopf-*-zu.json', { eager: true, import: 'default' });

/** Breite und Höhe aus dem Kopf einer PNG-Datei (als Daten-URL eingebunden). */
function pngGroesse(name: string): [number, number] {
  const daten = BILDER[`../assets/teile/${name}.png`];
  if (!daten) throw new Error(`fehlt: ${name}`);
  const roh = atob(daten.slice(daten.indexOf(',') + 1, daten.indexOf(',') + 1 + 64));
  const zahl = (i: number): number => ((roh.charCodeAt(i) << 24) | (roh.charCodeAt(i + 1) << 16) | (roh.charCodeAt(i + 2) << 8) | roh.charCodeAt(i + 3)) >>> 0;
  return [zahl(16), zahl(20)];
}

describe('Köpfe mit geschlossenem Auge', () => {
  it('jede Kopfform hat einen, gleich groß wie der offene Kopf, mit Herkunft daneben', () => {
    expect([...KOPF_NAMEN].sort()).toEqual(Object.keys(TEILE).filter((n) => n.startsWith('kopf-')).sort());
    for (const kopf of KOPF_NAMEN) {
      expect(KOPF_ZU[kopf], kopf).toBeTruthy();
      expect(pngGroesse(`${kopf}-zu`), kopf).toEqual(pngGroesse(kopf));
      expect(pngGroesse(kopf)).toEqual([TEILE[kopf].breite, TEILE[kopf].hoehe]);
      const herkunft = HERKUNFT[`../assets/teile/${kopf}-zu.json`]!;
      expect(herkunft['seed'], kopf).toBeTypeOf('number');
      expect(String(herkunft['prompt'])).toMatch(/eye is closed/);
    }
    expect(istKopf('kopf-funke')).toBe(true);
    expect(istKopf('koerper')).toBe(false);
    expect(istKopf(null)).toBe(false);
  });
});
