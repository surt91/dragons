/**
 * Abenteuer Teil 2 in der App (ADR 0024): Vorführstände, Fensteradressen, Wandkarte, Kontor, „Karte lesen“ (Ansicht)
 * und die Schätze in der Vitrine.
 */
import { describe, expect, it } from 'vitest';
import {
  AUSFLUG_SZENEN, AUSFLUGSZIELE, type AusflugszielId, BESONDERE_FUNDSTUECKE, type FundstueckId, SELTENHEIT, type Spielstand, abenteuerbuch, abenteuerbuchSeite,
  ausflugsProbe, ausflugsziele, ausruestung, baueAus, beginneAusflug, besondereTage, besitztFundstueck, eigeneDrachen, gebaeudeStufe, geheGeruechtNach, geruechtSpuren, kalender, kartelesen, karte,
  laufenderAusflug, moeglicheLagen, neuesSpiel, nimmFundstueckAuf, sichtbareInfo, stelleAuf, trophaeenzimmer, waehleImAusflug, zuchtnotizbuch,
} from '@drachen/kern';
import { DEMOS } from '../src/lib/demo.ts';
import { fensterAusText } from '../src/lib/fenster.ts';
import { GESTUET_LAGE, KARTE_BILD, STADT_LAGE, ZIEL_LAGE, kartenAnsicht } from '../src/lib/karte.ts';
import { feldBeschreibung, feldName, felder, gelaendeDerKarte, spaltenNamen } from '../src/minispiele/kartelesen/ansicht.ts';
import { GELAENDE_BILDER, LANDMARKEN_BILDER, kachelFuer } from '../src/minispiele/kartelesen/kacheln.ts';
import { BILDER, bild, gibtBild, istBedarfsbild, istPlatzhalter } from '../src/raeume/bilder.ts';
import { WINTERFASSUNG, AUSFLUG_SZENEN_ERSATZBILD, SZENENBILD_FIGUR, SZENENBILD_LAGE, SZENEN_FIGUR_GRUND, SZENEN_LAGEN, ausflugSzeneBild, szenenbildFigur, szenenbildInWoche, szenenbildLage } from '../src/raeume/ausfluege.ts';
import { erinnerungAnsicht } from '../src/raeume/trophaeen.ts';
import { szeneFuer } from '../src/raeume/index.ts';

const abenteuer = DEMOS.abenteuer().stand;
const stand0 = neuesSpiel(1);

describe('Vorführstand abenteuer', () => {
  const buch = abenteuerbuch(abenteuer);
  const schatzsuche = (ziel: AusflugszielId) => buch.seiten.find((x) => x.ziel === ziel)?.eintraege.find((e) => e.art === 'schatzsuche');

  it('Köhlerin abgeschlossen mit dem Holzdrachen in der Vitrine; Drachenreiter mit Plan der Burg; Wrack nur Gerücht, das Seil fehlt', () => {
    const koehlerin = schatzsuche('wald');
    expect(koehlerin?.zustand).toBe('abgeschlossen');
    expect(trophaeenzimmer(abenteuer).vitrine.stuecke.some((x) => x.art === 'fundstueck' && x.fundstueck.id === 'holzdrache')).toBe(true);
    const reiter = schatzsuche('ruinen');
    expect(reiter?.zustand).toBe('erlebt');
    expect(reiter?.art === 'schatzsuche' && reiter.funde).toContain('Plan der Burg');
    const wrack = schatzsuche('kueste');
    expect(wrack?.zustand).toBe('geruecht');
    expect(wrack?.art === 'schatzsuche' && wrack.naechste[0]?.fehlt).toEqual(['Seil']);
  });

  it('ein Ziel nur besucht, Ausrüstung teils gekauft, zwei besondere Tage übrig, alles ungelesen', () => {
    expect(buch.seiten.find((x) => x.ziel === 'bergsee')?.besucht).toBe(true);
    const besitz = ausruestung(abenteuer).map((g) => g.id);
    expect(besitz).toEqual(expect.arrayContaining(['spaten', 'laterne']));
    expect(besitz).not.toContain('seil');
    expect(besitz).not.toContain('proviant');
    expect(besondereTage(abenteuer).uebrig).toBeGreaterThanOrEqual(2);
    expect(buch.neu).toBeGreaterThan(0);
  });

  it('der nächste Ausflug zu den Ruinen führt zur Grabung mit „Karte lesen“, die Hinweise machen die Stelle eindeutig', () => {
    const drache = Object.values(abenteuer.drachen).find((d) => abenteuer.ausfluege.erlebt['reiter-keller']?.ersterDrache === d.id)!;
    const s = beginneAusflug(abenteuer, drache.id, 'ruinen').stand;
    expect(laufenderAusflug(s)?.szeneId).toBe('reiter-graben');
    const p = ausflugsProbe(s, 0);
    expect(p?.art).toBe('karte');
    if (p?.art !== 'karte') return;
    expect(p.karte.hinweise).toHaveLength(3);
    expect(kartelesen.moeglicheStellen(p.karte)).toHaveLength(1);
  });
});

