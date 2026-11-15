import { describe, expect, it } from 'vitest';
import { TEIL_DATEIEN } from '../src/index.ts';

const DATEIEN = import.meta.glob<string>('../assets/teile/*.png', { eager: true, query: '?url', import: 'default' });

describe('Dateien der Teile', () => {
  it('nennen jede Datei aus assets/teile genau einmal (die App lädt sie damit vor)', () => {
    expect(new Set(TEIL_DATEIEN).size).toBe(TEIL_DATEIEN.length);
    expect([...TEIL_DATEIEN].sort()).toEqual(Object.values(DATEIEN).sort());
  });
});
