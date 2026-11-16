/**
 * Stellwerte (Code-Review F13): die eine Stelle, über die alles läuft, was ein Schwierigkeitsgrad verstellen kann.
 * Die Grundwerte bleiben in ihren Tabellen; hier kommt nur der Faktor des Grads dazu (`SCHWIERIGKEITEN`). Wer einen
 * dieser Werte braucht, liest ihn hier und nicht in der Tabelle – sonst wirkte ein Grad an dieser Stelle nicht.
 */
import { FUTTER } from './daten/aufzucht.ts';
import { FUEHRUNG } from './daten/minispiele.ts';
import { SCHWIERIGKEITEN, SCHWIERIGKEIT_OHNE_WAHL, type Stellwerte } from './daten/schwierigkeit.ts';
import { NPC_FELD, NPC_NIVEAU_GRENZEN } from './daten/wettbewerb.ts';
import { START } from './daten/wirtschaft.ts';
import type { Disziplin, FutterId, Jahreszeit, Liga, Schwierigkeit } from './typen.ts';

/** Faktoren des Grads eines Spiels. Ohne Wahl (Feld fehlt) gilt `SCHWIERIGKEIT_OHNE_WAHL`, also „Ausgewogen“. */
export function stellwerte(stand: { readonly schwierigkeit?: Schwierigkeit }): Stellwerte {
  return SCHWIERIGKEITEN[stand.schwierigkeit ?? SCHWIERIGKEIT_OHNE_WAHL];
}

/** Gold beim Spielstart. */
export function startgeld(w: Stellwerte): number {
  return Math.round(START.geld * w.startgeld);
}

/** Preis einer Ausgabe (Gerät, Ausbau, Ausrüstung, Handgeld, Gehalt) aus ihrem Grundpreis, auf ganze Gold gerundet. */
export function preisNachGrad(w: Stellwerte, grundpreis: number): number {
  return Math.round(grundpreis * w.preise);
}

/**
 * Preis von `menge` Portionen Futter in einer Jahreszeit (ungerundet; die Wochenkosten rundet `versorgung`). Die
 * Reihenfolge der Faktoren ist die der Wochenkosten, damit Anzeige und Abbuchung bitgleich rechnen.
 */
export function futterpreis(w: Stellwerte, futter: FutterId, jahreszeit: Jahreszeit, menge = 1): number {
  const f = FUTTER[futter];
  return menge * f.preis * f.saison[jahreszeit] * w.preise;
}

/** Niveau der Gegner einer Liga in einer Disziplin: Mittel, Streuung und Grenzen (Anteil bzw. Faktor, `NPC_FELD`). */
export interface GegnerStaerke {
  readonly mittel: number;
  readonly streuung: number;
  readonly grenzen: readonly [number, number];
}

export function gegnerStaerke(w: Stellwerte, liga: Liga, disziplin: Disziplin): GegnerStaerke {
  const { mittel, streuung } = NPC_FELD[liga][disziplin];
  const [unten, oben] = NPC_NIVEAU_GRENZEN[disziplin];
  const f = w.gegnerNiveau;
  return { mittel: mittel * f, streuung: streuung * f, grenzen: [unten * f, oben * f] };
}

/** Höchste Führungsgüte der Gegner in Rennen und Zielschießen (`FUEHRUNG.gegnerHoechstens`, nie über 1). */
export function gegnerFuehrungHoechstens(w: Stellwerte): number {
  return Math.min(1, FUEHRUNG.gegnerHoechstens * w.gegnerFuehrung);
}
