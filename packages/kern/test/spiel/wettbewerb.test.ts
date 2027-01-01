import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  gestuetsName, rivaleVon,
  RIVALEN,
  GAST_GESTUETE, RENNKLASSE_REIHENFOLGE, type ArtId, type Drache, FESTTAGE, IDEALSTANDARD, KORRIDOR, LIGEN, MEISTERSCHAFT, NPC_ARTWERTE, NPC_FELD, NPC_TAGESFORM,
  REFERENZ_AUSSEHEN, RENNLAUF, SPIEL_ARTEN, type Spielstand, type Veranstaltung, WOCHEN_JE_JAHR, anschlagbrett,
  auspraegung, ausdruecken, basiswert, beendeWoche, bereiteStartVor, coachP, erzeugeGruender, erzeugeZufall, festtag,
  festtagInWoche, festtagVorschau, festtageImJahr, gegnerfeld, genotyp, gestundeteGebuehr, kalender, kalenderVorschau,
  korridor, korridorEinfluesse, NENNUNGSLIMIT, letzteBegegnung, naechsterAnlass, naechsterFesttag, nennungen, neuesSpiel, offeneSelbstStarts, pokale, pruefeFuehrung,
  pruefeStart, rassestandard, rennwert, schauIdealwert, setzeAssistenzmodus, setzeFuehrung, vorgeschlageneFuehrung,
  setzeGenotyp, stallDrachen, standardtreue, standardvergleich, startaussicht, startvorbereitung, veranstaltung,
  veranstaltungenInWoche, vergleicheAussehen, werteStartAus, veranstaltungFuer, phaenotypVon, type Leistungsattribut,
  type Disziplin, DISZIPLINEN, P_SAUBER, alsLeistung, ergebnisBeiP, rennlauf, rennstrecke, rennformatVon, schauformatVon, schiessformatVon, meisterschaftsWoche, trophaeen,
} from '../../src/index.ts';
import { erzeugeWildDrache } from '../../src/spiel/erzeugung.ts';
import { standardErbgang } from '../../src/spiel/standard.ts';
import { ERFAHRUNG, GEN_KATALOG, erbweise, titelName } from '../../src/index.ts';
import { OHNE_GRAD, aendereDrache, fuegeTierHinzu, leeresGestuet, tiefFrieren } from './hilfen.ts';

/** Erste Woche ab `ab` mit einer Veranstaltung der Disziplin. */
function wocheMit(disziplin: 'schau' | 'rennen', ab = 0): number {
  for (let w = ab; w < ab + 24; w++) if (veranstaltungenInWoche(w).some((v) => v.disziplin === disziplin)) return w;
  throw new Error('keine Veranstaltung');
}

/** Dorfrennen (bzw. eine andere Liga) eines Festtags. */
function rennen(woche = wocheMit('rennen'), liga: Veranstaltung['liga'] = 'dorf') {
  return veranstaltungenInWoche(woche).find((v) => v.disziplin === 'rennen' && v.liga === liga)!;
}

/** Gestüt mit Wyvern-Renntieren unterschiedlicher Stärke in einer Festtagswoche. */
function rennstall(seed = 1) {
  const woche = wocheMit('rennen');
  let s: Spielstand = { ...leeresGestuet(seed), woche };
  const ids: string[] = [];
  for (let i = 0; i < 4; i++) {
    const r = fuegeTierHinzu(s, { art: 'wyvern', geschlecht: 'maennlich' });
    s = r.stand;
    ids.push(r.id);
  }
  return { s, ids, v: rennen(woche) };
}

/** Gestüt mit Funkendrachen in der Woche einer Schau (Artklasse Funkendrache bzw. offene Klasse). */
function schaustall(seed = 1) {
  const woche = wocheMit('schau');
  let s: Spielstand = { ...leeresGestuet(seed), woche };
  const ids: string[] = [];
  for (let i = 0; i < 3; i++) {
    const r = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'maennlich' });
    s = r.stand;
    ids.push(r.id);
  }
  const v = veranstaltungenInWoche(woche).find((x) => x.disziplin === 'schau' && x.liga === 'dorf')!;
  return { s, ids, v };
}

/** Mit Messstand: Die Startaussicht zeigt die eigenen Zahlen. */
function gemessen(s: Spielstand): Spielstand {
  return { ...s, geraete: [...s.geraete, 'messstand'] };
}

const voll = (d: Drache, e: number) => Object.fromEntries(Object.keys(d.entwicklung).map((k) => [k, e])) as Drache['entwicklung'];

/** Drache mit voller Entwicklung und Spitzengenen bzw. kaum entwickelt (für klare Abstände). */
function starkUndSchwach(s: Spielstand, ids: readonly string[]): Spielstand {
  let stark = s.drachen[ids[0]!]!;
  for (const l of ['SPD', 'AGI', 'END']) stark = { ...stark, genom: setzeGenotyp(stark.genom, l, ['h5', 'h5']) };
  stark = { ...stark, entwicklung: voll(stark, 1) };
  const schwach = { ...s.drachen[ids[1]!]!, entwicklung: voll(stark, 0.1) };
  return { ...s, drachen: { ...s.drachen, [stark.id]: stark, [schwach.id]: schwach } };
}

const quantil = (xs: readonly number[], p: number) => [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) * p)]!;

describe('Saisonkalender: acht Festtage, drei Ligen', () => {
  const jahr = festtageImJahr(1);

  it('Festtage in den Wochen 2, 5, 8, 11, 14, 17, 20, 23; je Liga Schau, Rennen und Zielschießen, alle Ligen ganzjährig', () => {
    expect(jahr.map((f) => f.wocheImJahr)).toEqual([2, 5, 8, 11, 14, 17, 20, 23]);
    expect(jahr.map((f) => kalender(f.woche).jahreszeit)).toEqual(['fruehling', 'fruehling', 'sommer', 'sommer', 'herbst', 'herbst', 'winter', 'winter']);
    for (const f of jahr) {
      // Je Liga eine Schau, ein Rennen je Rennklasse, ein Zielschießen und ein Kampf (ADR 0037).
      const rennen = RENNKLASSE_REIHENFOLGE.length;
      const schau = 1;
      // Kampf an jedem Festtag: 7 Spieltage in der Kampfliga, an der Kampfmeisterschaft das Kampfturnier (ADR 0033, 0034, 0039).
      const kampf = 1;
      const anzahl = { schau, rennen, zielschiessen: 1, kampf } satisfies Record<Disziplin, number>;
      expect(f.veranstaltungen).toHaveLength(3 * (schau + rennen + 1 + kampf));
      for (const liga of ['dorf', 'regional', 'koeniglich'] as const) {
        for (const disziplin of DISZIPLINEN) {
          const alle = f.veranstaltungen.filter((x) => x.liga === liga && x.disziplin === disziplin);
          expect(alle).toHaveLength(anzahl[disziplin]);
          for (const v of alle) {
            expect(v.festtag).toBe(f.id);
            expect(v.rufMindestens).toBe(LIGEN[liga].rufMindestens);
            expect(veranstaltung(v.id)).toEqual(v);
          }
        }
      }
      expect(festtag(f.id)).toEqual(f);
      expect(festtagInWoche(f.woche)).toEqual(f);
      expect(veranstaltungenInWoche(f.woche)).toEqual(f.veranstaltungen);
    }
    // Zwischen den Festtagen gibt es keine Veranstaltungen.
    expect(veranstaltungenInWoche(2)).toEqual([]);
    expect(festtagInWoche(23)).toBeNull();
    expect(() => veranstaltung('J1-W1-kampf')).toThrow();
    expect(() => veranstaltung('J1-W3-dorf-schau')).toThrow();
    expect(() => veranstaltung('J1-W8-schau')).toThrow();
    expect(() => festtag('J1-W3')).toThrow(/Festtag/);
  });

  it('eine einheitliche Schau je Liga und Festtag; das Rennen wechselt das Streckenprofil (ADR 0037)', () => {
    for (let i = 1; i < jahr.length; i++) expect(jahr[i]!.strecke).not.toBe(jahr[i - 1]!.strecke);
    for (const f of [1, 2, 3].flatMap((j) => festtageImJahr(j))) {
      for (const liga of ['dorf', 'regional', 'koeniglich'] as const) {
        const schauen = f.veranstaltungen.filter((v) => v.liga === liga && v.disziplin === 'schau');
        expect(schauen).toHaveLength(1);
        expect(schauen[0]!.id).toBe(`${f.id}-${liga}-schau`);
      }
    }
    expect(jahr[0]!.veranstaltungen.find((v) => v.disziplin === 'schau' && v.liga === 'dorf')!.name).toBe('Frühlingsfest: Dorfschau');
    expect(jahr[1]!.veranstaltungen.find((v) => v.disziplin === 'schau' && v.liga === 'dorf')!.name).toBe('Blütenfest: Dorfschau');
  });

  it('alle reinrassigen Arten und Mischlinge starten an jedem Festtag in der einheitlichen Schau (ADR 0037)', () => {
    let s: Spielstand = leeresGestuet(5);
    const ids: Record<string, string> = {};
    for (const art of SPIEL_ARTEN) {
      const r = fuegeTierHinzu(s, { art, geschlecht: 'weiblich' });
      s = r.stand;
      ids[art] = r.id;
    }
    const misch = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'maennlich' });
    s = aendereDrache(misch.stand, misch.id, { artanteile: { funkendrache: 0.5, glutdrache: 0.5 } });
    for (const f of [1, 2].flatMap((j) => festtageImJahr(j))) {
      const t = { ...s, woche: f.woche };
      for (const art of SPIEL_ARTEN) {
        const v = veranstaltungFuer(t, f.id, 'dorf', 'schau', ids[art]!)!;
        expect(v.id).toBe(`${f.id}-dorf-schau`);
        expect(pruefeStart(t, v.id, ids[art]!)).toBeNull();
      }
      const vm = veranstaltungFuer(t, f.id, 'dorf', 'schau', misch.id)!;
      expect(vm.id).toBe(`${f.id}-dorf-schau`);
      expect(pruefeStart(t, vm.id, misch.id)).toBeNull();
      expect(veranstaltungFuer(t, f.id, 'dorf', 'rennen', misch.id)!.disziplin).toBe('rennen');
    }
  });

  it('Preisgeld wächst mit der Liga; Meisterschaft mit Preisgeld mal 1,5 nur in ihrer Disziplin', () => {
    const fest = jahr[0]!;
    const preis = (liga: Veranstaltung['liga']) => fest.veranstaltungen.find((v) => v.liga === liga)!.preisgeld[0]!;
    expect(preis('dorf')).toBe(LIGEN.dorf.preisgeld[0]);
    expect(preis('regional')).toBe(LIGEN.regional.preisgeld[0]);
    expect(preis('koeniglich')).toBe(LIGEN.koeniglich.preisgeld[0]);
    expect(preis('dorf')).toBeLessThan(preis('regional'));
    expect(preis('regional')).toBeLessThan(preis('koeniglich'));
    for (const f of jahr) {
      for (const v of f.veranstaltungen) {
        expect(v.meisterschaft).toBe(f.meisterschaft === v.disziplin);
        const faktor = v.meisterschaft ? MEISTERSCHAFT.preisgeldFaktor : 1;
        expect(v.preisgeld).toEqual(LIGEN[v.liga].preisgeld.map((x) => Math.round(x * faktor)));
      }
    }
  });

  it('jede Disziplin hat genau eine Meisterschaft im Jahr, am zweiten Festtag ihrer Jahreszeit (ADR 0039)', () => {
    for (const d of DISZIPLINEN) expect(FESTTAGE.filter((f) => f.meisterschaft === d), d).toHaveLength(1);
    expect(FESTTAGE.filter((f) => f.meisterschaft !== undefined)).toHaveLength(DISZIPLINEN.length);
    const meister = jahr.filter((f) => f.meisterschaft !== null);
    expect(new Set(meister.map((f) => f.jahreszeit)).size).toBe(DISZIPLINEN.length);
    for (const f of meister) {
      const derJahreszeit = jahr.filter((x) => x.jahreszeit === f.jahreszeit);
      expect(derJahreszeit.indexOf(f), f.name).toBe(1);
    }
    // Entscheidung des Auftraggebers (2026-12-03): Schau im Frühling, Rennen im Sommer, Zielschießen im Herbst, Kampf im Winter.
    expect(meister.map((f) => [f.jahreszeit, f.meisterschaft])).toEqual([
      ['fruehling', 'schau'], ['sommer', 'rennen'], ['herbst', 'zielschiessen'], ['winter', 'kampf'],
    ]);
    // Das Kampfturnier läuft genau an der Kampfmeisterschaft.
    for (const f of FESTTAGE) expect(f.kampf === 'turnier', f.name).toBe(f.meisterschaft === 'kampf');
  });

  it('Vorschau: nächster Festtag, die nächsten Festtage, Veranstaltungen der nächsten Wochen', () => {
    const s = leeresGestuet();
    expect(naechsterFesttag(0).wocheImJahr).toBe(2);
    expect(naechsterFesttag(1).wocheImJahr).toBe(2);
    expect(naechsterFesttag(2).wocheImJahr).toBe(5);
    expect(naechsterFesttag(23)).toMatchObject({ jahr: 2, wocheImJahr: 2 });
    expect(festtagVorschau({ ...s, woche: 22 }, 3).map((f) => f.id)).toEqual(['J1-W23', 'J2-W2', 'J2-W5']);
    // Nächster Anlass der Leiste: der nächste Festtag samt Abstand in Wochen (0 = diese Woche).
    expect(naechsterAnlass({ ...s, woche: 21 })).toEqual({ art: 'festtag', festtagId: 'J1-W23', name: festtag('J1-W23').name, inWochen: 1 });
    expect(naechsterAnlass({ ...s, woche: 22 }).inWochen).toBe(0);
    // Woche 1–6: Frühlingsfest und Blütenfest (je Liga eine Schau, Flug- und Bodenrennen, ein Zielschießen, ein Kampf).
    const jeLiga = 1 + RENNKLASSE_REIHENFOLGE.length + 2;
    expect(kalenderVorschau(s, 6)).toHaveLength(2 * 3 * jeLiga);
    const brett = anschlagbrett(s);
    expect(brett.heute).toBe(false);
    expect(brett.festtag.id).toBe('J1-W2');
    expect(brett.eintraege).toHaveLength(3 * jeLiga);
    // Ruf 10: Nur die Dorfliga ist offen.
    expect(brett.eintraege.filter((e) => e.zugang === null).map((e) => e.veranstaltung.liga)).toEqual(Array(jeLiga).fill('dorf'));
    expect(brett.eintraege.every((e) => e.rufHinweis === null)).toBe(true);
    expect(anschlagbrett({ ...s, gestuet: { ...s.gestuet, ruf: 30 } }).eintraege.find((e) => e.veranstaltung.liga === 'dorf')!.rufHinweis)
      .toMatch(/Dorfliga .*keinen Ruf mehr/);
    expect(brett.nennungen).toMatchObject({ frei: 3 });
  });
});

