import { describe, expect, it } from 'vitest';
import {
  BINDUNG, DISZIPLIN, type Drache, EIGENHEITEN, LEBEN, type Spielstand, WOCHEN_JE_JAHR, abschiedInfo, ahnengalerie, altAbWochen, altersfaktor,
  anwesendeTieraerztin, auspraegung, beendeWoche, beginneAusflug, benenneDrache, bindungsstufe, blessurWochen, eigeneDrachen,
  freieWiesenplaetze, lebensabschnitt, lebensendeAlter, lebensphase, legePlanAn, mitBlessur, neuesSpiel, phaenotypVon, pruefeName,
  pruefeRuhestand, ruhestaendler, schickeAufFortbildung, schickeInRuhestand, setzeGenotyp, setzeOhneAbschied, pruefeVorhabenZiel,
  sichtbareInfo, stellePersonalEin, unterbringung, verborgenes, verpaareDrachen, waehleImAusflug, weisePlanZu, waehleTraining,
  VORLIEBEN_PRAEGUNG, erzeugeZufall, DISZIPLINEN, ERFAHRUNG, ERFAHRUNGS_STUFEN, erfahrungsStufe, mitErfahrung, laufbahn,
  bestleistungen, RIVALEN, type StartErgebnis, NAMENSVORSCHLAEGE_ANZAHL, RUFNAMEN, SPIEL_ARTEN, namensvorschlaege,
} from '../../src/index.ts';
import { praegeLieblingsfutter } from '../../src/spiel/drachenleben.ts';
import { ziehBlessur } from '../../src/spiel/blessur.ts';
import { korridorEinfluesse } from '../../src/spiel/wettbewerb-wertung.ts';
import { aendereDrache, gemeinsameWoche, mitVorhaben, fuegeTierHinzu, leeresGestuet, wochen, mitAnlage } from './hilfen.ts';


function zweiTiere(seed = 1, alter = 40) {
  let s = leeresGestuet(seed);
  const a = fuegeTierHinzu(s, { geschlecht: 'weiblich', alter });
  const b = fuegeTierHinzu(a.stand, { geschlecht: 'maennlich', alter: 40 });
  s = b.stand;
  return { s, a: a.id, b: b.id };
}

describe('Bindung', () => {
  it('Stufen: Scheu 0–19, Vertraut 20–49, Verbunden 50–79, Seelenband 80–100', () => {
    expect([0, 19, 20, 49, 50, 79, 80, 100].map(bindungsstufe)).toEqual([
      'scheu', 'scheu', 'vertraut', 'vertraut', 'verbunden', 'verbunden', 'seelenband', 'seelenband',
    ]);
  });

  it('ohne Zuwendung sinkt sie langsam bis zum Sockel „Vertraut“; scheue Tiere hebt das Personal bis dahin', () => {
    let { s, a, b } = zweiTiere();
    // Lieblingsfutter nicht im Plan (sonst wächst die Bindung ein wenig), keine Eigenheiten.
    const neutral = (id: string) => ({ eigenheiten: [], vorlieben: { ...s.drachen[id]!.vorlieben, lieblingsfutter: 'kohle' as const, abneigung: 'beeren' as const } });
    s = aendereDrache(aendereDrache(s, a, { bindung: 30, ...neutral(a) }), b, { bindung: 5, ...neutral(b) });
    const nach = wochen(s, 40);
    expect(nach.drachen[a]!.bindung).toBe(30);
    expect(nach.drachen[b]!.bindung).toBe(BINDUNG.sockel);
    const eineWoche = wochen(s, 1);
    expect(eineWoche.drachen[a]!.bindung).toBe(30);
    expect(eineWoche.drachen[b]!.bindung).toBe(5 + BINDUNG.personalJeWoche);
  });

  it('wächst durch Zuwendung, in der Aufzucht deutlich schneller', () => {
    let s = leeresGestuet(2);
    const jung = fuegeTierHinzu(s, { geschlecht: 'weiblich', alter: 3, aenderung: { bindung: 30, eigenheiten: [] } });
    const alt = fuegeTierHinzu(jung.stand, { geschlecht: 'maennlich', alter: 40, aenderung: { bindung: 30, eigenheiten: [] } });
    s = alt.stand;
    const n = beendeWoche(mitVorhaben(s, 'feuergeschichten')).stand;
    const zuwachsJung = n.drachen[jung.id]!.bindung - 30;
    const zuwachsAlt = n.drachen[alt.id]!.bindung - 30;
    expect(zuwachsAlt).toBeGreaterThan(1.5);
    expect(zuwachsJung).toBeGreaterThan(1.8 * zuwachsAlt);
  });

  it('regelmäßige Zuwendung führt in etwa einem Jahr von Vertraut zu Verbunden, nicht sofort zum Seelenband', () => {
    let { s, a } = zweiTiere(3);
    s = aendereDrache(s, a, { bindung: 25, eigenheiten: [] });
    let wochenBisVerbunden = -1;
    for (let w = 0; w < 60; w++) {
      s = gemeinsameWoche(s, a).stand;
      if (wochenBisVerbunden < 0 && bindungsstufe(s.drachen[a]!.bindung) === 'verbunden') wochenBisVerbunden = w + 1;
    }
    expect(wochenBisVerbunden).toBeGreaterThan(6);
    expect(wochenBisVerbunden).toBeLessThan(24);
    expect(s.drachen[a]!.lebensbuch.some((e) => e.art === 'bindung' && /Verbunden/.test(e.text))).toBe(true);
  });
});

describe('Stimmung', () => {
  it('Lieblingsfutter hebt, Abneigung senkt, Zuwendung hebt, Alleinsein senkt', () => {
    let { s, a, b } = zweiTiere(4);
    const d = s.drachen[a]!;
    s = aendereDrache(s, a, { vorlieben: { ...d.vorlieben, lieblingsfutter: 'fisch', abneigung: 'kohle' }, eigenheiten: [] });
    s = aendereDrache(s, b, { eigenheiten: [] });
    const plan = (futter: Record<string, number>) => {
      const p = legePlanAn(s, { name: 'x', futter });
      return weisePlanZu(p.stand, p.planId, [a]);
    };
    const stimmung = (t: Spielstand, gemeinsam = false) => (gemeinsam ? gemeinsameWoche(t, a) : beendeWoche(t)).stand.drachen[a]!.stimmung;
    // Die Pflege des Personals zählt schon einen Punkt.
    expect(stimmung(plan({ hammel: 3, erz: 1, beeren: 1 }))).toBe('zufrieden');
    expect(stimmung(plan({ hammel: 2, kohle: 1, erz: 1 }))).toBe('ruhig');
    expect(stimmung(plan({ hammel: 2, fisch: 1, erz: 1 }), true)).toBe('uebermuetig');
    const allein = { ...plan({ hammel: 2, kohle: 1, erz: 1 }) };
    const ohneB: Spielstand = { ...allein, drachen: Object.fromEntries(Object.entries(allein.drachen).filter(([id]) => id !== b)) };
    expect(stimmung(ohneB)).toBe('missmutig');
  });
});

