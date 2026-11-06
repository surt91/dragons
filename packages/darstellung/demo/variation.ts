/**
 * Nur für die Demo: einfache Geschwister-Variation (Portierung von `variiere()` aus drache.js).
 * Die echte Genetik entsteht im Kernpaket; das hier ist bewusst schlicht.
 */
import { type Aussehen, erzeugeZufall, type MusterTyp } from '@drachen/kern';

export const kopie = (a: Aussehen): Aussehen => structuredClone(a);

/** Leichte, deterministische Variation aller Merkmale. */
export function variiere(basis: Aussehen, seed: number, staerke = 1): Aussehen {
  const z = erzeugeZufall(seed * 7919 + 13);
  const g = kopie(basis);
  const faktor = (k: keyof Aussehen, sd: number): void => {
    const wert = g[k];
    if (typeof wert === 'number') (g as unknown as Record<string, number>)[k] = wert * Math.max(0.25, 1 + z.gauss() * sd * staerke);
  };
  const liste: [keyof Aussehen, number][] = [
    ['rumpfLaenge', 0.08], ['rumpfDicke', 0.1], ['halsLaenge', 0.13], ['halsDicke', 0.1],
    ['schwanzLaenge', 0.1], ['kopfLaenge', 0.07], ['kopfHoehe', 0.08], ['schnauze', 0.09],
    ['hornLaenge', 0.28], ['hornBreite', 0.15], ['rueckenGroesse', 0.3], ['spitzenGroesse', 0.2],
    ['fluegel', 0.1], ['beinHoehe', 0.08],
  ];
  for (const [k, sd] of liste) faktor(k, sd);
  g.hornKruemmung = Math.max(0, g.hornKruemmung + z.gauss() * 0.3 * staerke);
  g.halsWinkel += z.gauss() * 6 * staerke;
  g.schwanzPhase += z.gauss() * 0.15 * staerke;
  g.farbe.h += z.gauss() * 9 * staerke;
  g.farbe.l = Math.max(0.15, Math.min(0.85, g.farbe.l + z.gauss() * 0.05 * staerke));
  g.bauch.h += z.gauss() * 7 * staerke;
  g.muster.kontrast = Math.max(0, Math.min(0.9, g.muster.kontrast + z.gauss() * 0.18 * staerke));
  g.muster.groesse *= Math.max(0.5, 1 + z.gauss() * 0.2 * staerke);
  if (z.chance(0.3 * staerke)) g.muster.typ = z.auswahl<MusterTyp>(['flecken', 'streifen', 'netz']);
  g.muster.seed = seed;
  return g;
}

/** Farbmutationen für die Demo: Albino (aa) und Melanist. */
export function mutation(a: Aussehen, art: 'albino' | 'melanist'): Aussehen {
  const g = kopie(a);
  if (art === 'albino') {
    g.farbe = { h: g.farbe.h, s: 0.08, l: 0.9 };
    g.bauch = { h: 40, s: 0.15, l: 0.94 };
    g.haut = { h: 350, s: 0.35, l: 0.86 };
    g.horn = { h: 30, s: 0.12, l: 0.82 };
    g.muster = { ...g.muster, kontrast: g.muster.kontrast * 0.35, farbe: { h: g.muster.farbe.h, s: 0.1, l: 0.75 } };
    g.auge = { h: 350, s: 0.9, l: 0.55 };
    if (g.maehne) g.maehne = { h: 0, s: 0, l: 0.97 };
  } else {
    g.farbe = { h: g.farbe.h, s: 0.35, l: 0.17 };
    g.bauch = { h: 20, s: 0.35, l: 0.34 };
    g.haut = { h: 5, s: 0.45, l: 0.3 };
    g.muster = { ...g.muster, farbe: { ...g.muster.farbe, l: 0.07 } };
    if (g.maehne) g.maehne = { h: g.maehne.h, s: 0.2, l: 0.25 };
  }
  return g;
}

export interface Geschwister {
  aussehen: Aussehen;
  text: string;
}

/** Ein Gelege: vier normale Geschwister, ein Albino, ein Melanist. */
export function gelege(basis: Aussehen, startSeed: number): Geschwister[] {
  const aus: Geschwister[] = [];
  for (let i = 0; i < 6; i++) {
    let g = variiere(basis, startSeed + i, 1.1);
    let text = `Geschwister ${i + 1}`;
    if (i === 4) {
      g = mutation(g, 'albino');
      text += ' · Albino (aa)';
    } else if (i === 5) {
      g = mutation(g, 'melanist');
      text += ' · Melanist';
    }
    aus.push({ aussehen: g, text });
  }
  return aus;
}
