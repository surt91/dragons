import { afterEach, describe, expect, it, vi } from 'vitest';
import { KOPF_TEIL, TEILE, TEIL_DATEIEN, teilDateienFuer, teilDateienFuerEi } from '@drachen/darstellung';
import { REFERENZ_AUSSEHEN, type Spielstand, aussehenVon, eiAussehen, gebaeudeStufe, kalender, neuesSpiel } from '@drachen/kern';
import { BILDER, istBedarfsbild } from '../src/raeume/bilder.ts';
import { bildUrl, scharfeBildUrl } from '../src/raeume/bildquellen.ts';
import { DEMOS, type DemoName } from '../src/lib/demo.ts';
import { RAUM_IDS, type RaumId } from '../src/lib/fenster.ts';
import { raumSichtbar, szeneBilder, szeneFuer } from '../src/raeume/index.ts';
import { ladeBedarfsbilder, ladeImHintergrund } from '../src/lib/vorladen/laden.ts';
import { type Posten, type PlanEingabe, RENDERER, deckt, fortschritt, ladeStufe, planeVorladen, schriftGebraucht } from '../src/lib/vorladen/plan.ts';
import { OBERFLAECHE, OBERFLAECHE_SPAETER, PAPIER_SPAETER, VORLAUF_WOCHEN, ausbauBilder, bedarfsPosten, bildvorrat, vorladeEingabe } from '../src/lib/vorladen/quellen.ts';

const plan = (stand: Spielstand, raum: RaumId | null, parameter?: string) =>
  planeVorladen(vorladeEingabe(stand, raum, parameter, ['normal 400 16px "EB Garamond"'], () => undefined));

/** Neues Spiel beginnt in Woche 0; eine Jahreszeit hat sechs Wochen. */
const LETZTE_FRUEHLINGSWOCHE = 5;

const schluessel = (p: readonly Posten[]): string[] => p.map((x) => x.schluessel);
const STAENDE: [string, Spielstand][] = [
  ['neues Spiel', neuesSpiel(1)],
  ...(['ausgebaut', 'zucht', 'erwachsen', 'lindwurm', 'himmelsdrache'] as DemoName[]).map((n): [string, Spielstand] => [n, DEMOS[n]().stand]),
];

