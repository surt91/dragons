/** „Laden und ersetzen“ und der Start nach einer Umstellung: Der alte Stand geht nie verloren, ohne dass der Spieler es weiß. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type Spielstand, neuesSpiel, serialisiere } from '@drachen/kern';
import type { Ablage, Buendel } from '../src/lib/platz-ablage.ts';
import type { Sicherung } from '../src/lib/sicherungen.ts';
import type { Speicher } from '../src/lib/speicher.ts';
import { ERSTER_PLATZ, platzSchluessel } from '../src/lib/platz-schluessel.ts';

const SCHLUESSEL = platzSchluessel('spielstand', ERSTER_PLATZ);
const alt: Spielstand = { ...neuesSpiel(1), woche: 30 };
const neu: Spielstand = { ...neuesSpiel(2), woche: 4 };

/** Browserspeicher, der Werte über `grenze` Zeichen ablehnt. */
function speicher(): Speicher & { grenze: number } {
  const daten = new Map<string, string>();
  return {
    grenze: Infinity,
    getItem: (k) => daten.get(k) ?? null,
    setItem(k, v) {
      if (v.length > this.grenze) throw Object.assign(new Error('Speicher voll'), { name: 'QuotaExceededError' });
      daten.set(k, v);
    },
    removeItem: (k) => void daten.delete(k),
  };
}

let ablage: ReturnType<typeof speicher>;
/** Stände in IndexedDB; `null`: Es gibt sie in diesem Browser nicht. */
let gestuete: Map<string, Buendel> | null;
let portraets: Record<string, string>;
let portraetsPassen: boolean;
let gesichert: Sicherung[];
let sichernGelingt: boolean;

/** Der Stand, mit dem der nächste Start beginnt. */
const imBrowser = (): string | undefined => ablage.getItem(SCHLUESSEL) ?? gestuete?.get(ERSTER_PLATZ)?.daten.spielstand;

/** Der Store hält seinen Zustand im Modul: je Fall frisch, mit `alt` im Browser. */
async function starte() {
  const { spiel } = await import('../src/lib/spiel.svelte.ts');
  await spiel.vorbereiten();
  const { uebernehmeSpielstandPaket } = await import('../src/lib/datei.ts');
  return { spiel, uebernehmeSpielstandPaket, texte: () => spiel.meldungen.map((m) => m.text).join(' ') };
}

beforeEach(() => {
  vi.resetModules();
  ablage = speicher();
  gestuete = new Map();
  portraets = { D1: 'data:image/alt' };
  portraetsPassen = true;
  gesichert = [];
  sichernGelingt = true;
  vi.stubGlobal('localStorage', ablage);
  // Die Runen übersetzt erst der Bau der App; hier genügen einfache Werte
  vi.stubGlobal('$state', Object.assign(<T>(v: T): T => v, { raw: <T>(v: T): T => v }));
  ablage.setItem(SCHLUESSEL, serialisiere(alt));
  const da = (): Map<string, Buendel> => {
    if (!gestuete) throw new Error('Kein IndexedDB');
    return gestuete;
  };
  vi.doMock('../src/lib/platz-ablage.ts', () => ({
    browserAblage: {
      liste: async () => [...da().keys()],
      hole: async (id) => da().get(id) ?? null,
      lege: async (b) => void da().set(b.id, b),
      loesche: async (id) => void da().delete(id),
    } satisfies Ablage,
  }));
  vi.doMock('../src/lib/portraetspeicher.ts', () => ({
    ersetzePortraets: async (neue: Record<string, string>) => {
      portraets = portraetsPassen ? neue : {};
      return portraetsPassen;
    },
  }));
  vi.doMock('../src/lib/sicherungen.ts', async (original) => ({
    ...(await original<typeof import('../src/lib/sicherungen.ts')>()),
    sichereMitFrist: async (s: Sicherung) => {
      // Zum Zeitpunkt der Sicherung steht der alte Stand noch im Browser
      expect(imBrowser()).toContain(alt.gestuet.name);
      if (sichernGelingt) gesichert.push(s);
      return sichernGelingt;
    },
  }));
});

describe('Start', () => {
  it('lädt den Stand aus der Ablage, wenn im Browserspeicher keiner nachgetragen ist', async () => {
    const { spiel } = await starte();
    expect(await spiel.uebernehmeStand(neu, false)).toBe(true);
    vi.resetModules();
    const zweiter = await starte();
    expect(zweiter.spiel.stand).toEqual(neu);
    expect(zweiter.texte()).toBe('');
  });
});

