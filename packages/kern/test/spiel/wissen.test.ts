import { describe, expect, it } from 'vitest';
import {
  AUFZUCHT, LEISTUNGSATTRIBUTE, artmass, berechnePotenzial, erzeugeReferenztier, FACHGEBIETE, GERAET_LOCI, GERAETE, PROGNOSE_LOCI, SPANNE_JE_STUFE, type Spielstand, auspraegung, baueAus,
  belegteStellplaetze, deserialisiere, pruefeGeraetekauf, entlassePersonal, fuenfStufen, glanzAuspraegung, kaufeGeraet,
  IDEALSTANDARD, SPIEL_ARTEN, type GeraetId, type Prognose, type SpielArt, bekannteGenotypen, locusDef, personalKandidaten, prognose, serialisiere, sichtbareInfo, stellePersonalEin, symmetrieAuspraegung, zuchtnotizbuch,
} from '../../src/index.ts';
import { direktBekannt, genauigkeit } from '../../src/spiel/wissen.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, reich, mitLabor } from './hilfen.ts';

function gestuetMitTraeger(seed = 1) {
  let s = mitLabor(reich(leeresGestuet(seed)));
  const w = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', genotypen: { ALB: ['A', 'a'], GLAND: ['G', 'g'] } });
  const m = fuegeTierHinzu(w.stand, { art: 'funkendrache', geschlecht: 'maennlich', genotypen: { ALB: ['A', 'a'] } });
  s = m.stand;
  return { s, w: w.id, m: m.id };
}

describe('Sichtbarkeit ohne Werkzeuge', () => {
  it('Attribute in fünf Stufen, kein Genotyp außer dem Sichtbaren, Trägerstatus unbekannt', () => {
    const { s, w } = gestuetMitTraeger();
    const info = sichtbareInfo(s, w);
    const wahr = auspraegung(s.drachen[w]!, s.woche);
    for (const [k, anzeige] of Object.entries(info.attribute)) {
      expect(anzeige.art).toBe('stufe');
      if (k in wahr) expect(anzeige).toEqual(fuenfStufen(wahr[k as keyof typeof wahr]));
    }
    expect(info.wesen.mut.art).toBe('stufe');
    expect(info.quellen).toEqual({ attribute: 'auge', traeger: 'keine' });
    expect(info.traeger.glutlosigkeit).toEqual({ art: 'unbekannt' });
    expect(info.genotyp).not.toHaveProperty('ALB');
    expect(info.genotyp).not.toHaveProperty('STR');
    expect(info.inzucht).toBe(0);
    expect(info.art).toBe('Funkendrache');
    expect(fuenfStufen(19)).toMatchObject({ stufe: 1, text: 'sehr schwach' });
    expect(fuenfStufen(80)).toMatchObject({ stufe: 5, text: 'sehr stark' });
  });
});

