import { describe, expect, it } from 'vitest';
import {
  AELTESTE_LADBARE_VERSION, MIGRATIONEN, leseSpielstand, SPIELSTAND_VERSION, Spielfehler, beendeWoche, belegteBoxen, bereiteStartVor,
  bruthausInfo, deserialisiere, genotyp, gestuetKuerzel, hauptart, istZuchtreif, kapazitaet, kaufeDrache, lebensphase,
  deckkatalog, gibEiAb, migriere, neuesSpiel, phaenotypVon, setzeSchwerpunkt, serialisiere, stallDrachen, unterbringung, veranstaltungenInWoche,
  verpaareDrachen, zufallsstrom,
} from '../../src/index.ts';
import { tiefFrieren, wochen } from './hilfen.ts';

/** Heutiger Stand als rohe Datei, aber mit Versionsnummer 4 (die Genome dürfen kompakt bleiben, die Hülle liest beide). */
describe('Neues Spiel', () => {
  it('Start-Gestüt (ADR 0007, ADR 0031 Nachtrag): Funkendrachen-Paar mit Lehrgen, ihr Ei im Nest, nur Kontor, Stall, Bruthaus und Sonnenwiese, Stallbursche', () => {
    const s = neuesSpiel(1);
    expect(s.version).toBe(7);
    expect(s.wettbewerb).toEqual({ offeneStarts: [], ergebnisse: [], begegnungen: {}, ehrungen: [] });
    expect(s.zucht).toEqual({ halterEier: [], zuchtbuch: [], deckakte: [], farbschlaege: [] });
    expect(s.woche).toBe(0);
    expect(s.gestuet).toMatchObject({ geld: 1200, kuerzel: 'AS', name: 'Aschenhorst' });
    expect(s.gebaeude).toEqual({ stall: 1, bruthaus: 1, labor: 0, kontor: 1, sonnenwiese: 1, werkbank: 0, praesentationsring: 0, flugparcours: 0, schiessstand: 0, kampfring: 0 });
    expect(kapazitaet(s, 'stall')).toBe(3);
    expect(kapazitaet(s, 'bruthaus')).toBe(2);
    expect(kapazitaet(s, 'labor')).toBe(0);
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
    expect(eier[0]).toMatchObject({ zustand: 'nest', schlupfWoche: 1, brutmodus: 'normal' });
    const mutter = tiere.find((d) => d.geschlecht === 'weiblich')!;
    expect(eier[0]!.mutter.id).toBe(mutter.id);
    expect(mutter.letztesGelege).toBe(0);
    expect(belegteBoxen(s)).toBe(2);
    expect(unterbringung(s).nester.filter((n) => n !== null)).toHaveLength(1);
    expect(s.post).toHaveLength(1);
    expect(s.post[0]).toMatchObject({ art: 'mitteilung', gelesen: false });
    expect(s.markt.angebot).toHaveLength(4);
  });

  it('das erste Ei schlüpft nach einer Woche als unbenannter Schlüpfling', () => {
    const s = wochen(neuesSpiel(2), 1);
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
      s = setzeSchwerpunkt(s, 4, { taetigkeit: 'spielen', ziel: 'D1' });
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
    expect(() => setzeSchwerpunkt(s, 4, { taetigkeit: 'pflegen', ziel: 'D1' })).not.toThrow();
    const spaeter = tiefFrieren(wochen(neuesSpiel(3), 12));
    expect(() => verpaareDrachen(spaeter, 'D1', 'D2')).not.toThrow();
    const schau = veranstaltungenInWoche(1).find((x) => x.disziplin === 'schau');
    const s1 = tiefFrieren(beendeWoche(s).stand);
    if (schau) expect(() => bereiteStartVor(s1, schau.id, 'D1')).not.toThrow();
  });

  it('führt den Zustand des Zufallsgenerators mit', () => {
    const s = neuesSpiel(5);
    const { stand } = zufallsstrom(s);
    expect(stand.zufall).toEqual({ seed: 5, zaehler: s.zufall.zaehler + 1 });
    expect(beendeWoche(s).stand.zufall.zaehler).toBeGreaterThan(s.zufall.zaehler);
  });
});

