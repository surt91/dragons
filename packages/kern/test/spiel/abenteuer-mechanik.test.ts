/**
 * Mechanik der Abenteuer (ADR 0032, Bauabschnitt 2) an kleinen Testdaten: Der Spielkatalog bringt noch keine
 * Abenteuer-Inhalte mit; die Szenen hier hängt der Test über `vi.mock` an die Kataloge an.
 */
import { describe, expect, it, vi } from 'vitest';
import type { AusflugSzeneDef } from '../../src/spiel/daten/ausfluege.ts';
import type { AbenteuerDef } from '../../src/spiel/daten/abenteuerketten.ts';
import {
  ABENTEUER_TEXTE, AUSFLUG_SZENEN, type AbenteuerId, type Drache, type Spielstand, abenteuerbuchSeite, abenteuerSzenen, ausflugsProbe, beginneAusflug, geheGeruechtNach, geruechtBezuege,
  deserialisiere, laufenderAusflug, pruefeAusflugswahl, pruefeWeiter, serialisiere, sichtbareInfo, waehleImAusflug, wesenZuege,
} from '../../src/index.ts';
import { fuegeTierHinzu, leeresGestuet } from './hilfen.ts';

const TEST = vi.hoisted(() => {
  const ergebnis = (text: string) => ({ text, bindung: 1 });
  const szenen: AusflugSzeneDef[] = [
    {
      id: 'test-vier', ziel: 'wald', titel: 'Vier Wege', text: '{name} steht an einer Kreuzung.',
      voraussetzungen: [{ art: 'geruecht', geruecht: 'koehlerin' }, { art: 'gegenstand', gegenstand: 'fernrohr' }],
      wahl: [
        { text: 'Links', ergebnis: ergebnis('Links.') },
        { text: 'Rechts', ergebnis: ergebnis('Rechts.') },
        { text: 'Geradeaus', ergebnis: ergebnis('Geradeaus.') },
        { text: 'Zurück', ergebnis: { text: 'Zurück.', stimmung: 1 } },
      ],
    },
    {
      id: 'test-offen', ziel: 'wald', titel: 'Der Spalt', text: '{name} schaut in einen Spalt.',
      voraussetzungen: [{ art: 'geruecht', geruecht: 'koehlerin' }, { art: 'gegenstand', gegenstand: 'fernrohr' }],
      wahl: [
        { text: 'Warten', ergebnis: { text: 'Gewartet.', bindung: 1, schliesstAb: true } },
        { text: 'Umgehen', ergebnis: { text: 'Umgangen.', bindung: 1, schliesstAb: true } },
        { text: 'Hindurch', oeffnetDurch: { art: 'wesen', zug: 'mutig' }, ergebnis: { text: 'Hindurch.', bindung: 2, schliesstAb: true } },
        { text: 'Hinüber', oeffnetDurch: { art: 'wert', attribut: 'wendigkeit', ab: 0 }, ergebnis: { text: 'Hinüber.', bindung: 2, schliesstAb: true } },
      ],
    },
    {
      id: 'test-zu', ziel: 'wald', titel: 'Die Wand', text: '{name} steht vor einer Wand.',
      voraussetzungen: [{ art: 'geruecht', geruecht: 'koehlerin' }, { art: 'gegenstand', gegenstand: 'fernrohr' }],
      wahl: [
        { text: 'Warten', ergebnis: ergebnis('Gewartet.') },
        { text: 'Umkehren', ergebnis: ergebnis('Umgekehrt.') },
        { text: 'Hinauf', oeffnetDurch: { art: 'wert', attribut: 'wendigkeit', ab: 101 }, ergebnis: ergebnis('Hinauf.') },
      ],
    },
    {
      id: 'test-tag', ziel: 'wald', titel: 'Am Morgen', text: '{name} ist früh wach.',
      voraussetzungen: [{ art: 'geruecht', geruecht: 'koehlerin' }, { art: 'gegenstand', gegenstand: 'fernrohr' }],
      wahl: [
        { text: 'Aufbrechen', ergebnis: { text: 'Los.', bindung: 1, schliesstAb: true, folge: 'test-mittag' } },
        { text: 'Rasten', ergebnis: { text: 'Gerastet.', bindung: 1 } },
        { text: 'In die Sackgasse', ergebnis: { text: 'Hinein.', bindung: 1, folge: 'test-zu' } },
      ],
    },
    {
      id: 'test-mittag', ziel: 'wald', titel: 'Am Mittag', text: '{name} ist müde.',
      voraussetzungen: [{ art: 'abgeschlossen', szene: 'test-tag' }],
      wahl: [
        { text: 'Weiter', ergebnis: { text: 'Weiter.', stimmung: 1, schliesstAb: true } },
        { text: 'Heim', ergebnis: { text: 'Heim.', stimmung: 1 } },
      ],
    },
  ];
  const w = (text: string, ab = false) => ({ text, ergebnis: { text: `${text}.`, bindung: 1, ...(ab ? { schliesstAb: true as const } : {}) } });
  const abenteuer: Record<string, AbenteuerDef> = {
    testpass: {
      name: 'Der Testpass', ziel: 'wald', geruecht: 'gletscher',
      stationen: [
        { id: 'tp-1', ziel: 'wald', titel: 'Station 1', text: '{name} am Fuß.', wahl: [w('Hinauf', true), w('Rasten'), { ...w('Mutig hindurch', true), oeffnetDurch: { art: 'wesen', zug: 'mutig' } }] },
        { id: 'tp-2', ziel: 'wald', titel: 'Station 2', text: '{name} am Hang.', amSelbenTag: true, wahl: [w('Weiter', true), w('Umkehren')] },
        { id: 'tp-3', ziel: 'wald', titel: 'Station 3', text: '{name} oben.', wahl: [w('Ankommen', true), w('Rasten')] },
        {
          id: 'tp-4', ziel: 'wald', titel: 'Station 4', text: '{name} vor der Prüfung.', amSelbenTag: true,
          wahl: [
            {
              text: 'Bestehen',
              probe: { art: 'disziplin', kulisse: 'ranken', schwierigkeit: 40 },
              ergebnis: { text: 'Bestanden.', stimmung: 1, schliesstAb: true },
              misslungen: { text: 'Nicht geklappt.', stimmung: 0 },
            },
            w('Aufgeben'),
          ],
        },
        { id: 'tp-5', ziel: 'wald', titel: 'Station 5', text: '{name} am Ziel.', amSelbenTag: true, wahl: [w('Danken', true), w('Teilen', true)] },
      ],
    },
  };
  szenen.push({
    id: 'test-name', ziel: 'wald', titel: 'Der Name', text: '{name} hört zu.',
    voraussetzungen: [{ art: 'geruecht', geruecht: 'koehlerin' }, { art: 'gegenstand', gegenstand: 'fernrohr' }],
    wahl: [
      { text: 'Sturm', ergebnis: { text: 'Sturm.', bindung: 1, beiname: 'sturm' as never } },
      { text: 'Ruhe', ergebnis: { text: 'Ruhe.', bindung: 1, beiname: 'ruh' as never } },
    ],
  });
  const beinamen: Record<string, { maennlich: string; weiblich: string }> = {
    sturm: { maennlich: 'Sturmgänger', weiblich: 'Sturmgängerin' },
    ruh: { maennlich: 'Wolkenruh', weiblich: 'Wolkenruh' },
  };
  return { szenen, abenteuer, beinamen };
});