describe('Idealstandard (ADR 0011)', () => {
  const wildtiere = (art: ArtId, n: number, seed: number) => {
    const z = erzeugeZufall(seed);
    return Array.from({ length: n }, (_, i) => {
      const ind = erzeugeGruender(art, z, { id: `W${i}` });
      return ausdruecken(ind.genom, { musterSeed: ind.musterSeed }).aussehen;
    });
  };

  it('Wildtiere erreichen etwa 50 / 56 / 64 % Standardtreue (5 % / Median / 95 %), je Art', () => {
    for (const art of SPIEL_ARTEN) {
      // Große Stichprobe mit festem Seed: die Quantile liegen auf ± 3 Punkte am Ziel.
      const treue = wildtiere(art, 1500, 4711).map((a) => standardtreue(a, art));
      expect(Math.abs(quantil(treue, 0.05) - 50), `${art} 5 %`).toBeLessThanOrEqual(3);
      expect(Math.abs(quantil(treue, 0.5) - 56), `${art} Median`).toBeLessThanOrEqual(3);
      expect(Math.abs(quantil(treue, 0.95) - 64), `${art} 95 %`).toBeLessThanOrEqual(3);
      // Kaum ein Wildtier kommt über 80 %.
      expect(treue.filter((x) => x >= 80).length / treue.length).toBeLessThan(0.01);
    }
  });

  it('eine durchgezüchtete Linie erreicht fast 100 %; das typische Aussehen der Art ist kein Ideal', () => {
    for (const art of SPIEL_ARTEN) {
      const st = rassestandard(art);
      expect(standardtreue(st.ideal, art)).toBe(100);
      expect(standardtreue(st.ideal, 'offen')).toBe(100);
      expect(standardtreue(REFERENZ_AUSSEHEN[art], art)).toBeLessThan(70);
      // Wildtiere mit allen Ideal-Allelen reinerbig (ohne die übrigen Anlagen anzufassen).
      const z = erzeugeZufall(5);
      for (let i = 0; i < 20; i++) {
        let { genom, musterSeed } = erzeugeGruender(art, z, { id: `L${i}` });
        // Z-gebundene Loci (Schillern beim Himmelsdrachen) tragen Weibchen nur einmal.
        for (const [locus, allel] of Object.entries(IDEALSTANDARD[art]!.ideal)) genom = setzeGenotyp(genom, locus, genotyp(genom, locus).map(() => allel));
        expect(standardtreue(ausdruecken(genom, { musterSeed }).aussehen, art)).toBeGreaterThanOrEqual(92);
      }
    }
  });

  it('sieben Zuchtziele je Art, eins bis drei davon rezessiv, die übrigen bei Mischerbigen sichtbar; die Arten bleiben erkennbar', () => {
    for (const art of SPIEL_ARTEN) {
      const st = rassestandard(art);
      expect(st.idealstandard).toBe(true);
      expect(st.name).toMatch(/^Standard /);
      const ziele = st.merkmale.filter((m) => m.zuchtziel);
      expect(ziele).toHaveLength(7);
      // Beim Lindwurm ist nur der glatte Rücken rezessiv: Sein Wildtyp steht an Schwanz und Muster in der
      // Dominanzreihe ganz unten (ADR 0017).
      const rezessiv = ziele.filter((m) => m.erbgang === 'rezessiv').length;
      expect(rezessiv).toBeGreaterThanOrEqual(1);
      expect(rezessiv).toBeLessThanOrEqual(3);
      for (const m of st.merkmale) {
        expect(m.name.length).toBeGreaterThan(2);
        expect(m.ideal.length).toBeGreaterThan(1);
      }
      // Körperbau, Hörner und Kopf bleiben die der Art.
      expect(st.ideal.bauplan).toBe(REFERENZ_AUSSEHEN[art].bauplan);
      expect(st.ideal.hornTyp).toBe(REFERENZ_AUSSEHEN[art].hornTyp);
      expect(st.ideal.kopfTyp).toBe(REFERENZ_AUSSEHEN[art].kopfTyp);
      // Das Ideal einer Art erfüllt den Standard einer anderen nur schlecht.
      for (const andere of SPIEL_ARTEN.filter((x) => x !== art)) expect(standardtreue(st.ideal, andere)).toBeLessThan(55);
    }
    expect(rassestandard('funkendrache').merkmale.find((m) => m.merkmal === 'farbton')).toMatchObject({ name: 'Grundton', ideal: 'Bernstein', erbgang: 'intermediaer' });
    // Erbgang-Ableitung aus `erbweise`: Element-Gene sind kodominant (nicht fälschlich „intermediär“), additive ebenso null.
    expect(erbweise(GEN_KATALOG.nachId.ELEM!)).toEqual({ art: 'kodominant' });
    expect(standardErbgang('funkendrache', GEN_KATALOG.nachId.ELEM!, 'feuer')).toBeNull();
    expect(standardErbgang('funkendrache', GEN_KATALOG.nachId.AGGR!, 'm+')).toBeNull();
    expect(standardErbgang('funkendrache', GEN_KATALOG.nachId.DORS!, 'keine')).toBe('rezessiv');
    expect(standardErbgang('lindwurm', GEN_KATALOG.nachId.TAIL!, 'keule')).toBe('dominant');
    expect(standardErbgang('funkendrache', GEN_KATALOG.nachId.WING!, 'w')).toBe('intermediaer');
  });

  it('Ideal-Allele sind im Wildbestand nur mäßig häufig: Ein Gründerpaar trägt praktisch nie alle', () => {
    for (const art of SPIEL_ARTEN) {
      const z = erzeugeZufall(21);
      let alle = 0;
      for (let i = 0; i < 300; i++) {
        const a = erzeugeGruender(art, z, { id: 'A' }).genom;
        const b = erzeugeGruender(art, z, { id: 'B' }).genom;
        const traegt = (g: typeof a, locus: string, allel: string) => genotyp(g, locus).includes(allel);
        if (Object.entries(IDEALSTANDARD[art]!.ideal).every(([l, al]) => traegt(a, l, al) || traegt(b, l, al))) alle++;
      }
      expect(alle / 300).toBeLessThan(0.05);
    }
  });

  it('Standardvergleich zeigt nur, was man sieht: verdeckte Träger eines rezessiven Ideal-Allels sehen aus wie Nicht-Träger', () => {
    const s = neuesSpiel(3);
    const d = stallDrachen(s)[0]!;
    const mit = (allele: string[]) => aendereDrache(s, d.id, { genom: setzeGenotyp(d.genom, 'DORS', allele) });
    const ohne = standardvergleich(mit(['stacheln', 'stacheln']), d.id);
    const traeger = standardvergleich(mit(['stacheln', 'keine']), d.id);
    const glatt = standardvergleich(mit(['keine', 'keine']), d.id);
    expect(traeger).toEqual(ohne);
    expect(ohne.art).toBe('funkendrache');
    expect(ohne.merkmale.find((m) => m.merkmal === 'rueckenTyp')).toMatchObject({ wert: 'Stacheln', ideal: 'glatt', stufe: 'abweichend', treffer: 0, erbgang: 'rezessiv' });
    expect(glatt.merkmale.find((m) => m.merkmal === 'rueckenTyp')).toMatchObject({ wert: 'glatt', stufe: 'erfuellt', treffer: 1 });
    expect(glatt.standardtreue).toBeGreaterThan(ohne.standardtreue);
    expect(glatt.erfuellt).toBe(ohne.erfuellt + 1);
    expect(ohne.zuchtziele).toBe(7);
    // Intermediäre Merkmale: Mischerbige liegen sichtbar dazwischen.
    const ton = (allele: string[]) => standardvergleich(aendereDrache(s, d.id, { genom: setzeGenotyp(d.genom, 'HUE', allele) }), d.id)
      .merkmale.find((m) => m.merkmal === 'farbton')!;
    expect(ton(['gold', 'gold']).wert).toBe('Gold');
    expect(ton(['gold', 'bernstein']).wert).toBe('zwischen Bernstein und Gold');
    expect(ton(['bernstein', 'bernstein'])).toMatchObject({ wert: 'Bernstein', stufe: 'erfuellt' });
    expect(ton(['gold', 'bernstein']).treffer).toBeGreaterThan(ton(['gold', 'gold']).treffer);
    // Albinos treffen keinen Grundton.
    const albino = standardvergleich(aendereDrache(s, d.id, { genom: setzeGenotyp(d.genom, 'ALB', ['a', 'a']) }), d.id);
    expect(albino.merkmale.find((m) => m.merkmal === 'farbton')).toMatchObject({ wert: 'weiß (ohne Farbe)', treffer: 0 });
    // Auch ohne eigenen Drachen (Zuchtbuch, Händler): der Idealdrache erfüllt alle Zuchtziele.
    for (const art of SPIEL_ARTEN) expect(vergleicheAussehen(rassestandard(art).ideal, art)).toMatchObject({ art, standardtreue: 100, erfuellt: 7, zuchtziele: 7 });
  });
});

