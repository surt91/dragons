import { describe, expect, it } from 'vitest';
import { BILDER } from '../src/raeume/bilder.ts';
import { HOF } from '../src/raeume/daten/hof.ts';

describe('Schatten der Gebäude auf der Übersicht', () => {
  const gebaeude = Object.keys(BILDER).filter((k) => /^hof\/(stall|labor|bruthaus|kontor)-\d(-winter)?$|^hof\/sonnenwiese-unterstand(-winter)?$/.test(k));

  it('jedes Gebäude hat in jeder Stufe und im Winter seine Schatten-Ebene, die rechts über das Haus hinausreicht', () => {
    expect(gebaeude).toHaveLength(26);
    for (const k of gebaeude) {
      const e = BILDER[k]!;
      expect(e.schatten, k).toBe(`${k}-schatten`);
      const s = BILDER[`${k}-schatten`]!;
      expect(e.schattenVersatz![0] + s.breite, k).toBeGreaterThan(e.breite);
    }
  });

  it('das Werkzeug rechnet mit denselben Breiten wie die Anker', () => {
    const fs = (globalThis as unknown as { process: { getBuiltinModule(n: string): { readFileSync(p: URL, k: 'utf8'): string } } }).process.getBuiltinModule('node:fs');
    const py = fs.readFileSync(new URL('../../../werkzeuge/raeume/gebaeudeschatten.py', import.meta.url), 'utf8');
    for (const k of gebaeude.filter((x) => !x.endsWith('-winter')).map((x) => x.slice(4))) expect(py, k).toContain(`"${k}": ${HOF.anker[k]!.b}`);
  });
});
