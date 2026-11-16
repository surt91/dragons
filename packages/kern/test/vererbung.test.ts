import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  GEN_KATALOG, type LocusDef, VERERBUNGS_PARAMETER, allele, ausdruecken, berechneAussehen, bestimmeGeschlecht,
  bildeKeimzelle, erzeugeGenom, erzeugeGruender, erzeugeKatalog, erzeugeNachkomme, erzeugeZufall, fluegelAnlage,
  genetischesGeschlecht, genotyp, haldane, pruefeGenom, umkehrWahrscheinlichkeit, verpaare, werteLociAus,
} from '../src/index.ts';
import { OHNE_MUTATION, anteil, genotypText, haeufigkeiten, tier } from './hilfen.ts';

describe('Mendel-Verhältnisse', () => {
  it('Albino (rezessiv): A/a × A/a spaltet 3 : 1 und genotypisch 1 : 2 : 1', () => {
    const mutter = tier('weiblich', { ALB: ['A', 'a'] });
    const vater = tier('maennlich', { ALB: ['A', 'a'] });
    const z = erzeugeZufall(101);
    const n = 8000;
    const kinder = Array.from({ length: n }, () => verpaare(mutter.genom, vater.genom, z, OHNE_MUTATION).genom);
    const albino = anteil(kinder, (g) => werteLociAus(g).ALB!.ausgepraegt[0]!.id === 'a');
    expect(albino).toBeGreaterThan(0.23);
    expect(albino).toBeLessThan(0.27);
    const h = haeufigkeiten(kinder, (g) => genotypText(genotyp(g, 'ALB')));
    expect(h['A/a']! / n).toBeCloseTo(0.5, 1);
    expect(h['A/A']! / n).toBeCloseTo(0.25, 1);
    // Albino genau bei a/a
    expect(albino).toBe(h['a/a']! / n);
  });

  it('Flügel (intermediär): W/w × W/w ergibt Flügel : Stummelflügel : flügellos = 1 : 2 : 1', () => {
    const mutter = tier('weiblich', { WING: ['W', 'w'] });
    const vater = tier('maennlich', { WING: ['W', 'w'] });
    const z = erzeugeZufall(102);
    const n = 8000;
    const anlagen = Array.from({ length: n }, () => fluegelAnlage(werteLociAus(verpaare(mutter.genom, vater.genom, z, OHNE_MUTATION).genom)));
    const h = haeufigkeiten(anlagen, String);
    expect(h['1']! / n).toBeGreaterThan(0.23);
    expect(h['1']! / n).toBeLessThan(0.27);
    expect(h['0.4']! / n).toBeGreaterThan(0.48);
    expect(h['0.4']! / n).toBeLessThan(0.52);
    expect(h['0']! / n).toBeGreaterThan(0.23);
    expect(h['0']! / n).toBeLessThan(0.27);
  });
});

