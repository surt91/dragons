/**
 * Beinhaut (figur/beinhaut.ts): Gewichte, Gelenke und Netz als Eigenschaften, ohne Pixel. Geprüft für alle Arten in
 * Stand-, Flug- und Kampfstellungen, beim Gehen, Liegen und Schlafen.
 */
import { type ArtId, REFERENZ_AUSSEHEN } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import type { Punkt } from '../src/geometrie/vektor.ts';
import { type Bewegung, stellung } from '../src/figur/bewegung.ts';
import { type Gliederfigur, gliederfigur } from '../src/figur/gliederung.ts';
import { eckeInStellung, hautInStellung } from '../src/figur/haut.ts';
import { auf } from '../src/figur/matrix.ts';
import { type Loesung, loese } from '../src/figur/stellung.ts';

const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];
const STAND: [Bewegung, number][] = [
  ['still', 0], ['gehen', 0.1], ['gehen', 0.35], ['gehen', 0.6], ['gehen', 0.85], ['liegen', 1], ['schlafen', 0], ['schlafen', 1.4],
  ['schlafen', 3.2], ['kampfstand', 2], ['vorstoss', 0.8], ['abwehr', 0.6], ['schweifhieb', 0.7], ['niedergesunken', 2], ['fressen', 1.5],
];
const FLUG: [Bewegung, number][] = [['fliegen', 0], ['fliegen', 0.4], ['gleiten', 1]];
const FAELLE = ARTEN.flatMap((art) => [
  [`${art} stehend`, gliederfigur(REFERENZ_AUSSEHEN[art]), STAND] as const,
  [`${art} fliegend`, gliederfigur(REFERENZ_AUSSEHEN[art], { haltung: 'fliegend' }), FLUG] as const,
]).filter(([, g]) => g.beine.length > 0);