describe('Basiswert und Korridor', () => {
  it('Korridor der Schau ±12 % (ADR 0021); Bindungsstufe verschiebt nur die Obergrenze', () => {
    expect(korridor(100, 20)).toEqual({ min: 88, max: 112 });
    // Scheu −2, Verbunden +2, Seelenband +4 Prozentpunkte
    expect(korridor(100, 19)).toEqual({ min: 88, max: 110 });
    expect(korridor(100, 50)).toEqual({ min: 88, max: 114 });
    expect(korridor(100, 80)).toEqual({ min: 88, max: 116 });
    // Eigenheiten verschieben ebenfalls nur o.
    expect(korridor(100, 20, 0.02)).toEqual({ min: 88, max: 114 });
    expect(KORRIDOR.schau).toEqual({ u: 0.12, o: 0.12 });
  });

  it('Erfahrung hebt den Basiswert um bis zu ERFAHRUNG.bonus, Stimmung wirkt spürbar auf die Tagesform', () => {
    const { s, ids, v } = rennstall();
    const d = s.drachen[ids[0]!]!;
    const b0 = basiswert({ ...d, erfahrung: { schau: 0, rennen: 0, zielschiessen: 0, kampf: 0 } }, v, s.woche);
    const b100 = basiswert({ ...d, erfahrung: { schau: 0, rennen: 100, zielschiessen: 100, kampf: 100 } }, v, s.woche);
    expect(b100.erfahrung).toBeCloseTo(1 + ERFAHRUNG.bonus, 9);
    expect(b100.basiswert / b0.basiswert).toBeCloseTo(1 + ERFAHRUNG.bonus, 2);
    const missmutig = basiswert({ ...d, stimmung: 'missmutig' }, v, s.woche).basiswert;
    const uebermuetig = basiswert({ ...d, stimmung: 'uebermuetig' }, v, s.woche).basiswert;
    const ruhig = basiswert({ ...d, stimmung: 'ruhig' }, v, s.woche).basiswert;
    expect(missmutig).toBeLessThan(ruhig);
    expect(uebermuetig).toBeGreaterThan(ruhig);
    expect(uebermuetig / missmutig).toBeGreaterThan(1.08);
    expect(uebermuetig / missmutig).toBeLessThan(1.15);
  });

  it('Rennen: bessere Leistungsgene → höherer Basiswert; Erschöpfung drückt die Tagesform', () => {
    const { s, ids, v } = rennstall();
    const d = s.drachen[ids[0]!]!;
    let schnell = { ...d, genom: d.genom };
    for (const l of ['SPD', 'AGI', 'END']) schnell = { ...schnell, genom: setzeGenotyp(schnell.genom, l, ['h5', 'h5']) };
    expect(basiswert(schnell, v, s.woche).basiswert).toBeGreaterThan(basiswert(d, v, s.woche).basiswert);
    expect(basiswert({ ...d, erschoepfung: 1 }, v, s.woche).basiswert).toBeLessThan(basiswert(d, v, s.woche).basiswert);
  });

  it('die Schau altert: Ab dem 15. Lebensjahr sinkt auch der Schau-Basiswert (ADR 0011)', () => {
    const s = neuesSpiel(4);
    const d = stallDrachen(s)[0]!;
    const v = veranstaltungenInWoche(1).find((x) => x.disziplin === 'schau' && x.liga === 'dorf')!;
    const imAlter = (jahre: number) => basiswert({ ...d, geschluepft: s.woche - jahre * WOCHEN_JE_JAHR }, v, s.woche);
    expect(imAlter(3).alter).toBe(1);
    expect(imAlter(6).basiswert).toBe(imAlter(3).basiswert);
    expect(imAlter(20).alter).toBeLessThan(1);
    expect(imAlter(20).basiswert).toBeLessThan(imAlter(3).basiswert);
    expect(imAlter(20).basiswert / imAlter(3).basiswert).toBeCloseTo(imAlter(20).alter, 2);
  });
});