describe('Kopplung und Rekombination', () => {
  it('Haldane-Funktion: 0 bei Abstand 0, monoton, höchstens 50 %', () => {
    expect(haldane(0)).toBe(0);
    expect(haldane(10)).toBeCloseTo(0.0906, 3);
    expect(haldane(1000)).toBeCloseTo(0.5, 6);
    fc.assert(fc.property(fc.double({ min: 0, max: 500, noNaN: true }), fc.double({ min: 0, max: 500, noNaN: true }), (a, b) => {
      const [x, y] = a <= b ? [a, b] : [b, a];
      return haldane(x) <= haldane(y) && haldane(y) <= 0.5;
    }));
  });

  it('beobachtete Rekombinationsrate passt zur Haldane-Funktion bei verschiedenen Abständen', () => {
    const positionen = [0, 5, 20, 50, 100];
    const loci: LocusDef[] = positionen.map((position, i) => ({
      id: `L${i}`, name: `L${i}`, gruppe: 'bauplan', art: 'mendel', chromosom: 1, position,
      allele: [{ id: 'A', name: 'A' }, { id: 'B', name: 'B' }],
    }));
    const katalog = erzeugeKatalog(loci, 1);
    // Mutter-Strang trägt überall A, Vater-Strang überall B (Kopplungsphase).
    const genom = erzeugeGenom('ZZ', (_l, seite) => ({ id: seite === 'mutter' ? 'A' : 'B', herkunft: seite }), katalog);
    const z = erzeugeZufall(103);
    const n = 20000;
    const rekombinant = positionen.map(() => 0);
    for (let k = 0; k < n; k++) {
      const strang = bildeKeimzelle(genom, z, { elternteil: 'vater', katalog, parameter: { ...VERERBUNGS_PARAMETER, mutationsrate: 0 } }).keimzelle.autosomen[0]!;
      positionen.forEach((_p, i) => {
        if (strang[`L${i}`]!.id !== strang.L0!.id) rekombinant[i]!++;
      });
    }
    positionen.forEach((p, i) => {
      if (i === 0) return;
      expect(Math.abs(rekombinant[i]! / n - haldane(p))).toBeLessThan(0.015);
    });
  });

  it('Feuerdrüse und Jähzorn (4 cM) werden meist gemeinsam vererbt', () => {
    // Kopplungsphase: G+ mit Jähzorn (s3) auf einem Strang, G mit sanft (s0) auf dem anderen.
    const vaterBasis = tier('maennlich');
    const genom = erzeugeGenom('ZZ', (l, seite) => {
      if (l.id === 'GLAND') return { id: seite === 'mutter' ? 'G+' : 'G', herkunft: 'x' };
      if (l.id === 'AGGR') return { id: seite === 'mutter' ? 's3' : 's0', herkunft: 'x' };
      return allele(vaterBasis.genom, l.id)[0]!;
    });
    const z = erzeugeZufall(104);
    const n = 10000;
    let rekombinant = 0;
    for (let k = 0; k < n; k++) {
      const s = bildeKeimzelle(genom, z, { elternteil: 'vater', parameter: { ...VERERBUNGS_PARAMETER, mutationsrate: 0 } }).keimzelle.autosomen[2]!;
      const gekoppelt = (s.GLAND!.id === 'G+') === (s.AGGR!.id === 's3');
      if (!gekoppelt) rekombinant++;
    }
    const abstand = GEN_KATALOG.nachId.AGGR!.position - GEN_KATALOG.nachId.GLAND!.position;
    expect(Math.abs(rekombinant / n - haldane(abstand))).toBeLessThan(0.01);
    expect(rekombinant / n).toBeLessThan(0.06);
  });
});

