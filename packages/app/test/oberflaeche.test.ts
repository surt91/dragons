/**
 * Regeln der Oberfläche im Stil „Zuchtbuch“ (Arbeitspaket 6, design/grafik/papiertheater-umsetzung.md 5.3), soweit sie
 * sich ohne Browser prüfen lassen. Die Prüfung am Bildschirm (Lineatur gegen Schrift, Zeiger je Element, Kontrast)
 * macht die Oberflächenprüfung mit Playwright (`pruefung/oberflaeche.pw.ts`).
 */
import { describe, expect, it } from 'vitest';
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

  it('gesperrte Bedienelemente, Beschriftungen und Textfelder haben eigene Zeiger', () => {
    expect(grundlagen).toMatch(/:disabled[^{]*\{\s*cursor: var\(--zeiger-gesperrt\)/);
    expect(grundlagen).toMatch(/input\[type='text'\][^{]*\{\s*cursor: var\(--zeiger-text\)/);
    expect(grundlagen).toMatch(/\nlabel \{\s*cursor: var\(--zeiger-pfeil\)/);
  });
});

describe('Texturen und Schriften', () => {
  it('jede generierte Textur hat ihre Herkunft (Prompt, Seed) als JSON daneben', () => {
    expect(PAPIER.length).toBeGreaterThanOrEqual(10);
    for (const [bild] of PAPIER) {
      const json = PAPIER_HERKUNFT.find(([p]) => p === bild.replace(/\.webp$/, '.json'));
      expect(json, bild).toBeDefined();
      const h = JSON.parse(json![1]) as { prompt?: string; seed?: number };
      expect(h.prompt, bild).toBeTruthy();
      expect(typeof h.seed, bild).toBe('number');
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
