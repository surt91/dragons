import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  ARTEN, ATTRIBUTE, type ArtId, type Aussehen, EXPRESSIONS_PARAMETER, type Hsl, type Individuum, REFERENZ_AUSSEHEN,
  ausdruecken, berechneAnlagen, berechneAussehen, berechnePotenzial, erzeugeGruender, erzeugeNachkomme,
  erzeugeReferenztier, erzeugeZufall, genotyp, kreismittel, strangSummen, werteLociAus,
} from '../src/index.ts';
import { OHNE_MUTATION, anteil, tier } from './hilfen.ts';

const ARTEN_IDS = Object.keys(ARTEN) as ArtId[];

function median(werte: readonly number[]): number {
  const s = [...werte].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

function farbabstand(a: Hsl, b: Hsl): number {
  const dh = Math.abs(((a.h - b.h + 540) % 360) - 180);
  return Math.max(dh / 360, Math.abs(a.s - b.s), Math.abs(a.l - b.l));
}

describe('Referenz-Aussehen der Arten', () => {
  it.each(ARTEN_IDS)('typischer Vertreter: %s entspricht REFERENZ_AUSSEHEN', (art) => {
    const ich = berechneAussehen(erzeugeReferenztier(art).genom);
    const ref = REFERENZ_AUSSEHEN[art];
    for (const [feld, soll] of Object.entries(ref) as [keyof Aussehen, Aussehen[keyof Aussehen]][]) {
      const ist = ich[feld];
      if (typeof soll === 'number') expect(ist as number, feld).toBeCloseTo(soll, 1);
      else if (typeof soll === 'string' || typeof soll === 'boolean') expect(ist, feld).toBe(soll);
      else if (feld === 'muster') {
        const m = ist as Aussehen['muster'];
        expect(m.typ).toBe(ref.muster.typ);
        expect(m.kontrast).toBeCloseTo(ref.muster.kontrast, 3);
        expect(m.groesse).toBeCloseTo(ref.muster.groesse, 3);
        expect(farbabstand(m.farbe, ref.muster.farbe)).toBeLessThan(0.01);
      } else if (soll && typeof soll === 'object') expect(farbabstand(ist as Hsl, soll as Hsl), feld).toBeLessThan(0.01);
    }
  });

  it.each(ARTEN_IDS)('Gründer mit natürlicher Variation liegen nahe am Referenz-Aussehen: %s', (art) => {
    const z = erzeugeZufall(300 + ARTEN_IDS.indexOf(art));
    const ref = REFERENZ_AUSSEHEN[art];
    const alle = Array.from({ length: 80 }, (_, i) => berechneAussehen(erzeugeGruender(art, z, { id: `${art}-${i}` }).genom));
    for (const [feld, soll] of Object.entries(ref)) {
      const werte = alle.map((a) => (a as unknown as Record<string, unknown>)[feld]);
      if (typeof soll === 'number') {
        const m = median(werte as number[]);
        if (Number.isInteger(soll) && ['kamm', 'wangenStacheln', 'fluegelFinger'].includes(feld)) expect(Math.abs(m - soll), feld).toBeLessThanOrEqual(1);
        else if (Math.abs(soll) >= 1) expect(Math.abs(m - soll) / Math.abs(soll), feld).toBeLessThan(0.06);
        else expect(Math.abs(m - soll), feld).toBeLessThan(0.08);
      } else if (typeof soll === 'string' || typeof soll === 'boolean') {
        expect(anteil(werte, (w) => w === soll), feld).toBeGreaterThanOrEqual(0.8);
      }
    }
    expect(anteil(alle, (a) => a.muster.typ === ref.muster.typ)).toBeGreaterThanOrEqual(0.75);
    expect(Math.abs(((kreismittel(alle.map((a) => a.farbe.h)) - ref.farbe.h + 540) % 360) - 180)).toBeLessThan(10);
    // Natürliche Variation: nicht alle Gründer sehen gleich aus.
    expect(new Set(alle.map((a) => a.rumpfLaenge)).size).toBeGreaterThan(3);
    expect(new Set(alle.map((a) => a.farbe.h)).size).toBeGreaterThan(1);
  });

  it('Bauplan folgt Gliedmaßen und Leibform', () => {
    expect(ausdruecken(erzeugeReferenztier('glutdrache').genom).bauplan).toBe('vierbeiner');
    expect(ausdruecken(erzeugeReferenztier('wyvern').genom).bauplan).toBe('wyvern');
    expect(ausdruecken(erzeugeReferenztier('lindwurm').genom).bauplan).toBe('wurm');
    expect(ausdruecken(erzeugeReferenztier('himmelsdrache').genom).bauplan).toBe('himmel');
    // Mischerbige Schwebe-Leibform reicht nicht zum Schweben.
    expect(ausdruecken(tier('weiblich', { BODY: ['himmel', 'funken'] }).genom).bauplan).toBe('vierbeiner');
  });
});

describe('Schwanzrollung', () => {
  it('kommt aus der Leibform: Wyvern stark eingerollt, Glutdrache kaum, Mischlinge dazwischen', () => {
    const rollung = (allele: readonly string[]) => berechneAussehen(tier('weiblich', { BODY: allele }).genom).schwanzRollung;
    expect(rollung(['wyvern', 'wyvern'])).toBeCloseTo(REFERENZ_AUSSEHEN.wyvern.schwanzRollung, 3);
    expect(rollung(['glut', 'glut'])).toBeCloseTo(REFERENZ_AUSSEHEN.glutdrache.schwanzRollung, 3);
    const misch = rollung(['glut', 'wyvern']);
    expect(misch).toBeGreaterThan(REFERENZ_AUSSEHEN.glutdrache.schwanzRollung);
    expect(misch).toBeLessThan(REFERENZ_AUSSEHEN.wyvern.schwanzRollung);
    expect(misch).toBeCloseTo((REFERENZ_AUSSEHEN.glutdrache.schwanzRollung + REFERENZ_AUSSEHEN.wyvern.schwanzRollung) / 2, 3);
    // gestreckte und gedrungene Varianten ändern nur Längen, nicht die Rollung
    expect(rollung(['wyvern-gestreckt', 'wyvern-gedrungen'])).toBeCloseTo(REFERENZ_AUSSEHEN.wyvern.schwanzRollung, 3);
  });

  it('liegt immer zwischen 0 und 1', () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 10_000 }), (seed) => {
      const z = erzeugeZufall(seed);
      const a = berechneAussehen(erzeugeNachkomme(
        erzeugeGruender('wyvern', z, { id: `w${seed}`, geschlecht: 'weiblich' }),
        erzeugeGruender('lindwurm', z, { id: `l${seed}`, geschlecht: 'maennlich' }),
        z,
      ).genom);
      expect(a.schwanzRollung).toBeGreaterThanOrEqual(0);
      expect(a.schwanzRollung).toBeLessThanOrEqual(1);
    }), { numRuns: 25 });
  });
});