describe('Vorladeplan aus den Katalogen', () => {
  it('jede Datei der Teile und jedes Bild der Räume des Stands steht in genau einer Stufe – für jeden Stand und jeden Startraum', () => {
    for (const [name, stand] of STAENDE) {
      const box = Object.keys(stand.drachen)[0];
      const bilder = RAUM_IDS.filter((r) => r !== 'box' && raumSichtbar(stand, r))
        .flatMap((r) => szeneBilder(szeneFuer(r, stand))).filter((id) => !istBedarfsbild(id)).map(bildUrl);
      const alle = new Set([...bilder, ...TEIL_DATEIEN].filter((u) => !u.startsWith('data:')));
      for (const raum of [...RAUM_IDS, null]) {
        const p = plan(stand, raum, box);
        const gesamt = [...schluessel(p.stufe1), ...schluessel(p.stufe2)];
        expect(new Set(gesamt).size, `${name}/${raum}: doppelt`).toBe(gesamt.length);
        for (const u of alle) expect(gesamt.includes(u), `${name}/${raum}: ${u} fehlt`).toBe(true);
      }
    }
  });

  it('Stufe 1 hat Schriften, Oberfläche, die Bilder der ersten Szene, die Teile ihrer Figuren und zuletzt den Renderer', () => {
    const stand = neuesSpiel(1);
    const p = plan(stand, 'hof');
    const eins = schluessel(p.stufe1);
    expect(p.stufe1[0]!.art).toBe('schrift');
    expect(p.stufe1.at(-1)!.schluessel).toBe(RENDERER);
    // Der Hof eines neuen Spiels zeigt keinen Drachen: keine Teile in Stufe 1; der Stall zeigt die Drachen des Stands
    expect(p.stufe1.some((x) => x.art === 'teil')).toBe(false);
    const imStall = schluessel(plan(stand, 'stall').stufe1);
    for (const d of Object.values(stand.drachen)) for (const t of teilDateienFuer(aussehenVon(d, stand.woche))) expect(imStall).toContain(t);
    // die Teile des Stands gleich nach den späten Texturen zu Beginn von Stufe 2
    const standTeile = new Set([
      ...Object.values(stand.drachen).flatMap((d) => teilDateienFuer(aussehenVon(d, stand.woche))),
      ...Object.values(stand.eier).flatMap((e) => teilDateienFuerEi(eiAussehen(e))),
    ]);
    const spaet = p.stufe2.findIndex((x) => x.art !== 'oberflaeche');
    expect(schluessel(p.stufe2.slice(spaet, spaet + standTeile.size)).sort()).toEqual([...standTeile].sort());
    const hof = p.stufe1.filter((x) => x.art === 'bild');
    expect(hof.length).toBeGreaterThan(0);
    expect(hof.every((x) => x.dekodieren)).toBe(true);
    // Andere Räume nicht: Der Stall kommt im Hintergrund, als einer der ersten
    const stall = schluessel(plan(neuesSpiel(1), 'stall').stufe1.filter((x) => x.art === 'bild'));
    expect(stall.some((u) => eins.includes(u))).toBe(false);
    expect(schluessel(p.stufe2).indexOf(stall[0]!)).toBeLessThan(p.stufe2.length / 3);
  });

  it('Teile anderer Arten kommen in Stufe 2, nach den Räumen des jetzigen Stands und vor der nächsten Jahreszeit', () => {
    const stand = { ...neuesSpiel(1), woche: LETZTE_FRUEHLINGSWOCHE };
    const p = plan(stand, 'hof');
    const eigene = new Set(Object.values(stand.drachen).map((d) => aussehenVon(d, stand.woche).kopfTyp));
    const fremd = Object.values(REFERENZ_AUSSEHEN).filter((a) => !eigene.has(a.kopfTyp));
    expect(fremd.length).toBeGreaterThan(0);
    const teileEins = schluessel(p.stufe1.filter((x) => x.art === 'teil'));
    expect(teileEins.length).toBeLessThan(TEIL_DATEIEN.length);
    const zwei = schluessel(p.stufe2);
    // erstes Bild, das nur die Räume in der nächsten Jahreszeit brauchen
    const { raeume, bald } = bildvorrat(stand);
    const nurSpaeter = bald.filter((u) => !raeume.includes(u));
    const naechsteJahreszeit = Math.min(...nurSpaeter.map((u) => zwei.indexOf(u)).filter((i) => i >= 0));
    expect(naechsteJahreszeit).toBeLessThan(Infinity);
    for (const a of fremd) {
      const kopf = TEILE[KOPF_TEIL[a.kopfTyp]].url;
      expect(teileEins, a.kopfTyp).not.toContain(kopf);
      expect(p.stufe2.find((x) => x.schluessel === kopf)?.art, a.kopfTyp).toBe('teil');
      expect(zwei.indexOf(kopf), a.kopfTyp).toBeLessThan(naechsteJahreszeit);
    }
    // nach den Teilen des Stands die Drachen des Händlers vor den übrigen Teilen
    const eigeneTeile = new Set(vorladeEingabe(stand, 'hof', undefined, [], () => undefined).standTeile);
    const haendler = new Set(stand.markt.angebot.flatMap((a) => teilDateienFuer(aussehenVon(a.drache, stand.woche))).filter((u) => !teileEins.includes(u) && !eigeneTeile.has(u)));
    const teileZwei = schluessel(p.stufe2.filter((x) => x.art === 'teil'));
    expect(teileZwei.slice(eigeneTeile.size, eigeneTeile.size + haendler.size).sort()).toEqual([...haendler].sort());
  });

  it('die Oberfläche nimmt jede Datei, die die Stilblätter aus papier/ und zeiger/ nennen', () => {
    // Vitest liefert `?raw` für CSS leer, deshalb über das Dateisystem von Node (wie oberflaeche.test.ts)
    const fs = (globalThis as unknown as { process: { getBuiltinModule(n: string): { readFileSync(p: URL, k: 'utf8'): string } } }).process.getBuiltinModule('node:fs');
    const css = ['grundlagen.css', 'spiel.css', 'bausteine.css'].map((d) => fs.readFileSync(new URL(`../src/stil/${d}`, import.meta.url), 'utf8')).join('\n');
    const genannt = [...css.matchAll(/url\('\.\/((?:papier|zeiger)\/[^']+)'\)/g)].map((m) => m[1]!);
    expect(genannt.length).toBeGreaterThan(10);
    for (const datei of genannt) expect([...OBERFLAECHE, ...OBERFLAECHE_SPAETER].some((u) => u.includes(datei.split('/')[1]!.split('.')[0]!)), datei).toBe(true);
  });

  it('Texturen, die der erste Bildschirm nicht zeigt, kommen zu Beginn von Stufe 2, nicht in Stufe 1', () => {
    // jeder Name der Liste ist eine Datei (sonst veraltete die Liste still)
    expect(OBERFLAECHE_SPAETER.length).toBe(PAPIER_SPAETER.length);
    for (const [name, stand] of STAENDE) {
      const p = plan(stand, 'hof');
      const eins = schluessel(p.stufe1), zwei = schluessel(p.stufe2);
      for (const u of OBERFLAECHE_SPAETER) expect(eins, `${name}: ${u}`).not.toContain(u);
      expect(zwei.slice(0, OBERFLAECHE_SPAETER.length).sort(), name).toEqual([...OBERFLAECHE_SPAETER].sort());
      expect(p.stufe2.slice(0, OBERFLAECHE_SPAETER.length).every((x) => x.dekodieren), name).toBe(true);
      for (const u of OBERFLAECHE) expect(eins, `${name}: ${u}`).toContain(u);
    }
  });
});

describe('Vorladen: nur was die Bühne auch zeigt', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('Bedarfsbilder stehen in keinem Plan, auch nicht über die Szene ihres Raums', () => {
    const bedarf = new Set(Object.keys(BILDER).filter(istBedarfsbild).map(bildUrl));
    for (const [name, stand] of STAENDE) {
      expect(schluessel(plan(stand, 'hof').stufe2).filter((u) => bedarf.has(u)), name).toEqual([]);
    }
    // Gegenprobe: Die Halle des Wächters besteht aus solchen Bildern
    expect(szeneBilder(szeneFuer('waechterhalle', neuesSpiel(1))).some(istBedarfsbild)).toBe(true);
  });

  it('auf scharfen Bildschirmen laden die Räume ihre 2×-Hintergründe, die einfachen gar nicht', () => {
    vi.stubGlobal('window', { innerHeight: 900, devicePixelRatio: 2 });
    const stand = neuesSpiel(1);
    const p = plan(stand, 'hof');
    const alle = schluessel([...p.stufe1, ...p.stufe2]);
    expect(new Set(alle).size).toBe(alle.length);
    const doppelt = Object.entries(BILDER).filter(([id, e]) => e.art === 'hintergrund' && scharfeBildUrl(id) !== bildUrl(id)).map(([id]) => id);
    expect(doppelt.length).toBeGreaterThan(20);
    for (const id of doppelt) expect(alle, id).not.toContain(bildUrl(id));
    const stall = szeneBilder(szeneFuer('stall', stand)).filter((id) => doppelt.includes(id));
    expect(stall.length).toBeGreaterThan(0);
    for (const id of stall) expect(alle, id).toContain(scharfeBildUrl(id));
  });

  it('die nächste Jahreszeit lädt erst in ihren letzten Wochen davor mit', () => {
    const stand = neuesSpiel(1);
    const wechsel = LETZTE_FRUEHLINGSWOCHE + 1;
    expect(kalender(wechsel).jahreszeit).not.toBe(kalender(wechsel - 1).jahreszeit);
    expect(bildvorrat({ ...stand, woche: wechsel - VORLAUF_WOCHEN - 1 }).bald).toEqual([]);
    const { raeume, bald } = bildvorrat({ ...stand, woche: wechsel - VORLAUF_WOCHEN });
    expect(bald.some((u) => !raeume.includes(u))).toBe(true);
    // genau das, was die Räume nach dem Wechsel zeigen
    expect(bald).toEqual(bildvorrat({ ...stand, woche: wechsel }).raeume);
  });

  it('der Bauplan lädt die Räume der nächsten Stufe, bevor sie gebaut ist', () => {
    const stand = neuesSpiel(1);
    const neu = ausbauBilder(stand, 'stall');
    expect(neu.length).toBeGreaterThan(0);
    const gebaut = { ...stand, gebaeude: { ...stand.gebaeude, stall: gebaeudeStufe(stand, 'stall') + 1 } };
    const fehlt = bildvorrat(gebaut).raeume.filter((u) => !bildvorrat(stand).raeume.includes(u));
    expect(neu).toEqual(fehlt);
  });

  it('Räume, die es noch nicht gibt, laden nicht vor (Labor vor dem Bau)', () => {
    const stand = neuesSpiel(1);
    expect(raumSichtbar(stand, 'labor')).toBe(false);
    const labor = szeneBilder(szeneFuer('labor', stand)).map(bildUrl).filter((u) => u.includes('/labor/'));
    expect(labor.length).toBeGreaterThan(0);
    const { raeume } = bildvorrat(stand);
    for (const u of labor) expect(raeume).not.toContain(u);
  });

  it('Nachladen im Hintergrund: jedes Bild einmal, spätere Wünsche reihen sich ein, Gescheitertes darf noch einmal', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const geladen: string[] = [];
      let kaputt = true;
      const lader = async (p: Posten): Promise<void> => {
        await Promise.resolve();
        if (p.schluessel === '/nach-b.webp' && kaputt) throw new Error('netz');
        geladen.push(p.schluessel);
      };
      const erste = ladeImHintergrund(['/nach-a.webp', '/nach-b.webp', 'data:x'], lader);
      await ladeImHintergrund(['/nach-a.webp', '/nach-c.webp'], lader);
      await erste;
      expect(geladen).toEqual(['/nach-a.webp', '/nach-c.webp']);
      expect(warn).toHaveBeenCalledTimes(1);
      kaputt = false;
      await ladeImHintergrund(['/nach-a.webp', '/nach-b.webp'], lader);
      expect(geladen).toEqual(['/nach-a.webp', '/nach-c.webp', '/nach-b.webp']);
    } finally {
      warn.mockRestore();
    }
  });

  // Grenzen in MB mit etwas Luft über dem Stand vom 2026-12-28. Reißt eine: erst nachsehen, was dazukam, dann anheben.
  it.each([
    { name: 'gewöhnlicher Bildschirm', dichte: 1, stufe1: 3, stufe2: 14 },
    { name: 'scharfer Bildschirm', dichte: 2, stufe1: 5, stufe2: 26 },
  ])('ein neues Spiel lädt nicht mehr als vorgesehen: $name', ({ dichte, stufe1, stufe2 }) => {
    vi.stubGlobal('window', { innerHeight: 900, devicePixelRatio: dichte });
    const fs = (globalThis as unknown as { process: { getBuiltinModule(n: string): { statSync(p: URL): { size: number } } } }).process.getBuiltinModule('node:fs');
    const wurzel = new URL('../../../', import.meta.url);
    // Vitest liefert die Adressen als Pfad ab der Wurzel des Repos
    const mb = (posten: readonly Posten[]): number => posten.filter((p) => p.art !== 'schrift' && p.art !== 'renderer')
      .reduce((summe, p) => summe + fs.statSync(new URL(`.${p.schluessel.split('?')[0]!}`, wurzel)).size, 0) / 1e6;
    const p = plan(neuesSpiel(1), 'hof');
    expect(mb(p.stufe1)).toBeLessThan(stufe1);
    expect(mb(p.stufe2)).toBeLessThan(stufe2);
    expect(mb(p.stufe2)).toBeGreaterThan(1);
  });
});

