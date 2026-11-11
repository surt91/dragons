import { describe, expect, it } from 'vitest';
import {
  type ArtId, type Artanteile, RITUAL, type Spielstand, elternFruchtbarkeit, erzeugeZufall, gelegeChance, gelegeSpanne, genotyp,
  kreuzbarkeit, pruefeVerpaarung, setzeGenotyp,
} from '../../src/index.ts';
import { schluepfling } from '../../src/spiel/erzeugung.ts';
import { legeEier } from '../../src/spiel/zucht.ts';
import { fuegeTierHinzu, leeresGestuet } from './hilfen.ts';

/** Ein Paar im Frühling (Woche 0); die Tiere bekommen Art bzw. Artanteile, Element-Genotyp und Änderungen. */
function paar(
  art: ArtId, artanteile: Artanteile, elem: readonly [string, string], aenderung: Record<string, unknown> = {}, mutterArt?: ArtId,
): { s: Spielstand; m: string; v: string } {
  let s: Spielstand = { ...leeresGestuet(1), woche: 0 };
  const m = fuegeTierHinzu(s, { art: mutterArt ?? art, geschlecht: 'weiblich', genotypen: { ELEM: elem }, aenderung: { artanteile, ...aenderung } });
  s = m.stand;
  const v = fuegeTierHinzu(s, { art, geschlecht: 'maennlich', genotypen: { ELEM: elem }, aenderung: { artanteile, ...aenderung } });
  return { s: v.stand, m: m.id, v: v.id };
}

/**
 * Zwei mischerbige Hybrid-Element-Träger aus einer Ritual-Kreuzung (F1), z. B. Feuer/Erde → Magma. Mit `gelege` legt
 * die Mutter so viele Eier wie für die Kreuzung typisch (das Gen `CLUTCH` verschiebt nicht).
 */
function ritualF1(arten: readonly [ArtId, ArtId], elem: readonly [string, string], faktor: number, gelege?: { min: number; max: number }) {
  const r = paar(arten[0], { [arten[0]]: 0.5, [arten[1]]: 0.5 }, elem, { ausRitual: true, fruchtbarkeitsFaktor: faktor });
  if (!gelege) return r;
  const m = r.s.drachen[r.m]!;
  const stufen = ['s0', 's1', 's2', 's3'];
  for (const a of stufen) {
    for (const b of stufen) {
      const genom = setzeGenotyp(m.genom, 'CLUTCH', [a, b]);
      if (JSON.stringify(gelegeSpanne({ ...m, genom })) === JSON.stringify(gelege)) {
        return { ...r, s: { ...r.s, drachen: { ...r.s.drachen, [r.m]: { ...m, genom } } } };
      }
    }
  }
  throw new Error(`keine CLUTCH-Kombination für ${JSON.stringify(gelege)}`);
}

/**
 * Gezielte Zucht mit Ritual: Gelege um Gelege (Eierzahl laut `gelegeSpanne`), bis ein Ei das fixierte Hybrid-Allel
 * trägt. Liefert die Zahl der Gelege (höchstens `max`).
 */
function gelegeBisFixiert(start: { s: Spielstand; m: string; v: string }, hybrid: string, seed: number, max = 40): number {
  const z = erzeugeZufall(seed);
  let s = start.s;
  for (let n = 1; n <= max; n++) {
    const { min, max: hoechstens } = gelegeSpanne(s.drachen[start.m]!);
    const r = legeEier(s, start.m, start.v, z.ganzzahl(min, hoechstens), z);
    if (r.eier.some((e) => genotyp(e.genom, 'ELEM').includes(hybrid))) return n;
    s = { ...r.stand, eier: {} };
  }
  return max;
}

const mittel = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

