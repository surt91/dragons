import { describe, expect, it } from 'vitest';
import {
  BEMERKENSWERTE_MUTATIONEN, GRUENDER_START, IDEALSTANDARD, SELTENE_EREIGNISSE, type Spielstand, allelDef, ausdruecken, beendeWoche, brutdauer,
  bruteAus, eiInfo, genotyp, gibEiAb, kaufeGeraet, leseHerkunft, neuesSpiel, phaenotypVon, stallDrachen, verpaareDrachen,
} from '../../src/index.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, reich, wochen } from './hilfen.ts';

/** Sammelt die Eier von `gelege` Gelegen eines Paares (Legepause jeweils zurückgesetzt, Eier aus dem Stand genommen). */
function eierVon(stand: Spielstand, mutter: string, vater: string, gelege: number) {
  let s = stand;
  const eier = [];
  for (let i = 0; i < gelege; i++) {
    s = aendereDrache(s, mutter, { letzteVerpaarung: null, letztesGelege: null });
    const r = verpaareDrachen(s, mutter, vater);
    eier.push(...r.ergebnis.eier);
    s = { ...r.stand, eier: {} };
  }
  return eier;
}

describe('Gründerpaar mit Lehrgen (ADR 0012)', () => {
  it('beide mischerbig am Grundton (Bernstein/Zitrin), beide verdeckte Albino-Träger, sichtbar verschieden', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = neuesSpiel(seed);
      const [w, m] = stallDrachen(s).sort((a, b) => (a.geschlecht === 'weiblich' ? -1 : 1) - (b.geschlecht === 'weiblich' ? -1 : 1));
      for (const d of [w!, m!]) {
        expect([...genotyp(d.genom, 'HUE')].sort()).toEqual(['bernstein', 'zitrin']);
        expect([...genotyp(d.genom, 'ALB')].sort()).toEqual(['A', 'a']);
      }
      const a = phaenotypVon(w!).aussehen;
      const b = phaenotypVon(m!).aussehen;
      const unterschiede = [
        a.muster.typ !== b.muster.typ, Math.abs(a.kamm - b.kamm) >= 2, Math.abs(a.farbe.l - b.farbe.l) >= 0.05,
        a.hornTyp !== b.hornTyp, a.rueckenTyp !== b.rueckenTyp,
      ].filter(Boolean).length;
      expect(unterschiede).toBeGreaterThanOrEqual(2);
      expect(unterschiede).toBeLessThanOrEqual(4);
      // Startwerte aus den Daten: Bindung knapp über „Vertraut“, noch weit vor „Verbunden“ (50).
      for (const d of [w!, m!]) {
        expect(d.bindung).toBeGreaterThanOrEqual(GRUENDER_START.bindung[0]);
        expect(d.bindung).toBeLessThanOrEqual(GRUENDER_START.bindung[1]);
        expect(d.bindung).toBeLessThan(30);
      }
      // Zusammen fehlen ihnen mindestens zwei Ideal-Allele des Funkendrachen-Standards.
      const fehlend = Object.entries(IDEALSTANDARD.funkendrache!.ideal)
        .filter(([locus, allel]) => ![w!, m!].some((d) => genotyp(d.genom, locus).includes(allel))).length;
      expect(fehlend).toBeGreaterThanOrEqual(2);
    }
  });

  it('der Nachwuchs spaltet am Grundton 1 : 2 : 1 in drei sichtbar verschiedene Farben auf', () => {
    const s = neuesSpiel(4);
    const w = stallDrachen(s).find((d) => d.geschlecht === 'weiblich')!.id;
    const m = stallDrachen(s).find((d) => d.geschlecht === 'maennlich')!.id;
    const eier = eierVon(s, w, m, 120);
    const klasse = (e: { genom: Parameters<typeof genotyp>[0] }) => [...genotyp(e.genom, 'HUE')].sort().join('/');
    const n = eier.length;
    const anteil = (k: string) => eier.filter((e) => klasse(e) === k).length / n;
    expect(n).toBeGreaterThan(150);
    expect(anteil('bernstein/bernstein')).toBeGreaterThan(0.17);
    expect(anteil('bernstein/bernstein')).toBeLessThan(0.33);
    expect(anteil('bernstein/zitrin')).toBeGreaterThan(0.4);
    expect(anteil('bernstein/zitrin')).toBeLessThan(0.6);
    expect(anteil('zitrin/zitrin')).toBeGreaterThan(0.17);
    // Drei Farbtöne, je etwa 12° auseinander (ohne Albinos).
    const ton = (k: string) => {
      const e = eier.find((x) => klasse(x) === k && !genotyp(x.genom, 'ALB').every((a) => a === 'a'))!;
      return ausdruecken(e.genom).aussehen.farbe.h;
    };
    expect(ton('bernstein/zitrin') - ton('bernstein/bernstein')).toBeGreaterThan(8);
    expect(ton('zitrin/zitrin') - ton('bernstein/zitrin')).toBeGreaterThan(8);
  });
});