describe('Geräte und Wissenschaftler', () => {
  it('Messstand: exakte Werte', () => {
    const { s, w } = gestuetMitTraeger();
    const t = kaufeGeraet(s, 'messstand');
    expect(t.gestuet.geld).toBe(s.gestuet.geld - 300);
    expect(() => kaufeGeraet(t, 'messstand')).toThrow(/schon/);
    const info = sichtbareInfo(t, w);
    const d = t.drachen[w]!;
    expect(info.attribute.geschwindigkeit).toEqual({ art: 'exakt', wert: auspraegung(d, t.woche).geschwindigkeit });
    expect(info.attribute.glanz).toEqual({ art: 'exakt', wert: glanzAuspraegung(d) });
    expect(info.attribute.symmetrie).toEqual({ art: 'exakt', wert: symmetrieAuspraegung(d) });
  });

  it('Talentspäher: Anfänger liefern Spannen um den wahren Wert, Experten exakte Werte', () => {
    const { s, w } = gestuetMitTraeger();
    expect(personalKandidaten(s).map((k) => k.id)).toContain('talentspaeher-rudi');
    const anfaenger = stellePersonalEin(s, 'talentspaeher-rudi');
    const info = sichtbareInfo(anfaenger, w);
    const wahr = auspraegung(anfaenger.drachen[w]!, anfaenger.woche);
    for (const k of ['staerke', 'geschwindigkeit', 'ausdauer'] as const) {
      const a = info.attribute[k];
      expect(a.art).toBe('spanne');
      if (a.art !== 'spanne') continue;
      expect(a.bis - a.von).toBe(24);
      expect(wahr[k]).toBeGreaterThanOrEqual(a.von);
      expect(wahr[k]).toBeLessThanOrEqual(a.bis);
    }
    expect(sichtbareInfo(anfaenger, w).attribute).toEqual(info.attribute);
    expect(info.quellen.attribute).toBe('schaetzung');
    const expertin = stellePersonalEin(entlassePersonal(anfaenger, 'talentspaeher-rudi'), 'talentspaeherin-marga');
    expect(sichtbareInfo(expertin, w).attribute.staerke).toEqual({ art: 'exakt', wert: wahr.staerke });
    expect(() => entlassePersonal(expertin, 'stallbursche')).toThrow();
  });

  it('Pigmentprisma zeigt Farbgene inklusive verdeckter Albino-Anlage', () => {
    const { s, w } = gestuetMitTraeger();
    const info = sichtbareInfo(kaufeGeraet(s, 'pigmentprisma'), w);
    expect(info.genotyp.ALB).toMatchObject({ allele: ['A', 'a'], quelle: 'geraet', sicherheit: 1 });
    for (const l of ['HUE', 'SAT', 'MEL', 'IRI']) expect(info.genotyp).toHaveProperty(l);
    expect(info.genotyp).not.toHaveProperty('STR');
  });

  it('Blutprobenkasten zeigt den Trägerstatus exakt, die Tierärztin (Gesellin) als Spanne', () => {
    const { s, w, m } = gestuetMitTraeger();
    const geraet = kaufeGeraet(s, 'blutprobenkasten');
    expect(sichtbareInfo(geraet, w).traeger.glutlosigkeit).toEqual({ art: 'exakt', status: 'traeger' });
    expect(sichtbareInfo(geraet, m).traeger.glutlosigkeit).toEqual({ art: 'exakt', status: 'frei' });
    const aerztin = stellePersonalEin(s, 'tieraerztin-hella');
    const t = sichtbareInfo(aerztin, w).traeger.glutlosigkeit;
    const f = sichtbareInfo(aerztin, m).traeger.glutlosigkeit;
    expect(t.art).toBe('spanne');
    expect(f.art).toBe('spanne');
    if (t.art === 'spanne' && f.art === 'spanne') {
      expect(t.von).toBeGreaterThan(0.5);
      expect(f.bis).toBeLessThan(0.5);
    }
  });

  it('ohne Labor kein Laborgerät; die Schierlampe steht im Bruthaus und geht immer', () => {
    const s = reich(leeresGestuet(1));
    expect(s.gebaeude.labor).toBe(0);
    expect(pruefeGeraetekauf(s, 'messstand')).toMatch(/erst ein Labor/);
    expect(() => kaufeGeraet(s, 'messstand')).toThrow(expect.objectContaining({ code: 'keinLabor' }));
    expect(pruefeGeraetekauf(s, 'schierlampe')).toBeNull();
    expect(pruefeGeraetekauf(baueAus(s, 'labor'), 'messstand')).toBeNull();
  });

  it('Laborgeräte brauchen Stellplätze; die Laborkammer fasst nicht alle', () => {
    const { s } = gestuetMitTraeger();
    let t = kaufeGeraet(kaufeGeraet(kaufeGeraet(s, 'messstand'), 'pigmentprisma'), 'erbfolgeAbakus');
    expect(belegteStellplaetze(t)).toBe(6);
    expect(pruefeGeraetekauf(t, 'blutprobenkasten')).toMatch(/nicht genug Platz/);
    expect(() => kaufeGeraet(t, 'blutprobenkasten')).toThrow(/Labor/);
    // Die Schierlampe steht im Bruthaus.
    t = kaufeGeraet(t, 'schierlampe');
    expect(belegteStellplaetze(t)).toBe(6);
    t = baueAus(t, 'labor');
    expect(pruefeGeraetekauf(t, 'blutprobenkasten')).toBeNull();
  });

  it('verkaufte Tiere untersucht das Labor nicht', () => {
    const { s, w } = gestuetMitTraeger();
    const t = kaufeGeraet(kaufeGeraet(s, 'blutprobenkasten'), 'pigmentprisma');
    const fremd: Spielstand = { ...t, drachen: { ...t.drachen, [w]: { ...t.drachen[w]!, status: 'verkauft' } } };
    expect(sichtbareInfo(fremd, w).traeger.glutlosigkeit).toEqual({ art: 'unbekannt' });
    expect(sichtbareInfo(fremd, w).genotyp).not.toHaveProperty('ALB');
  });

  it('Genotyp-Fachleute werden über GERAET_LOCI ausgewertet (Stufe 1–3, eigene Tiere, Gerät/Zertifikat vorrangig)', () => {
    const { s, w } = gestuetMitTraeger();
    const fachgebiete = FACHGEBIETE;
    const mitFach = (fach: keyof typeof FACHGEBIETE, stufe: number): Spielstand => ({
      ...s,
      personal: [
        ...s.personal,
        { id: `${fach}-${stufe}`, name: `${fach} ${stufe}`, rolle: 'wissenschaftler', fach, stufe, gehalt: 20 },
      ],
    });

    const stufe1 = direktBekannt(mitFach('farbkundler', 1), s.drachen[w]!, fachgebiete);
    expect(stufe1.ALB).toMatchObject({ allele: ['A', 'a'], sicherheit: SPANNE_JE_STUFE[1]!.genotyp, grund: 'Farbkundler (Stufe 1)' });
    expect(stufe1.HUE?.sicherheit).toBe(SPANNE_JE_STUFE[1]!.genotyp);

    const stufe2 = direktBekannt(mitFach('farbkundler', 2), s.drachen[w]!, fachgebiete);
    expect(stufe2.ALB?.sicherheit).toBe(SPANNE_JE_STUFE[2]!.genotyp);
    expect(stufe2.ALB!.sicherheit).toBeGreaterThan(stufe1.ALB!.sicherheit);

    const stufe3 = direktBekannt(mitFach('farbkundler', 3), s.drachen[w]!, fachgebiete);
    expect(stufe3.ALB).toMatchObject({ allele: ['A', 'a'], sicherheit: 1, grund: 'Farbkundler' });
    expect(genauigkeit(mitFach('farbkundler', 3), 'pigmentprisma', s.drachen[w]!, fachgebiete)).toEqual({ art: 'exakt' });

    // Zweites Genotyp-Gerät über dieselbe Ableitung (Skelettspiegel)
    const skelett = direktBekannt(mitFach('anatomin', 3), s.drachen[w]!, fachgebiete);
    for (const locus of GERAET_LOCI.skelettspiegel ?? []) expect(skelett[locus]?.sicherheit).toBe(1);

    // Fremde/verkaufte Tiere untersuchen Fachleute nicht
    const verkauft = { ...s.drachen[w]!, status: 'verkauft' as const };
    expect(direktBekannt(mitFach('farbkundler', 3), verkauft, fachgebiete)).toEqual({});
    expect(genauigkeit(mitFach('farbkundler', 3), 'pigmentprisma', verkauft, fachgebiete)).toBeNull();

    // Gerät und Zertifikat haben Vorrang vor einer unsicheren Einschätzung
    const mitPrisma = kaufeGeraet(mitFach('farbkundler', 1), 'pigmentprisma');
    expect(direktBekannt(mitPrisma, mitPrisma.drachen[w]!, fachgebiete).ALB).toMatchObject({ sicherheit: 1, grund: GERAETE.pigmentprisma.name });
    const mitZertifikat = { ...s.drachen[w]!, zertifikate: [{ typ: 'reinerbig' as const, locus: 'ALB', allel: 'A' }] };
    expect(direktBekannt(mitFach('farbkundler', 1), mitZertifikat, fachgebiete).ALB).toMatchObject({ quelle: 'zertifikat', sicherheit: 1 });
  });

  it('FACHGEBIETE nennen grammatikalisch fertige Gerätetexte und PROGNOSE_LOCI deckt GERAET_LOCI ab', () => {
    for (const fach of Object.values(FACHGEBIETE)) {
      for (const g of fach.deckt) expect(fach.geraetText).toContain(GERAETE[g].name);
      expect(fach.geraetText).toMatch(/^(der|die|das) /);
    }
    expect(SPANNE_JE_STUFE[1]!.genotyp).toBeGreaterThan(0);
    expect(SPANNE_JE_STUFE[2]!.genotyp).toBeGreaterThan(SPANNE_JE_STUFE[1]!.genotyp);
    expect(SPANNE_JE_STUFE[3]!.genotyp).toBe(1);
    for (const loci of Object.values(GERAET_LOCI)) {
      for (const l of loci ?? []) expect(PROGNOSE_LOCI).toContain(l);
    }
  });
});