vi.mock('../../src/spiel/daten/abenteuer.ts', async (original) => {
  const echt = await original<typeof import('../../src/spiel/daten/abenteuer.ts')>();
  return { ...echt, BEINAMEN: TEST.beinamen, BEINAME_IDS: Object.keys(TEST.beinamen), beinameDef: (id: string) => TEST.beinamen[id] };
});

vi.mock('../../src/spiel/daten/abenteuerketten.ts', async (original) => {
  const echt = await original<typeof import('../../src/spiel/daten/abenteuerketten.ts')>();
  return { ...echt, ABENTEUER: TEST.abenteuer, ABENTEUER_IDS: Object.keys(TEST.abenteuer), abenteuerDef: (id: string) => TEST.abenteuer[id] };
});

vi.mock('../../src/spiel/daten/ausfluege.ts', async (original) => {
  const echt = await original<typeof import('../../src/spiel/daten/ausfluege.ts')>();
  return { ...echt, ALLTAGSSZENEN: [...echt.ALLTAGSSZENEN, ...TEST.szenen] };
});

function gestuet(aenderung: Partial<Drache> = {}): { s: Spielstand; id: string } {
  const a = fuegeTierHinzu(leeresGestuet(5), { art: 'funkendrache', geschlecht: 'weiblich', aenderung: { bindung: 30, rufname: 'Funkel', ...aenderung } });
  return { s: a.stand, id: a.id };
}