describe('Eigenheiten und Vorlieben', () => {
  it('stehen beim Übergang zum Halbstarken fest (2–3 je Drache), deterministisch je Spiel und Drache', () => {
    let s = leeresGestuet(5);
    const kind = fuegeTierHinzu(s, { geschlecht: 'weiblich', alter: 0 });
    s = kind.stand;
    const w5 = wochen(s, 5);
    expect(w5.drachen[kind.id]!.eigenheiten).toEqual([]);
    expect(sichtbareInfo(w5, kind.id).eigenheiten).toEqual({ bekannt: [], unbekannt: 0, festgelegt: false });
    const w6 = wochen(w5, 1);
    const e = w6.drachen[kind.id]!.eigenheiten;
    expect(e.length).toBeGreaterThanOrEqual(2);
    expect(e.length).toBeLessThanOrEqual(3);
    expect(wochen(s, 6).drachen[kind.id]!.eigenheiten).toEqual(e);
  });

  it('Zuweisung folgt dem Wesen: ehrgeizige werden eher Angeber, träge eher Faulpelze; Ausschlüsse gelten', () => {
    let s = leeresGestuet(6);
    const zaehle = (ambi: string) => {
      const n: Record<string, number> = {};
      for (let i = 0; i < 70; i++) {
        const t = fuegeTierHinzu(s, { geschlecht: 'maennlich', alter: 0, genotypen: { AMBI: [ambi, ambi], BRAVE: ['s1', 's1'] } });
        s = t.stand;
        const d = wochen({ ...leeresGestuet(6), drachen: { [t.id]: t.stand.drachen[t.id]! }, stammbaum: t.stand.stammbaum, naechsteNummer: t.stand.naechsteNummer }, 6).drachen[t.id]!;
        for (const x of d.eigenheiten) n[x.id] = (n[x.id] ?? 0) + 1;
        const ids = d.eigenheiten.map((x) => x.id);
        for (const id of ids) for (const aus of EIGENHEITEN[id].ausschluss ?? []) expect(ids).not.toContain(aus);
      }
      return n;
    };
    const ehrgeizig = zaehle('s3');
    const traege = zaehle('s0');
    expect(ehrgeizig.angeber ?? 0).toBeGreaterThan(traege.angeber ?? 0);
    expect(traege.faulpelz ?? 0).toBeGreaterThan(ehrgeizig.faulpelz ?? 0);
  }); // statistischer Test: 70 Tiere je Seite genügen für den Unterschied; mit 120 lief er neben Browser-Prüfungen in die Zeitgrenze

  it('sichtbareInfo zeigt nur Aufgedecktes und zählt das Unbekannte; Zeit deckt auf', () => {
    let { s, a } = zweiTiere(7);
    const d = s.drachen[a]!;
    const info = sichtbareInfo(s, a);
    expect(info.eigenheiten.bekannt).toEqual([]);
    expect(info.eigenheiten.unbekannt).toBe(d.eigenheiten.length);
    expect(info.vorlieben).toEqual({ lieblingsfutter: null, abneigung: null, beschaeftigung: null, unbekannt: 3 });
    let entdeckt = 0;
    for (let w = 0; w < 48; w++) {
      const r = beendeWoche({ ...mitVorhaben(s, 'kennenlernen', a) });
      entdeckt += r.bericht.ereignisse.filter((e) => e.art === 'entdeckung' && e.drachenId === a).length;
      s = r.stand;
    }
    expect(entdeckt).toBeGreaterThanOrEqual(3);
    const nachher = sichtbareInfo(s, a);
    expect(nachher.eigenheiten.bekannt.length + nachher.eigenheiten.unbekannt).toBe(d.eigenheiten.length);
    expect(nachher.eigenheiten.bekannt.length + (3 - nachher.vorlieben.unbekannt)).toBe(entdeckt);
    for (const e of nachher.eigenheiten.bekannt) expect(e.name).toBe(EIGENHEITEN[e.id].name);
    expect(s.drachen[a]!.lebensbuch.filter((e) => e.art === 'eigenheit' || e.art === 'vorliebe')).toHaveLength(entdeckt);
  });

  it('Lieblingsfutter im Plan fällt dem Personal bald auf', () => {
    let { s, a } = zweiTiere(8);
    const d = s.drachen[a]!;
    const p = legePlanAn(s, { name: 'Lieblingsessen', futter: { hammel: 2, [d.vorlieben.lieblingsfutter]: 2 } });
    s = weisePlanZu(p.stand, p.planId, [a]);
    s = wochen(s, 20);
    expect(sichtbareInfo(s, a).vorlieben.lieblingsfutter).toBe(d.vorlieben.lieblingsfutter);
  });
});

