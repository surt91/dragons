/**
 * Gründung (ADR 0031): Kostenfunktion der Gründerwerkstatt, Grenzen je Voreinstellung, Sandbox, Gründungsmarkt,
 * Gründungsurkunde und der Spielstart über die drei Wege.
 */
import { describe, expect, it } from 'vitest';
import {
  GEN_KATALOG, GRUENDUNGSMARKT, GRUENDUNG_GRUENDE, GRUENDUNG_JE_GRAD, IDEALSTANDARD, SCHWIERIGKEIT_REIHENFOLGE, SPIEL_ARTEN, WAPPEN_VORGABE,
  WERKSTATT_KOSTEN, type GruenderEntwurf, type GruenderPaar, type SpielArt, allelKosten, deserialisiere, dominanzRang, entwurfGenotyp, erzeugeZufall,
  genotyp, gruenderNamenVorschlag, gruendungsArten, gruendungsmarkt, gruendungsPunkte, istWaehlbar, neuGewuerfelt, neuesSpiel, pruefeGruenderpaar, pruefeMarktwahl, pruefeNeuesSpiel,
  pruefeUrkunde, pruefeVerpaarung, punktestand, serialisiere, setzeEntwurfGen, stallDrachen, urkundeVon, wandstuecke, werkstattGene, wildFrequenzen,
  wildtypEntwurf, zufallsPaar,
} from '../../src/index.ts';

import { begrenzteMap } from '../../src/spiel/grundlagen.ts';

const SEEDS = [1, 2, 3, 7, 42];
const wildPaar = (art: SpielArt): GruenderPaar => [wildtypEntwurf(art, 'weiblich', 1), wildtypEntwurf(art, 'maennlich', 2)];

/** Ein Gen eines Entwurfs setzen (beide Kopien bzw. die eine eines Weibchens an Z-Genen). */
function mit(e: GruenderEntwurf, locus: string, allel: string, kopien: 1 | 2 = 2): GruenderEntwurf {
  const g = [...entwurfGenotyp(e, locus)];
  for (let i = 0; i < Math.min(kopien, g.length); i++) g[i] = allel;
  return setzeEntwurfGen(e, locus, g);
}