describe('Zuchtnotizbuch', () => {
  it('ein Albino-Kind verrät, dass beide Eltern Träger sind', () => {
    let { s, w, m } = gestuetMitTraeger(2);
    expect(zuchtnotizbuch(s)[w]?.ALB).toBeUndefined();
    const kind = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', alter: 3, mutter: w, vater: m, genotypen: { ALB: ['a', 'a'] } });
    s = kind.stand;
    const buch = zuchtnotizbuch(s);
    expect(buch[kind.id]!.ALB).toMatchObject({ allele: ['a', 'a'], sicherheit: 1 });
    expect(buch[w]!.ALB).toMatchObject({ allele: ['A', 'a'], quelle: 'erschlossen', sicherheit: 1 });
    expect(buch[m]!.ALB).toMatchObject({ allele: ['A', 'a'], sicherheit: 1 });
    expect(sichtbareInfo(s, w).genotyp.ALB?.quelle).toBe('erschlossen');
  });

  it('Testverpaarung mit einem reinerbig rezessiven Partner', () => {
    let s = leeresGestuet(3);
    const albino = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', genotypen: { ALB: ['a', 'a'] } });
    const rein = fuegeTierHinzu(albino.stand, { art: 'funkendrache', geschlecht: 'maennlich', genotypen: { ALB: ['A', 'A'] } });
    s = rein.stand;
    for (let i = 0; i < 4; i++) {
      s = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', alter: 3, mutter: albino.id, vater: rein.id, genotypen: { ALB: ['a', 'A'] } }).stand;
    }
    const buch = zuchtnotizbuch(s);
    expect(buch[rein.id]!.ALB).toMatchObject({ allele: ['A', 'A'], quelle: 'erschlossen' });
    expect(buch[rein.id]!.ALB!.sicherheit).toBeCloseTo(1 - 0.5 ** 4, 9);
    expect(buch[rein.id]!.ALB!.grund).toMatch(/Testverpaarung/);
    // Mit nur zwei Kindern noch keine Aussage.
    let wenig = leeresGestuet(3);
    const a2 = fuegeTierHinzu(wenig, { art: 'funkendrache', geschlecht: 'weiblich', genotypen: { ALB: ['a', 'a'] } });
    const r2 = fuegeTierHinzu(a2.stand, { art: 'funkendrache', geschlecht: 'maennlich', genotypen: { ALB: ['A', 'A'] } });
    wenig = r2.stand;
    for (let i = 0; i < 2; i++) wenig = fuegeTierHinzu(wenig, { geschlecht: 'weiblich', alter: 3, mutter: a2.id, vater: r2.id, genotypen: { ALB: ['a', 'A'] } }).stand;
    expect(zuchtnotizbuch(wenig)[r2.id]?.ALB).toBeUndefined();
  });
});

