import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  type ArtId, type Ei, EI_FORM, EI_SCHALE, beendeWoche, bruteAus, eiAussehen, eiInfo, erzeugeGruender, erzeugeZufall,
  kaufeGeraet, reineArt, setzeBruttemperatur, setzeGenotyp, umkehrWahrscheinlichkeit, verpaareDrachen,
} from '../../src/index.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, reich } from './hilfen.ts';

/** Ein Ei (genetisch männlich, ZZ: zwei IRI-Allele) aus einem Gründergenom mit festen Genotypen. */
function ei(art: ArtId, seed: number, genotypen: Record<string, string[]> = {}, artanteile = reineArt(art)): Pick<Ei, 'genom' | 'artanteile' | 'musterSeed'> {
  let genom = erzeugeGruender(art, erzeugeZufall(seed), { id: `E${seed}`, geschlecht: 'maennlich' }).genom;
  for (const [l, a] of Object.entries(genotypen)) genom = setzeGenotyp(genom, l, a);
  return { genom, artanteile, musterSeed: seed * 31 };
}

const FARBRELEVANT = { ELEM: ['feuer', 'feuer'], MEL: ['normal', 'normal'], PAT: ['flecken', 'netz'], IRI: ['matt', 'matt'], ALB: ['A', 'A'] };

describe('Eier lesen: eiAussehen', () => {
  it('gleiche relevante Genotypen ergeben gleiche Schalen, auch wenn sich alle anderen Gene unterscheiden', () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 10000 }), fc.integer({ min: 1, max: 10000 }), (a, b) => {
      const x = eiAussehen(ei('glutdrache', a, FARBRELEVANT));
      const y = eiAussehen(ei('glutdrache', b, FARBRELEVANT));
      const { seed: sx, ...restX } = x;
      const { seed: sy, ...restY } = y;
      expect(restX).toEqual(restY);
      expect(sx).toBe(a * 31);
      expect(sy).toBe(b * 31);
    }), { numRuns: 40 });
  });

  it('deterministisch: dasselbe Ei sieht immer gleich aus', () => {
    const e = ei('wyvern', 5);
    expect(eiAussehen(e)).toEqual(eiAussehen(e));
  });

  it('Element → Grundfarbe, Melanin → Dunkelheit der Zeichnung, Mustertyp → Musterung, Schillern → Glanz', () => {
    const mit = (g: Record<string, string[]>) => eiAussehen(ei('funkendrache', 3, { ...FARBRELEVANT, ...g }));
    expect(mit({ ELEM: ['licht', 'licht'] }).schale).toEqual(EI_SCHALE.licht);
    expect(mit({ ELEM: ['feuer', 'feuer'] }).schale).toEqual(EI_SCHALE.feuer);
    // Wind + Wasser bilden kodominant Blitz.
    expect(mit({ ELEM: ['wind', 'wasser'] }).schale).toEqual(EI_SCHALE.blitz);
    const hell = mit({ MEL: ['hell', 'hell'] });
    const normal = mit({ MEL: ['normal', 'normal'] });
    const dunkel = mit({ MEL: ['dunkel', 'dunkel'] });
    const melano = mit({ MEL: ['melano', 'hell'] });
    expect(hell.zeichnung.l).toBeGreaterThan(normal.zeichnung.l);
    expect(normal.zeichnung.l).toBeGreaterThan(dunkel.zeichnung.l);
    expect(dunkel.zeichnung.l).toBeGreaterThan(melano.zeichnung.l);
    expect(melano.kontrast).toBeGreaterThan(hell.kontrast);
    expect(mit({ PAT: ['flecken', 'streifen'] }).muster).toBe('gesprenkelt');
    expect(mit({ PAT: ['streifen', 'netz'] }).muster).toBe('gestreift');
    expect(mit({ PAT: ['netz', 'netz'] }).muster).toBe('marmoriert');
    const matt = mit({ IRI: ['matt', 'matt'] }).glanz;
    expect(mit({ IRI: ['opal', 'opal'] }).glanz).toBeGreaterThan(matt + 0.4);
    // Albino verdeckt das Melanin: fast weiße, glatte Schale.
    const albino = mit({ ALB: ['a', 'a'] });
    expect(albino.muster).toBe('glatt');
    expect(albino.schale.l).toBeGreaterThan(0.9);
    expect(albino.kontrast).toBeLessThan(0.1);
  });

  it('Größe und Form aus der Art, bei Mischlingen gemittelt', () => {
    const glut = eiAussehen(ei('glutdrache', 1));
    const funke = eiAussehen(ei('funkendrache', 1));
    expect(glut.groesse).toBe(EI_FORM.glutdrache!.groesse);
    expect(funke.form).toBe(EI_FORM.funkendrache!.form);
    const misch = eiAussehen(ei('glutdrache', 1, {}, { glutdrache: 0.5, funkendrache: 0.5 }));
    expect(misch.groesse).toBeCloseTo((EI_FORM.glutdrache!.groesse + EI_FORM.funkendrache!.groesse) / 2, 1);
    for (const x of [glut, funke, misch]) {
      expect(x.form).toBeGreaterThanOrEqual(0.6);
      expect(x.form).toBeLessThanOrEqual(0.85);
    }
  });
});

