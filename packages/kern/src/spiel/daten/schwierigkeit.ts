/**
 * Stellgrößen der Schwierigkeitsgrade (Code-Review F13, design/systeme/spielstart.md): Ein Grad ändert den Rahmen, nicht
 * die Regeln. Die Grundwerte bleiben in ihren Tabellen (`START`, `GERAETE`, `NPC_FELD` …); ein Grad setzt je Stellgröße
 * nur einen Faktor darauf. Gelesen wird über `stellwerte(stand)` und die Abfragen in `stellwerte.ts`.
 */
import type { Schwierigkeit } from '../typen.ts';

/**
 * Was ein Grad verstellen kann:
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

/** Die Grade. „Ausgewogen“ ist das Spiel mit den Werten der Tabellen. */
export const SCHWIERIGKEITEN = {
  ausgewogen: { startgeld: 1, preise: 1, gegnerNiveau: 1, gegnerFuehrung: 1 },
} as const satisfies Readonly<Record<Schwierigkeit, Stellwerte>>;

/** Grad eines Spiels, das keinen gewählt hat (Feld `schwierigkeit` fehlt). */
export const SCHWIERIGKEIT_OHNE_WAHL: Schwierigkeit = 'ausgewogen';
