/**
 * Spielstände zum Laden (`staende/`, Herkunft in `staende/README.md`): je ladbarer Version eine echte Datei dieser
 * Version. Ab 1.0 werden sie nie neu erzeugt; so fällt auf, wenn eine Änderung am heutigen Code alte Stände unlesbar
 * macht. Bis 1.0 gibt es nur Version 7, neu erzeugt nach jeder Formänderung (ADR 0038).
 */
import { describe, expect, it } from 'vitest';
import {
  AELTESTE_LADBARE_VERSION, ANLAGEN, DISZIPLINEN, GEBAEUDE, SPIELSTAND_VERSION, type Spielstand, Spielfehler, urkundeVon, deserialisiere, haltInfo, pruefeWeiter, serialisiere, weiter,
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
    expect(vorhanden.filter((d) => d.endsWith('.json')).sort()).toEqual(VERSIONEN.map(datei));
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

  it.each(VERSIONEN)('Version %i: Wappen – bekannte Kennungen laden, unbekannte nicht (ADR 0031)', (version) => {
    const mitWappen = (wappen: unknown): string => {
      const huelle = JSON.parse(lies(version));
      huelle.stand.gestuet.wappen = wappen;
      return JSON.stringify(huelle);
    };
    const neu = { feld: 'nachtblau', figur: 'strohgelb', symbol: 'drachenkopf' };
    expect(urkundeVon(deserialisiere(mitWappen(neu))).wappen).toEqual(neu);
    for (const falsch of [{ ...neu, feld: 'neonpink' }, { ...neu, figur: 'toString' }, { ...neu, symbol: 'einhorn' }]) {
      expect(() => deserialisiere(mitWappen(falsch))).toThrow(Spielfehler);
    }
  });

  it.each(VERSIONEN)('Version %i: fehlt ein Gebäude (etwa ein neues), bekommt es seine Startstufe', (version) => {
    const huelle = JSON.parse(lies(version));
    for (const a of ANLAGEN) delete huelle.stand.gebaeude[a];
    const s = deserialisiere(JSON.stringify(huelle));
    for (const g of Object.keys(GEBAEUDE) as (keyof typeof GEBAEUDE)[]) expect(Number.isInteger(s.gebaeude[g])).toBe(true);
    for (const a of ANLAGEN) expect(s.gebaeude[a]).toBe(GEBAEUDE[a].start);
  });
});