describe('Prognose (Erbfolge-Abakus)', () => {
  it('nur mit Abakus und nur für bekannte Gene', () => {
    const { s, w, m } = gestuetMitTraeger(4);
    expect(() => prognose(s, w, m)).toThrow(/Abakus/);
    const ohnePrisma = prognose(kaufeGeraet(s, 'erbfolgeAbakus'), w, m);
    expect(ohnePrisma.loci.find((l) => l.locus === 'ALB')).toBeUndefined();
    expect(ohnePrisma.unbekannteLoci).toContain('ALB');
    expect(ohnePrisma.unbekannteLoci).toContain('STR');

    const voll = prognose(kaufeGeraet(kaufeGeraet(s, 'erbfolgeAbakus'), 'pigmentprisma'), w, m);
    const alb = voll.loci.find((l) => l.locus === 'ALB')!;
    expect(alb.phaenotypen).toEqual([{ auspraegung: 'pigmentiert', anteil: 0.75 }, { auspraegung: 'Albino', anteil: 0.25 }]);
    expect(alb.unsicher).toBe(false);
    for (const l of voll.loci) {
      if (l.anlagen) expect(l.phaenotypen).toEqual([]);
      else expect(l.phaenotypen.reduce((x, p) => x + p.anteil, 0)).toBeCloseTo(1, 9);
    }
    expect(voll.inzucht).toBe(0);
    expect(voll.kreuzbarkeit.stufe).toBe('gleich');
  });

  const GENGERAETE = ['pigmentprisma', 'musterlinse', 'skelettspiegel', 'elementarResonator', 'gemuetspendel'] as const;
  /** Paar mit Abakus und den genannten Geräten. */
  function paar(
    mutter: { art: SpielArt; genotypen?: Record<string, string[]> }, vater: { art: SpielArt; genotypen?: Record<string, string[]> },
    geraete: readonly GeraetId[] = GENGERAETE, seed = 4,
  ) {
    const m = fuegeTierHinzu(mitLabor(reich(leeresGestuet(seed))), { ...mutter, geschlecht: 'weiblich' });
    const v = fuegeTierHinzu(m.stand, { ...vater, geschlecht: 'maennlich' });
    return { s: { ...v.stand, geraete: ['erbfolgeAbakus' as const, ...geraete] }, m: m.id, v: v.id };
  }
  const ziel = (p: Prognose, locus: string) => p.zuchtziele.find((z) => z.locus === locus)!;

  it('nennt alle Zuchtziele des Standards der Kinder; die Anteile summieren sich zu 1', () => {
    for (const art of SPIEL_ARTEN) {
      for (let seed = 1; seed <= 5; seed++) {
        const { s, m, v } = paar({ art }, { art }, GENGERAETE, seed);
        const p = prognose(s, m, v);
        expect(Object.fromEntries(p.zuchtziele.map((z) => [z.locus, z.ideal]))).toEqual(IDEALSTANDARD[art].ideal);
        for (const { aussicht: a } of p.zuchtziele) {
          expect(a).not.toBeNull();
          if (a!.art === 'alle') expect(a!.doppelt + a!.einfach + a!.ohne).toBeCloseTo(1, 9);
          else {
            expect(a!.soehne.doppelt + a!.soehne.einfach + a!.soehne.ohne).toBeCloseTo(1, 9);
            expect(a!.toechter.voll + a!.toechter.ohne).toBeCloseTo(1, 9);
          }
        }
      }
    }
  });

  it('zählt die Kopien des Ideal-Gens; Töchter tragen ein Z-gebundenes nur einmal, aber voll', () => {
    const f = paar({ art: 'funkendrache', genotypen: { HUE: ['bernstein', 'zitrin'] } }, { art: 'funkendrache', genotypen: { HUE: ['bernstein', 'zitrin'] } });
    expect(ziel(prognose(f.s, f.m, f.v), 'HUE').aussicht).toEqual({ art: 'alle', doppelt: 0.25, einfach: 0.5, ohne: 0.25 });
    // Die Mutter gibt ihr Z nur an Söhne, der Vater ist mischerbig.
    const h = paar({ art: 'himmelsdrache', genotypen: { IRI: ['opal'] } }, { art: 'himmelsdrache', genotypen: { IRI: ['opal', 'matt'] } });
    expect(ziel(prognose(h.s, h.m, h.v), 'IRI').aussicht).toEqual({
      art: 'nachGeschlecht', soehne: { doppelt: 0.5, einfach: 0.5, ohne: 0 }, toechter: { voll: 0.5, ohne: 0.5 },
    });
  });

  it('unbekannte Gene liefern keine Aussicht, auch wenn nur ein Elternteil unbekannt ist', () => {
    const { s, m, v } = paar({ art: 'funkendrache' }, { art: 'funkendrache' }, []);
    // Ein früherer Befund macht nur die Farbgene der Mutter bekannt.
    const p = prognose(aendereDrache(s, m, { befund: ['pigmentprisma'] }), m, v);
    expect(bekannteGenotypen(aendereDrache(s, m, { befund: ['pigmentprisma'] }), m)).toHaveProperty('HUE');
    expect(ziel(p, 'HUE')).toMatchObject({ aussicht: null, unsicher: false });
    for (const z of p.zuchtziele) expect(z.aussicht === null).toBe(p.unbekannteLoci.includes(z.locus));
  });

  it('nur erschlossene Gene bleiben auch beim Zuchtziel unsicher', () => {
    const { s, m, v } = paar({ art: 'funkendrache' }, { art: 'funkendrache' });
    const p = prognose(s, m, v);
    for (const z of p.zuchtziele) expect(z.unsicher).toBe(p.loci.find((l) => l.locus === z.locus)!.unsicher);
  });

  it('Zuchtziele richten sich nach der Art der Kinder: Mischlinge haben keine, bei drei Vierteln zählt die Hauptart', () => {
    const { s, m, v } = paar({ art: 'funkendrache' }, { art: 'glutdrache' });
    expect(prognose(s, m, v).zuchtziele).toEqual([]);
    const rueckkreuzung = aendereDrache(s, m, { artanteile: { funkendrache: 0.5, glutdrache: 0.5 } });
    expect(Object.fromEntries(prognose(rueckkreuzung, m, v).zuchtziele.map((z) => [z.locus, z.ideal]))).toEqual(IDEALSTANDARD.glutdrache.ideal);
  });

  it('Anzeigetexte nennen Namen statt Allel-IDs, auch bei Elementen und Mengengenen', () => {
    for (const art of SPIEL_ARTEN) {
      const { s, m, v } = paar({ art, genotypen: { ELEM: ['feuer', 'gift'] } }, { art, genotypen: { ELEM: ['eis', 'gift'], CALM: ['s0', 's3'] } });
      for (const l of prognose(s, m, v).loci) {
        // Nach Abzug der Namen darf keine Allel-ID als Wort übrig bleiben.
        const def = locusDef(l.locus);
        const namen = new Set(def.allele.map((a) => a.name));
        const ohneNamen = (t: string) => [...namen].sort((a, b) => b.length - a.length).reduce((rest, n) => rest.replaceAll(n, ' '), t);
        const texte = [...l.phaenotypen.map((p) => p.auspraegung), ...(l.anlagen ? [...l.anlagen.mutter, ...l.anlagen.vater] : [])];
        expect(texte.length).toBeGreaterThan(0);
        if (l.anlagen) for (const t of texte) expect(namen).toContain(t);
        for (const t of texte) for (const { id } of def.allele) expect(ohneNamen(t).split(/[ /]+/)).not.toContain(id);
      }
    }
  });
});