describe('Geschlecht und Z-Kopplung', () => {
  it('Schillern (Z-gebunden): Die Mutter vererbt es nur an Söhne, der Vater an alle', () => {
    const z = erzeugeZufall(105);
    // Schillernde Mutter (ZW, hemizygot opal) × matter Vater
    const kinderA = Array.from({ length: 400 }, () =>
      erzeugeNachkomme(tier('weiblich', { IRI: ['opal'] }), tier('maennlich', { IRI: ['matt', 'matt'] }), z, OHNE_MUTATION));
    for (const k of kinderA) {
      const schillern = berechneAussehen(k.genom).schillern;
      if (genetischesGeschlecht(k.genom) === 'ZW') expect(schillern).toBe(0);
      else expect(schillern).toBeCloseTo(0.16, 3);
    }
    // Schillernder Vater (opal/opal) × matte Mutter
    const kinderB = Array.from({ length: 400 }, () =>
      erzeugeNachkomme(tier('weiblich', { IRI: ['matt'] }), tier('maennlich', { IRI: ['opal', 'opal'] }), z, OHNE_MUTATION));
    for (const k of kinderB) {
      const schillern = berechneAussehen(k.genom).schillern;
      expect(schillern).toBeCloseTo(genetischesGeschlecht(k.genom) === 'ZW' ? 0.32 : 0.16, 3);
    }
    expect(anteil(kinderA, (k) => k.geschlecht === 'weiblich')).toBeGreaterThan(0.4);
    expect(anteil(kinderA, (k) => k.geschlecht === 'weiblich')).toBeLessThan(0.6);
  });

  it('Temperatur-Umkehr: hohe Bruttemperatur macht genetische ZZ zu Weibchen, ZW bleibt weiblich', () => {
    const z = erzeugeZufall(106);
    const zz = tier('maennlich').genom;
    const zw = tier('weiblich').genom;
    expect(umkehrWahrscheinlichkeit(30)).toBe(0);
    expect(umkehrWahrscheinlichkeit(34)).toBeCloseTo(0.5, 6);
    expect(umkehrWahrscheinlichkeit(37)).toBe(1);
    for (let i = 0; i < 200; i++) {
      expect(bestimmeGeschlecht(zz, 30, z)).toEqual({ geschlecht: 'maennlich', umgekehrt: false });
      expect(bestimmeGeschlecht(zz, 36, z)).toEqual({ geschlecht: 'weiblich', umgekehrt: true });
      expect(bestimmeGeschlecht(zw, 36, z)).toEqual({ geschlecht: 'weiblich', umgekehrt: false });
      expect(bestimmeGeschlecht(zw, 30, z)).toEqual({ geschlecht: 'weiblich', umgekehrt: false });
    }
    const mittel = Array.from({ length: 4000 }, () => bestimmeGeschlecht(zz, 34, z));
    const umgekehrt = anteil(mittel, (x) => x.umgekehrt);
    expect(umgekehrt).toBeGreaterThan(0.47);
    expect(umgekehrt).toBeLessThan(0.53);
  });

  it('Ein umgekehrtes ZZ-Weibchen gibt nur Z weiter: Nachwuchs mit ZZ-Männchen ist genetisch männlich', () => {
    const z = erzeugeZufall(107);
    const umgekehrteMutter = { ...tier('maennlich', { IRI: ['opal', 'opal'] }), geschlecht: 'weiblich' as const, umgekehrt: true };
    const vater = tier('maennlich', { IRI: ['matt', 'matt'] });
    const kuehl = Array.from({ length: 300 }, () => erzeugeNachkomme(umgekehrteMutter, vater, z, { ...OHNE_MUTATION, bruttemperatur: 30 }));
    const heiss = Array.from({ length: 300 }, () => erzeugeNachkomme(umgekehrteMutter, vater, z, { ...OHNE_MUTATION, bruttemperatur: 36 }));
    for (const k of [...kuehl, ...heiss]) {
      expect(genetischesGeschlecht(k.genom)).toBe('ZZ');
      // Das Z-gebundene Schillern kommt über die Mutterlinie an alle Kinder.
      expect(genotypText(genotyp(k.genom, 'IRI'))).toBe('matt/opal');
    }
    expect(kuehl.every((k) => k.geschlecht === 'maennlich' && !k.umgekehrt)).toBe(true);
    expect(heiss.every((k) => k.geschlecht === 'weiblich' && k.umgekehrt)).toBe(true);
  });

  it('lehnt einen genetisch weiblichen Vater ab', () => {
    const z = erzeugeZufall(108);
    expect(() => verpaare(tier('weiblich').genom, tier('weiblich').genom, z)).toThrow(/ZZ/);
    expect(() => erzeugeNachkomme(tier('maennlich'), tier('maennlich'), z)).toThrow(/Weibchen/);
  });
});

