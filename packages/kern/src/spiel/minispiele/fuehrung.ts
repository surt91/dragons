/**
 * Führungsgüte p (0–1): wie gut ein Start geführt wurde, gemessen an zwei simulierten Bezugsläufen desselben Drachen
 * auf derselben Aufgabe (ADR 0021). Für den selbst geführten Start leitet der Kern p aus dem Ergebnis des Minispiels ab
 * (Worte „Führung hervorragend/gut …“); für Gegner, Personal und Assistenzmodus ist es umgekehrt: Ihr p legt ihr
 * Ergebnis zwischen die Bezugsläufe (`leistungBeiP`).
 */
import type { AttributId } from '../../genetik/typen.ts';

/** p eines sauberen Laufs ohne Taktik bzw. Gespür (Bezugspunkt aller Minispiele). */
export const P_SAUBER = 0.3;

/** Spielstärke eines simulierten Spielers (Testmodus der Minispiele, Prüfungen). */
export type Spielstaerke = 'gut' | 'mittel' | 'schwach';
export const SPIELSTAERKEN: readonly Spielstaerke[] = ['gut', 'mittel', 'schwach'];

/** Bezugsläufe eines Drachen, als Leistung (größer = besser): kein Ertrag, sauber ohne Taktik, bestmöglich. */
export interface Leistungsbezug {
  readonly null: number;
  readonly sauber: number;
  readonly ideal: number;
}

/** Begrenzt auf [0, 1]; NaN wird zu 0. */
export function auf01(x: number): number {
  if (!(x > 0)) return 0;
  return x > 1 ? 1 : x;
}

/**
 * p aus einer Leistung (größer = besser), stückweise linear und monoton zwischen den drei Bezugspunkten:
 * `null` → 0, `sauber` → `P_SAUBER`, `ideal` (und besser) → 1.
 */
export function pAusLeistung(leistung: number, bezug: Leistungsbezug): number {
  if (!Number.isFinite(leistung)) return 0;
  if (leistung >= bezug.sauber) return auf01(P_SAUBER + (1 - P_SAUBER) * ((leistung - bezug.sauber) / Math.max(1e-9, bezug.ideal - bezug.sauber)));
  return auf01(P_SAUBER * ((leistung - bezug.null) / Math.max(1e-9, bezug.sauber - bezug.null)));
}

/** Umkehrung von `pAusLeistung`: die Leistung bei einer Führungsgüte p (begrenzt auf [0, 1]). */
export function leistungBeiP(p: number, bezug: Leistungsbezug): number {
  const q = auf01(p);
  if (q >= P_SAUBER) return bezug.sauber + ((q - P_SAUBER) / (1 - P_SAUBER)) * (bezug.ideal - bezug.sauber);
  return bezug.null + (q / P_SAUBER) * (bezug.sauber - bezug.null);
}

/** Attributwerte (Skala 0–100), aus denen ein Minispiel das Verhalten des Drachen liest; fehlende Werte gelten als 50. */
export type Leistungswerte = Readonly<Partial<Record<AttributId, number>>>;

/** Wert eines Attributs (0–100), Standard 50. */
export function wert(werte: Leistungswerte, id: AttributId, standard = 50): number {
  const w = werte[id];
  return typeof w === 'number' && Number.isFinite(w) ? Math.max(0, Math.min(100, w)) : standard;
}
