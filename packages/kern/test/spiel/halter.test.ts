import { describe, expect, it } from 'vitest';
import {
  HALTER, KOSTEN, type Spielstand, VERMITTLUNG, ZUCHTBUCH, beendeWoche, eiPreis, erfolgsChance, generation, gibEiAb, halterFuerEi,
  istEingetragen, kaufeGeraet, lebensendeAlter, pruefeEintragung, pruefeVermittlung, schlupfbriefInfo, schlupfchance,
  sichtbareInfo, trageAusZuchtbuch, trageInZuchtbuchEin, verkaufeDrache, verkaufspreis, vermittleDrache, verpaareDrachen,
  zuchtbuch,
} from '../../src/index.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, reich, wochen, mitLabor } from './hilfen.ts';

/** Verpaart so lange (Legepause zurückgesetzt), bis ein Gelege entsteht. */
function gelege(stand: Spielstand, mutter: string, vater: string): Spielstand {
  let s = stand;
  for (let i = 0; i < 50; i++) {
    s = aendereDrache(s, mutter, { letzteVerpaarung: null, letztesGelege: null });
    const r = verpaareDrachen(s, mutter, vater);
    s = r.stand;
    if (r.ergebnis.erfolg) return s;
  }
  throw new Error('kein Gelege');
}

function paar(seed = 1) {
  let s = mitLabor(reich(leeresGestuet(seed)));
  const w = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', aenderung: { herkunft: 'start' } });
  const m = fuegeTierHinzu(w.stand, { art: 'funkendrache', geschlecht: 'maennlich', aenderung: { herkunft: 'start' } });
  s = m.stand;
  return { s, w: w.id, m: m.id };
}

/** Alle gelagerten Eier an Halter abgeben. */
function alleAbgeben(stand: Spielstand): Spielstand {
  let s = stand;
  for (const id of Object.keys(s.eier)) {
    const vorher = halterFuerEi(s, id);
    const r = gibEiAb(s, id);
    expect(r.halter).toBe(vorher);
    s = r.stand;
  }
  return s;
}

/** Ein Tier aus eigener Zucht, das bei einem Halter lebt. */
function halterTier(stand: Spielstand, geschlecht: 'weiblich' | 'maennlich', extra: Parameters<typeof fuegeTierHinzu>[1] = { geschlecht }) {
  const t = fuegeTierHinzu(stand, { art: 'funkendrache', ...extra, geschlecht });
  return { stand: aendereDrache(t.stand, t.id, { status: 'halter', beiHalter: { id: 'imker-bode', seit: stand.woche, weg: 'ei' } }), id: t.id };
}

