/**
 * Ebenen-Sätze der Rennen (P8, Q3, Q5/Q6): Jedes Bild eines Satzes – Ebenen, Start- und Zielstück, beim Bodenrennen
 * das Gelände – steht im Manifest, und der Satz eines Probenorts passt zur Rennklasse seiner Probe.
 */
import { describe, expect, it } from 'vitest';
import { PROBEN_KULISSEN, type ProbenKulisse } from '@drachen/kern';
import MANIFEST from '../src/raeume/bilder/manifest.json';
import { type EbenenSatz, FESTTAG_EBENEN } from '../src/minispiele/rennen/ebenen.ts';
import { PROBEN_STRECKE } from '../src/minispiele/proben.ts';

const SAETZE: readonly [string, EbenenSatz][] = [
  ...Object.entries(FESTTAG_EBENEN).map(([k, s]): [string, EbenenSatz] => [`festtag-${k}`, s]),
  ...Object.entries(PROBEN_STRECKE).flatMap(([k, s]): [string, EbenenSatz][] => (s ? [[`probe-${k}`, s]] : [])),
];

describe('Ebenen-Sätze der Rennen', () => {
  it.each(SAETZE)('%s: alle Bilder stehen im Manifest', (_, satz) => {
    const gelaende = satz.klasse === 'boden' ? Object.values(satz.gelaende).flat() : [];
    const ids = [...satz.ebenen.map((e) => e.bild), ...[...(satz.start ?? []), ...(satz.ziel ?? [])].map((st) => st.bild), ...gelaende];
    expect(ids.filter((id) => !(id in MANIFEST))).toEqual([]);
  });

  it.each(Object.entries(PROBEN_STRECKE).filter(([, s]) => s !== null))('probe-%s: Satz passt zur Rennklasse der Probe', (k, satz) => {
    const aufgabe = PROBEN_KULISSEN[k as ProbenKulisse].aufgabe;
    expect(aufgabe.disziplin === 'rennen' ? aufgabe.rennklasse : null).toBe(satz?.klasse);
  });
});
