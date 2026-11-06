/**
 * Kreuzbarkeit nach genetischer Distanz im Verwandtschaftsbaum und Element-Gegensatz
 * (design/systeme/arten-und-hybride.md).
 *
 * Hybride werden über ihre Artanteile beschrieben (Glutwyvern = ½ Glutdrache + ½ Wyvern).
 * Für gemischte Tiere zählt die erwartete Distanz über alle Paarungen der Anteile.
 */
import {
  ELEMENT_GEGENSATZ_WIRKUNG, GRUNDARTEN, type GrundartId, KREUZUNGSSTUFEN, type Kreuzungsstufe, VERWANDTSCHAFTSBAUM,
} from './daten/verwandtschaft.ts';
import { istElementGegensatz } from './genetik/element.ts';

/** Anteile der Grundarten an einem Tier (Summe 1), abgeleitet aus dem Stammbaum. */
export type Artanteile = Readonly<Partial<Record<GrundartId, number>>>;

export function reineArt(art: GrundartId): Artanteile {
  return { [art]: 1 };
}

/** Artanteile eines Kindes: Mittel der Eltern. */
export function artanteileNachwuchs(mutter: Artanteile, vater: Artanteile): Artanteile {
  const ergebnis: Partial<Record<GrundartId, number>> = {};
  for (const anteile of [mutter, vater]) {
    for (const [art, x] of eintraege(anteile)) ergebnis[art] = (ergebnis[art] ?? 0) + x / 2;
  }
  return ergebnis;
}

/** Anzahl der Kanten zwischen zwei Knoten des Verwandtschaftsbaums. */
export function verwandtschaftsDistanz(a: string, b: string): number {
  const vorfahren = (knoten: string): string[] => {
    if (!(knoten in VERWANDTSCHAFTSBAUM)) throw new Error(`Unbekannter Knoten im Verwandtschaftsbaum: ${knoten}`);
    const kette = [knoten];
    let k: string | null | undefined = VERWANDTSCHAFTSBAUM[knoten];
    while (k) {
      kette.push(k);
      k = VERWANDTSCHAFTSBAUM[k];
    }
    return kette;
  };
  const va = vorfahren(a);
  const vb = vorfahren(b);
  for (let i = 0; i < va.length; i++) {
    const j = vb.indexOf(va[i]!);
    if (j >= 0) return i + j;
  }
  throw new Error(`Keine gemeinsame Wurzel für ${a} und ${b}`);
}

export interface Kreuzbarkeit {
  /** Erwartete Kantenzahl im Verwandtschaftsbaum. */
  readonly distanz: number;
  readonly stufe: Kreuzungsstufe['name'];
  /** Überwiegend gegensätzliche Elemente (Feuer ↔ Eis, Erde ↔ Wind). */
  readonly elementGegensatz: boolean;
  /** Ohne Ritual/Alchemie kein Gelege; die übrigen Werte gelten mit Ritual. */
  readonly ritualNoetig: boolean;
  /** Element-Gegensatz: Nachwuchs instabil. */
  readonly instabil: boolean;
  /** Faktor auf die Chance, dass eine Verpaarung ein Gelege ergibt. */
  readonly fruchtbarkeit: number;
  /** Faktor auf die Schlupfrate der Eier. */
  readonly schlupfrate: number;
  /** Fruchtbarkeit des Nachwuchses (1 = voll, ~0,1 = meist steril). */
  readonly nachwuchsFruchtbarkeit: number;
}

export function kreuzbarkeit(a: Artanteile | GrundartId, b: Artanteile | GrundartId): Kreuzbarkeit {
  const anteileA = typeof a === 'string' ? reineArt(a) : a;
  const anteileB = typeof b === 'string' ? reineArt(b) : b;
  let distanz = 0;
  let gegensatz = 0;
  let gewicht = 0;
  for (const [x, wx] of eintraege(anteileA)) {
    for (const [y, wy] of eintraege(anteileB)) {
      const w = wx * wy;
      gewicht += w;
      distanz += w * verwandtschaftsDistanz(x, y);
      if (istElementGegensatz(GRUNDARTEN[x].element, GRUNDARTEN[y].element)) gegensatz += w;
    }
  }
  if (gewicht <= 0) throw new Error('Artanteile ohne Inhalt');
  distanz /= gewicht;
  gegensatz /= gewicht;

  const stufen = [...KREUZUNGSSTUFEN].sort((x, y) => x.distanz - y.distanz);
  const letzte = stufen[stufen.length - 1]!;
  const oben = stufen.find((s) => s.distanz >= distanz) ?? letzte;
  const unten = [...stufen].reverse().find((s) => s.distanz <= distanz) ?? stufen[0]!;
  const t = oben.distanz === unten.distanz ? 0 : (distanz - unten.distanz) / (oben.distanz - unten.distanz);
  const mische = (feld: 'fruchtbarkeit' | 'schlupfrate' | 'nachwuchsFruchtbarkeit') => unten[feld] + (oben[feld] - unten[feld]) * t;
  const naechste = t >= 0.5 ? oben : unten;

  const elementGegensatz = gegensatz >= 0.5;
  return {
    distanz,
    stufe: elementGegensatz ? 'ritual' : naechste.name,
    elementGegensatz,
    ritualNoetig: naechste.ritualNoetig || elementGegensatz,
    instabil: elementGegensatz,
    fruchtbarkeit: mische('fruchtbarkeit'),
    schlupfrate: mische('schlupfrate') * (1 - gegensatz * (1 - ELEMENT_GEGENSATZ_WIRKUNG.schlupfrate)),
    nachwuchsFruchtbarkeit: mische('nachwuchsFruchtbarkeit') * (1 - gegensatz * (1 - ELEMENT_GEGENSATZ_WIRKUNG.nachwuchsFruchtbarkeit)),
  };
}

function eintraege(anteile: Artanteile): [GrundartId, number][] {
  return (Object.entries(anteile) as [GrundartId, number | undefined][])
    .filter((e): e is [GrundartId, number] => typeof e[1] === 'number' && e[1] > 0);
}
