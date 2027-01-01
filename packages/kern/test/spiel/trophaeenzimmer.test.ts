import { describe, expect, it } from 'vitest';
import {
  type Ausstellstueck, BESONDERE_FUNDSTUECKE, type Brief, type Disziplin, type FundstueckDef, type FundstueckId, ERINNERUNGSWAND, ERINNERUNGSWUERDIGER_BRIEF, GEBAEUDE, type Liga, POST_MAX, RASTER_ORTE, SELTENHEIT,
  SELTENHEITEN, type Spielstand, type StartErgebnis, TROPHAEEN, TROPHAEENZIMMER_GRUENDE as GRUND, TROPHAEENZIMMER_STUFEN,
  TROPHAEEN_FORM, TROPHAEEN_GROESSE, ausstellbareStuecke, beendeWoche, darfAnOrt, deserialisiere, erinnerungen, freieLagen, gibBriefFrei, groessteErfolge, gueltigeBelegung,
  haengeAuf, legeInsLager, lebensendeAlter, moeglicheLagen, moeglicheWandplaetze, nimmAb, nimmFundstueckAuf, pruefeAbnehmen, pruefeAufhaengen,
  pruefeAufstellen, pruefeBriefFreigabe, pruefeGemaelde, pruefeInsLager, pruefeLage, pruefeWidmung, raeumePokalschrankAutomatisch,
  karte, meisterurkundeVon, moeglicheEhrenplaetze, schreibeBindungsmomente, serialisiere, setzeGemaelde, stelleAuf, trophaeen, trophaeenzimmer, wandstuecke,
  widmeGedenktafel, LEERES_TROPHAEENZIMMER, WANDSTUECKE, type WandstueckId, type Ligaausgang, IDEALSTANDARD, standardtreue, phaenotypVon, AUFZUCHT,
} from '../../src/index.ts';
const trophaeenzimmerLeer = () => LEERES_TROPHAEENZIMMER;
import { verabschiede } from '../../src/spiel/drachenleben.ts';
import { schreibeBrief } from '../../src/spiel/post.ts';
import { gedenktafelBeimAbschied } from '../../src/spiel/trophaeenzimmer.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, tiefFrieren } from './hilfen.ts';

// Der Kern kennt keine Node-Typen (wie in eingefrorene-staende.test.ts).
declare const process: {
  getBuiltinModule(id: 'node:fs'): { readFileSync(pfad: string, kodierung: 'utf8'): string };
  getBuiltinModule(id: 'node:url'): { fileURLToPath(url: string): string };
};
const STAENDE = process.getBuiltinModule('node:url').fileURLToPath(import.meta.url).replace(/[^/\\]+$/, 'staende/');

let nummer = 0;
function ergebnis(liga: Liga, disziplin: Disziplin, platz: number, woche: number, drachenId = 'T1', meisterschaft = false): StartErgebnis {
  nummer++;
  return {
    startId: `S${nummer}`, veranstaltungId: `J1-W${woche}-${liga}-${disziplin}-${nummer}`, veranstaltung: `Fest ${nummer}`, liga, disziplin,
    festtag: `J1-W${woche}`, meisterschaft, fuehrung: 'selbst', drachenId, woche, p: 0.5, quelleP: 'spieler', ergebnis: 50, platz,
    teilnehmer: 8, rangliste: [], preisgeld: 0, rufAenderung: 0, erfahrung: 0,
  };
}

function mitErgebnissen(s: Spielstand, ...ergebnisse: StartErgebnis[]): Spielstand {
  return { ...s, wettbewerb: { ...s.wettbewerb, ergebnisse: [...s.wettbewerb.ergebnisse, ...ergebnisse] } };
}

/** Gestüt mit einem eigenen Drachen T1 (und T2). */
function gestuet(): Spielstand {
  let s: Spielstand = { ...leeresGestuet(), naechsteNummer: 1 };
  s = fuegeTierHinzu(s, { geschlecht: 'weiblich', aenderung: { name: 'Funkel vom Hof', rufname: 'Funkel' } }).stand;
  s = fuegeTierHinzu(s, { geschlecht: 'maennlich', aenderung: { name: 'Glut vom Hof', rufname: 'Glut' } }).stand;
  if (!s.drachen['T1'] || !s.drachen['T2']) throw new Error('T1 und T2 erwartet');
  return { ...s, woche: 30 };
}

const trophaee = (schluessel: string): Ausstellstueck => ({ art: 'trophaee', schluessel });
const horn: Ausstellstueck = { art: 'fundstueck', id: 'wilddrachenhorn' };
const ort = (s: Spielstand, stueck: Ausstellstueck) => ausstellbareStuecke(s).find((x) => x.stueck.art === stueck.art
  && (x.stueck.art === 'trophaee' ? stueck.art === 'trophaee' && x.stueck.schluessel === stueck.schluessel : true))?.ort;

describe('Raster', () => {
  const mass = { spalten: 4, zeilen: 2 };
  const belegt = [{ schluessel: 'a', lage: { spalte: 0, zeile: 0 }, groesse: { breite: 2, hoehe: 1 } }];

  it('Grenzen, Überschneidung, oberstes Fach; das Stück selbst zählt nicht', () => {
    expect(pruefeLage(mass, belegt, { breite: 1, hoehe: 1 }, { spalte: 2, zeile: 0 })).toBeNull();
    expect(pruefeLage(mass, belegt, { breite: 1, hoehe: 1 }, { spalte: 1, zeile: 0 })).toBe('belegt');
    expect(pruefeLage(mass, belegt, { breite: 2, hoehe: 1 }, { spalte: 3, zeile: 0 })).toBe('ausserhalb');
    expect(pruefeLage(mass, belegt, { breite: 1, hoehe: 3 }, { spalte: 3, zeile: 0 })).toBe('ausserhalb');
    expect(pruefeLage(mass, belegt, { breite: 1, hoehe: 1 }, { spalte: -1, zeile: 0 })).toBe('ausserhalb');
    expect(pruefeLage(mass, belegt, { breite: 1, hoehe: 1 }, { spalte: 0.5, zeile: 0 })).toBe('ausserhalb');
    expect(pruefeLage(mass, belegt, { breite: 2, hoehe: 1 }, { spalte: 0, zeile: 1 }, { nurOben: true })).toBe('nurOben');
    expect(pruefeLage(mass, belegt, { breite: 2, hoehe: 1 }, { spalte: 1, zeile: 0 }, { ohne: 'a' })).toBeNull();
  });

  it('freie Lagen zeilenweise; eine gelesene Belegung verwirft, was nicht passt, und behält die Reihenfolge', () => {
    expect(freieLagen(mass, belegt, { breite: 2, hoehe: 1 }, { nurOben: true })).toEqual([{ spalte: 2, zeile: 0 }]);
    expect(freieLagen(mass, belegt, { breite: 2, hoehe: 2 })).toEqual([{ spalte: 2, zeile: 0 }]);
    const r = gueltigeBelegung(mass, [
      ...belegt,
      { schluessel: 'b', lage: { spalte: 1, zeile: 0 }, groesse: { breite: 1, hoehe: 1 } },
      { schluessel: 'c', lage: { spalte: 3, zeile: 1 }, groesse: { breite: 2, hoehe: 1 } },
      { schluessel: 'a', lage: { spalte: 0, zeile: 1 }, groesse: { breite: 1, hoehe: 1 } },
      { schluessel: 'd', lage: { spalte: 0, zeile: 1 }, groesse: { breite: 2, hoehe: 1 }, nurOben: true },
      { schluessel: 'e', lage: { spalte: 2, zeile: 1 }, groesse: { breite: 1, hoehe: 1 } },
    ]);
    expect(r.drin.map((b) => b.schluessel)).toEqual(['a', 'e']);
    expect(r.draussen.map((b) => b.schluessel)).toEqual(['b', 'c', 'a', 'd']);
  });
});