/** Ein laufender Ausflug mit einer bestimmten Szene (wie nach `beginneAusflug`). */
function mitSzene(s: Spielstand, drachenId: string, szene: string): Spielstand {
  const ziel = TEST.szenen.find((x) => x.id === szene)?.ziel ?? 'wald';
  return { ...s, zuwendung: { ...s.zuwendung, ausflug: { drachenId, ziel, szene, woche: s.woche } } };
}

describe('Zwei bis vier Wahlen je Szene', () => {
  it('alle vier Wahlen sind wählbar und werden mit ihrer Stelle vermerkt; eine fünfte gibt es nicht', () => {
    const { s, id } = gestuet();
    const lauf = mitSzene(s, id, 'test-vier');
    expect(laufenderAusflug(lauf)!.wahl.map((w) => w.index)).toEqual([0, 1, 2, 3]);
    expect(pruefeAusflugswahl(lauf, 4)).toMatch(/eine der Möglichkeiten/);
    expect(pruefeAusflugswahl(lauf, 1.5)).toMatch(/eine der Möglichkeiten/);
    for (const wahl of [0, 1, 2, 3]) {
      const r = waehleImAusflug(lauf, wahl);
      expect(r.ergebnis.wahl).toBe(TEST.szenen[0]!.wahl[wahl]!.text);
      expect(r.stand.ausfluege.erlebt['test-vier']!.gewaehlt).toEqual([wahl]);
    }
  });
});

describe('Vom Drachen geöffnete Wahl', () => {
  it('erscheint nur, wenn sie offen ist, mit Vermerk; sonst ist sie nicht wählbar', () => {
    const { s, id } = gestuet();
    const zu = mitSzene(s, id, 'test-zu');
    expect(laufenderAusflug(zu)!.wahl.map((w) => w.index)).toEqual([0, 1]);
    expect(laufenderAusflug(zu)!.wahl.every((w) => w.geoeffnet === null)).toBe(true);
    expect(pruefeAusflugswahl(zu, 2)).toMatch(/eine der Möglichkeiten/);
    // Ein Wert ab 0 ist immer offen; der Vermerk nennt den Drachen.
    const offen = laufenderAusflug(mitSzene(s, id, 'test-offen'))!;
    expect(offen.wahl.find((w) => w.index === 3)).toMatchObject({ text: 'Hinüber', geoeffnet: 'Weil Funkel wendig genug ist.', moeglich: true });
  });

  it('der Wesenszug öffnet die Wahl genau dann, wenn der Drache ihn hat (über viele Drachen)', () => {
    let s = leeresGestuet(9);
    const gesehen = new Set<boolean>();
    for (let i = 0; i < 40; i++) {
      const t = fuegeTierHinzu(s, { art: i % 2 ? 'funkendrache' : 'glutdrache', geschlecht: i % 3 ? 'weiblich' : 'maennlich' });
      s = t.stand;
      const mutig = wesenZuege(s.drachen[t.id]!).includes('mutig');
      gesehen.add(mutig);
      const w = laufenderAusflug(mitSzene(s, t.id, 'test-offen'))!.wahl.find((x) => x.index === 2);
      expect(w !== undefined, t.id).toBe(mutig);
      if (w) expect(w.geoeffnet).toBe(`Weil ${s.drachen[t.id]!.rufname} mutig ist.`);
      expect(pruefeAusflugswahl(mitSzene(s, t.id, 'test-offen'), 2) === null).toBe(mutig);
    }
    expect([...gesehen].sort()).toEqual([false, true]);
  });

  it('das Abenteuerbuch vermerkt nach dem Abschluss, dass es einen anderen Weg gegeben hätte', () => {
    const { s, id } = gestuet();
    const ueber = waehleImAusflug(mitSzene(s, id, 'test-offen'), 3).stand;
    const eintrag = (stand: Spielstand) => abenteuerbuchSeite(stand, 'wald')!.eintraege.find((e) => e.schluessel === 'szene:test-offen');
    // Der mutige Weg (Stelle 2) blieb ungegangen: eine Vermutung des Buchautors; der gegangene (wendig) hat seinen Grund.
    expect(eintrag(ueber)).toMatchObject({
      zustand: 'abgeschlossen',
      andererWeg: 'Ich nehme an, dass ein mutiger Drache hier auch einen anderen Weg gefunden hätte.',
      geoeffnet: 'Diesen Weg konnten wir nur gehen, weil unser Drache wendig genug war.',
    });
    // Wer beide geöffneten Wege gegangen ist, bekommt keinen Vermerk; nicht abgeschlossene Szenen nie.
    const beide = { ...ueber, ausfluege: { ...ueber.ausfluege, erlebt: { ...ueber.ausfluege.erlebt, 'test-offen': { ...ueber.ausfluege.erlebt['test-offen']!, gewaehlt: [2, 3] } } } };
    expect(eintrag(beide)).toMatchObject({ andererWeg: null });
    const offen = waehleImAusflug(mitSzene(s, id, 'test-zu'), 0).stand;
    expect(abenteuerbuchSeite(offen, 'wald')!.eintraege.find((e) => e.schluessel === 'szene:test-zu')).toMatchObject({ zustand: 'erlebt', andererWeg: null, geoeffnet: null });
  });
});