describe('Ritual (nach 1.0): Fernhybride und ihre Fruchtbarkeit', () => {
  it('ohne Ritual kein Gelege bei ferner Kreuzung; mit Ritual eines, und die Eier stammen aus einer Ritual-Kreuzung', () => {
    const { s, m, v } = paar('glutdrache', { glutdrache: 1 }, ['feuer', 'feuer'], {}, undefined);
    const lind = fuegeTierHinzu(s, { art: 'lindwurm', geschlecht: 'maennlich', genotypen: { ELEM: ['erde', 'erde'] } });
    const t = lind.stand;
    const k = kreuzbarkeit(t.drachen[m]!.artanteile, t.drachen[lind.id]!.artanteile);
    expect(k.ritualNoetig).toBe(true);
    expect(gelegeChance(t, t.drachen[m]!, t.drachen[lind.id]!, k)).toBe(0);
    expect(gelegeChance(t, t.drachen[m]!, t.drachen[lind.id]!, k, true)).toBeGreaterThan(0.2);
    // Die Aktion bleibt gesperrt.
    expect(pruefeVerpaarung(t, m, lind.id)).toMatch(/Ritual \(noch nicht verfügbar\)/);
    // Was ein Ritual hervorbrächte: F1 mit niedrigem Faktor, als Ritual-Kreuzung markiert; der Schlüpfling erbt die Marke.
    const { eier } = legeEier(t, m, lind.id, 2, erzeugeZufall(3));
    for (const e of eier) {
      expect(e).toMatchObject({ ausRitual: true, fruchtbarkeitsFaktor: k.nachwuchsFruchtbarkeit });
      expect(genotyp(e.genom, 'ELEM').sort()).toEqual(['erde', 'feuer']);
      expect(schluepfling(e, {}, 'AS-1', 'weiblich', false, 5, erzeugeZufall(4)).ausRitual).toBe(true);
    }
    // Gewöhnliche Kreuzungen tragen keine Marke.
    expect(legeEier(s, m, v, 1, erzeugeZufall(5)).eier[0]!.ausRitual).toBeUndefined();
    void v;
  });

  it('Ritual-F1: ohne Ritual praktisch steril, mit Ritual im spielbaren Bereich; fern gekreuzte Hybride bleiben, wie sie sind', () => {
    for (const [arten, elem, faktor] of [
      [['glutdrache', 'lindwurm'], ['feuer', 'erde'], 0.05],
      [['funkendrache', 'himmelsdrache'], ['licht', 'wind'], 0.02],
    ] as const) {
      const { s, m, v } = ritualF1(arten, elem, faktor);
      const dm = s.drachen[m]!;
      const dv = s.drachen[v]!;
      const k = kreuzbarkeit(dm.artanteile, dv.artanteile);
      expect(k.ritualNoetig).toBe(false);
      const ohne = gelegeChance(s, dm, dv, k);
      const mit = gelegeChance(s, dm, dv, k, true);
      expect(ohne).toBeLessThan(0.005);
      expect(mit).toBeGreaterThan(0.4);
      expect(mit).toBeLessThanOrEqual(0.98);
      expect(elternFruchtbarkeit(dm, true)).toBe(RITUAL.fruchtbarkeitMitRitual);
    }
    // Ein Hybrid ohne Ritual-Herkunft (Distanz 4, Faktor 0,1) gewinnt durch ein Ritual nichts.
    expect(elternFruchtbarkeit({ fruchtbarkeitsFaktor: 0.1 }, true)).toBe(0.1);
  });

  it('Konzeptziel: zwei mischerbige Ritual-F1 bringen mit Ritual in etwa zwei bis vier Gelegen ein fixiertes Hybrid-Allel', () => {
    // Je Ei fixiert mindestens eine der beiden Keimzellen mit 1 − 0,9² = 19 % (`SELTENE_EREIGNISSE.hybridFixierung`).
    // Typische Gelege der F1: Glutdrache × Lindwurm 1–2 Eier (erwartet ≈ 3,7 Gelege), Funkendrache × Himmelsdrache
    // 2 Eier (≈ 2,9 Gelege). Eine F1-Mutter mit nur einem Ei je Gelege bräuchte für Magma ≈ 5,3 Gelege.
    for (const [arten, elem, hybrid, typisch] of [
      [['glutdrache', 'lindwurm'], ['feuer', 'erde'], 'magma', { min: 1, max: 2 }],
      [['funkendrache', 'himmelsdrache'], ['licht', 'wind'], 'polarlicht', { min: 2, max: 2 }],
    ] as const) {
      const start = ritualF1(arten, elem, 0.05, typisch);
      const gelege = Array.from({ length: 400 }, (_, i) => gelegeBisFixiert(start, hybrid, 1000 + i));
      const median = [...gelege].sort((a, b) => a - b)[gelege.length >> 1]!;
      expect(mittel(gelege)).toBeGreaterThanOrEqual(2);
      expect(mittel(gelege)).toBeLessThanOrEqual(4.2);
      expect(median).toBeGreaterThanOrEqual(2);
      expect(median).toBeLessThanOrEqual(3);
    }
  });
});
