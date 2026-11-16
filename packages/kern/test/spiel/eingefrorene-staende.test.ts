/**
 * Eingefrorene Spielstände (`staende/`, Herkunft in `staende/README.md`): je ladbarer Version eine echte Datei dieser
 * Version. Sie werden nie neu erzeugt; so fällt auf, wenn eine Änderung am heutigen Code alte Stände unlesbar macht.
 */
import { describe, expect, it } from 'vitest';
import {
  AELTESTE_LADBARE_VERSION, ANLAGEN, RIVALEN_MIT_GESICHT, rivalenBilanz, rivalenUebersicht, DISZIPLINEN, GEBAEUDE, SPIELSTAND_VERSION, lehrauftraege, trainingsplatz, type Spielstand, Spielfehler, WAPPEN_VORGABE, urkundeVon, deserialisiere, haltInfo, pokale, pruefeWeiter, serialisiere, weiter,
} from '../../src/index.ts';

// Der Kern kennt keine Node-Typen; die zwei Dateifunktionen reichen hier.
declare const process: {
  getBuiltinModule(id: 'node:fs'): { readFileSync(pfad: string, kodierung: 'utf8'): string; readdirSync(pfad: string): string[] };
  getBuiltinModule(id: 'node:url'): { fileURLToPath(url: string): string };
};
declare global {
  interface ImportMeta { readonly url: string }
}
const fs = process.getBuiltinModule('node:fs');
const ORDNER = process.getBuiltinModule('node:url').fileURLToPath(import.meta.url).replace(/[^/\\]+$/, 'staende/');

function datei(version: number): string {
  return `version-${version}.json`;
}

function lies(version: number): string {
  return fs.readFileSync(ORDNER + datei(version), 'utf8');
}

/** Pfade aller Zahlen im Stand, die keine endlichen Zahlen sind (NaN, Unendlich). */
function ungueltigeZahlen(x: unknown, pfad = 'stand', fehler: string[] = []): string[] {
  if (typeof x === 'number') {
    if (!Number.isFinite(x)) fehler.push(`${pfad} = ${x}`);
  } else if (Array.isArray(x)) {
    x.forEach((y, i) => ungueltigeZahlen(y, `${pfad}[${i}]`, fehler));
  } else if (x && typeof x === 'object') {
    for (const [k, y] of Object.entries(x)) ungueltigeZahlen(y, `${pfad}.${k}`, fehler);
  }
  return fehler;
}

/** Plausibel wie im Werkzeug `spielstaende.ts`: „Weiter“ ist möglich, der Halt lässt sich lesen, nur endliche Zahlen. */
function pruefePlausibel(s: Spielstand): void {
  expect(pruefeWeiter(s)).toBeNull();
  expect(() => haltInfo(s)).not.toThrow();
  expect(ungueltigeZahlen(s)).toEqual([]);
}

const VERSIONEN = Array.from({ length: SPIELSTAND_VERSION - AELTESTE_LADBARE_VERSION + 1 }, (_, i) => AELTESTE_LADBARE_VERSION + i);

