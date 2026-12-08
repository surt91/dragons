/**
 * Halsende unter dem Kopf: Wo der Hals von hinten an den Kopf kommt, darf das Stück hinter dem Kopfgelenk (samt
 * Schuppen bzw. Wirbelkette darauf) nie über den Umriss des gemalten Kopfes hinausragen – in keiner Pose, in keiner
 * Kampfphase der Gliederfigur und bei keiner Art. Geprüft wird geometrisch im Kopfbild: Jede Ecke des Halsende-Netzes,
 * zurückgerechnet in Bildkoordinaten des Kopfes, liegt im gemalten Umriss und auf der behaltenen Seite des Schnitts.
 */
import { type Aussehen, type ArtId, REFERENZ_AUSSEHEN } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import { BOXTUER_VARIANTEN, POSEN } from '../src/geometrie/haltung.ts';
import { bauen } from '../src/geometrie/bauen.ts';
import type { Punkt } from '../src/geometrie/vektor.ts';
import { gliederfigur } from '../src/figur/gliederung.ts';
import { loese } from '../src/figur/stellung.ts';
import { stellung } from '../src/figur/bewegung.ts';
import { KAMPF_BEWEGUNG, kampfStellung } from '../src/figur/kampf.ts';
import { KAMPF_BEWEGUNGEN } from '../src/figur/kampf-namen.ts';
import { TEILE } from '../src/teile/index.ts';
import { KOPF_SCHNITT, SKELETT_KOPF_SCHNITT, schnittAbstand, schnittFlaeche } from '../src/teile/kopf-schnitt.ts';
import type { UV } from '../src/teile/manifest.ts';
import { HALSENDE_BEFEHL, KOPF_TEIL, type PlanOptionen, type Zeichenplan, zeichenplan } from '../src/webgl/plan.ts';

const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];
const GRAUSCHWINGE: Aussehen = { ...REFERENZ_AUSSEHEN.glutdrache, kopfTyp: 'schlank' };

interface Fall { name: string; a: Aussehen; skelett: boolean }
const FAELLE: Fall[] = [
  ...ARTEN.map((art) => ({ name: art, a: REFERENZ_AUSSEHEN[art], skelett: false })),
  { name: 'Grauschwinge', a: GRAUSCHWINGE, skelett: true },
];

/** Alle Haltungen des Zeichenplans; Stand und Flug zusätzlich mit Hals von hinten, wie die Gliederfigur sie baut. */
function planOptionen(f: Fall): { name: string; o: PlanOptionen }[] {
  const liste: { name: string; o: PlanOptionen }[] = [
    ...POSEN.map((pose) => ({ name: pose, o: { pose } })),
    ...BOXTUER_VARIANTEN.map((variante) => ({ name: `boxtuer ${variante}`, o: { pose: 'boxtuer' as const, variante } })),
    ...(['stehend', 'fliegend'] as const).map((pose) => {
      const geo = bauen(f.a, { pose });
      return { name: `${pose} (Figur)`, o: { geometrie: { ...geo, kopf: { ...geo.kopf, ansatz: 'hinten' as const } } } };
    }),
  ];
  return liste.map(({ name, o }) => ({ name, o: { ...o, skelett: f.skelett } }));
}

/** Welt → Kopfbild (u, v), affin aus dem Netz des gemalten Kopfes (starr, solange der Hals von hinten kommt). */
function bildVon(plan: Zeichenplan, schnauzeAb: number): (p: Punkt) => UV {
  const kopf = plan.befehle.find((b) => b.name === 'kopf');
  if (!kopf) throw new Error('kein Kopf im Plan');
  const n = kopf.netz;
  const ecken: { p: Punkt; uv: UV }[] = [];
  for (let i = 0; i < n.pos.length / 2; i++) {
    if (n.uv[2 * i]! < schnauzeAb) ecken.push({ p: [n.pos[2 * i]!, n.pos[2 * i + 1]!], uv: [n.uv[2 * i]!, n.uv[2 * i + 1]!] });
  }
  // drei weit auseinander liegende Ecken
  const a = ecken[0]!;
  const b = ecken.reduce((m, e) => (Math.hypot(e.p[0] - a.p[0], e.p[1] - a.p[1]) > Math.hypot(m.p[0] - a.p[0], m.p[1] - a.p[1]) ? e : m));
  const flaeche = (e: { p: Punkt }): number => Math.abs((b.p[0] - a.p[0]) * (e.p[1] - a.p[1]) - (b.p[1] - a.p[1]) * (e.p[0] - a.p[0]));
  const c = ecken.reduce((m, e) => (flaeche(e) > flaeche(m) ? e : m));
  const det = (b.p[0] - a.p[0]) * (c.p[1] - a.p[1]) - (b.p[1] - a.p[1]) * (c.p[0] - a.p[0]);
  const bild = (p: Punkt): UV => {
    const s = ((p[0] - a.p[0]) * (c.p[1] - a.p[1]) - (p[1] - a.p[1]) * (c.p[0] - a.p[0])) / det;
    const t = ((b.p[0] - a.p[0]) * (p[1] - a.p[1]) - (b.p[1] - a.p[1]) * (p[0] - a.p[0])) / det;
    return [a.uv[0] + s * (b.uv[0] - a.uv[0]) + t * (c.uv[0] - a.uv[0]), a.uv[1] + s * (b.uv[1] - a.uv[1]) + t * (c.uv[1] - a.uv[1])];
  };
  // Die Abbildung ist wirklich starr: alle Ecken des Kopfes passen
  for (const e of ecken) {
    const r = bild(e.p);
    expect(Math.hypot(r[0] - e.uv[0], r[1] - e.uv[1])).toBeLessThan(1e-3);
  }
  return bild;
}