describe('Starts und Nennungen je Festtag', () => {
  it('Nennung: Startgebühr, Vorbereitung fürs Minispiel; höchstens drei Starts je Festtag, je Drache einer', () => {
    const { s, ids, v } = rennstall();
    let t = s;
    const r = bereiteStartVor(t, v.id, ids[0]!);
    t = r.stand;
    expect(t.gestuet.geld).toBe(s.gestuet.geld - v.startgebuehr);
    const vb = r.vorbereitung;
    expect(vb.gegner).toHaveLength(7);
    // Vor dem Start sieht man von den Gegnern nur Name, Gestüt und Art (und frühere Begegnungen).
    expect(Object.keys(vb.gegner[0]!).sort()).toEqual(['art', 'aushaengeschild', 'bekannt', 'bekanntText', 'gestuet', 'name', 'rivale']);
    expect(vb.werte).toHaveProperty('geschwindigkeit');
    // Rennen werten direkt (ADR 0021): kein Korridor, dafür Strecke, Fahrwerte und Bezugszeiten fürs Minispiel.
    expect(vb.schau).toBeNull();
    expect(vb.aufgabe.disziplin).toBe('rennen');
    if (vb.aufgabe.disziplin === 'rennen') {
      expect(vb.aufgabe.bezug.ideal).toBeLessThan(vb.aufgabe.bezug.sauber);
      expect(vb.aufgabe.bezug.null).toBeGreaterThan(vb.aufgabe.bezug.sauber);
    }
    // Das Feld steht schon fest: die Gegner mit ihrer Zeit, Beste zuerst.
    expect(vb.feld).toHaveLength(7);
    for (let k = 1; k < vb.feld.length; k++) expect(vb.feld[k]!.ergebnis).toBeGreaterThanOrEqual(vb.feld[k - 1]!.ergebnis);
    expect(vb.fuehrung).toBe('selbst');
    expect(vb.start).toMatchObject({ fuehrung: 'selbst', festtag: v.festtag });
    expect(vb.personal).toMatchObject({ name: 'Stallbursche Jost', skill: 0, erwartungP: 0.4 });
    expect(vb.gemessen).toBe(false);
    expect(vb.drache.aussehen.bauplan).toBe('wyvern');
    expect(pruefeStart(t, v.id, ids[0]!)).toMatch(/schon angemeldet/);
    // Je Drache ein Start je Festtag – auch nicht in einer anderen Veranstaltung des Tages.
    const regional = rennen(s.woche, 'regional');
    expect(pruefeStart({ ...t, gestuet: { ...t.gestuet, ruf: 30 } }, regional.id, ids[0]!)).toMatch(/heute schon angemeldet/);
    const zweiter = bereiteStartVor(t, v.id, ids[1]!);
    expect(zweiter.vorbereitung.fuehrung).toBe('personal');
    t = zweiter.stand;
    t = bereiteStartVor(t, v.id, ids[2]!).stand;
    expect(pruefeStart(t, v.id, ids[3]!)).toMatch(/Alle 3 Anmeldungen/);
    expect(() => bereiteStartVor(t, v.id, ids[3]!)).toThrow();
    // Am nächsten Festtag ist wieder alles frei.
    const naechster = rennen(wocheMit('rennen', s.woche + 1));
    expect(pruefeStart({ ...t, woche: naechster.woche }, naechster.id, ids[3]!)).toBeNull();
    expect(nennungen(t, v.festtag)).toMatchObject({ frei: 0 });
  });

  it('nur Halbstarke und Ältere, keine Ruheständler, nur in der Woche der Veranstaltung, Liga nach Ruf', () => {
    const { s, v, ids } = rennstall();
    expect(pruefeStart(aendereDrache(s, ids[0]!, { status: 'ruhestand' }), v.id, ids[0]!)).toMatch(/Ruhestand/);
    const jung = fuegeTierHinzu(s, { geschlecht: 'weiblich', alter: 4 });
    expect(pruefeStart(jung.stand, v.id, jung.id)).toMatch(/zu jung/);
    const spaeter = rennen(wocheMit('rennen', v.woche + 1));
    expect(pruefeStart(s, spaeter.id, Object.keys(s.drachen)[0]!)).toMatch(/nicht in dieser Woche/);
    const regional = rennen(s.woche, 'regional');
    expect(pruefeStart(s, regional.id, ids[0]!)).toMatch(/Ruf 25/);
    expect(pruefeStart({ ...s, gestuet: { ...s.gestuet, ruf: 25 } }, regional.id, ids[0]!)).toBeNull();
    const koeniglich = rennen(s.woche, 'koeniglich');
    expect(pruefeStart({ ...s, gestuet: { ...s.gestuet, ruf: 59 } }, koeniglich.id, ids[0]!)).toMatch(/Ruf 60/);
    expect(pruefeStart({ ...s, gestuet: { ...s.gestuet, ruf: 60 } }, koeniglich.id, ids[0]!)).toBeNull();
    // Jede Art darf in der einheitlichen Schau starten.
    const schau = veranstaltungenInWoche(s.woche).find((x) => x.disziplin === 'schau' && x.liga === 'dorf')!;
    expect(pruefeStart(s, schau.id, ids[0]!)).toBeNull();
  });

  it('Rennen: Die Zeit aus dem Minispiel ist die Wertung; Personal und Werkzeuge liegen zwischen den Bezugsläufen', () => {
    const { s, ids, v } = rennstall(2);
    const a = bereiteStartVor(s, v.id, ids[0]!);
    const id = a.vorbereitung.start.id;
    if (a.vorbereitung.aufgabe.disziplin !== 'rennen') throw new Error('kein Rennen');
    const bezug = a.vorbereitung.aufgabe.bezug;
    expect(werteStartAus(a.stand, id, 0).ergebnis.ergebnis).toBeCloseTo(bezug.null, 1);
    expect(werteStartAus(a.stand, id, P_SAUBER).ergebnis.ergebnis).toBeCloseTo(bezug.sauber, 1);
    expect(werteStartAus(a.stand, id, 1).ergebnis.ergebnis).toBeCloseTo(bezug.ideal, 1);
    // Selbst geführt: genau die Zeit des Minispiels, auf Hundertstel; p misst sie am Bezug.
    const zeit = (bezug.sauber + bezug.ideal) / 2 + 0.004;
    const r = werteStartAus(a.stand, id, { zeit });
    const e = r.ergebnis;
    expect(e.ergebnis).toBe(Math.round(zeit * 100) / 100);
    expect(e.p).toBeGreaterThan(P_SAUBER);
    expect(e.p).toBeLessThan(1);
    expect(e.rangliste).toHaveLength(8);
    // Kürzer ist besser: Die Rangliste steigt an, der Platz zählt die schnelleren.
    for (let k = 1; k < 8; k++) expect(e.rangliste[k]!.ergebnis).toBeGreaterThanOrEqual(e.rangliste[k - 1]!.ergebnis);
    expect(e.platz).toBe(1 + e.rangliste.filter((x) => x.ergebnis < e.ergebnis).length);
    expect(e).toMatchObject({ liga: 'dorf', disziplin: 'rennen', veranstaltung: v.name, festtag: v.festtag, fuehrung: 'selbst', meisterschaft: false });
    expect(e.preisgeld).toBe(v.preisgeld[e.platz! - 1] ?? 0);
    expect(r.stand.gestuet.geld).toBe(a.stand.gestuet.geld + e.preisgeld);
    expect(r.stand.wettbewerb.offeneStarts).toHaveLength(0);
    expect(r.stand.wettbewerb.ergebnisse).toEqual([e]);
    expect(() => werteStartAus(r.stand, id, 0.5)).toThrow();
    // Der Kern traut dem Minispiel nicht blind.
    expect(() => werteStartAus(a.stand, id, { zeit: Number.NaN })).toThrow(/Rennzeit/);
    expect(() => werteStartAus(a.stand, id, { zeit: bezug.ideal * 0.5 })).toThrow(/zu schnell/);
    expect(() => werteStartAus(a.stand, id, { punkte: 10 })).toThrow(/Zeit/);
  });

  it('Zucht zählt im Rennen: Mit mittlerer Führung schlägt ein Drache mit 35 % mehr Rennwert jeden gleich gebauten schwächeren mit bester Führung', () => {
    // Bei gleicher Wendigkeit und Ausdauer reichen 35 % mehr Rennwert; hat der schwächere die viel bessere Ausdauer und
    // Wendigkeit (10 gegen 90), braucht es 45 %. Der Rennwert enthält sie schon zum Teil (ADR 0021).
    for (const [v, strecke] of [1, 4, 7].map((w) => rennen(wocheMit('rennen', w))).map((x) => [x, rennstrecke(1, x)] as const)) {
      fc.assert(fc.property(
        fc.double({ min: 15, max: 80, noNaN: true }), fc.double({ min: 0, max: 0.5, noNaN: true }),
        fc.record({ wendigkeit: fc.integer({ min: 10, max: 90 }), ausdauer: fc.integer({ min: 10, max: 90 }) }),
        fc.record({ wendigkeit: fc.integer({ min: 10, max: 90 }), ausdauer: fc.integer({ min: 10, max: 90 }) }),
        fc.boolean(),
        (schwach, mehr, ws, wk, gleicheWerte) => {
          const bezug = (werte: typeof ws, b: number) => alsLeistung('rennen', rennlauf.bezugszeiten(strecke, rennlauf.fahrwerte(werte, b, 'flug')));
          const faktor = gleicheWerte ? 1.35 + mehr : 1.45 + mehr;
          const starkeWerte = gleicheWerte ? ws : wk;
          expect(ergebnisBeiP('rennen', bezug(starkeWerte, schwach * faktor), 0.5)).toBeLessThan(ergebnisBeiP('rennen', bezug(ws, schwach), 1));
        },
      ), { numRuns: 30 });
      expect(v.disziplin).toBe('rennen');
    }
  });

  it('Garantie mit Bindung und Erfahrung: Seelenband und volle Erfahrung retten keinen klar unterlegenen Drachen', () => {
    const { s, ids, v } = rennstall(7);
    let stark = s.drachen[ids[0]!]!;
    for (const l of ['SPD', 'AGI', 'END']) stark = { ...stark, genom: setzeGenotyp(stark.genom, l, ['h5', 'h5']) };
    stark = { ...stark, bindung: 5, erfahrung: { schau: 0, rennen: 0, zielschiessen: 0, kampf: 0 }, stimmung: 'missmutig', entwicklung: voll(stark, 1) };
    const schwach = { ...s.drachen[ids[1]!]!, bindung: 100, erfahrung: { schau: 100, rennen: 100, zielschiessen: 100, kampf: 100 }, stimmung: 'uebermuetig' as const, entwicklung: voll(stark, 0.4) };
    const t: Spielstand = { ...s, drachen: { ...s.drachen, [stark.id]: stark, [schwach.id]: schwach } };
    // Beide selbst geführt (je in einem eigenen Spielstand, denn je Festtag führt man nur einen selbst).
    const a = bereiteStartVor(t, v.id, stark.id);
    const b = bereiteStartVor(t, v.id, schwach.id);
    expect(b.vorbereitung.einfluesse).toContainEqual(expect.objectContaining({ quelle: 'bindung', o: 0.04 }));
    expect(a.vorbereitung.einfluesse).toContainEqual(expect.objectContaining({ quelle: 'bindung', o: -0.02 }));
    const schwachBest = werteStartAus(b.stand, b.vorbereitung.start.id, 1).ergebnis;
    const starkMittel = werteStartAus(a.stand, a.vorbereitung.start.id, 0.5).ergebnis;
    expect(starkMittel.ergebnis).toBeLessThan(schwachBest.ergebnis);
    expect(starkMittel.platz!).toBeLessThan(schwachBest.platz!);
  });

  it('Schau: Das Ergebnis liegt immer im Korridor, Bindung und Eigenheiten berühren nie die Untergrenze', () => {
    const { s, ids, v } = schaustall(8);
    fc.assert(fc.property(
      fc.integer({ min: 0, max: 100 }), fc.integer({ min: 0, max: 100 }), fc.double({ min: 0, max: 1, noNaN: true }),
      fc.subarray(['angeber', 'draufgaenger', 'lampenfieber', 'eigensinnig'] as const),
      (bindung, erfahrung, p, eigen) => {
        const d = { ...s.drachen[ids[0]!]!, bindung, erfahrung: { schau: erfahrung, rennen: erfahrung, zielschiessen: erfahrung, kampf: erfahrung }, eigenheiten: eigen.map((id) => ({ id, aufgedeckt: null })) };
        const t = aendereDrache(s, d.id, d);
        const r = bereiteStartVor(t, v.id, d.id);
        if (!r.vorbereitung.schau) throw new Error('Die Schau hat einen Korridor.');
        const { basiswert: b, korridor: k } = r.vorbereitung.schau;
        expect(k.min).toBeCloseTo(b * (1 - KORRIDOR.schau.u), 1);
        expect(k.max).toBeGreaterThanOrEqual(k.min);
        expect(k.max).toBeLessThanOrEqual(b * (1 + KORRIDOR.schau.o + 0.04 + 0.05) + 0.1);
        // Auch das Rauschen bleibt im Korridor.
        const e = werteStartAus(r.stand, r.vorbereitung.start.id, p).ergebnis;
        expect(e.ergebnis).toBeGreaterThanOrEqual(k.min);
        expect(e.ergebnis).toBeLessThanOrEqual(k.max);
        expect(e.korridor).toEqual(k);
      },
    ), { numRuns: 60 });
    // Zeit und Punkte gibt es in der Schau nicht.
    const r = bereiteStartVor(s, v.id, ids[0]!);
    expect(() => werteStartAus(r.stand, r.vorbereitung.start.id, { zeit: 30 })).toThrow(/Vorführung/);
  });

  it('Eigenheiten im Wettbewerb: Draufgänger im Rennen, Lampenfieber nur beim ersten Start der Saison (ADR 0037)', () => {
    const { s, ids, v } = rennstall(9);
    const id = ids[0]!;
    const mit = (eigen: Drache['eigenheiten']) => aendereDrache(s, id, { bindung: 30, eigenheiten: eigen });
    // Im Rennen verschieben Eigenheiten das Grundtempo (ADR 0021).
    const tempo = (x: ReturnType<typeof bereiteStartVor>['vorbereitung']) => (x.aufgabe.disziplin === 'rennen' ? x.aufgabe.fahrwerte.reise : Number.NaN);
    const ohne = tempo(bereiteStartVor(mit([]), v.id, id).vorbereitung);
    const drauf = bereiteStartVor(mit([{ id: 'draufgaenger', aufgedeckt: null }]), v.id, id).vorbereitung;
    expect(tempo(drauf)).toBeGreaterThan(ohne);
    expect(drauf.einfluesse).toContainEqual(expect.objectContaining({ text: 'unbekannte Eigenheit', o: 0.02 }));
    const bekannt = bereiteStartVor(mit([{ id: 'draufgaenger', aufgedeckt: { woche: 0, quelle: 'vorhaben' } }]), v.id, id).vorbereitung;
    expect(bekannt.einfluesse).toContainEqual(expect.objectContaining({ text: 'Draufgänger' }));
    // Angeber wirkt nur in der Schau.
    expect(tempo(bereiteStartVor(mit([{ id: 'angeber', aufgedeckt: null }]), v.id, id).vorbereitung)).toBe(ohne);
    // Lampenfieber: wirkt beim 1. Start der Saison, nach 1 früherem Start in dieser Saison nicht mehr.
    const lampe = mit([{ id: 'lampenfieber', aufgedeckt: null }]);
    expect(korridorEinfluesse(lampe, lampe.drachen[id]!, v)).toContainEqual(expect.objectContaining({ o: -0.03 }));
    const frueher = { ...lampe, wettbewerb: { ...lampe.wettbewerb, ergebnisse: [{ ...werteStartAus(bereiteStartVor(lampe, v.id, id).stand, `S${lampe.naechsteNummer}`, 0.5).ergebnis }] } };
    expect(korridorEinfluesse(frueher, frueher.drachen[id]!, v).some((e) => e.o === -0.03)).toBe(false);
  });

  it('nach dem Start: Erfahrung, Lebensbuch, Bindung nur beim selbst geführten Start, Urkunde und Pokal beim Sieg', () => {
    const { s, ids, v } = rennstall(10);
    let stark = s.drachen[ids[0]!]!;
    for (const l of ['SPD', 'AGI', 'END']) stark = { ...stark, genom: setzeGenotyp(stark.genom, l, ['h5', 'h5']) };
    stark = { ...stark, bindung: 40, entwicklung: voll(stark, 1) };
    const t = aendereDrache(s, stark.id, stark);
    const a = bereiteStartVor(t, v.id, stark.id);
    const selbst = werteStartAus(a.stand, a.vorbereitung.start.id, 0.5);
    const d = selbst.stand.drachen[stark.id]!;
    expect(selbst.ergebnis.platz).toBe(1);
    expect(selbst.ergebnis.erfahrung).toBeGreaterThan(5);
    expect(d.erfahrung.rennen).toBeCloseTo(stark.erfahrung.rennen + selbst.ergebnis.erfahrung, 6);
    expect(d.bindung).toBeGreaterThan(stark.bindung);
    expect(d.lebensbuch.map((e) => e.art)).toEqual(expect.arrayContaining(['ersterStart', 'sieg']));
    expect(d.titel).toHaveLength(1);
    expect(selbst.stand.post.at(-1)).toMatchObject({ art: 'urkunde', drachenId: stark.id, veranstaltungId: v.id, gelesen: false });
    expect(pokale(selbst.stand)).toEqual([expect.objectContaining({ drachenId: stark.id, platz: 1, art: 'gold', veranstaltungId: v.id, woche: v.woche, liga: 'dorf', veranstaltung: v.name })]);
    expect(pokale(selbst.stand, ids[1]!)).toEqual([]);
    const coach = werteStartAus(a.stand, a.vorbereitung.start.id, 'coach');
    expect(coach.stand.drachen[stark.id]!.bindung).toBe(stark.bindung);
    expect(coach.ergebnis).toMatchObject({ quelleP: 'coach', fuehrung: 'personal' });
    // Ein vom Personal geführter Start stärkt die Bindung nicht.
    const personal = bereiteStartVor(t, v.id, stark.id, { fuehrung: 'personal' });
    expect(werteStartAus(personal.stand, personal.vorbereitung.start.id, 'coach').stand.drachen[stark.id]!.bindung).toBe(stark.bindung);
  });

  it('Meistertitel bei der Meisterschaft, Champion nach der dritten', () => {
    const { s, ids } = rennstall(11);
    let stark = s.drachen[ids[0]!]!;
    for (const l of ['SPD', 'AGI', 'END']) stark = { ...stark, genom: setzeGenotyp(stark.genom, l, ['h5', 'h5']) };
    stark = { ...stark, entwicklung: voll(stark, 1) };
    let t = aendereDrache(s, stark.id, stark);
    let siege = 0;
    for (let w = t.woche; siege < 4 && w < t.woche + 30; w++) {
      const r = veranstaltungenInWoche(w).find((x) => x.disziplin === 'rennen' && x.liga === 'dorf');
      if (!r) continue;
      const a = bereiteStartVor({ ...t, woche: w }, r.id, stark.id);
      const e = werteStartAus(a.stand, a.vorbereitung.start.id, 1);
      t = { ...e.stand, woche: s.woche };
      if (e.ergebnis.platz === 1) siege++;
      if (r.meisterschaft) {
        expect(e.ergebnis).toMatchObject({ platz: 1, meisterschaft: true, preisgeld: Math.round(190 * 1.5) });
        expect(t.drachen[stark.id]!.titel.map(titelName)).toContain('Dorfmeister im Rennen');
        expect(t.post.at(-1)!.text).toMatch(/Dorfmeister im Rennen/);
        expect(pokale(t).at(-1)).toMatchObject({ meisterschaft: true });
      }
    }
    expect(siege).toBe(4);
    const titel = t.drachen[stark.id]!.titel.map(titelName);
    expect(titel).not.toContain('Champion');
    // Zwei Meisterschaften früherer Jahre dazu: Die nächste gewonnene macht ihn zum Champion, samt Eintrag im Lebensbuch
    const meister = t.wettbewerb.ergebnisse.find((e) => e.meisterschaft && e.platz === 1)!;
    const rennen = veranstaltungenInWoche(meister.woche).find((x) => x.disziplin === 'rennen' && x.liga === 'dorf')!;
    const vorher = { ...s, drachen: { ...s.drachen, [stark.id]: stark }, woche: rennen.woche, wettbewerb: { ...s.wettbewerb, ergebnisse: [1, 2].map((n) => ({ ...meister, startId: `F${n}`, veranstaltungId: `frueher-${n}`, festtag: `frueher-${n}`, woche: meister.woche - 3 * n })) } };
    const a = bereiteStartVor(vorher, rennen.id, stark.id);
    const dritte = werteStartAus(a.stand, a.vorbereitung.start.id, 1).stand.drachen[stark.id]!;
    expect(dritte.titel.map(titelName)).toContain('Champion');
    expect(dritte.lebensbuch.at(-1)!.text).toBe('Titel: Champion nach 3 gewonnenen Meisterschaften.');
    expect(titel).toContain('Dorfmeister im Rennen');
    // Titel ohne Jahr, jeder höchstens einmal (Spieltest 2, Nr. 20)
    expect(titel.filter((x) => /Jahr/.test(x))).toEqual([]);
    expect(new Set(titel).size).toBe(titel.length);
  });

  it('Personal: Stallbursche mit Erwartungswert 0,40, Coaches 0,40 + 0,05 je Skill-Punkt; Streuung sinkt mit dem Skill', () => {
    const z = erzeugeZufall(4);
    const statistik = (skill: number) => {
      const werte = Array.from({ length: 4000 }, () => coachP(skill, z));
      const mittel = werte.reduce((a, b) => a + b, 0) / werte.length;
      const streuung = Math.sqrt(werte.reduce((a, b) => a + (b - mittel) ** 2, 0) / werte.length);
      return { mittel, streuung };
    };
    const s0 = statistik(0);
    const s3 = statistik(3);
    const s10 = statistik(10);
    expect(Math.abs(s0.mittel - 0.4)).toBeLessThan(0.02);
    expect(Math.abs(s3.mittel - 0.55)).toBeLessThan(0.02);
    expect(s10.mittel).toBeGreaterThan(0.85);
    expect(s10.streuung).toBeLessThan(s3.streuung);
    expect(s3.streuung).toBeLessThan(s0.streuung);
  });

  it('Assistenzmodus gilt nur für den selbst geführten Start; Personal-Starts sind kein Minispiel', () => {
    const { s, ids, v } = rennstall(5);
    const a = bereiteStartVor(s, v.id, ids[0]!);
    expect(werteStartAus(a.stand, a.vorbereitung.start.id, 'coach').ergebnis.quelleP).toBe('coach');
    const assistiert = bereiteStartVor(setzeAssistenzmodus(s, true), v.id, ids[0]!);
    expect(assistiert.vorbereitung.assistenzmodus).toBe(true);
    const e = werteStartAus(assistiert.stand, assistiert.vorbereitung.start.id, 1).ergebnis;
    expect(e).toMatchObject({ quelleP: 'assistenz', fuehrung: 'selbst' });
    expect(Math.abs(e.p - 0.5)).toBeLessThan(0.15);
    const zweiter = bereiteStartVor(assistiert.stand, v.id, ids[1]!);
    expect(zweiter.vorbereitung).toMatchObject({ fuehrung: 'personal', assistenzmodus: false });
    expect(() => werteStartAus(zweiter.stand, zweiter.vorbereitung.start.id, 0.9)).toThrow(/Personal/);
    expect(werteStartAus(zweiter.stand, zweiter.vorbereitung.start.id, 'coach').ergebnis).toMatchObject({ quelleP: 'coach', fuehrung: 'personal' });
  });

  it('jeder Start darf selbst geführt werden; vorgeschlagen ist es nur beim ersten (ADR 0068)', () => {
    const { s, ids, v } = rennstall(12);
    expect(vorgeschlageneFuehrung(s, v.festtag)).toBe('selbst');
    let t = bereiteStartVor(s, v.id, ids[0]!, { fuehrung: 'personal' }).stand;
    expect(vorgeschlageneFuehrung(t, v.festtag)).toBe('selbst');
    t = bereiteStartVor(t, v.id, ids[1]!).stand;
    expect(vorgeschlageneFuehrung(t, v.festtag)).toBe('personal');
    t = bereiteStartVor(t, v.id, ids[2]!, { fuehrung: 'selbst' }).stand;
    const [erster, zweiter, dritter] = t.wettbewerb.offeneStarts;
    expect(offeneSelbstStarts(t, v.festtag)).toEqual([zweiter!.id, dritter!.id]);
    expect(pruefeFuehrung(t, erster!.id)).toBeNull();
    t = setzeFuehrung(t, erster!.id, 'selbst');
    expect(offeneSelbstStarts(t, v.festtag)).toHaveLength(NENNUNGSLIMIT);
    // Jeder selbst geführte Start zählt und stärkt die Bindung seines Drachen.
    for (const start of [erster!, zweiter!, dritter!]) {
      const vorher = t.drachen[start.drachenId]!.bindung;
      const r = werteStartAus(t, start.id, 0.6);
      expect(r.ergebnis.fuehrung).toBe('selbst');
      t = r.stand;
      expect(t.drachen[start.drachenId]!.bindung).toBeGreaterThan(vorher);
      expect(pruefeFuehrung(t, start.id)).toMatch(/nicht mehr offen/);
    }
    // Auch ein gewerteter selbst geführter Start zählt für den Vorschlag.
    expect(vorgeschlageneFuehrung(t, v.festtag)).toBe('personal');
  });

  it('offene Starts löst am Wochenende das Personal auf; das Gegnerfeld ist fest je Veranstaltung', () => {
    const { s, ids, v } = rennstall(6);
    const a = bereiteStartVor(s, v.id, ids[0]!);
    const { stand, bericht } = beendeWoche(a.stand);
    expect(stand.wettbewerb.offeneStarts).toHaveLength(0);
    expect(stand.wettbewerb.ergebnisse[0]).toMatchObject({ drachenId: ids[0], quelleP: 'coach', fuehrung: 'personal' });
    expect(bericht.ereignisse.some((e) => e.art === 'wettbewerb')).toBe(true);
    expect(gegnerfeld(1, v, OHNE_GRAD)).toEqual(gegnerfeld(1, v, OHNE_GRAD));
    expect(gegnerfeld(1, v, OHNE_GRAD)).not.toEqual(gegnerfeld(2, v, OHNE_GRAD));
  });
});

