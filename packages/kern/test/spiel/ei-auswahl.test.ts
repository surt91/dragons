import { describe, expect, it } from 'vitest';
import {
  GERAETE, type GeraetId, type Spielstand, baueAus, belegteStellplaetze, eiInfo, genotyp, gibEiAb, kaufeGeraet,
  phaenotypVon, pruefeGeraetekauf, sichtbareInfo, verpaareDrachen,
} from '../../src/index.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, reich, wochen, mitLabor } from './hilfen.ts';

function mitGelege(seed = 1, geraete: readonly GeraetId[] = []): { s: Spielstand; w: string; m: string; eier: string[] } {
  let s = mitLabor(reich(leeresGestuet(seed)));
  s = baueAus(baueAus(s, 'labor'), 'labor');
  for (const g of geraete) s = kaufeGeraet(s, g);
  const w = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', genotypen: { ALB: ['A', 'a'], HUE: ['bernstein', 'zitrin'] } });
  const m = fuegeTierHinzu(w.stand, { art: 'funkendrache', geschlecht: 'maennlich', genotypen: { ALB: ['A', 'a'], TAIL: ['quaste', 'spaten'] } });
  s = m.stand;
  for (let i = 0; i < 50 && Object.keys(s.eier).length === 0; i++) {
    s = aendereDrache(s, w.id, { letzteVerpaarung: null, letztesGelege: null });
    s = verpaareDrachen(s, w.id, m.id).stand;
  }
  return { s, w: w.id, m: m.id, eier: Object.keys(s.eier) };
}

const ALLE: readonly GeraetId[] = ['pigmentprisma', 'musterlinse', 'skelettspiegel', 'knochenleuchte', 'blutprobenkasten', 'messstand'];