describe('Kostenfunktion der Gründerwerkstatt', () => {
  it('der Wildtyp jeder Art kostet nichts; das häufigste Allel jedes Gens kostet 0', () => {
    for (const art of SPIEL_ARTEN) {
      expect(punktestand(wildPaar(art)).summe, art).toBe(0);
      for (const locus of GEN_KATALOG.loci) {
        const f = wildFrequenzen(art, locus);
        const haeufigstes = Object.entries(f).sort((a, b) => b[1] - a[1])[0]![0];
        expect(allelKosten(art, locus.id, haeufigstes), `${art} ${locus.id}`).toBe(0);
      }
    }
  });

  it('seltener kostet mehr (Merkmale ohne Ideal); Allele, die die Art nicht trägt, sind nicht wählbar', () => {
    for (const art of SPIEL_ARTEN) {
      for (const gen of werkstattGene(art, 'sandbox')) {
        const locus = GEN_KATALOG.nachId[gen.locus]!;
        const f = wildFrequenzen(art, locus);
        const merkmale = gen.allele.filter((a) => a.kostenart === 'merkmal' && !a.ideal);
        for (const a of merkmale) for (const b of merkmale) {
          if (f[a.id]! < f[b.id]!) expect(a.kosten, `${art} ${gen.locus} ${a.id} gegen ${b.id}`).toBeGreaterThanOrEqual(b.kosten);
        }
      }
      for (const locus of GEN_KATALOG.loci) {
        for (const a of locus.allele) {
          if (!(a.id in wildFrequenzen(art, locus))) expect(istWaehlbar(art, locus.id, a.id, 'sandbox'), `${art} ${locus.id} ${a.id}`).toBe(false);
        }
      }
    }
  });

  it('reinerbig kostet doppelt so viel wie mischerbig; Ideal-Allele tragen einen Zuschlag', () => {
    const art = 'funkendrache';
    for (const [locus, allel] of Object.entries(IDEALSTANDARD[art].ideal)) {
      const w = wildtypEntwurf(art, 'maennlich', 0);
      const misch = punktestand([mit(w, locus, allel, 1)]).summe;
      const rein = punktestand([mit(w, locus, allel, 2)]).summe;
      expect(rein, locus).toBe(2 * misch);
      const f = wildFrequenzen(art, GEN_KATALOG.nachId[locus]!);
      const max = Math.max(...Object.values(f));
      expect(misch, locus).toBe(Math.round(WERKSTATT_KOSTEN.seltenheit * Math.log2(max / f[allel]!)) + WERKSTATT_KOSTEN.ideal);
    }
  });

  it('Leistungsstufen: jeder Schritt über dem Wildtyp kostet mehr (quadratisch), darunter gibt es Punkte zurück', () => {
    for (const art of SPIEL_ARTEN) {
      for (const gen of werkstattGene(art, 'ausgewogen').filter((g) => g.allele.some((a) => a.kostenart === 'stufe'))) {
        const stufen = gen.allele.filter((a) => a.kostenart === 'stufe');
        const wert = (id: string) => GEN_KATALOG.allele[gen.locus]![id]!.wert!;
        const wild = stufen.find((a) => a.wild)!;
        for (const a of stufen) {
          const d = wert(a.id) - wert(wild.id);
          expect(a.kosten, `${art} ${gen.locus} ${a.id}`).toBe(d > 0 ? WERKSTATT_KOSTEN.leistungJeStufe * d * d : -WERKSTATT_KOSTEN.rueckgabeJeStufe * -d);
        }
      }
    }
  });

  it('Erbkrankheiten und Lasten geben Punkte zurück, gedeckelt je Paar', () => {
    let [w, m] = wildPaar('funkendrache');
    for (const locus of GEN_KATALOG.loci.filter((l) => l.last)) {
      w = mit(w, locus.id, locus.last!.allel, 1);
      m = mit(m, locus.id, locus.last!.allel, 1);
    }
    w = mit(w, 'WKRUEM', 'k', 1);
    const p = punktestand([w, m]);
    expect(p.rueckgabeRoh).toBeGreaterThan(WERKSTATT_KOSTEN.rueckgabeHoechstens);
    expect(p.rueckgabe).toBe(WERKSTATT_KOSTEN.rueckgabeHoechstens);
    expect(p.summe).toBe(-WERKSTATT_KOSTEN.rueckgabeHoechstens);
  });
});