describe('Vorführstand proben', () => {
  const s = DEMOS.proben().stand;
  it('zu den Ruinen: „Ranken wegbrennen“; zum Wolkenkamm im Flug: „Durch die Schlucht“', () => {
    const ruinen = beginneAusflug(s, 'D1', 'ruinen').stand;
    expect(ausflugsProbe(ruinen, 0)).toMatchObject({ art: 'disziplin', kulisse: 'ranken', disziplin: 'zielschiessen' });
    const kamm = beginneAusflug(s, 'D3', 'wolkenkamm').stand;
    expect(ausflugsProbe(kamm, 0)).toMatchObject({ art: 'disziplin', kulisse: 'schlucht', disziplin: 'rennen' });
  });
});

describe('Fensteradressen', () => {
  it('Probe, Abenteuerbuch und Wandkarte', () => {
    expect(fensterAusText('probe:0', stand0)).toEqual({ art: 'probe', wahl: 0 });
    expect(fensterAusText('probe:1', stand0)).toEqual({ art: 'probe', wahl: 1 });
    expect(fensterAusText('probe:3', stand0)).toEqual({ art: 'probe', wahl: 3 });
    expect(fensterAusText('probe:4', stand0)).toBeNull();
    expect(fensterAusText('abenteuerbuch', stand0)).toEqual({ art: 'abenteuerbuch' });
    expect(fensterAusText('abenteuerbuch:wald', stand0)).toEqual({ art: 'abenteuerbuch', ziel: 'wald' });
    expect(fensterAusText('karte', stand0)).toEqual({ art: 'karte' });
  });
});