describe('Epistasie', () => {
  it('w/w blendet Flügelform und Spannweite aus', () => {
    const a = tier('weiblich', { WING: ['w', 'w'], WSHAPE: ['sichel', 'sichel'], WSPAN: ['riesig', 'riesig'] });
    const b = tier('weiblich', { WING: ['w', 'w'], WSHAPE: ['segel', 'segel'], WSPAN: ['kurz', 'kurz'] });
    const pa = ausdruecken(a.genom);
    const pb = ausdruecken(b.genom);
    for (const feld of ['fluegel', 'fluegelFinger', 'fluegelHebung'] as const) expect(pa.aussehen[feld]).toBe(pb.aussehen[feld]);
    expect(pa.aussehen.fluegel).toBe(0);
    expect(pa.potenzial.wendigkeit).toBe(pb.potenzial.wendigkeit);
    expect(pa.potenzial.ausdauer).toBe(pb.potenzial.ausdauer);
    expect(pa.merkmale.WSHAPE).toEqual([]);
    // Mit Flügeln wären sie verschieden.
    const c = tier('weiblich', { WING: ['W', 'W'], WSHAPE: ['sichel', 'sichel'] });
    const d = tier('weiblich', { WING: ['W', 'W'], WSHAPE: ['segel', 'segel'] });
    expect(ausdruecken(c.genom).aussehen.fluegelFinger).not.toBe(ausdruecken(d.genom).aussehen.fluegelFinger);
  });

  it('Urschwinge: nur reinerbig mit Flügeln zwei Flügelpaare', () => {
    const paare = (wing: [string, string], form: [string, string]) => ausdruecken(tier('weiblich', { WING: wing, WSHAPE: form }).genom).aussehen.fluegelPaare;
    expect(paare(['W', 'W'], ['urschwinge', 'urschwinge'])).toBe(2);
    expect(paare(['W', 'W'], ['segel', 'urschwinge'])).toBe(1);
    expect(paare(['W', 'W'], ['sichel', 'sichel'])).toBe(1);
    expect(paare(['w', 'w'], ['urschwinge', 'urschwinge'])).toBe(1);
  });

  it('verdeckte Flügelgene werden weitervererbt und kehren durch Kreuzung zurück', () => {
    const z = erzeugeZufall(109);
    // Flügellose Mutter (Lindwurm-artig) mit verdeckten Sichelflügeln und riesiger Spannweite.
    const mutter = tier('weiblich', { WING: ['w', 'w'], WSHAPE: ['sichel', 'sichel'], WSPAN: ['riesig', 'riesig'] });
    const vater = tier('maennlich', { WING: ['W', 'W'], WSHAPE: ['segel', 'segel'], WSPAN: ['kurz', 'kurz'] });
    const f1 = Array.from({ length: 40 }, () => erzeugeNachkomme(mutter, vater, z, { ...OHNE_MUTATION, kindId: 'F1' }));
    for (const k of f1) {
      expect(genotypText(genotyp(k.genom, 'WSHAPE'))).toBe('segel/sichel');
      expect(allele(k.genom, 'WSPAN')[0]).toEqual({ id: 'riesig', herkunft: mutter.genom.autosomen[0]![0].WSPAN!.herkunft });
      // Stummelflügel mit der mittleren Spannweite aus verdecktem riesig und kurz.
      expect(berechneAussehen(k.genom).fluegel).toBeCloseTo(0.4 * (1.45 + 0.85) / 2, 3);
    }
    const weibchen = f1.find((k) => k.geschlecht === 'weiblich')!;
    const maennchen = f1.find((k) => k.geschlecht === 'maennlich')!;
    const f2 = Array.from({ length: 1500 }, () => ausdruecken(erzeugeNachkomme(weibchen, maennchen, z, OHNE_MUTATION).genom));
    const sichelMitFluegeln = anteil(f2, (p) => p.aussehen.fluegel > 0 && p.aussehen.fluegelFinger === 3);
    // F1-Stränge: w–sichel und W–segel. Sichelflügel mit Flügeln braucht mindestens eine
    // rekombinante W–sichel-Keimzelle: P = (2r − r²) / 4 mit r = Haldane(Abstand WING–WSHAPE).
    const r = haldane(GEN_KATALOG.nachId.WSHAPE!.position - GEN_KATALOG.nachId.WING!.position);
    expect(Math.abs(sichelMitFluegeln - (2 * r - r * r) / 4)).toBeLessThan(0.03);
    expect(sichelMitFluegeln).toBeGreaterThan(0.08);
  });
});

