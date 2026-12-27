/**
 * Verhältnis zu den Rivalen mit Züchter (ADR 0049): wie gern sie mit dem Gestüt zu tun haben. Es wächst durch Taten
 * (bisher nur durch das eigene Hoffest) und hat mit der Bilanz nichts zu tun. Gespeichert sind nur die Punkte
 * (`RivalenStand.verhaeltnis`), die Stufe ist abgeleitet.
 */
import {
  VERHAELTNIS_HOECHSTENS, VERHAELTNIS_STUFE, VERHAELTNIS_STUFEN, type Verhaeltnisstufe, ZUECHTER,
} from './daten/rivalen.ts';
import type { RivaleId } from './daten/wettbewerb.ts';
import { rivaleBegegnet } from './rivalen.ts';
import type { Spielstand } from './typen.ts';

export interface RivalenVerhaeltnis {
  readonly punkte: number;
  readonly stufe: Verhaeltnisstufe;
  /** Name der Stufe, z. B. „geschätzt“. */
  readonly name: string;
  /** Nächste Stufe und was bis dahin fehlt; `null` auf der höchsten. */
  readonly naechste: { readonly stufe: Verhaeltnisstufe; readonly name: string; readonly fehlen: number } | null;
}

/** Verhältnis zu einem Rivalen; `null`, solange das Gestüt ihm nicht begegnet ist (und bei Gestüten ohne Züchter). */
export function rivalenVerhaeltnis(stand: Spielstand, id: RivaleId): RivalenVerhaeltnis | null {
  if (!rivaleBegegnet(stand, id)) return null;
  const punkte = stand.rivalen.verhaeltnis?.[id] ?? 0;
  const i = VERHAELTNIS_STUFEN.findLastIndex((x) => punkte >= VERHAELTNIS_STUFE[x].ab);
  const stufe = VERHAELTNIS_STUFEN[i]!;
  const naechste = VERHAELTNIS_STUFEN[i + 1];
  return {
    punkte, stufe, name: VERHAELTNIS_STUFE[stufe].name,
    naechste: naechste ? { stufe: naechste, name: VERHAELTNIS_STUFE[naechste].name, fehlen: VERHAELTNIS_STUFE[naechste].ab - punkte } : null,
  };
}

/** Ist das Verhältnis zu diesem Rivalen mindestens so gut? Die Abfrage für alles, was ein gutes Verhältnis voraussetzt. */
export function verhaeltnisMindestens(stand: Spielstand, id: RivaleId, stufe: Verhaeltnisstufe): boolean {
  const v = rivalenVerhaeltnis(stand, id);
  return v !== null && VERHAELTNIS_STUFEN.indexOf(v.stufe) >= VERHAELTNIS_STUFEN.indexOf(stufe);
}

/** Verändert das Verhältnis zu einem Rivalen mit Züchter um `punkte` (zwischen 0 und `VERHAELTNIS_HOECHSTENS`). */
export function mitVerhaeltnis(stand: Spielstand, id: RivaleId, punkte: number): Spielstand {
  if (!ZUECHTER[id]) return stand;
  const neu = Math.max(0, Math.min(VERHAELTNIS_HOECHSTENS, (stand.rivalen.verhaeltnis?.[id] ?? 0) + punkte));
  return { ...stand, rivalen: { ...stand.rivalen, verhaeltnis: { ...stand.rivalen.verhaeltnis, [id]: neu } } };
}
