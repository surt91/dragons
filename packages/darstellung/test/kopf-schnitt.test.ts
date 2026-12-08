import { describe, expect, it } from 'vitest';
import { KOPF_NAMEN, TEILE } from '../src/index.ts';
import { KOPF_SCHNITT, type KopfSchnitt, SKELETT_KOPF_SCHNITT, schnittAbstand, schnittFlaeche } from '../src/teile/kopf-schnitt.ts';
import type { KopfName } from '../src/teile/manifest.ts';

/** Abstand (Bildhöhen, negativ = behalten) eines Bildpunkts zum Schnitt des Kopfes. */
function abstand(name: KopfName, s: KopfSchnitt, u: number, v: number): number {
  return schnittAbstand(u, v, s.linie, schnittFlaeche(s.linie), TEILE[name].breite / TEILE[name].hoehe);
}

const FAELLE: [string, KopfName, KopfSchnitt][] = [
  ...KOPF_NAMEN.map((n): [string, KopfName, KopfSchnitt] => [n, n, KOPF_SCHNITT[n]]),
  ['Schädel (Grauschwinge)', 'kopf-schlank', SKELETT_KOPF_SCHNITT],
];

describe('Schnitt „Kopf ohne Halsansatz“', () => {
  it.each(FAELLE)('%s: Auge, Nase und Kiefer bleiben, der gemalte Halsstumpf fällt weg', (_, name, s) => {
    const m = TEILE[name].meta;
    expect(abstand(name, s, m.auge.mitte[0], m.auge.mitte[1])).toBeLessThan(-0.05);
    expect(abstand(name, s, m.nase - 0.02, m.maul[1])).toBeLessThan(-0.02);
    expect(abstand(name, s, m.maul[0], m.maul[1])).toBeLessThan(-0.05);
    // Unterster Rand des gemalten Halses (Mitte des Stumpfs an der Bildunterkante)
    const unten = m.halsMitte.at(-1)!;
    expect(abstand(name, s, unten[1], unten[0])).toBeGreaterThan(0.05);
  });

  it.each(FAELLE)('%s: Linie läuft von links bzw. oben nach rechts aus dem Bild, Anker und Halsende liegen im Bild', (_, _n, s) => {
    const erst = s.linie[0]!, letzt = s.linie.at(-1)!;
    expect(erst[0] === 0 || erst[1] === 0).toBe(true);
    expect(letzt[0]).toBeGreaterThan(erst[0]);
    for (const [u, v] of [...s.linie, s.anker]) {
      expect(u).toBeGreaterThanOrEqual(0);
      expect(u).toBeLessThanOrEqual(1);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
    expect(s.halsBis).toBeGreaterThan(s.anker[0]);
  });
});
