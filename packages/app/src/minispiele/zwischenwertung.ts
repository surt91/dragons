/** Zwischenwertung einer Meisterschaft (Finalring der Schau, Etappen im Zielschießen; ADR 0043): Rangliste und wer weiterkommt (rein). */
import { cutPlatz } from '@drachen/kern';

export interface Zwischenzeile {
  readonly name: string;
  readonly gestuet: string;
  readonly punkte: number;
  readonly eigen: boolean;
}

export interface Zwischenwertung {
  /** Alle Starter, die noch dabei sind, bester zuerst; bei Gleichstand steht der eigene Drache vorn. */
  readonly zeilen: readonly Zwischenzeile[];
  /** Platz des eigenen Drachen (ab 1). */
  readonly platz: number;
  /** So viele kommen weiter. */
  readonly grenze: number;
  /** Kommt der eigene Drache weiter? */
  readonly weiter: boolean;
}

export function zwischenwertung(
  drache: string, eigen: number, gegner: readonly Omit<Zwischenzeile, 'eigen'>[], grenze: number,
): Zwischenwertung {
  const platz = cutPlatz(eigen, gegner.map((g) => g.punkte));
  const andere = gegner.map((g): Zwischenzeile => ({ ...g, eigen: false })).sort((a, b) => b.punkte - a.punkte);
  return {
    zeilen: andere.toSpliced(platz - 1, 0, { name: drache, gestuet: 'Dein Gestüt', punkte: eigen, eigen: true }),
    platz, grenze, weiter: platz <= grenze,
  };
}
