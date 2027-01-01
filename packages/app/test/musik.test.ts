/** Musikwahl je Ort und Lage (lib/musikwahl.ts) und die gelieferten Stücke. */
import { describe, expect, it } from 'vitest';
import katalog from '../../../werkzeuge/musik/musik.json';
import { MUSIKSTUECKE, type Musiklage, musikFuer, musikPegel } from '../src/lib/musikwahl.ts';
import { musikAdresse } from '../src/lib/musik-dateien.ts';

const LAGE: Musiklage = { raum: 'hof', winter: false, fenster: [], disziplin: null };

describe('Musik', () => {
  it('jedes Stück hat eine Datei und eine Herkunft', () => {
    for (const m of MUSIKSTUECKE) expect(musikAdresse(m), m).toBeTruthy();
    expect(Object.keys(katalog).sort()).toEqual([...MUSIKSTUECKE].sort());
  });

  it('folgt dem Raum, im Winter draußen mit eigenem Stück; ohne Raum ist Stille', () => {
    expect(musikFuer(LAGE)).toBe('hof');
    expect(musikFuer({ ...LAGE, winter: true })).toBe('winter');
    expect(musikFuer({ ...LAGE, raum: 'labor', winter: true })).toBe('stube');
    expect(musikFuer({ ...LAGE, raum: null })).toBeNull();
  });

  it('Fenster mit eigener Musik gehen vor, auch unter anderen Fenstern', () => {
    expect(musikFuer({ ...LAGE, fenster: ['ausflug', 'handbuch'] })).toBe('reise');
    expect(musikFuer({ ...LAGE, fenster: ['post', 'brief'] })).toBe('hof');
    expect(musikFuer({ ...LAGE, fenster: ['anschlagbrett'] })).toBe('festtag');
  });

  it('schweigt, wo Töne den Einsatz geben: Schau, Kampf und Proben', () => {
    const lauf = (disziplin: Musiklage['disziplin']) => musikFuer({ ...LAGE, fenster: ['anschlagbrett', 'minispiel'], disziplin });
    expect([lauf('schau'), lauf('kampf'), lauf('rennen'), lauf('zielschiessen')]).toEqual([null, null, 'festtag', 'festtag']);
    expect(musikFuer({ ...LAGE, fenster: ['ausflug', 'probe'] })).toBeNull();
  });

  it('der Regler bleibt leiser als die Aufnahme', () => {
    expect(musikPegel(0)).toBe(0);
    expect(musikPegel(1)).toBeLessThan(1);
  });
});