describe('Laden und ersetzen', () => {
  it('sichert den alten Stand und speichert den neuen sofort', async () => {
    const { spiel } = await starte();
    expect(spiel.stand.woche).toBe(30);
    expect(await spiel.uebernehmeStand(neu, false)).toBe(true);
    expect(gesichert.map((x) => [x.anlass, x.woche])).toEqual([['ersetzt', 30]]);
    expect(imBrowser()).toBe(serialisiere(neu));
    expect(ablage.getItem(SCHLUESSEL)).toBeNull();
    expect(spiel.stand).toEqual(neu);
  });

  it('ohne Sicherung bleibt der alte Stand, außer der Spieler hat ihn als Datei', async () => {
    sichernGelingt = false;
    const { spiel, texte } = await starte();
    expect(await spiel.uebernehmeStand(neu, false)).toBe(false);
    expect(spiel.stand.woche).toBe(30);
    expect(texte()).toMatch(/zuerst als Datei/);
    expect(await spiel.uebernehmeStand(neu, true)).toBe(true);
    expect(spiel.stand.woche).toBe(4);
  });

  it('bei vollem Speicher bleiben Stand und Bilder die alten', async () => {
    const { spiel, uebernehmeSpielstandPaket, texte } = await starte();
    gestuete = null;
    ablage.grenze = 100;
    const paket = { stand: neu, atelier: { portraets: { D1: 'data:image/neu' }, dekos: [] } } as unknown as Parameters<typeof uebernehmeSpielstandPaket>[0];
    expect(await uebernehmeSpielstandPaket(paket, false)).toBe(false);
    expect(texte()).toMatch(/voll/);
    expect(spiel.stand.woche).toBe(30);
    expect(imBrowser()).toBe(serialisiere(alt));
    expect(portraets).toEqual({ D1: 'data:image/alt' });
  });

  it('passen nur die Bilder nicht, gilt der neue Stand ohne fremde Bilder', async () => {
    const { spiel, uebernehmeSpielstandPaket, texte } = await starte();
    portraetsPassen = false;
    const paket = { stand: neu, atelier: { portraets: { D1: 'data:image/neu' }, dekos: [] } } as unknown as Parameters<typeof uebernehmeSpielstandPaket>[0];
    expect(await uebernehmeSpielstandPaket(paket, false)).toBe(true);
    expect(spiel.stand.woche).toBe(4);
    expect(portraets).toEqual({});
    expect(texte()).toMatch(/Einige Atelier-Bilder/);
  });
});

describe('Neue Spielversion', () => {
  /** Tut so, als hätte eine Migration den gespeicherten Stand umgestellt. */
  const alsUmgestellt = (): void => {
    vi.doMock('@drachen/kern', async (original) => {
      const kern = await original<typeof import('@drachen/kern')>();
      return { ...kern, leseSpielstand: (text: string) => ({ ...kern.leseSpielstand(text), vonVersion: kern.SPIELSTAND_VERSION - 1 }) };
    });
  };

  it('sichert den alten Text, wie er war, bevor etwas gespeichert wird', async () => {
    alsUmgestellt();
    const { spiel, texte } = await starte();
    vi.doUnmock('@drachen/kern');
    expect(gesichert).toMatchObject([{ anlass: 'umstellung', woche: 30, text: serialisiere(alt) }]);
    expect(texte()).toBe('');
  });

  it('sagt es, wenn die Sicherung nicht gelingt; ohne Umstellung sichert der Start nichts', async () => {
    sichernGelingt = false;
    alsUmgestellt();
    const erster = await starte();
    expect(erster.texte()).toMatch(/ließ sich nicht sichern/);
    vi.doUnmock('@drachen/kern');
    vi.resetModules();
    const zweiter = await starte();
    expect(zweiter.texte()).toBe('');
    expect(gesichert).toEqual([]);
  });
});

describe('Dauerhafter Speicher', () => {
  it('fragt nur, wenn es noch nicht zugesagt ist, und verträgt Browser ohne die Schnittstelle', async () => {
    const { bitteUmDauerspeicher } = await import('../src/lib/dauerspeicher.ts');
    const persist = vi.fn(async () => true);
    expect(await bitteUmDauerspeicher({ persisted: async () => true, persist })).toBe(true);
    expect(persist).not.toHaveBeenCalled();
    expect(await bitteUmDauerspeicher({ persisted: async () => false, persist })).toBe(true);
    expect(persist).toHaveBeenCalledOnce();
    expect(await bitteUmDauerspeicher(null)).toBe(false);
  });
});