describe('Wandkarte und Kontor', () => {
  it('neues Spiel: genau die Ziele des Ausflugsfensters stehen als noch nicht besucht auf der Karte, auch die im Flug', () => {
    const neu = neuesSpiel(4711);
    const orte = karte(neu);
    const unbesucht = (Object.keys(orte) as (keyof typeof orte)[]).filter((id) => kartenAnsicht(orte[id]) === 'unbesucht');
    const id = eigeneDrachen(neu)[0]!.id;
    expect(unbesucht).toEqual(ausflugsziele(neu, id).map((z) => z.id));
    expect(unbesucht).toContain('wolkenkamm');
    expect(kartenAnsicht(orte.gestuet)).toBe('verborgen');
    // die Karte verrät nur das Ziel, nicht was dort wartet
    for (const z of unbesucht) {
      expect(orte[z]).toEqual({ zustand: 'unbekannt', angeboten: true, gehoben: [], offen: false, expeditionen: [] });
      expect(abenteuerbuchSeite(neu, z)).toBeNull();
    }
    const danach = karte(waehleImAusflug(beginneAusflug(neu, id, 'wald').stand, 0).stand);
    expect(['besucht', 'gehoert', 'abgeschlossen']).toContain(kartenAnsicht(danach.wald));
    expect(danach.wald.zustand).not.toBe('unbekannt');
  });

  it('bekannte Ziele stehen nach dem Kern auf der Karte', () => {
    const k = karte(abenteuer);
    expect(kartenAnsicht(k.wald)).toBe('abgeschlossen');
    expect(kartenAnsicht(k.kueste)).toBe('gehoert');
    expect(kartenAnsicht(k.bergsee)).toBe('besucht');
    expect(kartenAnsicht(k.wolkenkamm)).toBe('unbesucht');
  });

  it('Lagen im Bild; die gemalte Karte entstand mit denselben (werkzeuge/raeume/layout.py, KARTE)', () => {
    for (const l of [...Object.values(ZIEL_LAGE), GESTUET_LAGE, STADT_LAGE]) {
      expect(l.u).toBeGreaterThan(0.03);
      expect(l.u).toBeLessThan(0.97);
      expect(l.v).toBeGreaterThan(0.03);
      expect(l.v).toBeLessThan(0.97);
    }
    expect(Object.keys(ZIEL_LAGE).sort()).toEqual(Object.keys(AUSFLUGSZIELE).sort());
    const fs = (globalThis as unknown as { process: { getBuiltinModule(n: string): { readFileSync(p: URL, k: 'utf8'): string } } }).process.getBuiltinModule('node:fs');
    const layout = fs.readFileSync(new URL('../../../werkzeuge/raeume/layout.py', import.meta.url), 'utf8');
    const py = layout.slice(layout.indexOf('KARTE = {'));
    for (const [ziel, l] of Object.entries({ ...ZIEL_LAGE, gestuet: GESTUET_LAGE, stadt: STADT_LAGE })) expect(py).toContain(`"${ziel}": (${l.u}, ${l.v})`);
    expect(istPlatzhalter(KARTE_BILD)).toBe(false);
    expect(bild(KARTE_BILD).breite / bild(KARTE_BILD).hoehe).toBeCloseTo(4 / 3);
  });

  it('im Kontor: die Wandkarte öffnet die Karte und zeigt neue Abenteuerbuch-Einträge (kein Extra-Buch im Raum)', () => {
    for (const stufe of [1, 2, 3]) {
      let s: Spielstand = { ...abenteuer, gestuet: { ...abenteuer.gestuet, geld: 99999 } };
      while (gebaeudeStufe(s, 'kontor') < stufe) s = baueAus(s, 'kontor');
      const sz = szeneFuer('kontor', s);
      expect(sz.objekte.find((o) => o.id === 'abenteuerbuch')).toBeUndefined();
      const karteFl = sz.flaechen.find((f) => f.id === 'wandkarte');
      expect(karteFl?.hotspot.aktion).toEqual({ art: 'fenster', fenster: { art: 'karte' } });
      expect(karteFl?.hotspot.text).toMatch(/Abenteuerbuch.*neue Einträge/);
    }
  });
});

describe('Karte lesen: Ansicht', () => {
  const aufgabe: kartelesen.KartenAufgabe = {
    breite: 6, hoehe: 5, gelaende: Array.from({ length: 30 }, (_, i) => (i % 2 ? 'sand' : 'wiese')),
    landmarken: [{ art: 'wrack', lage: { spalte: 1, zeile: 0 } }], hinweise: [], ausgeschlossen: [{ spalte: 5, zeile: 4 }],
  };

  it('Felder heißen wie auf alten Karten (A1 oben links), mit Gelände, Landmarke und Zustand', () => {
    expect(spaltenNamen(6)).toEqual(['A', 'B', 'C', 'D', 'E', 'F']);
    expect(feldName({ spalte: 2, zeile: 3 })).toBe('C4');
    let g = kartelesen.starteGrabung(aufgabe);
    g = kartelesen.notiere(aufgabe, kartelesen.zeigeAuf(aufgabe, g, { spalte: 1, zeile: 0 }));
    const z = felder(aufgabe, g);
    expect(z).toHaveLength(5);
    expect(z[0]).toHaveLength(6);
    expect(feldBeschreibung(z[0]![1]!)).toBe('B1, Sand, Wrack, von dir durchgestrichen');
    expect(feldBeschreibung(z[4]![5]!)).toBe('F5, Sand, die Spürnase wittert hier nichts');
    expect(z[0]![1]!.zeiger).toBe(true);
    expect(gelaendeDerKarte(aufgabe)).toEqual(['wiese', 'sand']);
  });

  it('jede Kachel und Landmarke ist gemalt; gleiche Kacheln liegen nie neben- oder untereinander', () => {
    for (const { lichtung, varianten } of Object.values(GELAENDE_BILDER)) for (const b of [lichtung, ...varianten]) expect(gibtBild(b), b).toBe(true);
    for (const b of Object.values(LANDMARKEN_BILDER)) expect(gibtBild(b), b).toBe(true);
    const kachel = (spalte: number, zeile: number) => kachelFuer({ lage: { spalte, zeile }, gelaende: 'wald', landmarke: null });
    for (let z = 0; z < 5; z++) for (let s = 0; s < 6; s++) {
      expect(kachel(s, z)).not.toBe(kachel(s + 1, z));
      expect(kachel(s, z)).not.toBe(kachel(s, z + 1));
    }
    expect(kachelFuer({ lage: { spalte: 0, zeile: 0 }, gelaende: 'wald', landmarke: 'eiche' })).toBe(GELAENDE_BILDER.wald.lichtung);
  });
});

