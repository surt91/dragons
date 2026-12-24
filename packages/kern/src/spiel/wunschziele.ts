/**
 * Eigene Zuchtziele (ADR 0048): Der Spieler wählt sichtbare Merkmale, auf die er züchtet – je Merkmal höchstens eines.
 * Sie ändern keine Regel; das Spiel zeigt nur, welche Drachen und Eier sie erfüllen. Die Merkmale sind dieselben wie
 * bei den Lieferaufträgen (`AuftragWunsch`), ohne das Geschlecht. Der Standard des Verbands hat eigene Zuchtziele
 * (`standard.ts`).
 *
 * Bei Eiern zählt nur, was die Geräte zeigen: Fehlt eines, das für das Merkmal nötig ist, bleibt es `'unbekannt'`.
 */
import type { Aussehen } from '../aussehen.ts';
import { ausdruecken } from '../genetik/phaenotyp.ts';
import { trifftAussehen, wunschText } from './auftraege.ts';
import { FARBFAMILIEN, HORN_WUNSCH_TEXT, MUSTER_WUENSCHE, RUECKEN_WUNSCH_TEXT, SCHWANZ_WUNSCH_TEXT } from './daten/auftraege.ts';
import { WUNSCHZIEL_ARTEN, WUNSCHZIEL_GERAETE } from './daten/wunschziele.ts';
import { geraeteAmEi } from './grundlagen.ts';
import { type AussehensWunsch, type Spielstand, Spielfehler } from './typen.ts';

export type WunschzielArt = AussehensWunsch['art'];

/** Wie es um ein Ziel steht; `'unbekannt'` nur bei Eiern, solange ein Gerät fehlt. */
export type WunschzielStufe = 'erfuellt' | 'offen' | 'unbekannt';

export interface WunschzielStand {
  readonly ziel: AussehensWunsch;
  readonly text: string;
  readonly stufe: WunschzielStufe;
}

const schluessel = <T extends string>(x: Readonly<Record<T, string>>): readonly T[] => Object.keys(x) as T[];

/** Alle wählbaren Ziele je Merkmal, in der Reihenfolge der Auswahl. */
export const WUNSCHZIEL_AUSWAHL: Readonly<Record<WunschzielArt, readonly AussehensWunsch[]>> = {
  farbe: FARBFAMILIEN.map((wert) => ({ art: 'farbe', wert })),
  muster: MUSTER_WUENSCHE.map((wert) => ({ art: 'muster', wert })),
  horn: schluessel(HORN_WUNSCH_TEXT).map((wert) => ({ art: 'horn', wert })),
  ruecken: schluessel(RUECKEN_WUNSCH_TEXT).map((wert) => ({ art: 'ruecken', wert })),
  schwanz: schluessel(SCHWANZ_WUNSCH_TEXT).map((wert) => ({ art: 'schwanz', wert })),
  schillern: [{ art: 'schillern' }],
};

/** Die gewählten Ziele in fester Reihenfolge. */
export function wunschziele(stand: Spielstand): readonly AussehensWunsch[] {
  return stand.wunschziele ?? [];
}

const gleich = (a: AussehensWunsch, b: AussehensWunsch): boolean =>
  a.art === b.art && ('wert' in a ? a.wert : null) === ('wert' in b ? b.wert : null);

export function pruefeWunschziel(ziel: AussehensWunsch): string | null {
  return (WUNSCHZIEL_AUSWAHL[ziel.art] ?? []).some((x) => gleich(x, ziel)) ? null : 'Dieses Zuchtziel gibt es nicht.';
}

/** Setzt das Ziel seines Merkmals und ersetzt ein früheres. */
export function setzeWunschziel(stand: Spielstand, ziel: AussehensWunsch): Spielstand {
  const grund = pruefeWunschziel(ziel);
  if (grund) throw new Spielfehler('unbekanntesWunschziel', grund);
  const neu = [...wunschziele(stand).filter((x) => x.art !== ziel.art), ziel];
  return { ...stand, wunschziele: WUNSCHZIEL_ARTEN.flatMap((art) => neu.filter((x) => x.art === art)) };
}

/** Nimmt das Ziel eines Merkmals zurück. */
export function loescheWunschziel(stand: Spielstand, art: WunschzielArt): Spielstand {
  return { ...stand, wunschziele: wunschziele(stand).filter((x) => x.art !== art) };
}

/** Stand der eigenen Ziele an einem sichtbaren Drachen (eigener, angebotener oder Deckrüde). */
export function wunschzielStand(stand: Spielstand, aussehen: Aussehen): readonly WunschzielStand[] {
  return wunschziele(stand).map((ziel) => ({ ziel, text: wunschText(ziel), stufe: trifftAussehen(aussehen, ziel) ? 'erfuellt' : 'offen' }));
}

/** Stand der eigenen Ziele an einem Ei: das ausgewachsene Aussehen, soweit die Geräte es zeigen. */
export function wunschzielStandEi(stand: Spielstand, eiId: string): readonly WunschzielStand[] {
  const ei = stand.eier[eiId];
  if (!ei) throw new Spielfehler('unbekanntesEi', `Ei ${eiId} gibt es nicht (mehr).`);
  const geraete = geraeteAmEi(stand);
  const { aussehen } = ausdruecken(ei.genom, { musterSeed: ei.musterSeed });
  return wunschziele(stand).map((ziel) => ({
    ziel, text: wunschText(ziel),
    stufe: !WUNSCHZIEL_GERAETE[ziel.art].every((g) => geraete.includes(g)) ? 'unbekannt' : trifftAussehen(aussehen, ziel) ? 'erfuellt' : 'offen',
  }));
}
