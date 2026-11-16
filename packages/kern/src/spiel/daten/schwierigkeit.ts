/**
 * Stellgrößen der Schwierigkeitsgrade (Code-Review F13, design/systeme/spielstart.md): Ein Grad ändert den Rahmen, nicht
 * die Regeln. Die Grundwerte bleiben in ihren Tabellen (`START`, `GERAETE`, `NPC_FELD` …); ein Grad setzt je Stellgröße
 * nur einen Faktor darauf. Gelesen wird über `stellwerte(stand)` und die Abfragen in `stellwerte.ts`.
 *
 * Die Grade sind die drei Voreinstellungen der Gründung (Auftraggeber, 2026-11-17): „Schwer“, „Normal“, „Sandbox“. Was
 * ein Grad bei der Gründung erlaubt (Gründungspunkte, seltene Arten), steht in `GRUENDUNG_JE_GRAD` (`daten/gruendung.ts`).
 */
import type { Schwierigkeit } from '../typen.ts';

/**
 * Was ein Grad im laufenden Spiel verstellen kann:
 * - `startgeld`: Gold beim Spielstart (`START.geld`); wirkt einmal, in `neuesSpiel`.
 * - `preise`: was das Gestüt kauft – Drachen beim Händler, Ausrüstung, Geräte, Ausbau von Gebäuden und Anlagen,
 *   Handgeld und Gehalt des Personals, Futter. Wirkt laufend; Händlerangebot und Gehalt werden beim Anbieten bzw.
 *   Einstellen festgelegt und stehen so im Stand.
 * - `gegnerNiveau`: Stärke der Gegnerfelder je Liga und Disziplin (`NPC_FELD`: Mittel und Streuung, mit ihnen die
 *   Grenzen `NPC_NIVEAU_GRENZEN`).
 * - `gegnerFuehrung`: Deckel der Führungsgüte der Gegner in Rennen und Zielschießen (`FUEHRUNG.gegnerHoechstens`,
 *   höchstens 1).
 */
export const STELLGROESSEN = ['startgeld', 'preise', 'gegnerNiveau', 'gegnerFuehrung'] as const;
export type Stellgroesse = (typeof STELLGROESSEN)[number];

/** Faktoren eines Grads, je Stellgröße (1 = Grundwert aus den Daten). */
export type Stellwerte = Readonly<Record<Stellgroesse, number>>;

/**
 * Die Grade im laufenden Spiel. „Normal“ (`ausgewogen`) ist das Spiel mit den Werten der Tabellen.
 *
 * „Schwer“ verstellt auch das laufende Spiel: weniger Startgold, höhere Preise, etwas stärkere Gegnerdrachen (nicht
 * besser geführte). Die Sandbox ist ein Baukasten, kein leichteres Spiel: Sie bleibt bei den Grundwerten. Vom
 * Auftraggeber am 2026-11-17 entschieden („6. Vorschlag ist gut“, Variante „Schwer A“ der Vorlage in ADR 0031).
 */
export const SCHWIERIGKEITEN = {
  schwer: { startgeld: 0.75, preise: 1.1, gegnerNiveau: 1.05, gegnerFuehrung: 1 },
  ausgewogen: { startgeld: 1, preise: 1, gegnerNiveau: 1, gegnerFuehrung: 1 },
  sandbox: { startgeld: 1, preise: 1, gegnerNiveau: 1, gegnerFuehrung: 1 },
} as const satisfies Readonly<Record<Schwierigkeit, Stellwerte>>;

/** Grad eines Spiels, das keinen gewählt hat (Feld `schwierigkeit` fehlt). */
export const SCHWIERIGKEIT_OHNE_WAHL: Schwierigkeit = 'ausgewogen';

/** Namen der Grade (Entscheidung des Auftraggebers: „Schwer, normal und Sandbox“), in der Reihenfolge der Wahl. */
export const SCHWIERIGKEIT_NAME = {
  schwer: 'Schwer',
  ausgewogen: 'Normal',
  sandbox: 'Sandbox',
} as const satisfies Readonly<Record<Schwierigkeit, string>>;

/** Die Grade in der Reihenfolge der Wahl auf der Gründungsurkunde (aus `SCHWIERIGKEIT_NAME`, also vollständig). */
export const SCHWIERIGKEIT_REIHENFOLGE = Object.keys(SCHWIERIGKEIT_NAME) as readonly Schwierigkeit[];
