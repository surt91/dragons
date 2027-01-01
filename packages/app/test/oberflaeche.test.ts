/**
 * Regeln der Oberfläche im Stil „Zuchtbuch“ (Arbeitspaket 6, design/grafik/papiertheater-umsetzung.md 5.3), soweit sie
 * sich ohne Browser prüfen lassen. Die Prüfung am Bildschirm (Lineatur gegen Schrift, Zeiger je Element, Kontrast)
 * macht die Oberflächenprüfung mit Playwright (`pruefung/oberflaeche.pw.ts`).
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { bereiteStartVor, festtagInWoche, neuesSpiel, setzeFuehrung, veranstaltungFuer } from '@drachen/kern';
import { Browserverlauf } from './browserverlauf.ts';
import { DEMOS } from '../src/lib/demo.ts';
import type { FensterAuftrag } from '../src/lib/fenster.ts';
import { kapitaelchenErlaubt, kapKlasse } from '../src/lib/komponenten/kapitaelchen.ts';

const roh = (q: Record<string, string>): [string, string][] => Object.entries(q).map(([p, t]) => [p.replace('../src/', ''), t]);
/** CSS roh lesen: Vitest liefert `?raw` für CSS leer (CSS-Verarbeitung), deshalb über das Dateisystem von Node. */
interface Fs { readFileSync(pfad: URL, kodierung: 'utf8'): string }
const fs = (globalThis as unknown as { process: { getBuiltinModule(n: string): Fs } }).process.getBuiltinModule('node:fs');
const STILE: [string, string][] = ['grundlagen.css', 'bausteine.css', 'spiel.css']
  .map((n) => [`stil/${n}`, fs.readFileSync(new URL(`../src/stil/${n}`, import.meta.url), 'utf8')]);
const SVELTE = roh(import.meta.glob<string>('../src/**/*.svelte', { query: '?raw', import: 'default', eager: true }));
const ZEIGER = roh(import.meta.glob<string>('../src/stil/zeiger/*.png', { query: '?inline', import: 'default', eager: true }));
const ZEIGER_HERKUNFT = roh(import.meta.glob<string>('../src/stil/zeiger/*.json', { query: '?raw', import: 'default', eager: true }));
const PAPIER = roh(import.meta.glob<string>('../src/stil/papier/*.webp', { query: '?url', import: 'default', eager: true }));
const PAPIER_HERKUNFT = roh(import.meta.glob<string>('../src/stil/papier/*.json', { query: '?raw', import: 'default', eager: true }));
const DATEIEN = new Set(Object.keys(import.meta.glob('../src/stil/**/*.{woff2,webp,png}')).map((p) => p.replace('../src/stil/', './')));

const stil = (name: string): string => STILE.find(([p]) => p === `stil/${name}`)![1];

/** Breite und Höhe aus dem Kopf einer PNG-Datei (data-URL). */
function pngGroesse(dataUrl: string): [number, number] {
  const b = atob(dataUrl.split(',')[1]!);
  const u32 = (i: number) => ((b.charCodeAt(i) << 24) | (b.charCodeAt(i + 1) << 16) | (b.charCodeAt(i + 2) << 8) | b.charCodeAt(i + 3)) >>> 0;
  return [u32(16), u32(20)];
}

describe('Kapitälchen und „ß“', () => {
  it('IM Fell English SC nur ohne „ß“ (der Schnitt setzt es als „SS“)', () => {
    expect(kapitaelchenErlaubt('Baupläne')).toBe(true);
    expect(kapitaelchenErlaubt('Schließen')).toBe(false);
    expect(kapitaelchenErlaubt('GROẞ')).toBe(false);
    expect(kapKlasse('Jahreswertung der Gestüte')).toBe('kap');
    expect(kapKlasse('Große Sonnenwiese')).toBe('');
  });

  it('keine synthetischen Kapitälchen; die SC-Schrift steht nur in Regeln für .kap (Titel, Absender, Zettel)', () => {
    const komponenten = SVELTE.filter(([p]) => p.startsWith('fenster/') || p.startsWith('lib/komponenten/') || p.startsWith('buehne/Leiste'));
    for (const [datei, text] of [...STILE, ...komponenten]) {
      expect(text, datei).not.toMatch(/font-variant:\s*small-caps/);
      for (const m of text.matchAll(/([^{}]*)\{[^{}]*var\(--schrift-kap\)[^{}]*\}/g)) {
        if (/--schrift-kap:/.test(m[0])) continue;
        expect(m[1], `${datei}: ${m[1]!.trim()}`).toMatch(/\.kap\b/);
      }
    }
  });
});

