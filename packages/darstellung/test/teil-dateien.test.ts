import { describe, expect, it } from 'vitest';
import { REFERENZ_AUSSEHEN } from '@drachen/kern';
import { SKELETT_DATEIEN, TEIL_DATEIEN, teilDateienFuer, zeichenplan } from '../src/index.ts';
import WEBP_QUELLEN from '../assets/teile/webp-quellen.generiert.json';
import SKELETT_QUELLEN from '../assets/teile-skelett/webp-quellen.generiert.json';

const DATEIEN = import.meta.glob<string>('../assets/teile/*.webp', { eager: true, query: '?url', import: 'default' });
const QUELLEN = Object.keys(import.meta.glob('../assets/teile/*.png'));
const SKELETT_WEBP = import.meta.glob<string>('../assets/teile-skelett/*.webp', { eager: true, query: '?url', import: 'default' });
const SKELETT_PNG = Object.keys(import.meta.glob('../assets/teile-skelett/*.png'));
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

  it('Skelett-Teilesatz ist vollständig, bitgleich zur PNG und nur auf Bedarf im Zeichenplan', () => {
    expect(new Set(SKELETT_DATEIEN).size).toBe(SKELETT_DATEIEN.length);
    expect([...SKELETT_DATEIEN].sort()).toEqual(Object.values(SKELETT_WEBP).sort());
    expect(Object.keys(SKELETT_WEBP).map(stamm).sort()).toEqual(SKELETT_PNG.map(stamm).sort());
    const fs = node.getBuiltinModule('node:fs'), krypto = node.getBuiltinModule('node:crypto');
    const quellen: Record<string, string> = SKELETT_QUELLEN.quellen;
    for (const png of SKELETT_PNG) {
      const hash = krypto.createHash('sha256').update(fs.readFileSync(new URL(png, import.meta.url))).digest('hex');
      expect(quellen[`${stamm(png)}.webp`], `${stamm(png)}.webp veraltet`).toBe(hash);
    }
    const grauschwinge = { ...REFERENZ_AUSSEHEN.glutdrache, kopfTyp: 'schlank' as const };
    const dateien = teilDateienFuer(grauschwinge, { skelett: true });
    // PROTOTYP (BEIN_PROBE): `skelett-knochen` braucht nur die Bein-Variante „bild“, nicht der Standard-Plan
    for (const url of SKELETT_DATEIEN) if (!url.includes('skelett-knochen')) expect(dateien).toContain(url);
    const plan = zeichenplan(grauschwinge, { pose: 'stehend', skelett: true });
    expect(plan.befehle.some((b) => b.name.endsWith('-kante'))).toBe(false);
    expect(plan.befehle.filter((b) => b.material.textur === 'glied').every((b) => b.material.modus === 'normal' && b.material.skelett)).toBe(true);
  });
});