/** Abstand (Bildhöhen) eines Bildpunkts zum Vieleck, 0 innen. */
function ausserhalb(uv: UV, p: readonly UV[], seiten: number): number {
  let drin = false, d = Infinity;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ui, vi] = p[i]!, [uj, vj] = p[j]!;
    if (vi > uv[1] !== vj > uv[1] && uv[0] < ((uj - ui) * (uv[1] - vi)) / (vj - vi) + ui) drin = !drin;
    const ax = ui * seiten, bx = uj * seiten, px = uv[0] * seiten;
    const dx = bx - ax, dy = vj - vi;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (uv[1] - vi) * dy) / Math.max(1e-12, dx * dx + dy * dy)));
    d = Math.min(d, Math.hypot(px - ax - t * dx, uv[1] - vi - t * dy));
  }
  return drin ? 0 : d;
}

/** Größter Überstand (Bildhöhen) des Halsendes über Umriss bzw. Schnitt des Kopfes; null, wenn der Hals von unten kommt. */
function ueberstand(f: Fall, plan: Zeichenplan): { umriss: number; schnitt: number; ecken: number } | null {
  if (plan.kopfAnsatz !== 'hinten') {
    expect(plan.halsGelenk).toBeNull();
    expect(plan.befehle.some((b) => b.name === HALSENDE_BEFEHL)).toBe(false);
    return null;
  }
  const teil = KOPF_TEIL[f.a.kopfTyp];
  const info = TEILE[teil], seiten = info.breite / info.hoehe;
  const schnitt = f.skelett ? SKELETT_KOPF_SCHNITT : KOPF_SCHNITT[teil];
  const flaeche = schnittFlaeche(schnitt.linie);
  const bild = bildVon(plan, info.meta.schnauzeAb);
  // Alle Ecken hinter dem Gelenk: das Halsende und das erste Stück davon, das im Körperstreifen bleibt (Kappe am Gelenk).
  // Beide Befehle teilen sich die Ecken des Körperstreifens.
  const streifen = plan.befehle.filter((b) => b.name === 'koerper' || b.name === HALSENDE_BEFEHL);
  const n = streifen[0]!.netz;
  const proStelle = n.pos.length / 2 / plan.koerper!.mitte.length;
  const ab0 = (plan.halsGelenk!.index + 1) * proStelle;
  let umriss = 0, ab = -Infinity;
  const ecken = new Set(streifen.flatMap((b) => b.netz.idx).filter((i) => i >= ab0));
  for (const i of ecken) {
    const uv = bild([n.pos[2 * i]!, n.pos[2 * i + 1]!]);
    umriss = Math.max(umriss, ausserhalb(uv, info.meta.kontur, seiten));
    ab = Math.max(ab, schnittAbstand(uv[0], uv[1], schnitt.linie, flaeche, seiten));
  }
  return { umriss, schnitt: ab, ecken: ecken.size };
}

describe('Halsende unter dem Kopf', () => {
  it.each(FAELLE)('$name: bleibt in jeder Haltung im Umriss des Kopfes und auf der behaltenen Seite des Schnitts', (f) => {
    let geprueft = 0;
    for (const { name, o } of planOptionen(f)) {
      const m = ueberstand(f, zeichenplan(f.a, o));
      if (!m) continue;
      geprueft++;
      expect(m.ecken, name).toBeGreaterThan(0);
      expect(m.umriss, `${name}: Überstand über den Umriss`).toBeLessThan(1e-3);
      expect(m.schnitt, `${name}: Überstand über den Schnitt`).toBeLessThan(1e-3);
    }
    // Mindestens Stand und Flug der Figur kommen von hinten; der Schädel immer
    expect(geprueft).toBeGreaterThanOrEqual(f.skelett ? planOptionen(f).length : 2);
  });

  it.each(FAELLE)('$name: Gliederfigur – Halsende fest am Kopf, Kopf dreht sich am Gelenk des Plans', (f) => {
    for (const haltung of ['stehend', 'fliegend'] as const) {
      const g = gliederfigur(f.a, { haltung, skelett: f.skelett });
      const gelenk = g.plan.halsGelenk;
      expect(gelenk).not.toBeNull();
      expect(g.teile[g.kopf]!.gelenk).toEqual(gelenk!.p);
      expect(g.teile[g.halsende]!.gelenk).toEqual(gelenk!.p);
      // Das Halsende zeigt nur sein eigenes Netz (kein Stück Hals davor, das sich mit dem Kopf drehte; ist das Halsende
      // kürzer als die Kappe am Gelenk, ist es leer)
      expect(g.ebenen[g.teile[g.halsende]!.ebene]!.every((b) => b.name === HALSENDE_BEFEHL)).toBe(true);
      for (const [name, liste] of Object.entries(g.ebenen)) if (name !== 'halsende') expect(liste.map((b) => b.name)).not.toContain(HALSENDE_BEFEHL);
      // Das Netz des Halsendes ist dasselbe wie im geprüften Plan
      expect(ueberstand(f, g.plan)!.umriss).toBeLessThan(1e-3);
      const stellungen = [
        ...KAMPF_BEWEGUNGEN.flatMap((bew) => [0.3, 0.6, 1].map((t) => kampfStellung(g, bew, t * KAMPF_BEWEGUNG[bew].dauer))),
        ...(['fressen', 'liegen', 'gehen'] as const).map((s) => stellung(g, s, 1)),
      ];
      // In jeder Stellung liegt das Halsende genau wie der Kopf (und damit wie im geprüften Plan unter ihm)
      for (const p of stellungen) {
        const l = loese(g, p);
        expect(l.lage[g.halsende]).toEqual(l.lage[g.kopf]);
      }
    }
  });
});