describe('Auswahl am Ei (ADR 0012)', () => {
  it('neue Geräte als Daten mit Preis und Stellplätzen; das Turmlabor fasst alle', () => {
    for (const g of ['knochenleuchte', 'musterlinse', 'skelettspiegel'] as const) {
      expect(GERAETE[g]).toMatchObject({ ort: 'labor', amEi: true });
      expect(GERAETE[g].preis).toBeGreaterThan(0);
      expect(GERAETE[g].stellplaetze).toBeGreaterThan(0);
    }
    expect(GERAETE.messstand.amEi).toBe(false);
    let s = mitLabor(reich(leeresGestuet(1)));
    s = kaufeGeraet(kaufeGeraet(kaufeGeraet(s, 'messstand'), 'pigmentprisma'), 'knochenleuchte');
    expect(pruefeGeraetekauf(s, 'skelettspiegel')).toMatch(/Platz/);
    s = baueAus(baueAus(s, 'labor'), 'labor');
    for (const g of ['blutprobenkasten', 'erbfolgeAbakus', 'musterlinse', 'skelettspiegel'] as const) s = kaufeGeraet(s, g);
    expect(belegteStellplaetze(s)).toBeLessThanOrEqual(14);
  });

  it('Eltern mit Rufnamen, Art des Standards; Mischlinge haben keine Zuchtziele', () => {
    const { s, w, m, eier } = mitGelege(1, ALLE);
    const info = eiInfo(s, eier[0]!);
    expect(info.mutter).toEqual({ id: w, name: s.drachen[w]!.name, rufname: s.drachen[w]!.rufname });
    expect(info.vater.rufname).toBe(s.drachen[m]!.rufname);
    expect(info.standardArt).toBe('funkendrache');
    expect(info.zuchtziele.length).toBeGreaterThan(0);
    expect(info.verfaelltWoche).toBe(info.gelegt + 2);
    const misch = { ...s, eier: { ...s.eier, [eier[0]!]: { ...s.eier[eier[0]!]!, artanteile: { funkendrache: 0.5, glutdrache: 0.5 } } } };
    const im = eiInfo(misch, eier[0]!);
    // Benannter Hybrid ohne Klammern; die Mischung steht getrennt.
    expect(im.art).toBe('Funkenglut');
    expect(im.mischung).toBe('Funkendrache × Glutdrache');
    expect(info.mischung).toBeNull();
    expect(im.standardArt).toBeNull();
    expect(im.zuchtziele).toEqual([]);
  });

  it('ohne Schierlampe zeigt kein Gerät etwas im Ei', () => {
    const { s, eier } = mitGelege(1, ALLE);
    const info = eiInfo(s, eier[0]!);
    expect(info).toMatchObject({ schierlampe: null, geraete: [], gene: [], potenzial: null, erbkrankheiten: null, besonderheit: null });
    expect(info.zuchtziele.every((z) => z.kopien === null)).toBe(true);
    expect(JSON.stringify(info)).not.toMatch(/"genom"/);
  });

  it('mit Schierlampe zeigt jedes Gen-Gerät seinen Bereich im Ei – der Messstand nicht', () => {
    const { s, eier } = mitGelege(2, ['schierlampe', ...ALLE]);
    const id = eier[0]!;
    const e = s.eier[id]!;
    const info = eiInfo(s, id);
    expect([...info.geraete].sort()).toEqual(['blutprobenkasten', 'knochenleuchte', 'musterlinse', 'pigmentprisma', 'skelettspiegel']);
    const gen = (l: string) => info.gene.find((g) => g.locus === l);
    expect(gen('HUE')!.allele).toEqual(genotyp(e.genom, 'HUE'));
    expect(gen('PAT')!.geraet).toBe('musterlinse');
    expect(gen('TAIL')!.geraet).toBe('skelettspiegel');
    expect(gen('STR')).toBeUndefined();
    const ph = phaenotypVon(e);
    expect(info.potenzial!.staerke).toBe(ph.potenzial.staerke);
    expect(Object.keys(info.erbkrankheiten!).length).toBeGreaterThan(0);
    // Zuchtziele des Funkendrachen-Standards: Kopien des Ideal-Allels.
    const quaste = info.zuchtziele.find((z) => z.locus === 'TAIL')!;
    expect(quaste.kopien).toBe(genotyp(e.genom, 'TAIL').filter((a) => a === 'quaste').length);
    expect(info.zuchtziele).toHaveLength(7);
  });

  it('nur vorhandene Geräte: mit Schierlampe und Pigmentprisma nur die Farbgene', () => {
    const { s, eier } = mitGelege(3, ['schierlampe', 'pigmentprisma']);
    const info = eiInfo(s, eier[0]!);
    expect(info.geraete).toEqual(['pigmentprisma']);
    expect(info.gene.map((g) => g.locus).sort()).toEqual(['ALB', 'HUE', 'IRI', 'MEL', 'SAT']);
    expect(info.potenzial).toBeNull();
    expect(info.erbkrankheiten).toBeNull();
    expect(info.zuchtziele.find((z) => z.locus === 'HUE')!.kopien).not.toBeNull();
    expect(info.zuchtziele.find((z) => z.locus === 'TAIL')!.kopien).toBeNull();
  });

  it('was die Geräte im Ei gezeigt haben, bleibt bekannt, auch wenn das Tier beim Halter schlüpft', () => {
    const mit = mitGelege(4, ['schierlampe', 'pigmentprisma', 'skelettspiegel', 'knochenleuchte']);
    const ohne = mitGelege(4, ['pigmentprisma', 'skelettspiegel', 'knochenleuchte']);
    for (const { s: s0, eier } of [mit, ohne]) {
      let s: Spielstand = { ...s0, eier: Object.fromEntries(Object.entries(s0.eier).map(([id, e]) => [id, { ...e, schlupfSicher: true }])) };
      for (const id of eier) s = gibEiAb(s, id).stand;
      s = wochen(s, 2);
      const info = sichtbareInfo(s, eier[0]!);
      expect(info.ort).toBe('halter');
      if (s0 === mit.s) {
        expect(info.genotyp.HUE?.allele).toEqual(genotyp(s.drachen[eier[0]!]!.genom, 'HUE'));
        expect(info.genotyp.TAIL?.quelle).toBe('geraet');
        expect(info.potenzial).not.toBeNull();
        expect(info.genotyp).not.toHaveProperty('PAT');
      } else {
        expect(info.genotyp).not.toHaveProperty('HUE');
        expect(info.potenzial).toBeNull();
      }
    }
  });

  it('die neuen Geräte wirken wie in ADR 0001 auch für Drachen – nur für eigene', () => {
    let s = reich(leeresGestuet(5));
    s = baueAus(baueAus(s, 'labor'), 'labor');
    const w = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich' });
    s = w.stand;
    const vorher = sichtbareInfo(s, w.id);
    expect(vorher.potenzial).toBeNull();
    expect(vorher.genotyp).not.toHaveProperty('PSCALE');
    expect(vorher.genotyp).not.toHaveProperty('WSPAN');
    s = kaufeGeraet(kaufeGeraet(kaufeGeraet(s, 'musterlinse'), 'skelettspiegel'), 'knochenleuchte');
    const info = sichtbareInfo(s, w.id);
    const d = s.drachen[w.id]!;
    expect(info.genotyp.PSCALE!.allele).toEqual(genotyp(d.genom, 'PSCALE'));
    expect(info.genotyp.WSPAN!.allele).toEqual(genotyp(d.genom, 'WSPAN'));
    expect(info.genotyp.HORN!.quelle).toBe('geraet');
    expect(info.potenzial!.geschwindigkeit).toBe(phaenotypVon(d).potenzial.geschwindigkeit);
    expect(info.genotyp).not.toHaveProperty('HUE');
    const verkauft = aendereDrache(s, w.id, { status: 'verkauft' });
    expect(sichtbareInfo(verkauft, w.id).genotyp).not.toHaveProperty('PSCALE');
    expect(sichtbareInfo(verkauft, w.id).potenzial).toBeNull();
  });
});