describe('NPC-Felder (Rivalen-Gestüte, aus dem Standard abgeleitet)', () => {
  const zweiJahre = [1, 2].flatMap((j) => festtageImJahr(j)).flatMap((f) => f.veranstaltungen);
  const probe = (liga: Veranstaltung['liga'], i: number, disziplin: Veranstaltung['disziplin'] = 'schau'): Veranstaltung => ({
    id: `Probe-${liga}-${disziplin}-${i}`, woche: 0, name: 'Probe', disziplin, modus: disziplin === 'kampf' ? 'liga' : 'feld', liga, strecke: 'sprint', startgebuehr: 0, preisgeld: [],
    ...(disziplin === 'rennen' ? { rennklasse: 'flug' as const } : {}),
    rufMindestens: 0, festtag: 'Probe', meisterschaft: false,
  });

  it('sieben der acht Rivalen-Gestüte je Veranstaltung (Bodenrennen mit Lindwurm-Gastgestüten); Ergebnis im Korridor', () => {
    for (const v of zweiJahre) {
      const feld = gegnerfeld(5, v, OHNE_GRAD);
      expect(feld).toHaveLength(7);
      expect(new Set(feld.map((g) => g.gestuet)).size).toBe(7);
      // Bodenrennen (ADR 0044): Rivalen plus `rennGaeste` Lindwurm-Gastgestüte; sonst nur Rivalen
      const gaeste = v.rennklasse === 'boden' ? NPC_FELD[v.liga].rennGaeste.boden : 0;
      const lindwurmGaeste = GAST_GESTUETE.filter((x) => x.schwerpunkt === 'lindwurm').map((x) => x.name);
      expect(feld.filter((g) => g.gast)).toHaveLength(gaeste);
      for (const g of feld) expect(g.gast ? lindwurmGaeste : RIVALEN.map((r) => r.name)).toContain(g.gestuet);
      const [eMin, eMax] = NPC_FELD[v.liga].erfahrung;
      for (const g of feld) {
        expect(SPIEL_ARTEN).toContain(g.art);
        expect(g.erfahrung).toBeGreaterThanOrEqual(eMin);
        expect(g.erfahrung).toBeLessThanOrEqual(eMax);
        expect(['vertraut', 'verbunden', 'seelenband']).toContain(g.bindungsstufe);
        expect(g.p).toBeGreaterThanOrEqual(0);
        expect(g.p).toBeLessThanOrEqual(1);
        if (v.disziplin !== 'schau') {
          expect(g.korridor).toBeNull();
          continue;
        }
        // Schau: Bindung verschiebt nur die Obergrenze, die Garantie gilt auch gegen NPCs.
        const k = g.korridor!;
        expect(k.min).toBeCloseTo(g.basiswert * (1 - KORRIDOR.schau.u), 0);
        expect(k.max).toBeGreaterThanOrEqual(g.basiswert * (1 + KORRIDOR.schau.o) - 0.1);
        expect(g.ergebnis).toBeGreaterThanOrEqual(k.min);
        expect(g.ergebnis).toBeLessThanOrEqual(k.max);
        expect(g.erwartet).toBeGreaterThanOrEqual(k.min);
        expect(g.erwartet).toBeLessThanOrEqual(k.max);
      }
    }
  });

  it('verborgene Tagesform: etwa ± 3 %; in der Schau nur innerhalb des Korridors', () => {
    const abweichungen: number[] = [];
    let paare = 0;
    for (const v of zweiJahre) {
      const feld = gegnerfeld(8, v, OHNE_GRAD);
      // Relative Abweichung vom erwarteten Ergebnis (die Punkte des Schießens sind gerundet).
      // Im Kampf entsteht das Ergebnis aus der Paarung (Sieg plus Punkte); dort ist die Tagesform kein Anteil (kampf.test.ts).
      if (v.disziplin !== 'zielschiessen' && v.disziplin !== 'kampf') for (const g of feld) abweichungen.push(Math.abs(g.ergebnis - g.erwartet) / Math.abs(v.disziplin === 'schau' ? g.basiswert : g.erwartet));
      if (v.disziplin !== 'schau') continue;
      for (const a of feld) {
        for (const b of feld) {
          if (a.korridor!.min > b.korridor!.max) {
            paare++;
            expect(a.ergebnis).toBeGreaterThan(b.ergebnis);
          }
        }
      }
    }
    expect(paare).toBeGreaterThan(50);
    const grenze = NPC_TAGESFORM.max + 0.02;
    expect(Math.max(...abweichungen)).toBeLessThanOrEqual(grenze);
    // Sie wirkt tatsächlich: Bei vielen Gegnern weicht das Ergebnis spürbar von der Erwartung ab.
    expect(abweichungen.filter((x) => x > 0.01).length / abweichungen.length).toBeGreaterThan(0.3);
  });

  it('Rennen: Wyvern sind die schnellsten NPCs, höhere Ligen locken Rennspezialisten an', () => {
    const rennen = zweiJahre.filter((v) => v.disziplin === 'rennen');
    const nachArt = new Map<ArtId, number[]>();
    for (const v of rennen.filter((x) => x.liga === 'dorf')) for (const g of gegnerfeld(9, v, OHNE_GRAD)) nachArt.set(g.art, [...(nachArt.get(g.art) ?? []), g.basiswert]);
    const mittel = (art: ArtId) => { const x = nachArt.get(art) ?? []; return x.reduce((a, b) => a + b, 0) / x.length; };
    expect(mittel('wyvern')).toBeGreaterThan(mittel('funkendrache'));
    expect(mittel('funkendrache')).toBeGreaterThan(mittel('glutdrache'));
    const anteilWyvern = (liga: Veranstaltung['liga']) => {
      const g = rennen.filter((v) => v.liga === liga).flatMap((v) => gegnerfeld(9, v, OHNE_GRAD));
      return g.filter((x) => x.art === 'wyvern').length / g.length;
    };
    expect(anteilWyvern('regional')).toBeGreaterThan(anteilWyvern('dorf'));
    expect(anteilWyvern('koeniglich')).toBeGreaterThan(anteilWyvern('dorf'));
  });

  it('Liga-Leiter: Dorf < Regional < Königlich in Schau und Rennen; Königlich gut 25 % über einem gepflegten Wildtier', () => {
    const kennzahlen = (liga: Veranstaltung['liga'], disziplin: Veranstaltung['disziplin']) => {
      const b = Array.from({ length: 60 }, (_, i) => gegnerfeld(3, probe(liga, i, disziplin), OHNE_GRAD)).flat().map((g) => g.basiswert);
      const m = b.reduce((x, y) => x + y, 0) / b.length;
      return { mittel: m, variation: Math.sqrt(b.reduce((x, y) => x + (y - m) ** 2, 0) / b.length) / m };
    };
    for (const disziplin of ['schau', 'rennen'] as const) {
      const [d, r, k] = (['dorf', 'regional', 'koeniglich'] as const).map((l) => kennzahlen(l, disziplin));
      expect(r!.mittel).toBeGreaterThan(d!.mittel * 1.1);
      expect(k!.mittel).toBeGreaterThan(r!.mittel * 1.05);
      expect(r!.variation).toBeLessThan(d!.variation);
    }
    // Schau: aus dem Idealwert der Art abgeleitet (Anteil je Liga · Erfahrung).
    const schau = kennzahlen('koeniglich', 'schau').mittel;
    expect(schau / (schauIdealwert('funkendrache') * NPC_FELD.koeniglich.schau.mittel)).toBeGreaterThan(1.02);
    // Obergrenze: die Erfahrung der Gegner (bis `ERFAHRUNG.bonus`, ADR 0040)
    expect(schau / (schauIdealwert('funkendrache') * NPC_FELD.koeniglich.schau.mittel)).toBeLessThan(1 + ERFAHRUNG.bonus);
    // Gut gehaltene Wild-Funkendrachen (Glanz 0,9, Präsentation 0,5, ohne Erfahrung).
    const z = erzeugeZufall(31);
    const wild = Array.from({ length: 80 }, (_, i) => ({
      ...erzeugeWildDrache('funkendrache', z, { id: `K${i}`, name: 'K', woche: 100, alter: 40, herkunft: 'markt', bindung: 30, trainiert: 0.25 }),
      glanz: 0.9, praesentation: 0.5,
    })).map((d) => basiswert(d, { ...probe('dorf', 0), woche: 100 }, 100).basiswert);
    const gut = quantil(wild, 0.75);
    expect(schau / gut).toBeGreaterThan(1.2);
    expect(schau / gut).toBeLessThan(1.4);
    const vertraut = Array.from({ length: 60 }, (_, i) => gegnerfeld(3, probe('dorf', i), OHNE_GRAD)).flat();
    expect(vertraut.filter((g) => g.bindungsstufe === 'vertraut').length / vertraut.length).toBeGreaterThan(0.6);
  });

  it('die Werte der Arten passen zum Genetik-Katalog (gut gehaltene, erzeugte Tiere)', () => {
    const z = erzeugeZufall(77);
    for (const art of SPIEL_ARTEN) {
      const tiere = Array.from({ length: 80 }, (_, i) => erzeugeWildDrache(art, z, { id: `K${i}`, name: 'K', woche: 100, alter: 40, herkunft: 'markt', bindung: 30, trainiert: 0.25 }));
      const mittel = (f: (d: Drache) => number) => tiere.reduce((x, d) => x + f(d), 0) / tiere.length;
      const tabelle = NPC_ARTWERTE[art]!;
      for (const [attribut, wert] of Object.entries(tabelle)) {
        // Gelassenheit, Mut und Aggression sind Wesen: Potenzial statt Ausprägung.
        const wesen = attribut === 'gelassenheit' || attribut === 'mut' || attribut === 'aggression';
        const ist = (d: Drache) => (wesen ? phaenotypVon(d).potenzial[attribut] : auspraegung(d, 100)[attribut as Leistungsattribut]);
        expect(Math.abs(mittel(ist) - wert)).toBeLessThan(5);
      }
      for (const k of RENNKLASSE_REIHENFOLGE) expect(rennwert(tabelle, 'sprint', k)).toBeGreaterThan(0);
      // Der Idealwert liegt deutlich über einem gepflegten Wildtier derselben Art.
      const schau = { ...probe('dorf', 0, 'schau'), woche: 100 };
      expect(schauIdealwert(art)).toBeGreaterThan(1.15 * mittel((d) => basiswert({ ...d, glanz: 0.9, praesentation: 0.5 }, schau, 100).basiswert));
    }
  });

  it('die Gründer sind in der Dorfliga von Anfang an Podestkandidaten, in der Regionalliga auch trainiert noch nicht', () => {
    const dorf: string[] = [];
    let regionalPodest = 0;
    let regionalStarts = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const s = gemessen({ ...neuesSpiel(seed), woche: 1, gestuet: { ...neuesSpiel(seed).gestuet, ruf: 100 } });
      for (const d of stallDrachen(s).filter((x) => x.herkunft === 'start')) {
        const v = veranstaltungFuer(s, festtagInWoche(1)!.id, 'dorf', 'schau', d.id)!;
        dorf.push(startaussicht(s, v.id, d.id).einschaetzung);
        // Ein Jahr Training: Glanz, Präsentation, Erfahrung, Bindung „Verbunden“.
        const trainiert = aendereDrache(s, d.id, { glanz: 0.9, praesentation: 0.6, erfahrung: { schau: 40, rennen: 10, zielschiessen: 10, kampf: 0 }, bindung: 55 });
        for (const f of festtageImJahr(2)) {
          for (const v of f.veranstaltungen.filter((x) => x.liga === 'regional' && x.disziplin === 'schau')) {
            const a = startaussicht({ ...trainiert, woche: f.woche }, v.id, d.id);
            regionalStarts++;
            if (a.zahlen!.stufen[1]!.platz <= 3) regionalPodest++;
          }
        }
      }
    }
    const podest = dorf.filter((e) => e === 'favorit' || e === 'podium').length / dorf.length;
    // Etwa die Hälfte „Podestkandidat“ oder „Favorit“ (gemessen 0,55).
    expect(podest).toBeGreaterThanOrEqual(0.5);
    expect(dorf.filter((e) => e === 'chancenlos').length / dorf.length).toBeLessThanOrEqual(0.1);
    expect(regionalPodest / regionalStarts).toBeLessThan(0.1);
  });

  it('Dorfschau: Die Gründer gewinnen nicht unabhängig vom Spiel – p macht Plätze aus', () => {
    let entscheidend = 0;
    let alle = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const t = gemessen({ ...neuesSpiel(seed), woche: 1 });
      const v = veranstaltungenInWoche(1).find((x) => x.disziplin === 'schau' && x.liga === 'dorf')!;
      for (const d of stallDrachen(t)) {
        const a = startaussicht(t, v.id, d.id).zahlen!;
        alle++;
        if (a.stufen[0]!.platz - a.stufen[2]!.platz >= 1) entscheidend++;
      }
    }
    expect(entscheidend / alle).toBeGreaterThan(0.6);
  });
});