describe('Hybrid-Elemente', () => {
  it('Wind/Wasser × Wind/Wasser spaltet Wind : Blitz : Wasser = 1 : 2 : 1', () => {
    const mutter = tier('weiblich', { ELEM: ['wind', 'wasser'] });
    const vater = tier('maennlich', { ELEM: ['wind', 'wasser'] });
    expect(ausdruecken(mutter.genom).element).toMatchObject({ element: 'blitz', hybrid: true, fixiert: false });
    const z = erzeugeZufall(110);
    const n = 8000;
    const elemente = Array.from({ length: n }, () => ausdruecken(verpaare(mutter.genom, vater.genom, z, OHNE_MUTATION).genom).element.element);
    const h = haeufigkeiten(elemente, String);
    expect(h.wind! / n).toBeGreaterThan(0.23);
    expect(h.wind! / n).toBeLessThan(0.27);
    expect(h.blitz! / n).toBeGreaterThan(0.48);
    expect(h.blitz! / n).toBeLessThan(0.52);
    expect(h.wasser! / n).toBeGreaterThan(0.23);
    expect(h.wasser! / n).toBeLessThan(0.27);
  });

  it('eine seltene Mutation fixiert das Hybrid-Allel, das dann reinerbig züchtbar ist', () => {
    const z = erzeugeZufall(111);
    const mutter = tier('weiblich', { ELEM: ['feuer', 'erde'] });
    const vater = tier('maennlich', { ELEM: ['feuer', 'erde'] });
    // Standardrate: etwa 1 % je Keimzelle eines mischerbigen Trägers.
    const n = 6000;
    let fixierungen = 0;
    for (let i = 0; i < n; i++) {
      fixierungen += verpaare(mutter.genom, vater.genom, z).mutationen.filter((m) => m.hybridFixierung).length;
    }
    expect(fixierungen / (2 * n)).toBeGreaterThan(0.006);
    expect(fixierungen / (2 * n)).toBeLessThan(0.014);

    // Erzwungene Fixierung: beide Keimzellen tragen Magma.
    const k = erzeugeNachkomme(mutter, vater, z, { kindId: 'Glutherz', parameter: { hybridFixierungsrate: 1, mutationsrate: 0 } });
    expect(genotyp(k.genom, 'ELEM')).toEqual(['magma', 'magma']);
    expect(allele(k.genom, 'ELEM')[0]!.herkunft).toBe('mutation:Glutherz');
    expect(k.mutationen.filter((m) => m.hybridFixierung)).toHaveLength(2);
    const p = ausdruecken(k.genom);
    expect(p.element).toMatchObject({ element: 'magma', hybrid: true, fixiert: true, reinerbig: true });
    expect(p.besonderheiten.some((b) => b.locus === 'ELEM' && b.entstehung === 'hybrid')).toBe(true);

    // Reinerbig Magma × reinerbig Magma: keine Aufspaltung mehr.
    const m2 = tier('weiblich', { ELEM: ['magma', 'magma'] });
    const v2 = tier('maennlich', { ELEM: ['magma', 'magma'] });
    for (let i = 0; i < 200; i++) expect(ausdruecken(verpaare(m2.genom, v2.genom, z, OHNE_MUTATION).genom).element.element).toBe('magma');
    // Fixiertes Allel mit einem Grundelement prägt weiter Magma aus.
    expect(ausdruecken(tier('weiblich', { ELEM: ['magma', 'erde'] }).genom).element).toMatchObject({ element: 'magma', fixiert: true });
  });
});

