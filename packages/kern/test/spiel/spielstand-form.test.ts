/** Gestalt des Spielstands beim Laden: Beschädigtes fällt sofort auf und die Meldung nennt die Stelle. */
import { describe, expect, it } from 'vitest';
import { type Spielstand, Spielfehler, deserialisiere, neuesSpiel, serialisiere, weiter } from '../../src/index.ts';
import { type Form, type Felder, darfFehlen, einer, entweder, liste, mangelText, objekt, oderNull, paar, tabelle, text, variante, zahl } from '../../src/spiel/form.ts';

type Huelle = { stand: Record<string, unknown> };

/** Felder, die `Spielstand` als optional führt; alle anderen muss ein Stand haben. */
const OPTIONAL = ['eigenesFest', 'besuch', 'kraemer', 'wunschziele', 'chronik', 'szenario', 'fotos'] satisfies (keyof Spielstand)[];

function ladefehler(aendere: (h: Huelle) => void): string {
  const huelle = JSON.parse(serialisiere(neuesSpiel(4))) as Huelle;
  aendere(huelle);
  try {
    deserialisiere(JSON.stringify(huelle));
  } catch (e) {
    expect(e).toBeInstanceOf(Spielfehler);
    return (e as Error).message;
  }
  return '';
}

describe('Laden eines beschädigten Stands', () => {
  const felder = Object.keys(neuesSpiel(4)).filter((f) => !(OPTIONAL as string[]).includes(f));

  it.each(felder)('ohne „%s“ lädt er nicht, mit lesbarer Meldung', (feld) => {
    expect(ladefehler((h) => { delete h.stand[feld]; })).not.toBe('');
  });

  it('nennt die Stelle, auch tief im Stand', () => {
    expect(ladefehler((h) => { delete h.stand.post; })).toMatch(/post: fehlt/);
    expect(ladefehler((h) => { (h.stand.drachen as Record<string, Record<string, unknown>>).D1!.glanz = 'viel'; })).toMatch(/drachen\.D1\.glanz: keine Zahl/);
    expect(ladefehler((h) => { (h.stand.zufall as Record<string, unknown>).seed = null; })).toMatch(/zufall\.seed: keine Zahl/);
  });

  it('der unveränderte Stand lädt, auch nach einigen Jahren', () => {
    expect(ladefehler(() => undefined)).toBe('');
    let s = neuesSpiel(4);
    while (s.woche < 60) s = weiter(s, { maxWochen: 8 }).stand;
    expect(deserialisiere(serialisiere(s))).toEqual(s);
  });
});

describe('Bausteine der Form', () => {
  const sagt = <T>(f: Form<T>, x: unknown): string | null => {
    const m = f.pruefe(x);
    return m && mangelText(m);
  };

  it('prüft einfache Werte, Listen, Paare und Tabellen', () => {
    expect(sagt(zahl, 1)).toBeNull();
    expect(sagt(zahl, Number.NaN)).toBe('keine Zahl');
    expect(sagt(zahl, undefined)).toBe('fehlt');
    expect(sagt(oderNull(zahl), null)).toBeNull();
    expect(sagt(liste(text), ['a', 2])).toBe('1: kein Text');
    expect(sagt(liste(text), {})).toBe('keine Liste');
    expect(sagt(paar(zahl), [1, 2, 3])).toBe('kein Paar');
    expect(sagt(tabelle<Record<string, number>>(zahl), { a: 1, b: 'x' })).toBe('b: keine Zahl');
    expect(sagt(tabelle<Record<string, number>>(zahl), [])).toBe('keine Tabelle');
    expect(sagt(einer('a', 'b'), 'c')).toBe('unbekannter Wert');
    expect(sagt(entweder(zahl, text), 'a')).toBeNull();
  });

  it('optionale Felder dürfen fehlen, aber nichts Falsches enthalten', () => {
    const f = objekt<{ a: number; b?: string }>({ a: zahl, b: darfFehlen(text) });
    expect(sagt(f, { a: 1 })).toBeNull();
    expect(sagt(f, { a: 1, b: null })).toBe('b: kein Text');
    expect(sagt(f, { b: 'x' })).toBe('a: fehlt');
  });

  it('Fälle einer Vereinigung', () => {
    const f = variante<{ art: 'x'; n: number } | { art: 'y' }, 'art'>('art', { x: { n: zahl }, y: {} });
    expect(sagt(f, { art: 'y' })).toBeNull();
    expect(sagt(f, { art: 'x' })).toBe('n: fehlt');
    expect(sagt(f, { art: 'z' })).toBe('art: unbekannter Wert');
  });

  it('der Compiler verlangt jedes Feld und jeden Wert', () => {
    // @ts-expect-error Feld `b` fehlt in der Beschreibung
    const ohneFeld: Felder<{ a: number; b: number }> = { a: zahl };
    // @ts-expect-error `b` ist optional und braucht `darfFehlen`
    const ohneDarfFehlen: Felder<{ b?: number }> = { b: zahl };
    // @ts-expect-error `b` ist Pflicht und darf nicht fehlen
    const zuLocker: Felder<{ b: number }> = { b: darfFehlen(zahl) };
    // @ts-expect-error der Wert `y` fehlt
    const ohneWert: Felder<{ a: 'x' | 'y' }> = { a: einer('x') };
    // @ts-expect-error der Fall `y` fehlt
    variante<{ art: 'x' } | { art: 'y' }, 'art'>('art', { x: {} });
    expect([ohneFeld, ohneDarfFehlen, zuLocker, ohneWert]).toHaveLength(4);
  });
});