describe('Folgeszene am selben Tag', () => {
  it('ein Ergebnis nennt die nächste Szene: Sie ersetzt die laufende, ohne neuen Tag und ohne die Bindung des Ausflugs', () => {
    const { s, id } = gestuet();
    const lauf = mitSzene(s, id, 'test-tag');
    const r = waehleImAusflug(lauf, 0);
    expect(r.ergebnis.folge).toMatchObject({ szeneId: 'test-mittag', drachenId: id });
    expect(laufenderAusflug(r.stand)).toEqual(r.ergebnis.folge);
    // Laufender Ausflug merkt `folge: true`, damit die Grundbindung nur einmal je Tag zählt.
    expect(r.stand.zuwendung.ausflug).toEqual({ ...lauf.zuwendung.ausflug, szene: 'test-mittag', folge: true });
    expect(deserialisiere(serialisiere(r.stand)).zuwendung.ausflug).toEqual(r.stand.zuwendung.ausflug);
    expect(r.stand.zuwendung.tage).toEqual(lauf.zuwendung.tage);
    expect(pruefeWeiter(r.stand)).not.toBeNull();
    // Die Folgeszene bringt nur, was ihre Wahl bringt (hier keine Bindung).
    const vorher = r.stand.drachen[id]!.bindung;
    const r2 = waehleImAusflug(r.stand, 0);
    expect(r2.stand.drachen[id]!.bindung).toBe(vorher);
    expect(r2.ergebnis.folge).toBeNull();
    expect(laufenderAusflug(r2.stand)).toBeNull();
    expect(r2.stand.ausfluege.erlebt['test-mittag']).toMatchObject({ anzahl: 1, abgeschlossen: s.woche });
  });

  it('scheitern → neuer Tag → Bindung: eine wiederholte Folgestation bringt am neuen Tag die volle Ausflugsbindung', () => {
    const { s: s0, id } = gestuet();
    let s: Spielstand = { ...s0, ausfluege: { ...s0.ausfluege, geruechte: ['gletscher'] } };
    // Station 1–2 abschließen, damit Tag 2 bei Station 3 startet.
    const t1a = geheGeruechtNach(s, id, 'gletscher', 'wald');
    const t1b = waehleImAusflug(t1a.stand, 0);
    s = waehleImAusflug(t1b.stand, 0).stand;
    // Tag 2: Station 3 → Folgestation 4 am selben Tag (`folge: true`); Probe scheitert → keine Grundbindung in Station 4.
    const t2a = geheGeruechtNach({ ...s, woche: s.woche + 6 }, id, 'gletscher', 'wald');
    expect(t2a.szene.szeneId).toBe('tp-3');
    const t2b = waehleImAusflug(t2a.stand, 0);
    expect(t2b.ergebnis.folge?.szeneId).toBe('tp-4');
    expect(t2b.stand.zuwendung.ausflug?.folge).toBe(true);
    const bindungVorProbe = t2b.stand.drachen[id]!.bindung;
    const gescheitert = waehleImAusflug(t2b.stand, 0, { gefallen: 0 });
    expect(gescheitert.ergebnis.probe?.gelungen).toBe(false);
    expect(gescheitert.stand.drachen[id]!.bindung).toBe(bindungVorProbe);
    expect(laufenderAusflug(gescheitert.stand)).toBeNull();
    // Neuer Tag: Station 4 beginnt als Erststation (`folge` fehlt) → volle Grundbindung des Ausflugs.
    const t3 = geheGeruechtNach({ ...gescheitert.stand, woche: gescheitert.stand.woche + 6 }, id, 'gletscher', 'wald');
    expect(t3.szene.szeneId).toBe('tp-4');
    expect(t3.stand.zuwendung.ausflug?.folge).toBeUndefined();
    const bindungNeuerTag = t3.stand.drachen[id]!.bindung;
    const p = ausflugsProbe(t3.stand, 0)!;
    if (p.art !== 'disziplin' || p.disziplin !== 'zielschiessen') throw new Error('Schießprobe erwartet');
    const gelungen = waehleImAusflug(t3.stand, 0, { gefallen: p.schwelle });
    expect(gelungen.ergebnis.probe?.gelungen).toBe(true);
    expect(gelungen.stand.drachen[id]!.bindung).toBeGreaterThan(bindungNeuerTag);
    expect(gelungen.ergebnis.folge?.szeneId).toBe('tp-5');
    expect(gelungen.stand.zuwendung.ausflug?.folge).toBe(true);
  });

  it('ohne Folge endet der Tag; eine Folgeszene, die gerade nicht möglich ist, auch', () => {
    const { s, id } = gestuet();
    const rasten = waehleImAusflug(mitSzene(s, id, 'test-tag'), 1);
    expect(rasten.ergebnis.folge).toBeNull();
    expect(laufenderAusflug(rasten.stand)).toBeNull();
    const sackgasse = waehleImAusflug(mitSzene(s, id, 'test-tag'), 2);
    expect(sackgasse.ergebnis.folge).toBeNull();
    expect(laufenderAusflug(sackgasse.stand)).toBeNull();
  });
});

