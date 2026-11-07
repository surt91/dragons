import { describe, expect, it } from 'vitest';
import {
  AELTESTE_LADBARE_VERSION, MIGRATIONEN, SPIELSTAND_VERSION, Spielfehler, beendeWoche, belegteBoxen, bereiteStartVor,
  bruthausInfo, deserialisiere, genotyp, gestuetKuerzel, hauptart, istZuchtreif, kapazitaet, kaufeDrache, lebensphase,
  migriere, neuesSpiel, phaenotypVon, planeTagewerk, serialisiere, stallDrachen, unterbringung, veranstaltungenInWoche,
  verpaareDrachen, zufallsstrom,
} from '../../src/index.ts';
import { tiefFrieren, wochen } from './hilfen.ts';

describe('Neues Spiel', () => {
  it('Start-Gestüt (ADR 0007): Funkendrachen-Paar mit Lehrgen, ihr Ei im Nest, Gebäude der Stufe 1, Stallbursche', () => {
    const s = neuesSpiel(1);
    expect(s.version).toBe(3);
    expect(s.woche).toBe(0);
    expect(s.gestuet).toMatchObject({ geld: 1200, kuerzel: 'AS', name: 'Aschenhorst' });
    expect(s.gebaeude).toEqual({ stall: 1, bruthaus: 1, labor: 1, kontor: 1, sonnenwiese: 1 });
    expect(kapazitaet(s, 'stall')).toBe(3);
    expect(kapazitaet(s, 'bruthaus')).toBe(2);
    expect(kapazitaet(s, 'labor')).toBe(6);
    expect(kapazitaet(s, 'sonnenwiese')).toBe(2);
    expect(s.personal).toContainEqual(expect.objectContaining({ id: 'stallbursche', rolle: 'coach', disziplin: 'alle', stufe: 0 }));
    const tiere = stallDrachen(s);
    expect(tiere).toHaveLength(2);
    expect(new Set(tiere.map((d) => d.geschlecht))).toEqual(new Set(['weiblich', 'maennlich']));
    for (const d of tiere) {
      expect(hauptart(d.artanteile)).toBe('funkendrache');
      expect(lebensphase(d, s.woche)).toBe('adult');
      expect(istZuchtreif(d, s.woche)).toBe(true);
      expect(phaenotypVon(d).erkrankungen).toEqual([]);
      expect(s.stammbaum[d.id]).toEqual({ mutter: null, vater: null });
      // Lehrgen: beide tragen Albino verdeckt.
      expect([...genotyp(d.genom, 'ALB')].sort()).toEqual(['A', 'a']);
      expect(phaenotypVon(d).merkmale.ALB).toEqual(['A']);
      expect(d.eigenheiten.length).toBeGreaterThanOrEqual(2);
      expect(d.eigenheiten.every((e) => e.aufgedeckt === null)).toBe(true);
      expect(d.bindung).toBeGreaterThanOrEqual(20);
      expect(d.lebensbuch[0]).toMatchObject({ art: 'ankunft' });
    }
    // Das erste Ei liegt im Nest, schlüpft sicher, die Mutter hat Legepause.
    const eier = bruthausInfo(s).eier;
    expect(eier).toHaveLength(1);
    expect(eier[0]).toMatchObject({ zustand: 'nest', schlupfWoche: 2, bruttemperatur: 30 });
    const mutter = tiere.find((d) => d.geschlecht === 'weiblich')!;
    expect(eier[0]!.mutter.id).toBe(mutter.id);
    expect(mutter.letztesGelege).toBe(0);
    expect(belegteBoxen(s)).toBe(2);
    expect(unterbringung(s).nester.filter((n) => n !== null)).toHaveLength(1);
    expect(s.post).toHaveLength(1);
    expect(s.post[0]).toMatchObject({ art: 'mitteilung', gelesen: false });
    expect(s.markt.angebot).toHaveLength(4);
  });

  it('das erste Ei schlüpft nach zwei Wochen als unbenannter Schlüpfling', () => {
    const s = wochen(neuesSpiel(2), 2);
    const kind = stallDrachen(s).find((d) => d.herkunft === 'zucht')!;
    expect(kind).toBeDefined();
    expect(kind.benannt).toBe(false);
    expect(kind.name).toBe(`Schlüpfling ${kind.kennzeichen}`);
    expect(kind.kennzeichen).toMatch(/^AS-\d+$/);
    expect(lebensphase(kind, s.woche)).toBe('schluepfling');
    expect(unterbringung(s).nester.some((n) => n?.art === 'schluepfling' && n.id === kind.id)).toBe(true);
  });

  it('Kürzel für Kennzeichen aus dem Gestütsnamen', () => {
    expect(gestuetKuerzel('Aschenhorst')).toBe('AS');
    expect(gestuetKuerzel('Grüne Höhe')).toBe('GH');
    expect(gestuetKuerzel('Gestüt Übermut')).toBe('UB');
  });

  it('gleicher Seed → gleicher Spielverlauf, anderer Seed → anderer', () => {
    const lauf = (seed: number) => {
      let s = neuesSpiel(seed);
      s = planeTagewerk(s, { taetigkeit: 'spielen', ziel: 'D1' });
      s = planeTagewerk(s, { taetigkeit: 'brutpflege', ziel: 'D3' });
      return wochen(s, 6);
    };
    expect(lauf(7)).toEqual(lauf(7));
    expect(lauf(7)).not.toEqual(lauf(8));
  });

  it('Aktionen verändern den übergebenen Spielstand nicht', () => {
    const s = tiefFrieren(neuesSpiel(3));
    const angebot = s.markt.angebot[0]!;
    expect(() => beendeWoche(s)).not.toThrow();
    expect(() => kaufeDrache(s, angebot.id)).not.toThrow();
    expect(() => planeTagewerk(s, { taetigkeit: 'pflegen', ziel: 'D1' })).not.toThrow();
    const spaeter = tiefFrieren(wochen(neuesSpiel(3), 12));
    expect(() => verpaareDrachen(spaeter, 'D1', 'D2')).not.toThrow();
    const schau = veranstaltungenInWoche(1);
    const s1 = tiefFrieren(beendeWoche(s).stand);
    if (schau[0]) expect(() => bereiteStartVor(s1, schau[0]!.id, 'D1')).not.toThrow();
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
    s = planeTagewerk(s, { taetigkeit: 'spielen', ziel: 'D2' });
    s = wochen(s, 14);
    s = verpaareDrachen(s, 'D1', 'D2').stand;
    s = planeTagewerk(s, { taetigkeit: 'pflegen', ziel: 'D1' });
    const text = serialisiere(s);
    const geladen = deserialisiere(text);
    expect(geladen).toEqual(s);
    expect(beendeWoche(geladen)).toEqual(beendeWoche(s));
    expect(JSON.parse(text)).toMatchObject({ format: 'drachengestuet-spielstand', version: 3 });
    // Reines JSON: keine Funktionen, keine undefinierten Werte, keine Unendlichkeiten.
    expect(JSON.parse(text).stand).toEqual(JSON.parse(JSON.stringify(s)));
  });

  it('lehnt Spielstände der Version 1 mit eigenem Code ab (neues Spiel nötig)', () => {
    const s = neuesSpiel(1);
    expect(SPIELSTAND_VERSION).toBe(3);
    expect(AELTESTE_LADBARE_VERSION).toBe(2);
    const alt = JSON.stringify({ format: 'drachengestuet-spielstand', version: 1, stand: { ...s, version: 1 } });
    try {
      deserialisiere(alt);
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(Spielfehler);
      expect((e as Spielfehler).code).toBe('veralteterSpielstand');
      expect((e as Spielfehler).message).toMatch(/früheren Spielversion.*neues Spiel/);
    }
  });

  it('prüft Format und Version und migriert schrittweise', () => {
    const s = neuesSpiel(1);
    expect(() => deserialisiere('kein json')).toThrow(Spielfehler);
    expect(() => deserialisiere(JSON.stringify({ format: 'anderes', stand: s }))).toThrow(/kein Spielstand/);
    expect(() => deserialisiere(serialisiere({ ...s, version: 99 }))).toThrow(/neuer/);
    expect(Object.keys(MIGRATIONEN)).toEqual(['2']);
    const migrationen = {
      2: (roh: Record<string, unknown>) => ({ ...roh, version: 3, neu: 'ja' }),
      3: (roh: Record<string, unknown>) => ({ ...roh, version: 4 }),
    };
    expect(migriere({ version: 2 }, migrationen, 4)).toEqual({ version: 4, neu: 'ja' });
    expect(() => migriere({ version: 2 }, {}, 3)).toThrow(/Keine Migration/);
    const kaputt = JSON.parse(serialisiere(s));
    kaputt.stand.drachen.D1.genom.autosomen = [];
    expect(() => deserialisiere(JSON.stringify(kaputt))).toThrow(/Genom/);
  });

  it('migriert Spielstände der Version 2 (Futter-Prägung) und spielt sie weiter', () => {
    let s = neuesSpiel(12);
    s = wochen(s, 4);
    s = bereiteStartVor(s, veranstaltungenInWoche(s.woche)[0]!.id, 'D1').stand;
    // So sah ein Stand der Version 2 aus: ohne `praegung.futter`, auch bei Händlertieren.
    const ohneFutter = (d: Record<string, unknown>) => {
      const { futter: _, ...praegung } = d.praegung as Record<string, unknown>;
      return { ...d, praegung };
    };
    const alt = JSON.parse(serialisiere(s));
    alt.version = 2;
    alt.stand.version = 2;
    alt.stand.drachen = Object.fromEntries(Object.entries(alt.stand.drachen).map(([id, d]) => [id, ohneFutter(d as Record<string, unknown>)]));
    alt.stand.markt.angebot = alt.stand.markt.angebot.map((a: { drache: Record<string, unknown> }) => ({ ...a, drache: ohneFutter(a.drache) }));
    expect(alt.stand.drachen.D1.praegung.futter).toBeUndefined();
    const geladen = deserialisiere(JSON.stringify(alt));
    expect(geladen.version).toBe(3);
    for (const d of Object.values(geladen.drachen)) expect(d.praegung.futter).toBeDefined();
    for (const a of geladen.markt.angebot) expect(a.drache.praegung.futter).toBeDefined();
    // Bis auf die ergänzte Prägung ist alles erhalten; Weiterspielen geht wie mit dem Original.
    const ergaenzt = { ...geladen, drachen: Object.fromEntries(Object.entries(geladen.drachen).map(([id, d]) => [id, { ...d, praegung: s.drachen[id]!.praegung }])) };
    expect({ ...ergaenzt, markt: s.markt }).toEqual(s);
    expect(() => wochen(geladen, 4)).not.toThrow();
  });
});
