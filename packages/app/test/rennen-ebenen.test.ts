/**
 * Ebenen-Sätze der Rennen (P8, Q5/Q6): Jedes Bild eines Satzes – Ebenen, Start- und Zielstück – steht im Manifest.
 */
import { describe, expect, it } from 'vitest';
import MANIFEST from '../src/raeume/bilder/manifest.json';
import { type EbenenSatz, FESTTAG_EBENEN } from '../src/minispiele/rennen/ebenen.ts';
import { PROBEN_STRECKE } from '../src/minispiele/proben.ts';

const SAETZE: readonly [string, EbenenSatz][] = [
  ...Object.entries(FESTTAG_EBENEN).map(([k, s]): [string, EbenenSatz] => [`festtag-${k}`, s]),
  ...Object.entries(PROBEN_STRECKE).flatMap(([k, s]): [string, EbenenSatz][] => (s ? [[`probe-${k}`, s]] : [])),
];

describe('Ebenen-Sätze der Rennen', () => {
  it.each(SAETZE)('%s: alle Bilder stehen im Manifest', (_, satz) => {
    const ids = [...satz.ebenen.map((e) => e.bild), ...[satz.start, satz.ziel].flatMap((st) => (st ? [st.bild] : []))];
    expect(ids.filter((id) => !(id in MANIFEST))).toEqual([]);
  });
});
