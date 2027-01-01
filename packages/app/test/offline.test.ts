/** Spiel ohne Netz (lib/offline/, ADR 0069): Aufteilung der Dateien und der Service Worker gegen nachgebaute Ablagen. */
import { describe, expect, it } from 'vitest';
import { DATEIEN_ABLAGE, SEITE_VORSATZ, dateiliste, paketstand } from '../src/lib/offline/ablage.ts';
import vorlage from '../src/lib/offline/sw.js?raw';

const WURZEL = 'https://spiel.test/dragons/';
type Krypto = { createHash(art: string): { update(s: string): { digest(art: 'hex'): string } } };
const { createHash } = (globalThis as unknown as { process: { getBuiltinModule(name: string): Krypto } }).process.getBuiltinModule('node:crypto');
const summe = (s: string): string => createHash('sha256').update(s).digest('hex');

type Ablage = Map<string, Response>;
class Ablagen {
  readonly alle = new Map<string, Ablage>();
  private readonly hole: (url: string) => Promise<Response>;
  constructor(hole: (url: string) => Promise<Response>) {
    this.hole = hole;
  }
  open = async (name: string) => {
    const a: Ablage = this.alle.get(name) ?? new Map<string, Response>();
    this.alle.set(name, a);
    return {
      match: async (u: string) => a.get(u)?.clone(),
      put: async (u: string, r: Response) => void a.set(u, r),
      add: async (u: string) => {
        const r = await this.hole(u);
        if (!r.ok) throw new Error(u);
        a.set(u, r);
      },
      keys: async () => [...a.keys()].map((url) => ({ url })),
      delete: async (r: { url: string }) => a.delete(r.url),
    };
  };
  keys = async (): Promise<string[]> => [...this.alle.keys()];
  delete = async (name: string): Promise<boolean> => this.alle.delete(name);
}

/** Ein Server mit einer Fassung und der Service Worker dazu. */
function fassung(name: string, dateien: Record<string, string>, ablagen?: Ablagen, falscheSeite = false) {
  const netz = { an: true, abrufe: [] as string[] };
  const liste = JSON.stringify(dateiliste(Object.entries(dateien).map(([n, i]) => [n, i.length] as const)));
  const server: Record<string, string> = { ...dateien, 'index.html': `Seite ${name}`, 'dateien.json': liste };
  const summen = { 'index.html': summe(falscheSeite ? 'andere' : server['index.html']!), 'dateien.json': summe(liste) };
  const hole = async (ziel: string | { url: string }): Promise<Response> => {
    const url = typeof ziel === 'string' ? ziel : ziel.url;
    netz.abrufe.push(url.slice(WURZEL.length));
    if (!netz.an) throw new TypeError('offline');
    const inhalt = server[url.slice(WURZEL.length)];
    const r = new Response(inhalt ?? '', { status: inhalt === undefined ? 404 : 200 });
    Object.defineProperty(r, 'type', { value: 'basic' });
    return r;
  };
  const caches = ablagen ?? new Ablagen(hole);
  const hoerer = new Map<string, (e: unknown) => void>();
  const self = {
    registration: { scope: WURZEL }, skipWaiting: async () => void (self.uebernommen = true), uebernommen: false, fenster: 1,
    clients: { claim: async () => {}, matchAll: async () => Array.from({ length: self.fenster }) },
    addEventListener: (art: string, f: (e: unknown) => void) => void hoerer.set(art, f),
  };
  const werte: Record<string, unknown> = { __PRUEFSUMMEN__: summen, __DATEIEN_ABLAGE__: DATEIEN_ABLAGE, __SEITE_VORSATZ__: SEITE_VORSATZ, __FASSUNG__: name };
  const code = vorlage.replace(/^\/\*\*[\s\S]*?\*\/\n/, '').replace(/__[A-Z_]+__/g, (p) => JSON.stringify(werte[p]));
  new Function('self', 'caches', 'fetch', code)(self, caches, hole);
  const melde = async (art: string, mehr: object = {}): Promise<void> => {
    const arbeit: Promise<unknown>[] = [];
    hoerer.get(art)!({ waitUntil: (p: Promise<unknown>) => arbeit.push(p), ...mehr });
    await Promise.all(arbeit);
  };
  const frage = async (pfad: string, kopf: Record<string, string> = {}): Promise<string | null> => {
    let antwort: Promise<Response> | null = null;
    const arbeit: Promise<unknown>[] = [];
    hoerer.get('fetch')!({
      request: { method: 'GET', url: new URL(pfad, WURZEL).href, headers: new Headers(kopf) },
      respondWith: (p: Promise<Response>) => (antwort = p), waitUntil: (p: Promise<unknown>) => arbeit.push(p),
    });
    const text = antwort ? await (await (antwort as Promise<Response>)).text() : null;
    await Promise.all(arbeit);
    return text;
  };
  return { netz, caches, self, melde, frage };
}

