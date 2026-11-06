import { describe, expect, it } from 'vitest';
import {
  MIGRATIONEN, Spielfehler, beendeWoche, belegteStallplaetze, bereiteStartVor, deserialisiere, genotyp, hauptart,
  kaufeDrache, lebensphase, migriere, neuesSpiel, phaenotypVon, serialisiere, stallDrachen, veranstaltungenInWoche,
  verpaareDrachen, zufallsstrom,
} from '../../src/index.ts';
import { tiefFrieren, wochen } from './hilfen.ts';

describe('Neues Spiel', () => {
  it('Start-Gestüt: Gründer der Slice-Arten, Lehrgen, Startgeld, 6 Stallplätze, Stallbursche', () => {
    const s = neuesSpiel(1);
    expect(s.version).toBe(1);
    expect(s.woche).toBe(0);
    expect(s.gestuet.geld).toBe(1500);
    expect(s.gestuet.stallplaetze).toBe(6);
    expect(s.personal).toContainEqual(expect.objectContaining({ id: 'stallbursche', rolle: 'coach', disziplin: 'alle', stufe: 0 }));
    const tiere = stallDrachen(s);
    expect(tiere).toHaveLength(5);
    expect(new Set(tiere.map((d) => hauptart(d.artanteile)))).toEqual(new Set(['glutdrache', 'wyvern', 'funkendrache']));
    expect(new Set(tiere.map((d) => d.geschlecht))).toEqual(new Set(['weiblich', 'maennlich']));
    for (const d of tiere) {
      expect(lebensphase(d, s.woche)).toBe('adult');
      expect(phaenotypVon(d).erkrankungen).toEqual([]);
      expect(s.stammbaum[d.id]).toEqual({ mutter: null, vater: null });
    }
    // Lehrgen: beide Funkendrachen tragen Albino verdeckt.
    const funken = tiere.filter((d) => hauptart(d.artanteile) === 'funkendrache');
    expect(funken).toHaveLength(2);
    for (const d of funken) {
      expect([...genotyp(d.genom, 'ALB')].sort()).toEqual(['A', 'a']);
      expect(phaenotypVon(d).merkmale.ALB).toEqual(['A']);
    }
    expect(belegteStallplaetze(s)).toBe(5);
    expect(s.markt.angebot).toHaveLength(5);
  });

  it('gleicher Seed → gleicher Spielverlauf, anderer Seed → anderer', () => {
    const lauf = (seed: number) => {
      let s = neuesSpiel(seed);
      const w = s.drachen.D1!;
      const m = Object.values(s.drachen).find((d) => d.geschlecht === 'maennlich' && d.id !== 'D1')!;
      s = verpaareDrachen(s, w.id, m.id).stand;
      return wochen(s, 4);
    };
    expect(lauf(7)).toEqual(lauf(7));
    expect(lauf(7)).not.toEqual(lauf(8));
  });

  it('Aktionen verändern den übergebenen Spielstand nicht', () => {
    const s = tiefFrieren(neuesSpiel(3));
    const angebot = s.markt.angebot[0]!;
    expect(() => beendeWoche(s)).not.toThrow();
    expect(() => verpaareDrachen(s, 'D1', 'D2')).not.toThrow();
    expect(() => kaufeDrache(s, angebot.id)).not.toThrow();
    const schau = veranstaltungenInWoche(1);
    const s1 = tiefFrieren(beendeWoche(s).stand);
    if (schau[0]) expect(() => bereiteStartVor(s1, schau[0]!.id, 'D4')).not.toThrow();
  });

  it('führt den Zustand des Zufallsgenerators mit', () => {
    const s = neuesSpiel(5);
    const { stand } = zufallsstrom(s);
    expect(stand.zufall).toEqual({ seed: 5, zaehler: s.zufall.zaehler + 1 });
    expect(beendeWoche(s).stand.zufall.zaehler).toBeGreaterThan(s.zufall.zaehler);
  });
});

describe('Speichern und Laden', () => {
  it('Spielstand übersteht Serialisierung verlustfrei, auch fürs Weiterspielen', () => {
    let s = neuesSpiel(11);
    s = verpaareDrachen(s, 'D4', 'D5').stand;
    s = wochen(s, 3);
    const text = serialisiere(s);
    const geladen = deserialisiere(text);
    expect(geladen).toEqual(s);
    expect(beendeWoche(geladen)).toEqual(beendeWoche(s));
    expect(JSON.parse(text)).toMatchObject({ format: 'drachengestuet-spielstand', version: 1 });
  });

  it('prüft Format und Version und migriert schrittweise', () => {
    const s = neuesSpiel(1);
    expect(() => deserialisiere('kein json')).toThrow(Spielfehler);
    expect(() => deserialisiere(JSON.stringify({ format: 'anderes', stand: s }))).toThrow(/kein Spielstand/);
    expect(() => deserialisiere(serialisiere({ ...s, version: 99 }))).toThrow(/neuer/);
    expect(MIGRATIONEN).toEqual({});
    const migrationen = {
      1: (roh: Record<string, unknown>) => ({ ...roh, version: 2, neu: 'ja' }),
      2: (roh: Record<string, unknown>) => ({ ...roh, version: 3 }),
    };
    expect(migriere({ version: 1 }, migrationen, 3)).toEqual({ version: 3, neu: 'ja' });
    expect(() => migriere({ version: 1 }, {}, 2)).toThrow(/Keine Migration/);
    const kaputt = JSON.parse(serialisiere(s));
    kaputt.stand.drachen.D1.genom.autosomen = [];
    expect(() => deserialisiere(JSON.stringify(kaputt))).toThrow(/Genom/);
  });
});
