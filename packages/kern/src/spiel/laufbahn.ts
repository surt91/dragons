/**
 * Laufbahn eines Drachen (B6, Spieltest 10): je Disziplin Erfahrung mit Stufe und Wirkung, Starts und Siege. Alles
 * abgeleitet aus Drache und Ergebnissen (Kern-Regel 6); für den Kopf des Lebensbuchs. Titel liefert `ehrentitel`.
 */
import { erfahrungsStufe, type ErfahrungsStufe } from './drachenleben.ts';
import { DISZIPLINEN, type Disziplin, type Spielstand } from './typen.ts';
import { ehrenplatz } from './wettbewerb-einheit.ts';

export interface LaufbahnDisziplin {
  readonly disziplin: Disziplin;
  /** Erfahrung 0–100, gerundet. */
  readonly erfahrung: number;
  readonly stufe: ErfahrungsStufe;
  readonly starts: number;
  /** Erste Plätze im Feld (`ehrenplatz`), wie sie auch für Championtitel zählen. */
  readonly siege: number;
}

export interface Laufbahn {
  readonly disziplinen: readonly LaufbahnDisziplin[];
}

export function laufbahn(stand: Spielstand, drachenId: string): Laufbahn {
  const d = stand.drachen[drachenId];
  const ergebnisse = stand.wettbewerb.ergebnisse.filter((e) => e.drachenId === drachenId);
  const disziplinen = DISZIPLINEN.map((x): LaufbahnDisziplin => {
    const eigene = ergebnisse.filter((e) => e.disziplin === x);
    const erfahrung = d?.erfahrung[x] ?? 0;
    return {
      disziplin: x, erfahrung: Math.round(erfahrung), stufe: erfahrungsStufe(erfahrung),
      starts: eigene.length, siege: eigene.filter((e) => ehrenplatz(e) === 1).length,
    };
  });
  return { disziplinen };
}