describe('Eigenheiten wirken im Slice', () => {
  const ohne = (id: string, s: Spielstand, extra: Partial<Drache> = {}) => aendereDrache(s, id, { eigenheiten: [], ...extra });
  const mit = (eigen: Drache['eigenheiten'][number]['id']) => [{ id: eigen, aufgedeckt: null }];

  it('Bindung: Anhänglich schneller, Eigensinnig langsamer; Beschützer hilft den Jungtieren', () => {
    let { s, a, b } = zweiTiere(20);
    s = ohne(b, ohne(a, s, { bindung: 30 }));
    const zuwachs = (t: Spielstand) => gemeinsameWoche(t, a).stand.drachen[a]!.bindung - 30;
    const normal = zuwachs(s);
    expect(zuwachs(aendereDrache(s, a, { eigenheiten: mit('anhaenglich') }))).toBeCloseTo(normal * 1.5, 1);
    expect(zuwachs(aendereDrache(s, a, { eigenheiten: mit('eigensinnig') }))).toBeLessThan(normal);
    const klein = fuegeTierHinzu(s, { geschlecht: 'weiblich', alter: 3, aenderung: { bindung: 30, eigenheiten: [] } });
    const ohneSchutz = wochen(klein.stand, 1).drachen[klein.id]!.bindung;
    const mitSchutz = wochen(aendereDrache(klein.stand, b, { eigenheiten: mit('beschuetzer') }), 1).drachen[klein.id]!.bindung;
    expect(mitSchutz).toBeGreaterThan(ohneSchutz);
  });

  it('Training: Lernbegierig mehr, Faulpelz weniger Fortschritt; Brut: Fürsorgliche Eltern legen vitalere Eier', () => {
    let { s, a, b } = zweiTiere(21);
    s = waehleTraining(mitAnlage(ohne(b, ohne(a, s)), 'flugparcours'), a, 'rennen');
    const tempo = (t: Spielstand) => wochen(t, 3).drachen[a]!.entwicklung.geschwindigkeit;
    const normal = tempo(s);
    expect(tempo(aendereDrache(s, a, { eigenheiten: mit('lernbegierig') }))).toBeGreaterThan(normal);
    expect(tempo(aendereDrache(s, a, { eigenheiten: mit('faulpelz') }))).toBeLessThan(normal);
    const vitalitaet = (t: Spielstand) => {
      for (let i = 0; i < 30; i++) {
        const r = verpaareDrachen(aendereDrache(t, a, { letzteVerpaarung: null, letztesGelege: null }), a, b);
        if (r.ergebnis.erfolg) return r.ergebnis.eier[0]!.vitalitaet;
        t = r.stand;
      }
      throw new Error('kein Gelege');
    };
    const gleiche = { ...s, zufall: { seed: 5, zaehler: 0 } };
    expect(vitalitaet(aendereDrache(gleiche, a, { eigenheiten: mit('fuersorglich') }))).toBeCloseTo(Math.min(0.99, vitalitaet(gleiche) + 0.06), 3);
  });

  it('Stimmung: Naschkatze freut sich doppelt, Sonnenanbeter im Sommer, Gesellige brauchen Gesellschaft', () => {
    let { s, a, b } = zweiTiere(22);
    const d = s.drachen[a]!;
    s = ohne(b, ohne(a, s, { vorlieben: { ...d.vorlieben, lieblingsfutter: 'fisch', abneigung: 'kohle' } }));
    const stimmung = (t: Spielstand) => beendeWoche(t).stand.drachen[a]!.stimmung;
    // Lieblingsfutter (+1): zufrieden; die Eigenheit gibt jeweils +1 → übermütig (mit gemeinsamer Zeit +1 wird Naschkatze/Sonnenanbeter übermütig).
    const gespielt = (t: Spielstand) => mitVorhaben(t, 'kennenlernen', a);
    expect(stimmung(s)).toBe('zufrieden');
    expect(stimmung(gespielt(aendereDrache(s, a, { eigenheiten: mit('naschkatze') })))).toBe('uebermuetig');
    expect(stimmung(gespielt(aendereDrache({ ...s, woche: 8 }, a, { eigenheiten: mit('sonnenanbeter') })))).toBe('uebermuetig');
    expect(stimmung(aendereDrache({ ...s, woche: 20 }, a, { eigenheiten: mit('sonnenanbeter') }))).toBe('zufrieden');
    // Allein (−1, Gesellige −2), ohne Lieblingsfutter, mit Abneigung im Plan.
    const allein: Spielstand = { ...s, drachen: { [a]: { ...s.drachen[a]!, vorlieben: { ...d.vorlieben, lieblingsfutter: 'beeren', abneigung: 'hammel' } } } };
    expect(stimmung(allein)).toBe('ruhig');
    expect(stimmung(aendereDrache(allein, a, { eigenheiten: mit('gesellig') }))).toBe('missmutig');
  });
});

describe('Namensgebung und Lebensbuch', () => {
  it('Schlüpflinge benennen, mit Prüfung; der erste Name kommt ins Lebensbuch', () => {
    let s = leeresGestuet(9);
    const kind = fuegeTierHinzu(s, { geschlecht: 'weiblich', alter: 0, aenderung: { benannt: false, rufname: 'Schlüpfling', name: 'Schlüpfling AS-1', herkunft: 'zucht' } });
    const anderer = fuegeTierHinzu(kind.stand, { geschlecht: 'maennlich', aenderung: { rufname: 'Glimmer' } });
    s = anderer.stand;
    expect(pruefeName(s, kind.id, 'X')).toMatch(/mindestens 2/);
    expect(pruefeName(s, kind.id, 'A'.repeat(21))).toMatch(/höchstens 20/);
    expect(pruefeName(s, kind.id, 'Funk3l')).toMatch(/Buchstaben/);
    expect(pruefeName(s, kind.id, 'glimmer')).toMatch(/schon einen Drachen/);
    expect(pruefeName(s, kind.id, '  Bärbel  Ölfeuer ')).toBeNull();
    expect(() => benenneDrache(s, kind.id, '1')).toThrow(/mindestens 2/);
    s = benenneDrache(s, kind.id, '  Bärbel  Ölfeuer ');
    const d = s.drachen[kind.id]!;
    expect(d).toMatchObject({ rufname: 'Bärbel Ölfeuer', name: 'Bärbel Ölfeuer vom Aschenhorst', benannt: true });
    expect(d.lebensbuch.at(-1)).toMatchObject({ art: 'namensgebung', text: 'Bekommt den Namen Bärbel Ölfeuer.' });
    s = benenneDrache(s, kind.id, 'Funkel');
    expect(s.drachen[kind.id]!.lebensbuch.at(-1)!.text).toMatch(/Heißt jetzt Funkel/);
    expect(sichtbareInfo(s, kind.id)).toMatchObject({ rufname: 'Funkel', benannt: true, ort: 'bruthaus' });
  });
});

