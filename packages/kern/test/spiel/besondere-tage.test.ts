import { describe, expect, it } from 'vitest';
import {
  BESONDERE_TAGE, KAMPF_TECHNIK, TECHNIK, TECHNIKEN, besondereTage, festtageImJahr, pruefeBesondererTag,
  pruefeTechnik, pruefeTechnikUeben, pruefeVergessen, sichtbareInfo, technikInfo, technikWirkung, uebeTechnik, vergesseTechnik,
} from '../../src/index.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, wochen } from './hilfen.ts';

function gestuet(seed = 1) {
  const s0 = leeresGestuet(seed);
  const a = fuegeTierHinzu(s0, { art: 'funkendrache', geschlecht: 'weiblich', aenderung: { bindung: 30, eigenheiten: [], rufname: 'Asche' } });
  return { s: a.stand, a: a.id };
}

describe('Besondere Tage: Zähler', () => {
  it('drei je Jahreszeit; sie verfallen am Ende der Jahreszeit', () => {
    let { s, a } = gestuet();
    const uebungen = Object.values(TECHNIKEN).filter((t) => t.lernweg.weg === 'uebung').map((t) => t.id);
    expect(uebungen).toHaveLength(3);
    expect(BESONDERE_TAGE.jeJahreszeit).toBe(3);
    expect(besondereTage(s)).toMatchObject({ gesamt: 3, uebrig: 3, letzteWoche: 5, jahreszeit: 'fruehling' });
    for (const t of uebungen) s = uebeTechnik(s, a, t).stand;
    expect(besondereTage(s).uebrig).toBe(0);
    expect(besondereTage(s).genutzt.map((x) => x.art)).toEqual(['technik', 'technik', 'technik']);
    expect(pruefeBesondererTag(s)).toMatch(/In diesem Frühling sind alle besonderen Tage verbraucht/);
    expect(() => uebeTechnik(s, a, uebungen[0]!)).toThrow(/verbraucht/);
    // Neue Jahreszeit: wieder drei (nicht genutzte verfallen, es gibt kein Ansparen).
    s = wochen({ ...s, woche: 5 }, 1);
    expect(besondereTage(s)).toMatchObject({ uebrig: 3, jahreszeit: 'sommer', genutzt: [] });
    // Besondere Tage stehen im Brief über den Zeitraum.
    expect(s.zeit.zeitraum.ereignisse.filter((e) => e.art === 'besondererTag')).toHaveLength(3);
  });
});

describe('Techniken', () => {
  it('drei dauerhafte Kampftechniken zum Üben; drei Tage bis gelernt; wirken in jedem Kampf; veraltete IDs werden ignoriert', () => {
    const { s, a } = gestuet(5);
    const geuebt = Object.values(TECHNIKEN).filter((t) => t.lernweg.weg === 'uebung');
    expect(geuebt.map((t) => t.id).sort()).toEqual(['kurzerAtem', 'rammstoss', 'schweiffinte']);
    let t = s;
    const texte: string[] = [];
    for (let i = 0; i < TECHNIK.tage; i++) {
      const r = uebeTechnik(t, a, 'rammstoss');
      t = r.stand;
      texte.push(r.ergebnis.text);
      if (i < 2) expect(technikInfo(t, a).find((x) => x.id === 'rammstoss')).toMatchObject({ fortschritt: i + 1, gelernt: false, aktiv: true });
    }
    expect(new Set(texte).size).toBe(3);
    expect(texte.every((x) => x.includes('Asche') && !x.includes('{'))).toBe(true);
    expect(technikInfo(t, a).find((x) => x.id === 'rammstoss')).toMatchObject({ fortschritt: 3, gelernt: true });
    expect(pruefeTechnik(t, a, 'rammstoss')).toMatch(/alle besonderen Tage verbraucht/);
    expect(pruefeTechnik({ ...t, woche: 6 }, a, 'rammstoss')).toMatch(/beherrscht Rammstoß schon/);
    expect(t.drachen[a]!.lebensbuch.at(-1)).toMatchObject({ art: 'technik', text: 'Technik gelernt: Rammstoß.' });
    expect(sichtbareInfo(t, a).techniken).toEqual([expect.objectContaining({ id: 'rammstoss', gelernt: true, anwendungText: 'jedem Kampf' })]);
    const fests = festtageImJahr(1);
    const liga = fests.find((f) => f.kampf === 'spieltag')!.veranstaltungen.find((v) => v.disziplin === 'kampf' && v.liga === 'dorf')!;
    const turnier = fests.find((f) => f.kampf === 'turnier')!.veranstaltungen.find((v) => v.disziplin === 'kampf' && v.liga === 'dorf')!;
    expect(technikWirkung(t.drachen[a]!, liga).handhabung.vorstossKosten).toBe(KAMPF_TECHNIK.vorstossKosten);
    expect(technikWirkung(t.drachen[a]!, turnier).handhabung.vorstossKosten).toBe(KAMPF_TECHNIK.vorstossKosten);
    // Alte, gestrichene Technik-IDs aus Spielständen vor ADR 0037 Paket B werden still ignoriert.
    const mitAlt = aendereDrache(t, a, { techniken: { ...t.drachen[a]!.techniken, blitzstart: 3, standhaltung: 2 } });
    expect(sichtbareInfo(mitAlt, a).techniken.map((x) => x.id)).toEqual(['rammstoss']);
  });

  it('höchstens vier aktive Techniken; Vergessen macht Platz', () => {
    const { s, a } = gestuet(6);
    const mitVier = aendereDrache(s, a, { techniken: { rammstoss: 3, kurzerAtem: 3, grosserAuftritt: 3, ruhigesAuge: 3 } });
    expect(pruefeTechnik(mitVier, a, 'schweiffinte')).toMatch(/schon 4 Techniken/);
    expect(pruefeVergessen(mitVier, a, 'schweiffinte')).toMatch(/kennt diese Technik nicht/);
    const weniger = vergesseTechnik(mitVier, a, 'rammstoss');
    expect(pruefeTechnik(weniger, a, 'schweiffinte')).toBeNull();
    expect(besondereTage(weniger).uebrig).toBe(3);
    const jung = fuegeTierHinzu(s, { geschlecht: 'maennlich', alter: 3 });
    expect(pruefeTechnik(jung.stand, jung.id, 'rammstoss')).toMatch(/zu jung/);
  });

  it('Technik üben überhaupt: geht, solange eine geht; der Grund gilt der ersten noch nicht gelernten', () => {
    const { s, a } = gestuet(6);
    expect(pruefeTechnikUeben(s, a)).toBeNull();
    expect(pruefeTechnikUeben(aendereDrache(s, a, { techniken: { rammstoss: 3 } }), a)).toBeNull();
    const mitVier = aendereDrache(s, a, { techniken: { rammstoss: 3, kurzerAtem: 3, grosserAuftritt: 3, ruhigesAuge: 3 } });
    expect(pruefeTechnikUeben(mitVier, a)).toMatch(/schon 4 Techniken/);
    expect(pruefeTechnikUeben(aendereDrache(s, a, { techniken: { rammstoss: 3, kurzerAtem: 3, schweiffinte: 3 } }), a)).toMatch(/schon alle Kampftechniken/);
  });
});