describe('Abenteuer als Tabelle', () => {
  const PASS = 'testpass' as unknown as AbenteuerId;
  const szene = (id: string) => AUSFLUG_SZENEN.find((x) => x.id === id)!;

  it('die Kette entsteht aus den Daten: Gerücht, vorige Station, Spur-Bindung; abschließende Wahlen führen am selben Tag weiter', () => {
    const szenen = abenteuerSzenen(TEST.abenteuer['testpass']!);
    expect(szenen.map((x) => x.id)).toEqual(['tp-1', 'tp-2', 'tp-3', 'tp-4', 'tp-5']);
    expect(szenen.every((x) => x.nurUeberSpur === true)).toBe(true);
    expect(szenen[0]!.voraussetzungen).toEqual([{ art: 'geruecht', geruecht: 'gletscher' }]);
    expect(szenen[3]!.voraussetzungen).toEqual([{ art: 'abgeschlossen', szene: 'tp-3' }]);
    const folgen = szenen.map((x) => x.wahl.map((v) => v.ergebnis.folge ?? null));
    expect(folgen).toEqual([['tp-2', null, 'tp-2'], [null, null], ['tp-4', null], ['tp-5', null], [null, null]]);
    // Im Gesamtkatalog stehen die Stationen wie alle anderen Szenen.
    expect(szene('tp-4').wahl[0].ergebnis.folge).toBe('tp-5');
    expect(geruechtBezuege('gletscher')).toContainEqual({ art: 'abenteuer', id: PASS });
  });

  it('über zwei Ausflugstage durchgespielt, mit einem Rückzieher; das Buch zeigt die Kette und am Ende den anderen Weg', () => {
    const { s: s0, id } = gestuet();
    let s: Spielstand = { ...s0, ausfluege: { ...s0.ausfluege, geruechte: ['gletscher'] } };
    const eintrag = (stand: Spielstand) => abenteuerbuchSeite(stand, 'wald')!.eintraege.find((e) => e.schluessel === 'abenteuer:testpass');
    expect(eintrag(s)).toMatchObject({ art: 'abenteuer', zustand: 'geruecht', schritte: [], naechste: [{ ziel: 'wald', titel: null }], andererWeg: null });
    expect(abenteuerbuchSeite(s, 'wald')!.eintraege[0]!.art).toBe('abenteuer');
    const tag = (stand: Spielstand, wahlen: number[]): { stand: Spielstand; szenen: string[] } => {
      const b = geheGeruechtNach(stand, id, 'gletscher', 'wald');
      const szenen = [b.szene.szeneId];
      let x = b.stand;
      for (const wahl of wahlen) {
        const p = ausflugsProbe(x, wahl);
        const ausfuehrung = p && p.art === 'disziplin' && p.disziplin === 'zielschiessen' ? { gefallen: p.schwelle } : undefined;
        const r = waehleImAusflug(x, wahl, ausfuehrung);
        x = r.stand;
        if (r.ergebnis.folge) szenen.push(r.ergebnis.folge.szeneId);
      }
      expect(laufenderAusflug(x)).toBeNull();
      return { stand: x, szenen };
    };
    // Tag 1: Stationen 1–2, die erste Station kommt mit Vorrang.
    const t1 = tag(s, [0, 0]);
    expect(t1.szenen).toEqual(['tp-1', 'tp-2']);
    expect(eintrag(t1.stand)).toMatchObject({ zustand: 'erlebt', naechste: [{ ziel: 'wald', titel: null }] });
    const e1 = eintrag(t1.stand);
    expect(e1?.art === 'abenteuer' && e1.schritte.map((x) => x.szeneId)).toEqual(['tp-1', 'tp-2']);
    // Tag 2: Station 3, dann Rückzieher in Station 4 – der Tag endet.
    s = { ...t1.stand, woche: t1.stand.woche + 6 };
    const t2 = tag(s, [0, 1]);
    expect(t2.szenen).toEqual(['tp-3', 'tp-4']);
    // Tag 3: Station 4 kommt beim nächsten Ausflug gleich wieder, dann Station 5.
    s = { ...t2.stand, woche: t2.stand.woche + 6 };
    const t3 = tag(s, [0, 1]);
    expect(t3.szenen).toEqual(['tp-4', 'tp-5']);
    expect(eintrag(t3.stand)).toMatchObject({ zustand: 'abgeschlossen', naechste: [], andererWeg: expect.stringMatching(/^Ich nehme an, dass ein mutiger Drache/) });
    expect(abenteuerbuchSeite(t3.stand, 'wald')!.eintraege.find((e) => e.art === 'abenteuer')).toBeDefined();
  });

  it('Buchanmerkungen kommen fertig gefüllt aus dem Kern: Werkbank-Schlüssel-Grund, Spur, fehlende Ausrüstung', () => {
    const { s: s0, id } = gestuet();
    // Werkbank-Schlüssel macht die Szene bekannt mit schluesselId und fertigem schluesselHinweis
    const mitSchluessel: Spielstand = { ...s0, ausfluege: { ...s0.ausfluege, gegenstaende: ['ruinenschluessel'] } };
    const truhe = abenteuerbuchSeite(mitSchluessel, 'ruinen')!.eintraege.find((e) => e.schluessel === 'szene:ruinen-truhe');
    expect(truhe).toMatchObject({
      art: 'szene', zustand: 'geruecht', erstesMal: null, schluesselId: 'ruinenschluessel',
      schluesselHinweis: ABENTEUER_TEXTE.schluesselPasst.replaceAll('{gegenstand}', 'Alter Schlüssel'),
    });
    // Nach dem Erleben entfallen Schlüssel-Grund und Hinweis
    const erlebt = waehleImAusflug({ ...mitSchluessel, zuwendung: { ...mitSchluessel.zuwendung, ausflug: { drachenId: id, ziel: 'ruinen', szene: 'ruinen-truhe', woche: s0.woche } } }, 0).stand;
    expect(abenteuerbuchSeite(erlebt, 'ruinen')!.eintraege.find((e) => e.schluessel === 'szene:ruinen-truhe')).toMatchObject({
      schluesselId: null, schluesselHinweis: null,
    });
    // Schatzsuche (nächster Schritt + fehlende Ausrüstung) und Expedition (fehlt + Werkbank) liefern fertige Texte
    const mitGeruechten: Spielstand = { ...s0, ausfluege: { ...s0.ausfluege, geruechte: ['wrack', 'gletscher'] } };
    expect(abenteuerbuchSeite(mitGeruechten, 'kueste')!.eintraege.find((e) => e.art === 'schatzsuche')).toMatchObject({
      naechste: [{ text: 'Ich vermute, die Spur führt weiter: Küste.', fehltText: 'Dafür fehlt mir noch: Seil.' }],
    });
    expect(abenteuerbuchSeite(mitGeruechten, 'wolkenkamm')!.eintraege.find((e) => e.art === 'expedition')).toMatchObject({
      fehltText: expect.stringMatching(/^Mir fehlt noch: .*Fernrohr/),
      werkbankText: 'An der Werkbank ließe sich anfertigen: Fernrohr',
    });
  });
});

