/**
 * Grauschwinge im Finale (C12, Auftraggeber 2026-12-04; Zahlen für den Echtzeit-Kampf vom 2026-12-27, abzunehmen). Die Rechnung steht in
 * `grauschwinge.ts`, die Kampfprobe in `abenteuer-probe.ts` (Kulisse `gruft`).
 */
import type { SpielArt } from './arten.ts';

/** Grauschwinges Werte (0–100, wie die Schwierigkeit einer Probe) und Führungsgüte im Finale. */
export interface GrauschwingeStaerke {
  readonly schwierigkeit: number;
  readonly fuehrung: number;
}

/**
 * Grauschwinges Stärke im Finale je Zahl der an der Werkbank gelösten Bannstücke (Stelle 0–6; C12, Auftraggeber
 * 2026-12-04; Zahlen vorläufig, abzunehmen): Alle Bannstücke aktiv → praktisch unbesiegbar; eins fehlt → noch sehr stark
 * (etwa 10–30 % Siege für einen guten, trainierten Kampfdrachen mit guter Führung); alle gelöst → etwa 70–90 %, das
 * Finale bleibt eine Herausforderung. Eine Tabelle statt eines linearen Abzugs, weil erst die letzten Stücke den Frost
 * spürbar brechen. Kein Fehlversuchs-Nachlass (`PROBEN_KULISSEN.gruft`). Tests: eine Stelle mehr als lösbare
 * Bannstücke, Siegquoten über Seeds und Arten.
 */
export const GRAUSCHWINGE_STAERKE = [
  { schwierigkeit: 80, fuehrung: 0.90 },
  { schwierigkeit: 70, fuehrung: 0.88 },
  { schwierigkeit: 62, fuehrung: 0.86 },
  { schwierigkeit: 55, fuehrung: 0.82 },
  { schwierigkeit: 48, fuehrung: 0.75 },
  { schwierigkeit: 42, fuehrung: 0.65 },
  { schwierigkeit: 36, fuehrung: 0.50 },
] as const satisfies readonly GrauschwingeStaerke[];

/**
 * Maß der Art des Herausforderers (vorläufig, abzunehmen): Grauschwinges Werte sind für alle Kommandos gleich, und der
 * K.-o.-Kampf ist steil. Grauschwinge misst sich darum am Herausforderer: Seine Werte ändern sich mit diesem Faktor
 * (bei Mischlingen nach Anteilen). Gemessen für den Echtzeit-Kampf (2026-12-27): Mit allen Bannstücken gewinnt ein
 * trainierter Drache jeder Art bei guter Führung meist, mit fünfen selten. Der Wyvern bleibt im Kampf der schwächste.
 */
export const GRAUSCHWINGE_ART_MASS = {
  glutdrache: 1,
  lindwurm: 1.15,
  wyvern: 0.9,
  funkendrache: 1,
  himmelsdrache: 1,
} as const satisfies Readonly<Record<SpielArt, number>>;