describe('Gene der Werkstatt', () => {
  it('Last-Gene stehen in jeder Voreinstellung zur Wahl, mit Wildtyp und Last-Allel und ihrer Wirkung', () => {
    const lasten = GEN_KATALOG.loci.filter((l) => l.last);
    for (const g of SCHWIERIGKEIT_REIHENFOLGE) {
      for (const art of gruendungsArten(g)) {
        const gene = werkstattGene(art, g);
        for (const locus of lasten) {
          const gen = gene.find((x) => x.locus === locus.id);
          expect(gen, `${g} ${art} ${locus.id}`).toBeDefined();
          expect(gen!.allele.map((a) => a.id)).toContain(locus.last!.allel);
          expect(gen!.last).toEqual(locus.last!.wirkung);
          expect(gen!.erbweise).toEqual({ art: 'dominanz', raenge: [['+'], ['l']] });
        }
      }
    }
  });

  it('die Erbweise folgt dem Gen-Katalog: Rangfolge nur über die wählbaren Allele, Stufen mit ihrer Wirkung', () => {
    for (const art of SPIEL_ARTEN) {
      for (const gen of werkstattGene(art, 'sandbox')) {
        const locus = GEN_KATALOG.nachId[gen.locus]!;
        const e = gen.erbweise;
        switch (e.art) {
          case 'dominanz': {
            expect(locus.art).toBe('mendel');
            expect(e.raenge.flat().sort()).toEqual(gen.allele.map((a) => a.id).sort());
            for (let i = 1; i < e.raenge.length; i++) expect(dominanzRang(locus, e.raenge[i - 1]![0]!)).toBeGreaterThan(dominanzRang(locus, e.raenge[i]![0]!));
            break;
          }
          case 'intermediaer': expect(['mendel', 'parameter']).toContain(locus.art); break;
          case 'kodominant': expect(locus.art).toBe('element'); break;
          case 'additiv': expect(e.jeStufe).toEqual(locus.wirkung ?? {}); break;
          default: e satisfies never;
        }
        expect(gen.verdecktDurch !== null, gen.locus).toBe(locus.epistasie !== undefined);
      }
    }
  });

  it('die Urschwinge nennt ihre Wirkung und was sie reinerbig zeigt', () => {
    const fluegel = werkstattGene('funkendrache', 'sandbox').find((g) => g.locus === 'WSHAPE')!;
    const ur = fluegel.allele.find((a) => a.id === 'urschwinge')!;
    expect(ur.wirkung).toEqual(GEN_KATALOG.allele.WSHAPE!.urschwinge!.wirkung);
    expect(ur.beschreibung).toBeTruthy();
    expect(fluegel.erbweise.art === 'dominanz' && fluegel.erbweise.raenge.at(-1)).toEqual(['urschwinge']);
    expect(fluegel.verdecktDurch).toEqual({ gen: 'Flügelanlage', allel: 'flügellos' });
  });

  it('begrenzteMap hält eine feste Obergrenze ein und verdrängt den ältesten Eintrag', () => {
    const cache = begrenzteMap<string, number>(2);
    let berechnungen = 0;
    expect(cache.hole('a', () => ++berechnungen)).toBe(1);
    expect(cache.hole('a', () => ++berechnungen)).toBe(1);
    expect(cache.hole('b', () => ++berechnungen)).toBe(2);
    expect(cache.size).toBe(2);
    expect(cache.hole('c', () => ++berechnungen)).toBe(3);
    expect(cache.size).toBe(2);
    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toBe(2);
    expect(cache.get('c')).toBe(3);
  });
});

