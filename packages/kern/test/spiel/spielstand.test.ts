import { describe, expect, it } from 'vitest';
import {
  AELTESTE_LADBARE_VERSION, MIGRATIONEN, SPIELSTAND_VERSION, Spielfehler, beendeWoche, belegteBoxen, bereiteStartVor,
  bruthausInfo, deserialisiere, genotyp, gestuetKuerzel, hauptart, istZuchtreif, kapazitaet, kaufeDrache, lebensphase,
  deckkatalog, gibEiAb, haltInfo, migriere, weiter, neuesSpiel, phaenotypVon, pflegeBrut, setzeSchwerpunkt, pokale, serialisiere, stallDrachen, unterbringung, veranstaltungenInWoche,
  verpaareDrachen, zufallsstrom,
} from '../../src/index.ts';
import { tiefFrieren, wochen } from './hilfen.ts';

/** Heutiger Stand als rohe Datei, aber mit Versionsnummer 4 (die Genome dürfen kompakt bleiben, die Hülle liest beide). */
function alsVersion4(s: Parameters<typeof serialisiere>[0]) {
  const alt = JSON.parse(serialisiere(s));
  alt.version = 4;
  alt.stand.version = 4;
  return alt;
}

describe('Neues Spiel', () => {
  it('Start-Gestüt (ADR 0007, ADR 0031 Nachtrag): Funkendrachen-Paar mit Lehrgen, ihr Ei im Nest, nur Kontor, Stall, Bruthaus und Sonnenwiese, Stallbursche', () => {
    const s = neuesSpiel(1);
    expect(s.version).toBe(6);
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
    expect(eier[0]).toMatchObject({ zustand: 'nest', schlupfWoche: 1, bruttemperatur: 32 });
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
      s = pflegeBrut(s, 'D3').stand;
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
    expect(() => pflegeBrut(s, 'D3')).not.toThrow();
    const spaeter = tiefFrieren(wochen(neuesSpiel(3), 12));
    expect(() => verpaareDrachen(spaeter, 'D1', 'D2')).not.toThrow();
    const schau = veranstaltungenInWoche(1).find((x) => x.disziplin === 'schau' && x.klasse === 'funkendrache');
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
  it('alte Artklassen-IDs (eine Schau je Liga, Art wechselte) bekommen beim Laden die ID der damaligen Artklasse', () => {
    const s = neuesSpiel(15);
    const alt = alsVersion4(s);
    const e = (veranstaltungId: string) => ({ startId: `S-${veranstaltungId}`, veranstaltungId, festtag: veranstaltungId.slice(0, 5), platz: 2 });
    alt.stand.wettbewerb.ergebnisse = [e('J1-W2-dorf-schau'), e('J1-W8-dorf-schau'), e('J2-W2-regional-schau'), e('J1-W5-dorf-schau'), e('J1-W2-dorf-rennen')];
    alt.stand.wettbewerb.begegnungen = { 'dorf|schau|Haus Ammerland': { veranstaltungId: 'J1-W20-dorf-schau' } };
    const geladen = deserialisiere(JSON.stringify(alt));
    expect(geladen.wettbewerb.ergebnisse.map((x) => x.veranstaltungId)).toEqual([
      'J1-W2-dorf-schau-funkendrache', 'J1-W8-dorf-schau-glutdrache', 'J2-W2-regional-schau-glutdrache', 'J1-W5-dorf-schau', 'J1-W2-dorf-rennen',
    ]);
    expect(geladen.wettbewerb.begegnungen['dorf|schau|Haus Ammerland']!.veranstaltungId).toBe('J1-W20-dorf-schau-funkendrache');
  });

  it('Stände der Version 4 ohne Zucht-Bereich (Block Wettbewerbe) bekommen ihn beim Laden', () => {
    const s = wochen(neuesSpiel(14), 3);
    const alt = alsVersion4(s);
    delete alt.stand.zucht;
    const geladen = deserialisiere(JSON.stringify(alt));
    expect(geladen).toEqual(s);
    expect(() => wochen(geladen, 4)).not.toThrow();
  });

  it('Stände der Version 4 ohne Zuwendung und Zeit (Blöcke Wettbewerbe, Zucht): Tagewerke werden zu Schwerpunkten', () => {
    const s = wochen(neuesSpiel(16), 3);
    const alt = alsVersion4(s);
    delete alt.stand.zuwendung;
    delete alt.stand.zeit;
    alt.stand.tagewerke = {
      geplant: [],
      vorwoche: [
        { taetigkeit: 'brutpflege', ziel: 'D3' }, { taetigkeit: 'trainieren', ziel: 'D1', disziplin: 'rennen' }, { taetigkeit: 'spielen', ziel: 'D2' },
      ],
    };
    const geladen = deserialisiere(JSON.stringify(alt));
    expect('tagewerke' in geladen).toBe(false);
    expect(geladen.zuwendung.schwerpunkte).toEqual([
      { taetigkeit: 'trainieren', ziel: 'D1', disziplin: 'rennen' }, { taetigkeit: 'spielen', ziel: 'D2' }, null, null, null,
    ]);
    expect(geladen.zuwendung.tage).toEqual({ saison: '1-fruehling', genutzt: [] });
    expect(geladen.zeit.zeitraum).toMatchObject({ von: 3, wochen: 0 });
    expect(haltInfo(geladen).woche).toBe(3);
    expect(() => weiter(geladen)).not.toThrow();
  });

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
    expect(JSON.parse(text)).toMatchObject({ format: 'drachengestuet-spielstand', version: 6 });
    // Reines JSON: keine Funktionen, keine undefinierten Werte, keine Unendlichkeiten.
    expect(geladen).toEqual(JSON.parse(JSON.stringify(s)));
  });

  it('lehnt Spielstände der Version 1 mit eigenem Code ab (neues Spiel nötig)', () => {
    const s = neuesSpiel(1);
    expect(SPIELSTAND_VERSION).toBe(6);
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
    expect(Object.keys(MIGRATIONEN)).toEqual(['2', '3', '4', '5']);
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

  it('migriert Spielstände der Version 2 (Futter-Prägung) und spielt sie weiter', () => {
    let s = neuesSpiel(12);
    s = wochen(s, 3);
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
    expect(geladen.version).toBe(6);
    for (const d of Object.values(geladen.drachen)) expect(d.praegung.futter).toBeDefined();
    for (const a of geladen.markt.angebot) expect(a.drache.praegung.futter).toBeDefined();
    // Bis auf die ergänzte Prägung ist alles erhalten; Weiterspielen geht wie mit dem Original.
    const ergaenzt = { ...geladen, drachen: Object.fromEntries(Object.entries(geladen.drachen).map(([id, d]) => [id, { ...d, praegung: s.drachen[id]!.praegung }])) };
    expect({ ...ergaenzt, markt: s.markt }).toEqual(s);
    expect(() => wochen(geladen, 4)).not.toThrow();
  });

  it('migriert Spielstände der Version 3 (alter Kalender) nach bestem Bemühen und spielt sie weiter', () => {
    let s = neuesSpiel(13);
    s = wochen(s, 3);
    const alt = JSON.parse(serialisiere(s));
    alt.version = 3;
    alt.stand.version = 3;
    // So sah der Wettbewerbsteil der Version 3 aus: alte IDs, keine Begegnungen, Ergebnisse ohne Liga und Name.
    const ergebnis = {
      startId: 'S90', veranstaltungId: 'J1-W8-schau', drachenId: 'D1', woche: 7, p: 0.6, quelleP: 'spieler', ergebnis: 80,
      platz: 1, teilnehmer: 8, rangliste: [{ name: 'Funkel', gestuet: 'Aschenhorst', ergebnis: 80, eigen: true }],
      preisgeld: 450, rufAenderung: 6, erfahrung: 6,
    };
    const offen = { id: 'S91', veranstaltungId: 'J1-W3-rennen', drachenId: 'D2', woche: 2, basiswert: 40, korridor: { min: 34, max: 46 } };
    alt.stand.wettbewerb = { offeneStarts: [offen], ergebnisse: [ergebnis] };
    delete alt.stand.zucht;
    delete alt.stand.zuwendung;
    delete alt.stand.zeit;
    alt.stand.tagewerke = { geplant: [{ taetigkeit: 'pflegen', ziel: 'D1' }], vorwoche: [] };
    const geladen = deserialisiere(JSON.stringify(alt));
    expect(geladen.version).toBe(6);
    expect(geladen.zucht).toEqual({ halterEier: [], zuchtbuch: [], deckakte: [], farbschlaege: [] });
    expect(geladen.wettbewerb.offeneStarts).toEqual([]);
    expect(geladen.zuwendung.schwerpunkte[0]).toEqual({ taetigkeit: 'pflegen', ziel: 'D1' });
    expect('tagewerke' in geladen).toBe(false);
    // Die alte Startgebühr (Dorfliga) wird erstattet.
    expect(geladen.gestuet.geld).toBe(s.gestuet.geld + 15);
    expect(geladen.wettbewerb.begegnungen).toEqual({});
    expect(geladen.wettbewerb.ehrungen).toEqual([]);
    expect(geladen.wettbewerb.ergebnisse[0]).toMatchObject({
      liga: 'regional', disziplin: 'schau', festtag: 'J1-W8', meisterschaft: false, fuehrung: 'selbst', veranstaltung: 'Sommerschau (Jahr 1, Woche 8)',
    });
    expect(pokale(geladen)).toEqual([expect.objectContaining({ liga: 'regional', platz: 1, art: 'gold', veranstaltung: 'Sommerschau (Jahr 1, Woche 8)' })]);
    expect(() => wochen(geladen, 30)).not.toThrow();
  });

  it('schreibt alte Meistertitel mit Jahreszahl beim Laden in die heutige Form ohne Jahr um (Spieltest 2, Nr. 20)', () => {
    const s = neuesSpiel(19);
    const id = Object.keys(s.drachen)[0]!;
    const alt = {
      ...s,
      drachen: {
        ...s.drachen,
        [id]: {
          ...s.drachen[id]!,
          titel: ['Dorfmeister Schau, Jahr 1', 'Dorfmeister Schau, Jahr 2', 'Regionalmeister Rennen, Jahr 3', 'Champion Schau'],
        },
      },
      ahnengalerie: [{
        drachenId: 'D99', name: 'Ahne', geschluepft: -100, verabschiedet: 10,
        titel: ['Königlicher Meister Kampf, Jahr 4', 'Dorfmeister Zielschießen, Jahr 1'], siege: 4, rahmen: 'gold' as const,
      }],
    };
    const geladen = deserialisiere(serialisiere(alt));
    expect(geladen.drachen[id]!.titel).toEqual(['Dorfmeister in der Schau', 'Regionalmeister im Rennen', 'Champion Schau']);
    expect(geladen.ahnengalerie[0]!.titel).toEqual(['Königlicher Meister im Kampf', 'Dorfmeister im Zielschießen']);
  });

  it('ordnet alte Bruttemperaturen beim Laden sauber den zwei Modi (32 °C / 34 °C) zu (ADR 0037)', () => {
    const s = neuesSpiel(20);
    const mitTemp = (t: number) => {
      const roh = JSON.parse(serialisiere(s));
      roh.stand.bruthaus.temperatur = t;
      return deserialisiere(JSON.stringify(roh)).bruthaus.temperatur;
    };
    expect(mitTemp(26)).toBe(32);
    expect(mitTemp(30)).toBe(32);
    expect(mitTemp(32)).toBe(32);
    expect(mitTemp(33)).toBe(34);
    expect(mitTemp(36)).toBe(34);
  });
});