describe('Daten des Trophäenzimmers', () => {
  it('je Ausbaustufe des Kontors ein Eintrag; die Raster wachsen nur, nichts schrumpft', () => {
    expect(TROPHAEENZIMMER_STUFEN).toHaveLength(GEBAEUDE.kontor.stufen.length);
    for (let i = 1; i < TROPHAEENZIMMER_STUFEN.length; i++) {
      const [a, b] = [TROPHAEENZIMMER_STUFEN[i - 1]!, TROPHAEENZIMMER_STUFEN[i]!];
      expect(b.pokalschrank.spalten).toBeGreaterThanOrEqual(a.pokalschrank.spalten);
      expect(b.pokalschrank.zeilen).toBeGreaterThanOrEqual(a.pokalschrank.zeilen);
      expect(b.vitrine.spalten).toBeGreaterThanOrEqual(a.vitrine.spalten);
      expect(b.vitrine.zeilen).toBeGreaterThanOrEqual(a.vitrine.zeilen);
      expect(b.rahmen).toBeGreaterThanOrEqual(a.rahmen);
      expect(b.ehrenplaetze).toBeGreaterThanOrEqual(a.ehrenplaetze);
    }
  });

  it('schon die erste Stufe nimmt jede Größe auf und hat so viele Pokalplätze wie das Regal im Kontor', () => {
    const erste = TROPHAEENZIMMER_STUFEN[0]!;
    for (const st of SELTENHEITEN) expect(freieLagen(erste.vitrine, [], SELTENHEIT[st].groesse).length, st).toBeGreaterThan(0);
    expect(freieLagen(erste.pokalschrank, [], TROPHAEEN_GROESSE.gross, { nurOben: true }).length).toBeGreaterThan(0);
    expect(erste.pokalschrank.spalten * erste.pokalschrank.zeilen).toBeGreaterThanOrEqual(TROPHAEEN.regalPlaetze);
    expect(erste.rahmen).toBeGreaterThan(0);
    expect(erste.ehrenplaetze).toBeGreaterThan(0);
  });

  it('Seltenheit bestimmt die Größe, aufsteigend', () => {
    const flaeche = SELTENHEITEN.map((st) => SELTENHEIT[st].groesse.breite * SELTENHEIT[st].groesse.hoehe);
    expect(flaeche).toEqual([...flaeche].sort((a, b) => a - b));
    expect(new Set(flaeche).size).toBe(SELTENHEITEN.length);
  });

  it('der Schubladenschrank bewahrt weniger Briefe auf, als der Poststapel fasst; RASTER_ORTE deckt alle Rastermöbel', () => {
    expect(ERINNERUNGSWAND.briefeHoechstens).toBeLessThanOrEqual(POST_MAX / 2);
    expect(RASTER_ORTE).toEqual(['pokalschrank', 'vitrine']);
  });
});

describe('Pokalschrank', () => {
  const vieleTrophaeen = () => mitErgebnissen(
    gestuet(),
    ergebnis('dorf', 'schau', 1, 1), ergebnis('dorf', 'rennen', 2, 2), ergebnis('regional', 'schau', 1, 3), ergebnis('regional', 'rennen', 3, 4),
    ergebnis('koeniglich', 'schau', 1, 5, 'T2'), ergebnis('koeniglich', 'rennen', 2, 6, 'T2'), ergebnis('regional', 'zielschiessen', 1, 7, 'T2', true),
    ergebnis('dorf', 'zielschiessen', 3, 8), ergebnis('regional', 'zielschiessen', 2, 9), ergebnis('dorf', 'schau', 3, 10),
  );

  it('Meisterschaftstrophäen der Dorfliga sind klein, ab der Regionalliga groß (Spieltest 2, Nr. 26)', () => {
    const s = mitErgebnissen(gestuet(), ergebnis('dorf', 'schau', 1, 11, 'T1', true), ergebnis('regional', 'schau', 1, 11, 'T2', true),
      ergebnis('koeniglich', 'zielschiessen', 1, 11, 'T2', true));
    const meister = ausstellbareStuecke(s).flatMap((x) => (x.art === 'trophaee' && x.trophaee.einzelstueck ? [x] : []));
    expect(meister.map((x) => [x.trophaee.liga, x.nurOben, x.groesse.breite]).sort()).toEqual([
      ['dorf', false, TROPHAEEN_GROESSE.klein.breite], ['koeniglich', true, TROPHAEEN_GROESSE.gross.breite], ['regional', true, TROPHAEEN_GROESSE.gross.breite],
    ]);
  });

  it('große Stücke: Meistertitel ab der Regionalliga, Championtitel und alles aus der Königlichen Liga; sie stehen von selbst auf dem Ehrenplatz und oben', () => {
    const s = vieleTrophaeen();
    const z = trophaeenzimmer(s);
    expect(z.pokalschrank.automatisch).toBe(true);
    const gross = ausstellbareStuecke(s).filter((x) => x.nurOben).map((x) => x.schluessel).sort();
    expect(gross.some((k) => k.startsWith('trophaee:meister:'))).toBe(true);
    expect(gross.filter((k) => k.includes(':koeniglich:'))).toHaveLength(2);
    for (const x of z.pokalschrank.stuecke) {
      if (x.nurOben) expect(x.ort).toMatchObject({ ort: 'pokalschrank', lage: { zeile: 0 } });
    }
    // Stufe 1: das wertvollste große Stück auf dem einen Ehrenplatz, vier Plätze oben = zwei große Stücke
    expect(z.ehrenplaetze).toHaveLength(1);
    expect(z.ehrenplaetze[0]?.nurOben).toBe(true);
    expect(z.ehrenplaetze[0]?.ort).toEqual({ ort: 'ehrenplatz', platz: 0 });
    expect(z.pokalschrank.stuecke.filter((x) => x.nurOben)).toHaveLength(2);
    // alles ist irgendwo, nichts doppelt
    const alle = [...z.pokalschrank.stuecke, ...z.truhe, ...z.ehrenplaetze.flatMap((x) => (x ? [x] : []))].map((x) => x.schluessel);
    expect(new Set(alle).size).toBe(ausstellbareStuecke(s).length);
  });

  it('Championtitel ab drei Meisterschaften; groß nur, wenn alle ab der Regionalliga gewonnen sind', () => {
    const s = mitErgebnissen(gestuet(), ergebnis('dorf', 'rennen', 1, 1, 'T1', true), ergebnis('dorf', 'rennen', 1, 4, 'T1', true), ergebnis('dorf', 'rennen', 1, 9, 'T1', true));
    const c = trophaeen(s).find((t) => t.art === 'championpokal')!;
    expect(c).toMatchObject({ schluessel: 'champion:T1', woche: 9, einzelstueck: true, liga: 'dorf' });
    expect(ausstellbareStuecke(s).find((x) => x.schluessel === 'trophaee:champion:T1')).toMatchObject({ nurOben: false, groesse: { breite: 1 } });

    // Eine Dorfmeisterschaft unter den dreien genügt, damit der Pokal klein bleibt; drei ab der Regionalliga machen ihn groß
    const gemischt = mitErgebnissen(gestuet(), ergebnis('dorf', 'rennen', 1, 1, 'T1', true), ergebnis('regional', 'rennen', 1, 4, 'T1', true), ergebnis('regional', 'rennen', 1, 9, 'T1', true));
    expect(trophaeen(gemischt).find((t) => t.art === 'championpokal')).toMatchObject({ liga: 'dorf' });
    const regional = mitErgebnissen(gestuet(), ergebnis('regional', 'rennen', 1, 1, 'T1', true), ergebnis('regional', 'rennen', 1, 4, 'T1', true), ergebnis('koeniglich', 'rennen', 1, 9, 'T1', true));
    expect(trophaeen(regional).find((t) => t.art === 'championpokal')).toMatchObject({ liga: 'regional' });
    expect(ausstellbareStuecke(regional).find((x) => x.schluessel === 'trophaee:champion:T1')).toMatchObject({ nurOben: true, groesse: { breite: 2 } });
  });

  it('selbst einräumen: Sperrgründe, Umstellen, und die automatische Belegung wird zur eigenen', () => {
    const s = tiefFrieren(vieleTrophaeen());
    const klein = trophaee('stapel:dorf:schau:3');
    const gross = trophaee('stapel:koeniglich:schau:1');
    expect(pruefeAufstellen(s, gross, { ort: 'pokalschrank', lage: { spalte: 0, zeile: 1 } })).toBe(GRUND.nurOben);
    expect(pruefeAufstellen(s, gross, { ort: 'pokalschrank', lage: { spalte: 3, zeile: 0 } })).toBe(GRUND.ausserhalb);
    expect(pruefeAufstellen(s, klein, { ort: 'vitrine', lage: { spalte: 0, zeile: 0 } })).toBe(GRUND.falscherOrt);
    expect(pruefeAufstellen(s, trophaee('gibtsnicht'), { ort: 'ehrenplatz', platz: 0 })).toBe(GRUND.unbekannt);
    expect(pruefeAufstellen(s, klein, { ort: 'ehrenplatz', platz: 1 })).toBe(GRUND.ehrenplatzFehlt);
    // die belegte Stelle oben links
    const obenLinks = trophaeenzimmer(s).pokalschrank.stuecke.find((x) => x.ort?.ort === 'pokalschrank' && x.ort.lage.spalte === 0 && x.ort.lage.zeile === 0)!;
    expect(obenLinks).toBeDefined();
    expect(pruefeAufstellen(s, klein, { ort: 'pokalschrank', lage: { spalte: 0, zeile: 0 } })).toBe(GRUND.belegt);
    expect(() => stelleAuf(s, klein, { ort: 'pokalschrank', lage: { spalte: 0, zeile: 0 } })).toThrow(GRUND.belegt);

    const vorher = trophaeenzimmer(s).pokalschrank.stuecke.map((x) => x.schluessel);
    const t = stelleAuf(s, obenLinks.stueck, { ort: 'pokalschrank', lage: { spalte: 0, zeile: 0 } });
    expect(trophaeenzimmer(t).pokalschrank.automatisch).toBe(false);
    expect(trophaeenzimmer(t).pokalschrank.stuecke.map((x) => x.schluessel)).toEqual(expect.arrayContaining(vorher));
    // ins Lager und wieder zurück, an eine andere Stelle
    const u = legeInsLager(t, obenLinks.stueck);
    expect(ort(u, obenLinks.stueck)).toBeNull();
    expect(pruefeInsLager(u, obenLinks.stueck)).toBe(GRUND.nichtAusgestellt);
    expect(moeglicheLagen(u, obenLinks.stueck, 'pokalschrank')).toContainEqual({ spalte: 0, zeile: 0 });
    expect(moeglicheLagen(u, obenLinks.stueck, 'vitrine')).toEqual([]);
    // eine neue Trophäe kommt nicht ungefragt in den eigenen Schrank, sondern in die Truhe
    const neu = mitErgebnissen(u, ergebnis('regional', 'rennen', 1, 20));
    expect(ort(neu, trophaee('stapel:regional:rennen:1'))).toBeNull();
    // wieder automatisch
    expect(trophaeenzimmer(raeumePokalschrankAutomatisch(u)).pokalschrank.automatisch).toBe(true);
  });

  it('die Urkunde eines Farbschlags ist flach: kein Pokal, sondern die Erinnerung „Zuchterfolg“', () => {
    let s = gestuet();
    s = { ...s, zucht: { ...s.zucht, farbschlaege: [{ id: 'F1', name: 'Mondweiß', art: 'glutdrache', locus: 'ALB', allel: 'a', auspraegung: 'Albino', woche: 20, tiere: [] }] } };
    expect(ausstellbareStuecke(s)).toEqual([]);
    expect(pruefeAufstellen(s, trophaee('farbschlag:F1'), { ort: 'pokalschrank', lage: { spalte: 0, zeile: 0 } })).toBe(GRUND.flach);
    expect(erinnerungen(s).find((e) => e.art === 'zuchterfolg')).toMatchObject({ titel: 'Farbschlag „Mondweiß“', platz: null });
  });
});

