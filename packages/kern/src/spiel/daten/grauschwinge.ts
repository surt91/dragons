/**
 * Grauschwinge im Finale (C12, Auftraggeber 2026-12-04; Zahlen vorläufig, abzunehmen). Die Rechnung steht in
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
 * (etwa 10–20 % Siege für einen guten, trainierten Kampfdrachen mit guter Führung); alle gelöst → etwa 70–90 %, das
 * Finale bleibt eine Herausforderung. Eine Tabelle statt eines linearen Abzugs, weil erst die letzten Stücke den Frost
 * spürbar brechen. Kein Fehlversuchs-Nachlass (`PROBEN_KULISSEN.gruft`). Tests: eine Stelle mehr als lösbare
 * Bannstücke, Siegquoten über Seeds und Arten.
 */
export const GRAUSCHWINGE_STAERKE = [
  { schwierigkeit: 88, fuehrung: 0.90 },
  { schwierigkeit: 82, fuehrung: 0.88 },
  { schwierigkeit: 76, fuehrung: 0.86 },
  { schwierigkeit: 70, fuehrung: 0.84 },
  { schwierigkeit: 62, fuehrung: 0.80 },
  { schwierigkeit: 52, fuehrung: 0.72 },
  { schwierigkeit: 46, fuehrung: 0.58 },
] as const satisfies readonly GrauschwingeStaerke[];

/**
 * Maß der Art des Herausforderers (vorläufig, abzunehmen): Grauschwinges Werte sind für alle Kommandos gleich, und der
 * K.-o.-Kampf ist steil. Arten, die nicht für den Kampf gebaut sind, hätten mit denselben Werten kaum eine Chance
 * (gemessen 2026-12-06: Himmelsdrache, Funkendrache, Wyvern bei 46 → 0 % statt ~85 %).
 * Grauschwinge misst sich darum am Herausforderer: Seine Werte sinken mit diesem Faktor (bei Mischlingen nach Anteilen),
 * so dass ein guter, trainierter Drache jeder Art etwa dieselben Siegquoten hat (bei 5 gelösten ~10–25 %, bei 6 ~70–90 %).
 */
export const GRAUSCHWINGE_ART_MASS = {
  glutdrache: 1,
  lindwurm: 0.96,
  wyvern: 0.81,
  funkendrache: 0.76,
  himmelsdrache: 0.74,
} as const satisfies Readonly<Record<SpielArt, number>>;