const EINS = { 'assets/index-1.js': 'eins', 'assets/hof-1.webp': 'Hof', 'assets/gruss-1.opus': 'Hallo' };

describe('Dateiliste', () => {
  it('teilt nach Start, Bildern und Stimmen; Unbekanntes bricht den Build ab', () => {
    expect(dateiliste([['assets/a.js', 1], ['assets/b.webp', 2], ['assets/c.opus', 3], ['assets/musik-hof-1.opus', 5], ['assets/a.js.map', 6], ['index.html', 4]]))
      .toEqual({ start: [['assets/a.js', 1]], bilder: [['assets/b.webp', 2]], stimmen: [['assets/c.opus', 3]], musik: [['assets/musik-hof-1.opus', 5]] });
    expect(() => dateiliste([['assets/film.mp4', 1]])).toThrow(/unbekannte Dateiart/);
  });
  it('kennt den fehlenden Rest eines Pakets', () => {
    expect(paketstand([['a', 5], ['b', 7]], new Set(['a']))).toEqual({ fehlt: [['b', 7]], fehltBytes: 7 });
  });
});

describe('Service Worker', () => {
  it('startet ohne Netz und liefert, was schon gesehen wurde', async () => {
    const f = fassung('1', EINS);
    await f.melde('install');
    await f.melde('activate');
    expect(await f.frage('assets/hof-1.webp')).toBe('Hof');
    f.netz.an = false;
    expect(await f.frage('?demo=x')).toBe('Seite 1');
    expect(await f.frage('assets/index-1.js')).toBe('eins');
    expect(await f.frage('assets/hof-1.webp')).toBe('Hof');
    await expect(f.frage('assets/gruss-1.opus')).rejects.toThrow('offline');
  });
  it('lässt Fremdes, Teilabrufe und andere Seiten desselben Servers in Ruhe', async () => {
    const f = fassung('1', EINS);
    expect(await f.frage('https://bilder.test/prompt')).toBeNull();
    expect(await f.frage('/anderes/index.html')).toBeNull();
    expect(await f.frage('spielstaende/index.json')).toBeNull();
    expect(await f.frage('assets/gruss-1.opus', { range: 'bytes=0-1' })).toBeNull();
  });
  it('legt keine Fehlerantwort ab', async () => {
    const f = fassung('1', EINS);
    await f.frage('assets/weg.webp');
    expect(f.caches.alle.get(DATEIEN_ABLAGE)?.size).toBe(0);
  });
  it('richtet sich nicht ein, wenn die Seite aus einer anderen Fassung stammt', async () => {
    await expect(fassung('1', EINS, undefined, true).melde('install')).rejects.toThrow(/anderen Fassung/);
  });
  it('eine neue Fassung holt nur Geändertes und räumt nur eigenes Altes weg', async () => {
    const alt = fassung('1', EINS);
    await alt.melde('install');
    await alt.frage('assets/hof-1.webp');
    await alt.frage('assets/gruss-1.opus');
    await alt.caches.open('fremde-seite');
    const neu = fassung('2', { 'assets/index-1.js': 'eins', 'assets/neu-2.js': 'zwei', 'assets/hof-2.webp': 'Hof 2', 'assets/gruss-1.opus': 'Hallo' }, alt.caches);
    // Die gemeinsame Ablage lädt über den Server der alten Fassung nach; neu-2.js kennt nur der neue
    await (await alt.caches.open(DATEIEN_ABLAGE)).put(`${WURZEL}assets/neu-2.js`, new Response('zwei'));
    await neu.melde('install');
    expect(neu.netz.abrufe.sort()).toEqual(['dateien.json', 'index.html']);
    await neu.melde('activate');
    expect([...alt.caches.alle.keys()].sort()).toEqual([DATEIEN_ABLAGE, `${SEITE_VORSATZ}2`, 'fremde-seite'].sort());
    expect([...alt.caches.alle.get(DATEIEN_ABLAGE)!.keys()].map((u) => u.slice(WURZEL.length)).sort())
      .toEqual(['assets/gruss-1.opus', 'assets/index-1.js', 'assets/neu-2.js']);
  });
  it('übernimmt nur, wenn kein zweites Fenster spielt', async () => {
    const f = fassung('2', EINS);
    const antworten: boolean[] = [];
    const nachricht = { data: 'uebernehmen', ports: [{ postMessage: (x: boolean) => antworten.push(x) }] };
    f.self.fenster = 2;
    await f.melde('message', nachricht);
    expect([antworten, f.self.uebernommen]).toEqual([[false], false]);
    f.self.fenster = 1;
    await f.melde('message', nachricht);
    expect([antworten, f.self.uebernommen]).toEqual([[false, true], true]);
  });
});