describe('Vitrine, Truhe und Ehrenplatz', () => {
  it('ein besonderes Fundstück kommt von selbst in die Vitrine, jedes gibt es nur einmal', () => {
    const r = nimmFundstueckAuf(gestuet(), 'wilddrachenhorn', 'T1');
    expect(r.neu).toBe(true);
    expect(r.zeile).toMatch(/^Neu in der Vitrine: /);
    expect(trophaeenzimmer(r.stand).truhe).toEqual([]);
    const info = trophaeenzimmer(r.stand).vitrine.stuecke[0]!;
    expect(info).toMatchObject({ schluessel: 'fundstueck:wilddrachenhorn', ort: { ort: 'vitrine', lage: { spalte: 0, zeile: 0 } } });
    expect(info).toMatchObject({ groesse: SELTENHEIT[BESONDERE_FUNDSTUECKE.wilddrachenhorn.seltenheit].groesse });
    if (info.art === 'fundstueck') expect(info.fundstueck).toMatchObject({ drachenId: 'T1', drache: 'Funkel vom Hof', woche: 30 });
    expect(nimmFundstueckAuf(r.stand, 'wilddrachenhorn', 'T2').neu).toBe(false);
  });

  it('neue Fundstücke füllen nur freie Plätze: Eingeräumtes bleibt stehen, Herausgenommenes draußen, der Rest liegt in der Truhe', () => {
    const vitrinenIds = (Object.keys(BESONDERE_FUNDSTUECKE) as FundstueckId[]).filter((id) => !(BESONDERE_FUNDSTUECKE[id] as FundstueckDef).bannstueck);
    // selbst umgestellt: das Horn steht rechts, der nächste Fund kommt daneben
    let s = stelleAuf(nimmFundstueckAuf(gestuet(), 'wilddrachenhorn', 'T1').stand, horn, { ort: 'vitrine', lage: { spalte: 1, zeile: 0 } });
    for (const id of vitrinenIds) s = nimmFundstueckAuf(tiefFrieren(s), id, 'T1').stand;
    const z = trophaeenzimmer(s);
    expect(z.vitrine.stuecke.find((x) => x.schluessel === 'fundstueck:wilddrachenhorn')?.ort).toEqual({ ort: 'vitrine', lage: { spalte: 1, zeile: 0 } });
    expect(z.vitrine.stuecke.length).toBeGreaterThan(1);
    expect(z.truhe.length).toBeGreaterThan(0);
    expect(z.vitrine.stuecke.length + z.truhe.length).toBe(vitrinenIds.length);
    // in die Truhe gelegt bleibt in der Truhe, auch wenn danach ein anderes Stück kommt
    const weg = legeInsLager(nimmFundstueckAuf(gestuet(), 'wilddrachenhorn', 'T1').stand, horn);
    const danach = trophaeenzimmer(nimmFundstueckAuf(weg, 'kompass', 'T1').stand);
    expect(danach.truhe.map((x) => x.schluessel)).toEqual(['fundstueck:wilddrachenhorn']);
    expect(danach.vitrine.stuecke.map((x) => x.schluessel)).toEqual(['fundstueck:kompass']);
  });

  it('ein Bannstück bleibt der Vitrine fern: Es steht auf seinem Sockel in der Halle des Wächters', () => {
    const r = nimmFundstueckAuf(gestuet(), 'bannstueckGlocke', 'T1');
    expect(r.zeile).toMatch(/liegt in der Truhe/);
    expect(trophaeenzimmer(r.stand).vitrine.stuecke).toEqual([]);
  });

  it('in die Vitrine, nicht in den Pokalschrank; ein Ehrenplatz für genau ein Stück; ins Lager zurück', () => {
    let s = mitErgebnissen(nimmFundstueckAuf(gestuet(), 'wilddrachenhorn', 'T1').stand, ergebnis('dorf', 'schau', 1, 1));
    s = tiefFrieren(s);
    expect(pruefeAufstellen(s, horn, { ort: 'pokalschrank', lage: { spalte: 0, zeile: 0 } })).toBe(GRUND.falscherOrt);
    expect(pruefeAufstellen(s, horn, { ort: 'vitrine', lage: { spalte: 3, zeile: 0 } })).toBe(GRUND.ausserhalb);
    const v = stelleAuf(s, horn, { ort: 'vitrine', lage: { spalte: 1, zeile: 0 } });
    expect(trophaeenzimmer(v).vitrine.stuecke[0]?.ort).toEqual({ ort: 'vitrine', lage: { spalte: 1, zeile: 0 } });
    // ein Fundstück auf dem Ehrenplatz lässt den Pokalschrank automatisch
    const e = stelleAuf(v, horn, { ort: 'ehrenplatz', platz: 0 });
    expect(trophaeenzimmer(e).ehrenplaetze[0]?.schluessel).toBe('fundstueck:wilddrachenhorn');
    expect(trophaeenzimmer(e).vitrine.stuecke).toEqual([]);
    expect(trophaeenzimmer(e).pokalschrank.automatisch).toBe(true);
    const pokal = trophaee('stapel:dorf:schau:1');
    expect(pruefeAufstellen(e, pokal, { ort: 'ehrenplatz', platz: 0 })).toBe(GRUND.ehrenplatzBelegt);
    expect(moeglicheEhrenplaetze(e, pokal)).toEqual([]);
    expect(moeglicheEhrenplaetze(e, horn)).toEqual([0]);
    const l = legeInsLager(e, horn);
    expect(trophaeenzimmer(l).ehrenplaetze).toEqual([null]);
    // eine Trophäe auf dem Ehrenplatz steht nicht zugleich im Schrank
    const p = stelleAuf(l, pokal, { ort: 'ehrenplatz', platz: 0 });
    expect(trophaeenzimmer(p).pokalschrank.stuecke).toEqual([]);
    expect(trophaeenzimmer(p).ehrenplaetze[0]?.schluessel).toBe('trophaee:stapel:dorf:schau:1');
  });

  it('wächst das Kontor, bleibt alles stehen und es wird mehr Platz; passt eine Stelle nicht mehr, liegt das Stück in der Truhe', () => {
    let s = nimmFundstueckAuf(gestuet(), 'wilddrachenhorn', 'T1').stand;
    s = stelleAuf(s, horn, { ort: 'vitrine', lage: { spalte: 2, zeile: 0 } });
    const vorher = moeglicheLagen(s, horn, 'vitrine').length;
    const gross = { ...s, gebaeude: { ...s.gebaeude, kontor: 3 } };
    expect(trophaeenzimmer(gross).vitrine.stuecke[0]?.ort).toEqual({ ort: 'vitrine', lage: { spalte: 2, zeile: 0 } });
    expect(moeglicheLagen(gross, horn, 'vitrine').length).toBeGreaterThan(vorher);
    expect(trophaeenzimmer(gross).rahmen.length).toBeGreaterThan(trophaeenzimmer(s).rahmen.length);
    // Eine Stufe kann nicht sinken; gespeicherte Stellen außerhalb des Rasters zählen trotzdem nicht.
    const weit = stelleAuf(gross, horn, { ort: 'vitrine', lage: { spalte: 4, zeile: 2 } });
    const klein = { ...weit, gebaeude: { ...weit.gebaeude, kontor: 1 } };
    expect(trophaeenzimmer(klein).truhe.map((x) => x.schluessel)).toEqual(['fundstueck:wilddrachenhorn']);
    expect(trophaeenzimmer(deserialisiere(serialisiere(weit))).vitrine.stuecke).toHaveLength(1);
  });
});

