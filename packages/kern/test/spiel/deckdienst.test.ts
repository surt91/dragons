import { describe, expect, it } from 'vitest';
import {
  ARTEN, DECKKATALOG, RUECKDECKUNG, SPIEL_ARTEN, type Spielstand, deckkatalog, deckruedenDerSaison, erwarteteInzucht, genotyp,
  hauptart, kaufeGeraet, moeglicheZertifikate, nachwuchsVorschau, prognose, pruefeVerpaarung, trageInZuchtbuchEin,
  verpaareDrachen, verpaarungsvorschau,
} from '../../src/index.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, reich, mitLabor } from './hilfen.ts';

/** Versucht so lange zu verpaaren (Legepause zurückgesetzt), bis ein Gelege entsteht; liefert den Stand davor und danach. */
function gelege(stand: Spielstand, mutter: string, vater: string): { vorher: Spielstand; nachher: Spielstand; gebuehr: number } {
  let s = stand;
  for (let i = 0; i < 50; i++) {
    s = aendereDrache(s, mutter, { letzteVerpaarung: null, letztesGelege: null });
    const r = verpaareDrachen(s, mutter, vater);
    if (r.ergebnis.erfolg) return { vorher: s, nachher: r.stand, gebuehr: r.ergebnis.gebuehr };
    expect(r.stand.gestuet.geld).toBe(s.gestuet.geld);
    // Ein Fehlversuch sagt, was jetzt gilt: keine Gebühr, keine Legepause, neuer Versuch ab nächster Woche.
    expect(r.ergebnis.text).toMatch(/diesmal kein Gelege\..*Eine Legepause gibt es nur nach einem Gelege – ab nächster Woche kann .* es erneut versuchen\./);
    if (r.stand.drachen[vater] === undefined || r.stand.drachen[vater]!.status === 'fremd') expect(r.ergebnis.text).toMatch(/Deckgebühr ist nicht fällig/);
    expect(pruefeVerpaarung(r.stand, mutter, vater)).toMatch(/diese Woche schon verpaart/);
    s = r.stand;
  }
  throw new Error('kein Gelege');
}

function gestuet(seed = 1) {
  let s = mitLabor(reich(leeresGestuet(seed)));
  const w = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', aenderung: { herkunft: 'start' } });
  const m = fuegeTierHinzu(w.stand, { art: 'funkendrache', geschlecht: 'maennlich', aenderung: { herkunft: 'start' } });
  s = m.stand;
  return { s, w: w.id, m: m.id };
}

/** Sohn der Mutter, der bei einem Halter lebt (zuchtreif). */
function halterSohn(stand: Spielstand, mutter: string, vater: string, eintragen = true) {
  const t = fuegeTierHinzu(stand, { art: 'funkendrache', geschlecht: 'maennlich', mutter, vater, alter: 30 });
  let s = aendereDrache(t.stand, t.id, { status: 'halter', beiHalter: { id: 'gaertner-ole', seit: 0, weg: 'ei' } });
  if (eintragen) s = trageInZuchtbuchEin(s, t.id);
  return { s, id: t.id };
}