describe('Halter und Schlupfbriefe (ADR 0012)', () => {
  it('acht bis zehn benannte Halter mit Profil', () => {
    expect(HALTER.length).toBeGreaterThanOrEqual(8);
    expect(HALTER.length).toBeLessThanOrEqual(10);
    expect(new Set(HALTER.map((h) => h.id)).size).toBe(HALTER.length);
    for (const h of HALTER) for (const feld of [h.name, h.ort, h.profil]) expect(feld.length).toBeGreaterThan(2);
  });

  it('ein abgegebenes Ei schlüpft nach zwei Wochen beim Halter: Schlupfbrief mit Bild, Rufname vom Halter, Zwingername bleibt', () => {
    let { s, w, m } = paar(3);
    s = gelege(s, w, m);
    const ids = Object.keys(s.eier);
    s = { ...s, eier: Object.fromEntries(Object.entries(s.eier).map(([id, e]) => [id, { ...e, schlupfSicher: true }])) };
    const geld = s.gestuet.geld;
    const erloese = ids.map((id) => eiPreis(s, id));
    s = alleAbgeben(s);
    expect(s.gestuet.geld).toBe(geld + erloese.reduce((a, b) => a + b, 0));
    expect(Object.keys(s.eier)).toHaveLength(0);
    expect(s.zucht.halterEier.map((h) => h.schlupfWoche)).toEqual(ids.map(() => s.woche + 2));
    const eins = wochen(s, 1);
    expect(eins.zucht.halterEier).toHaveLength(ids.length);
    const { stand, bericht } = beendeWoche(eins);
    expect(stand.zucht.halterEier).toHaveLength(0);
    expect(bericht.ereignisse.filter((e) => e.art === 'schlupfbrief')).toHaveLength(ids.length);
    for (const id of ids) {
      const kind = stand.drachen[id]!;
      expect(kind.status).toBe('halter');
      expect(kind.benannt).toBe(true);
      expect(kind.name).toBe(`${kind.rufname} vom Aschenhorst`);
      expect(HALTER.map((h) => h.id)).toContain(kind.beiHalter!.id);
      expect(stand.stammbaum[id]).toEqual({ mutter: w, vater: m });
      expect(kind.lebensbuch.map((x) => x.art)).toEqual(['schlupf', 'namensgebung']);
      const brief = stand.post.find((b) => b.art === 'schlupfbrief' && b.drachenId === id)!;
      expect(brief.absender).toBe(HALTER.find((h) => h.id === kind.beiHalter!.id)!.name);
      expect(brief.text).toContain(kind.rufname);
      // Briefschluss: eigene Grußformel des Halters und Name auf eigener Zeile, als letzter Absatz.
      const halter = HALTER.find((h) => h.id === kind.beiHalter!.id)!;
      expect(brief.text.endsWith(`\n\n${halter.gruss}\n${halter.name}`)).toBe(true);
      const info = schlupfbriefInfo(stand, brief.id);
      expect(info.geschluepft).toBe(true);
      expect(info.drache!.aussehenBeimSchlupf.rumpfLaenge).toBeLessThan(info.drache!.aussehen.rumpfLaenge + 0.001);
      expect(info.halter!.id).toBe(kind.beiHalter!.id);
      expect(JSON.stringify(info)).not.toMatch(/"genom"|"vorlieben"|"eigenheiten"/);
      expect(sichtbareInfo(stand, id).ort).toBe('halter');
      expect(sichtbareInfo(stand, id).halter).toMatchObject({ id: kind.beiHalter!.id, eingetragen: false });
    }
    // Die Eltern erfahren davon im Lebensbuch; die Rufnamen sind in der Linie eindeutig.
    expect(stand.drachen[w]!.lebensbuch.filter((x) => x.art === 'nachkommen' && /bei .* geschlüpft/.test(x.text))).toHaveLength(ids.length);
    expect(new Set(ids.map((id) => stand.drachen[id]!.rufname)).size).toBe(ids.length);
  });

  it('ein taubes Ei: Brief ohne Schlüpfling', () => {
    let { s, w, m } = paar(4);
    s = gelege(s, w, m);
    const id = Object.keys(s.eier)[0]!;
    s = { ...s, eier: { [id]: { ...s.eier[id]!, vitalitaet: 0 } } };
    s = wochen(gibEiAb(s, id).stand, 2);
    expect(s.drachen[id]).toBeUndefined();
    const brief = s.post.find((b) => b.art === 'schlupfbrief')!;
    expect(brief.eiId).toBe(id);
    expect(brief.text).toMatch(/nicht geschlüpft/);
    expect(schlupfbriefInfo(s, brief.id)).toMatchObject({ geschluepft: false, drache: null });
  });

  it('Statistik: Bei Haltern schlüpft ein Ei mit der normalen Schlupfchance (Brutmodus Normal, ohne Brutpflege)', () => {
    let { s, w, m } = paar(5);
    let erwartet = 0;
    let n = 0;
    for (let i = 0; i < 60; i++) {
      s = gelege(s, w, m);
      for (const e of Object.values(s.eier)) {
        erwartet += schlupfchance(e);
        n++;
      }
      s = alleAbgeben(s);
    }
    s = wochen(s, 2);
    const geschluepft = Object.values(s.drachen).filter((d) => d.status === 'halter').length;
    expect(n).toBeGreaterThan(80);
    expect(Math.abs(geschluepft / n - erwartet / n)).toBeLessThan(0.1);
    expect(s.post.filter((b) => b.art === 'schlupfbrief')).toHaveLength(n);
  });

  it('Nachzucht bei Haltern altert ohne Pflege und Kosten und nimmt Abschied – eingetragene mit Brief', () => {
    const { s: s0 } = paar(6);
    const a = halterTier(s0, 'weiblich');
    const b = halterTier(a.stand, 'maennlich');
    let s = trageInZuchtbuchEin(b.stand, b.id);
    const ohne = beendeWoche(paar(6).s).bericht.finanzen;
    const mit = beendeWoche(s).bericht.finanzen;
    expect(mit.futter).toBe(ohne.futter);
    expect(mit.unterhalt).toBe(ohne.unterhalt);
    // Kurz vor dem Lebensende: Beide nehmen Abschied, nur der Eingetragene mit Brief; sein Platz wird frei.
    for (const id of [a.id, b.id]) s = aendereDrache(s, id, { geschluepft: s.woche - lebensendeAlter(s.drachen[id]!) + 1 });
    const r = beendeWoche(s);
    expect(r.stand.drachen[a.id]!.status).toBe('verabschiedet');
    expect(r.stand.drachen[b.id]!.status).toBe('verabschiedet');
    expect(r.stand.post.filter((x) => x.art === 'abschied').map((x) => x.drachenId)).toEqual([b.id]);
    expect(istEingetragen(r.stand, b.id)).toBe(false);
    expect(r.stand.ahnengalerie).toHaveLength(0);
  });
});