describe('Erinnerungswand und Schubladenschrank', () => {
  function mitErinnerungen(): Spielstand {
    let s = gestuet();
    s = aendereDrache(s, 'T1', {
      bindungsmomente: [{ stufe: 'verbunden', woche: 12, briefId: null }],
      lebensbuch: [{ woche: 14, art: 'ausflug', text: 'Ausflug an den Bergsee: Am Geröllhang.', bezug: 'bergsee-kristall' }],
    });
    s = mitErgebnissen(s, ergebnis('dorf', 'schau', 2, 2), ergebnis('dorf', 'schau', 1, 5), ergebnis('dorf', 'rennen', 1, 7),
      ergebnis('dorf', 'rennen', 1, 8, 'T2'), ergebnis('dorf', 'rennen', 1, 9));
    s = schreibeBrief(s, { art: 'halterbrief', absender: 'Halterin', betreff: 'Danke!', text: 'Danke.' });
    return { ...s, woche: 30 };
  }

  it('erlebt ein Drache dieselbe Szene zweimal in einer Woche, ist es eine Erinnerung', () => {
    const s = mitErinnerungen();
    const buch = s.drachen['T1']!.lebensbuch;
    const schluessel = erinnerungen(aendereDrache(s, 'T1', { lebensbuch: [...buch, ...buch] })).map((e) => e.schluessel);
    expect(new Set(schluessel).size).toBe(schluessel.length);
    expect(schluessel).toContain('moment:ausflug:T1:14:bergsee-kristall');
  });

  it('alle sechs Arten liegen im Schubladenschrank, bis der Spieler aufhängt; das Spiel hängt nichts von selbst auf', () => {
    const s = mitErinnerungen();
    const liste = erinnerungen(s);
    expect(new Set(liste.map((e) => e.art))).toEqual(new Set(['bildnis', 'moment', 'schleife', 'brief', 'jahresbild']));
    expect(liste.every((e) => e.platz === null)).toBe(true);
    expect(trophaeenzimmer(s).rahmen.every((r) => r === null)).toBe(true);
    expect(liste.filter((e) => e.art === 'bildnis').map((e) => e.titel)).toEqual(['Funkel vom Hof', 'Glut vom Hof']);
    expect(liste.filter((e) => e.art === 'moment').map((e) => e.titel)).toEqual(['Funkel: Verbunden', 'Bergsee: Am Geröllhang']);
    // erste Schleifen: des Gestüts (und von Funkel, in der Schau), im Rennen, von Glut
    expect(liste.filter((e) => e.art === 'schleife').map((e) => e.anlaesse)).toEqual([['gestuet', 'drache', 'disziplin'], ['disziplin'], ['drache']]);
    // Jahresbild nach der Ehrung des ersten Jahres
    expect(liste.filter((e) => e.art === 'jahresbild').map((e) => e.erinnerung)).toEqual([{ art: 'jahresbild', jahr: 1 }]);
  });

  it('aufhängen, umhängen, abnehmen – mit Sperrgründen', () => {
    const s = tiefFrieren(mitErinnerungen());
    const bild = { art: 'bildnis', drachenId: 'T1' } as const;
    const jahr = { art: 'jahresbild', jahr: 1 } as const;
    expect(pruefeAufhaengen(s, bild, 99)).toBe(GRUND.rahmenFehlt);
    expect(pruefeAufhaengen(s, { art: 'bildnis', drachenId: 'X' }, 0)).toBe(GRUND.erinnerungFehlt);
    expect(pruefeAufhaengen(s, { art: 'jahresbild', jahr: 5 }, 0)).toBe(GRUND.erinnerungFehlt);
    const a = haengeAuf(s, bild, 0);
    expect(pruefeAufhaengen(a, jahr, 0)).toBe(GRUND.rahmenBelegt);
    const b = haengeAuf(a, bild, 2);
    expect(trophaeenzimmer(b).rahmen.map((r) => r?.schluessel ?? null)).toEqual([null, null, 'bildnis:T1', null]);
    expect(pruefeAbnehmen(b, 0)).toBe(GRUND.rahmenLeer);
    const c = nimmAb(b, 2);
    expect(erinnerungen(c).find((e) => e.schluessel === 'bildnis:T1')?.platz).toBeNull();
  });

  it('jede Erinnerung hat ihren Text aus den Daten, auf die sie zeigt; der Bindungsmoment auch ohne seinen Brief', () => {
    const s = mitErinnerungen();
    const text = (k: string) => erinnerungen(s).find((e) => e.schluessel === k)?.text;
    const moment = text('moment:bindung:T1:verbunden');
    expect(moment).toContain('Funkel');
    // derselbe Text wie im Brief, den der Wochenlauf schreibt
    const { stand: mitBrief } = schreibeBindungsmomente(s);
    const brief = mitBrief.post.find((b) => b.art === 'bindungsmoment')!;
    expect(brief.text).toBe(moment);
    // fällt der Brief aus dem Poststapel, bleibt der Text
    const ohneBrief: Spielstand = { ...mitBrief, post: mitBrief.post.filter((b) => b.id !== brief.id) };
    expect(erinnerungen(haengeAuf(ohneBrief, { art: 'moment', herkunft: 'bindung', drachenId: 'T1', stufe: 'verbunden' }, 0))
      .find((e) => e.platz === 0)?.text).toBe(moment);
    expect(text('moment:ausflug:T1:14:bergsee-kristall')).toBe('Ausflug an den Bergsee: Am Geröllhang.');
    expect(erinnerungen(s).find((e) => e.art === 'brief')?.text).toBe('Liebe Freunde vom Aschenhorst,\n\nDanke.');
    expect(erinnerungen(s).find((e) => e.art === 'schleife')?.text).toBe('Erster Sieg des Gestüts. Erster Sieg von Funkel. Erster Sieg Schau.');
    expect(text('bildnis:T1')).toBeNull();
  });

  it('Briefe: aufgehängt bleiben sie aufbewahrt und fallen nicht aus dem Poststapel; freigeben geht, wenn sie nicht hängen', () => {
    let s = mitErinnerungen();
    const brief = erinnerungen(s).find((e) => e.art === 'brief')!.erinnerung;
    if (brief.art !== 'brief') throw new Error();
    s = haengeAuf(s, brief, 1);
    s = nimmAb(s, 1);
    expect(pruefeBriefFreigabe(s, 'B999')).toBe(GRUND.briefNichtAufbewahrt);
    for (let i = 0; i < POST_MAX + 5; i++) {
      s = schreibeBrief({ ...s, woche: 31 + i }, { art: 'zeitraum', absender: 'Jost', betreff: 'Bericht', text: '– ruhig' });
      s = { ...s, post: s.post.map((b) => ({ ...b, gelesen: true })) };
    }
    expect(s.post.some((b) => b.id === brief.briefId)).toBe(true);
    expect(erinnerungen(s).some((e) => e.schluessel === `brief:${brief.briefId}`)).toBe(true);
    expect(gibBriefFrei(s, brief.briefId).trophaeenzimmer.briefe).toEqual([]);
  });

  it('der Schubladenschrank nimmt höchstens so viele Briefe auf wie vorgesehen', () => {
    let s = gestuet();
    for (let i = 0; i <= ERINNERUNGSWAND.briefeHoechstens; i++) {
      s = schreibeBrief({ ...s, woche: 40 + i }, { art: 'halterbrief', absender: 'Halter', betreff: `Brief ${i}`, text: 'Danke.' });
    }
    const briefe = s.post.filter((b: Brief) => b.art === 'halterbrief');
    for (const b of briefe.slice(0, ERINNERUNGSWAND.briefeHoechstens)) s = nimmAb(haengeAuf(s, { art: 'brief', briefId: b.id }, 0), 0);
    expect(pruefeAufhaengen(s, { art: 'brief', briefId: briefe.at(-1)!.id }, 0)).toBe(GRUND.schubladeVoll);
    // ein schon aufbewahrter Brief geht weiter
    expect(pruefeAufhaengen(s, { art: 'brief', briefId: briefe[0]!.id }, 0)).toBeNull();
  });

  it('Gemälde der Malerin (vorbereitet): nur für Bildnis und Moment', () => {
    const s = mitErinnerungen();
    const g = setzeGemaelde(s, { art: 'bildnis', drachenId: 'T1' }, true);
    expect(erinnerungen(g).find((e) => e.schluessel === 'bildnis:T1')?.gemalt).toBe(true);
    expect(erinnerungen(setzeGemaelde(g, { art: 'bildnis', drachenId: 'T1' }, false)).find((e) => e.schluessel === 'bildnis:T1')?.gemalt).toBe(false);
    expect(pruefeGemaelde(s, { art: 'jahresbild', jahr: 1 })).toBe(GRUND.nichtMalbar);
  });

  it('groessteErfolge: wählt bis zu drei Siege des Drachen – Meisterschaft vor höherer Liga vor jüngerem Sieg', () => {
    const dorfAlt = ergebnis('dorf', 'schau', 1, 2, 'T1');
    const dorfNeu = ergebnis('dorf', 'rennen', 1, 20, 'T1');
    const reg = ergebnis('regional', 'schau', 1, 8, 'T1');
    const koenig = ergebnis('koeniglich', 'rennen', 1, 6, 'T1');
    const meisterDorf = ergebnis('dorf', 'zielschiessen', 1, 4, 'T1', true);
    const zweiter = ergebnis('koeniglich', 'schau', 2, 22, 'T1', true);
    const anderer = ergebnis('koeniglich', 'schau', 1, 25, 'T2', true);
    const s = mitErgebnissen(gestuet(), dorfAlt, dorfNeu, reg, koenig, meisterDorf, zweiter, anderer);
    expect(groessteErfolge(s, 'T1').map((p) => p.veranstaltungId)).toEqual([
      meisterDorf.veranstaltungId, koenig.veranstaltungId, reg.veranstaltungId,
    ]);
    expect(groessteErfolge(s, 'T1', 5).map((p) => p.veranstaltungId)).toEqual([
      meisterDorf.veranstaltungId, koenig.veranstaltungId, reg.veranstaltungId, dorfNeu.veranstaltungId, dorfAlt.veranstaltungId,
    ]);
    expect(groessteErfolge(s, 'T2').map((p) => p.veranstaltungId)).toEqual([anderer.veranstaltungId]);
  });
});

