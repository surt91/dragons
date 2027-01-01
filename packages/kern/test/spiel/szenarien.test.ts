import { describe, expect, it } from 'vitest';
import {
  type Spielstand, type SzenarioDef, type SzenarioId, type SzenarioZiel, SZENARIEN, SZENARIO_IDS, WOCHEN_JE_JAHR, beendeWoche, deserialisiere, entwurfAussehen,
  entwurfIndividuum, erzeugeZufall, neuesSpiel, pinnwand, pruefeNeuesSpiel, serialisiere, szenarioInfo, trifftAussehen, verpaare, weiter, zielErreicht, ausdruecken,
} from '../../src/index.ts';
import { szenarioImWochenwechsel } from '../../src/spiel/szenario.ts';
import { spieleSzenario } from '../../werkzeuge/szenario-spieler.ts';

const def = (id: SzenarioId): SzenarioDef => SZENARIEN[id];
const start = (id: SzenarioId, seed = def(id).weltsamen): Spielstand => neuesSpiel(seed, { gruender: { weg: 'szenario', szenario: id } });
type Zuchtziel = Extract<SzenarioZiel, { art: 'zucht' }>;
const zuchtSzenarien = SZENARIO_IDS.flatMap((id) => {
  const ziel = def(id).ziel;
  return ziel.art === 'zucht' ? [{ id, ziel }] : [];
});
/** Ein erwachsener, gezüchteter Drache mit dem Aussehen des Ziels: Gründer, reinerbig an jedem Zielgen. */
const REINERBIG = { ALB: ['a', 'a'], HORN: ['geweih', 'geweih'], DORS: ['keine', 'keine'] } as const;
function mitZielDrache(s: Spielstand): Spielstand {
  const d = s.drachen.D1!;
  const genom = entwurfIndividuum({ art: 'funkendrache', geschlecht: d.geschlecht, musterSeed: 1, genotypen: REINERBIG }, d.id).genom;
  return { ...s, drachen: { ...s.drachen, [d.id]: { ...d, genom, herkunft: 'zucht' } } };
}

describe('Szenarien: Katalog', () => {
  it.each(SZENARIO_IDS)('%s: Start wie im Katalog, das Ziel ist zu Beginn offen', (id) => {
    const s = start(id);
    const d = def(id);
    expect(s.gestuet).toMatchObject({ geld: d.geld, ruf: d.ruf });
    expect(s.gebaeude).toMatchObject(d.gebaeude);
    expect(Object.values(s.drachen).map((x) => x.rufname).sort()).toEqual(d.gruender.map((g) => g.name).sort());
    expect(zielErreicht(s, d.ziel)).toBeNull();
    expect(szenarioInfo(s)).toMatchObject({ id, ausgang: null, restWochen: d.jahre * WOCHEN_JE_JAHR });
    expect(s.post[0]!.text).toContain(szenarioInfo(s)!.ziel);
    expect(d.gruender.some((g) => g.geschlecht === 'weiblich') && d.gruender.some((g) => g.geschlecht === 'maennlich')).toBe(true);
  });

  it.each(zuchtSzenarien)('$id: Kein Gründer sieht so aus, doch ihre Nachkommen können es', ({ id, ziel }: { id: SzenarioId; ziel: Zuchtziel }) => {
    const gruender = def(id).gruender;
    for (const g of gruender) for (const w of ziel.wuensche) expect(trifftAussehen(entwurfAussehen(g), w)).toBe(false);
    // Jedes Merkmal für sich taucht schon in der ersten Generation auf: Die Gene sind da und die Frist reicht mehrfach.
    const z = erzeugeZufall(def(id).weltsamen);
    const kinder = gruender.filter((g) => g.geschlecht === 'weiblich').flatMap((m) => gruender.filter((g) => g.geschlecht === 'maennlich').flatMap((v) =>
      Array.from({ length: 60 }, () => ausdruecken(verpaare(entwurfIndividuum(m, 'M').genom, entwurfIndividuum(v, 'V').genom, z).genom).aussehen)));
    for (const w of ziel.wuensche) expect(kinder.some((a) => trifftAussehen(a, w)), JSON.stringify(w)).toBe(true);
  });

  it('nimmt nur bekannte Szenarien und die feste Voreinstellung an', () => {
    expect(pruefeNeuesSpiel(1, { gruender: { weg: 'szenario', szenario: 'gibtsNicht' as SzenarioId } })).not.toBeNull();
    expect(pruefeNeuesSpiel(1, { schwierigkeit: 'sandbox', gruender: { weg: 'szenario', szenario: 'vertrauen' } })).not.toBeNull();
    expect(pruefeNeuesSpiel(1, { schwierigkeit: 'ausgewogen', gruender: { weg: 'szenario', szenario: 'vertrauen' } })).toBeNull();
  });
});