describe('Deckkatalog des Verbands (ab dem ersten Jahr)', () => {
  it('vier bis fünf Rüden je Jahreszeit aus den Arten des Slice, fest aus dem Weltsamen; Gebühr 80–250 nach Güte', () => {
    const gebuehren: number[] = [];
    for (let seed = 1; seed <= 15; seed++) {
      const s = leeresGestuet(seed);
      for (let woche = 0; woche < 48; woche += 6) {
        const katalog = deckkatalog({ ...s, woche });
        expect(katalog.length).toBeGreaterThanOrEqual(DECKKATALOG.ruedenMin);
        expect(katalog.length).toBeLessThanOrEqual(DECKKATALOG.ruedenMax);
        // Innerhalb der Jahreszeit gleich, unabhängig vom Zufallszustand.
        expect(deckkatalog({ ...s, woche: woche + 5, zufall: { ...s.zufall, zaehler: 99 } }).map((r) => r.id)).toEqual(katalog.map((r) => r.id));
        for (const r of deckruedenDerSaison(seed, woche)) {
          expect(SPIEL_ARTEN).toContain(hauptart(r.artanteile));
          expect(r.geschlecht).toBe('maennlich');
          expect(r.status).toBe('fremd');
          expect(r.zertifikate.length).toBeGreaterThanOrEqual(1);
          expect(r.zertifikate.length).toBeLessThanOrEqual(2);
          // Zertifikate sind wahr.
          for (const z of r.zertifikate) {
            if (z.typ === 'reinerbig') expect(genotyp(r.genom, z.locus)).toEqual([z.allel, z.allel]);
            else expect(moeglicheZertifikate(r)).toContainEqual(z);
          }
        }
        for (const r of katalog) {
          // Sichtbar sind nur Aussehen und Zertifikate (dazu Art, Alter, Gebühr) – kein Genom.
          expect(Object.keys(r).sort()).toEqual(['alterWochen', 'art', 'artId', 'artanteile', 'aussehen', 'bisWoche', 'gebuehr', 'genutzt', 'id', 'mischung', 'name', 'rufname', 'zertifikate']);
          expect(r.artId).not.toBeNull();
          expect(r.art).toBe(ARTEN[r.artId!].name);
          gebuehren.push(r.gebuehr);
        }
      }
    }
    expect(Math.min(...gebuehren)).toBeGreaterThanOrEqual(DECKKATALOG.gebuehrMin);
    expect(Math.max(...gebuehren)).toBeLessThanOrEqual(DECKKATALOG.gebuehrMax);
    expect(new Set(gebuehren).size).toBeGreaterThan(4);
    const s = leeresGestuet(3);
    expect(deckkatalog(s).map((r) => r.id)).not.toEqual(deckkatalog({ ...s, woche: 6 }).map((r) => r.id));
  });

  it('Verpaarung mit einem Deckrüden: Gebühr nur bei Gelege, der Rüde kommt in den Stammbaum, ein Gelege je Jahreszeit', () => {
    const { s, w } = gestuet(2);
    const rued = deckkatalog(s).find((r) => r.art === 'Funkendrache') ?? deckkatalog(s)[0]!;
    expect(pruefeVerpaarung(s, w, rued.id)).toBeNull();
    expect(verpaarungsvorschau(s, w, rued.id)).toMatchObject({ partner: 'deckrued', gebuehr: rued.gebuehr, inzucht: 0, grund: null });
    expect(s.drachen[rued.id]).toBeUndefined();
    const r = gelege(s, w, rued.id);
    expect(r.gebuehr).toBe(rued.gebuehr);
    expect(r.nachher.gestuet.geld).toBe(r.vorher.gestuet.geld - rued.gebuehr);
    expect(r.nachher.drachen[rued.id]).toMatchObject({ status: 'fremd' });
    expect(r.nachher.stammbaum[rued.id]).toEqual({ mutter: null, vater: null });
    expect(Object.values(r.nachher.eier).every((e) => e.vater === rued.id)).toBe(true);
    expect(r.nachher.zucht.deckakte).toEqual([expect.objectContaining({ art: 'deckrued', vater: rued.id, gebuehr: rued.gebuehr })]);
    expect(deckkatalog(r.nachher).find((x) => x.id === rued.id)!.genutzt).toBe(true);
    // Ein zweites Weibchen findet den Rüden in dieser Jahreszeit nicht mehr frei.
    const w2 = fuegeTierHinzu(r.nachher, { art: 'funkendrache', geschlecht: 'weiblich' });
    expect(pruefeVerpaarung(w2.stand, w2.id, rued.id)).toMatch(/schon gedeckt/);
    // Ohne Geld keine Deckung; ein Rüde aus einer anderen Jahreszeit steht nicht zur Verfügung.
    const arm = { ...s, gestuet: { ...s.gestuet, geld: 10 } };
    expect(pruefeVerpaarung(arm, w, rued.id)).toMatch(/Deckgebühr fehlen/);
    expect(pruefeVerpaarung({ ...s, woche: s.woche + 6 }, w, rued.id)).toMatch(/nicht zu deiner Zucht/);
  });
});