describe('Namensvorschläge', () => {
  const alleNamen = SPIEL_ARTEN.flatMap((a) => [...RUFNAMEN[a].maennlich, ...RUFNAMEN[a].weiblich]);
  const kindMit = (seed: number, aenderung: Partial<Drache>) =>
    fuegeTierHinzu(leeresGestuet(seed), { geschlecht: aenderung.geschlecht ?? 'weiblich', alter: 0, aenderung: { benannt: false, rufname: 'Schlüpfling', herkunft: 'zucht', ...aenderung } });

  it('Jeder Name der Listen ist gültig und steht nur einmal darin', () => {
    expect(new Set(alleNamen.map((n) => n.toLocaleLowerCase('de'))).size).toBe(alleNamen.length);
    const { stand, id } = kindMit(1, {});
    for (const n of alleNamen) expect(pruefeName(stand, id, n), n).toBeNull();
  });

  it('richten sich nach Art und Geschlecht', () => {
    for (const art of SPIEL_ARTEN) for (const geschlecht of ['maennlich', 'weiblich'] as const) {
      const { stand, id } = kindMit(3, { geschlecht, artanteile: { [art]: 1 } });
      const v = namensvorschlaege(stand, id);
      expect(new Set(v).size).toBe(NAMENSVORSCHLAEGE_ANZAHL);
      for (const n of v) expect(RUFNAMEN[art][geschlecht]).toContain(n);
    }
  });

  it('wechseln von Drache zu Drache, bleiben je Drache aber fest', () => {
    const auswahlen = new Set<string>();
    for (let seed = 1; seed <= 20; seed++) {
      const { stand, id } = kindMit(seed, { artanteile: { wyvern: 1 } });
      expect(namensvorschlaege(stand, id)).toEqual(namensvorschlaege(stand, id));
      auswahlen.add(namensvorschlaege(stand, id).join());
    }
    expect(auswahlen.size).toBeGreaterThan(15);
    const erstes = kindMit(5, { artanteile: { wyvern: 1 } });
    const zweites = fuegeTierHinzu(erstes.stand, { geschlecht: 'weiblich', alter: 0, aenderung: { benannt: false, artanteile: { wyvern: 1 } } });
    expect(namensvorschlaege(zweites.stand, zweites.id)).not.toEqual(namensvorschlaege(zweites.stand, erstes.id));
  });

  it('Mischlinge bekommen Namen ihrer Arten, überwiegend der stärkeren', () => {
    const zahl = { glutdrache: 0, wyvern: 0 };
    for (let seed = 1; seed <= 60; seed++) {
      const { stand, id } = kindMit(seed, { artanteile: { glutdrache: 0.75, wyvern: 0.25 } });
      for (const n of namensvorschlaege(stand, id)) {
        if ((RUFNAMEN.glutdrache.weiblich as readonly string[]).includes(n)) zahl.glutdrache++;
        else if ((RUFNAMEN.wyvern.weiblich as readonly string[]).includes(n)) zahl.wyvern++;
        else expect.fail(`${n} passt zu keiner der Arten`);
      }
    }
    expect(zahl.wyvern).toBeGreaterThan(0);
    expect(zahl.glutdrache).toBeGreaterThan(zahl.wyvern);
  });

  it('Vergebene Namen fallen heraus, die übrigen Vorschläge bleiben stehen', () => {
    const { stand, id } = kindMit(4, { artanteile: { lindwurm: 1 } });
    const vorher = namensvorschlaege(stand, id);
    const { stand: s2 } = fuegeTierHinzu(stand, { geschlecht: 'weiblich', aenderung: { rufname: vorher[0]! } });
    const nachher = namensvorschlaege(s2, id);
    expect(nachher).toHaveLength(NAMENSVORSCHLAEGE_ANZAHL);
    expect(nachher.slice(0, -1)).toEqual(vorher.slice(1));
  });
});

describe('Erfahrung durch Training', () => {
  it('Training nach Plan bringt etwas Erfahrung in der Disziplin', () => {
    let { s, a } = zweiTiere(10);
    s = waehleTraining(mitAnlage(s, 'flugparcours'), a, 'rennen');
    const vorher = s.drachen[a]!.erfahrung;
    s = wochen(s, 10);
    expect(s.drachen[a]!.erfahrung.rennen).toBeGreaterThan(vorher.rennen + 2);
    expect(s.drachen[a]!.erfahrung.schau).toBe(vorher.schau);
  });
});

describe('Erfahrungsstufen und Laufbahn (B6)', () => {
  it('Stufen steigen mit der Erfahrung, die Wirkung bleibt stetig bis zum Höchstwert', () => {
    expect(erfahrungsStufe(0)).toMatchObject({ stufe: 0, name: ERFAHRUNGS_STUFEN[0].name, bonusProzent: 0, naechsteAb: ERFAHRUNGS_STUFEN[1].ab });
    const oben = erfahrungsStufe(ERFAHRUNG.max);
    expect(oben.stufe).toBe(ERFAHRUNGS_STUFEN.length - 1);
    expect(oben.naechsteAb).toBeNull();
    expect(oben.bonusProzent).toBeCloseTo(ERFAHRUNG.bonus * 100, 6);
    for (let e = 1; e <= ERFAHRUNG.max; e++) {
      expect(erfahrungsStufe(e).stufe).toBeGreaterThanOrEqual(erfahrungsStufe(e - 1).stufe);
      expect(erfahrungsStufe(e).bonusProzent).toBeGreaterThanOrEqual(erfahrungsStufe(e - 1).bonusProzent);
    }
  });

  it('beim Aufstieg genau ein Eintrag im Lebensbuch; ohne Aufstieg keiner; gedeckelt beim Höchstwert', () => {
    const { s, a } = zweiTiere(11);
    const d0: Drache = { ...s.drachen[a]!, erfahrung: { ...s.drachen[a]!.erfahrung, rennen: ERFAHRUNGS_STUFEN[2].ab - 1 } };
    const n0 = d0.lebensbuch.length;
    const auf = mitErfahrung(d0, 'rennen', 2, 5);
    expect(auf.lebensbuch).toHaveLength(n0 + 1);
    expect(auf.lebensbuch.at(-1)).toMatchObject({ art: 'laufbahn', bezug: 'rennen' });
    expect(auf.lebensbuch.at(-1)!.text).toMatch(/im Rennen/);
    expect(mitErfahrung(auf, 'rennen', 0.5, 6).lebensbuch).toHaveLength(n0 + 1);
    expect(mitErfahrung(d0, 'rennen', 500, 6).erfahrung.rennen).toBe(ERFAHRUNG.max);
  });

  it('Laufbahn: je Disziplin Stufe, Starts und Siege aus den Ergebnissen', () => {
    const { s, a } = zweiTiere(12);
    const l = laufbahn(s, a);
    expect(l.disziplinen.map((x) => x.disziplin)).toEqual([...DISZIPLINEN]);
    for (const x of l.disziplinen) expect(x.siege).toBeLessThanOrEqual(x.starts);
  });

  it('Bestleistung je Disziplin aus den Ergebnissen: Bestzeit, Höchstnote, meiste Punkte, Siegbilanz im Kampf; sonst null', () => {
    const { s, a, b } = zweiTiere(12);
    const e = (disziplin: StartErgebnis['disziplin'], ergebnis: number, drachenId = a, zusatz: Partial<StartErgebnis> = {}): StartErgebnis => ({
      startId: `S-${disziplin}-${ergebnis}`, veranstaltungId: `V-${disziplin}`, veranstaltung: `Probe ${ergebnis}`, liga: 'dorf', disziplin,
      festtag: 'J1-W5', meisterschaft: false, fuehrung: 'selbst', drachenId, woche: 4, p: 0.5, quelleP: 'spieler', ergebnis,
      teilnehmer: 8, rangliste: [], preisgeld: 0, rufAenderung: 0, erfahrung: 0, ...zusatz,
    });
    const liga = (ausgang: 'sieg' | 'niederlage'): Partial<StartErgebnis> => ({
      ligakampf: { gegner: { rivale: RIVALEN[0]!.id, name: 'Rotwind', art: 'glutdrache', aushaengeschild: false }, ausgang },
    });
    const ergebnisse = [
      e('rennen', 51.2), e('rennen', 48.7), e('rennen', 50), e('rennen', 40, b),
      e('schau', 72.5), e('schau', 81.3),
      e('kampf', 115, a, liga('sieg')), e('kampf', 10, a, liga('niederlage')), e('kampf', 112, a, liga('sieg')),
      e('kampf', 0, a, { turnier: {} as StartErgebnis['turnier'] }),
    ];
    const mit: Spielstand = { ...s, wettbewerb: { ...s.wettbewerb, ergebnisse } };
    const best = bestleistungen(mit, a);
    expect(best.rennen).toMatchObject({ art: 'ergebnis', ergebnis: 48.7, veranstaltung: 'Probe 48.7' });
    expect(best.schau).toMatchObject({ art: 'ergebnis', ergebnis: 81.3 });
    expect(best.zielschiessen).toBeNull();
    expect(best.kampf).toEqual({ art: 'siege', siege: 2, kaempfe: 3 });
    expect(bestleistungen(mit, b)).toEqual({ schau: null, rennen: { art: 'ergebnis', ergebnis: 40, veranstaltung: 'Probe 40', woche: 4 }, zielschiessen: null, kampf: null });
  });
});