describe('Grenzen je Voreinstellung', () => {
  it('der Wildtyp ist in jeder Voreinstellung gültig; Gründungspunkte: Schwer < Normal, Sandbox ohne Grenze', () => {
    for (const g of SCHWIERIGKEIT_REIHENFOLGE) expect(pruefeGruenderpaar(wildPaar('funkendrache'), g), g).toBeNull();
    expect(gruendungsPunkte('schwer')!).toBeLessThan(gruendungsPunkte('ausgewogen')!);
    expect(gruendungsPunkte('sandbox')).toBeNull();
  });

  it('Ideal-Allele sind erlaubt, wenn die Punkte reichen; ein perfektes Paar nur in der Sandbox', () => {
    const art = 'funkendrache';
    const [locus, allel] = Object.entries(IDEALSTANDARD[art].ideal).sort((a, b) => allelKosten(art, a[0], a[1]) - allelKosten(art, b[0], b[1]))[0]!;
    const [w, m] = wildPaar(art);
    const eineKopie: GruenderPaar = [mit(w, locus, allel, 1), m];
    expect(punktestand(eineKopie).summe).toBeLessThanOrEqual(gruendungsPunkte('ausgewogen')!);
    expect(pruefeGruenderpaar(eineKopie, 'ausgewogen')).toBeNull();
    let perfekt: GruenderPaar = wildPaar(art);
    for (const [l, a] of Object.entries(IDEALSTANDARD[art].ideal)) perfekt = [mit(perfekt[0], l, a), mit(perfekt[1], l, a)];
    expect(pruefeGruenderpaar(perfekt, 'ausgewogen')).toBe(GRUENDUNG_GRUENDE.zuTeuer);
    expect(pruefeGruenderpaar(perfekt, 'schwer')).toBe(GRUENDUNG_GRUENDE.zuTeuer);
    expect(pruefeGruenderpaar(perfekt, 'sandbox')).toBeNull();
  });

  it('seltene Arten und Ur-Allele nur in der Sandbox; Geschlechter und Art müssen passen', () => {
    expect(gruendungsArten('ausgewogen')).not.toContain('lindwurm');
    expect(gruendungsArten('schwer')).not.toContain('himmelsdrache');
    expect(gruendungsArten('sandbox')).toEqual(SPIEL_ARTEN);
    expect(pruefeGruenderpaar(wildPaar('lindwurm'), 'ausgewogen')).toBe(GRUENDUNG_GRUENDE.artGesperrt);
    expect(pruefeGruenderpaar(wildPaar('lindwurm'), 'sandbox')).toBeNull();
    expect(istWaehlbar('funkendrache', 'WSHAPE', 'urschwinge', 'ausgewogen')).toBe(false);
    expect(istWaehlbar('funkendrache', 'WSHAPE', 'urschwinge', 'sandbox')).toBe(GRUENDUNG_JE_GRAD.sandbox.seltenes);
    const [w, m] = wildPaar('glutdrache');
    expect(pruefeGruenderpaar([m, w] as unknown as GruenderPaar, 'sandbox')).toBe(GRUENDUNG_GRUENDE.geschlecht);
    expect(pruefeGruenderpaar([w, wildtypEntwurf('wyvern', 'maennlich', 0)], 'sandbox')).toBe(GRUENDUNG_GRUENDE.geschlecht);
  });

  it('„Überrasch mich“ bleibt gültig und in den Punkten (über Seeds, Arten und Voreinstellungen)', () => {
    for (const g of SCHWIERIGKEIT_REIHENFOLGE) {
      for (const art of gruendungsArten(g)) {
        for (const seed of SEEDS) {
          const paar = zufallsPaar(art, g, erzeugeZufall(seed));
          expect(pruefeGruenderpaar(paar, g), `${g} ${art} ${seed}`).toBeNull();
          expect(punktestand(paar).rueckgabeRoh).toBeLessThanOrEqual(WERKSTATT_KOSTEN.rueckgabeHoechstens);
        }
      }
    }
  });
});

describe('Spielstart über die Werkstatt', () => {
  it('die Gründer tragen genau den Entwurf; kein Start-Ei, aber sofort verpaarbar; Weg und Voreinstellung stehen im Stand', () => {
    for (const seed of SEEDS) {
      const paar = zufallsPaar('glutdrache', 'ausgewogen', erzeugeZufall(seed));
      const s = neuesSpiel(seed, { schwierigkeit: 'ausgewogen', gruender: { weg: 'werkstatt', paar } });
      const [w, m] = stallDrachen(s);
      expect(w!.geschlecht).toBe('weiblich');
      expect(m!.geschlecht).toBe('maennlich');
      for (const locus of GEN_KATALOG.loci) {
        expect(genotyp(w!.genom, locus.id), locus.id).toEqual([...entwurfGenotyp(paar[0], locus.id)]);
        expect(genotyp(m!.genom, locus.id), locus.id).toEqual([...entwurfGenotyp(paar[1], locus.id)]);
      }
      expect(w!.musterSeed).toBe(paar[0].musterSeed);
      expect(Object.keys(s.eier)).toHaveLength(0);
      expect(pruefeVerpaarung(s, w!.id, m!.id)).toBeNull();
      expect(s.gruendung).toEqual({ weg: 'werkstatt' });
      expect(s.schwierigkeit).toBe('ausgewogen');
    }
  });

  it('ein zu teures Paar wirft einen Spielfehler mit dem Grund', () => {
    let perfekt: GruenderPaar = wildPaar('funkendrache');
    for (const [l, a] of Object.entries(IDEALSTANDARD.funkendrache.ideal)) perfekt = [mit(perfekt[0], l, a), mit(perfekt[1], l, a)];
    const optionen = { schwierigkeit: 'ausgewogen', gruender: { weg: 'werkstatt', paar: perfekt } } as const;
    expect(pruefeNeuesSpiel(1, optionen)).toBe(GRUENDUNG_GRUENDE.zuTeuer);
    expect(() => neuesSpiel(1, optionen)).toThrow(GRUENDUNG_GRUENDE.zuTeuer);
    expect(() => neuesSpiel(1, { ...optionen, schwierigkeit: 'sandbox' })).not.toThrow();
  });

  it('klassisch ausdrücklich gewählt ist derselbe Start wie ohne Angabe', () => {
    for (const seed of SEEDS) {
      const ohne = neuesSpiel(seed);
      const mitWeg = neuesSpiel(seed, { gruender: { weg: 'klassisch' } });
      expect(mitWeg.gruendung).toEqual({ weg: 'klassisch' });
      expect(mitWeg).toEqual(ohne);
    }
  });
});

