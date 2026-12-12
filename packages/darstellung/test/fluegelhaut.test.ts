/**
 * Flügelhaut (figur/fluegelhaut.ts, F5): Der hintere Membranansatz B und der Rand am Rücken bleiben in allen
 * Bewegungen am Rumpf, Arm und Handgelenk folgen dem Innenglied. Eigenschaften, keine Pixel.
 */
import { type ArtId, REFERENZ_AUSSEHEN } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import { fingerPunkt, fluegelName } from '../src/geometrie/fluegel.ts';
import type { Punkt } from '../src/geometrie/vektor.ts';
import { BEWEGUNGEN, stellung } from '../src/figur/bewegung.ts';
import { type FluegelGlieder, type Form, gliederfigur } from '../src/figur/gliederung.ts';
import { type NetzEcke, eckeInStellung } from '../src/figur/haut.ts';
import { auf } from '../src/figur/matrix.ts';
import { type Loesung, loese } from '../src/figur/stellung.ts';

const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];
const BILDER = 12;
const FAELLE = ARTEN.flatMap((art) => (['stehend', 'fliegend'] as const).map((haltung) => [`${art} ${haltung}`, gliederfigur(REFERENZ_AUSSEHEN[art], { haltung })] as const))
  .filter(([, g]) => g.fluegel.length > 0);