describe('Szenarien: Ausgang', () => {
  it('ein gezüchteter Drache erfüllt das Ziel erst ausgewachsen, ein gekaufter oder ein Gründer nie', () => {
    const s = mitZielDrache(start('weisserHirsch'));
    const ziel = def('weisserHirsch').ziel;
    const mit = (x: Partial<Spielstand['drachen'][string]>): Spielstand => ({ ...s, drachen: { ...s.drachen, D1: { ...s.drachen.D1!, ...x } } });
    expect(zielErreicht(s, ziel)).toBe('D1');
    expect(zielErreicht(mit({ geschluepft: s.woche - 8 }), ziel)).toBeNull();
    expect(zielErreicht(mit({ herkunft: 'markt' }), ziel)).toBeNull();
    expect(zielErreicht(mit({ herkunft: 'start' }), ziel)).toBeNull();
    expect(zielErreicht(mit({ status: 'halter' }), ziel)).toBeNull();
  });

  it('hält einmal beim Erreichen, danach läuft das Spiel ohne Frist weiter', () => {
    const r = weiter(mitZielDrache(start('schneekleid')));
    expect(r.halt?.art).toBe('szenario');
    const ausgang = szenarioInfo(r.stand)!.ausgang;
    expect(ausgang).toMatchObject({ art: 'geschafft', drachenId: 'D1' });
    const spaeter = weiter({ ...r.stand, drachen: Object.fromEntries(Object.entries(r.stand.drachen).filter(([id]) => id !== 'D1')) });
    expect(spaeter.halte.some((h) => h.art === 'szenario')).toBe(false);
    expect(szenarioInfo(spaeter.stand)!.ausgang).toEqual(ausgang);
  });

  it('was in der letzten Woche gelingt, zählt; danach ist die Frist vorbei', () => {
    const frist = def('vertrauen').jahre * WOCHEN_JE_JAHR;
    const s = { ...start('vertrauen'), woche: frist };
    const vertraut = { ...s, drachen: { ...s.drachen, D1: { ...s.drachen.D1!, bindung: 60 } } };
    expect(szenarioInfo(szenarioImWochenwechsel({ ...s, woche: frist - 1 }))!.ausgang).toBeNull();
    expect(szenarioInfo(szenarioImWochenwechsel(vertraut))!.ausgang?.art).toBe('geschafft');
    const verfehlt = szenarioImWochenwechsel(s);
    expect(szenarioInfo(verfehlt)!.ausgang).toEqual({ art: 'verfehlt', woche: frist - 1 });
    // Ein später erreichtes Ziel ändert den Ausgang nicht.
    expect(szenarioImWochenwechsel({ ...vertraut, szenario: verfehlt.szenario! })).toMatchObject({ szenario: verfehlt.szenario });
  });

  it('die Pinnwand zeigt Ziel und Restzeit, solange es läuft', () => {
    const s = start('schleife');
    const zettel = (x: Spielstand) => pinnwand(x).eintraege.filter((e) => e.art === 'szenario');
    expect(zettel(s)).toHaveLength(1);
    expect(zettel(s)[0]!.zeilen).toContain('Noch 24 Wochen.');
    expect(zettel(szenarioImWochenwechsel({ ...s, woche: 24 }))).toHaveLength(0);
  });
});

describe('Szenarien: Spielstand', () => {
  it('ohne Szenario bleibt das Feld weg, und die Woche läuft gleich', () => {
    for (const seed of [1, 2, 3]) {
      const s = neuesSpiel(seed);
      expect('szenario' in s).toBe(false);
      expect(szenarioInfo(s)).toBeNull();
      expect(szenarioImWochenwechsel(s)).toBe(s);
      expect('szenario' in deserialisiere(serialisiere(beendeWoche(s).stand))).toBe(false);
    }
  });

  it('lädt mit Szenario und Ausgang, ein unbekanntes Szenario nicht', () => {
    const s = weiter(mitZielDrache(start('schneekleid'))).stand;
    expect(deserialisiere(serialisiere(s)).szenario).toEqual(s.szenario);
    expect(() => deserialisiere(serialisiere({ ...s, szenario: { id: 'fremd' as SzenarioId } }))).toThrow(/Unbekanntes Szenario/);
  });
});

/** Stichprobe; die Quote über viele Weltsamen misst `werkzeuge/szenarien.ts` (Zahlen im ADR 0056). */
describe('Szenarien: lösbar', () => {
  it.each(SZENARIO_IDS)('%s: der simulierte Spieler schafft es mit dem Weltsamen des Szenarios', (id) => {
    expect(spieleSzenario(id, def(id).weltsamen).szenario?.ausgang?.art).toBe('geschafft');
  }, 240_000); // rechnet viele Jahre durch; auf ausgelasteten oder langsamen Rechnern über eine Minute
});