describe('Speichern und Laden', () => {
  it('Halter, Zuchtbuch, Kinderstube und Deckakte überstehen Speichern und Laden', () => {
    let s = neuesSpiel(15);
    s = wochen(s, 14);
    const w = stallDrachen(s).find((d) => d.herkunft === 'start' && d.geschlecht === 'weiblich')!.id;
    s = { ...s, gestuet: { ...s.gestuet, geld: 5000 } };
    for (let i = 0; i < 30 && Object.keys(s.eier).length === 0; i++) {
      const rued = deckkatalog(s)[0]!.id;
      s = verpaareDrachen({ ...s, drachen: { ...s.drachen, [w]: { ...s.drachen[w]!, letzteVerpaarung: null, letztesGelege: null } } }, w, rued).stand;
    }
    for (const id of Object.keys(s.eier)) s = gibEiAb(s, id).stand;
    s = wochen(s, 3);
    const geladen = deserialisiere(serialisiere(s));
    expect(geladen).toEqual(s);
    expect(beendeWoche(geladen)).toEqual(beendeWoche(s));
  });

  it('Spielstand übersteht Serialisierung verlustfrei, auch fürs Weiterspielen', () => {
    let s = neuesSpiel(11);
    s = setzeSchwerpunkt(s, 4, { taetigkeit: 'spielen', ziel: 'D2' });
    s = wochen(s, 14);
    s = verpaareDrachen(s, 'D1', 'D2').stand;
    s = setzeSchwerpunkt(s, 4, { taetigkeit: 'pflegen', ziel: 'D1' });
    const text = serialisiere(s);
    const geladen = deserialisiere(text);
    expect(geladen).toEqual(s);
    expect(beendeWoche(geladen)).toEqual(beendeWoche(s));
    expect(JSON.parse(text)).toMatchObject({ format: 'drachengestuet-spielstand', version: 7 });
    // Reines JSON: keine Funktionen, keine undefinierten Werte, keine Unendlichkeiten.
    expect(geladen).toEqual(JSON.parse(JSON.stringify(s)));
  });

  it.each([1, 6])('lehnt Spielstände der Version %i mit eigenem Code ab (Kompatibilitäts-Schnitt vor 1.0, ADR 0038)', (version) => {
    const s = neuesSpiel(1);
    expect(SPIELSTAND_VERSION).toBe(7);
    expect(AELTESTE_LADBARE_VERSION).toBe(7);
    const huelle = JSON.parse(serialisiere(s));
    const alt = JSON.stringify({ ...huelle, version, stand: { ...huelle.stand, version } });
    try {
      deserialisiere(alt);
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(Spielfehler);
      expect((e as Spielfehler).code).toBe('veralteterSpielstand');
      expect((e as Spielfehler).message).toMatch(/früheren Spielversion.*neues Spiel/);
    }
  });

  it('prüft Format, Version und Genschema; der Mechanismus migriert schrittweise', () => {
    const s = neuesSpiel(1);
    expect(() => deserialisiere('kein json')).toThrow(Spielfehler);
    expect(() => deserialisiere(JSON.stringify({ format: 'anderes', stand: s }))).toThrow(/kein Spielstand/);
    expect(() => deserialisiere(serialisiere({ ...s, version: 99 }))).toThrow(/neuer/);
    expect(MIGRATIONEN).toEqual({});
    expect(leseSpielstand(serialisiere(s))).toEqual({ stand: s, vonVersion: SPIELSTAND_VERSION });
    const huelle = JSON.parse(serialisiere(s));
    delete huelle.genschema;
    expect(() => deserialisiere(JSON.stringify(huelle))).toThrow(/Genschema/);
    const migrationen = {
      2: (roh: Record<string, unknown>) => ({ ...roh, version: 3, neu: 'ja' }),
      3: (roh: Record<string, unknown>) => ({ ...roh, version: 4 }),
    };
    expect(migriere({ version: 2 }, migrationen, 4)).toEqual({ version: 4, neu: 'ja' });
    expect(() => migriere({ version: 2 }, {}, 3)).toThrow(/Keine Migration/);
    const kaputt = JSON.parse(serialisiere(s));
    kaputt.stand.drachen.D1.genom = { ...s.drachen.D1!.genom, autosomen: [] };
    expect(() => deserialisiere(JSON.stringify(kaputt))).toThrow(/Genom/);
    const kaputtEi = JSON.parse(serialisiere(s));
    const eiId = Object.keys(kaputtEi.stand.eier)[0]!;
    kaputtEi.stand.eier[eiId].genom = { ...s.eier[eiId]!.genom, autosomen: [] };
    expect(() => deserialisiere(JSON.stringify(kaputtEi))).toThrow(/Genom/);
    const kaputtMarkt = JSON.parse(serialisiere(s));
    kaputtMarkt.stand.markt.angebot[0].drache.genom = { ...s.markt.angebot[0]!.drache.genom, autosomen: [] };
    expect(() => deserialisiere(JSON.stringify(kaputtMarkt))).toThrow(/Genom/);
    const ohneGebaeude = JSON.parse(serialisiere(s));
    delete ohneGebaeude.stand.gebaeude.sonnenwiese;
    delete ohneGebaeude.stand.gebaeude.kampfring;
    const aufgefuellt = deserialisiere(JSON.stringify(ohneGebaeude));
    expect(aufgefuellt.gebaeude.sonnenwiese).toBe(1);
    expect(aufgefuellt.gebaeude.kampfring).toBe(0);
  });

});