describe('Gedenktafeln', () => {
  it('ein aufgehängtes Bildnis wird beim Abschied zur Gedenktafel und bleibt es nach dem Abnehmen', () => {
    let s = haengeAuf(gestuet(), { art: 'bildnis', drachenId: 'T1' }, 0);
    s = verabschiede(s, 'T1').stand;
    const r = gedenktafelBeimAbschied(s, 'T1');
    expect(r.ereignisse[0]?.text).toMatch(/Gedenktafel/);
    const tafel = () => erinnerungen(t).find((e) => e.schluessel === 'bildnis:T1');
    let t = r.stand;
    expect(tafel()).toMatchObject({ gedenktafel: true, artName: 'Gedenktafel', platz: 0 });
    t = nimmAb(t, 0);
    expect(tafel()).toMatchObject({ gedenktafel: true, platz: null });
  });

  it('mit Meister- oder Championtitel entsteht sie von selbst, sonst widmet der Spieler sie', () => {
    let s = mitErgebnissen(gestuet(), ergebnis('dorf', 'schau', 1, 2, 'T1', true));
    s = verabschiede(verabschiede(s, 'T1').stand, 'T2').stand;
    expect(gedenktafelBeimAbschied(s, 'T1').ereignisse[0]?.text).toBe('Für Funkel liegt eine Gedenktafel im Trophäenzimmer bereit.');
    expect(gedenktafelBeimAbschied(s, 'T2').ereignisse).toEqual([]);
    expect(erinnerungen(s).filter((e) => e.gedenktafel).map((e) => e.drachenId)).toEqual(['T1']);
    expect(pruefeWidmung(s, 'T1')).toBe(GRUND.tafelDa);
    expect(pruefeWidmung(gestuet(), 'T1')).toBe(GRUND.keinAbschied);
    const w = widmeGedenktafel(s, 'T2');
    expect(erinnerungen(w).filter((e) => e.gedenktafel).map((e) => e.drachenId)).toEqual(['T1', 'T2']);
  });

  it('im Wochenlauf: der Abschied eines Meisters meldet seine Gedenktafel', () => {
    let s = mitErgebnissen(gestuet(), ergebnis('dorf', 'schau', 1, 2, 'T1', true));
    const d = s.drachen['T1']!;
    s = aendereDrache(s, 'T1', { geschluepft: s.woche - lebensendeAlter(d) });
    const r = beendeWoche(s);
    expect(r.stand.drachen['T1']!.status).toBe('verabschiedet');
    expect(r.bericht.ereignisse.some((e) => e.text === 'Für Funkel liegt eine Gedenktafel im Trophäenzimmer bereit.')).toBe(true);
  });
});