describe('Farbe', () => {
  it('Rot × Blau → Violett (Mittel auf dem Farbkreis)', () => {
    const h = berechneAussehen(tier('weiblich', { HUE: ['glutrot', 'himmelblau'] }).genom).farbe.h;
    expect(h).toBeGreaterThan(270);
    expect(h).toBeLessThan(300);
  });

  it('Albino (a/a) verdeckt alle Farbgene, rote Augen', () => {
    const a = berechneAussehen(tier('weiblich', { ALB: ['a', 'a'], MEL: ['melano', 'melano'] }).genom);
    const b = berechneAussehen(tier('weiblich', { ALB: ['a', 'a'], HUE: ['tuerkis', 'tuerkis'] }).genom);
    expect(a.farbe).toEqual(b.farbe);
    expect(a.farbe.s).toBeLessThan(0.1);
    expect(a.farbe.l).toBeGreaterThan(0.85);
    expect(a.auge.h).toBe(350);
    const traeger = ausdruecken(tier('weiblich', { ALB: ['A', 'a'] }).genom);
    expect(traeger.merkmale.ALB).toEqual(['A']);
  });

  it('Melanismus ist dominant', () => {
    const normal = berechneAussehen(tier('weiblich').genom).farbe.l;
    const melano = berechneAussehen(tier('weiblich', { MEL: ['melano', 'normal'] }).genom).farbe.l;
    expect(melano).toBeCloseTo(normal - 0.2, 3);
  });
});

