/** Dem Coach beim Kampf zuschauen (ADR 0067): Die App zeigt genau den Kampf, den der Kern wertet. */
import { describe, expect, it } from 'vitest';
import {
  type Spielstand, echtzeitkampf as ek, kampfVerlauf, offeneSelbstStarts, personalLauf, setzeFuehrung, startvorbereitung,
  treteAn, werteStartAus, werteTurnierRundeAus, zuschauStarts,
} from '@drachen/kern';
import { DEMOS } from '../src/lib/demo.ts';
import { pilotZuege } from '../src/minispiele/kampf/ablauf.ts';

/** Vorführstand, dessen Kampf das Personal führt. */
function mitPersonal(demo: 'kampf' | 'turnier'): { stand: Spielstand; startId: string; festtag: string } {
  const { stand } = DEMOS[demo]();
  const start = stand.wettbewerb.offeneStarts.find((x) => startvorbereitung(stand, x.id).aufgabe.disziplin === 'kampf')!;
  return { stand: setzeFuehrung(stand, start.id, 'personal'), startId: start.id, festtag: start.festtag };
}

describe('Zuschauen', () => {
  it('Bänderkampf: Die gezeigten Züge des Coaches enden mit dem gewerteten Bänderstand', () => {
    const { stand, startId, festtag } = mitPersonal('kampf');
    expect(zuschauStarts(stand, festtag)).toEqual([startId]);
    expect(offeneSelbstStarts(stand, festtag)).toEqual([]);
    const a = startvorbereitung(stand, startId).aufgabe;
    if (a.disziplin !== 'kampf' || a.aufgabe.art !== 'baender') throw new Error('kein Bänderkampf');
    const { p } = personalLauf(stand, startId);
    const gezeigt = kampfVerlauf(a.aufgabe, pilotZuege(a.aufgabe, p, a.aufgabe.seed));
    const { ergebnis, stand: danach } = werteStartAus(stand, startId, 'coach');
    expect(gezeigt.vorbei).toBe(true);
    expect(ergebnis.p).toBe(p);
    expect(ergebnis.zweikampf?.baender).toEqual({ eigen: gezeigt.eigen.baender, gegner: gezeigt.gegner.baender });
    expect(zuschauStarts(danach, festtag)).toEqual([]);
  });

  it('Turnier: In jeder Runde endet der gezeigte Kampf mit den gewerteten Lebenspunkten; Runde für Runde wie am Stück', () => {
    const { stand, startId } = mitPersonal('turnier');
    let s = stand;
    for (;;) {
      const { aufgabe: a, start } = startvorbereitung(s, startId);
      const { runde } = start.turnier!;
      if (a.disziplin !== 'kampf' || a.aufgabe.art !== 'ko') throw new Error('kein K.-o.-Kampf');
      const { p } = personalLauf(s, startId);
      const gezeigt = ek.echtzeitBeiP(a.aufgabe, p, a.aufgabe.seed);
      const r = werteTurnierRundeAus(s, startId, 'coach');
      const { teilnehmer, spiele } = r.weiter ? r.turnier : r.ergebnis.turnier!;
      const ich = teilnehmer.findIndex((t) => t.eigen);
      const m = spiele.find((x) => x.runde === runde && x.teilnehmer.includes(ich))!;
      const lp = m.teilnehmer[0] === ich ? m.lp! : [m.lp![1], m.lp![0]];
      expect(lp).toEqual([gezeigt.eigen.lp, gezeigt.gegner.lp]);
      s = r.stand;
      if (!r.weiter) break;
    }
    expect(s).toEqual(werteStartAus(stand, startId, 'coach').stand);
  });

  it('nur Starts des Personals: Ein selbst geführter oder angetretener steht nicht zur Wahl', () => {
    const { stand, startId, festtag } = mitPersonal('kampf');
    const selbst = setzeFuehrung(stand, startId, 'selbst');
    expect(zuschauStarts(selbst, festtag)).toEqual([]);
    expect(() => personalLauf(treteAn(selbst, startId), startId)).toThrow();
  });
});