describe('Wandstücke', () => {
  it('die Urkunde des ersten Meistertitels hängt ab dessen Woche und liefert Angaben für die Großansicht', () => {
    expect(wandstuecke(gestuet()).find((w) => w.id === 'meisterurkunde')?.seit).toBeNull();
    expect(meisterurkundeVon(gestuet())).toBeNull();
    const s = mitErgebnissen(gestuet(), ergebnis('dorf', 'schau', 1, 12, 'T1', true), ergebnis('dorf', 'rennen', 1, 7, 'T2', true));
    expect(wandstuecke(s).find((w) => w.id === 'meisterurkunde')?.seit).toBe(7);
    const u = meisterurkundeVon(s);
    expect(u).not.toBeNull();
    expect(u?.woche).toBe(7);
    expect(u?.drache).toBe(s.drachen['T2']!.name);
    expect(u?.titel).toBe('Dorfmeister im Rennen');
    expect(u?.gestuet).toBe(s.gestuet.name);
  });

  const seit = (s: Spielstand, id: WandstueckId) => wandstuecke(s).find((w) => w.id === id)?.seit;

  it('Schild und Schwert: der erste gewonnene Kampf, auch ein gewonnener Turnierkampf; andere Disziplinen zählen nicht', () => {
    const s0 = mitErgebnissen(gestuet(), ergebnis('dorf', 'schau', 1, 5));
    expect(seit(s0, 'schildUndSchwert')).toBeNull();
    const kampf = (woche: number, ausgang: Ligaausgang): StartErgebnis => ({
      ...ergebnis('dorf', 'kampf', 1, woche), platz: undefined as unknown as number, teilnehmer: 2,
      ligakampf: { gegner: { rivale: 'kaltfurt', name: 'Frost', art: 'glutdrache', aushaengeschild: false }, ausgang },
    });
    const s1 = mitErgebnissen(s0, kampf(8, 'niederlage'), kampf(9, 'unentschieden'));
    expect(seit(s1, 'schildUndSchwert')).toBeNull();
    const s2 = mitErgebnissen(s1, kampf(14, 'sieg'));
    expect(seit(s2, 'schildUndSchwert')).toBe(14);
    const teilnehmer = [0, 1].map((i) => ({ setzplatz: i + 1, name: `K${i}`, art: 'glutdrache' as const, gestuet: 'x', ...(i === 1 ? { eigen: true as const } : {}) }));
    const turnier = (sieger: 0 | 1): StartErgebnis => ({
      ...ergebnis('dorf', 'kampf', 4, 11), meisterschaft: true,
      turnier: { teilnehmer: teilnehmer as never, spiele: [{ runde: 'viertelfinale', paarung: 0, teilnehmer: [0, 1], sieger, lp: [0, 1], lpMax: [5, 5], dauer: 30 }] },
    });
    expect(seit(mitErgebnissen(s2, turnier(0)), 'schildUndSchwert')).toBe(14);
    const w = wandstuecke(mitErgebnissen(s2, turnier(1))).find((x) => x.id === 'schildUndSchwert');
    expect(w?.seit).toBe(11);
    expect(w?.anlass).toContain(s2.drachen['T1']!.name);
  });

  it('Urkunde für hohe Standardtreue: erster im Gestüt geschlüpfter Drache über der Schwelle, sobald er erwachsen ist', () => {
    const ab = WANDSTUECKE.standardtreue.bedingung.ab;
    const ideal = Object.fromEntries(Object.entries(IDEALSTANDARD.glutdrache.ideal).map(([l, a]) => [l, [a, a]]));
    let s = gestuet();
    const r = fuegeTierHinzu(s, { geschlecht: 'weiblich', genotypen: ideal });
    s = { ...r.stand, woche: 100 };
    const d = s.drachen[r.id]!;
    const treue = standardtreue(phaenotypVon(d).aussehen, 'glutdrache');
    expect(treue).toBeGreaterThanOrEqual(ab);
    // Die beiden Wildtiere T1/T2 liegen weit darunter (Gründerniveau).
    for (const id of ['T1', 'T2']) expect(standardtreue(phaenotypVon(s.drachen[id]!).aussehen, 'glutdrache')).toBeLessThan(ab);
    const geschluepft = 60;
    s = aendereDrache(s, r.id, { geschluepft });
    expect(seit(s, 'standardtreue')).toBe(geschluepft + AUFZUCHT.reifeWochen);
    expect(seit({ ...s, woche: geschluepft + AUFZUCHT.reifeWochen - 1 }, 'standardtreue')).toBeNull();
    // Gründer, Zukäufe und beim Halter Geschlüpfte zählen nicht.
    expect(seit(aendereDrache(s, r.id, { herkunft: 'start' }), 'standardtreue')).toBeNull();
    expect(seit(aendereDrache(s, r.id, { herkunft: 'markt' }), 'standardtreue')).toBeNull();
    expect(seit(aendereDrache(s, r.id, { status: 'halter', beiHalter: { id: 'birkengrund', seit: 70, weg: 'ei' } as never }), 'standardtreue')).toBeNull();
  });
});