describe('Schätze in der Vitrine', () => {
  const schaetze = (Object.keys(BESONDERE_FUNDSTUECKE) as FundstueckId[]).filter((id) => BESONDERE_FUNDSTUECKE[id].herkunft === 'schatzsuche');

  it('alle vier Schätze (je eine Seltenheit, 1×1 bis 3×2) stehen ab Kontor-Stufe 2 nach dem Fund zusammen in der Vitrine', () => {
    expect(new Set(schaetze.map((id) => BESONDERE_FUNDSTUECKE[id].seltenheit))).toEqual(new Set(Object.keys(SELTENHEIT)));
    let s: Spielstand = { ...abenteuer, gestuet: { ...abenteuer.gestuet, geld: 99999 } };
    while (gebaeudeStufe(s, 'kontor') < 2) s = baueAus(s, 'kontor');
    for (const id of schaetze) s = nimmFundstueckAuf(s, id, 'D1').stand;
    expect(trophaeenzimmer(s).vitrine.stuecke.filter((x) => x.art === 'fundstueck')).toHaveLength(4);
    // in der Vitrine des Raums stehen sie als gemaltes Bild
    const sz = szeneFuer('trophaeenzimmer', s);
    for (const id of schaetze) expect(sz.objekte.find((o) => o.id.includes(id))).toMatchObject({ art: 'bild', bild: `trophaeenzimmer/fundstueck-${id}` });
  });
});

describe('Vorführstand horn', () => {
  it('spielt das Horn-Abenteuer mit Funkel (D3) vom Gerücht über Probe, geöffnete Wahlen und Beiname bis zum Wilddrachenhorn', () => {
    const s0 = DEMOS.horn().stand;
    expect(besondereTage(s0).uebrig).toBe(3);
    expect(ausruestung(s0).find((a) => a.id === 'proviant')?.besessen).toBe(true);
    expect(geruechtSpuren(s0, 'D3')).toContainEqual(expect.objectContaining({
      geruecht: 'wilddrache', ziel: 'wolkenkamm', grund: null,
    }));

    // Tag 1: Wolkenwand -> Windscharte am selben Tag, 1. Probenversuch misslingt
    const t1 = geheGeruechtNach(s0, 'D3', 'wilddrache', 'wolkenkamm');
    expect(t1.szene.szeneId).toBe('horn-wolkenwand');
    const r1 = waehleImAusflug(t1.stand, 0);
    expect(r1.ergebnis.folge?.szeneId).toBe('horn-windscharte');
    expect(ausflugsProbe(r1.stand, 0)).toMatchObject({ art: 'disziplin', einschaetzung: 'schwer' });
    const r2a = waehleImAusflug(r1.stand, 0, 'allein');
    expect(r2a.ergebnis.probe?.gelungen).toBe(false);
    // Ausklang am selben Tag (K9), danach endet der Tag
    expect(r2a.ergebnis.folge?.szeneId).toBe('horn-scharte-heimweg');
    const r2a2 = waehleImAusflug(r2a.stand, 0);
    expect(r2a2.ergebnis.folge).toBeNull();

    // Tag 2: direkter Einstieg an der Windscharte mit geringerer Schwelle, 2. Versuch gelingt
    const t2 = geheGeruechtNach(r2a2.stand, 'D3', 'wilddrache', 'wolkenkamm');
    expect(t2.szene.szeneId).toBe('horn-windscharte');
    expect(ausflugsProbe(t2.stand, 0)).toMatchObject({ art: 'disziplin', einschaetzung: 'machbar' });
    const r2b = waehleImAusflug(t2.stand, 0, 'allein');
    expect(r2b.ergebnis.probe?.gelungen).toBe(true);
    expect(r2b.ergebnis.folge?.szeneId).toBe('horn-scharte-heimweg');
    const r2b2 = waehleImAusflug(r2b.stand, 1);
    expect(r2b2.ergebnis.folge).toBeNull();

    // Tag 3: Kessel -> Prüfung -> Geschenk am selben Tag über geöffnete Wesenswahlen
    const t3 = geheGeruechtNach(r2b2.stand, 'D3', 'wilddrache', 'wolkenkamm');
    expect(t3.szene.szeneId).toBe('horn-kessel');
    expect(laufenderAusflug(t3.stand)?.wahl.find((w) => w.index === 2)?.geoeffnet).toBe('Weil Funkel gelassen ist.');
    const r3 = waehleImAusflug(t3.stand, 2);
    expect(r3.stand.drachen['D3']?.beiname).toBe('wolkenruh');
    expect(sichtbareInfo(r3.stand, 'D3', zuchtnotizbuch(r3.stand)).beiname).toBe('Wolkenruh');
    expect(r3.ergebnis.folge?.szeneId).toBe('horn-pruefung');
    expect(laufenderAusflug(r3.stand)?.wahl.find((w) => w.index === 3)?.geoeffnet).toBe('Weil Funkel neugierig ist.');
    const r4 = waehleImAusflug(r3.stand, 3);
    expect(r4.ergebnis.folge?.szeneId).toBe('horn-geschenk');
    const r5 = waehleImAusflug(r4.stand, 1);

    expect(besitztFundstueck(r5.stand, 'wilddrachenhorn')).toBe(true);
    expect(karte(r5.stand).wolkenkamm).toMatchObject({ zustand: 'abgeschlossen', offen: false });
    const eintrag = abenteuerbuchSeite(r5.stand, 'wolkenkamm')?.eintraege.find((e) => e.art === 'abenteuer');
    expect(eintrag).toMatchObject({
      art: 'abenteuer',
      zustand: 'abgeschlossen',
      fund: expect.objectContaining({ id: 'wilddrachenhorn' }),
    });
  });
});