describe('Potenzial', () => {
  it('Art-Basiswerte liegen meist zwischen 20 und 60, Spitzenlinien erreichen 90+', () => {
    for (const art of ARTEN_IDS) {
      const p = berechnePotenzial(erzeugeReferenztier(art).genom);
      const koerper = ATTRIBUTE.filter((a) => a.gruppe === 'koerper').map((a) => p[a.id]);
      expect(Math.min(...koerper), art).toBeGreaterThanOrEqual(15);
      expect(Math.max(...koerper), art).toBeLessThanOrEqual(70);
    }
    const spitze = tier('maennlich', { STR: ['h5', 'h5'], MUSK: ['m++', 'm++'], STOFF: ['m++', 'm++'] });
    expect(berechnePotenzial(spitze.genom).staerke).toBeGreaterThanOrEqual(90);
  });

  it('Pleiotropie: breiter Brustkorb gibt Odem, kostet Wendigkeit; großes Gehirn kostet Fruchtbarkeit', () => {
    const normal = berechnePotenzial(tier('weiblich', { THORAX: ['normal', 'normal'], HIRN: ['normal', 'normal'] }).genom);
    const breit = berechnePotenzial(tier('weiblich', { THORAX: ['breit', 'breit'], HIRN: ['normal', 'normal'] }).genom);
    expect(breit.odemKraft).toBeGreaterThan(normal.odemKraft);
    expect(breit.odemReichweite).toBeGreaterThan(normal.odemReichweite);
    expect(breit.wendigkeit).toBeLessThan(normal.wendigkeit);
    const hirn = berechnePotenzial(tier('weiblich', { THORAX: ['normal', 'normal'], HIRN: ['gross', 'gross'] }).genom);
    expect(hirn.intelligenz).toBeGreaterThan(normal.intelligenz);
    expect(hirn.fruchtbarkeit).toBeLessThan(normal.fruchtbarkeit);
  });

  it('Polygene Merkmale als Summe je Strang', () => {
    const t = tier('maennlich', { STR: ['h1', 'h4'], MUSK: ['m0', 'm+'], STOFF: ['m-', 'm0'] });
    expect(strangSummen(t.genom, 'staerke')).toEqual({ mutter: 7 - 3, vater: 28 + 3 });
    // Z-gebunden, hemizygot: das eine Allel zählt doppelt
    const w = tier('weiblich', { CARE: ['s3'] });
    expect(strangSummen(w.genom, 'brutpflege')).toEqual({ mutter: 0, vater: 72 });
  });

  it('Eigenschaft: alle Potenziale liegen ganzzahlig in 0–100, das Aussehen ist endlich', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 2 ** 31 - 1 }), (seed) => {
      const z = erzeugeZufall(seed);
      const m = erzeugeGruender(z.auswahl(ARTEN_IDS), z, { id: 'M', geschlecht: 'weiblich' });
      const v = erzeugeGruender(z.auswahl(ARTEN_IDS), z, { id: 'V', geschlecht: 'maennlich' });
      const k = erzeugeNachkomme(m, v, z, { parameter: { mutationsrate: 0.01 } });
      const p = ausdruecken(k.genom, { musterSeed: k.musterSeed });
      for (const w of Object.values(p.potenzial)) {
        expect(Number.isInteger(w)).toBe(true);
        expect(w).toBeGreaterThanOrEqual(0);
        expect(w).toBeLessThanOrEqual(100);
      }
      for (const w of Object.values(p.aussehen)) if (typeof w === 'number') expect(Number.isFinite(w)).toBe(true);
      expect(p.zucht.schlupfchance).toBeGreaterThan(0);
      expect(p.zucht.schlupfchance).toBeLessThan(1);
    }), { numRuns: 60 });
  });
});

describe('Erbkrankheiten', () => {
  it('Glutlosigkeit (rezessiv): kein Odem; mischerbig nur Träger', () => {
    const krank = ausdruecken(tier('weiblich', { GLAND: ['g', 'g'] }).genom);
    expect(krank.erkrankungen.map((e) => e.id)).toContain('glutlosigkeit');
    expect(krank.potenzial.odemKraft).toBe(0);
    expect(krank.potenzial.odemReichweite).toBe(0);
    const traeger = ausdruecken(tier('weiblich', { GLAND: ['G', 'g'] }).genom);
    expect(traeger.traeger).toContain('glutlosigkeit');
    expect(traeger.potenzial.odemKraft).toBeGreaterThan(30);
  });

  it('Kümmerwuchs verkleinert, brüchiges Horn ist intermediär, Schuppenfäule kostet Glanz', () => {
    const normal = ausdruecken(tier('weiblich').genom);
    const kuemmer = ausdruecken(tier('weiblich', { MASS: ['kuemmer', 'kuemmer'] }).genom);
    expect(kuemmer.aussehen.rumpfLaenge).toBeCloseTo(normal.aussehen.rumpfLaenge * 0.75, 0);
    expect(kuemmer.potenzial.masse).toBeLessThan(normal.potenzial.masse - 20);
    expect(ausdruecken(tier('weiblich', { MASS: ['kuemmer', 'h2'] }).genom).aussehen.rumpfLaenge).toBe(normal.aussehen.rumpfLaenge);

    const horn = (g: string[]) => ausdruecken(tier('weiblich', { HBRUCH: g }).genom);
    expect(horn(['H', 'b']).erkrankungen).toEqual([{ id: 'bruechigesHorn', schwere: 0.5 }]);
    expect(horn(['b', 'b']).potenzial.symmetrie).toBeLessThan(horn(['H', 'b']).potenzial.symmetrie);
    expect(horn(['b', 'b']).aussehen.hornLaenge).toBeLessThan(normal.aussehen.hornLaenge);

    const faeule = ausdruecken(tier('weiblich', { SCHUP: ['faeule', 'faeule'] }).genom);
    expect(faeule.potenzial.glanz).toBeLessThanOrEqual(65);
    expect(faeule.potenzial.panzerung).toBeLessThan(normal.potenzial.panzerung);
  });

  it('Flügelkrümmung ist bei Flügellosen verdeckt und wird von der Spannweite moduliert', () => {
    const mitFluegeln = (spann: string) => ausdruecken(tier('weiblich', { WKRUEM: ['k', 'k'], WSPAN: [spann, spann] }).genom);
    expect(mitFluegeln('kurz').erkrankungen[0]!.id).toBe('fluegelkruemmung');
    expect(mitFluegeln('riesig').erkrankungen[0]!.schwere).toBeGreaterThan(mitFluegeln('kurz').erkrankungen[0]!.schwere);
    const ohne = ausdruecken(tier('weiblich', { WKRUEM: ['k', 'k'], WING: ['w', 'w'] }).genom);
    expect(ohne.erkrankungen).toEqual([]);
    expect(ohne.traeger).toContain('fluegelkruemmung');
  });
});

