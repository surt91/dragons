import { describe, expect, it } from 'vitest';
import {
  type Spielstand, WUNSCHZIEL_ARTEN, WUNSCHZIEL_AUSWAHL, ausdruecken, loescheWunschziel, neuesSpiel, setzeGenotyp, setzeWunschziel, wunschziele,
  wunschzielStandEi,
} from '../../src/index.ts';
import { genotyp } from '../../src/genetik/genom.ts';
import { GEN_KATALOG } from '../../src/genetik/katalog.ts';
import { erzeugeWildDrache } from '../../src/spiel/erzeugung.ts';
import { trifftAussehen } from '../../src/spiel/auftraege.ts';
import { GERAET_LOCI } from '../../src/spiel/daten/wirtschaft.ts';
import { WUNSCHZIEL_GERAETE } from '../../src/spiel/daten/wunschziele.ts';
import { erzeugeZufall } from '../../src/zufall.ts';
import { mitLabor } from './hilfen.ts';

describe('Eigene Zuchtziele (ADR 0048)', () => {
  it('je Merkmal gilt ein Ziel; ein neues ersetzt das alte, Löschen nimmt es zurück', () => {
    let s = neuesSpiel(3);
    expect(wunschziele(s)).toEqual([]);
    s = setzeWunschziel(s, { art: 'horn', wert: 'geweih' });
    s = setzeWunschziel(s, { art: 'farbe', wert: 'rot' });
    s = setzeWunschziel(s, { art: 'farbe', wert: 'blau' });
    expect(wunschziele(s)).toEqual([{ art: 'farbe', wert: 'blau' }, { art: 'horn', wert: 'geweih' }]);
    expect(wunschziele(loescheWunschziel(s, 'farbe'))).toEqual([{ art: 'horn', wert: 'geweih' }]);
  });

  it('am Ei verrät das Ziel nichts, solange das nötige Gerät fehlt', () => {
    let s: Spielstand = neuesSpiel(3);
    for (const art of WUNSCHZIEL_ARTEN) s = setzeWunschziel(s, WUNSCHZIEL_AUSWAHL[art][0]!);
    const ei = Object.keys(s.eier)[0]!;
    expect(wunschzielStandEi({ ...s, geraete: [] }, ei).every((x) => x.stufe === 'unbekannt')).toBe(true);
    const alle = wunschzielStandEi({ ...mitLabor(s, 3), geraete: ['schierlampe', 'pigmentprisma', 'musterlinse', 'skelettspiegel'] }, ei);
    expect(alle.every((x) => x.stufe !== 'unbekannt')).toBe(true);
  });

  it('die genannten Geräte zeigen alle Gene, von denen das Merkmal abhängt', () => {
    // Zwei Tiere, gleich in den Genen der Geräte, sonst verschieden: Das Merkmal muss gleich ausfallen.
    for (let i = 0; i < 60; i++) {
      const z = erzeugeZufall(900 + i);
      const arten = ['glutdrache', 'wyvern', 'funkendrache', 'lindwurm'] as const;
      const a = erzeugeWildDrache(arten[i % 4]!, z, { id: 'A', name: 'Probe', geschlecht: 'maennlich', woche: 60, alter: 60, herkunft: 'wild', bindung: 0 } as never);
      const b = erzeugeWildDrache(arten[(i + 1) % 4]!, z, { id: 'B', name: 'Probe', geschlecht: 'maennlich', woche: 60, alter: 60, herkunft: 'wild', bindung: 0 } as never);
      for (const art of WUNSCHZIEL_ARTEN) {
        let genom = b.genom;
        for (const locus of WUNSCHZIEL_GERAETE[art].flatMap((g) => GERAET_LOCI[g] ?? [])) {
          if (GEN_KATALOG.nachId[locus]) genom = setzeGenotyp(genom, locus, [...genotyp(a.genom, locus)]);
        }
        const x = ausdruecken(a.genom, { musterSeed: 1 }).aussehen;
        const y = ausdruecken(genom, { musterSeed: 1 }).aussehen;
        for (const ziel of WUNSCHZIEL_AUSWAHL[art]) expect(trifftAussehen(y, ziel), `${i} ${JSON.stringify(ziel)}`).toBe(trifftAussehen(x, ziel));
      }
    }
  });
});
