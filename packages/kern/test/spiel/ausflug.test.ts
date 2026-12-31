import { describe, expect, it } from 'vitest';
import {
  ALLTAGSSZENEN, AUSFLUGSZIELE, AUSFLUG_SZENEN, BINDUNGSMOMENTE, type Ausflugsstand, type Drache, ausflugsziele, beendeWoche, beginneAusflug, bindungsmomentInfo,
  hofbegleiter, laufenderAusflug, naechsteWoche, pruefeAusflug, pruefeAusflugswahl, pruefeWeiter, reitGrund, 
  sichtbareInfo, szenenText, waehleImAusflug,
} from '../../src/index.ts';
import { szeneMoeglich, vermerkeSzene, voraussetzungErfuellt, waehleSzene } from '../../src/spiel/ausflug.ts';
import type { GeruechtId } from '../../src/spiel/daten/abenteuer.ts';
import type { AusflugSzeneDef, AusflugVoraussetzung } from '../../src/spiel/daten/ausfluege.ts';
import { fuelleText, zufallsstrom } from '../../src/spiel/grundlagen.ts';
import { aendereDrache, mitVorhaben, fuegeTierHinzu, leeresGestuet } from './hilfen.ts';

function gestuet(seed = 1, aenderung: Partial<Drache> = {}) {
  const s0 = leeresGestuet(seed);
  const a = fuegeTierHinzu(s0, { art: 'funkendrache', geschlecht: 'weiblich', aenderung: { bindung: 30, rufname: 'Asche', ...aenderung } });
  return { s: a.stand, a: a.id };
}

/** Neue Saison, damit wieder besondere Tage frei sind. */
function naechsteSaison<T extends { woche: number }>(s: T, saisons = 1): T {
  return { ...s, woche: s.woche + 6 * saisons };
}

describe('Ausflugsszenen als Daten', () => {
  it('mindestens zwölf Szenen mit je zwei Wahlmöglichkeiten; jedes Ziel hat Szenen; alle Platzhalter lassen sich füllen', () => {
    expect(AUSFLUG_SZENEN.length).toBeGreaterThanOrEqual(12);
    expect(new Set(AUSFLUG_SZENEN.map((x) => x.id)).size).toBe(AUSFLUG_SZENEN.length);
    for (const ziel of Object.keys(AUSFLUGSZIELE)) expect(AUSFLUG_SZENEN.filter((x) => x.ziel === ziel).length).toBeGreaterThanOrEqual(2);
    for (const z of ['wald', 'kueste', 'bergsee', 'ruinen']) expect(AUSFLUGSZIELE[z as 'wald'].reiten).toBe(false);
    expect(Object.values(AUSFLUGSZIELE).filter((z) => z.reiten).length).toBeGreaterThanOrEqual(1);
    const texte = AUSFLUG_SZENEN.flatMap((x) => [x.titel, x.text, ...x.wahl.flatMap((w) => [w.text, w.ergebnis.text])]);
    for (const geschlecht of ['weiblich', 'maennlich'] as const) {
      for (const t of texte) expect(fuelleText(t, { rufname: 'Funkel', geschlecht })).not.toMatch(/[{}]/);
    }
    for (const sz of AUSFLUG_SZENEN) {
      expect(sz.wahl.length).toBeGreaterThanOrEqual(2);
      // Mindestens eine Wahl steht jedem Drachen offen (ADR 0032).
      expect(sz.wahl.some((w) => w.oeffnetDurch === undefined), sz.id).toBe(true);
      // Jede Wahl wirkt: Bindung, Stimmung, Entdecken, Erfahrung oder ein Fund.
      for (const w of sz.wahl) expect(Object.keys(w.ergebnis).filter((k) => k !== 'text').length).toBeGreaterThan(0);
    }
    for (const stufe of ['verbunden', 'seelenband'] as const) {
      for (const t of Object.values(BINDUNGSMOMENTE[stufe].szenen)) expect(fuelleText(t, { rufname: 'Funkel', geschlecht: 'weiblich' })).not.toMatch(/[{}]/);
    }
  });
});

