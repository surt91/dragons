/**
 * Kopf und Hals der Gliederfigur in Standbild-Güte (E1): Der Kopf ist am Hinterhaupt geschnitten (er dreht sich als
 * eigenes Teil), sitzt in Ruhe aber dort, wo ihn das Standbild hinsetzt – nicht tiefer und nicht weiter hinten. Das
 * Halsende läuft dafür neu zum Kopfgelenk; die Halsglieder bleiben dabei gleich dicht mit Stützstellen besetzt.
 */
import { type ArtId, REFERENZ_AUSSEHEN } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import { bauen } from '../src/geometrie/bauen.ts';
import { gliederfigur } from '../src/figur/gliederung.ts';
import { type Zeichenplan, zeichenplan } from '../src/webgl/plan.ts';

const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];

function kopfGrenzen(plan: Zeichenplan): { minX: number; maxX: number; minY: number; maxY: number } {
  const p = plan.befehle.find((b) => b.name === 'kopf')!.netz.pos;
  const g = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  for (let i = 0; i < p.length; i += 2) {
    g.minX = Math.min(g.minX, p[i]!); g.maxX = Math.max(g.maxX, p[i]!);
    g.minY = Math.min(g.minY, p[i + 1]!); g.maxY = Math.max(g.maxY, p[i + 1]!);
  }
  return g;
}

describe('Kopflage der Gliederfigur', () => {
  it.each(ARTEN)('%s: Der Kopf sitzt in Ruhe wie im Standbild (Schnauze und Scheitel)', (art) => {
    const a = REFERENZ_AUSSEHEN[art];
    const g = gliederfigur(a);
    const stand = kopfGrenzen(zeichenplan(a, { geometrie: bauen(a, { pose: 'stehend' }) }));
    const figur = kopfGrenzen(g.plan);
    const toleranz = g.geo.kopf.hoehe * 0.03;
    // Der Kopf der Figur ist am Hinterhaupt geschnitten: Vorn (Schnauze), oben und unten deckt er sich mit dem Standbild
    expect(Math.abs(figur.maxX - stand.maxX), 'Schnauze').toBeLessThan(toleranz);
    expect(Math.abs(figur.maxY - stand.maxY), 'Scheitel').toBeLessThan(toleranz);
    expect(figur.minY, 'Kinn nicht tiefer').toBeGreaterThan(stand.minY - toleranz);
  });

  it.each(ARTEN)('%s: Halsglieder sind gleich dicht mit Stützstellen besetzt', (art) => {
    const g = gliederfigur(REFERENZ_AUSSEHEN[art]);
    const hals = new Map<number, number>();
    for (let i = g.geo.index.schulter; i <= g.haut.ende; i++) {
      const t = g.stelleTeil[i]!;
      if (t !== g.halsende) hals.set(t, (hals.get(t) ?? 0) + 1);
    }
    // ohne das erste (beginnt an der Schulter mitten im Glied) und das letzte (endet am Kopfgelenk)
    const anzahl = [...hals.values()].slice(1, -1);
    expect(Math.max(...anzahl) - Math.min(...anzahl), [...hals.values()].join('/')).toBeLessThanOrEqual(2);
  });
});
