import { describe, expect, it } from 'vitest';
import {
  type Genom, type LocusId, type Spielstand, type StrangPaar, bekannteGenotypen, locusDef, merkmalsspur, mutationsHerkunft,
} from '../../src/index.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet } from './hilfen.ts';

const LOCUS: LocusId = 'ALB';

/** Setzt beide Stränge an `ALB`: [Allel, Herkunft] mütterlich, dann väterlich. */
function setze(s: Spielstand, id: string, mutter: [string, string], vater: [string, string]): Spielstand {
  const i = (locusDef(LOCUS).chromosom as number) - 1;
  const g = s.drachen[id]!.genom;
  const genom: Genom = {
    ...g,
    autosomen: g.autosomen.map((paar, k): StrangPaar => (k !== i ? paar : [
      { ...paar[0], [LOCUS]: { id: mutter[0], herkunft: mutter[1] } }, { ...paar[1], [LOCUS]: { id: vater[0], herkunft: vater[1] } },
    ])),
  };
  return aendereDrache(s, id, { genom });
}

/** Großmutter (A/a) × Großvater (A/A) → Mutter (a/A); Mutter × Vater (A/a) → Kind (a/a). */
function familie(kenntnis: 'alle' | 'ohneGrosseltern') {
  let s = leeresGestuet(5);
  const neu = (geschlecht: 'weiblich' | 'maennlich', eltern: { mutter?: string; vater?: string } = {}): string => {
    const r = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht, ...eltern });
    s = r.stand;
    return r.id;
  };
  const oma = neu('weiblich'), opa = neu('maennlich'), vater = neu('maennlich');
  const mutter = neu('weiblich', { mutter: oma, vater: opa });
  const kind = neu('weiblich', { mutter, vater });
  s = setze(s, oma, ['A', 'o1'], ['a', 'o2']);
  s = setze(s, opa, ['A', 'p1'], ['A', 'p2']);
  s = setze(s, vater, ['A', 'v1'], ['a', 'v2']);
  s = setze(s, mutter, ['a', 'o2'], ['A', 'p1']);
  s = setze(s, kind, ['a', 'o2'], ['a', 'v2']);
  if (kenntnis === 'alle') s = { ...s, geraete: ['pigmentprisma'] };
  return { s, oma, opa, vater, mutter, kind };
}
const ids = (x: { stationen: readonly { id: string }[] }): string[] => x.stationen.map((y) => y.id);

describe('Spur eines Merkmals', () => {
  it('folgt jedem Allel über seine Ahnen bis zum Ursprung', () => {
    const { s, oma, vater, mutter, kind } = familie('alle');
    const spur = merkmalsspur(s, kind, LOCUS)!;
    expect(spur.map((x) => [x.allel, ids(x), x.ende])).toEqual([
      ['a', [kind, mutter, oma], 'ursprung'],
      ['a', [kind, vater], 'ursprung'],
    ]);
  });

  it('endet, wo der Genotyp eines Ahnen nicht bekannt ist', () => {
    const { s, oma, mutter, kind } = familie('ohneGrosseltern');
    // das Albino-Kind verrät beide Eltern, über die Großeltern weiß niemand etwas
    expect(bekannteGenotypen(s, mutter)[LOCUS]?.sicherheit).toBe(1);
    expect(bekannteGenotypen(s, oma)[LOCUS]).toBeUndefined();
    expect(merkmalsspur(s, oma, LOCUS)).toBeNull();
    const [m] = merkmalsspur(s, kind, LOCUS)!;
    expect(ids(m!)).toEqual([kind, mutter]);
    expect(m!.ende).toBe('unbekannt');
  });

  it('nennt eine Mutation nur, wenn beide Eltern bekannt sind', () => {
    const mutiert = (f: ReturnType<typeof familie>) => setze(f.s, f.mutter, ['a', mutationsHerkunft(f.mutter)], ['A', 'p1']);
    const f = familie('alle');
    const bekannt = merkmalsspur(mutiert(f), f.mutter, LOCUS)!;
    expect(ids(bekannt[0]!)).toEqual([f.mutter]);
    expect(bekannt[0]!.ende).toBe('mutation');
    const g = familie('ohneGrosseltern');
    expect(merkmalsspur(mutiert(g), g.mutter, LOCUS)![0]!.ende).toBe('unbekannt');
  });
});