describe('Ausflug in zwei Schritten', () => {
  it('beginnen liefert Szene und Wahl; „Weiter“ wartet; die Wahl bringt Bindung, Lebensbuch und neuen Stand', () => {
    const { s, a } = gestuet(2);
    expect(ausflugsziele(s, a).map((z) => [z.id, z.grund === null])).toEqual([
      ['wald', true], ['kueste', true], ['bergsee', true], ['ruinen', true], ['wolkenkamm', false], ['nebelinseln', false],
    ]);
    expect(pruefeAusflug(s, a, 'wolkenkamm')).toMatch(/Flug.*Verbunden/);
    expect(pruefeAusflug(s, a, 'mond')).toMatch(/gibt es nicht/);
    const b = beginneAusflug(s, a, 'bergsee');
    expect(b.szene).toMatchObject({ drachenId: a, name: 'Asche', ziel: { id: 'bergsee', name: 'Bergsee', reiten: false } });
    expect(b.szene.wahl.map((w) => w.index)).toEqual([0, 1]);
    expect(b.szene.text).not.toMatch(/[{}]/);
    expect(laufenderAusflug(b.stand)).toEqual(b.szene);
    expect(pruefeWeiter(b.stand)).toMatch(/Ausflug/);
    expect(() => naechsteWoche(b.stand)).toThrow(/Ausflug/);
    expect(() => beendeWoche(b.stand)).toThrow(/Ausflug/);
    expect(pruefeAusflug(b.stand, a, 'wald')).toMatch(/Ausflug beenden/);
    expect(pruefeAusflugswahl(b.stand, 2)).toMatch(/eine der Möglichkeiten/);
    expect(pruefeAusflugswahl(s, 0)).toMatch(/kein Ausflug/);

    const w = waehleImAusflug(b.stand, 1);
    expect(w.stand.zuwendung.ausflug).toBeNull();
    expect(laufenderAusflug(w.stand)).toBeNull();
    expect(w.stand.drachen[a]!.bindung).toBeGreaterThan(30);
    expect(w.ergebnis.wirkungen[0]).toMatch(/^Bindung \+/);
    expect(w.ergebnis.text).not.toMatch(/[{}]/);
    expect(w.stand.drachen[a]!.lebensbuch.some((e) => e.art === 'ausflug')).toBe(true);
    expect(w.stand.zuwendung.stimmung[a]).toBeGreaterThan(0);
    expect(w.stand.zeit.zeitraum.ereignisse.at(-1)).toMatchObject({ art: 'besondererTag', text: expect.stringMatching(/^Ausflug mit Asche an den Bergsee/) });
    expect(pruefeWeiter(w.stand)).toBeNull();
    // Der Ausflug zählt als Zuwendung der Woche (Stimmung), danach ist der Bonus verbraucht.
    expect(beendeWoche(w.stand).stand.zuwendung.stimmung).toEqual({});
  });

  it('Funde und Geld landen im Stand und im Lebensbuch', () => {
    let gefunden = false;
    for (let seed = 1; seed <= 30 && !gefunden; seed++) {
      const { s, a } = gestuet(seed);
      const b = beginneAusflug(s, a, 'bergsee');
      if (b.szene.szeneId !== 'bergsee-kristall') continue;
      const behalten = waehleImAusflug(b.stand, 0);
      expect(behalten.ergebnis.fundstueck).toBe('einen Bergkristall vom Geröllhang');
      expect(behalten.stand.drachen[a]!.lebensbuch).toContainEqual(expect.objectContaining({ art: 'fundstueck', text: 'Fand einen Bergkristall vom Geröllhang.' }));
      const verkauft = waehleImAusflug(b.stand, 1);
      expect(verkauft.stand.gestuet.geld).toBe(b.stand.gestuet.geld + 25);
      gefunden = true;
    }
    expect(gefunden).toBe(true);
  });

  it('Szenen wiederholen sich nicht zu schnell; passende Szenen kommen öfter', () => {
    let { s, a } = gestuet(3);
    const gesehen: string[] = [];
    for (let i = 0; i < 3; i++) {
      const b = beginneAusflug(s, a, 'wald');
      gesehen.push(b.szene.szeneId);
      s = naechsteSaison(waehleImAusflug(b.stand, 0).stand);
    }
    expect(new Set(gesehen).size).toBe(3);
    // Eitle Drachen sehen am Bergsee öfter ihr Spiegelbild.
    const zaehle = (eitel: boolean) => {
      let n = 0;
      for (let seed = 1; seed <= 120; seed++) {
        const g = gestuet(seed, eitel ? { eigenheiten: [{ id: 'eitel', aufgedeckt: null }] } : { eigenheiten: [] });
        if (beginneAusflug(g.s, g.a, 'bergsee').szene.szeneId === 'bergsee-spiegel') n++;
      }
      return n;
    };
    expect(zaehle(true)).toBeGreaterThan(zaehle(false) + 10);
  });

  it('Reiten ab „Verbunden“ für erwachsene, flugfähige Drachen: weitere Ziele', () => {
    const { s, a } = gestuet(4, { bindung: 55 });
    expect(reitGrund(s.drachen[a]!, s.woche)).toBeNull();
    expect(sichtbareInfo(s, a).reitbar).toBe(true);
    expect(pruefeAusflug(s, a, 'wolkenkamm')).toBeNull();
    const b = beginneAusflug(s, a, 'nebelinseln');
    expect(b.szene.ziel.reiten).toBe(true);
    const jung = fuegeTierHinzu(s, { geschlecht: 'maennlich', alter: 8, aenderung: { bindung: 60 } });
    expect(reitGrund(jung.stand.drachen[jung.id]!, s.woche)).toMatch(/zu jung/);
    const klein = fuegeTierHinzu(s, { geschlecht: 'maennlich', alter: 0 });
    expect(pruefeAusflug(klein.stand, klein.id, 'wald')).toMatch(/zu klein/);
  });
});