describe('Lebensdauer, Ruhestand, Abschied', () => {
  it('„Alt“ ab 20–32 Jahren nach LIFE, Lebensende etwa 28–44 Jahre', () => {
    expect(altAbWochen(20)).toBe(20 * WOCHEN_JE_JAHR);
    expect(altAbWochen(92)).toBe(32 * WOCHEN_JE_JAHR);
    const { s, a } = zweiTiere(11);
    const d = s.drachen[a]!;
    for (const life of ['s0', 's3']) {
      const x = { ...d, genom: setzeGenotyp(d.genom, 'LIFE', [life, life]) };
      const ende = lebensendeAlter(x) / WOCHEN_JE_JAHR;
      const alt = altAbWochen(phaenotypVon(x).potenzial.lebensdauer) / WOCHEN_JE_JAHR;
      expect(alt).toBeGreaterThanOrEqual(20);
      expect(alt).toBeLessThanOrEqual(32);
      expect(ende).toBeGreaterThan(27.4);
      expect(ende).toBeLessThan(44.6);
      expect(ende - alt).toBeGreaterThanOrEqual(7.4);
    }
  });

  it('Leistungskurve: Plateau bis 14 Jahre, dann knapp 1 % je Jahr, ab „Alt“ deutlich', () => {
    const { s, a } = zweiTiere(12);
    const d = s.drachen[a]!;
    const mit = (jahre: number): Drache => ({ ...d, geschluepft: s.woche - jahre * WOCHEN_JE_JAHR });
    expect(altersfaktor(mit(3), s.woche)).toBe(1);
    expect(altersfaktor(mit(14), s.woche)).toBe(1);
    const neun = altersfaktor(mit(18), s.woche);
    expect(1 - neun).toBeGreaterThan(0.02 - 1e-9);
    expect(1 - neun).toBeLessThan(0.04 + 1e-9);
    const alt = altAbWochen(phaenotypVon(d).potenzial.lebensdauer) / WOCHEN_JE_JAHR;
    const vorAlt = altersfaktor(mit(alt), s.woche);
    const nachAlt = altersfaktor(mit(alt + 4), s.woche);
    expect(vorAlt - nachAlt).toBeGreaterThan(0.1);
    expect(auspraegung(mit(alt + 2), s.woche).geschwindigkeit).toBeLessThan(auspraegung(mit(5), s.woche).geschwindigkeit);
    expect(auspraegung(mit(alt + 2), s.woche).masse).toBe(auspraegung(mit(5), s.woche).masse);
    expect(lebensabschnitt(mit(5), s.woche)).toBe('bluete');
    expect(lebensabschnitt(mit(18), s.woche)).toBe(alt > 18 ? 'veteran' : 'alt');
    expect(lebensabschnitt(mit(alt + 1), s.woche)).toBe('alt');
  });

  it('Ruhestand ab Veteran: Sonnenwiese statt Box, Mentor-Bonus für Jungtiere', () => {
    let s = leeresGestuet(13);
    const alt = fuegeTierHinzu(s, { geschlecht: 'weiblich', alter: 17 * WOCHEN_JE_JAHR, aenderung: { eigenheiten: [], planId: 'plan-ausgewogen' } });
    const jung = fuegeTierHinzu(alt.stand, { geschlecht: 'maennlich', alter: 40 });
    const klein = fuegeTierHinzu(jung.stand, { geschlecht: 'maennlich', alter: 3, aenderung: { bindung: 30, eigenheiten: [] } });
    s = klein.stand;
    expect(pruefeRuhestand(s, jung.id)).toMatch(/zu jung/);
    expect(pruefeRuhestand(s, alt.id)).toBeNull();
    const vorher = wochen(s, 1).drachen[klein.id]!.bindung;
    s = schickeInRuhestand(s, alt.id);
    expect(s.drachen[alt.id]!.status).toBe('ruhestand');
    // Der eigene Trainingsplan entfällt: Auf der Sonnenwiese gilt der Standardplan.
    expect(s.drachen[alt.id]!.planId).toBeNull();
    expect(ruhestaendler(s).map((d) => d.id)).toEqual([alt.id]);
    expect(freieWiesenplaetze(s)).toBe(1);
    expect(unterbringung(s).boxen).not.toContain(alt.id);
    expect(unterbringung(s).sonnenwiese[0]).toBe(alt.id);
    expect(sichtbareInfo(s, alt.id).ort).toBe('sonnenwiese');
    expect(s.drachen[alt.id]!.lebensbuch.at(-1)).toMatchObject({ art: 'ruhestand' });
    expect(pruefeRuhestand(s, alt.id)).toMatch(/schon im Ruhestand/);
    expect(wochen(s, 1).drachen[klein.id]!.bindung).toBeGreaterThan(vorher);
    // Ein Vorhaben bleibt im Ruhestand möglich, die Schauvorbereitung nicht.
    expect(pruefeVorhabenZiel(s, 'badetage', alt.id)).toBeNull();
    expect(pruefeVorhabenZiel(s, 'grosseSchau', alt.id)).toMatch(/Ruhestand/);
  });

  it('Abschied am Lebensende: Status, Brief, Ahnengalerie mit Rahmen nach Titeln', () => {
    let s = leeresGestuet(14);
    const greis = fuegeTierHinzu(s, { geschlecht: 'weiblich', alter: 0 });
    s = greis.stand;
    const d = s.drachen[greis.id]!;
    const ende = lebensendeAlter(d);
    s = aendereDrache(s, greis.id, { geschluepft: s.woche - ende + 1, titel: [{ art: 'sieger' as const, festtag: 14, liga: 'dorf' as const, disziplin: 'schau' as const, rennklasse: null }] });
    expect(lebensphase(s.drachen[greis.id]!, s.woche)).toBe('alt');
    const r = beendeWoche(s);
    const nach = r.stand.drachen[greis.id]!;
    expect(nach.status).toBe('verabschiedet');
    expect(nach.lebensbuch.at(-1)).toMatchObject({ art: 'abschied' });
    expect(r.bericht.ereignisse.some((e) => e.art === 'abschied' && e.drachenId === greis.id)).toBe(true);
    expect(r.stand.post.some((b) => b.art === 'abschied' && b.drachenId === greis.id)).toBe(true);
    expect(ahnengalerie(r.stand)).toEqual([expect.objectContaining({ drachenId: greis.id, rahmen: 'silber', titel: [{ art: 'sieger' as const, festtag: 14, liga: 'dorf' as const, disziplin: 'schau' as const, rennklasse: null }] })]);
    expect(eigeneDrachen(r.stand)).toHaveLength(0);
    expect(sichtbareInfo(r.stand, greis.id).status).toBe('verabschiedet');
    expect(LEBEN.altMinJahre).toBe(20);
  });
});