describe('Vermittlung an einen Halter', () => {
  it('etwa 80 % des Händlerpreises und Ruf +1; das Tier bleibt als Nachzucht sichtbar und lässt sich eintragen', () => {
    let { s } = paar(7);
    const jung = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', alter: 8 });
    s = kaufeGeraet(jung.stand, 'pigmentprisma');
    const preis = verkaufspreis(s, jung.id);
    expect(pruefeVermittlung(s, jung.id)).toBeNull();
    const r = vermittleDrache(s, jung.id);
    expect(r.erloes).toBe(Math.round(preis * VERMITTLUNG.preisAnteil));
    expect(r.rufAenderung).toBe(1);
    expect(r.stand.gestuet.ruf).toBe(s.gestuet.ruf + 1);
    expect(r.stand.gestuet.geld).toBe(s.gestuet.geld + r.erloes);
    const d = r.stand.drachen[jung.id]!;
    expect(d).toMatchObject({ status: 'halter', beiHalter: { id: r.halter.id, weg: 'vermittelt' } });
    expect(d.lebensbuch.at(-1)).toMatchObject({ art: 'abgabe' });
    // Die Marktsättigung steigt nur beim Händler.
    expect(r.stand.markt.saettigung).toEqual(s.markt.saettigung);
    // Was das Pigmentprisma gezeigt hat, bleibt bekannt.
    expect(sichtbareInfo(r.stand, jung.id).genotyp).toHaveProperty('HUE');
    expect(pruefeEintragung(r.stand, jung.id)).toBeNull();
    expect(pruefeVermittlung(r.stand, jung.id)).toMatch(/nicht zum Gestüt/);
    // Beim Händler verschwindet ein Tier dagegen aus der Linie.
    const v = verkaufeDrache(s, jung.id);
    expect(zuchtbuch(v.stand).some((x) => x.id === jung.id)).toBe(false);
    expect(zuchtbuch(r.stand).find((x) => x.id === jung.id)).toMatchObject({ ort: 'halter', lebt: true, eingetragen: false });
  });

  it('ohne Gerät beim Halter bleibt der Genotyp unbekannt, auch wenn später ein Gerät dazukommt', () => {
    const { s: s0 } = paar(8);
    const t = halterTier(s0, 'weiblich');
    const s = kaufeGeraet(kaufeGeraet(t.stand, 'pigmentprisma'), 'musterlinse');
    const info = sichtbareInfo(s, t.id);
    expect(info.genotyp).not.toHaveProperty('HUE');
    expect(info.genotyp).not.toHaveProperty('PSCALE');
    expect(info.potenzial).toBeNull();
  });
});

