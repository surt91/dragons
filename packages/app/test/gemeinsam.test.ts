import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { ASSISTENZ_P, assistenzErgebnis, auf01, istTestmodus, urteil, wert } from '../src/minispiele/typen.ts';
import { stabilerSchluessel } from '../src/lib/drachenbilder.ts';
import { stufe } from '../src/lib/format.ts';
import { link, linkMitAbfrage, zerlegeHash } from '../src/lib/routen.ts';

describe('gemeinsame Minispiel-Schnittstelle', () => {
  it('Assistenzmodus liefert sofort p = 0,5', () => {
    const e = assistenzErgebnis();
    expect(e.p).toBe(0.5);
    expect(ASSISTENZ_P).toBe(0.5);
    expect(e.assistenz).toBe(true);
    expect(e.dauer).toBe(0);
  });

  it('auf01 begrenzt auf [0, 1] und macht aus NaN 0', () => {
    fc.assert(
      fc.property(fc.double(), (x) => {
        const y = auf01(x);
        return y >= 0 && y <= 1;
      }),
    );
    expect(auf01(Number.NaN)).toBe(0);
    expect(auf01(0.3)).toBe(0.3);
  });

  it('fehlende Attributwerte gelten als 50, Werte werden auf 0–100 begrenzt', () => {
    expect(wert({}, 'ausdauer')).toBe(50);
    expect(wert({ ausdauer: 140 }, 'ausdauer')).toBe(100);
    expect(wert({ ausdauer: -3 }, 'ausdauer')).toBe(0);
  });

  it('Urteil und Testmodus-Erkennung', () => {
    expect(urteil(0.95)).toBe('Meisterhaft');
    expect(urteil(0.5)).toBe('Ordentlich');
    expect(urteil(0.05)).toBe('Verpatzt');
    expect(istTestmodus('gut')).toBe(true);
    expect(istTestmodus('perfekt')).toBe(false);
  });
});

describe('Hilfen der Oberfläche', () => {
  it('stabiler Cache-Schlüssel ist unabhängig von der Reihenfolge der Schlüssel', () => {
    expect(stabilerSchluessel({ a: 1, b: { c: 2, d: [1, 2] } })).toBe(stabilerSchluessel({ b: { d: [1, 2], c: 2 }, a: 1 }));
    expect(stabilerSchluessel({ a: 1 })).not.toBe(stabilerSchluessel({ a: 2 }));
  });

  it('fünf Stufen für Attribute', () => {
    expect([10, 30, 50, 70, 90].map((w) => stufe(w).stufe)).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('Hash-Routen', () => {
  it('zerlegt Pfad, Teile und Abfrage', () => {
    expect(zerlegeHash('')).toMatchObject({ seite: 'gestuet', teile: [] });
    expect(zerlegeHash('#/drache/wyvern')).toMatchObject({ seite: 'drache', teile: ['wyvern'] });
    expect(zerlegeHash('#/minispiele?spiel=rennen&test=gut')).toMatchObject({
      seite: 'minispiele',
      abfrage: { spiel: 'rennen', test: 'gut' },
    });
    expect(zerlegeHash('#/gibtsnicht').seite).toBeNull();
    expect(link('drache', 'funkendrache')).toBe('#/drache/funkendrache');
    expect(zerlegeHash(linkMitAbfrage('minispiele', { spiel: 'schau', halt: 4 }))).toMatchObject({
      seite: 'minispiele',
      abfrage: { spiel: 'schau', halt: '4' },
    });
  });
});