describe('Zuchterfolg „Ahnentafel der Gründertiere“', () => {
  it('kommt mit dem ersten im Gestüt geschlüpften Enkel eines Gründertiers in den Schubladenschrank', () => {
    let s = gestuet();
    s = aendereDrache(s, 'T1', { herkunft: 'start' });
    s = aendereDrache(s, 'T2', { herkunft: 'start' });
    const ahnen = (x: Spielstand) => erinnerungen(x).filter((e) => e.schluessel === 'zuchterfolg:ahnentafel');
    const kind = fuegeTierHinzu(s, { geschlecht: 'weiblich', mutter: 'T1', vater: 'T2', aenderung: { geschluepft: 40 } });
    s = kind.stand;
    expect(ahnen(s)).toEqual([]);
    const fremd = fuegeTierHinzu(s, { geschlecht: 'maennlich', aenderung: { herkunft: 'markt' } });
    s = fremd.stand;
    const enkel = fuegeTierHinzu(s, { geschlecht: 'weiblich', mutter: kind.id, vater: fremd.id, aenderung: { geschluepft: 80 } });
    const frueher = fuegeTierHinzu(enkel.stand, { geschlecht: 'maennlich', mutter: kind.id, vater: fremd.id, aenderung: { geschluepft: 75 } });
    s = frueher.stand;
    const a = ahnen(s);
    expect(a).toHaveLength(1);
    expect(a[0]).toMatchObject({ art: 'zuchterfolg', artName: 'Zuchterfolg', titel: 'Ahnentafel der Gründertiere', woche: 75, drachenId: frueher.id, platz: null });
    // Das Kind eines Zukaufs ist kein Enkel der Gründer; ein beim Halter geschlüpfter Enkel zählt nicht.
    expect(ahnen(aendereDrache(s, kind.id, { herkunft: 'markt' }))).toEqual([]);
    const s2 = aendereDrache(aendereDrache(s, frueher.id, { beiHalter: { id: 'birkengrund', seit: 75, weg: 'ei' } as never }), enkel.id, { beiHalter: { id: 'birkengrund', seit: 80, weg: 'ei' } as never });
    expect(ahnen(s2)).toEqual([]);
    // aufhängen und wieder laden
    const h = haengeAuf(s, a[0]!.erinnerung, 0);
    expect(erinnerungen(deserialisiere(serialisiere(h))).find((e) => e.schluessel === 'zuchterfolg:ahnentafel')?.platz).toBe(0);
  });
});

describe('Ehrenplätze (ADR 0026)', () => {
  const mitStufe = (s: Spielstand, kontor: number): Spielstand => ({ ...s, gebaeude: { ...s.gebaeude, kontor } });
  const grosseUndKleine = () => mitErgebnissen(
    nimmFundstueckAuf(gestuet(), 'wilddrachenhorn', 'T1').stand,
    ergebnis('dorf', 'schau', 1, 1), ergebnis('koeniglich', 'schau', 1, 5, 'T2'), ergebnis('regional', 'zielschiessen', 1, 7, 'T2', true),
  );

  it('ihre Zahl wächst mit der Kontor-Stufe; auf jedem steht jedes Stück, auch ein kleines', () => {
    const s = grosseUndKleine();
    expect(TROPHAEENZIMMER_STUFEN.map((m) => m.ehrenplaetze)).toEqual([...TROPHAEENZIMMER_STUFEN.map((m) => m.ehrenplaetze)].sort((a, b) => a - b));
    TROPHAEENZIMMER_STUFEN.forEach((m, i) => expect(trophaeenzimmer(mitStufe(s, i + 1)).ehrenplaetze).toHaveLength(m.ehrenplaetze));
    const drei = mitStufe(s, 3);
    const klein = trophaee('stapel:dorf:schau:1');
    const letzter = TROPHAEENZIMMER_STUFEN[2]!.ehrenplaetze - 1;
    const t = stelleAuf(stelleAuf(drei, klein, { ort: 'ehrenplatz', platz: letzter }), horn, { ort: 'ehrenplatz', platz: letzter - 1 });
    const z = trophaeenzimmer(t);
    expect(z.ehrenplaetze[letzter]?.schluessel).toBe('trophaee:stapel:dorf:schau:1');
    expect(z.ehrenplaetze[letzter - 1]?.schluessel).toBe('fundstueck:wilddrachenhorn');
    // umstellen von einem Ehrenplatz auf einen anderen (Platz 0 hatte die Automatik belegt; jetzt ist es eigene Wahl)
    const u = stelleAuf(legeInsLager(t, z.ehrenplaetze[0]!.stueck), klein, { ort: 'ehrenplatz', platz: 0 });
    expect(ort(u, klein)).toEqual({ ort: 'ehrenplatz', platz: 0 });
    expect(trophaeenzimmer(u).ehrenplaetze[letzter]).toBeNull();
  });

  it('automatisch: große Trophäen auf die freien Ehrenplätze; ein Fundstück dort lässt es automatisch, gespeichert wird nur das Fundstück', () => {
    const s = mitStufe(grosseUndKleine(), 2);
    const z = trophaeenzimmer(s);
    expect(z.ehrenplaetze.every((x) => x?.nurOben)).toBe(true);
    const e = stelleAuf(s, horn, { ort: 'ehrenplatz', platz: 1 });
    expect(trophaeenzimmer(e).pokalschrank.automatisch).toBe(true);
    expect(e.trophaeenzimmer.ehrenplaetze).toEqual([{ platz: 1, stueck: horn }]);
    // die verdrängte große Trophäe steht jetzt im obersten Fach
    const verdraengt = z.ehrenplaetze[1]!;
    expect(ort(e, verdraengt.stueck)).toMatchObject({ ort: 'pokalschrank', lage: { zeile: 0 } });
    // die erste eigene Handlung an einer Trophäe macht alles zur eigenen Wahl, auch die Ehrenplätze
    const k = legeInsLager(e, trophaee('stapel:dorf:schau:1'));
    expect(k.trophaeenzimmer.ehrenplaetze).toHaveLength(2);
    expect(trophaeenzimmer(k).ehrenplaetze).toEqual(trophaeenzimmer(e).ehrenplaetze);
    // von selbst einräumen: Trophäen verlassen die Ehrenplätze, das Fundstück bleibt
    const a = raeumePokalschrankAutomatisch(k);
    expect(a.trophaeenzimmer.ehrenplaetze).toEqual([{ platz: 1, stueck: horn }]);
    expect(trophaeenzimmer(a).ehrenplaetze[0]?.nurOben).toBe(true);
  });

  it('Stufe 3 hat acht Rahmen: ein Bild im neunten Rahmen eines alten Stands liegt im Schubladenschrank', () => {
    const s = mitStufe(gestuet(), 3);
    const bildnis = erinnerungen(s).find((e) => e.art === 'bildnis')!;
    const alt: Spielstand = { ...s, trophaeenzimmer: { ...s.trophaeenzimmer ?? trophaeenzimmerLeer(), rahmen: [{ platz: 8, erinnerung: bildnis.erinnerung }] } };
    expect(trophaeenzimmer(alt).rahmen).toHaveLength(8);
    expect(trophaeenzimmer(alt).schubladenschrank.some((e) => e.schluessel === bildnis.schluessel)).toBe(true);
  });
});