describe('Rückdeckung durch eingetragene Halter-Männchen', () => {
  it('nur eingetragene, zuchtreife Männchen; höchstens zwei je Spieljahr; 40 Gold; Gelege zu Hause', () => {
    let { s, w, m } = gestuet(4);
    const sohn = halterSohn(s, w, m, false);
    s = sohn.s;
    expect(pruefeVerpaarung(s, w, sohn.id)).toMatch(/nicht im Zuchtbuch/);
    s = trageInZuchtbuchEin(s, sohn.id);
    expect(pruefeVerpaarung(s, w, sohn.id)).toBeNull();
    // Inzucht wird wie bei eigenen Tieren berechnet (Mutter × Sohn: 0,25).
    expect(verpaarungsvorschau(s, w, sohn.id)).toMatchObject({ partner: 'rueckdeckung', gebuehr: RUECKDECKUNG.gebuehr, inzucht: 0.25 });
    const jung = aendereDrache(s, sohn.id, { geschluepft: s.woche - 10 });
    expect(pruefeVerpaarung(jung, w, sohn.id)).toMatch(/zuchtreif/);
    const w2 = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich' });
    const w3 = fuegeTierHinzu(w2.stand, { art: 'funkendrache', geschlecht: 'weiblich' });
    s = w3.stand;
    const eins = gelege(s, w, sohn.id);
    expect(eins.gebuehr).toBe(RUECKDECKUNG.gebuehr);
    expect(eins.nachher.gestuet.geld).toBe(eins.vorher.gestuet.geld - RUECKDECKUNG.gebuehr);
    expect(Object.values(eins.nachher.eier).every((e) => e.mutter === w && e.zustand === 'gelagert')).toBe(true);
    const zwei = gelege(eins.nachher, w2.id, sohn.id);
    expect(pruefeVerpaarung(zwei.nachher, w3.id, sohn.id)).toMatch(/schon 2 Rückdeckungen/);
    // Im nächsten Spieljahr wieder.
    expect(pruefeVerpaarung({ ...zwei.nachher, woche: 24 }, w3.id, sohn.id)).toBeNull();
  });

  it('keine Verpaarung Halter × Halter, keine Halter-Weibchen als Mutter, keine Weibchen als Rückdecker', () => {
    let { s, w, m } = gestuet(5);
    const sohn = halterSohn(s, w, m);
    s = sohn.s;
    const tochter = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', mutter: w, vater: m, alter: 30 });
    s = trageInZuchtbuchEin(aendereDrache(tochter.stand, tochter.id, { status: 'halter', beiHalter: { id: 'hollerbusch', seit: 0, weg: 'ei' } }), tochter.id);
    expect(pruefeVerpaarung(s, tochter.id, sohn.id)).toMatch(/in deinem Stall/);
    expect(pruefeVerpaarung(s, tochter.id, m)).toMatch(/in deinem Stall/);
    expect(pruefeVerpaarung(s, w, tochter.id)).toMatch(/kein Männchen/);
  });
});

describe('Vorschau, Prognose und Inzucht mit Deckrüden und Rückdeckern', () => {
  it('Prognose rechnet nur mit Bekanntem: beim Deckrüden mit Zertifikaten, beim Rückdecker mit früherem Befund', () => {
    let { s, w, m } = gestuet(6);
    s = kaufeGeraet(kaufeGeraet(s, 'erbfolgeAbakus'), 'pigmentprisma');
    const rued = deckruedenDerSaison(s.zufall.seed, s.woche)[0]!;
    const p = prognose(s, w, rued.id);
    // Was der Rüde zertifiziert hat, ist bekannt; Farbgene nur, wenn ein Zertifikat sie nennt.
    for (const l of p.loci) {
      const zert = rued.zertifikate.some((z) => z.typ === 'reinerbig' && z.locus === l.locus);
      const sichtbar = ['ALB', 'HORN', 'PAT', 'DORS', 'TAIL'].includes(l.locus);
      expect(zert || sichtbar).toBe(true);
    }
    expect(p.unbekannteLoci).toContain('HUE');
    expect(p.inzucht).toBe(0);
    // Der Spielstand wird nicht verändert.
    expect(s.drachen[rued.id]).toBeUndefined();
    // Rückdecker: Was die Geräte vor der Vermittlung gezeigt haben, zählt.
    const sohn = halterSohn(s, w, m);
    const ohneBefund = prognose(sohn.s, w, sohn.id);
    expect(ohneBefund.unbekannteLoci).toContain('HUE');
    const mitBefund = prognose(aendereDrache(sohn.s, sohn.id, { befund: ['pigmentprisma'] }), w, sohn.id);
    expect(mitBefund.loci.map((l) => l.locus)).toContain('HUE');
    expect(erwarteteInzucht(sohn.s.stammbaum, w, sohn.id)).toBe(0.25);
    expect(nachwuchsVorschau(s, w, rued.id).kinder.length).toBeGreaterThan(0);
  });
});