describe('Gründungsmarkt', () => {
  it('gleicher Samen, gleicher Markt; Weibchen und Männchen abwechselnd; Arten nach Voreinstellung', () => {
    const arten = new Set<string>();
    for (const seed of [...SEEDS, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]) {
      expect(gruendungsmarkt(seed, 'ausgewogen')).toEqual(gruendungsmarkt(seed, 'ausgewogen'));
      const m = gruendungsmarkt(seed, 'ausgewogen');
      expect(m).toHaveLength(GRUENDUNGSMARKT.angebote);
      m.forEach((a, i) => expect(a.entwurf.geschlecht).toBe(i % 2 === 0 ? 'weiblich' : 'maennlich'));
      for (const a of m) expect(gruendungsArten('ausgewogen')).toContain(a.entwurf.art);
      for (const a of gruendungsmarkt(seed, 'sandbox')) arten.add(a.entwurf.art);
    }
    expect(arten.has('lindwurm') || arten.has('himmelsdrache')).toBe(true);
  });

  it('jede Voreinstellung hat eine gültige Wahl: das kostenlose Wildfang-Paar derselben Art', () => {
    for (const g of SCHWIERIGKEIT_REIHENFOLGE) {
      for (const seed of SEEDS) {
        const m = gruendungsmarkt(seed, g);
        const [w, mm] = m.slice(-2);
        expect(w!.preis + mm!.preis, `${g} ${seed}`).toBe(0);
        expect(w!.entwurf.art).toBe(mm!.entwurf.art);
        expect(pruefeMarktwahl(m, [w!.id, mm!.id], g)).toBeNull();
      }
    }
  });

  it('kein Angebot kostet mehr als die Gründungspunkte, auch nach dem Neuwürfeln', () => {
    for (const g of SCHWIERIGKEIT_REIHENFOLGE) {
      const punkte = gruendungsPunkte(g);
      for (const seed of [...SEEDS, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]) {
        let wuerfe: readonly number[] = [];
        for (let runde = 0; runde < 4; runde++) {
          const m = gruendungsmarkt(seed, g, wuerfe);
          if (punkte !== null) for (const a of m) expect(a.preis, `${g} ${seed} ${a.id}`).toBeLessThanOrEqual(punkte);
          wuerfe = neuGewuerfelt(wuerfe, []);
        }
      }
    }
  });

  it('Neuwürfeln: gewählte Angebote bleiben, die anderen ändern sich, und der Markt bleibt nachvollziehbar', () => {
    for (const seed of SEEDS) {
      const vorher = gruendungsmarkt(seed, 'ausgewogen');
      const gewaehlt = [vorher[0]!.id, vorher[3]!.id];
      const wuerfe = neuGewuerfelt([], gewaehlt);
      const nachher = gruendungsmarkt(seed, 'ausgewogen', wuerfe);
      expect(nachher).toEqual(gruendungsmarkt(seed, 'ausgewogen', wuerfe));
      expect(nachher.map((a) => a.id)).toEqual(vorher.map((a) => a.id));
      for (const id of gewaehlt) expect(nachher.find((a) => a.id === id)).toEqual(vorher.find((a) => a.id === id));
      const neu = nachher.filter((a) => !gewaehlt.includes(a.id));
      expect(neu.some((a) => a.name !== vorher.find((x) => x.id === a.id)!.name)).toBe(true);
      // Das freie Paar bleibt kostenlos und von derselben Art.
      const [w, mm] = nachher.slice(-2);
      expect(w!.preis + mm!.preis).toBe(0);
      expect(w!.entwurf.art).toBe(mm!.entwurf.art);
      // Die Gründung findet die gewählten Tiere aus dem gewürfelten Markt.
      const s = neuesSpiel(seed, { schwierigkeit: 'ausgewogen', gruender: { weg: 'markt', angebote: [w!.id, mm!.id], wuerfe } });
      expect(stallDrachen(s).map((d) => d.rufname)).toEqual([w!.name, mm!.name]);
    }
  });

  it('Gründe: Zahl, Geschlechter, Punkte, unbekanntes Angebot', () => {
    const m = gruendungsmarkt(3, 'schwer');
    const weibchen = m.filter((a) => a.entwurf.geschlecht === 'weiblich');
    expect(pruefeMarktwahl(m, [m[0]!.id], 'schwer')).toBe(GRUENDUNG_GRUENDE.auswahlZahl);
    expect(pruefeMarktwahl(m, m.slice(0, 4).map((a) => a.id), 'schwer')).toBe(GRUENDUNG_GRUENDE.auswahlZahl);
    expect(pruefeMarktwahl(m, weibchen.slice(0, 2).map((a) => a.id), 'schwer')).toBe(GRUENDUNG_GRUENDE.geschlecht);
    expect(pruefeMarktwahl(m, ['G1', 'X9'], 'schwer')).toBe(GRUENDUNG_GRUENDE.angebotFehlt);
    const teuer = [...m].sort((a, b) => b.preis - a.preis);
    const tw = teuer.find((a) => a.entwurf.geschlecht === 'weiblich')!;
    const tm = teuer.find((a) => a.entwurf.geschlecht === 'maennlich')!;
    if (tw.preis + tm.preis > gruendungsPunkte('schwer')!) expect(pruefeMarktwahl(m, [tw.id, tm.id], 'schwer')).toBe(GRUENDUNG_GRUENDE.zuTeuer);
    expect(pruefeMarktwahl(m, [tw.id, tm.id], 'sandbox')).toBeNull();
  });

  it('die gewählten Tiere kommen mit Namen, Genom und Zertifikaten in den Stall', () => {
    for (const seed of SEEDS) {
      const m = gruendungsmarkt(seed, 'ausgewogen');
      const wahl = m.slice(-2);
      const s = neuesSpiel(seed, { schwierigkeit: 'ausgewogen', gruender: { weg: 'markt', angebote: wahl.map((a) => a.id) } });
      const tiere = stallDrachen(s);
      expect(tiere.map((d) => d.rufname)).toEqual(wahl.map((a) => a.name));
      tiere.forEach((d, i) => {
        expect(d.zertifikate).toEqual(wahl[i]!.zertifikate);
        for (const locus of GEN_KATALOG.loci) expect(genotyp(d.genom, locus.id)).toEqual([...entwurfGenotyp(wahl[i]!.entwurf, locus.id)]);
      });
      expect(Object.keys(s.eier)).toHaveLength(0);
      expect(pruefeVerpaarung(s, tiere[0]!.id, tiere[1]!.id)).toBeNull();
      expect(s.gruendung).toEqual({ weg: 'markt' });
    }
  });

  it('Werkstatt: Gründernamen werden geprüft und über neuesSpiel übernommen (F2)', () => {
    const [n1, n2] = gruenderNamenVorschlag(7);
    expect(n1.toLocaleLowerCase('de')).not.toBe(n2.toLocaleLowerCase('de'));
    const ok: GruenderPaar = [wildtypEntwurf('funkendrache', 'weiblich', 1, '  Flamme  '), wildtypEntwurf('funkendrache', 'maennlich', 2, 'Glutkern')];
    expect(pruefeGruenderpaar(ok, 'ausgewogen')).toBeNull();
    // ungültige und doppelte Namen werden abgelehnt
    expect(pruefeGruenderpaar([wildtypEntwurf('funkendrache', 'weiblich', 1, 'A'), ok[1]], 'ausgewogen')).not.toBeNull();
    expect(pruefeGruenderpaar([wildtypEntwurf('funkendrache', 'weiblich', 1, '123'), ok[1]], 'ausgewogen')).not.toBeNull();
    expect(pruefeGruenderpaar([wildtypEntwurf('funkendrache', 'weiblich', 1, 'glutkern'), ok[1]], 'ausgewogen')).not.toBeNull();
    const s = neuesSpiel(7, { gestuetName: 'Wolkenfels', gruender: { weg: 'werkstatt', paar: ok } });
    expect(stallDrachen(s).map((d) => d.rufname)).toEqual(['Flamme', 'Glutkern']);
    expect(stallDrachen(s).map((d) => d.name)).toEqual(['Flamme vom Wolkenfels', 'Glutkern vom Wolkenfels']);
  });
});