describe('Seltene Ereignisse (ADR 0012, Vorschlag 6)', () => {
  it('bemerkenswerte Mutation mit etwa 5 % je Ei: nur sichtbare, seltene Allele, keine Defekte', () => {
    let s = reich(leeresGestuet(7));
    const w = fuegeTierHinzu(s, { art: 'glutdrache', geschlecht: 'weiblich' });
    const m = fuegeTierHinzu(w.stand, { art: 'glutdrache', geschlecht: 'maennlich' });
    s = m.stand;
    const eier = eierVon(s, w.id, m.id, 500);
    const mutiert = eier.filter((e) => e.besonderheit?.art === 'mutation');
    const rate = mutiert.length / eier.length;
    expect(eier.length).toBeGreaterThan(500);
    expect(rate).toBeGreaterThan(SELTENE_EREIGNISSE.bemerkenswerteMutation / 2);
    expect(rate).toBeLessThan(SELTENE_EREIGNISSE.bemerkenswerteMutation * 1.8);
    for (const e of mutiert) {
      const b = e.besonderheit!;
      expect(BEMERKENSWERTE_MUTATIONEN.map((x) => x.allel)).toContain(b.allel);
      expect(allelDef(b.locus, b.allel).defekt).toBeFalsy();
      // Das neue Allel stammt aus der Mutation in genau diesem Ei.
      expect(genotyp(e.genom, b.locus)).toContain(b.allel);
      const straenge = [...e.genom.autosomen.flat(), ...e.genom.gonosomen.filter((g) => g !== 'W')];
      const allele = straenge.flatMap((strang) => Object.values(strang));
      expect(allele.some((a) => a.id === b.allel && leseHerkunft(a.herkunft).typ === 'mutation' && leseHerkunft(a.herkunft).tier === e.id)).toBe(true);
    }
  });

  it('Hybrid-Fixierung 0,1 je Keimzelle: mischerbige Wind/Wasser-Eltern legen in etwa jedem fünften Ei ein Blitz-Allel', () => {
    let s = reich(leeresGestuet(8));
    const w = fuegeTierHinzu(s, { art: 'wyvern', geschlecht: 'weiblich', genotypen: { ELEM: ['wind', 'wasser'] } });
    const m = fuegeTierHinzu(w.stand, { art: 'wyvern', geschlecht: 'maennlich', genotypen: { ELEM: ['wind', 'wasser'] } });
    s = m.stand;
    const eier = eierVon(s, w.id, m.id, 200);
    const hybrid = eier.filter((e) => e.besonderheit?.art === 'hybrid');
    const rate = hybrid.length / eier.length;
    expect(rate).toBeGreaterThan(0.11);
    expect(rate).toBeLessThan(0.28);
    for (const e of hybrid) expect(genotyp(e.genom, 'ELEM')).toContain('blitz');
    expect(hybrid[0]!.besonderheit!.text).toMatch(/Blitz/);
  });

  it('Ei-Fenster (mit Schierlampe), Schlupf zu Hause und Schlupfbrief erwähnen die Besonderheit', () => {
    let s = reich(leeresGestuet(9));
    const w = fuegeTierHinzu(s, { art: 'glutdrache', geschlecht: 'weiblich' });
    const m = fuegeTierHinzu(w.stand, { art: 'glutdrache', geschlecht: 'maennlich' });
    s = m.stand;
    for (let i = 0; i < 50 && Object.keys(s.eier).length < 2; i++) {
      s = aendereDrache(s, w.id, { letzteVerpaarung: null, letztesGelege: null });
      s = verpaareDrachen(s, w.id, m.id).stand;
    }
    const besonderheit = { art: 'mutation' as const, locus: 'SCHUP', allel: 'kristall', name: 'Kristallschuppen', text: 'Die Schuppen schimmern wie Kristall – eine seltene Mutation.' };
    const [a, b] = Object.keys(s.eier) as [string, string];
    s = { ...s, eier: Object.fromEntries(Object.entries(s.eier).map(([id, e]) => [id, { ...e, besonderheit, schlupfSicher: true }])) };
    expect(eiInfo(s, a).besonderheit).toBeNull();
    s = kaufeGeraet(s, 'schierlampe');
    expect(eiInfo(s, a).besonderheit).toEqual(besonderheit);
    s = bruteAus(s, a);
    s = gibEiAb(s, b).stand;
    const berichte = [];
    for (let i = 0; i < brutdauer('normal'); i++) {
      const r = beendeWoche(s);
      s = r.stand;
      berichte.push(r.bericht);
    }
    const mutationen = berichte.flatMap((x) => x.ereignisse).filter((e) => e.art === 'mutation').map((e) => e.drachenId).sort();
    expect(mutationen).toEqual([a, b].sort());
    expect(s.drachen[a]!.besonderheit).toEqual(besonderheit);
    expect(s.post.find((x) => x.art === 'schlupfbrief' && x.drachenId === b)!.text).toContain('Kristall');
    expect(s.post.find((x) => x.art === 'verband' && x.drachenId === a)!.text).toContain('Kristall');
  });
});