describe('Zuchtbuch (ADR 0012)', () => {
  it('eintragen und austragen mit Prüfung: nur Halter-Tiere aus eigener Zucht, höchstens zwölf, Gebühr', () => {
    let { s, w } = paar(9);
    expect(pruefeEintragung(s, w)).toMatch(/bei Haltern/);
    const ids: string[] = [];
    for (let i = 0; i < ZUCHTBUCH.plaetze + 1; i++) {
      const t = halterTier(s, i % 2 ? 'weiblich' : 'maennlich');
      s = t.stand;
      ids.push(t.id);
    }
    const fremd = halterTier(s, 'maennlich', { geschlecht: 'maennlich', aenderung: { herkunft: 'markt' } });
    expect(pruefeEintragung(fremd.stand, fremd.id)).toMatch(/nicht aus eigener Zucht/);
    const geld = s.gestuet.geld;
    for (const id of ids.slice(0, ZUCHTBUCH.plaetze)) s = trageInZuchtbuchEin(s, id);
    expect(s.gestuet.geld).toBe(geld - ZUCHTBUCH.plaetze * ZUCHTBUCH.gebuehrJeJahr);
    expect(pruefeEintragung(s, ids[0]!)).toMatch(/schon eingetragen/);
    const letzter = ids.at(-1)!;
    expect(pruefeEintragung(s, letzter)).toMatch(/voll/);
    expect(() => trageInZuchtbuchEin(s, letzter)).toThrow(/voll/);
    // Bei vollem Buch löst ein neuer Eintrag einen älteren ab.
    s = trageInZuchtbuchEin(s, letzter, { ersetzt: ids[0]! });
    expect(s.zucht.zuchtbuch).toHaveLength(ZUCHTBUCH.plaetze);
    expect(istEingetragen(s, ids[0]!)).toBe(false);
    expect(istEingetragen(s, letzter)).toBe(true);
    s = trageAusZuchtbuch(s, letzter);
    expect(istEingetragen(s, letzter)).toBe(false);
    expect(() => trageAusZuchtbuch(s, letzter)).toThrow(/nicht im Zuchtbuch/);
    expect(s.drachen[letzter]!.lebensbuch.filter((x) => x.art === 'zuchtbuch')).toHaveLength(2);
  });

  it('Verbandsgebühr zu Jahresbeginn: 15 Gold je eingetragenem Tier zusätzlich zu den Zuchttieren', () => {
    let { s } = paar(10);
    const a = halterTier(s, 'weiblich');
    const b = halterTier(a.stand, 'maennlich');
    s = trageInZuchtbuchEin(trageInZuchtbuchEin(b.stand, a.id), b.id);
    s = { ...s, woche: 23 };
    const r = beendeWoche(s);
    expect(r.bericht.finanzen.verbandsgebuehr).toBe(2 * KOSTEN.verbandsgebuehr + 2 * ZUCHTBUCH.gebuehrJeJahr);
    expect(r.bericht.ereignisse.find((e) => e.art === 'neuesJahr')!.text).toMatch(new RegExp(`${r.bericht.finanzen.verbandsgebuehr} Gold`));
    expect(r.stand.post.find((b) => b.art === 'verband' && b.betreff.startsWith('Jahresbeitrag'))!.folgen).toContain('2 Zuchttiere im Stall, 2 Tiere im Zuchtbuch');
  });

  it('Halter schreiben ein- bis zweimal im Jahr über Erfolge (Ruf +1); bessere Anlagen schreiben öfter', () => {
    let s = paar(11).s;
    const tiere: string[] = [];
    for (let i = 0; i < ZUCHTBUCH.plaetze; i++) {
      const t = halterTier(s, i % 2 ? 'weiblich' : 'maennlich', { geschlecht: 'weiblich', alter: 60 });
      s = trageInZuchtbuchEin(t.stand, t.id);
      tiere.push(t.id);
    }
    // Ein Jahr (beide Briefwochen), ohne Wettbewerbe.
    const ruf = s.gestuet.ruf;
    const ende = wochen(s, 24);
    const briefe = ende.post.filter((b) => b.art === 'halterbrief');
    const erwartet = tiere.reduce((x, id) => x + 2 * erfolgsChance(s.drachen[id]!), 0);
    expect(briefe.length).toBeGreaterThan(0.4 * erwartet);
    expect(briefe.length).toBeLessThan(1.8 * erwartet + 2);
    expect(ende.gestuet.ruf - ruf).toBe(briefe.length);
    for (const id of tiere) expect(briefe.filter((b) => b.drachenId === id).length).toBeLessThanOrEqual(2);
    for (const b of briefe) expect(b.text).toMatch(/Platz/);
    expect(erfolgsChance(s.drachen[tiere[0]!]!)).toBeGreaterThanOrEqual(ZUCHTBUCH.erfolgMin);
  });

  it('Abfrage der Linie: alle Orte, Eltern, Generation, Halter, Eintrag – und nur bekannte Gene', () => {
    let { s, w, m } = paar(12);
    s = gelege(s, w, m);
    const [ei1, ei2] = Object.keys(s.eier);
    s = { ...s, eier: Object.fromEntries(Object.entries(s.eier).map(([id, e]) => [id, { ...e, schlupfSicher: true }])) };
    s = gibEiAb(s, ei1!).stand;
    if (ei2) s = gibEiAb(s, ei2).stand;
    s = wochen(s, 2);
    s = trageInZuchtbuchEin(s, ei1!);
    const linie = zuchtbuch(s);
    expect(linie.map((x) => x.id)).toEqual(expect.arrayContaining([w, m, ei1!]));
    const kind = linie.find((x) => x.id === ei1)!;
    expect(kind).toMatchObject({ ort: 'halter', lebt: true, eingetragen: true, generation: 1, eltern: { mutter: { id: w }, vater: { id: m } } });
    expect(kind.halter!.name.length).toBeGreaterThan(0);
    expect(generation(s, w)).toBe(0);
    expect(linie.find((x) => x.id === w)!.ort).toBe('box');
    expect(JSON.stringify(linie)).not.toMatch(/"genom"|"vorlieben"|"eigenheiten"/);
    // Ohne Gerät und Zertifikat keine verdeckten Gene (nur Erschlossenes des Notizbuchs).
    for (const e of linie) for (const g of Object.values(e.gene)) expect(g.quelle).toBe('erschlossen');
    expect(kind.gene).not.toHaveProperty('HUE');
  });
});