describe('Mauszeiger im Stil (Abnahmekriterium „Oberfläche“ 6)', () => {
  const grundlagen = stil('grundlagen.css');
  const zeiger = [...grundlagen.matchAll(/--zeiger-([a-z]+):\s*url\('\.\/zeiger\/([a-z]+)\.png'\)\s*(\d+)\s+(\d+)/g)];

  it('jeder Zeiger ist ein Bild im Stil, 32 × 32 px, mit Herkunft und Hotspot im Bild', () => {
    const namen = zeiger.map((z) => z[1]);
    for (const pflicht of ['pfeil', 'benutzen', 'gesperrt', 'text', 'ansehen', 'gehen', 'sprechen', 'warten', 'ziehen', 'greifen', 'hoehe', 'ziel']) {
      expect(namen).toContain(pflicht);
    }
    for (const [, , datei, x, y] of zeiger) {
      const bild = ZEIGER.find(([p]) => p === `stil/zeiger/${datei}.png`);
      expect(bild, datei).toBeDefined();
      expect(pngGroesse(bild![1])).toEqual([32, 32]);
      expect(ZEIGER_HERKUNFT.some(([p]) => p === `stil/zeiger/${datei}.json`), `Herkunft zu ${datei}`).toBe(true);
      expect(Number(x)).toBeLessThan(32);
      expect(Number(y)).toBeLessThan(32);
    }
  });

  it('nirgends ein Systemzeiger: jedes cursor in Stilen und Komponenten nutzt eine Zeiger-Variable', () => {
    for (const [datei, text] of [...STILE, ...SVELTE]) {
      for (const m of text.matchAll(/(?<![-\w])cursor:\s*([^;}]+)/g)) {
        expect(m[1]!.trim(), `${datei}: cursor: ${m[1]}`).toMatch(/^var\(--zeiger-[a-z]+\)( !important)?$/);
      }
    }
  });

  it('Schilder und Hängeschilder (HTML) der Bühne bleiben über der Lesegrenze (--schrift-mindestens, Buehne.svelte)', () => {
    const schriften = [...stil('spiel.css').matchAll(/^\.raumbuehne (?:\.ebene\.schilder > )?\.schild[^{]*\{([^}]*)\}/gm)].flatMap((m) => [...m[1]!.matchAll(/font: ([^;]+);/g)].map((f) => f[1]!));
    expect(schriften.length).toBeGreaterThanOrEqual(4);
    for (const f of schriften) expect(f).toContain('var(--schrift-mindestens');
  });

  it('gesperrte Bedienelemente, Beschriftungen und Textfelder haben eigene Zeiger', () => {
    expect(grundlagen).toMatch(/:disabled[^{]*\{\s*cursor: var\(--zeiger-gesperrt\)/);
    expect(grundlagen).toMatch(/input\[type='text'\][^{]*\{\s*cursor: var\(--zeiger-text\)/);
    expect(grundlagen).toMatch(/\nlabel \{\s*cursor: var\(--zeiger-pfeil\)/);
  });
});

describe('Texturen und Schriften', () => {
  it('jede generierte Textur hat ihre Herkunft (Prompt, Seed; Nano Banana kennt keinen Seed) als JSON daneben', () => {
    expect(PAPIER.length).toBeGreaterThanOrEqual(10);
    for (const [bild] of PAPIER) {
      const json = PAPIER_HERKUNFT.find(([p]) => p === bild.replace(/\.webp$/, '.json'));
      expect(json, bild).toBeDefined();
      const h = JSON.parse(json![1]) as { prompt?: string; seed?: number; modell?: string };
      expect(h.prompt, bild).toBeTruthy();
      if (!h.modell?.startsWith('Nano Banana')) expect(typeof h.seed, bild).toBe('number');
    }
  });

  it('jede Datei, auf die die Stile verweisen, gibt es', () => {
    for (const [datei, text] of STILE) {
      for (const m of text.matchAll(/url\('(\.\/[^']+)'\)/g)) expect(DATEIEN.has(m[1]!), `${datei}: ${m[1]}`).toBe(true);
    }
  });

  it('keine Lineatur als durchgehendes Hintergrundbild (Zeilenlinien sitzen unter Zeilen, nie hinter Schrift)', () => {
    for (const [datei, text] of STILE) {
      expect(text, datei).not.toMatch(/repeating-linear-gradient\(\s*(to bottom|to top|180deg|0deg)/);
    }
  });
});

describe('Bühne ohne Rahmen und ohne Beschnitt', () => {
  it('zeigt immer die volle Höhe; breite Formate zeigen mehr vom Raum, der Rest ist Füllung', async () => {
    const { buehnePassen, begrenzeBlick, blickGrenzen } = await import('../src/lib/komponenten/buehnenpassung.ts');
    // 1600 × 900 mit Leiste (836 hoch), Raum ohne Panorama: volle Höhe, seitlich Füllung
    const p = buehnePassen(1600, 836, 1600);
    expect(p.skala).toBeCloseTo(836 / 900, 6);
    expect(p.oben).toBeCloseTo(0, 6);
    expect(p.sicht).toBe(1600);
    expect(p.links).toBeGreaterThan(0);
    // derselbe Bildschirm, Raum mit 200 Bühnenpixeln Seitenreserve: zeigt mehr davon statt Füllung
    const q = buehnePassen(1600, 836, 1600 + 400);
    expect(q.sicht).toBeCloseTo(1600 / (836 / 900), 6);
    expect(q.links).toBeCloseTo(0, 6);
    // Panorama in 1920 × 1016: mehr Breite
    const r = buehnePassen(1920, 1016, 3000);
    expect(r.sicht).toBeCloseTo(1920 / (1016 / 900), 6);
    // schmales Format (1280 × 960): ganze Breite des Kerns, Füllung oben und unten, nie beschnitten
    const s = buehnePassen(1280, 960, 1600);
    expect(s.sicht).toBe(1600);
    expect(s.oben).toBeGreaterThan(0);
    // Blick: Welt mit Reserve läuft von −reserve bis breite + reserve; kleiner als die Sicht → mittig
    expect(blickGrenzen(1600, 200, 1700)).toEqual({ min: -200, max: 100 });
    expect(begrenzeBlick(-500, 1600, 0, 1600)).toBeCloseTo(0, 9);
    // Panorama mit Reserve nur links (Kontor): scrollt links in die Reserve, rechts bis zum Bildende
    expect(blickGrenzen(2500, { links: 344, rechts: 0 }, 1600)).toEqual({ min: -344, max: 900 });
    // 21:9: die ganze Welt (2844) ist breiter als die Sicht, es bleibt ein Rest zum Scrollen
    const w = buehnePassen(2560, 1016, 2844);
    expect(w.sicht).toBeLessThan(2844);
    expect(blickGrenzen(2500, { links: 344, rechts: 0 }, w.sicht).max).toBeGreaterThan(-344);
    // passt die Welt ganz hinein, steht sie mittig – auch bei ungleicher Reserve
    expect(blickGrenzen(1600, { links: 300, rechts: 0 }, 2000)).toEqual({ min: -350, max: -350 });
  });
});

describe('Fensterstapel und Oberfläche (oberflaeche.svelte.ts)', () => {
  type OberflaecheTyp = typeof import('../src/lib/oberflaeche.svelte.ts').oberflaeche;
  type SpielTyp = typeof import('../src/lib/spiel.svelte.ts').spiel;
  let oberflaeche: OberflaecheTyp;
  let spiel: SpielTyp;
  const browser = new Browserverlauf('');
  const gesichert = new Map<string, unknown>();

  const merkeUndSetze = (schluessel: string, wert: unknown): void => {
    const g = globalThis as Record<string, unknown>;
    gesichert.set(schluessel, g[schluessel]);
    g[schluessel] = wert;
  };

  beforeAll(async () => {
    // Minimale Laufzeit-Stubs für Svelte-5-Runes und Browser-Globals ohne DOM
    const stateStub = Object.assign(<T>(v: T): T => v, { raw: <T>(v: T): T => v });
    merkeUndSetze('$state', stateStub);
    for (const [k, v] of Object.entries(browser.globale)) merkeUndSetze(k, v);
    merkeUndSetze('matchMedia', () => ({ matches: true }));
    ({ oberflaeche } = await import('../src/lib/oberflaeche.svelte.ts'));
    ({ spiel } = await import('../src/lib/spiel.svelte.ts'));
  });

  afterAll(() => {
    const g = globalThis as Record<string, unknown>;
    for (const [k, v] of gesichert) {
      if (v === undefined) delete g[k];
      else g[k] = v;
    }
  });

  beforeEach(() => {
    oberflaeche.schliesseAlle();
    oberflaeche.status = null;
    spiel.meldungen = [];
  });

  it('eine Raumfigur sagt bei jedem Öffnen etwas anderes, auch wenn ihr Hotspot denselben Auftrag wiederverwendet', async () => {
    const { stadtspruch } = await import('../src/lib/spruchwahl.ts');
    const auftrag = { art: 'haendler' } as const;
    let voriger = '';
    for (let i = 0; i < 20; i++) {
      oberflaeche.oeffne(auftrag);
      const { text } = stadtspruch('rieke');
      expect(text).not.toBe(voriger);
      expect(stadtspruch('rieke').text, 'solange das Fenster offen ist').toBe(text);
      voriger = text;
      oberflaeche.schliesse();
    }
  });

  it('oeffne, oben, schliesse und schliesseAlle verwalten den Stapel in LIFO-Reihenfolge', () => {
    expect(oberflaeche.oben).toBeUndefined();
    oberflaeche.status = 'Hinweis';
    oberflaeche.oeffne({ art: 'post' });
    expect(oberflaeche.status).toBeNull();
    expect(oberflaeche.oben).toEqual({ art: 'post' });

    oberflaeche.oeffne({ art: 'finanzen' });
    expect(oberflaeche.fenster).toEqual([{ art: 'post' }, { art: 'finanzen' }]);
    expect(oberflaeche.oben).toEqual({ art: 'finanzen' });

    oberflaeche.schliesse();
    expect(oberflaeche.fenster).toEqual([{ art: 'post' }]);

    oberflaeche.schliesseAlle();
    expect(oberflaeche.fenster).toEqual([]);
    expect(oberflaeche.oben).toBeUndefined();
  });

  it('schliesseOberstes nutzt die Logik, die das gezeigte Fenster angemeldet hat', () => {
    // wie der Einstieg: schließt und öffnet das nächste Fenster
    oberflaeche.oeffne({ art: 'einstieg' });
    const abmelden = oberflaeche.meldeSchliessweg(() => {
      oberflaeche.schliesse();
      oberflaeche.oeffne({ art: 'jahreszeit' });
    });
    oberflaeche.schliesseOberstes();
    expect(oberflaeche.fenster).toEqual([{ art: 'jahreszeit' }]);

    // Der Einstieg ist noch nicht abgebaut: Seine Logik gilt nicht für das nachgerückte Fenster
    oberflaeche.schliesseOberstes();
    expect(oberflaeche.fenster).toEqual([]);
    abmelden();
  });

  it('die Logik eines abgebauten Fensters bleibt nicht hängen, seine späte Abmeldung löscht keine neue', () => {
    let alt = 0;
    let neu = 0;
    oberflaeche.oeffne({ art: 'post' });
    const altAb = oberflaeche.meldeSchliessweg(() => alt++);
    altAb();
    oberflaeche.schliesseOberstes();
    expect([alt, oberflaeche.fenster.length]).toEqual([0, 0]);

    oberflaeche.oeffne({ art: 'post' });
    const zweitesAb = oberflaeche.meldeSchliessweg(() => alt++);
    oberflaeche.ersetze({ art: 'kalender' });
    const neuAb = oberflaeche.meldeSchliessweg(() => neu++);
    zweitesAb();
    oberflaeche.schliesseOberstes();
    expect([alt, neu]).toEqual([0, 1]);
    neuAb();
  });

  it('ein Fenster darüber verdeckt die Logik des unteren, bis es wieder oben liegt und sich neu anmeldet', () => {
    let unten = 0;
    oberflaeche.oeffne({ art: 'gruenden' });
    const ab = oberflaeche.meldeSchliessweg(() => unten++);
    oberflaeche.oeffne({ art: 'handbuch' });
    oberflaeche.schliesseOberstes();
    expect(oberflaeche.fenster).toEqual([{ art: 'gruenden' }]);
    expect(unten).toBe(0);
    ab();
    const wiederAb = oberflaeche.meldeSchliessweg(() => unten++);
    oberflaeche.schliesseOberstes();
    expect(unten).toBe(1);
    wiederAb();
  });

  it('jedes Fenster steckt in Fenster.svelte und meldet so seinen Schließweg an; Esc und Klick daneben umgehen ihn nicht', () => {
    const fenster = SVELTE.filter(([p]) => /^fenster\/.+Fenster\.svelte$/.test(p));
    expect(fenster.length).toBeGreaterThan(50);
    for (const [datei, text] of fenster) expect(text, datei).toMatch(/<Fenster\s/);
    const quelle = (name: string): string => SVELTE.find(([p]) => p === name)![1];
    expect(quelle('App.svelte')).not.toContain('oberflaeche.schliesse()');
    expect(quelle('fenster/Fenster.svelte')).not.toMatch(/onclick=\{onschliessen\}/);
  });

  it('ein geänderter Entwurf: Klick daneben schließt nicht, × und Esc fragen, „Verwerfen“ geht den Weg des Fensters', () => {
    let geaendert = false;
    let geschlossen = 0;
    oberflaeche.oeffne({ art: 'plaene' });
    const ab = oberflaeche.meldeSchliessweg(() => { geschlossen++; oberflaeche.schliesse(); });
    const entwurfAb = oberflaeche.meldeEntwurf(() => geaendert);

    geaendert = true;
    oberflaeche.klickDaneben();
    expect([oberflaeche.fenster.length, oberflaeche.verwerfenFrage]).toEqual([1, null]);
    oberflaeche.schliesseOberstes();
    expect([geschlossen, oberflaeche.verwerfenFrage]).toEqual([0, 'Deine Eingaben gehen verloren.']);
    // derselbe Weg noch einmal (Esc in der Rückfrage) heißt „weiter bearbeiten“
    oberflaeche.schliesseOberstes();
    expect([oberflaeche.fenster.length, oberflaeche.verwerfenFrage]).toEqual([1, null]);
    oberflaeche.schliesseOberstes();
    oberflaeche.verwerfeEntwurf();
    expect([geschlossen, oberflaeche.fenster.length, oberflaeche.verwerfenFrage]).toEqual([1, 0, null]);

    // Wieder auf dem Anfang: nichts zu fragen
    geaendert = false;
    oberflaeche.oeffne({ art: 'plaene' });
    oberflaeche.klickDaneben();
    expect([geschlossen, oberflaeche.fenster.length]).toEqual([2, 0]);
    entwurfAb();
    ab();
  });

  it('der Weg des Spielers überspringt keine Folge und keinen Entwurf, der des Programms gilt immer', () => {
    let getan = 0;
    const versuche = (): number => { oberflaeche.vomSpieler('Stall', () => getan++); return getan; };
    expect(versuche()).toBe(1);
    oberflaeche.oeffne({ art: 'post' });
    expect(versuche()).toBe(2);

    // auch unter einem anderen Fenster hält die Begrüßung auf
    oberflaeche.oeffne({ art: 'einstieg' });
    oberflaeche.oeffne({ art: 'brief', briefId: 'B1' });
    expect(oberflaeche.abweisung).toBeNull();
    expect(versuche()).toBe(2);
    expect(oberflaeche.abweisung).toBe('„Stall“ geht gerade nicht: Begrüßung noch offen.');
    oberflaeche.betrete('stall');
    expect([oberflaeche.fenster.length, oberflaeche.sperre, oberflaeche.abweisung]).toEqual([0, null, null]);

    let geaendert = false;
    oberflaeche.oeffne({ art: 'plaene' });
    const ab = oberflaeche.meldeEntwurf(() => geaendert);
    expect(versuche()).toBe(3);
    geaendert = true;
    expect(versuche()).toBe(3);
    expect(oberflaeche.abweisung).toBe('„Stall“ geht gerade nicht: Entwurf noch offen.');
    ab();
  });

  it('unter einem anderen Fenster bleibt stehen, was der Spieler schon gesehen hat, aber kein Minispiel', () => {
    const gezeigt = (f: FensterAuftrag): (() => void) => { oberflaeche.oeffne(f); return oberflaeche.meldeSchliessweg(() => oberflaeche.schliesse()); };
    const ab = [
      gezeigt({ art: 'post' }), gezeigt({ art: 'uebungslauf', drachenId: 'D1', ziel: { disziplin: 'schau' } }), gezeigt({ art: 'minispiel', startId: 'S1' }),
    ];
    oberflaeche.oeffne({ art: 'halt' }); // im selben Zug verdeckt, nie gezeigt
    oberflaeche.oeffne({ art: 'jahreszeit' });
    expect(oberflaeche.aufgebaut.map((f) => f.art)).toEqual(['post', 'jahreszeit']);
    for (const weg of ab) weg();
  });

  it('Tasten, Leiste und Tutorial-Karte gehen den Weg des Spielers', () => {
    const quelle = (name: string): string => SVELTE.find(([p]) => p === name)![1];
    for (const name of ['App.svelte', 'buehne/Leiste.svelte', 'lib/komponenten/TutorialLeiste.svelte']) {
      expect(quelle(name), name).not.toMatch(/on(click|keydown)=\{\(\) => oberflaeche\.(betrete|oeffne|gehe|weiter)\(/);
      expect(quelle(name), name).toContain('oberflaeche.vomSpieler(');
    }
  });

  it('dedupliziert identische Fenster und holt sie nach oben', () => {
    oberflaeche.oeffne({ art: 'post' });
    oberflaeche.oeffne({ art: 'kalender' });
    oberflaeche.oeffne({ art: 'post' });
    expect(oberflaeche.fenster).toEqual([{ art: 'kalender' }, { art: 'post' }]);
  });

  it('ersetze tauscht nur das oberste Fenster aus', () => {
    oberflaeche.oeffne({ art: 'post' });
    oberflaeche.oeffne({ art: 'kalender' });
    oberflaeche.ersetze({ art: 'brief', briefId: 'B1' });
    expect(oberflaeche.fenster).toEqual([{ art: 'post' }, { art: 'brief', briefId: 'B1' }]);
  });

  it('ersetze legt kein Fenster doppelt in den Stapel', () => {
    oberflaeche.oeffne({ art: 'anschlagbrett' });
    oberflaeche.oeffne({ art: 'ergebnis', festtagId: 'J1-W2' });
    oberflaeche.ersetze({ art: 'anschlagbrett' });
    expect(oberflaeche.fenster).toEqual([{ art: 'anschlagbrett' }]);
  });

  it('oeffneBrief unterscheidet normale Briefe und Bindungsmomente', () => {
    oberflaeche.oeffneBrief({ id: 'B1', art: 'mitteilung' });
    expect(oberflaeche.oben).toEqual({ art: 'brief', briefId: 'B1' });
    oberflaeche.oeffneBrief({ id: 'B2', art: 'bindungsmoment' });
    expect(oberflaeche.oben).toEqual({ art: 'bindungsmoment', briefId: 'B2' });
  });

  it('fuehreAus und gehe wechseln Räume (schließen Fenster) und öffnen Ziel-Fenster', () => {
    oberflaeche.oeffne({ art: 'finanzen' });
    oberflaeche.fuehreAus({ art: 'raum', raum: 'kontor' });
    expect(oberflaeche.fenster).toEqual([]);
    expect(browser.adresse).toBe('#/kontor');

    oberflaeche.gehe({ raum: 'stall', fenster: { art: 'anschlagbrett' } });
    expect(browser.adresse).toBe('#/stall');
    expect(oberflaeche.fenster).toEqual([{ art: 'anschlagbrett' }]);
  });

  it('ersetzeOderOeffne über festtagWeiter ersetzt ein laufendes Minispiel, stapelt aber über wegklickbarem Fenster', () => {
    // Woche 1 ist der erste Festtag (Frühlingsfest, wocheImJahr 2 = woche 1)
    const basis = { ...neuesSpiel(42), woche: 1 };
    const f = festtagInWoche(basis.woche)!;
    const drache = Object.values(basis.drachen).find((d) => d.status === 'stall')!;
    const v = veranstaltungFuer(basis, f.id, 'dorf', 'schau', drache.id)!;
    const { stand, vorbereitung } = bereiteStartVor(basis, v.id, drache.id, { fuehrung: 'selbst' });
    spiel.stand = stand;

    // Nicht wegklickbares Minispiel oben → wird vom Ergebnis (bzw. Preisverleihung) ersetzt
    oberflaeche.oeffne({ art: 'anschlagbrett' });
    oberflaeche.oeffne({ art: 'minispiel', startId: vorbereitung.start.id });
    oberflaeche.festtagWeiter(f.id, oberflaeche.werteStart(vorbereitung.start.id, 0.4)!.momente);
    expect(oberflaeche.fenster.some((x) => x.art === 'minispiel')).toBe(false);
    expect(oberflaeche.fenster[0]).toEqual({ art: 'anschlagbrett' });
    expect(oberflaeche.oben).toEqual({ art: 'ergebnis', festtagId: f.id });

    // Wegklickbares Fenster oben → bleibt erhalten, Ergebnis kommt obendrauf
    oberflaeche.schliesseAlle();
    oberflaeche.oeffne({ art: 'anschlagbrett' });
    oberflaeche.trageAus(f.id);
    expect(oberflaeche.fenster[0]).toEqual({ art: 'anschlagbrett' });
    expect(oberflaeche.oben).toEqual({ art: 'ergebnis', festtagId: f.id });
  });

  it('Wartet nach dem eigenen Start ein Kampf des Personals, kommt erst das Zuschauen; gewertet wird er nur einmal', () => {
    const { stand } = DEMOS.kampf();
    const start = stand.wettbewerb.offeneStarts.find((x) => x.fuehrung === 'selbst')!;
    spiel.stand = setzeFuehrung(stand, start.id, 'personal');
    oberflaeche.schliesseAlle();
    oberflaeche.festtagWeiter(start.festtag, []);
    expect(oberflaeche.oben).toEqual({ art: 'zuschauen', startId: start.id });
    const vorher = spiel.stand.wettbewerb.ergebnisse.length;
    expect(oberflaeche.startWartet(start.festtag)).toBe(true);
    const ausgang = oberflaeche.werteStart(start.id, 'coach')!;
    expect(ausgang.weiter).toBe(false);
    expect(oberflaeche.startWartet(start.festtag)).toBe(false);
    oberflaeche.festtagWeiter(start.festtag, ausgang.momente);
    expect(spiel.stand.wettbewerb.ergebnisse.length).toBe(vorher + 1);
    expect(oberflaeche.fenster.some((x) => x.art === 'zuschauen')).toBe(false);
    expect(oberflaeche.fenster).toContainEqual({ art: 'ergebnis', festtagId: start.festtag });
    oberflaeche.schliesseAlle();
  });

  it('nach einem Festtag führt kein Raumwechsel an Ergebnis und Szenen vorbei, beim Nachschlagen schon', () => {
    const basis = { ...neuesSpiel(42), woche: 1 };
    const f = festtagInWoche(basis.woche)!;
    const drache = Object.values(basis.drachen).find((d) => d.status === 'stall')!;
    const v = veranstaltungFuer(basis, f.id, 'dorf', 'schau', drache.id)!;
    const { stand, vorbereitung } = bereiteStartVor(basis, v.id, drache.id, { fuehrung: 'selbst' });
    spiel.stand = stand;
    let getan = 0;
    const versuche = (): number => { oberflaeche.vomSpieler('Stall', () => getan++); return getan; };

    oberflaeche.oeffne({ art: 'minispiel', startId: vorbereitung.start.id });
    oberflaeche.festtagWeiter(f.id, oberflaeche.werteStart(vorbereitung.start.id, 1)!.momente);
    expect(versuche()).toBe(0);
    expect(oberflaeche.abweisung).toBe('„Stall“ geht gerade nicht: Festtag noch nicht zu Ende.');
    // verdeckte Szenen werden erst aufgebaut, wenn sie an der Reihe sind
    expect(oberflaeche.aufgebaut).toHaveLength(1);
    while (oberflaeche.fenster.length > 1) {
      expect([oberflaeche.festtagWartet, versuche()]).toEqual([true, 0]);
      oberflaeche.schliesseOberstes();
    }
    expect([oberflaeche.festtagWartet, versuche()]).toEqual([false, 0]);
    oberflaeche.schliesseOberstes();
    expect([oberflaeche.sperre, versuche()]).toEqual([null, 1]);

    // dasselbe Ergebnis, später am Anschlagbrett nachgeschlagen
    oberflaeche.oeffne({ art: 'ergebnis', festtagId: f.id });
    expect(versuche()).toBe(2);
  });

  it('Füllt eine Spielbühne den Bildschirm, warten Meldungen und bleiben danach ihre volle Zeit stehen', () => {
    vi.useFakeTimers();
    try {
      for (const m of spiel.meldungen) spiel.entferneMeldung(m.id);
      oberflaeche.schliesseAlle();
      expect(() => oberflaeche.meldeFuellend()).toThrow();
      oberflaeche.oeffne({ art: 'minispiel', startId: 'S1' });
      expect(oberflaeche.buehneFuellt).toBe(false);
      const zurueck = oberflaeche.meldeFuellend();
      expect([oberflaeche.buehneFuellt, spiel.meldungenWarten]).toEqual([true, true]);
      spiel.melde('Unterwegs', 'erfolg');
      vi.advanceTimersByTime(60_000);
      expect(spiel.meldungen.map((m) => m.text)).toEqual(['Unterwegs']);
      // Ein Fenster über dem Spiel holt die Leiste zurück
      oberflaeche.oeffne({ art: 'handbuch' });
      expect(oberflaeche.buehneFuellt).toBe(false);
      oberflaeche.schliesse();
      zurueck();
      expect([oberflaeche.buehneFuellt, spiel.meldungenWarten]).toEqual([false, false]);
      vi.advanceTimersByTime(5000);
      expect(spiel.meldungen).toHaveLength(1);
      vi.advanceTimersByTime(1500);
      expect(spiel.meldungen).toHaveLength(0);
    } finally {
      vi.useRealTimers();
      oberflaeche.schliesseAlle();
    }
  });

  it('Meldungen werden auf höchstens 4 begrenzt und lassen sich einzeln entfernen', () => {
    for (let i = 1; i <= 6; i++) spiel.melde(`Meldung ${i}`, 'fehler');
    expect(spiel.meldungen.map((m) => m.text)).toEqual(['Meldung 3', 'Meldung 4', 'Meldung 5', 'Meldung 6']);
    const ersteId = spiel.meldungen[0]!.id;
    spiel.entferneMeldung(ersteId);
    expect(spiel.meldungen.map((m) => m.text)).toEqual(['Meldung 4', 'Meldung 5', 'Meldung 6']);
  });
});