describe('Szenenbilder (ADR 0032)', () => {
  it('jede bestehende Ausflugs- und Schatzsuchen-Szene liegt als 3:2-Bedarfsbild vor und ersetzt den Platzhalter in den Erinnerungen', () => {
    expect(AUSFLUG_SZENEN.length).toBeGreaterThanOrEqual(37);
    for (const szene of AUSFLUG_SZENEN) {
      // Ein Ausklang spielt an einem schon gemalten Ort (`AusflugSzeneDef.bild`).
      const schluessel = szene.bild ?? szene.id;
      const id = ausflugSzeneBild(schluessel, szene.ziel);
      // Neue Stationen (C1/C3) zeigen bis zu ihrem eigenen Bild ein vorläufiges Ersatzbild.
      expect(id, szene.id).toBe(`ausfluege/${AUSFLUG_SZENEN_ERSATZBILD[schluessel] ?? schluessel}`);
      expect(istBedarfsbild(id!), szene.id).toBe(true);
      expect(bild(id!).breite / bild(id!).hoehe, szene.id).toBeCloseTo(3 / 2);
      expect(erinnerungAnsicht({
        erinnerung: { art: 'moment', herkunft: 'ausflug', drachenId: 'D1', woche: 5, szene: szene.id, ...(szene.bild ? { bild: szene.bild } : {}) },
        gedenktafel: false,
      }), szene.id).toEqual({ art: 'bild', bild: id, platzhalter: false });
    }
    expect(ausflugSzeneBild('unbekannte-szene', 'wald')).toBeNull();
  });

  it('jede Bildfassung (K10) hat ein eigenes Bild oder ein Ersatzbild', () => {
    const fassungen = AUSFLUG_SZENEN.flatMap((x) => (x.textJe ?? []).flatMap((f) => (f.bild ? [f.bild] : [])));
    expect(fassungen).toContain('glocke-sichtung-ruhe');
    for (const b of fassungen) {
      expect(ausflugSzeneBild(b), b).toBe(`ausfluege/${AUSFLUG_SZENEN_ERSATZBILD[b] ?? b}`);
    }
  });

  it('Ersatzbilder nur für bestehende Szenen oder Bildfassungen ohne eigenes Bild, mit vorhandenem Bild einer anderen Szene', () => {
    const ids = new Set(AUSFLUG_SZENEN.flatMap((x) => [x.id, ...(x.textJe ?? []).flatMap((f) => (f.bild ? [f.bild] : []))]));
    for (const [szene, ersatz] of Object.entries(AUSFLUG_SZENEN_ERSATZBILD)) {
      expect(ids.has(szene), szene).toBe(true);
      expect(gibtBild(`ausfluege/${szene}`), `${szene} hat ein eigenes Bild: Ersatz löschen`).toBe(false);
      expect(gibtBild(`ausfluege/${ersatz}`), szene).toBe(true);
    }
  });

  it('jedes Szenenbild hat eine bewusste Lage des Drachen – kein vergessenes oder verwaistes Bild (H3)', () => {
    const bilder = Object.keys(BILDER).filter((k) => k.startsWith('ausfluege/')).map((k) => k.slice('ausfluege/'.length));
    // Winterfassungen erben die Lage ihres Grundbilds
    const grundbilder = bilder.filter((k) => !k.endsWith(WINTERFASSUNG));
    for (const k of bilder) expect(bilder, k).toContain(k.replace(new RegExp(`${WINTERFASSUNG}$`), ''));
    expect(Object.keys(SZENENBILD_LAGE).sort()).toEqual(grundbilder.sort());
    for (const [id, lage] of Object.entries(SZENENBILD_LAGE)) expect(Object.keys(SZENEN_LAGEN), id).toContain(lage);
    // Jede Szene zeigt ein Bild mit Lage, auch über Ersatzbilder
    for (const sz of AUSFLUG_SZENEN) {
      const bild = ausflugSzeneBild(sz.bild ?? sz.id, sz.ziel);
      expect(bild, sz.id).not.toBeNull();
      expect(() => szenenbildLage(bild!), sz.id).not.toThrow();
    }
    expect(() => szenenbildLage('ausfluege/gibt-es-nicht')).toThrow();
    // Bekannte Bildaufbauten (Kurzbeleg der Sichtung): eng → ohne; Hauptmotiv in der Mitte → nah am Rand
    expect(szenenbildLage('ausfluege/odila-stube')).toBe('ohne');
    expect(szenenbildLage('ausfluege/laterne-turm')).toBe('ohne');
    expect(szenenbildLage('ausfluege/glocke-schlucht')).toBe('nah-links');
    expect(szenenbildLage('ausfluege/bruch-geruecht')).toBe('ganz-rechts');
    // Ersatzbilder: die Lage folgt dem gezeigten Bild
    for (const [id, ersatz] of Object.entries(AUSFLUG_SZENEN_ERSATZBILD)) {
      expect(ausflugSzeneBild(id)).toBe(`ausfluege/${ersatz}`);
    }
  });

  it('im Winter erscheint die Winterfassung, falls es sie gibt, mit der Lage des Grundbilds', () => {
    const winter = Array.from({ length: 60 }, (_, w) => w).find((w) => kalender(w).jahreszeit === 'winter')!;
    const sommer = Array.from({ length: 60 }, (_, w) => w).find((w) => kalender(w).jahreszeit === 'sommer')!;
    const bild = 'ausfluege/ruinen-turm';
    expect(szenenbildInWoche(bild, winter, () => true)).toBe(`${bild}${WINTERFASSUNG}`);
    expect(szenenbildInWoche(bild, winter, () => false)).toBe(bild);
    expect(szenenbildInWoche(bild, sommer, () => true)).toBe(bild);
    expect(szenenbildLage(`${bild}${WINTERFASSUNG}`)).toBe(szenenbildLage(bild));
  });

  it('Größe und Lage der Figur gelten nur für Szenenbilder mit ganzer Figur und bleiben in vernünftigen Grenzen', () => {
    for (const [id, f] of Object.entries(SZENENBILD_FIGUR)) {
      expect(SZENEN_LAGEN[szenenbildLage(`ausfluege/${id}`)].drache, id).toBe('ganz');
      const { groesse, rand } = szenenbildFigur(`ausfluege/${id}`);
      expect(groesse, id).toBeGreaterThan(0.5);
      expect(groesse, id).toBeLessThanOrEqual(1.6);
      expect(rand, id).toBeGreaterThanOrEqual(-10);
      expect(rand, id).toBeLessThanOrEqual(40);
      expect(Object.keys(f).length, id).toBeGreaterThan(0);
    }
    expect(szenenbildFigur('ausfluege/post-forsthaus').groesse).toBeGreaterThan(1);
    expect(szenenbildFigur('ausfluege/post-forsthaus').rand).toBeLessThan(SZENEN_FIGUR_GRUND.rand);
    expect(szenenbildFigur('ausfluege/ruinen-turm')).toEqual(SZENEN_FIGUR_GRUND);
  });

});