describe('Prägung des Lieblingsfutters in der Aufzucht', () => {
  it('das Futter der Jugend wird aufsummiert; bis zum Halbstarken lässt sich das Lieblingsfutter nicht aufdecken', () => {
    let s = leeresGestuet(31);
    const jung = fuegeTierHinzu(s, { geschlecht: 'weiblich', alter: 1 });
    const plan = legePlanAn(jung.stand, { name: 'Fischkost', futter: { fisch: 4, hammel: 1, erz: 1 } });
    s = weisePlanZu(plan.stand, plan.planId, [jung.id]);
    const vorher = s.drachen[jung.id]!;
    expect(vorher.praegung.futter).toEqual({});
    s = wochen(s, 1);
    expect(s.drachen[jung.id]!.praegung.futter).toEqual({ fisch: 4, hammel: 1, erz: 1 });
    expect(verborgenes(s.drachen[jung.id]!).some((v) => v.art === 'vorliebe' && v.vorliebe === 'lieblingsfutter')).toBe(false);
    expect(s.drachen[jung.id]!.vorlieben.aufgedeckt.lieblingsfutter).toBeNull();
    // Kennenlernen deckt in der Jugend nie das Lieblingsfutter auf.
    for (let w = 0; w < 3; w++) {
      s = gemeinsameWoche(s, jung.id).stand;
      expect(s.drachen[jung.id]!.vorlieben.aufgedeckt.lieblingsfutter).toBeNull();
    }
    s = wochen(s, 1);
    const halbstark = s.drachen[jung.id]!;
    expect(lebensphase(halbstark, s.woche)).toBe('halbstarker');
    expect(halbstark.eigenheiten.length).toBeGreaterThanOrEqual(2);
    expect(halbstark.praegung.futter).toEqual({ fisch: 20, hammel: 5, erz: 5 });
    expect(halbstark.vorlieben.lieblingsfutter).not.toBe(halbstark.vorlieben.abneigung);
    expect(verborgenes(halbstark).some((v) => v.art === 'vorliebe' && v.vorliebe === 'lieblingsfutter')).toBe(true);
    // Nach der Prägung bleibt es dabei.
    expect(wochen(s, 3).drachen[jung.id]!.vorlieben.lieblingsfutter).toBe(halbstark.vorlieben.lieblingsfutter);
  });

  it('etwa jedes zweite Mal wird ein Futter der Aufzucht zum Lieblingsfutter, gewichtet nach Portionen – nie die Abneigung', () => {
    const { s, a } = zweiTiere(32, 3);
    const d0 = s.drachen[a]!;
    const d = {
      ...d0,
      praegung: { ...d0.praegung, futter: { fisch: 30, hammel: 6, kohle: 12 } },
      vorlieben: { ...d0.vorlieben, lieblingsfutter: 'beeren' as const, abneigung: 'kohle' as const },
    };
    const zaehler: Record<string, number> = {};
    const n = 2000;
    for (let i = 0; i < n; i++) {
      const f = praegeLieblingsfutter(d, erzeugeZufall(i)).vorlieben.lieblingsfutter;
      zaehler[f] = (zaehler[f] ?? 0) + 1;
    }
    expect(zaehler.kohle).toBeUndefined();
    expect(zaehler.beeren! / n).toBeCloseTo(1 - VORLIEBEN_PRAEGUNG.chance, 1);
    expect(zaehler.fisch! / n).toBeCloseTo((VORLIEBEN_PRAEGUNG.chance * 30) / 36, 1);
    expect(zaehler.hammel! / n).toBeCloseTo((VORLIEBEN_PRAEGUNG.chance * 6) / 36, 1);
    // Ein schon bekanntes Lieblingsfutter und Tiere ohne Aufzucht im Gestüt bleiben unberührt.
    const bekannt = { ...d, vorlieben: { ...d.vorlieben, aufgedeckt: { ...d.vorlieben.aufgedeckt, lieblingsfutter: { woche: 0, quelle: 'vorhaben' as const } } } };
    expect(praegeLieblingsfutter(bekannt, erzeugeZufall(1))).toBe(bekannt);
    const ohne = { ...d, praegung: { ...d.praegung, futter: {} } };
    expect(praegeLieblingsfutter(ohne, erzeugeZufall(1))).toBe(ohne);
  });
});

