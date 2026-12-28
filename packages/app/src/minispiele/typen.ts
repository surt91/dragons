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
import { ASSISTENZ_P, type Aussehen, type Ausfuehrung, type Jahreszeit, type Platzierung, type ProbenKulisse, type ProbenMass, SPIELSTAERKEN, type Spielstaerke, type kartelesen } from '@drachen/kern';

export { type Leistungswerte, P_SAUBER, auf01, wert } from '@drachen/kern';
import type { Leistungswerte } from '@drachen/kern';
import { ENTWICKLERHILFEN } from '../lib/entwicklerhilfen.ts';

interface MinispielEingabe {
  aussehen: Aussehen;
  werte: Leistungswerte;
  /** Bestimmt Strecke, Richter, Takt usw.; gleicher Seed → gleiches Spiel. */
  seed: number;
  /** Jahreszeit, in der gespielt wird: die des Festtags, im Übungslauf und in der Probe die des Spielstands. */
  jahreszeit: Jahreszeit;
  /** Assistenzmodus: kein Spiel, sofort `p = 0,5`. */
  assistenz?: boolean;
  /** Die anderen Starter mit ihrem Ergebnis (aus der Startvorbereitung); leer auf der Entwicklerseite. */
  feld?: readonly Platzierung[];
  /** Name des Drachen und des Gestüts für die eigene Zeile der Rangliste. */
  drache?: string;
  gestuet?: string;
}

/** Was „Karte lesen“ an den Kern gibt (`waehleImAusflug`): die Stelle, an der gegraben wurde. */
export interface Grabungsstelle {
  readonly grabung: kartelesen.Lage;
}

/**
 * Ergebnis eines Minispiels. `A` ist, was an den Kern geht: in den Wettbewerbsspielen Rennzeit, Punkte bzw. in der Schau
 * p (`werteStartAus`), beim Karte lesen die Grabungsstelle.
 */
export interface MinispielErgebnis<A = Ausfuehrung> {
  /** Was an den Kern geht (`werteStartAus` bzw. `waehleImAusflug`). */
  ausfuehrung: A;
  /** Das Ergebnis in der Einheit der Disziplin, wie es in der Rangliste steht; `null` im Assistenzmodus (rechnet der Kern) und
   * beim Karte lesen (ob die Stelle trifft, weiß nur der Kern). */
  ergebnis: number | null;
  /** Ergebnis stammt aus dem Assistenzmodus. */
  assistenz: boolean;
  /** Teilwerte zur Anzeige (Aufschlüsselung). */
  teilwerte: Readonly<Record<string, number>>;
  /** Gespielte Zeit in Sekunden. */
  dauer: number;
}

/** Callback-Schnittstelle der Minispiel-Komponenten (`A`: was an den Kern geht, siehe `MinispielErgebnis`). */
export interface MinispielProps<A = Ausfuehrung> extends MinispielEingabe {
  onergebnis: (ergebnis: MinispielErgebnis<A>) => void;
  /** Testmodus: simulierte Eingaben (für Prüfungen und Bildschirmfotos). */
  testmodus?: Testmodus;
  /** Im Testmodus bei dieser Spielzeit (s) anhalten, z. B. für ein Bildschirmfoto. */
  haltBei?: number;
  /** Nach dem Ergebnis „Nochmal“ anbieten (Entwicklerseite). */
  wiederholbar?: boolean;
}

/**
 * Kurze Probe in einem Abenteuer (`ausflugsProbe` im Kern): ein Wettbewerbsspiel in kürzerer Fassung, ohne Gegnerfeld,
 * mit eigener Kulisse und der Schwelle als Ziel (höchste Rennzeit bzw. mindeste Punkte, in der Einheit der Disziplin).
 */
export interface ProbenZiel {
  readonly kulisse: ProbenKulisse;
  readonly schwelle: number;
}

/**
 * Zielschieß-Probe: dazu, woran sie sich misst – Punkte (Schwelle) oder alle Ziele (ADR 0045: Die Schwelle ist dann die
 * Zahl der Ziele, und das Spiel meldet `{ gefallen }`).
 */
export interface ZielProbe extends ProbenZiel {
  readonly mass: ProbenMass;
}

/** Simulierte Spielstärke im Testmodus (`test=gut` in der Adresse); die veröffentlichte Fassung kennt ihn nicht. */
export type Testmodus = Spielstaerke;

export function istTestmodus(x: unknown): x is Testmodus {
  return ENTWICKLERHILFEN && typeof x === 'string' && (SPIELSTAERKEN as readonly string[]).includes(x);
}

export function assistenzErgebnis(): MinispielErgebnis {
  return { ausfuehrung: ASSISTENZ_P, ergebnis: null, assistenz: true, teilwerte: {}, dauer: 0 };
}
