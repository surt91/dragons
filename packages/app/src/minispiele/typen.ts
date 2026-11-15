/**
 * Gemeinsame Schnittstelle aller Minispiele (ADR 0002, 0021).
 *
 * Ein Minispiel bekommt den Drachen (Aussehen und Werte) und einen Seed und liefert genau ein Ergebnis: im Rennen die
 * Rennzeit, im Zielschießen die Punkte, in der Schau die Leistung p (0–1, die Lage im Korridor). Rennzeit und Punkte
 * sind die Wertung selbst; die Regeln dazu stehen im Kern (`rennlauf`, `schiessstand`), damit Gegner und Personal
 * nach denselben Regeln antreten.
 *
 * Diese Datei ist frei von DOM und Svelte, damit Logik und Tests sie nutzen können.
 */
import type { Aussehen, Ausfuehrung, Platzierung, Spielstaerke } from '@drachen/kern';

export { type Leistungswerte, P_SAUBER, auf01, pAusLeistung, wert } from '@drachen/kern';
import type { Leistungswerte } from '@drachen/kern';

export interface MinispielEingabe {
  aussehen: Aussehen;
  werte: Leistungswerte;
  /** Bestimmt Strecke, Richter, Takt usw.; gleicher Seed → gleiches Spiel. */
  seed: number;
  /** Assistenzmodus: kein Spiel, sofort `p = 0,5`. */
  assistenz?: boolean;
  /** Die anderen Starter mit ihrem Ergebnis (aus der Startvorbereitung); leer auf der Entwicklerseite. */
  feld?: readonly Platzierung[];
  /** Name des Drachen und des Gestüts für die eigene Zeile der Rangliste. */
  drache?: string;
  gestuet?: string;
}

export interface MinispielErgebnis {
  /** Was an den Kern geht (`werteStartAus`): Rennzeit, Punkte bzw. in der Schau p. */
  ausfuehrung: Ausfuehrung;
  /** Das Ergebnis in der Einheit der Disziplin, wie es in der Rangliste steht; `null` im Assistenzmodus (rechnet der Kern). */
  ergebnis: number | null;
  /** Ergebnis stammt aus dem Assistenzmodus. */
  assistenz: boolean;
  /** Teilwerte zur Anzeige (Aufschlüsselung). */
  teilwerte: Readonly<Record<string, number>>;
  /** Gespielte Zeit in Sekunden. */
  dauer: number;
}

/** Callback-Schnittstelle der Minispiel-Komponenten. */
export interface MinispielProps extends MinispielEingabe {
  onergebnis: (ergebnis: MinispielErgebnis) => void;
  /** Testmodus: simulierte Eingaben (für Prüfungen und Bildschirmfotos). */
  testmodus?: Testmodus;
  /** Im Testmodus bei dieser Spielzeit (s) anhalten, z. B. für ein Bildschirmfoto. */
  haltBei?: number;
  /** Nach dem Ergebnis „Nochmal“ anbieten (Entwicklerseite). */
  wiederholbar?: boolean;
}

/** Simulierte Spielstärke im Testmodus. */
export type Testmodus = Spielstaerke;

export const TESTMODI: readonly Testmodus[] = ['gut', 'mittel', 'schwach'];

export function istTestmodus(x: unknown): x is Testmodus {
  return typeof x === 'string' && (TESTMODI as readonly string[]).includes(x);
}

/** `p` im Assistenzmodus: entspricht einem durchschnittlichen Spieler (wettbewerbe.md). */
export const ASSISTENZ_P = 0.5;

export function assistenzErgebnis(): MinispielErgebnis {
  return { ausfuehrung: ASSISTENZ_P, ergebnis: null, assistenz: true, teilwerte: {}, dauer: 0 };
}