describe('Steckbrief-Zustandswerte (ADR 0037 Paket D)', () => {
  it('zeigt Präsentation im Steckbrief und meldet Erschöpfung zweistufig ab 0,25 / 0,55', () => {
    const { s, w } = gestuetMitTraeger(9);
    const mitPraes = aendereDrache(s, w, { praesentation: 0.72, erschoepfung: 0 });
    const frisch = sichtbareInfo(kaufeGeraet(mitPraes, 'messstand'), w);
    expect(frisch.attribute.praesentation).toEqual({ art: 'exakt', wert: 72 });
    expect(frisch.zustand.erschoepft).toBe(false);
    expect(frisch.zustand.erschoepfungStufe).toBe('frisch');

    const muede = sichtbareInfo(aendereDrache(s, w, { erschoepfung: AUFZUCHT.erschoepfungSichtbar }), w);
    expect(muede.zustand.erschoepft).toBe(true);
    expect(muede.zustand.erschoepfungStufe).toBe('muede');

    const hoch = sichtbareInfo(aendereDrache(s, w, { erschoepfung: AUFZUCHT.erschoepfungHoch }), w);
    expect(hoch.zustand.erschoepft).toBe(true);
    expect(hoch.zustand.erschoepfungStufe).toBe('erschoepft');
  });

  it('lädt alte Spielstände mit entferntem pigmentierung-Feld fehlerfrei', () => {
    const { s, w } = gestuetMitTraeger(10);
    const roh = JSON.parse(serialisiere(s)) as { stand: { drachen: Record<string, Record<string, unknown>> } };
    roh.stand.drachen[w]!.pigmentierung = 0.77;
    const geladen = deserialisiere(JSON.stringify(roh));
    expect(geladen.drachen[w]).toBeDefined();
    expect(sichtbareInfo(geladen, w).attribute.glanz).toBeDefined();
  });
});