describe('Startaussicht vor der Nennung (ADR 0001, 0014)', () => {
  it('ohne Messstand nur die Einschätzung in Worten und die Gegner (Gestüt und Art)', () => {
    const { s, ids, v } = rennstall(4);
    const t = tiefFrieren(s);
    const a = startaussicht(t, v.id, ids[0]!);
    expect(a.grund).toBeNull();
    expect(a.gemessen).toBe(false);
    expect(a.zahlen).toBeNull();
    expect(a.gegner).toHaveLength(7);
    expect(a.gegner.map((g) => [g.gestuet, g.art])).toEqual(gegnerfeld(t.zufall.seed, v, OHNE_GRAD).map((g) => [g.gestuet, g.art]));
    for (const g of a.gegner) {
      // ein Aushängeschild (ADR 0027) trägt nur Name und Aussehen, keine Zahlen des Starts
      expect(g).toEqual({ name: expect.any(String), gestuet: expect.any(String), rivale: g.rivale, art: expect.any(String), aushaengeschild: g.aushaengeschild, bekannt: null, bekanntText: null });
      if (g.aushaengeschild) expect(g.name).toBe(g.aushaengeschild.imJahr.schild.name);
    }
    expect(a.text).not.toMatch(/\d/);
    expect(a.teilnehmer).toBe(8);
    expect(a.startgebuehr).toBe(v.startgebuehr);
  });

  it('mit Messstand: Basiswert, Korridor, Plätze bei p = 0,3 / 0,5 / 0,8 und mit dem Personal – ohne den Spielstand zu ändern', () => {
    const { s, ids, v } = rennstall(4);
    const t = tiefFrieren(gemessen(s));
    const a = startaussicht(t, v.id, ids[0]!);
    expect(a.gemessen).toBe(true);
    const z = a.zahlen!;
    expect(z.stufen.map((x) => [x.p, x.name])).toEqual([[0.3, 'schwach'], [0.5, 'durchschnittlich'], [0.8, 'geübt']]);
    const plaetze = [z.schlechtestenfalls, ...z.stufen.map((x) => x.platz), z.bestenfalls];
    expect(plaetze).toEqual([...plaetze].sort((x, y) => y - x));
    for (const x of z.stufen) expect(x.preisgeld).toBe(v.preisgeld[x.platz - 1] ?? 0);
    expect(z.personal).toMatchObject({ p: 0.4, name: 'Stallbursche Jost' });
    expect(a.text).toMatch(/Platz/);
    // Dieselben Werte wie nach der Nennung; das Ergebnis liegt bis auf Rauschen und Tagesform nah am vorhergesagten Platz.
    const n = bereiteStartVor(t, v.id, ids[0]!);
    expect(n.vorbereitung.basiswert).toBe(z.basiswert);
    expect(n.vorbereitung.schau?.korridor ?? null).toEqual(z.korridor);
    expect(n.vorbereitung.gemessen).toBe(true);
    for (const x of z.stufen) {
      const e = werteStartAus(n.stand, n.vorbereitung.start.id, x.p).ergebnis;
      expect(Math.abs(e.platz! - x.platz)).toBeLessThanOrEqual(2);
    }
    // Eine Talentspäherin der Stufe 3 ersetzt den Messstand.
    const expertin = { ...s, personal: [...s.personal, { id: 'm', name: 'Marga', rolle: 'wissenschaftler' as const, fach: 'talentspaeher' as const, stufe: 3, gehalt: 35 }] };
    expect(startaussicht(expertin, v.id, ids[0]!).gemessen).toBe(true);
    expect(startaussicht({ ...expertin, personal: expertin.personal.map((p) => ({ ...p, stufe: Math.min(p.stufe, 2) })) }, v.id, ids[0]!).gemessen).toBe(false);
  });

  it('Einschätzung: Favorit, chancenlos; Grund wie bei pruefeStart; gewertete eigene Starts zählen mit', () => {
    const { s, ids, v } = rennstall(3);
    const t = gemessen(starkUndSchwach(s, ids));
    const favorit = startaussicht(t, v.id, ids[0]!);
    expect(favorit.einschaetzung).toBe('favorit');
    expect(favorit.zahlen!.schlechtestenfalls).toBe(1);
    expect(favorit.text).toMatch(/^Favorit: Platz 1 von 8, fast unabhängig vom Spiel\.$/);
    expect(startaussicht(starkUndSchwach(s, ids), v.id, ids[0]!).text).toBe('Favorit.');
    const chancenlos = startaussicht(t, v.id, ids[1]!);
    expect(chancenlos.einschaetzung).toBe('chancenlos');
    expect(chancenlos.zahlen!.bestenfalls).toBe(8);
    expect(chancenlos.text).toMatch(/^Chancenlos: bestenfalls Platz 8 von 8/);
    const jung = fuegeTierHinzu(t, { art: 'wyvern', geschlecht: 'weiblich', alter: 4 });
    expect(startaussicht(jung.stand, v.id, jung.id).grund).toBe(pruefeStart(jung.stand, v.id, jung.id));
    expect(startaussicht(jung.stand, v.id, jung.id).grund).toMatch(/zu jung/);
    // Nach dem gewerteten Sieg des Starken steht er mit in der Rangliste.
    const a = bereiteStartVor(t, v.id, ids[0]!);
    const nach = werteStartAus(a.stand, a.vorbereitung.start.id, 0.5).stand;
    const danach = startaussicht(nach, v.id, ids[2]!);
    expect(danach.teilnehmer).toBe(9);
    expect(danach.zahlen!.bestenfalls).toBeGreaterThanOrEqual(2);
    expect(startaussicht(nach, v.id, ids[0]!).grund).toMatch(/schon angemeldet/);
  });

  it('Begegnungen: Je Gegner-Gestüt merkt sich das Spiel das letzte Ergebnis in Liga und Disziplin', () => {
    const { s, ids, v } = rennstall(14);
    const a = bereiteStartVor(s, v.id, ids[0]!);
    const r = werteStartAus(a.stand, a.vorbereitung.start.id, 0.5);
    const rangliste = r.ergebnis.rangliste;
    const npc = rangliste.find((x) => !x.eigen)!;
    const b = letzteBegegnung(r.stand, npc, 'dorf', 'rennen')!;
    expect(b).toMatchObject({
      rivale: rivaleVon(npc), drache: npc.name, art: npc.art, ergebnis: npc.ergebnis,
      platz: 1 + rangliste.filter((x) => x.ergebnis < npc.ergebnis).length,
      teilnehmer: 8, unserPlatz: r.ergebnis.platz, veranstaltungId: v.id, woche: v.woche,
    });
    expect(Object.keys(r.stand.wettbewerb.begegnungen)).toHaveLength(7);
    expect(letzteBegegnung(r.stand, npc, 'dorf', 'schau')).toBeNull();
    expect(letzteBegegnung(r.stand, npc, 'regional', 'rennen')).toBeNull();
    // Am nächsten Festtag zeigt die Startaussicht die letzte Begegnung je Gestüt.
    const naechstes = rennen(wocheMit('rennen', s.woche + 1));
    const aussicht = startaussicht({ ...r.stand, woche: naechstes.woche }, naechstes.id, ids[1]!);
    const bekannt = aussicht.gegner.filter((g) => g.bekannt !== null);
    expect(bekannt.length).toBeGreaterThanOrEqual(6);
    for (const g of bekannt) {
      expect(gestuetsName(g.bekannt!)).toBe(g.gestuet);
      expect(g.bekanntText).toMatch(/^Frühling, Jahr 1: .* auf Platz \d von 8 mit (\d+:)?\d+,\d\d( s)?, wir auf Platz \d$/);
    }
    // Andere Liga: noch keine Begegnung.
    const regional = rennen(naechstes.woche, 'regional');
    const hoch = { ...r.stand, woche: naechstes.woche, gestuet: { ...r.stand.gestuet, ruf: 30 } };
    expect(startaussicht(hoch, regional.id, ids[1]!).gegner.every((g) => g.bekannt === null)).toBe(true);
  });
});

