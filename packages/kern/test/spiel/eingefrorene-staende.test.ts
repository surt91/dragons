/**
 * Spielstände zum Laden (`staende/`, Herkunft in `staende/README.md`): je ladbarer Version eine echte Datei dieser
 * Version. Ab 1.0 werden sie nie neu erzeugt; so fällt auf, wenn eine Änderung am heutigen Code alte Stände unlesbar
 * macht. Bis 1.0 gibt es nur Version 7, neu erzeugt nach jeder Formänderung (ADR 0038).
 */
import { describe, expect, it } from 'vitest';
import {
  AELTESTE_LADBARE_VERSION, ANLAGEN, AUSFLUG_SZENEN, BEINAMEN, BESONDERE_FUNDSTUECKE, DISZIPLINEN, EXPEDITIONEN, GEBAEUDE, GEGENSTAENDE,
  GERUECHTE, GLUECKSBRINGER, HORTSTUECKE, REZEPTE, SPIELSTAND_VERSION, type Spielstand, Spielfehler, TECHNIKEN, urkundeVon, deserialisiere,
  haltInfo, pruefeWeiter, serialisiere, titelName, veranstaltung, weiter,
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

  it('Championtitel nach der alten Regel (je Disziplin, drei Siege) gelten nur weiter, wenn es drei Meisterschaften sind', () => {
    const huelle = JSON.parse(lies(SPIELSTAND_VERSION));
    const alt = { art: 'champion', disziplin: 'rennen' };
    const [einer, anderer] = Object.keys(huelle.stand.drachen) as [string, string];
    for (const id of [einer, anderer]) huelle.stand.drachen[id].titel = [alt, { ...alt, disziplin: 'schau' }];
    const vorlage = huelle.stand.wettbewerb.ergebnisse.find((e: { platz?: number }) => e.platz === 1);
    huelle.stand.wettbewerb.ergebnisse = [1, 2, 3].map((n) => ({ ...vorlage, startId: `M${n}`, drachenId: einer, meisterschaft: true }));
    const s = deserialisiere(JSON.stringify(huelle));
    expect(s.drachen[einer]!.titel).toEqual([{ art: 'champion' }]);
    expect(s.drachen[anderer]!.titel).toEqual([]);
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

  it.each(VERSIONEN)('Version %i: jede gespeicherte ID kennt der heutige Katalog (Umbenennen fällt hier auf, ADR 0038)', (version) => {
    const roh = JSON.parse(lies(version)).stand as Spielstand;
    const fehlt: string[] = [];
    const pruefe = (wo: string, ids: Iterable<string>, katalog: object | ReadonlySet<string>): void => {
      for (const id of ids) {
        const da = katalog instanceof Set ? katalog.has(id) : Object.hasOwn(katalog, id);
        if (!da) fehlt.push(`${wo}: ${id}`);
      }
    };
    pruefe('Szene', Object.keys(roh.ausfluege.erlebt), new Set(AUSFLUG_SZENEN.map((x) => x.id)));
    pruefe('Gerücht', roh.ausfluege.geruechte, GERUECHTE);
    pruefe('Gegenstand', roh.ausfluege.gegenstaende, GEGENSTAENDE);
    pruefe('Gebäude', Object.keys(roh.gebaeude), GEBAEUDE);
    pruefe('Fundstück', roh.trophaeenzimmer.fundstuecke.map((f) => f.id), BESONDERE_FUNDSTUECKE);
    pruefe('Expedition', Object.keys(roh.expeditionen.erlebt), EXPEDITIONEN);
    pruefe('Rezept', Object.keys(roh.werkbank.gefertigt), REZEPTE);
    for (const d of Object.values(roh.drachen)) {
      pruefe('Technik', Object.keys(d.techniken ?? {}), TECHNIKEN);
      pruefe('Glücksbringer', d.gluecksbringer ?? [], GLUECKSBRINGER);
      if (d.beiname) pruefe('Beiname', [d.beiname], BEINAMEN);
      for (const e of d.lebensbuch) {
        if (!e.hort) continue;
        const katalog = { andenken: HORTSTUECKE, fundstueck: BESONDERE_FUNDSTUECKE, gluecksbringer: GLUECKSBRINGER }[e.hort.art];
        pruefe(`Hort (${e.hort.art})`, [e.hort.id], katalog);
      }
      for (const t of d.titel) {
        try {
          titelName(t);
        } catch {
          fehlt.push(`Titel: ${JSON.stringify(t)}`);
        }
      }
    }
    for (const e of roh.wettbewerb.ergebnisse) {
      try {
        veranstaltung(e.veranstaltungId);
      } catch {
        fehlt.push(`Veranstaltung: ${e.veranstaltungId}`);
      }
    }
    expect(fehlt).toEqual([]);
  });

  it.each(VERSIONEN)('Version %i: Unbekanntes, das nur Erinnerung ist, fällt beim Laden still weg (ADR 0038)', (version) => {
    const sauber = deserialisiere(lies(version));
    const huelle = JSON.parse(lies(version));
    const st = huelle.stand;
    st.ausfluege.erlebt['gestrichene-szene'] = { anzahl: 1, ersteWoche: 0, ersterDrache: 'D1', gewaehlt: [] };
    st.ausfluege.geruechte.push('gestrichenesGeruecht');
    st.ausfluege.gegenstaende.push('gestrichenerGegenstand');
    st.trophaeenzimmer.fundstuecke.push({ id: 'gestrichenesFundstueck', woche: 0, drachenId: 'D1' });
    const id = Object.keys(st.drachen)[0]!;
    st.drachen[id].lebensbuch.push({ woche: 0, art: 'fundstueck', text: 'Fand etwas.', hort: { art: 'andenken', id: 'gestrichen' } });
    const geladen = deserialisiere(JSON.stringify(huelle));
    expect(geladen.ausfluege).toEqual(sauber.ausfluege);
    expect(geladen.trophaeenzimmer).toEqual(sauber.trophaeenzimmer);
    expect(geladen.drachen[id]!.lebensbuch.at(-1)).toEqual({ woche: 0, art: 'fundstueck', text: 'Fand etwas.' });
    expect(deserialisiere(serialisiere(geladen))).toEqual(geladen);
  });

});