describe('Beiname', () => {
  it('eine Wahl vergibt ihn als Kennung am Drachen; der Text folgt dem Geschlecht; weitere werden gesammelt; er übersteht das Speichern', () => {
    const { s, id } = gestuet();
    expect(s.drachen[id]!.beiname).toBeUndefined();
    expect(sichtbareInfo(s, id)!.beiname).toBeNull();
    const r = waehleImAusflug(mitSzene(s, id, 'test-name'), 0);
    const d = r.stand.drachen[id]!;
    expect(d.beiname).toBe('sturm');
    expect(d.beinamen).toEqual(['sturm']);
    expect(sichtbareInfo(r.stand, id)!.beiname).toBe('Sturmgängerin');
    expect(r.ergebnis.wirkungen).toContain('Beiname: Sturmgängerin');
    expect(d.lebensbuch.filter((e) => e.art === 'beiname')).toHaveLength(1);
    // Ein zweiter Beiname wird zusätzlich gesammelt, der erste bleibt aktiv; derselbe Beiname wird nicht doppelt vergeben.
    const r2 = waehleImAusflug(mitSzene(r.stand, id, 'test-name'), 1);
    expect(r2.stand.drachen[id]!.beiname).toBe('sturm');
    expect(r2.stand.drachen[id]!.beinamen).toEqual(['sturm', 'ruh']);
    expect(r2.ergebnis.wirkungen.some((w) => w.startsWith('Beiname:'))).toBe(true);
    const r3 = waehleImAusflug(mitSzene(r2.stand, id, 'test-name'), 0);
    expect(r3.ergebnis.wirkungen.some((w) => w.startsWith('Beiname'))).toBe(false);
    expect(r3.stand.drachen[id]!.beinamen).toEqual(['sturm', 'ruh']);
    expect(deserialisiere(serialisiere(r2.stand)).drachen[id]!.beiname).toBe('sturm');
    expect(deserialisiere(serialisiere(r2.stand)).drachen[id]!.beinamen).toEqual(['sturm', 'ruh']);
    // Männliche Form.
    const m = gestuet();
    const mann = { ...m.s, drachen: { ...m.s.drachen, [m.id]: { ...m.s.drachen[m.id]!, geschlecht: 'maennlich' as const } } };
    expect(sichtbareInfo(waehleImAusflug(mitSzene(mann, m.id, 'test-name'), 0).stand, m.id)!.beiname).toBe('Sturmgänger');
  });
});