describe('Leere Truhe: angeschriebenes Nenngeld (Dorfliga)', () => {
  it('die Startgebühr wird angeschrieben und vom Preisgeld einbehalten', () => {
    const { s, ids, v } = rennstall(3);
    expect(v.liga).toBe('dorf');
    const t = starkUndSchwach({ ...s, gestuet: { ...s.gestuet, geld: 5 } }, ids);
    expect(pruefeStart(t, v.id, ids[0]!)).toBeNull();
    expect(gestundeteGebuehr(t, v)).toBe(v.startgebuehr);
    expect(startaussicht(t, v.id, ids[0]!).gestundet).toBe(v.startgebuehr);
    const a = bereiteStartVor(t, v.id, ids[0]!);
    expect(a.stand.gestuet.geld).toBe(5);
    expect(a.vorbereitung.start.gestundet).toBe(v.startgebuehr);
    const sieg = werteStartAus(a.stand, a.vorbereitung.start.id, 0.5);
    expect(sieg.ergebnis).toMatchObject({ platz: 1, einbehalten: v.startgebuehr });
    expect(sieg.stand.gestuet.geld).toBe(5 + v.preisgeld[0]! - v.startgebuehr);
    expect(sieg.stand.post.at(-1)!.folgen).toContain('Davon 15 Gold für die angeschriebene Startgebühr');
  });

  it('ohne Preisgeld verfällt die angeschriebene Gebühr: Der Start macht keine Schulden', () => {
    const { s, ids, v } = rennstall(3);
    const t = starkUndSchwach({ ...s, gestuet: { ...s.gestuet, geld: 0 } }, ids);
    const a = bereiteStartVor(t, v.id, ids[1]!);
    const r = werteStartAus(a.stand, a.vorbereitung.start.id, 1);
    expect(r.ergebnis.preisgeld).toBe(0);
    expect(r.ergebnis.einbehalten).toBeUndefined();
    expect(r.stand.gestuet.geld).toBe(0);
  });

  it('mit genug Geld wird normal bezahlt; höhere Ligen schreiben nicht an', () => {
    const { s, ids, v } = rennstall(3);
    expect(gestundeteGebuehr(s, v)).toBe(0);
    expect(bereiteStartVor(s, v.id, ids[0]!).vorbereitung.start.gestundet).toBeUndefined();
    const regional = rennen(s.woche, 'regional');
    const pleite: Spielstand = { ...s, gestuet: { ...s.gestuet, geld: 0, ruf: 30 } };
    expect(gestundeteGebuehr(pleite, regional)).toBe(0);
    expect(pruefeStart(pleite, regional.id, ids[0]!)).toMatch(/Nicht genug Geld/);
  });
});

