/**
 * Bildteile der Übersicht überdecken einander nicht unzulässig – in jeder Kombination der Ausbaustufen und in jeder
 * Jahreszeit (Rückmeldung 2026-11-17: Der Trainingsplatz lag hinter dem Grasfleck des Kontors, der seinen Zaun mit harter
 * Kante abschnitt).
 *
 * Gemessen an den nicht durchsichtigen Flächen (`umrisse.json`, geschrieben von `werkzeuge/raeume/umrisse.py`), nicht
 * an den Rechtecken: Labor und Kontor, Stall und Bruthaus überlappen schon als Rechtecke, und das Dach des vorderen steht
 * dort zu Recht vor dem Fuß des hinteren. Zulässig ist eine Überdeckung deshalb nur, wo die obere Hälfte des vorderen
 * Bilds (Dach, Turm, Rauch) die untere Hälfte des hinteren (Sockel, Bodenfleck) verdeckt. Der Trainingsplatz und der
 * Briefkasten sind flach und haben kein Dach: Sie halten zu jedem Gebäude Abstand.
 */
import { describe, expect, it } from 'vitest';
import { type Spielstand, gebaeudeInfo } from '@drachen/kern';
import { DEMOS } from '../src/lib/demo.ts';
import { BILDER } from '../src/raeume/bilder.ts';
import { objektRahmen, objektZ } from '../src/raeume/geometrie.ts';
import { HOF_GEBAEUDE } from '../src/raeume/hof.ts';
import { szeneFuer } from '../src/raeume/index.ts';
import type { Objekt } from '../src/raeume/typen.ts';
import UMRISSE from './umrisse.json';

interface Umriss { breite: number; hoehe: number; sha256: string; zeilen: number[][] }
const { raster: RASTER, umrisse: U } = UMRISSE as unknown as { raster: number; umrisse: Record<string, Umriss> };

/** Abstand (Bühnenpixel), den flache Bildteile zu jedem anderen halten. */
const ABSTAND = 8;
/** Bildteile ohne Dach: dürfen nichts überdecken und nicht überdeckt werden. */
const FLACH = new Set(['trainingsplatz']);

type BildObjekt = Extract<Objekt, { art: 'bild' }>;

/** Fläche eines Bildteils auf der Bühne: Rechteck in ganzen Bühnenpixeln, je Pixel 1 = nicht durchsichtig. */
interface Flaeche { x0: number; y0: number; b: number; h: number; px: Uint8Array; z: number; id: string; bild: string }

const flaechen = new Map<string, Flaeche>();
function flaeche(o: BildObjekt): Flaeche {
  const r = objektRahmen(o)!;
  const schluessel = `${o.bild}@${r.x0},${r.y0},${r.x1},${r.y1}`;
  const alt = flaechen.get(schluessel);
  if (alt) return { ...alt, z: objektZ(o), id: o.id };
  const u = U[o.bild];
  if (!u) throw new Error(`${o.bild} fehlt in umrisse.json: python3 -I werkzeuge/raeume/umrisse.py`);
  const x0 = Math.floor(r.x0), y0 = Math.floor(r.y0);
  const b = Math.ceil(r.x1) - x0, h = Math.ceil(r.y1) - y0;
  const px = new Uint8Array(b * h);
  for (let y = 0; y < h; y++) {
    const v = Math.floor(((y0 + y + 0.5 - r.y0) / (r.y1 - r.y0)) * u.hoehe / RASTER);
    const laeufe = u.zeilen[v];
    if (!laeufe) continue;
    for (let x = 0; x < b; x++) {
      const zelle = Math.floor(((x0 + x + 0.5 - r.x0) / (r.x1 - r.x0)) * u.breite / RASTER);
      for (let i = 0; i < laeufe.length; i += 2) if (zelle >= laeufe[i]! && zelle < laeufe[i + 1]!) { px[y * b + x] = 1; break; }
    }
  }
  const f = { x0, y0, b, h, px, z: objektZ(o), id: o.id, bild: o.bild };
  flaechen.set(schluessel, f);
  return f;
}

const an = (f: Flaeche, x: number, y: number): boolean =>
  x >= f.x0 && y >= f.y0 && x < f.x0 + f.b && y < f.y0 + f.h && f.px[(y - f.y0) * f.b + (x - f.x0)] === 1;

/** Unzulässige Berührungen zweier Bildteile (Bühnenpixel), mit dem ersten Fundort. */
function befund(a: Flaeche, b: Flaeche): { pixel: number; ort: [number, number] | null } {
  const flach = FLACH.has(a.id) || FLACH.has(b.id);
  const rand = flach ? ABSTAND : 0;
  const [vorn, hinten] = a.z >= b.z ? [a, b] : [b, a];
  let pixel = 0;
  let ort: [number, number] | null = null;
  const x0 = Math.max(a.x0, b.x0) - rand, x1 = Math.min(a.x0 + a.b, b.x0 + b.b) + rand;
  const y0 = Math.max(a.y0, b.y0) - rand, y1 = Math.min(a.y0 + a.h, b.y0 + b.h) + rand;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if (!an(vorn, x, y)) continue;
    let trifft = false;
    for (let dy = -rand; dy <= rand && !trifft; dy++) for (let dx = -rand; dx <= rand && !trifft; dx++) trifft = an(hinten, x + dx, y + dy);
    if (!trifft) continue;
    // Dach vor Sockel: obere Hälfte des vorderen über der unteren Hälfte des hinteren
    if (!flach && (y - vorn.y0) / vorn.h <= 0.5 && (y - hinten.y0) / hinten.h >= 0.5) continue;
    pixel++;
    ort ??= [x, y];
  }
  return { pixel, ort };
}