describe('Gründungsurkunde', () => {
  const urkunde = { name: 'Gestüt Wolkenfels', zuechter: 'Mara', kuerzel: 'WF', wappen: { feld: 'blau', figur: 'silber', symbol: 'stern' } } as const;

  it('Prüfung: Name, Länge, Kürzel aus zwei Großbuchstaben, zwei Farben', () => {
    expect(pruefeUrkunde(urkunde)).toBeNull();
    expect(pruefeUrkunde({ ...urkunde, name: '  ' })).toBe(GRUENDUNG_GRUENDE.nameFehlt);
    expect(pruefeUrkunde({ ...urkunde, name: 'x'.repeat(31) })).toBe(GRUENDUNG_GRUENDE.nameLang);
    expect(pruefeUrkunde({ ...urkunde, kuerzel: 'W' })).toBe(GRUENDUNG_GRUENDE.kuerzel);
    expect(pruefeUrkunde({ ...urkunde, kuerzel: 'wf' })).toBe(GRUENDUNG_GRUENDE.kuerzel);
    expect(pruefeUrkunde({ ...urkunde, wappen: { ...urkunde.wappen, figur: 'blau' } })).toBe(GRUENDUNG_GRUENDE.wappenGleich);
  });

  it('steht im Stand, übersteht Speichern und Laden und hängt als Wandstück von Anfang an', () => {
    const s = neuesSpiel(5, {
      gestuetName: urkunde.name, zuechter: urkunde.zuechter, kuerzel: urkunde.kuerzel, wappen: urkunde.wappen, schwierigkeit: 'schwer',
      gruender: { weg: 'klassisch' },
    });
    expect(stallDrachen(s)[0]!.kennzeichen.startsWith('WF-')).toBe(true);
    const geladen = deserialisiere(serialisiere(s));
    expect(urkundeVon(geladen)).toEqual({ ...urkunde, grad: 'schwer', weg: 'klassisch' });
    expect(wandstuecke(geladen).find((w) => w.id === 'gruendungsurkunde')?.seit).toBe(0);
  });

  it('ein Spiel ohne Angaben hat die festgelegten Vorgaben', () => {
    const alt = neuesSpiel(5);
    expect('zuechter' in alt.gestuet).toBe(false);
    expect(urkundeVon(alt)).toEqual({ name: alt.gestuet.name, zuechter: '', kuerzel: alt.gestuet.kuerzel, wappen: WAPPEN_VORGABE, grad: 'ausgewogen', weg: 'klassisch' });
  });
});