describe('Eingefrorene Spielstände', () => {
  it('zu jeder ladbaren Version liegt ein eingefrorener Stand (beim Erhöhen der Version die neue Datei einfrieren)', () => {
    const vorhanden = fs.readdirSync(ORDNER);
    expect(VERSIONEN.filter((v) => !vorhanden.includes(datei(v))).map(datei)).toEqual([]);
  });

  it.each(VERSIONEN)('Version %i: Datei hat die Form dieser Version', (version) => {
    const huelle = JSON.parse(lies(version));
    expect(huelle.version).toBe(version);
    expect(huelle.stand.version).toBe(version);
  });

  it.each(VERSIONEN)('Version %i: lädt, ist plausibel, übersteht Speichern und spielt einige Wochen weiter', (version) => {
    let s = deserialisiere(lies(version));
    expect(s.version).toBe(SPIELSTAND_VERSION);
    pruefePlausibel(s);
    expect(deserialisiere(serialisiere(s))).toEqual(s);
    const start = s.woche;
    while (s.woche < start + 8) {
      s = weiter(s, { maxWochen: 4 }).stand;
      pruefePlausibel(s);
    }
  });

  it.each(VERSIONEN)('Version %i: Erfahrung je Disziplin ist nach dem Laden vollständig, auch wenn eine Disziplin fehlt', (version) => {
    const huelle = JSON.parse(lies(version));
    // Wie ein Stand von vor einer neuen Disziplin: Der letzten Disziplin fehlt die Erfahrung.
    const fehlt = DISZIPLINEN[DISZIPLINEN.length - 1]!;
    for (const d of Object.values(huelle.stand.drachen) as { erfahrung: Record<string, number> }[]) delete d.erfahrung[fehlt];
    const s = deserialisiere(JSON.stringify(huelle));
    const alle = [...Object.values(s.drachen), ...s.markt.angebot.map((a) => a.drache)];
    expect(alle.length).toBeGreaterThan(0);
    for (const d of alle) for (const x of DISZIPLINEN) expect(Number.isFinite(d.erfahrung[x])).toBe(true);
    expect(Object.values(s.drachen).every((d) => d.erfahrung[fehlt] === 0)).toBe(true);
  });

  it.each(VERSIONEN)('Version %i: Wappen – fehlt es, gilt die Vorgabe; alte und neue Kennungen laden, unbekannte nicht (ADR 0031)', (version) => {
    expect(urkundeVon(deserialisiere(lies(version))).wappen).toEqual(WAPPEN_VORGABE);
    const mitWappen = (wappen: unknown): string => {
      const huelle = JSON.parse(lies(version));
      huelle.stand.gestuet.wappen = wappen;
      return JSON.stringify(huelle);
    };
    // erste Fassung: sieben Tinkturen, sechs Symbole
    const alt = { feld: 'purpur', figur: 'silber', symbol: 'mond' };
    expect(urkundeVon(deserialisiere(mitWappen(alt))).wappen).toEqual(alt);
    // Raster der Farben und Figuren (Nachtrag 2026-11-17)
    const neu = { feld: 'nachtblau', figur: 'strohgelb', symbol: 'drachenkopf' };
    expect(urkundeVon(deserialisiere(mitWappen(neu))).wappen).toEqual(neu);
    for (const falsch of [{ ...alt, feld: 'neonpink' }, { ...alt, figur: 'toString' }, { ...alt, symbol: 'einhorn' }]) {
      expect(() => deserialisiere(mitWappen(falsch))).toThrow(Spielfehler);
    }
  });

  it.each(VERSIONEN)('Version %i: Anlagen des Trainingsplatzes fehlen und sind nach dem Laden nicht gebaut; Coaches lehren nichts (ADR 0022)', (version) => {
    const huelle = JSON.parse(lies(version));
    for (const a of ANLAGEN) expect(huelle.stand.gebaeude[a]).toBeUndefined();
    const s = deserialisiere(lies(version));
    for (const g of Object.keys(GEBAEUDE) as (keyof typeof GEBAEUDE)[]) expect(Number.isInteger(s.gebaeude[g])).toBe(true);
    for (const a of ANLAGEN) expect(s.gebaeude[a]).toBe(0);
    expect(s.personal.every((p) => p.lehrauftrag === undefined)).toBe(true);
    expect(lehrauftraege(s)).toEqual([]);
    expect(trainingsplatz(s).sichtbar).toBe(false);
  });

  it('Version 3: offener Start des alten Kalenders wird erstattet, Ergebnisse werden zu Pokalen', () => {
    const roh = JSON.parse(lies(3)).stand;
    const s = deserialisiere(lies(3));
    expect(roh.wettbewerb.offeneStarts).toHaveLength(1);
    expect(s.wettbewerb.offeneStarts).toEqual([]);
    expect(s.gestuet.geld).toBeGreaterThan(roh.gestuet.geld);
    expect(s.wettbewerb.ergebnisse).toHaveLength(roh.wettbewerb.ergebnisse.length);
    for (const e of s.wettbewerb.ergebnisse) expect(e).toMatchObject({ liga: 'dorf', meisterschaft: false, festtag: expect.stringMatching(/^J\d+-W\d+$/) });
    expect(pokale(s).length).toBe(s.wettbewerb.ergebnisse.filter((e) => e.platz! <= 3).length);
    // Tagewerke werden zu Schwerpunkten.
    expect('tagewerke' in s).toBe(false);
    expect(s.zuwendung.schwerpunkte.filter((x) => x !== null).length).toBeGreaterThan(0);
  });

  it('Version 4: alte Ranglisten werden archiviert, alte Einladungen fallen weg', () => {
    const roh = JSON.parse(lies(4)).stand;
    const s = deserialisiere(lies(4));
    const alt = (w: number) => roh.woche - w >= 24;
    expect(roh.post.some((b: { art: string; woche: number }) => b.art === 'einladung' && alt(b.woche))).toBe(true);
    expect(s.post.some((b) => b.art === 'einladung' && alt(b.woche))).toBe(false);
    const archiviert = s.wettbewerb.ergebnisse.filter((e) => alt(e.woche));
    expect(archiviert.length).toBeGreaterThan(0);
    for (const e of archiviert) expect(e.rangliste.every((x, i) => i < 3 || x.eigen)).toBe(true);
  });

  it('Ranglisten mit den Wyvern von Zwinger Kaltfurt (vor ADR 0029) laden; Bilanz und Rivalen-Übersicht rechnen weiter', () => {
    for (const version of [5, 6]) {
      const s = deserialisiere(lies(version));
      const alt = s.wettbewerb.ergebnisse.flatMap((e) => e.rangliste).filter((x) => x.gestuet === 'Zwinger Kaltfurt');
      expect(alt.some((x) => x.art === 'wyvern')).toBe(true);
      for (const id of RIVALEN_MIT_GESICHT) {
        const b = rivalenBilanz(s, id);
        expect(b.liste).toHaveLength(b.begegnungen);
      }
      expect(rivalenUebersicht(s).find((k) => k.id === 'kaltfurt')!.aktuell.schild.art).toBe('himmelsdrache');
    }
  });
});