const STUFEN = [1, 2, 3] as const;
/** Erste Woche je Jahreszeit (Jahr 1): Frühling, Sommer, Herbst, Winter. */
const WOCHEN = { fruehling: 2, sommer: 8, herbst: 14, winter: 20 } as const;
const demo = DEMOS.trainingsplatz().stand;

function stand(stufen: readonly number[], woche: number): Spielstand {
  const gebaeude = { ...demo.gebaeude };
  HOF_GEBAEUDE.forEach((g, i) => { gebaeude[g.id] = stufen[i]!; });
  return { ...demo, woche, gebaeude };
}

function* alleStufen(n: number): Generator<number[]> {
  if (n === 0) { yield []; return; }
  for (const rest of alleStufen(n - 1)) for (const s of STUFEN) yield [...rest, s];
}

/** Größe eines Ortsschilds (Bühnenpixel, aufgerundet; `.schild` in stil/spiel.css) und Platz des Raumtitels, auch vierzeilig. */
const SCHILD = { hoehe: 52, mindestens: 156, rand: 48, zeichen: 11 };
const TITEL = { x0: 788 - 145, x1: 788 + 145, y0: 10, y1: 152 };

describe('Übersicht: Ortsschilder (Taste H)', () => {
  it('verdecken weder einander noch den Raumtitel, in jeder Kombination der Ausbaustufen und jeder Jahreszeit', () => {
    const fehler = new Set<string>();
    for (const woche of Object.values(WOCHEN)) for (const stufen of alleStufen(HOF_GEBAEUDE.length)) {
      const kaesten = szeneFuer('hof', stand(stufen, woche)).schilder.map((s) => {
        const b = Math.max(SCHILD.mindestens, SCHILD.rand + SCHILD.zeichen * s.text.length);
        return { id: s.id, x0: s.x - b / 2, x1: s.x + b / 2, y0: s.y - SCHILD.hoehe / 2, y1: s.y + SCHILD.hoehe / 2 };
      });
      expect(kaesten).toHaveLength(HOF_GEBAEUDE.length + 3);
      const alle = [{ id: 'titel', ...TITEL }, ...kaesten];
      for (const [i, a] of alle.entries()) for (const b of alle.slice(i + 1)) {
        if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) fehler.add(`${a.id} / ${b.id}`);
      }
    }
    expect([...fehler]).toEqual([]);
  });
});

describe('Übersicht: Bildteile überdecken einander nicht', () => {
  it('die Umrisse gehören zu den gelieferten Bildern (sonst: python3 -I werkzeuge/raeume/umrisse.py)', () => {
    interface Fs { readFileSync(pfad: URL): Uint8Array }
    interface Krypto { createHash(a: 'sha256'): { update(d: Uint8Array): { digest(k: 'hex'): string } } }
    const p = (globalThis as unknown as { process: { getBuiltinModule(n: string): unknown } }).process;
    const fs = p.getBuiltinModule('node:fs') as Fs;
    const krypto = p.getBuiltinModule('node:crypto') as Krypto;
    const sprites = Object.entries(BILDER).filter(([k, e]) => k.startsWith('hof/') && e.art === 'sprite');
    for (const [k] of sprites) expect(U[k], k).toBeDefined();
    for (const [k, e] of Object.entries(BILDER).filter(([k]) => k in U)) {
      const daten = fs.readFileSync(new URL(`../src/raeume/bilder/${e.datei}`, import.meta.url));
      expect(krypto.createHash('sha256').update(daten).digest('hex'), k).toBe(U[k]!.sha256);
      expect([U[k]!.breite, U[k]!.hoehe], k).toEqual([e.breite, e.hoehe]);
    }
  });

  it('in jeder Kombination der Ausbaustufen und jeder Jahreszeit, mit Trainingsplatz und Briefkasten', () => {
    const fehler: string[] = [];
    const geprueft = new Set<string>();
    let szenen = 0;
    for (const [zeit, woche] of Object.entries(WOCHEN)) for (const stufen of alleStufen(HOF_GEBAEUDE.length)) {
      const s = stand(stufen, woche);
      for (const [i, g] of HOF_GEBAEUDE.entries()) expect(gebaeudeInfo(s, g.id).stufe).toBe(stufen[i]);
      const objekte = szeneFuer('hof', s).objekte.filter((o): o is BildObjekt => o.art === 'bild');
      expect(objekte.map((o) => o.id)).toContain('trainingsplatz');
      szenen++;
      const fl = objekte.map(flaeche);
      for (let i = 0; i < fl.length; i++) for (let j = i + 1; j < fl.length; j++) {
        const [a, b] = [fl[i]!, fl[j]!];
        const paar = `${a.bild}@${a.x0},${a.y0}|${b.bild}@${b.x0},${b.y0}`;
        if (geprueft.has(paar)) continue;
        geprueft.add(paar);
        const { pixel, ort } = befund(a, b);
        if (pixel > 0) fehler.push(`${zeit} ${a.bild} / ${b.bild}: ${pixel} px, erstes bei ${ort}`);
      }
    }
    expect(szenen).toBe(4 * 3 ** HOF_GEBAEUDE.length);
    expect(fehler).toEqual([]);
  });

  it('erkennt die Lage vor der Rückmeldung als Fehler (Trainingsplatz am Kontor)', () => {
    const s = stand([1, 1, 1, 3], WOCHEN.sommer);
    const objekte = szeneFuer('hof', s).objekte.filter((o): o is BildObjekt => o.art === 'bild');
    const kontor = flaeche(objekte.find((o) => o.id === 'gebaeude-kontor')!);
    const tp = objekte.find((o) => o.id === 'trainingsplatz')!;
    const alt = flaeche({ ...tp, x: 294, y: 561, b: 168 });
    expect(befund(alt, kontor).pixel).toBeGreaterThan(0);
  });
});