describe('Artmaß (Vergleich mit der Art)', () => {
  it('reine Arten: Potenzial des typischen Vertreters, Arten unterscheiden sich, Werte 0–100', () => {
    const funke = artmass({ funkendrache: 1 })!;
    const glut = artmass({ glutdrache: 1 })!;
    expect(funke).toEqual(berechnePotenzialVon('funkendrache'));
    expect(Object.keys(funke).sort()).toEqual([...LEISTUNGSATTRIBUTE].sort());
    for (const w of Object.values(funke)) expect(w).toBeGreaterThanOrEqual(0);
    expect(funke).not.toEqual(glut);
    expect(glut.staerke).toBeGreaterThan(funke.staerke);
  });

  it('Mischlinge liegen zwischen den Elternarten; ohne bekannte Art gibt es kein Artmaß', () => {
    const a = artmass({ funkendrache: 1 })!;
    const b = artmass({ glutdrache: 1 })!;
    const mix = artmass({ funkendrache: 0.5, glutdrache: 0.5 })!;
    for (const k of LEISTUNGSATTRIBUTE) {
      expect(mix[k]).toBeGreaterThanOrEqual(Math.min(a[k], b[k]) - 1);
      expect(mix[k]).toBeLessThanOrEqual(Math.max(a[k], b[k]) + 1);
    }
    expect(artmass({})).toBeNull();
  });

  it('steht im Steckbrief jedes Drachen, auch ohne Werkzeuge', () => {
    const { s, w } = gestuetMitTraeger();
    expect(sichtbareInfo(s, w).artmass).toEqual(artmass(s.drachen[w]!.artanteile));
  });
});

function berechnePotenzialVon(art: 'funkendrache'): Record<string, number> {
  const p = berechnePotenzial(erzeugeReferenztier(art).genom);
  return Object.fromEntries(LEISTUNGSATTRIBUTE.map((k) => [k, Math.round(p[k as keyof typeof p])]));
}
