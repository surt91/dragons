import { describe, expect, it } from 'vitest';
import { gibtBild } from '../src/raeume/bilder.ts';
import { REISEBILD, SZENARIOBILD } from '../src/raeume/reisebilder.ts';

describe('Bilder der Reisen und Szenarien', () => {
  it('jede Region hat ihr Grundbild', () => {
    const fehlt = Object.values(REISEBILD).filter((name) => name && !gibtBild(`reisen/${name}`));
    expect(fehlt).toEqual([]);
  });

  it('jedes Szenario hat seine Vignette', () => {
    expect(Object.values(SZENARIOBILD).filter((name) => !gibtBild(`szenarien/${name}`))).toEqual([]);
  });
});