describe('Inzucht, Last-Loci und Heterosis', () => {
  it('Wildtiere tragen Last-Loci meist mischerbig', () => {
    const z = erzeugeZufall(401);
    let mischerbig = 0;
    let reinerbig = 0;
    for (let i = 0; i < 300; i++) {
      const t = erzeugeGruender('glutdrache', z, { id: `W${i}` });
      for (let nr = 1; nr <= 10; nr++) {
        const g = genotyp(t.genom, `LAST${nr}`);
        if (g.length === 2 && g[0] !== g[1]) mischerbig++;
        else if (g.every((a) => a === 'l')) reinerbig++;
      }
    }
    expect(mischerbig).toBeGreaterThan(5 * reinerbig);
  });

  it('Last-Loci wirken bei Inzucht statistisch stärker', () => {
    const z = erzeugeZufall(402);
    const ausgezuechtet: number[][] = [];
    const ingezuechtet: number[][] = [];
    const messe = (k: Individuum) => {
      const p = ausdruecken(k.genom);
      return [p.lastLoci.length, p.potenzial.symmetrie, p.potenzial.konstitution, p.zucht.schlupfchance];
    };
    const geschwister = (m: Individuum, v: Individuum, geschlecht: 'weiblich' | 'maennlich') => {
      for (;;) {
        const k = erzeugeNachkomme(m, v, z, OHNE_MUTATION);
        if (k.geschlecht === geschlecht) return k;
      }
    };
    for (let i = 0; i < 250; i++) {
      const a = erzeugeGruender('glutdrache', z, { id: `A${i}`, geschlecht: 'weiblich' });
      const b = erzeugeGruender('glutdrache', z, { id: `B${i}`, geschlecht: 'maennlich' });
      const c = erzeugeGruender('glutdrache', z, { id: `C${i}`, geschlecht: 'weiblich' });
      const d = erzeugeGruender('glutdrache', z, { id: `D${i}`, geschlecht: 'maennlich' });
      // Ausgezüchtet: Kind zweier nicht verwandter F1 (F = 0)
      const f1a = geschwister(a, b, 'weiblich');
      const f1b = geschwister(c, d, 'maennlich');
      ausgezuechtet.push(messe(erzeugeNachkomme(f1a, f1b, z, OHNE_MUTATION)));
      // Ingezüchtet: Kind zweier Vollgeschwister (F = 0,25)
      const s2 = geschwister(a, b, 'maennlich');
      ingezuechtet.push(messe(erzeugeNachkomme(f1a, s2, z, OHNE_MUTATION)));
    }
    const mittel = (daten: number[][], i: number) => daten.reduce((s, x) => s + x[i]!, 0) / daten.length;
    expect(mittel(ingezuechtet, 0)).toBeGreaterThan(1.5 * mittel(ausgezuechtet, 0));
    expect(mittel(ingezuechtet, 1)).toBeLessThan(mittel(ausgezuechtet, 1));
    expect(mittel(ingezuechtet, 2)).toBeLessThan(mittel(ausgezuechtet, 2));
    expect(mittel(ingezuechtet, 3)).toBeLessThan(mittel(ausgezuechtet, 3));
  });

  it('Heterosis: F1 weit entfernter Linien profitieren – nur bei Konstitution, Fruchtbarkeit und Schlupfchance', () => {
    const z = erzeugeZufall(403);
    const m = erzeugeGruender('glutdrache', z, { id: 'M', geschlecht: 'weiblich' });
    const v = erzeugeGruender('wyvern', z, { id: 'V', geschlecht: 'maennlich' });
    const staerken: number[] = [];
    for (let i = 0; i < 40; i++) {
      const k = erzeugeNachkomme(m, v, z);
      const ausdruck = werteLociAus(k.genom);
      const mit = berechneAnlagen(ausdruck);
      const ohne = berechneAnlagen(ausdruck, { ...EXPRESSIONS_PARAMETER, heterosisBonus: { konstitution: 0, fruchtbarkeit: 0, schlupfchance: 0 } });
      staerken.push(mit.heterosis);
      for (const a of ATTRIBUTE) {
        if (a.id === 'konstitution' || a.id === 'fruchtbarkeit') {
          expect(mit.potenzial[a.id]).toBeGreaterThanOrEqual(ohne.potenzial[a.id]);
          if (mit.heterosis > 0.3) expect(mit.potenzial[a.id]).toBeGreaterThan(ohne.potenzial[a.id]);
        } else expect(mit.potenzial[a.id], a.id).toBe(ohne.potenzial[a.id]);
      }
      if (mit.heterosis > 0) expect(mit.schlupfchance).toBeGreaterThan(ohne.schlupfchance);
    }
    expect(staerken.reduce((s, x) => s + x, 0) / staerken.length).toBeGreaterThan(0.7);
    // Innerhalb einer Art kaum Heterosis.
    const reinrassig = Array.from({ length: 50 }, (_, i) =>
      ausdruecken(erzeugeGruender('glutdrache', z, { id: `G${i}` }).genom).heterosis);
    expect(reinrassig.reduce((s, x) => s + x, 0) / reinrassig.length).toBeLessThan(0.15);
  });
});

