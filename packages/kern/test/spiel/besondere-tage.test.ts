import { describe, expect, it } from 'vitest';
import {
  BESONDERE_TAGE, BRUTPFLEGE_TAG, SCHAUVORBEREITUNG, TECHNIK, TECHNIKEN, type Veranstaltung, basiswert, beendeWoche,
  bereiteSchauVor, bereiteStartVor, besondereTage, festtagInWoche, neuesSpiel, pflegeBrut, pruefeBesondererTag, pruefeBrutpflege,
  pruefeSchauvorbereitung, pruefeTechnik, pruefeVergessen, schlupfchance, sichtbareInfo, startaussicht, technikInfo, uebeTechnik,
  vergesseTechnik,
} from '../../src/index.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, wochen } from './hilfen.ts';

function gestuet(seed = 1) {
  const s0 = leeresGestuet(seed);
  const a = fuegeTierHinzu(s0, { art: 'funkendrache', geschlecht: 'weiblich', aenderung: { bindung: 30, eigenheiten: [], rufname: 'Asche' } });
  return { s: a.stand, a: a.id };
}

function probe(woche: number, teil: Partial<Veranstaltung>): Veranstaltung {
  return {
    id: 'probe', woche, name: 'Probe', disziplin: 'rennen', modus: 'feld', liga: 'dorf', klasse: 'offen', rennklasse: 'flug', strecke: 'sprint', startgebuehr: 0, preisgeld: [],
    rufMindestens: 0, festtag: 'probe', meisterschaft: false, ...teil,
  };
}

describe('Besondere Tage: Zähler', () => {
  it('drei je Jahreszeit; sie verfallen am Ende der Jahreszeit', () => {
    let { s, a } = gestuet();
    expect(BESONDERE_TAGE.jeJahreszeit).toBe(3);
    expect(besondereTage(s)).toMatchObject({ gesamt: 3, uebrig: 3, letzteWoche: 5, jahreszeit: 'fruehling' });
    for (const t of Object.keys(TECHNIKEN).slice(0, 3)) s = uebeTechnik(s, a, t).stand;
    expect(besondereTage(s).uebrig).toBe(0);
    expect(besondereTage(s).genutzt.map((x) => x.art)).toEqual(['technik', 'technik', 'technik']);
    expect(pruefeBesondererTag(s)).toMatch(/In diesem Frühling sind alle besonderen Tage verbraucht/);
    expect(() => uebeTechnik(s, a, Object.keys(TECHNIKEN)[3]!)).toThrow(/verbraucht/);
    // Neue Jahreszeit: wieder drei (nicht genutzte verfallen, es gibt kein Ansparen).
    s = wochen({ ...s, woche: 5 }, 1);
    expect(besondereTage(s)).toMatchObject({ uebrig: 3, jahreszeit: 'sommer', genutzt: [] });
    // Besondere Tage stehen im Brief über den Zeitraum.
    expect(s.zeit.zeitraum.ereignisse.filter((e) => e.art === 'besondererTag')).toHaveLength(3);
  });
});

