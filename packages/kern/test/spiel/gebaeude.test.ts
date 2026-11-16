import { describe, expect, it } from 'vitest';
import {
  ANLAGEN, GEBAEUDE, ausbauPreis, baueAus, beendeWoche, belegteBoxen, gebaeudeInfo, kapazitaet, neuesSpiel, pruefeAusbau,
  unterbringung, verkaufspreis,
} from '../../src/index.ts';
import { fuegeTierHinzu, leeresGestuet, reich } from './hilfen.ts';

describe('Gebäude mit Ausbaustufen', () => {
  it('Kapazitäten je Stufe: Stall 3/5/8, Bruthaus 2/4/6, Labor 6/10/14, Sonnenwiese 2/4', () => {
    let s = reich(neuesSpiel(1));
    const stufen = (g: keyof typeof GEBAEUDE) => {
      const k: number[] = [kapazitaet(s, g)];
      while (ausbauPreis(s, g) !== null) {
        s = baueAus(s, g);
        k.push(kapazitaet(s, g));
      }
      return k;
    };
    expect(stufen('stall')).toEqual([3, 5, 8]);
    expect(stufen('bruthaus')).toEqual([2, 4, 6]);
    expect(stufen('labor')).toEqual([0, 6, 10, 14]);
    expect(stufen('sonnenwiese')).toEqual([2, 4]);
    // Die Werkbank steht erst ab der Werkstatt im Labor (hier schon ausgebaut).
    expect(stufen('werkbank')).toEqual([0, 0]);
    expect(stufen('kontor')).toEqual([0, 0, 0]);
    for (const a of ANLAGEN) expect(stufen(a)).toEqual([0, 0, 0]);
    expect(s.gebaeude).toEqual({ stall: 3, bruthaus: 3, labor: 3, kontor: 3, sonnenwiese: 2, werkbank: 1, praesentationsring: 2, flugparcours: 2, schiessstand: 2, kampfring: 2 });
    expect(pruefeAusbau(s, 'stall')).toMatch(/voll ausgebaut/);
    expect(() => baueAus(s, 'stall')).toThrow(/voll ausgebaut/);
  });

  it('Ausbau kostet Geld, Prüffunktion nennt den Grund', () => {
    const s = neuesSpiel(2);
    const preis = ausbauPreis(s, 'stall')!;
    expect(preis).toBeGreaterThan(s.gestuet.geld);
    expect(pruefeAusbau(s, 'stall')).toMatch(/fehlen \d+ Gold/);
    expect(() => baueAus(s, 'stall')).toThrow(/fehlen/);
    const reicher = { ...s, gestuet: { ...s.gestuet, geld: preis } };
    expect(pruefeAusbau(reicher, 'stall')).toBeNull();
    const nach = baueAus(reicher, 'stall');
    expect(nach.gestuet.geld).toBe(0);
    expect(nach.gebaeude.stall).toBe(2);
    expect(gebaeudeInfo(nach, 'stall')).toMatchObject({
      stufe: 2, stufenName: 'Fachwerkstall', kapazitaet: 5, belegt: 2, einheit: 'Boxen',
      naechsteStufe: { name: 'Steinstall', kapazitaet: 8 },
    });
    expect(gebaeudeInfo(s, 'bruthaus')).toMatchObject({ stufenName: 'Brutschuppen', kapazitaet: 2, belegt: 1 });
  });

  it('Kontor: Verkäufe bringen je Stufe über 1 fünf Prozent mehr', () => {
    let s = reich(leeresGestuet(3));
    const t = fuegeTierHinzu(s, { geschlecht: 'weiblich', entwicklung: 0.7 });
    s = t.stand;
    const p1 = verkaufspreis(s, t.id);
    const p2 = verkaufspreis(baueAus(s, 'kontor'), t.id);
    expect(p2 / p1).toBeCloseTo(1.05, 2);
  });

  it('Überbelegung: Wer keine Box hat, kommt gegen Gebühr in die Notunterbringung; Schlüpflinge wohnen im Nest', () => {
    let s = leeresGestuet(4);
    for (let i = 0; i < 4; i++) s = fuegeTierHinzu(s, { geschlecht: i % 2 ? 'weiblich' : 'maennlich' }).stand;
    const klein = fuegeTierHinzu(s, { geschlecht: 'weiblich', alter: 0 });
    s = klein.stand;
    expect(belegteBoxen(s)).toBe(4);
    const u = unterbringung(s);
    expect(u.boxen).toHaveLength(3);
    expect(u.notunterbringung).toHaveLength(1);
    expect(u.nester).toEqual([{ art: 'schluepfling', id: klein.id }, null]);
    const { bericht } = beendeWoche(s);
    expect(bericht.finanzen.notunterbringung).toBe(20);
    expect(bericht.ereignisse.some((e) => e.art === 'warnung' && /Box/.test(e.text))).toBe(true);
    // Mit dem Fachwerkstall hat jeder eine Box.
    expect(beendeWoche(baueAus(reich(s), 'stall')).bericht.finanzen.notunterbringung).toBe(0);
  });
});