describe('Eigenheiten-Katalog (24 Einträge)', () => {
  it('umfasst 24 Eigenheiten mit symmetrischen Ausschlüssen und deckt alle vier Disziplinen ab', () => {
    const alle = Object.values(EIGENHEITEN);
    expect(alle).toHaveLength(24);
    for (const def of alle) {
      for (const gegen of def.ausschluss ?? []) {
        expect(EIGENHEITEN[gegen].ausschluss ?? []).toContain(def.id);
      }
    }
    expect(DISZIPLIN.schau.eigenheit?.id).toBe('angeber');
    expect(DISZIPLIN.rennen.eigenheit?.id).toBe('draufgaenger');
    expect(DISZIPLIN.zielschiessen.eigenheit?.id).toBe('scharfschuetze');
    expect(DISZIPLIN.kampf.eigenheit?.id).toBe('kaempferherz');
  });

  it('Scharfschütze und Kämpferherz wirken in Zielschießen bzw. Kampf', () => {
    let { s, a } = zweiTiere(41);
    s = aendereDrache(s, a, {
      eigenheiten: [
        { id: 'scharfschuetze', aufgedeckt: { woche: 0, quelle: 'vorhaben' } },
        { id: 'kaempferherz', aufgedeckt: { woche: 0, quelle: 'vorhaben' } },
      ],
    });
    const d = s.drachen[a]!;
    const schiessen = korridorEinfluesse(s, d, { id: 'v1', woche: 2, festtag: 'f1', name: 'Dorfschießen', disziplin: 'zielschiessen', liga: 'dorf', meisterschaft: false, modus: 'feld', startgebuehr: 0, preisgeld: [0, 0, 0], rufMindestens: 0 });
    const kampf = korridorEinfluesse(s, d, { id: 'v2', woche: 2, festtag: 'f1', name: 'Dorfkampf', disziplin: 'kampf', liga: 'dorf', meisterschaft: false, modus: 'liga', startgebuehr: 0, preisgeld: [0, 0, 0], rufMindestens: 0 });
    expect(schiessen.some((e) => e.eigenheit === 'scharfschuetze' && e.o > 0)).toBe(true);
    expect(kampf.some((e) => e.eigenheit === 'kaempferherz' && e.o > 0)).toBe(true);
  });

  it('Einzelgänger, Winterkind und Genügsam wirken auf die Stimmung', () => {
    let s = leeresGestuet(42);
    const eins = fuegeTierHinzu(s, { geschlecht: 'weiblich', alter: 40 });
    s = eins.stand;
    const d0 = s.drachen[eins.id]!;
    // Einzelgänger allein im Stall kein Allein-Abzug → zufrieden (neutral: ruhig)
    const alleinNeutral = beendeWoche(aendereDrache(s, eins.id, {
      eigenheiten: [],
      vorlieben: { ...d0.vorlieben, lieblingsfutter: 'kohle', abneigung: 'beeren' },
    })).stand.drachen[eins.id]!.stimmung;
    const alleinEinzel = beendeWoche(aendereDrache(s, eins.id, {
      eigenheiten: [{ id: 'einzelgaenger', aufgedeckt: null }],
      vorlieben: { ...d0.vorlieben, lieblingsfutter: 'kohle', abneigung: 'beeren' },
    })).stand.drachen[eins.id]!.stimmung;
    expect(alleinNeutral).toBe('ruhig');
    expect(alleinEinzel).toBe('zufrieden');

    // Genügsam: Abneigungsfutter drückt die Stimmung nicht (zufrieden statt ruhig)
    const zwei = fuegeTierHinzu(s, { geschlecht: 'maennlich', alter: 40 });
    const p = legePlanAn(zwei.stand, { name: 'Beerenkost', futter: { beeren: 4, fisch: 2 } });
    const mitPlan = weisePlanZu(p.stand, p.planId, [eins.id]);
    const abneigungOhne = beendeWoche(aendereDrache(mitPlan, eins.id, {
      eigenheiten: [],
      vorlieben: { ...d0.vorlieben, lieblingsfutter: 'kohle', abneigung: 'beeren' },
    })).stand.drachen[eins.id]!.stimmung;
    const abneigungGenuegsam = beendeWoche(aendereDrache(mitPlan, eins.id, {
      eigenheiten: [{ id: 'genuegsam', aufgedeckt: null }],
      vorlieben: { ...d0.vorlieben, lieblingsfutter: 'kohle', abneigung: 'beeren' },
    })).stand.drachen[eins.id]!.stimmung;
    expect(abneigungOhne).toBe('ruhig');
    expect(abneigungGenuegsam).toBe('zufrieden');

    // Winterkind: im Winter zufrieden (+1), im Sommer nur ruhig (−1) bzw. mit Erschöpfung missmutig
    const basis = aendereDrache(zwei.stand, eins.id, {
      eigenheiten: [{ id: 'winterkind', aufgedeckt: null }],
      vorlieben: { ...d0.vorlieben, lieblingsfutter: 'kohle', abneigung: 'beeren' },
    });
    const sommer = beendeWoche({ ...basis, woche: 6 }).stand.drachen[eins.id]!.stimmung;
    const winter = beendeWoche({ ...basis, woche: 18 }).stand.drachen[eins.id]!.stimmung;
    expect(sommer).toBe('ruhig');
    expect(winter).toBe('zufrieden');
  });

  it('Wasserratte gewinnt an der Küste mehr Bindung', () => {
    let { s, a } = zweiTiere(43);
    const neutral = aendereDrache(s, a, { bindung: 30, eigenheiten: [] });
    const ratte = aendereDrache(s, a, { bindung: 30, eigenheiten: [{ id: 'wasserratte', aufgedeckt: null }] });
    const rNeutral = waehleImAusflug(beginneAusflug(neutral, a, 'kueste').stand, 0);
    const rRatte = waehleImAusflug(beginneAusflug(ratte, a, 'kueste').stand, 0);
    expect(rRatte.stand.drachen[a]!.bindung).toBeGreaterThan(rNeutral.stand.drachen[a]!.bindung);
  });

  it('Zäh senkt die Wahrscheinlichkeit einer Blessur deutlich', () => {
    const { s, a } = zweiTiere(44);
    const neutral = { ...s.drachen[a]!, eigenheiten: [] };
    const zaeh = { ...s.drachen[a]!, eigenheiten: [{ id: 'zaeh' as const, aufgedeckt: null }] };
    let trefferNeutral = 0;
    let trefferZaeh = 0;
    for (let i = 0; i < 400; i++) {
      if (ziehBlessur(i, 'test', neutral, 3, 10) !== null) trefferNeutral++;
      if (ziehBlessur(i, 'test', zaeh, 3, 10) !== null) trefferZaeh++;
    }
    expect(trefferNeutral).toBeGreaterThan(40);
    expect(trefferZaeh).toBeLessThan(trefferNeutral * 0.7);
  });
});