describe('Ei-Info und Schierlampe', () => {
  function gelege(seed = 1) {
    let s = reich(leeresGestuet(seed));
    const w = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', genotypen: { ELEM: ['licht', 'licht'] } });
    const m = fuegeTierHinzu(w.stand, { art: 'funkendrache', geschlecht: 'maennlich', genotypen: { ELEM: ['licht', 'licht'] } });
    s = m.stand;
    for (let i = 0; i < 30 && Object.keys(s.eier).length < 2; i++) {
      s = aendereDrache(s, w.id, { letzteVerpaarung: null, letztesGelege: null });
      s = verpaareDrachen(s, w.id, m.id).stand;
    }
    return s;
  }

  it('ohne Schierlampe nur Eltern, Legewoche und Schale', () => {
    const s = gelege();
    const info = eiInfo(s, Object.keys(s.eier)[0]!);
    expect(info.schierlampe).toBeNull();
    expect(info.aussehen).toEqual(eiAussehen(s.eier[info.id]!));
    expect(info.art).toBe('Funkendrache');
    expect(info).not.toHaveProperty('genom');
  });

  it('mit Schierlampe: Geschlecht mit Umkehr-Prognose, Vitalität und Elementanlage', () => {
    let s = kaufeGeraet(gelege(2), 'schierlampe');
    s = setzeBruttemperatur(s, 34);
    for (const id of Object.keys(s.eier)) {
      const befund = eiInfo(s, id).schierlampe!;
      const e = s.eier[id]!;
      expect(befund.temperatur).toBe(34);
      expect(befund.umkehrWahrscheinlichkeit).toBe(umkehrWahrscheinlichkeit(34));
      expect(befund.weibchenWahrscheinlichkeit).toBe(befund.genetischesGeschlecht === 'weiblich' ? 1 : 0.5);
      expect(befund.vitalitaet).toBe(e.vitalitaet);
      expect(befund.schlupfchance).toBeGreaterThan(0);
      expect(befund.element.element).toBe('licht');
      expect(befund.element.name).toBe('Licht');
    }
    // Im Nest gilt die Bruttemperatur des Nests, nicht die spätere Einstellung.
    const id = Object.keys(s.eier)[0]!;
    s = setzeBruttemperatur(bruteAus(s, id), 30);
    expect(eiInfo(s, id).schierlampe!.temperatur).toBe(34);
  });

  it('Brutpflege am Ei hebt die Schlupfchance; der Schlüpfling startet mit mehr Bindung', () => {
    let s = kaufeGeraet(gelege(3), 'schierlampe');
    const id = Object.keys(s.eier)[0]!;
    s = bruteAus(s, id);
    const vorher = eiInfo(s, id).schierlampe!.schlupfchance;
    const gepflegt = { ...s, eier: { ...s.eier, [id]: { ...s.eier[id]!, brutpflege: 2, schlupfSicher: true } } };
    expect(eiInfo({ ...s, eier: { ...s.eier, [id]: { ...s.eier[id]!, brutpflege: 2 } } }, id).schierlampe!.schlupfchance).toBeGreaterThan(vorher);
    const ohne = beendeWoche(beendeWoche({ ...s, eier: { ...s.eier, [id]: { ...s.eier[id]!, schlupfSicher: true } } }).stand).stand;
    const mit = beendeWoche(beendeWoche(gepflegt).stand).stand;
    expect(mit.drachen[id]!.bindung).toBeGreaterThan(ohne.drachen[id]!.bindung);
    expect(mit.drachen[id]!.entwicklung.staerke).toBeGreaterThan(ohne.drachen[id]!.entwicklung.staerke);
  });
});