describe('Brutpflege', () => {
  it('am Ei wirkt ein Tag wie drei frühere Tagewerke; nur Eier im Nest und Jungtiere', () => {
    let s = neuesSpiel(3);
    const ei = s.eier.D3!;
    const vorher = schlupfchance(ei, 30);
    const r = pflegeBrut(s, 'D3');
    expect(r.stand.eier.D3!.brutpflege).toBe(BRUTPFLEGE_TAG.einheiten);
    expect(schlupfchance(r.stand.eier.D3!, 30)).toBeGreaterThan(vorher);
    expect(r.ergebnis).toMatchObject({ art: 'brutpflege', zielId: 'D3', titel: 'Ein Tag am Nest' });
    expect(r.ergebnis.text).not.toMatch(/\{/);
    expect(pruefeBrutpflege(s, 'D1')).toMatch(/kein Jungtier/);
    // Nach dem Schlupf: der Schlüpfling bekommt viel Bindung und Prägung.
    s = wochen(r.stand, 2);
    const kind = Object.values(s.drachen).find((d) => d.herkunft === 'zucht')!;
    expect(kind.bindung).toBeGreaterThan(30);
    const t = pflegeBrut(s, kind.id);
    expect(t.stand.drachen[kind.id]!.bindung).toBeGreaterThan(kind.bindung + 5);
    expect(t.stand.drachen[kind.id]!.praegung.zuwendung).toBe(kind.praegung.zuwendung + BRUTPFLEGE_TAG.einheiten);
    expect(t.ergebnis.text).toMatch(new RegExp(kind.name));
  });
});

describe('Schauvorbereitung', () => {
  it('hebt den Schau-Basiswert nur am nächsten Festtag; höchstens zwei Tage; nicht mehr nach der Nennung', () => {
    const { s, a } = gestuet(4);
    const fest = festtagInWoche(1)!;
    const schau = fest.veranstaltungen.find((v) => v.disziplin === 'schau' && v.liga === 'dorf' && v.klasse === 'funkendrache')!;
    const andere = festtagInWoche(4)!.veranstaltungen.find((v) => v.disziplin === 'schau' && v.liga === 'dorf')!;
    const r1 = bereiteSchauVor(s, a);
    const r2 = bereiteSchauVor(r1.stand, a);
    expect(r2.stand.drachen[a]!.schauvorbereitung).toEqual({ festtag: fest.id, tage: 2 });
    expect(pruefeSchauvorbereitung(r2.stand, a)).toMatch(/bestens vorbereitet/);
    const d0 = s.drachen[a]!;
    const d2 = r2.stand.drachen[a]!;
    expect(basiswert(d2, schau, 1).vorbereitung).toBeCloseTo(1 + 2 * SCHAUVORBEREITUNG.bonusJeTag);
    expect(basiswert({ ...d2, stimmung: d0.stimmung }, schau, 1).basiswert).toBeGreaterThan(basiswert(d0, schau, 1).basiswert * (1 + 2 * SCHAUVORBEREITUNG.bonusJeTag - 0.005));
    expect(basiswert(d2, andere, 4).vorbereitung).toBe(1);
    expect(r1.ergebnis.wirkungen[0]).toMatch(new RegExp(`\\+${Math.round(SCHAUVORBEREITUNG.bonusJeTag * 100)} % Basiswert`));
    // Am Festtag: sichtbar in den Einflüssen, nach der Nennung nicht mehr möglich; danach entfällt sie.
    let t = { ...r1.stand, woche: 1 };
    expect(startaussicht(t, schau.id, a).einfluesse).toContainEqual(expect.objectContaining({ quelle: 'vorbereitung', o: 0, basis: SCHAUVORBEREITUNG.bonusJeTag }));
    t = bereiteStartVor(t, schau.id, a).stand;
    expect(pruefeSchauvorbereitung(t, a)).toMatch(/schon angemeldet/);
    expect(beendeWoche(t).stand.drachen[a]!.schauvorbereitung).toBeUndefined();
    // Jungtiere und Ruheständler nicht.
    const jung = fuegeTierHinzu(s, { geschlecht: 'maennlich', alter: 3 });
    expect(pruefeSchauvorbereitung(jung.stand, jung.id)).toMatch(/zu jung/);
  });
});

describe('Techniken', () => {
  it('drei Tage bis zur Technik; +2 % Basiswert nur im Anwendungsfall; sichtbar in sichtbareInfo und der Startaussicht', () => {
    const { s, a } = gestuet(5);
    const geuebt = Object.values(TECHNIKEN).filter((t) => t.lernweg.weg === 'uebung');
    for (const k of ['flug', 'boden'] as const) expect(geuebt.filter((t) => t.anwendung.disziplin === 'rennen' && t.anwendung.rennklasse === k)).toHaveLength(3);
    expect(geuebt.filter((t) => t.anwendung.disziplin === 'schau')).toHaveLength(3);
    let t = s;
    const texte: string[] = [];
    for (let i = 0; i < TECHNIK.tage; i++) {
      const r = uebeTechnik(t, a, 'blitzstart');
      t = r.stand;
      texte.push(r.ergebnis.text);
      if (i < 2) expect(technikInfo(t, a).find((x) => x.id === 'blitzstart')).toMatchObject({ fortschritt: i + 1, gelernt: false, aktiv: true });
    }
    expect(new Set(texte).size).toBe(3);
    expect(texte.every((x) => x.includes('Asche') && !x.includes('{'))).toBe(true);
    expect(technikInfo(t, a).find((x) => x.id === 'blitzstart')).toMatchObject({ fortschritt: 3, gelernt: true });
    expect(pruefeTechnik(t, a, 'blitzstart')).toMatch(/alle besonderen Tage verbraucht/);
    expect(pruefeTechnik({ ...t, woche: 6 }, a, 'blitzstart')).toMatch(/beherrscht Blitzstart schon/);
    expect(t.drachen[a]!.lebensbuch.at(-1)).toMatchObject({ art: 'technik', text: 'Technik gelernt: Blitzstart.' });
    expect(sichtbareInfo(t, a).techniken).toEqual([expect.objectContaining({ id: 'blitzstart', gelernt: true, anwendungText: 'Flugrennen auf der Sprintstrecke' })]);
    const d0 = { ...s.drachen[a]!, erschoepfung: 0, erfahrung: { schau: 0, rennen: 0, zielschiessen: 0, kampf: 0 } };
    const d1 = { ...d0, techniken: t.drachen[a]!.techniken };
    const sprint = probe(1, { strecke: 'sprint' });
    const berg = probe(1, { strecke: 'bergpass' });
    expect(basiswert(d1, sprint, 1).basiswert / basiswert(d0, sprint, 1).basiswert).toBeCloseTo(1.02, 2);
    expect(basiswert(d1, berg, 1).basiswert).toBe(basiswert(d0, berg, 1).basiswert);
    // Startaussicht eines echten Festtags mit Sprint: die Technik steht in den Einflüssen.
    const fest = [1, 4, 7, 10, 13, 16, 19, 22].map((w) => festtagInWoche(w)!).find((f) => f.strecke === 'sprint')!;
    const rennen = fest.veranstaltungen.find((v) => v.disziplin === 'rennen' && v.liga === 'dorf')!;
    expect(startaussicht({ ...t, woche: fest.woche }, rennen.id, a).einfluesse).toContainEqual(
      expect.objectContaining({ quelle: 'technik', text: 'Technik „Blitzstart“', basis: TECHNIK.bonus, o: 0 }),
    );
  });

  it('höchstens vier aktive Techniken; Vergessen macht Platz', () => {
    const { s, a } = gestuet(6);
    const ids = Object.keys(TECHNIKEN);
    const mitVier = aendereDrache(s, a, { techniken: { [ids[0]!]: 3, [ids[1]!]: 3, [ids[2]!]: 1, [ids[3]!]: 2 } });
    expect(pruefeTechnik(mitVier, a, ids[4]!)).toMatch(/schon 4 Techniken/);
    expect(pruefeTechnik(mitVier, a, ids[2]!)).toBeNull();
    expect(pruefeVergessen(mitVier, a, ids[5]!)).toMatch(/kennt diese Technik nicht/);
    const weniger = vergesseTechnik(mitVier, a, ids[0]!);
    expect(pruefeTechnik(weniger, a, ids[4]!)).toBeNull();
    expect(besondereTage(weniger).uebrig).toBe(3);
    const jung = fuegeTierHinzu(s, { geschlecht: 'maennlich', alter: 3 });
    expect(pruefeTechnik(jung.stand, jung.id, ids[0]!)).toMatch(/zu jung/);
  });
});