describe('Mutationen', () => {
  it('sind selten und tragen ihre Herkunft', () => {
    const z = erzeugeZufall(112);
    const mutter = erzeugeGruender('glutdrache', z, { id: 'M', geschlecht: 'weiblich' });
    const vater = erzeugeGruender('glutdrache', z, { id: 'V', geschlecht: 'maennlich' });
    let ereignisse = 0;
    const n = 2000;
    for (let i = 0; i < n; i++) {
      const k = erzeugeNachkomme(mutter, vater, z, { kindId: `K${i}` });
      ereignisse += k.mutationen.length;
      for (const m of k.mutationen) {
        expect(m.von).not.toBe(m.zu);
        expect(GEN_KATALOG.allele[m.locus]![m.zu]).toBeDefined();
      }
    }
    // Erwartung: 2000 · 2 · 60 · 5e-5 ≈ 12
    expect(ereignisse).toBeGreaterThan(2);
    expect(ereignisse).toBeLessThan(30);

    const k = erzeugeNachkomme(mutter, vater, z, { kindId: 'Funke', parameter: { mutationsrate: 1 } });
    expect(k.mutationen.length).toBeGreaterThan(80);
    for (const m of k.mutationen) {
      const a = allele(k.genom, m.locus)[m.elternteil === 'mutter' ? 0 : 1];
      if (a) expect(a.herkunft).toBe('mutation:Funke');
    }
  });

  it('kleine Mutationen bleiben in der Allel-Familie (keine Sprünge zwischen Arten-Leibformen)', () => {
    const z = erzeugeZufall(114);
    const mutter = tier('weiblich');
    const vater = tier('maennlich');
    let geprueft = 0;
    for (let i = 0; i < 30; i++) {
      const { mutationen } = verpaare(mutter.genom, vater.genom, z, { parameter: { mutationsrate: 1, anteilBesondereMutation: 0 } });
      for (const m of mutationen) {
        if (m.locus !== 'BODY' && m.locus !== 'HUE' && m.locus !== 'HEAD') continue;
        const familie = (id: string) => GEN_KATALOG.allele[m.locus]![id]!.familie;
        expect(familie(m.zu)).toBe(familie(m.von));
        geprueft++;
      }
    }
    expect(geprueft).toBeGreaterThan(20);
    // Hybrid-Allele mutieren zu einem ihrer Grundelemente zurück.
    const magma = tier('maennlich', { ELEM: ['magma', 'magma'] });
    for (let i = 0; i < 20; i++) {
      const elem = verpaare(tier('weiblich', { ELEM: ['magma', 'magma'] }).genom, magma.genom, z, { parameter: { mutationsrate: 1 } })
        .mutationen.filter((m) => m.locus === 'ELEM');
      for (const m of elem) expect(['feuer', 'erde']).toContain(m.zu);
    }
  });

  it('Umweltfaktor erhöht die Mutationsrate', () => {
    const z = erzeugeZufall(113);
    const mutter = tier('weiblich');
    const vater = tier('maennlich');
    const zaehle = (faktor: number) => {
      let s = 0;
      for (let i = 0; i < 2000; i++) s += verpaare(mutter.genom, vater.genom, z, { mutationsFaktor: faktor }).mutationen.length;
      return s;
    };
    expect(zaehle(20)).toBeGreaterThan(zaehle(1) * 5);
  });
});

describe('Determinismus', () => {
  it('gleicher Seed → gleiches Ergebnis, anderer Seed → anderes', () => {
    const lauf = (seed: number) => {
      const z = erzeugeZufall(seed);
      const m = erzeugeGruender('wyvern', z, { id: 'M', geschlecht: 'weiblich' });
      const v = erzeugeGruender('glutdrache', z, { id: 'V', geschlecht: 'maennlich' });
      const kinder = Array.from({ length: 5 }, (_, i) => erzeugeNachkomme(m, v, z, { kindId: `K${i}`, bruttemperatur: 33 }));
      return { m, v, kinder, phaenotypen: kinder.map((k) => ausdruecken(k.genom, { musterSeed: k.musterSeed })) };
    };
    expect(lauf(42)).toEqual(lauf(42));
    expect(lauf(42)).not.toEqual(lauf(43));
  });

  it('Eigenschaft: Kinder erben jedes Allel von einem Elternteil und haben ein gültiges Genom', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 2 ** 31 - 1 }), fc.boolean(), (seed, temperaturHoch) => {
      const z = erzeugeZufall(seed);
      const arten = ['glutdrache', 'wyvern', 'funkendrache', 'lindwurm', 'himmelsdrache'] as const;
      const m = erzeugeGruender(z.auswahl(arten), z, { id: 'M', geschlecht: 'weiblich' });
      const v = erzeugeGruender(z.auswahl(arten), z, { id: 'V', geschlecht: 'maennlich' });
      const k = erzeugeNachkomme(m, v, z, { ...OHNE_MUTATION, bruttemperatur: temperaturHoch ? 36 : 30 });
      expect(pruefeGenom(k.genom)).toEqual([]);
      for (const locus of GEN_KATALOG.loci) {
        const kind = allele(k.genom, locus.id);
        const vonMutter = allele(m.genom, locus.id).map((a) => a.id);
        const vomVater = allele(v.genom, locus.id).map((a) => a.id);
        const vaeterlich = kind[kind.length - 1]!;
        expect(vomVater).toContain(vaeterlich.id);
        if (kind.length === 2) expect(vonMutter).toContain(kind[0]!.id);
        else expect(locus.chromosom).toBe('Z');
      }
      expect(k.geschlecht === 'weiblich').toBe(genetischesGeschlecht(k.genom) === 'ZW' || k.umgekehrt);
    }), { numRuns: 40 });
  });
});