const eingabe = (teil: Partial<PlanEingabe>): PlanEingabe => ({
  schriften: [], oberflaeche: [], spaeteOberflaeche: [], ersteSzene: [], teile: [], standTeile: [], weitereTeile: [], raeume: [], bald: [], groesse: () => undefined, ...teil,
});

describe('Vorladeplan (rein)', () => {
  it('ohne Doppelte und ohne Daten-URLs; Frühere Stufe gewinnt', () => {
    const p = planeVorladen(eingabe({ ersteSzene: ['a', 'b', 'data:x'], teile: ['b', 't'], raeume: ['a', 'c'], bald: ['a', 'c', 'd'] }));
    expect(schluessel(p.stufe1)).toEqual(['a', 'b', 't', RENDERER]);
    expect(schluessel(p.stufe2)).toEqual(['c', 'd']);
    expect(p.stufe2.map((x) => x.dekodieren)).toEqual([true, false]);
  });

  it('Stufe 2: Räume, dann die übrigen Teile, dann was bald kommt', () => {
    const p = planeVorladen(eingabe({ ersteSzene: ['a'], weitereTeile: ['t'], raeume: ['a', 'c'], bald: ['c', 'e'] }));
    expect(schluessel(p.stufe2)).toEqual(['c', 't', 'e']);
  });

  it('gewichtet nach Bytes; Unbekanntes wiegt den Median', () => {
    const groesse = (s: string): number | undefined => ({ a: 100, b: 300, c: 200 })[s];
    const p = planeVorladen(eingabe({ ersteSzene: ['a', 'b'], bald: ['c', 'x'], groesse }));
    expect(p.stufe1.map((x) => x.gewicht)).toEqual([100, 300, 200]);
    expect(p.stufe2.map((x) => x.gewicht)).toEqual([200, 200]);
  });

  it('der Fortschritt steigt monoton bis 1, auch mit Vorab-Bytes', async () => {
    const p = planeVorladen(eingabe({ ersteSzene: ['a', 'b', 'c', 'd'], groesse: (s) => s.charCodeAt(0) })).stufe1;
    const werte: number[] = [];
    const erledigt = new Set<string>();
    werte.push(fortschritt(p, erledigt, 50));
    await ladeStufe(p, async () => {}, { gleichzeitig: 3, erledigt, beiFortschritt: (e) => werte.push(fortschritt(p, e, 50)) });
    expect(werte[0]).toBeGreaterThan(0);
    for (let i = 1; i < werte.length; i++) expect(werte[i]).toBeGreaterThanOrEqual(werte[i - 1]!);
    expect(werte.at(-1)).toBe(1);
  });

  it('Fehler brechen nichts ab; ein neuer Versuch lädt nur, was fehlte', async () => {
    const p = planeVorladen(eingabe({ ersteSzene: ['a', 'b', 'c'] })).stufe1;
    const erledigt = new Set<string>();
    const geladen: string[] = [];
    let kaputt = true;
    const lader = async (x: Posten): Promise<void> => {
      if (x.schluessel === 'b' && kaputt) throw new Error('weg');
      geladen.push(x.schluessel);
    };
    const fehler = await ladeStufe(p, lader, { gleichzeitig: 2, erledigt });
    expect(fehler.map((f) => f.posten.schluessel)).toEqual(['b']);
    expect(fortschritt(p, erledigt)).toBeLessThan(1);
    kaputt = false;
    geladen.length = 0;
    expect(await ladeStufe(p, lader, { gleichzeitig: 2, erledigt })).toEqual([]);
    expect(geladen).toEqual(['b']);
    expect(fortschritt(p, erledigt)).toBe(1);
  });

  it('lädt höchstens so viele Posten zugleich wie erlaubt', async () => {
    const p = planeVorladen(eingabe({ bald: Array.from({ length: 12 }, (_, i) => `b${i}`) })).stufe2;
    let jetzt = 0, hoechstens = 0;
    await ladeStufe(p, async () => {
      hoechstens = Math.max(hoechstens, ++jetzt);
      await new Promise((ok) => setTimeout(ok, 1));
      jetzt--;
    }, { gleichzeitig: 2, erledigt: new Set() });
    expect(hoechstens).toBe(2);
  });

  it('Schriften: lateinische Teilmengen und Ziffern ja, andere Schriftsysteme nein', () => {
    expect(schriftGebraucht('U+0-10FFFF')).toBe(true);
    expect(schriftGebraucht('U+0000-00FF, U+0131, U+0152-0153')).toBe(true);
    expect(schriftGebraucht('U+0030-0039')).toBe(true);
    expect(schriftGebraucht('U+0100-02BA, U+1E00-1E9F')).toBe(false);
    expect(schriftGebraucht('U+0102-0103, U+0110-0111, U+1EA0-1EF9')).toBe(false);
    expect(deckt('U+00??', 0x41)).toBe(true);
  });

  it('Bedarfsbilder gezielt nachladen: ohne Doppelte und Daten-URLs, merkt Geladenes und bricht bei Fehlern nicht ab', async () => {
    const posten = bedarfsPosten(['a', 'b', 'a', 'inline'], (id) => (id === 'inline' ? 'data:image/webp;base64,xx' : `/${id}.webp`));
    expect(posten.map((p) => [p.schluessel, p.art, p.dekodieren])).toEqual([
      ['/a.webp', 'bild', true],
      ['/b.webp', 'bild', true],
    ]);

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const geladen: string[] = [];
      const erledigt = new Set<string>();
      let kaputt = true;
      const lader = async (p: Posten): Promise<void> => {
        if (p.schluessel === '/b.webp' && kaputt) throw new Error('netz');
        geladen.push(p.schluessel);
      };
      const fehler = await ladeBedarfsbilder(['a', 'b', 'a'], { zuUrl: (id) => `/${id}.webp`, lader, erledigt });
      expect(fehler.map((f) => f.posten.schluessel)).toEqual(['/b.webp']);
      expect(geladen).toEqual(['/a.webp']);
      expect(warn).toHaveBeenCalledTimes(1);

      // Zweiter Aufruf lädt nur das fehlgeschlagene Bild nach, nicht das schon geladene
      kaputt = false;
      geladen.length = 0;
      const danach = await ladeBedarfsbilder(['a', 'b'], { zuUrl: (id) => `/${id}.webp`, lader, erledigt });
      expect(danach).toEqual([]);
      expect(geladen).toEqual(['/b.webp']);
    } finally {
      warn.mockRestore();
    }
  });
});