const loesungen = (g: Gliederfigur, st: readonly [Bewegung, number][]): Loesung[] => st.map(([b, t]) => loese(g, stellung(g, b, t)));
const nah = (a: Punkt, b: Punkt, eps = 1e-6): boolean => Math.hypot(a[0] - b[0], a[1] - b[1]) < eps;
/** Doppelte Fläche mit Vorzeichen. */
const flaeche = (v: readonly Punkt[]): number => v.reduce((s, a, i) => { const b = v[(i + 1) % v.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0);

describe('Beinhaut', () => {
  it('Fleischbeine haben eine Haut, die Knochenbeine des Skeletts nicht', () => {
    for (const art of ARTEN) {
      const g = gliederfigur(REFERENZ_AUSSEHEN[art]);
      expect(g.beine.every((b) => b.haut !== null)).toBe(true);
      expect(gliederfigur(REFERENZ_AUSSEHEN[art], { skelett: true }).beine.every((b) => b.haut === null)).toBe(true);
    }
  });

  it.each(FAELLE)('%s: Gewichte zwischen 0 und 1, nur an Ober-, Unterschenkel und Fuß, stetig von Glied zu Glied', (_, g) => {
    for (const b of g.beine) {
      const netz = b.haut!.netz, teile = new Set([b.oben, b.unten, b.fuss]);
      expect(netz[0]!.teil).toBe(b.oben);
      expect(netz[netz.length - 1]!.teil).toBe(b.fuss);
      let vorher = 0, glied = b.oben;
      for (const e of netz) {
        expect(e.w).toBeGreaterThanOrEqual(0);
        expect(e.w).toBeLessThanOrEqual(1);
        expect(teile.has(e.teil) && teile.has(e.nachbar)).toBe(true);
        // die Gewichte wandern nur vorwärts: Oberschenkel → Unterschenkel → Fuß
        const wert = [b.oben, b.unten, b.fuss].indexOf(e.teil) + e.w;
        expect(wert).toBeGreaterThanOrEqual(vorher - 1e-9);
        vorher = wert;
        glied = e.w >= 1 ? e.nachbar : e.teil;
      }
      expect(glied).toBe(b.fuss);
    }
  });

  it.each(FAELLE)('%s: Knie und Fußgelenk der Haut fallen in jeder Stellung mit den Gelenken der Lösung zusammen', (_, g, st) => {
    for (const l of loesungen(g, st)) {
      for (const b of g.beine) {
        const keile = b.haut!.netz.filter((e) => e.um);
        expect(keile.length).toBeGreaterThanOrEqual(6);
        for (const e of keile) {
          const gelenk = e.teil === b.oben ? b.bein.knie : b.bein.knoechel;
          expect(nah(e.um!, gelenk)).toBe(true);
          const innen = nah(e.oben, gelenk) ? e.oben : e.unten;
          expect(nah(innen, gelenk)).toBe(true);
          const soll = auf(l.zeichnen[e.teil]!, gelenk);
          expect(nah(soll, auf(l.zeichnen[e.nachbar]!, gelenk), 1e-6)).toBe(true);
          expect(nah(eckeInStellung(l, e, innen), soll, 1e-6)).toBe(true);
        }
      }
    }
  });

  it.each(FAELLE)('%s: keine Scheibe klappt in einer Stellung um', (_, g, st) => {
    const ls = loesungen(g, st);
    for (const b of g.beine) {
      const netz = b.haut!.netz, ruhe = netz.map((e) => [e.oben, e.unten] as const);
      for (const l of ls) {
        const lage = hautInStellung(netz, l);
        // Bei der Wende ist die Figur gespiegelt: dann kehren sich alle Flächen gemeinsam um
        const M = l.zeichnen[b.oben]!, spiegel = Math.sign(M[0] * M[3] - M[1] * M[2]);
        for (let k = 0; k + 1 < netz.length; k++) {
          // die zwei Dreiecke, aus denen `zeichneHaut` die Scheibe zeichnet
          const dreiecke = [[0, 1, 2], [1, 3, 2]] as const;
          const q = [ruhe[k]![0], ruhe[k]![1], ruhe[k + 1]![0], ruhe[k + 1]![1]];
          const z = [lage[k]![0], lage[k]![1], lage[k + 1]![0], lage[k + 1]![1]];
          for (const d of dreiecke) {
            const a = flaeche(d.map((i) => q[i]!));
            if (Math.abs(a) < 1e-6) continue;
            expect(Math.sign(flaeche(d.map((i) => z[i]!)))).toBe(Math.sign(a) * spiegel);
          }
        }
      }
    }
  });

  it.each(FAELLE)('%s: das Netz deckt Ober- und Unterschenkel in Ruhe', (_, g) => {
    for (const b of g.beine) {
      const { netz, formen } = b.haut!;
      const stuecke: Punkt[][] = [];
      for (let k = 0; k + 1 < netz.length; k++) {
        stuecke.push([netz[k]!.oben, netz[k]!.unten, netz[k + 1]!.oben], [netz[k]!.unten, netz[k + 1]!.unten, netz[k + 1]!.oben]);
      }
      const gedeckt = (p: Punkt): boolean => stuecke.some((d) => {
        const s = d.map((a, i) => { const c = d[(i + 1) % 3]!; return (c[0] - a[0]) * (p[1] - a[1]) - (c[1] - a[1]) * (p[0] - a[0]); });
        return s.every((x) => x >= -1e-6) || s.every((x) => x <= 1e-6);
      });
      // Punkte auf dem Rand der Kapseln (Kreise an beiden Enden und die Mantellinien dazwischen)
      for (const f of formen) {
        for (let t = 0; t <= 1; t += 0.125) {
          const m: Punkt = [f.a[0] + (f.b[0] - f.a[0]) * t, f.a[1] + (f.b[1] - f.a[1]) * t], r = f.ra + (f.rb - f.ra) * t;
          for (let w = 0; w < 16; w++) {
            const p: Punkt = [m[0] + r * Math.cos((w * Math.PI) / 8), m[1] + r * Math.sin((w * Math.PI) / 8)];
            expect(gedeckt(p), `${b.oben} ${t} ${w}`).toBe(true);
          }
        }
      }
    }
  });

  it('gleiche Figur, gleiches Netz', () => {
    const a = gliederfigur(REFERENZ_AUSSEHEN.glutdrache).beine.map((b) => b.haut);
    const b = gliederfigur(REFERENZ_AUSSEHEN.glutdrache).beine.map((b) => b.haut);
    expect(a).toEqual(b);
  });
});
