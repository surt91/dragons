/**
 * Gemeinsame Schnittstelle aller Minispiele (ADR 0002).
 *
 * Ein Minispiel bekommt den Drachen (Aussehen und Werte) und einen Seed und liefert genau
 * ein Ergebnis mit `p ∈ [0, 1]`: die Lage im Leistungskorridor. Es misst die Ausführungsqualität
 * RELATIV zum eigenen Drachen und verändert den Basiswert nicht – den berechnet der Kern.
 *
 * Diese Datei ist frei von DOM und Svelte, damit Logik und Tests sie nutzen können.
 */
import type { Aussehen, AttributId } from '@drachen/kern';

/** Attributwerte des Drachen (Skala 0–100); fehlende Werte gelten als 50. */
export type Leistungswerte = Readonly<Partial<Record<AttributId, number>>>;

export interface MinispielEingabe {
  aussehen: Aussehen;
  werte: Leistungswerte;
  /** Bestimmt Strecke, Richter, Takt usw.; gleicher Seed → gleiches Spiel. */
  seed: number;
  /** Assistenzmodus: kein Spiel, sofort `p = 0,5`. */
  assistenz?: boolean;
}

export interface MinispielErgebnis {
  /** Lage im Leistungskorridor, 0 = unteres Ende, 1 = oberes Ende. */
  p: number;
  /** Ergebnis stammt aus dem Assistenzmodus. */
  assistenz: boolean;
  /** Teilwerte zur Anzeige und Auswertung (je 0–1, sofern nicht anders benannt). */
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
export type Testmodus = 'gut' | 'mittel' | 'schwach';

export const TESTMODI: readonly Testmodus[] = ['gut', 'mittel', 'schwach'];

export function istTestmodus(x: unknown): x is Testmodus {
  return typeof x === 'string' && (TESTMODI as readonly string[]).includes(x);
}

/** `p` im Assistenzmodus: entspricht einem durchschnittlichen Spieler (wettbewerbe.md). */
export const ASSISTENZ_P = 0.5;

export function assistenzErgebnis(): MinispielErgebnis {
  return { p: ASSISTENZ_P, assistenz: true, teilwerte: {}, dauer: 0 };
}

/** p eines sauberen Laufs ohne Taktik bzw. Gespür (Bezugspunkt der Wertung aller Minispiele, ADR 0002). */
export const P_SAUBER = 0.3;

/**
 * p aus einer Leistung (größer = besser), stückweise linear und monoton zwischen drei Bezugspunkten desselben Drachen:
 * `null` → 0, `sauber` → `P_SAUBER`, `ideal` (und besser) → 1.
 */
export function pAusLeistung(leistung: number, bezug: { readonly null: number; readonly sauber: number; readonly ideal: number }): number {
  if (!Number.isFinite(leistung)) return 0;
  if (leistung >= bezug.sauber) return auf01(P_SAUBER + (1 - P_SAUBER) * ((leistung - bezug.sauber) / Math.max(1e-9, bezug.ideal - bezug.sauber)));
  return auf01(P_SAUBER * ((leistung - bezug.null) / Math.max(1e-9, bezug.sauber - bezug.null)));
}

/** Begrenzt auf [0, 1]; NaN wird zu 0. */
export function auf01(x: number): number {
  if (!(x > 0)) return 0;
  return x > 1 ? 1 : x;
}

/** Wert eines Attributs (0–100), Standard 50. */
export function wert(werte: Leistungswerte, id: AttributId, standard = 50): number {
  const w = werte[id];
  return typeof w === 'number' && Number.isFinite(w) ? Math.max(0, Math.min(100, w)) : standard;
}

/** Kurzes Urteil zu `p` für die Anzeige. */
export function urteil(p: number): string {
  if (p >= 0.9) return 'Meisterhaft';
  if (p >= 0.75) return 'Sehr gut';
  if (p >= 0.55) return 'Gut';
  if (p >= 0.4) return 'Ordentlich';
  if (p >= 0.2) return 'Holprig';
  return 'Verpatzt';
}
