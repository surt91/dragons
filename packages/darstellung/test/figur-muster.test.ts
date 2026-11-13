import { describe, expect, it } from 'vitest';
import { leereMusterCache, musterEintragen, turing } from '../src/index.ts';

describe('Muster für Papierfiguren vorab (Worker der App)', () => {
  it('ein eingetragenes Feld nimmt turing aus dem Cache, ein unpassendes nicht', () => {
    leereMusterCache();
    const b = 128, h = 96;
    const feld = { daten: new Float32Array(b * h).fill(0.25), breite: b, hoehe: h };
    musterEintragen('flecken', 4242, feld);
    expect(turing('flecken', 4242)).toBe(feld);
    // falsche Größe: wird nicht eingetragen, turing rechnet selbst
    const klein = { daten: new Float32Array(16), breite: 4, hoehe: 4 };
    musterEintragen('streifen', 4243, klein);
    const gerechnet = turing('streifen', 4243, { iterationen: 0 });
    expect(gerechnet).not.toBe(klein);
    leereMusterCache();
  });

  it('im Worker gerechnet (ohne Cache) ist das Feld bitgleich', () => {
    leereMusterCache();
    const a = turing('netz', 77, { cache: false, iterationen: 200 });
    const b = turing('netz', 77, { iterationen: 200 });
    expect(Array.from(a.daten)).toEqual(Array.from(b.daten));
    leereMusterCache();
  });
});