describe('Feldrennen zur Rennmeisterschaft (C8, ADR 0042)', () => {
  it('Woche 11 (Rennmeisterschaft) ist ein Feldrennen ohne Schrittmacher in Flug- und Bodenrennen; alle anderen Termine sind Zeitrennen', () => {
    const meisterWoche = meisterschaftsWoche('rennen');
    for (const f of festtageImJahr(1)) {
      for (const v of f.veranstaltungen.filter((x) => x.disziplin === 'rennen')) {
        const erwartet = f.wocheImJahr === meisterWoche ? 'feld' : 'zeit';
        expect(rennformatVon(v)).toBe(erwartet);
        expect(rennstrecke(42, v).schrittmacher).toBe(erwartet === 'feld' ? 'ohne' : 'mit');
      }
    }
  });

  it('Was man sieht, wird gewertet: jeder Gegner im Feldrennen fliegt dieselbe Zeit wie in der Rangliste', () => {
    const meisterWoche = meisterschaftsWoche('rennen') - 1; // 0-basiert im 1. Jahr (Woche 10)
    const { s, ids } = rennstall(17);
    const t = { ...s, woche: meisterWoche };
    const flug = veranstaltungenInWoche(meisterWoche).find((x) => x.disziplin === 'rennen' && x.liga === 'dorf' && x.rennklasse === 'flug')!;
    expect(rennformatVon(flug)).toBe('feld');

    const { stand: nach, vorbereitung } = bereiteStartVor(t, flug.id, ids[0]!);
    expect(vorbereitung.aufgabe.disziplin).toBe('rennen');
    if (vorbereitung.aufgabe.disziplin !== 'rennen') throw new Error('Rennen erwartet');
    expect(vorbereitung.aufgabe.rennformat).toBe('feld');
    expect(vorbereitung.aufgabe.strecke.schrittmacher).toBe('ohne');
    const gegnerFeld = vorbereitung.aufgabe.gegnerFeld!;
    expect(gegnerFeld).toHaveLength(7);
    // Startaufstellung: Alle Starter (der eigene auf der Starthöhe) stehen auf verschiedenen Höhen zwischen Decke und Boden.
    const hoehen = [vorbereitung.aufgabe.strecke.startY, ...gegnerFeld.map((g) => g.startY)];
    expect(new Set(hoehen).size).toBe(hoehen.length);
    for (const y of hoehen) expect(y > RENNLAUF.decke && y < RENNLAUF.boden).toBe(true);

    const feld = gegnerfeld(t.zufall.seed, flug, OHNE_GRAD);
    for (let i = 0; i < gegnerFeld.length; i++) {
      const g = gegnerFeld[i]!;
      const lauf = rennlauf.simuliere(
        vorbereitung.aufgabe.strecke,
        g.fahrwerte,
        rennlauf.erzeugeGegnerPilot(vorbereitung.aufgabe.strecke, g.fahrwerte, g.fuehrung, g.seed, g.startY),
        g.startY,
      );
      expect(rennlauf.rennzeit(lauf)).toBe(feld[i]!.ergebnis);
    }

    // Sieg im Feldrennen bringt den eigenen Rennpokal (Einzelstück)
    const sieg = werteStartAus(nach, vorbereitung.start.id, 1);
    if (sieg.ergebnis.platz === 1) {
      expect(trophaeen(sieg.stand).some((x) => x.art === 'rennpokal' && x.liga === 'dorf')).toBe(true);
    }
  });
});

describe('Schaumeisterschaft mit Richtergremium und Finalring (C10, ADR 0043)', () => {
  it('Woche 5 (Schaumeisterschaft) nutzt das Meisterschaftsformat; alle anderen Termine bleiben einzelne Ringvorführung', () => {
    const meisterWoche = meisterschaftsWoche('schau');
    for (const f of festtageImJahr(1)) {
      for (const v of f.veranstaltungen.filter((x) => x.disziplin === 'schau')) {
        expect(schauformatVon(v)).toBe(f.wocheImJahr === meisterWoche ? 'meisterschaft' : 'einzel');
      }
    }
  });

  it('Gegner der Schaumeisterschaft haben dieselbe Endpunktzahl wie in der Rangliste und eine Vorrundenpunktzahl darunter', () => {
    const meisterWoche = meisterschaftsWoche('schau') - 1; // 0-basiert im 1. Jahr (Woche 4)
    const { s, ids } = rennstall(21);
    const t = { ...s, woche: meisterWoche };
    const schau = veranstaltungenInWoche(meisterWoche).find((x) => x.disziplin === 'schau' && x.liga === 'dorf')!;
    expect(schauformatVon(schau)).toBe('meisterschaft');

    const { vorbereitung } = bereiteStartVor(t, schau.id, ids[0]!);
    expect(vorbereitung.aufgabe.disziplin).toBe('schau');
    if (vorbereitung.aufgabe.disziplin !== 'schau') throw new Error('Schau erwartet');
    expect(vorbereitung.aufgabe.schauformat).toBe('meisterschaft');
    const gegnerFeld = vorbereitung.aufgabe.gegnerFeld!;
    expect(gegnerFeld).toHaveLength(7);

    const feld = gegnerfeld(t.zufall.seed, schau, OHNE_GRAD);
    for (let i = 0; i < gegnerFeld.length; i++) {
      expect(gegnerFeld[i]!.ergebnis).toBe(feld[i]!.ergebnis);
      expect(gegnerFeld[i]!.vorrunde).toBeLessThanOrEqual(gegnerFeld[i]!.ergebnis);
    }
  });
});

describe('Zielschieß-Meisterschaft mit 3-Etappen-Ausscheidung und Scheibenduell (C10, ADR 0043)', () => {
  it('Woche 17 (Schießmeisterschaft) nutzt das 3-Etappen-Format mit 7 gemischten Zielen; alle anderen Termine bleiben Einzelbahn', () => {
    const meisterWoche = meisterschaftsWoche('zielschiessen');
    for (const f of festtageImJahr(1)) {
      for (const v of f.veranstaltungen.filter((x) => x.disziplin === 'zielschiessen')) {
        expect(schiessformatVon(v)).toBe(f.wocheImJahr === meisterWoche ? 'meisterschaft' : 'einzelbahn');
      }
    }
  });

  it('Gegner der Zielschieß-Meisterschaft haben 3 Finalschüsse + Stechen und stimmen exakt mit der Rangliste überein', () => {
    const meisterWoche = meisterschaftsWoche('zielschiessen') - 1; // 0-basiert im 1. Jahr (Woche 16)
    const { s, ids } = rennstall(33);
    const t = { ...s, woche: meisterWoche };
    const schiessen = veranstaltungenInWoche(meisterWoche).find((x) => x.disziplin === 'zielschiessen' && x.liga === 'dorf')!;
    expect(schiessformatVon(schiessen)).toBe('meisterschaft');

    const { vorbereitung } = bereiteStartVor(t, schiessen.id, ids[0]!);
    expect(vorbereitung.aufgabe.disziplin).toBe('zielschiessen');
    if (vorbereitung.aufgabe.disziplin !== 'zielschiessen') throw new Error('Zielschießen erwartet');
    expect(vorbereitung.aufgabe.schiessformat).toBe('meisterschaft');
    expect(vorbereitung.aufgabe.aufgabe.ziele.map((z) => z.bahn)).toEqual([
      'weite', 'weite', 'kruege', 'kruege', 'scheiben', 'scheiben', 'scheiben',
    ]);
    const gegnerFeld = vorbereitung.aufgabe.gegnerFeld!;
    expect(gegnerFeld).toHaveLength(7);

    const feld = gegnerfeld(t.zufall.seed, schiessen, OHNE_GRAD);
    for (let i = 0; i < gegnerFeld.length; i++) {
      expect(gegnerFeld[i]!.ergebnis).toBe(feld[i]!.ergebnis);
      expect(gegnerFeld[i]!.finaleSchuesse).toHaveLength(3);
      expect(gegnerFeld[i]!.etappe1).toBeLessThanOrEqual(gegnerFeld[i]!.etappe2);
    }
  });
});