/** Lage eines Ruhepunkts p der Flügelhaut: im Keil (R, unten_k, unten_k+1), der ihn enthält, baryzentrisch abgebildet. */
function hautPunkt(netz: readonly NetzEcke[], l: Loesung, p: Punkt): Punkt | null {
  for (let k = 0; k + 1 < netz.length; k++) {
    const a = netz[k]!, b = netz[k + 1]!, A = a.oben, B = a.unten, C = b.unten;
    const det = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
    const u = ((p[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (p[1] - A[1])) / det;
    const v = ((B[0] - A[0]) * (p[1] - A[1]) - (p[0] - A[0]) * (B[1] - A[1])) / det;
    if (u < -1e-9 || v < -1e-9 || u + v > 1 + 1e-9) continue;
    const zA = eckeInStellung(l, a, A), zB = eckeInStellung(l, a, B), zC = eckeInStellung(l, b, C);
    return [zA[0] + u * (zB[0] - zA[0]) + v * (zC[0] - zA[0]), zA[1] + u * (zB[1] - zA[1]) + v * (zC[1] - zA[1])];
  }
  return null;
}
const abstand = (a: Punkt, b: Punkt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe('Flügelhaut', () => {
  it('Fleischflügel haben eine Haut, die Knochenflügel des Skeletts nicht', () => {
    for (const art of ARTEN) {
      expect(gliederfigur(REFERENZ_AUSSEHEN[art]).fluegel.every((r) => r.haut !== null)).toBe(true);
      expect(gliederfigur(REFERENZ_AUSSEHEN[art], { skelett: true }).fluegel.every((r) => r.haut === null)).toBe(true);
    }
  });

  it.each(FAELLE)('%s: Fächer ringsum um R, Gewichte zwischen 0 und 1, Ansatz am Rumpf, Arm am Innenglied', (_, g) => {
    for (const r of g.fluegel) {
      const n = r.haut!, erst = n[0]!, letzt = n[n.length - 1]!;
      expect(n.every((e) => e.w >= 0 && e.w <= 1 && e.teil === g.leib[r.eltern] && e.nachbar === r.innen)).toBe(true);
      const richtung = (e: NetzEcke): number => Math.atan2(e.unten[1] - e.oben[1], e.unten[0] - e.oben[0]);
      expect(Math.abs(Math.sin(richtung(erst) - richtung(letzt)))).toBeLessThan(1e-9);
      expect(Math.cos(richtung(erst) - richtung(letzt))).toBeGreaterThan(0);
      expect(n.every((e) => abstand(e.oben, r.fluegel.R) < 1e-9)).toBe(true);
      expect(erst.w).toBe(0);
      expect(letzt.w).toBe(0);
    }
  });

  it.each(FAELLE)('%s: hinterer Ansatz B und Rücken bleiben am Rumpf, Ellbogen und Handgelenk am Innenglied – in allen Bewegungen', (_, g) => {
    const st = g.geo.statur;
    const fehler: string[] = [];
    const pruefe = (r: FluegelGlieder, l: Loesung, wo: string): void => {
      const f = r.fluegel, rumpf = l.zeichnen[g.leib[r.eltern]!]!, innen = l.zeichnen[r.innen]!;
      const amRuecken = [0.25, 0.5, 0.75, 1].map((u): Punkt => [f.R[0] + (f.B[0] - f.R[0]) * u, f.R[1] + (f.B[1] - f.R[1]) * u]);
      for (const p of amRuecken) {
        const q = hautPunkt(r.haut!, l, p);
        if (!q || abstand(q, auf(rumpf, p)) > 0.5 * st) fehler.push(`${wo}: Rücken ${q ? abstand(q, auf(rumpf, p)).toFixed(1) : 'außerhalb'}`);
      }
      for (const p of [f.E, f.W]) {
        const q = hautPunkt(r.haut!, l, p);
        if (!q || abstand(q, auf(innen, p)) > 0.5 * st) fehler.push(`${wo}: Arm ${q ? abstand(q, auf(innen, p)).toFixed(1) : 'außerhalb'}`);
      }
    };
    for (const b of BEWEGUNGEN.filter((x) => x.haltung === g.haltung)) {
      for (let k = 0; k < BILDER; k++) {
        const t = (b.dauer * k) / BILDER, l = loese(g, stellung(g, b.id, t));
        for (const r of g.fluegel) pruefe(r, l, `${b.id} t=${t.toFixed(2)} ${r.fluegel.fern ? 'fern' : 'nah'}`);
      }
    }
    expect(fehler.slice(0, 5)).toEqual([]);
  });

  it.each(FAELLE)('%s: Flügelfinger-Bogen liegt ohne Lücke auf der Membran und innerhalb der Hand-Schnittformen', (_, g) => {
    const inKapsel = (p: Punkt, fo: Form): boolean => {
      if (fo.art !== 'kapsel') return false;
      const dx = fo.b[0] - fo.a[0], dy = fo.b[1] - fo.a[1];
      const l2 = dx * dx + dy * dy;
      const t = l2 > 1e-9 ? Math.max(0, Math.min(1, ((p[0] - fo.a[0]) * dx + (p[1] - fo.a[1]) * dy) / l2)) : 0;
      const r = fo.ra + (fo.rb - fo.ra) * t;
      return Math.hypot(p[0] - (fo.a[0] + dx * t), p[1] - (fo.a[1] + dy * t)) <= r;
    };
    for (const r of g.fluegel) {
      const f = r.fluegel, name = fluegelName(f);
      // Membran-Vorderkante (Feld 0, erster Strahl i = 0, Mitte j = 6 von 12) deckt sich mit fingerPunkt(W, F[0], 0.5)
      const haut0 = g.plan.befehle.find((b) => b.name === `${name}-haut0`);
      expect(haut0, `${name}-haut0`).toBeDefined();
      const pMembran: Punkt = [haut0!.netz.pos[6 * 2]!, haut0!.netz.pos[6 * 2 + 1]!];
      expect(abstand(pMembran, fingerPunkt(f.W, f.F[0]!, 0.5))).toBeLessThan(1e-4);
      // Jeder gebogene Fingerknochen bleibt vollständig in den Schnittformen der Hand (kein Anschnitt in der Mitte)
      if (r.hand >= 0) {
        const formen = g.teile[r.hand]!.formen!;
        for (const kn of f.knochen.slice(2)) {
          for (const u of [0.1, 0.25, 0.5, 0.75, 0.9]) {
            const p = fingerPunkt(kn.von, kn.bis, u);
            expect(formen.some((fo) => inKapsel(p, fo)), `${name} Finger u=${u}`).toBe(true);
          }
        }
      }
    }
  });
});