describe('Bindungsmomente', () => {
  it('beim ersten Erreichen von „Verbunden“: Szene als Brief, passend zum Wesen, und Reiten als neue Möglichkeit', () => {
    const { s: s0, a } = gestuet(5, { bindung: 49.9 });
    const s = mitVorhaben(s0, 'kennenlernen', a);
    const r = beendeWoche(s);
    const brief = r.stand.post.find((b) => b.art === 'bindungsmoment')!;
    expect(brief).toMatchObject({ drachenId: a, betreff: 'Asche und du: Verbunden', absender: 'Aus dem Lebensbuch' });
    expect(brief.folgen).toEqual(['Reiten möglich', 'Neue Ausflugsziele: Wolkenkamm und Nebelinseln']);
    expect(brief.text).not.toMatch(/Reiten|[{}]/);
    expect(r.stand.drachen[a]!.bindungsmomente).toEqual([{ stufe: 'verbunden', woche: s.woche, briefId: brief.id }]);
    expect(bindungsmomentInfo(r.stand, brief.id)).toMatchObject({ stufe: 'verbunden', moeglichkeit: 'reiten', reitenMoeglich: true, name: 'Asche' });
    expect(() => bindungsmomentInfo(r.stand, r.stand.post[0]!.id === brief.id ? 'B0-99' : r.stand.post[0]!.id)).toThrow();
    // Fällt die Bindung und steigt wieder, gibt es keinen zweiten Moment.
    const wieder = beendeWoche(aendereDrache(r.stand, a, { bindung: 49.9 })).stand;
    expect(wieder.post.filter((b) => b.art === 'bindungsmoment')).toHaveLength(1);
    // Ein Drache, der schon verbunden ist, bekommt ohne Übergang keinen Moment.
    const schon = gestuet(6, { bindung: 60 });
    expect(beendeWoche(mitVorhaben(schon.s, 'kennenlernen', schon.a)).stand.post.some((b) => b.art === 'bindungsmoment')).toBe(false);
  });

  it('„Seelenband“: der Drache begleitet den Züchter auf dem Hof; Jungtiere reiten erst später', () => {
    const { s: s0, a } = gestuet(7, { bindung: 79.95 });
    const r = beendeWoche(mitVorhaben(s0, 'kennenlernen', a));
    const brief = r.stand.post.find((b) => b.art === 'bindungsmoment')!;
    expect(brief.betreff).toBe('Asche und du: Seelenband');
    expect(brief.folgen).toEqual(['Asche begleitet dich auf dem Hof']);
    expect(hofbegleiter(r.stand)).toEqual([a]);
    expect(sichtbareInfo(r.stand, a).begleiter).toBe(true);
    const jung = fuegeTierHinzu(s0, { geschlecht: 'maennlich', alter: 4, aenderung: { bindung: 49.9, rufname: 'Funke' } });
    const j = beendeWoche(mitVorhaben(jung.stand, 'kennenlernen', jung.id)).stand;
    expect(j.post.find((b) => b.art === 'bindungsmoment' && b.drachenId === jung.id)!.folgen?.[0]).toMatch(/Reiten, sobald Funke erwachsen ist/);
  });
});