describe('Tierärztin und Blessur-Schonung', () => {
  it('verkürzt die Schonung um eine Woche (3 Wochen normal, 2 mit Tierärztin) bei direkter Entstehung und nachträglich im Wochenlauf', () => {
    expect(blessurWochen(50, false)).toBe(3);
    expect(blessurWochen(50, true)).toBe(2);
    expect(blessurWochen(30, false)).toBe(3);
    expect(blessurWochen(30, true)).toBe(2);

    let { s, a } = zweiTiere(51);
    s = { ...s, gestuet: { ...s.gestuet, geld: 2000 } };
    expect(anwesendeTieraerztin(s)).toBeNull();
    // Drache holt sich eine 3-Wochen-Blessur ohne Tierärztin
    s = aendereDrache(s, a, mitBlessur(s.drachen[a]!, s.woche, s.woche + 4, 'im Dorfkampf'));
    // Tierärztin einstellen → im nächsten Wochenwechsel verkürzt sie die Blessur einmalig um 1 Woche
    s = stellePersonalEin(s, 'tieraerztin-hella');
    expect(anwesendeTieraerztin(s)?.id).toBe('tieraerztin-hella');
    const r1 = beendeWoche(s);
    expect(r1.stand.drachen[a]!.blessur).toEqual({ seit: s.woche, bis: s.woche + 3, versorgt: true });
    expect(r1.bericht.ereignisse.some((e) => e.art === 'blessur' && e.drachenId === a && e.text.includes('Tierärztin Hella'))).toBe(true);
    // Keine zweite Verkürzung in der Folgewoche
    const r2 = beendeWoche(r1.stand);
    expect(r2.stand.drachen[a]!.blessur?.bis).toBe(s.woche + 3);
    // In Woche s.woche + 3 ist der Drache wieder gesund
    const r3 = beendeWoche(r2.stand);
    expect(r3.stand.drachen[a]!.blessur).toBeUndefined();
  });

  it('auf Fortbildung verkürzt die Tierärztin keine Blessuren', () => {
    let { s, a } = zweiTiere(52);
    s = { ...s, gestuet: { ...s.gestuet, geld: 2000 } };
    s = stellePersonalEin(s, 'tieraerztin-hella');
    s = schickeAufFortbildung(s, 'tieraerztin-hella');
    expect(anwesendeTieraerztin(s)).toBeNull();
    s = aendereDrache(s, a, mitBlessur(s.drachen[a]!, s.woche, s.woche + 4, 'im Dorfkampf'));
    const r = beendeWoche(s);
    expect(r.stand.drachen[a]!.blessur?.bis).toBe(s.woche + 4);
    expect(r.stand.drachen[a]!.blessur?.versorgt).toBeUndefined();
  });
});

describe('Abschiedsszene und Option „Ohne Abschied“', () => {
  it('abschiedInfo liefert Lebensdaten, Aussehen und Rahmen eines verabschiedeten Drachen', () => {
    let s = leeresGestuet(61);
    const greis = fuegeTierHinzu(s, { geschlecht: 'weiblich', alter: 0 });
    s = greis.stand;
    const d = s.drachen[greis.id]!;
    const ende = lebensendeAlter(d);
    s = aendereDrache(s, greis.id, { geschluepft: s.woche - ende + 1, titel: [{ art: 'meister' as const, liga: 'dorf' as const, disziplin: 'schau' as const }] });
    const nach = beendeWoche(s).stand;
    const brief = nach.post.find((b) => b.art === 'abschied' && b.drachenId === greis.id)!;
    expect(brief).toBeDefined();
    const info = abschiedInfo(nach, brief.id);
    expect(info.drachenId).toBe(greis.id);
    expect(info.istEigener).toBe(true);
    expect(info.rahmen).toBe('gold');
    expect(info.drachenTitel).toEqual(['Dorfmeister in der Schau']);
    expect(info.alterJahre).toBeGreaterThanOrEqual(25);
    expect(info.aussehen).toBeDefined();
  });

  it('im Modus „Ohne Abschied“ bleiben Drachen über das Lebensende hinaus im Gestüt; nach Abschalten nehmen sie Abschied', () => {
    const start = neuesSpiel(62, { ohneAbschied: true });
    expect(start.einstellungen.ohneAbschied).toBe(true);

    let s = setzeOhneAbschied(leeresGestuet(63), true);
    const greis = fuegeTierHinzu(s, { geschlecht: 'maennlich', alter: 0 });
    s = greis.stand;
    const d = s.drachen[greis.id]!;
    const ende = lebensendeAlter(d);
    s = aendereDrache(s, greis.id, { geschluepft: s.woche - ende + 1, status: 'ruhestand' });
    const weiterOhne = wochen(s, 3);
    expect(weiterOhne.drachen[greis.id]!.status).toBe('ruhestand');
    expect(ahnengalerie(weiterOhne)).toHaveLength(0);
    expect(weiterOhne.post.some((b) => b.art === 'abschied')).toBe(false);

    // Nach Ausschalten der Option nimmt der Drache im nächsten Wochenwechsel Abschied
    const mitAbschied = beendeWoche(setzeOhneAbschied(weiterOhne, false)).stand;
    expect(mitAbschied.drachen[greis.id]!.status).toBe('verabschiedet');
    expect(ahnengalerie(mitAbschied)).toHaveLength(1);
  });
});

describe('Stufenaufstieg im Startergebnis (ADR 0040)', () => {
  it('ein Start, der eine neue Stufe bringt, vermerkt sie im Ergebnis; sonst nicht', async () => {
    const { neuesSpiel: ns, festtagInWoche, pruefeStart, bereiteStartVor, werteStartAus, eigeneDrachen: eigene } = await import('../../src/index.ts');
    let s = ns(5);
    while (!festtagInWoche(s.woche)) s = beendeWoche(s).stand;
    const f = festtagInWoche(s.woche)!;
    const d = eigene(s).find((x) => f.veranstaltungen.some((v) => pruefeStart(s, v.id, x.id) === null))!;
    const v = f.veranstaltungen.find((x) => pruefeStart(s, x.id, d.id) === null)!;
    const knapp = { ...d, erfahrung: { ...d.erfahrung, [v.disziplin]: ERFAHRUNGS_STUFEN[1].ab - 0.5 } };
    s = { ...s, drachen: { ...s.drachen, [d.id]: knapp } };
    const start = bereiteStartVor(s, v.id, d.id);
    const r = werteStartAus(start.stand, start.stand.wettbewerb.offeneStarts.at(-1)!.id, 'coach').stand;
    const e = r.wettbewerb.ergebnisse.at(-1)!;
    expect(e.neueStufe).toBe(1);
    expect(r.drachen[d.id]!.lebensbuch.some((x) => x.art === 'laufbahn')).toBe(true);
  });
});
