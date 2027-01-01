import { describe, expect, it } from 'vitest';
import { gibtBild } from '../src/raeume/bilder.ts';
import { REISEBILD, REISEBILD_ENDUNG, SZENARIOBILD } from '../src/raeume/reisebilder.ts';

describe('Bilder der Reisen und Szenarien', () => {
  it('jede Region hat ein Bild für jede Jahreszeit', () => {
    const fehlt = Object.values(REISEBILD)
      .flatMap((name) => (name ? Object.values(REISEBILD_ENDUNG).map((endung) => `reisen/${name}${endung}`) : []))
      .filter((id) => !gibtBild(id));
    expect(fehlt).toEqual([]);
  });

  it('jedes Szenario hat seine Vignette', () => {
    expect(Object.values(SZENARIOBILD).filter((name) => !gibtBild(`szenarien/${name}`))).toEqual([]);
  });
});