describe('Erlebte Szenen und Voraussetzungen (Vorbereitung Abenteuerbuch)', () => {
  const LEER: Ausflugsstand = { erlebt: {}, geruechte: [], gegenstaende: [] };

  /** Eine Probeszene am Wald nach dem Muster der ersten Waldszene. */
  function probe(id: string, aenderung: Partial<AusflugSzeneDef> = {}): AusflugSzeneDef {
    return { ...AUSFLUG_SZENEN[0]!, voraussetzungen: [], id, ...aenderung };
  }

  const istJahreszeit = (v: AusflugVoraussetzung): boolean => v.art === 'jahreszeit' || (v.art === 'nicht' && v.voraussetzung.art === 'jahreszeit');

  /** Je Jahreszeit eine Woche mitten darin. */
  const WOCHEN = { fruehling: 2, sommer: 8, herbst: 14, winter: 20 } as const;
  type Zeit = keyof typeof WOCHEN;
  const ZEITEN = Object.keys(WOCHEN) as Zeit[];
  /** Kommt die Szene in dieser Jahreszeit vor (nur ihre Jahreszeiten geprüft, nicht Kette und Ausrüstung)? */
  const kommtIm = (sz: AusflugSzeneDef, zeit: Zeit): boolean => (sz.voraussetzungen ?? []).filter(istJahreszeit)
    .every((v) => voraussetzungErfuellt(v, LEER, { woche: WOCHEN[zeit], bannstueckeGeloest: 0 }));

  it('was an eine Jahreszeit gebunden ist, kommt nur dann vor (Auftraggeber 2026-12-31)', () => {
    const zeiten = {
      'wald-pilze': ['herbst'], 'bruch-geruecht': ['herbst'],
      'bruch-rand': ['fruehling', 'sommer', 'herbst'], 'bruch-karren': ['fruehling', 'sommer', 'herbst'],
      'bergsee-bad': ['fruehling', 'sommer', 'herbst'], 'kueste-wellen': ['fruehling', 'sommer', 'herbst'], 'kueste-duenen': ['fruehling', 'sommer', 'herbst'],
      'wolkenkamm-gletscherbach': ['fruehling', 'sommer', 'herbst'], 'handschuh-bode': ['fruehling', 'sommer', 'herbst'],
      'nebelinseln-moewen': ['fruehling', 'sommer'], 'brunnen-stimmen': ['fruehling', 'sommer'], // Brutzeit
      'nebelinseln-heide': ['sommer', 'herbst', 'winter'], 'leuchten-feuer': ['sommer', 'herbst'],
      'lichterfest-geruecht': ['fruehling', 'sommer', 'herbst'], 'schlitten-geruecht': ['fruehling', 'sommer', 'herbst'],
      'lichterfest-eis': ['winter'], 'schlitten-hang': ['winter'],
    } as const satisfies Readonly<Record<string, readonly Zeit[]>>;
    for (const [id, soll] of Object.entries(zeiten)) {
      const sz = AUSFLUG_SZENEN.find((x) => x.id === id)!;
      expect(ZEITEN.filter((z) => kommtIm(sz, z)), id).toEqual(soll);
    }
  });

  it('jedes Ziel hat in jeder Jahreszeit mindestens zwei freie Szenen ohne Gerücht', () => {
    for (const ziel of Object.values(AUSFLUGSZIELE).filter((z) => !z.amHof).map((z) => z.id)) {
      for (const zeit of ZEITEN) {
        const frei = AUSFLUG_SZENEN.filter((x) => x.ziel === ziel && !x.vorrang && !x.nurUeberSpur && kommtIm(x, zeit)
          && (x.voraussetzungen ?? []).every(istJahreszeit) && !x.wahl.some((w) => w.ergebnis.geruecht));
        expect(frei.length, `${ziel} im ${zeit}`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('was Sonne und Regen beschreibt, hat im Winter einen eigenen Text', () => {
    const lage = (w: number) => ({ woche: w, bannstueckeGeloest: 0 });
    for (const id of ['ruinen-gewitter', 'ruinen-warme-steine', 'geroell-geruecht', 'reiter-graben', 'odila-pfad', 'laterne-klippe']) {
      const sz = AUSFLUG_SZENEN.find((x) => x.id === id)!;
      expect(szenenText(sz, LEER, lage(19)), id).toMatch(/Schnee|verschneit|Winter/);
      expect(szenenText(sz, LEER, lage(1)), id).toBe(sz.text);
    }
  });

  it('die alltäglichen Szenen haben keine Voraussetzungen und schließen nichts ab; jedes Ziel hat immer eine Szene', () => {
    for (const sz of ALLTAGSSZENEN) {
      // Alltagsszenen hängen nie an Ketten oder Gegenständen (höchstens an `mindestPhase`, R5, `gegendBekannt` oder der Jahreszeit).
      expect((sz.voraussetzungen ?? []).every((v) => v.art === 'mindestPhase' || v.art === 'gegendBekannt' || istJahreszeit(v))).toBe(true);
      for (const w of sz.wahl) {
        expect((w.voraussetzungen ?? []).every(istJahreszeit)).toBe(true);
        expect(w.ergebnis.schliesstAb).toBeUndefined();
      }
      expect(szeneMoeglich(sz, LEER)).toBe(true);
    }
    // Alle Szenen-IDs in Voraussetzungen gibt es.
    const ids = new Set(AUSFLUG_SZENEN.map((x) => x.id));
    const bezuege = AUSFLUG_SZENEN.flatMap((x) => [...(x.voraussetzungen ?? []), ...x.wahl.flatMap((w) => w.voraussetzungen ?? [])])
      .flatMap((v) => ('szene' in v ? [v.szene] : []));
    expect(bezuege.filter((id) => !ids.has(id))).toEqual([]);
    for (const ziel of Object.values(AUSFLUGSZIELE).filter((z) => !z.amHof).map((z) => z.id)) {
      const offen = AUSFLUG_SZENEN.filter((x) => x.ziel === ziel && !x.voraussetzungen && !x.wahl.some((w) => w.ergebnis.schliesstAb));
      expect(offen.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('kein erster Ausflug in eine Gegend führt in die Questreihe um Grauschwinge, auch nicht in derselben Jahreszeit', () => {
    const questGeruechte = new Set<GeruechtId>(['glocke', 'odila', 'laterne', 'windharfe', 'handschuh', 'namensband', 'steinei', 'gewoelbe', 'gruft']);
    const einstiege = AUSFLUG_SZENEN.filter((x) => !x.nurUeberSpur && !x.vorrang && x.wahl.some((w) => w.ergebnis.geruecht && questGeruechte.has(w.ergebnis.geruecht)));
    expect(einstiege.length).toBeGreaterThan(0);
    const mit = (def: AusflugSzeneDef, ersteWoche: number) => {
      const andere = AUSFLUG_SZENEN.find((x) => x.ziel === def.ziel && x.id !== def.id)!;
      return { ...LEER, erlebt: { [andere.id]: { anzahl: 1, ersteWoche, ersterDrache: 'D1', gewaehlt: [0] } } };
    };
    const lage = (woche: number) => ({ woche, bannstueckeGeloest: 0 });
    for (const def of einstiege) {
      expect(szeneMoeglich(def, LEER, lage(0)), `${def.id}: nie dort`).toBe(false);
      expect(szeneMoeglich(def, LEER, lage(100)), `${def.id}: erster Ausflug spät im Spiel`).toBe(false);
      expect(szeneMoeglich(def, mit(def, 0), lage(5)), `${def.id}: dieselbe Jahreszeit`).toBe(false);
      expect(szeneMoeglich(def, mit(def, 0), lage(6)), `${def.id}: nächste Jahreszeit`).toBe(true);
      expect(szeneMoeglich(def, mit(def, 0), lage(24)), `${def.id}: dieselbe Jahreszeit im nächsten Jahr`).toBe(true);
    }
    // Eine andere Gegend zählt nicht
    const [erste] = einstiege;
    const anderswo = einstiege.find((x) => x.ziel !== erste!.ziel)!;
    expect(szeneMoeglich(erste!, mit(anderswo, 0), lage(6))).toBe(false);
  });

  it('Voraussetzungen: erlebt, abgeschlossen, Gerücht, Gegenstand', () => {
    const erlebt = { anzahl: 1, ersteWoche: 3, ersterDrache: 'D1', gewaehlt: [0] };
    const a: Ausflugsstand = {
      erlebt: { 'wald-pilze': erlebt, 'ruinen-turm': { ...erlebt, abgeschlossen: 4 } }, geruechte: ['wrack'], gegenstaende: ['laterne'],
    };
    expect(voraussetzungErfuellt({ art: 'erlebt', szene: 'wald-pilze' }, a)).toBe(true);
    expect(voraussetzungErfuellt({ art: 'erlebt', szene: 'kueste-ebbe' }, a)).toBe(false);
    expect(voraussetzungErfuellt({ art: 'abgeschlossen', szene: 'ruinen-turm' }, a)).toBe(true);
    expect(voraussetzungErfuellt({ art: 'abgeschlossen', szene: 'wald-pilze' }, a)).toBe(false);
    expect(voraussetzungErfuellt({ art: 'geruecht', geruecht: 'wrack' }, a)).toBe(true);
    expect(voraussetzungErfuellt({ art: 'geruecht', geruecht: 'steinkreis' }, LEER)).toBe(false);
    expect(voraussetzungErfuellt({ art: 'gegenstand', gegenstand: 'laterne' }, a)).toBe(true);
    expect(voraussetzungErfuellt({ art: 'gegenstand', gegenstand: 'seil' }, a)).toBe(false);
  });

  it('die Szenenauswahl beachtet Voraussetzungen, abgeschlossene Szenen und Wahlen ohne Möglichkeit', () => {
    const geruecht = probe('probe-geruecht', { voraussetzungen: [{ art: 'geruecht', geruecht: 'wrack' }] });
    const [w0, w1] = AUSFLUG_SZENEN[0]!.wahl;
    const ohneWahl = probe('probe-laterne', {
      wahl: [{ ...w0, voraussetzungen: [{ art: 'gegenstand', gegenstand: 'laterne' }] }, { ...w1, voraussetzungen: [{ art: 'gegenstand', gegenstand: 'laterne' }] }],
    });
    const schatz = probe('probe-schatz', { wahl: [{ ...w0, ergebnis: { ...w0.ergebnis, schliesstAb: true } }, w1] });
    const szenen = [geruecht, ohneWahl, schatz];
    const { s, a } = gestuet(3);
    const gewaehlt = (stand: typeof s) => {
      const ids = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) {
        const strom = zufallsstrom({ ...stand, zufall: { seed, zaehler: 0 } });
        ids.add(waehleSzene(strom.stand, stand.drachen[a]!, 'wald', strom.zufall, szenen).id);
      }
      return [...ids].sort();
    };
    expect(gewaehlt(s)).toEqual(['probe-schatz']);
    const mitAllem: typeof s = { ...s, ausfluege: { ...s.ausfluege, geruechte: ['wrack'], gegenstaende: ['laterne'] } };
    expect(gewaehlt(mitAllem)).toEqual(['probe-geruecht', 'probe-laterne', 'probe-schatz']);
    // Gefundener Schatz: Die Szene kommt nicht wieder.
    const gefunden = { ...mitAllem, ausfluege: vermerkeSzene(mitAllem.ausfluege, schatz, 0, a, 7) };
    expect(gefunden.ausfluege.erlebt['probe-schatz']).toMatchObject({ abgeschlossen: 7 });
    expect(gewaehlt(gefunden)).toEqual(['probe-geruecht', 'probe-laterne']);
    // Sonst bleibt keine Szene: Das ist ein Datenfehler und fällt sofort auf.
    expect(() => waehleSzene(s, s.drachen[a]!, 'wald', zufallsstrom(s).zufall, [geruecht])).toThrow(/keine Szene/);
  });

  it('die Wahl vermerkt die Szene dauerhaft: Anzahl, erstes Mal mit Woche und Drache, getroffene Wahlen', () => {
    const { s, a } = gestuet(4);
    expect(s.ausfluege).toEqual(LEER);
    const b1 = beginneAusflug(s, a, 'wald');
    expect(b1.szene.wahl.every((w) => w.moeglich)).toBe(true);
    // Erst die Wahl zählt.
    expect(b1.stand.ausfluege.erlebt).toEqual({});
    const s1 = waehleImAusflug(b1.stand, 1).stand;
    const id = b1.szene.szeneId;
    expect(s1.ausfluege.erlebt[id]).toEqual({ anzahl: 1, ersteWoche: s.woche, ersterDrache: a, gewaehlt: [1] });
    // Dieselbe Szene später noch einmal mit der anderen Wahl.
    const def = AUSFLUG_SZENEN.find((x) => x.id === id)!;
    const zwei = vermerkeSzene(vermerkeSzene(s1.ausfluege, def, 0, 'D9', s.woche + 20), def, 0, 'D9', s.woche + 30);
    expect(zwei.erlebt[id]).toEqual({ anzahl: 3, ersteWoche: s.woche, ersterDrache: a, gewaehlt: [0, 1] });
    expect(zwei.erlebt[id]!.abgeschlossen).toBeUndefined();
  });

  it('einige Szenen geben Erfahrung im Zielschießen', () => {
    const ziel = AUSFLUG_SZENEN.flatMap((x) => x.wahl).filter((w) => w.ergebnis.erfahrung?.disziplin === 'zielschiessen');
    expect(ziel.length).toBeGreaterThanOrEqual(2);
  });
});
