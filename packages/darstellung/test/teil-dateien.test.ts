import { describe, expect, it } from 'vitest';
import { TEIL_DATEIEN } from '../src/index.ts';
import WEBP_QUELLEN from '../assets/teile/webp-quellen.generiert.json';

const DATEIEN = import.meta.glob<string>('../assets/teile/*.webp', { eager: true, query: '?url', import: 'default' });
const QUELLEN = Object.keys(import.meta.glob('../assets/teile/*.png'));
const stamm = (pfad: string): string => pfad.split('/').pop()!.replace(/\.(png|webp)$/, '');

type Node = { getBuiltinModule(n: 'node:fs'): { readFileSync(p: URL): Uint8Array }; getBuiltinModule(n: 'node:crypto'): { createHash(a: string): { update(d: Uint8Array): { digest(f: 'hex'): string } } } };
const node = (globalThis as unknown as { process: Node }).process;

describe('Dateien der Teile', () => {
  it('nennen jede ausgelieferte Datei aus assets/teile genau einmal (die App lädt sie damit vor)', () => {
    expect(new Set(TEIL_DATEIEN).size).toBe(TEIL_DATEIEN.length);
    expect([...TEIL_DATEIEN].sort()).toEqual(Object.values(DATEIEN).sort());
  });

  it('jede WebP ist aus der heutigen PNG erzeugt (sonst: python3 -I werkzeuge/teile/teile_webp.py)', () => {
    expect(Object.keys(DATEIEN).map(stamm).sort()).toEqual(QUELLEN.map(stamm).sort());
    const fs = node.getBuiltinModule('node:fs'), krypto = node.getBuiltinModule('node:crypto');
    const quellen: Record<string, string> = WEBP_QUELLEN.quellen;
    for (const png of QUELLEN) {
      const hash = krypto.createHash('sha256').update(fs.readFileSync(new URL(png, import.meta.url))).digest('hex');
      expect(quellen[`${stamm(png)}.webp`], `${stamm(png)}.webp veraltet`).toBe(hash);
    }
  });
});
