import type { Aussehen } from '../aussehen.ts';

/**
 * Typisches Aussehen der Grundarten – übernommen aus dem Prototyp-Generator
 * (prototypen/grafikproben/prozedural/drache.js) und um den Funkendrachen ergänzt.
 *
 * Verwendung:
 * - Darstellung: Beispiel- und Testdaten.
 * - Kern: Bezugspunkt für die Genetik. Ein reinerbiger Vertreter einer Art mit
 *   durchschnittlichen Allelen soll ungefähr dieses Aussehen ergeben.
 */
export type ArtId = 'glutdrache' | 'wyvern' | 'funkendrache' | 'lindwurm' | 'himmelsdrache';

export const REFERENZ_AUSSEHEN: Record<ArtId, Aussehen> = {
  glutdrache: {
    bauplan: 'vierbeiner',
    rumpfLaenge: 150, rumpfDicke: 40, rumpfNeigung: 3, rumpfWoelbung: 9, rumpfWelle: 0, rumpfFrequenz: 1,
    beinHoehe: 84, beinDicke: 1.0,
    halsLaenge: 122, halsDicke: 20, halsWinkel: 50, halsS: 30,
    kopfLaenge: 72, kopfHoehe: 37, schnauze: 1.0, kopfWinkel: -18, kopfTyp: 'kraeftig',
    schwanzLaenge: 235, schwanzDicke: 23, schwanzSenkung: 28, schwanzFrequenz: 1.3, schwanzPhase: 0.05, schwanzRollung: 0.15,
    hornTyp: 'gebogen', hornLaenge: 56, hornBreite: 11, hornKruemmung: 0.85,
    kamm: 0, wangenStacheln: 3, zaehne: true, barthaare: 0,
    rueckenTyp: 'stacheln', rueckenGroesse: 13,
    schwanzSpitze: 'spaten', spitzenGroesse: 34,
    fluegel: 1.0, fluegelHebung: 0, fluegelFinger: 4, fluegelPaare: 1,
    farbe: { h: 8, s: 0.76, l: 0.47 }, bauch: { h: 40, s: 0.85, l: 0.6 },
    haut: { h: 20, s: 0.8, l: 0.56 }, horn: { h: 32, s: 0.22, l: 0.3 }, auge: { h: 46, s: 0.95, l: 0.55 },
    muster: { typ: 'flecken', kontrast: 0.5, groesse: 1.0, farbe: { h: 0, s: 0.75, l: 0.28 }, seed: 11 },
    schillern: 0,
  },
  wyvern: {
    bauplan: 'wyvern',
    rumpfLaenge: 112, rumpfDicke: 28, rumpfNeigung: 16, rumpfWoelbung: 6, rumpfWelle: 0, rumpfFrequenz: 1,
    beinHoehe: 70, beinDicke: 0.85,
    halsLaenge: 92, halsDicke: 12, halsWinkel: 52, halsS: 30,
    kopfLaenge: 56, kopfHoehe: 24, schnauze: 1.3, kopfWinkel: -8, kopfTyp: 'schlank',
    schwanzLaenge: 270, schwanzDicke: 15, schwanzSenkung: 24, schwanzFrequenz: 1.4, schwanzPhase: 0.0, schwanzRollung: 0.9,
    hornTyp: 'gerade', hornLaenge: 26, hornBreite: 6, hornKruemmung: 0.35,
    kamm: 4, wangenStacheln: 2, zaehne: false, barthaare: 0,
    rueckenTyp: 'stacheln', rueckenGroesse: 7,
    schwanzSpitze: 'stachel', spitzenGroesse: 30,
    fluegel: 1.3, fluegelHebung: 6, fluegelFinger: 3, fluegelPaare: 1,
    farbe: { h: 172, s: 0.5, l: 0.38 }, bauch: { h: 140, s: 0.45, l: 0.78 },
    haut: { h: 150, s: 0.4, l: 0.7 }, horn: { h: 60, s: 0.15, l: 0.75 }, auge: { h: 55, s: 0.95, l: 0.55 },
    muster: { typ: 'streifen', kontrast: 0.55, groesse: 0.8, farbe: { h: 185, s: 0.6, l: 0.2 }, seed: 12 },
    schillern: 0,
  },
  funkendrache: {
    bauplan: 'vierbeiner',
    rumpfLaenge: 96, rumpfDicke: 24, rumpfNeigung: 2, rumpfWoelbung: 10, rumpfWelle: 0, rumpfFrequenz: 1,
    beinHoehe: 58, beinDicke: 0.8,
    halsLaenge: 80, halsDicke: 12, halsWinkel: 55, halsS: 32,
    kopfLaenge: 50, kopfHoehe: 26, schnauze: 1.08, kopfWinkel: -10, kopfTyp: 'funke',
    schwanzLaenge: 190, schwanzDicke: 13, schwanzSenkung: 30, schwanzFrequenz: 1.5, schwanzPhase: 0.1, schwanzRollung: 0.4,
    hornTyp: 'gerade', hornLaenge: 22, hornBreite: 5, hornKruemmung: 0.25,
    kamm: 3, wangenStacheln: 0, zaehne: false, barthaare: 0,
    rueckenTyp: 'stacheln', rueckenGroesse: 6,
    schwanzSpitze: 'spaten', spitzenGroesse: 22,
    fluegel: 1.15, fluegelHebung: 8, fluegelFinger: 4, fluegelPaare: 1,
    farbe: { h: 46, s: 0.75, l: 0.6 }, bauch: { h: 38, s: 0.5, l: 0.86 },
    haut: { h: 300, s: 0.45, l: 0.78 }, horn: { h: 45, s: 0.3, l: 0.85 }, auge: { h: 185, s: 0.9, l: 0.55 },
    muster: { typ: 'flecken', kontrast: 0.25, groesse: 0.7, farbe: { h: 30, s: 0.7, l: 0.45 }, seed: 15 },
    schillern: 0.32,
  },
  lindwurm: {
    bauplan: 'wurm',
    rumpfLaenge: 125, rumpfDicke: 30, rumpfNeigung: 4, rumpfWoelbung: 0, rumpfWelle: 0, rumpfFrequenz: 1.0,
    beinHoehe: 40, beinDicke: 1.4,
    halsLaenge: 66, halsDicke: 25, halsWinkel: 46, halsS: 22,
    kopfLaenge: 100, kopfHoehe: 59, schnauze: 0.78, kopfWinkel: -6, kopfTyp: 'wurm',
    schwanzLaenge: 430, schwanzDicke: 27, schwanzSenkung: 58, schwanzFrequenz: 2.4, schwanzPhase: 0.7, schwanzRollung: 0.5,
    hornTyp: 'stummel', hornLaenge: 18, hornBreite: 13, hornKruemmung: 0.2,
    kamm: 0, wangenStacheln: 0, zaehne: false, barthaare: 0,
    rueckenTyp: 'platten', rueckenGroesse: 17,
    schwanzSpitze: 'keine', spitzenGroesse: 0,
    fluegel: 0, fluegelHebung: 0, fluegelFinger: 3, fluegelPaare: 1,
    farbe: { h: 32, s: 0.42, l: 0.4 }, bauch: { h: 42, s: 0.45, l: 0.66 },
    haut: { h: 30, s: 0.3, l: 0.5 }, horn: { h: 36, s: 0.2, l: 0.62 }, auge: { h: 40, s: 0.95, l: 0.55 },
    muster: { typ: 'netz', kontrast: 0.45, groesse: 1.25, farbe: { h: 25, s: 0.45, l: 0.22 }, seed: 13 },
    schillern: 0,
  },
  himmelsdrache: {
    bauplan: 'himmel',
    rumpfLaenge: 315, rumpfDicke: 17, rumpfNeigung: -6, rumpfWoelbung: 0, rumpfWelle: 40, rumpfFrequenz: 3.0,
    beinHoehe: 150, beinDicke: 0.62,
    halsLaenge: 82, halsDicke: 12, halsWinkel: 62, halsS: 50,
    kopfLaenge: 66, kopfHoehe: 30, schnauze: 1.15, kopfWinkel: -6, kopfTyp: 'himmel',
    schwanzLaenge: 245, schwanzDicke: 16, schwanzSenkung: 30, schwanzFrequenz: 2.6, schwanzPhase: 0.5, schwanzRollung: 0.25,
    hornTyp: 'geweih', hornLaenge: 46, hornBreite: 6, hornKruemmung: 0.35,
    kamm: 0, wangenStacheln: 0, zaehne: false, barthaare: 2.2,
    rueckenTyp: 'maehne', rueckenGroesse: 12,
    schwanzSpitze: 'quaste', spitzenGroesse: 42,
    fluegel: 0, fluegelHebung: 0, fluegelFinger: 3, fluegelPaare: 1,
    farbe: { h: 208, s: 0.4, l: 0.78 }, bauch: { h: 44, s: 0.55, l: 0.88 },
    haut: { h: 200, s: 0.3, l: 0.85 }, horn: { h: 40, s: 0.3, l: 0.82 }, auge: { h: 200, s: 0.95, l: 0.55 },
    maehne: { h: 200, s: 0.25, l: 0.95 },
    muster: { typ: 'streifen', kontrast: 0.22, groesse: 1.3, farbe: { h: 220, s: 0.45, l: 0.6 }, seed: 14 },
    schillern: 0.22,
  },
};