describe('Wandplätze (Entscheidung 2026-11-25)', () => {
  const mitStufe = (s: Spielstand, kontor: number): Spielstand => ({ ...s, gebaeude: { ...s.gebaeude, kontor } });

  it('Zahl der Wandplätze wächst mit der Kontor-Stufe (2 / 3 / 5); Horn, Rosette und Ehrenteller passen auch an die Wand, Pokale nicht', () => {
    expect(TROPHAEENZIMMER_STUFEN.map((m) => m.wandplaetze)).toEqual([2, 3, 5]);
    expect(BESONDERE_FUNDSTUECKE.wilddrachenhorn.wand).toBe('auch');
    expect(TROPHAEEN_FORM.rosette.wand).toBe('auch');
    expect(TROPHAEEN_FORM.ehrenteller.wand).toBe('auch');
    expect(TROPHAEEN_FORM.pokal.wand).toBe('nein');
    expect(darfAnOrt({ art: 'fundstueck', wand: 'nur' }, 'wandplatz')).toBe(true);
    expect(darfAnOrt({ art: 'fundstueck', wand: 'nur' }, 'ehrenplatz')).toBe(false);
    expect(darfAnOrt({ art: 'fundstueck', wand: 'nur' }, 'vitrine')).toBe(false);
    expect(darfAnOrt({ art: 'trophaee', wand: 'nur' }, 'pokalschrank')).toBe(false);
    expect(darfAnOrt({ art: 'trophaee', wand: 'auch' }, 'wandplatz')).toBe(true);

    let s = nimmFundstueckAuf(gestuet(), 'wilddrachenhorn', 'T1').stand;
    s = mitErgebnissen(s, ergebnis('dorf', 'schau', 1, 1), ergebnis('dorf', 'schau', 2, 2));
    s = {
      ...s,
      wettbewerb: {
        ...s.wettbewerb,
        ehrungen: [{ jahr: 1, liga: 'regional', disziplin: 'schau', rang: 1, punkte: 100, preisgeld: 0, ruf: 0 }],
      },
    };
    for (let stufe = 1; stufe <= TROPHAEENZIMMER_STUFEN.length; stufe++) {
      expect(trophaeenzimmer(mitStufe(s, stufe)).wandplaetze).toHaveLength(TROPHAEENZIMMER_STUFEN[stufe - 1]!.wandplaetze);
    }

    const drei = mitStufe(s, 3);
    const rosette = trophaee('stapel:dorf:schau:2');
    const teller = trophaee('ehrung:1:regional:schau');
    const pokal = trophaee('stapel:dorf:schau:1');

    expect(pruefeAufstellen(drei, horn, { ort: 'wandplatz', platz: 0 })).toBeNull();
    expect(pruefeAufstellen(drei, rosette, { ort: 'wandplatz', platz: 1 })).toBeNull();
    expect(pruefeAufstellen(drei, teller, { ort: 'wandplatz', platz: 4 })).toBeNull();
    expect(pruefeAufstellen(drei, pokal, { ort: 'wandplatz', platz: 0 })).toBe(GRUND.nichtFuerWand);
    expect(moeglicheWandplaetze(drei, pokal)).toEqual([]);
    expect(pruefeAufstellen(drei, horn, { ort: 'wandplatz', platz: 99 })).toBe(GRUND.wandplatzFehlt);

    const t = stelleAuf(stelleAuf(drei, horn, { ort: 'wandplatz', platz: 0 }), rosette, { ort: 'wandplatz', platz: 4 });
    expect(ort(t, horn)).toEqual({ ort: 'wandplatz', platz: 0 });
    expect(ort(t, rosette)).toEqual({ ort: 'wandplatz', platz: 4 });
    expect(pruefeAufstellen(t, teller, { ort: 'wandplatz', platz: 0 })).toBe(GRUND.wandplatzBelegt);
    expect(moeglicheWandplaetze(t, teller)).toEqual([1, 2, 3]);

    // Die Automatik räumt Pokalschrank/Ehrenplätze auf Wunsch um, belässt aber Stücke auf den Wandplätzen
    const auto = raeumePokalschrankAutomatisch(legeInsLager(t, pokal));
    expect(auto.trophaeenzimmer.wandplaetze).toEqual([
      { platz: 0, stueck: horn },
      { platz: 4, stueck: rosette },
    ]);

    // Übersteht Speichern und Laden
    const geladen = deserialisiere(serialisiere(t));
    expect(trophaeenzimmer(geladen)).toEqual(trophaeenzimmer(t));
    expect(ort(geladen, horn)).toEqual({ ort: 'wandplatz', platz: 0 });
  });
});

describe('Ein gespielter Stand (version-7.json)', () => {
  const v7 = () => deserialisiere(process.getBuiltinModule('node:fs').readFileSync(`${STAENDE}version-7.json`, 'utf8'));

  it('ohne eigene Einrichtung: alles Errungene steht automatisch im Schrank, auf dem Ehrenplatz oder liegt im Lager', () => {
    const s = v7();
    const z = trophaeenzimmer(s);
    expect(z.pokalschrank.automatisch).toBe(true);
    expect(z.pokalschrank.stuecke.length).toBeGreaterThan(0);
    const podeste = z.ehrenplaetze.filter((x) => x !== null).length;
    expect(z.pokalschrank.stuecke.length + z.truhe.filter((x) => x.art === 'trophaee').length + podeste).toBe(trophaeen(s).length);
    // Fundstücke stellt das Spiel beim Finden selbst in die Vitrine
    expect(z.vitrine.stuecke.map((x) => x.art)).toEqual(s.trophaeenzimmer.vitrine.map(() => 'fundstueck'));
    const arten = new Set(z.schubladenschrank.map((e) => e.art));
    for (const a of ['bildnis', 'moment', 'schleife', 'jahresbild'] as const) expect(arten.has(a), a).toBe(true);
    expect(z.schubladenschrank.filter((e) => e.art === 'jahresbild')).toHaveLength(Math.floor((s.woche - 23) / 24) + 1);
  });

  it('eine eigene Einrichtung übersteht Speichern und Laden', () => {
    let s = v7();
    const erstes = trophaeenzimmer(s).pokalschrank.stuecke[0]!;
    s = legeInsLager(s, erstes.stueck);
    s = haengeAuf(s, erinnerungen(s).find((e) => e.art === 'moment')!.erinnerung, 0);
    const geladen = deserialisiere(serialisiere(s));
    expect(trophaeenzimmer(geladen)).toEqual(trophaeenzimmer(s));
    expect(ort(geladen, erstes.stueck)).toBeNull();
  });
});

describe('Karte im Kontor', () => {
  it('füllt sich mit dem Erlebten: unbekannt, besucht, abgeschlossen (Schatz gehoben)', () => {
    const s = leeresGestuet();
    expect(new Set(Object.values(karte(s)).map((o) => o.zustand))).toEqual(new Set(['unbekannt']));
    const erlebt = { anzahl: 1, ersteWoche: 3, ersterDrache: 'T1', gewaehlt: [0] };
    const t: Spielstand = {
      ...s,
      ausfluege: {
        ...s.ausfluege,
        erlebt: { 'bergsee-kristall': erlebt, 'koehlerin-huette': { ...erlebt, abgeschlossen: 3 }, 'koehlerin-meiler': { ...erlebt, abgeschlossen: 4 }, 'koehlerin-kaestchen': { ...erlebt, abgeschlossen: 4 } },
      },
    };
    expect(karte(t)).toMatchObject({
      bergsee: { zustand: 'besucht', gehoben: [] }, wald: { zustand: 'abgeschlossen', gehoben: ['koehlerin'] }, kueste: { zustand: 'unbekannt' },
    });
  });
});

describe('Brief-Schubladenschrank (ADR 0037)', () => {
  it('erlaubt neben Halterbriefen auch Urkunden, Jahresehrungen, Abschiedsbriefe und Rivalenbriefe', () => {
    expect(ERINNERUNGSWUERDIGER_BRIEF.halterbrief).toBe(true);
    expect(ERINNERUNGSWUERDIGER_BRIEF.urkunde).toBe(true);
    expect(ERINNERUNGSWUERDIGER_BRIEF.ehrung).toBe(true);
    expect(ERINNERUNGSWUERDIGER_BRIEF.abschied).toBe(true);
    expect(ERINNERUNGSWUERDIGER_BRIEF.rivale).toBe(true);
    expect(ERINNERUNGSWUERDIGER_BRIEF.zeitraum).toBe(false);
    expect(ERINNERUNGSWUERDIGER_BRIEF.einladung).toBe(false);
  });
});
