import { type Aussehen, type ArtId, type EiAussehen, REFERENZ_AUSSEHEN, berechneAussehen, erzeugeGruender, erzeugeNachkomme, erzeugeZufall } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import {
  BOXTUER_VARIANTEN, KOPF_TEIL, POSEN, TEIL_DATEIEN, type Befehl, gliederfigur, teilDateienFuer, teilDateienFuerEi, zeichenplan,
} from '../src/index.ts';
import { TEIL_GRUPPEN } from '../src/teile/manifest.ts';
import { befehlsDateien } from '../src/webgl/bedarf.ts';

const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];
const gruender = (art: ArtId, seed: number, geschlecht: 'weiblich' | 'maennlich') =>
  erzeugeGruender(art, erzeugeZufall(seed), { id: `bedarf-${art}-${seed}`, geschlecht });
const aussehenVon = (d: ReturnType<typeof gruender>): Aussehen => berechneAussehen(d.genom, { musterSeed: d.musterSeed });

/** Referenzen, Gründer jeder Art mit verschiedenen Seeds und Mischlinge über Artgrenzen. */
const FAELLE: [string, Aussehen][] = [
  ...ARTEN.map((art): [string, Aussehen] => [art, REFERENZ_AUSSEHEN[art]]),
  ...ARTEN.flatMap((art) => [11, 12, 13].map((s): [string, Aussehen] => [`${art}-${s}`, aussehenVon(gruender(art, s, s % 2 ? 'weiblich' : 'maennlich'))])),
  ...ARTEN.flatMap((a, i) => {
    const b = ARTEN[(i + 1) % ARTEN.length]!;
    const kind = erzeugeNachkomme(gruender(a, 31, 'weiblich'), gruender(b, 32, 'maennlich'), erzeugeZufall(33 + i));
    return [[`${a}×${b}`, berechneAussehen(kind.genom, { musterSeed: kind.musterSeed })] as [string, Aussehen]];
  }),
];

/** Jeder Befehl, den irgendein Bild des Drachen zeichnen kann: Posen mit offenem Maul, Boxtür, Papierfigur. */
function alleBefehle(a: Aussehen): Befehl[] {
  const offen = Math.PI / 2;
  const plaene = [
    ...POSEN.flatMap((pose) => [zeichenplan(a, { pose }), zeichenplan(a, { pose, kieferWinkel: offen })]),
    ...BOXTUER_VARIANTEN.map((variante) => zeichenplan(a, { pose: 'boxtuer', variante })),
  ];
  const figuren = (['stehend', 'fliegend'] as const).map((haltung) => gliederfigur(a, { haltung }));
  return [
    ...plaene.flatMap((p) => p.befehle),
    ...figuren.flatMap((g) => [...g.plan.befehle, ...g.kopfZu, ...Object.values(g.kiefer?.schichten ?? {}).flat()]),
  ];
}

describe('Laden nach Bedarf', () => {
  it('die Ladegruppen teilen die Dateien der Teile ohne Überschneidung auf', () => {
    const gruppen = Object.values(TEIL_GRUPPEN).flat();
    expect(new Set(gruppen).size).toBe(gruppen.length);
    expect([...gruppen].sort()).toEqual([...TEIL_DATEIEN].sort());
  });

  it.each(FAELLE)('%s: jedes Bild findet seine Texturen in teilDateienFuer', (_n, a) => {
    const bedarf = new Set(teilDateienFuer(a));
    for (const url of befehlsDateien(alleBefehle(a))) expect(bedarf.has(url), url).toBe(true);
  });

  it('gleiches Aussehen, gleiche Liste; der Kopf kommt mit seiner ganzen Gruppe, fremde Köpfe nicht', () => {
    for (const [n, a] of FAELLE) {
      const bedarf = teilDateienFuer(a);
      expect(teilDateienFuer(structuredClone(a)), n).toEqual(bedarf);
      expect(new Set(bedarf).size, n).toBe(bedarf.length);
      const kopf = KOPF_TEIL[a.kopfTyp];
      for (const url of TEIL_GRUPPEN[kopf]) expect(bedarf, n).toContain(url);
      for (const fremd of Object.values(KOPF_TEIL).filter((k) => k !== kopf)) {
        for (const url of TEIL_GRUPPEN[fremd]) expect(bedarf, n).not.toContain(url);
      }
    }
  });

  it('ein Ei braucht nur die Dateien des Eis', () => {
    const ei: EiAussehen = {
      schale: { h: 30, s: 0.4, l: 0.6 }, zeichnung: { h: 20, s: 0.5, l: 0.3 }, muster: 'gesprenkelt', kontrast: 0.6, groesse: 60, form: 0.75, glanz: 0.5, seed: 4,
    };
    expect(teilDateienFuerEi(ei)).toEqual(TEIL_GRUPPEN.ei);
  });
});