describe('Kopplung, Seltenheit und Besonderheiten', () => {
  it('Wilde Glutdrachen tragen Feuerdrüse und Jähzorn meist auf demselben Strang', () => {
    const z = erzeugeZufall(501);
    let mitDruese = 0;
    let mitDrueseUndJaehzorn = 0;
    for (let i = 0; i < 300; i++) {
      const t = erzeugeGruender('glutdrache', z, { id: `G${i}` });
      for (const [mutter, vater] of [t.genom.autosomen[2]!]) {
        for (const s of [mutter, vater]) {
          if (s.GLAND!.id !== 'G+') continue;
          mitDruese++;
          if (s.AGGR!.id === 's3') mitDrueseUndJaehzorn++;
        }
      }
    }
    expect(mitDrueseUndJaehzorn / mitDruese).toBeGreaterThan(0.8);
  });

  it('seltene Merkmale erhöhen die Seltenheit; Mutationen werden als Besonderheit erkannt', () => {
    const normal = ausdruecken(tier('weiblich').genom);
    const albino = ausdruecken(tier('weiblich', { ALB: ['a', 'a'] }).genom);
    expect(albino.potenzial.seltenheit).toBeGreaterThan(normal.potenzial.seltenheit);
    const kristall = ausdruecken(tier('weiblich', { SCHUP: ['kristall', 'normal'] }).genom);
    expect(kristall.potenzial.seltenheit).toBeGreaterThanOrEqual(40);
    expect(kristall.besonderheiten).toContainEqual(expect.objectContaining({ locus: 'SCHUP', allel: 'kristall', entstehung: 'mutation', ausgepraegt: true }));
    expect(kristall.aussehen.schillern).toBeGreaterThan(normal.aussehen.schillern);
    const atavismus = ausdruecken(tier('weiblich', { WSHAPE: ['urschwinge', 'segel'] }).genom);
    expect(atavismus.besonderheiten).toContainEqual(expect.objectContaining({ allel: 'urschwinge', entstehung: 'atavismus', ausgepraegt: false }));
  });

  it('Eierzahl je Gelege folgt der Art (Glutdrache 1–2, Funkendrache 3–5)', () => {
    expect(ausdruecken(erzeugeReferenztier('glutdrache').genom).zucht.eierProGelege).toEqual({ min: 1, max: 2 });
    const funke = ausdruecken(tier('weiblich', { CLUTCH: ['s2', 's3'] }, 'funkendrache').genom);
    expect(funke.zucht.eierProGelege).toEqual({ min: 3, max: 5 });
  });
});
