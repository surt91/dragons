import { describe, expect, it } from 'vitest';
import { TEIL_DATEIEN } from '../src/index.ts';

const DATEIEN = import.meta.glob<string>('../assets/teile/*.webp', { eager: true, query: '?url', import: 'default' });
const QUELLEN = Object.keys(import.meta.glob('../assets/teile/*.png'));

describe('Dateien der Teile', () => {
  it('nennen jede ausgelieferte Datei aus assets/teile genau einmal (die App lädt sie damit vor)', () => {
    expect(new Set(TEIL_DATEIEN).size).toBe(TEIL_DATEIEN.length);
    expect([...TEIL_DATEIEN].sort()).toEqual(Object.values(DATEIEN).sort());
  });

  it('jede PNG-Quelle hat ihre WebP-Fassung und umgekehrt (werkzeuge/teile/teile_webp.py)', () => {
    expect(Object.keys(DATEIEN).map((d) => d.replace(/\.webp$/, '')).sort()).toEqual(QUELLEN.map((d) => d.replace(/\.png$/, '')).sort());
  });
});
