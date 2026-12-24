/**
 * Grauschwinges Stärke im Finale (C12, Auftraggeber 2026-12-04): eine Tabelle je Zahl gelöster Bannstücke
 * (`GRAUSCHWINGE_STAERKE`), dazu ein Maß für die Art des Herausforderers.
 *
 * - **Tabelle statt Abzug:** Vor dem letzten Bannstück ist er übermächtig; erst die letzten Stücke brechen den Frost.
 * - **Maß der Art (vorläufig, abzunehmen):** Arten, die nicht für den Kampf gebaut sind, verlören sonst fast immer
 *   (`GRAUSCHWINGE_ART_MASS`); bei Mischlingen nach Anteilen. Innerhalb einer Art entscheiden Zucht, Training und
 *   Führung wie sonst.
 */
import { istSpielArt } from './daten/arten.ts';
import { GRAUSCHWINGE_ART_MASS, GRAUSCHWINGE_STAERKE, type GrauschwingeStaerke } from './daten/grauschwinge.ts';
import { geloesteBannstuecke } from './fundstuecke.ts';
import type { Drache, Spielstand } from './typen.ts';

/** Maß der Art eines Drachen (`GRAUSCHWINGE_ART_MASS`), bei Mischlingen nach Anteilen; ohne Spielart-Anteile 1. */
export function artMassGegenGrauschwinge(d: Pick<Drache, 'artanteile'>): number {
  let summe = 0;
  let gewicht = 0;
  for (const [art, anteil] of Object.entries(d.artanteile)) {
    if (!istSpielArt(art) || !anteil) continue;
    summe += anteil * GRAUSCHWINGE_ART_MASS[art];
    gewicht += anteil;
  }
  return gewicht > 0 ? summe / gewicht : 1;
}

/** Wie der alte Wächter heißt: „Der Fahle“, bis Odila seinen Namen in der Chronik gefunden hat (`odila-name`). */
export function waechterName(stand: Spielstand): string {
  return stand.ausfluege.erlebt['odila-name']?.abgeschlossen !== undefined ? 'Grauschwinge' : 'Der Fahle';
}

/** Grauschwinges Stärke gegen diesen Drachen bei der Zahl gelöster Bannstücke des Stands. */
export function grauschwingeStaerke(stand: Spielstand, d: Pick<Drache, 'artanteile'>): GrauschwingeStaerke {
  const tabelle: readonly GrauschwingeStaerke[] = GRAUSCHWINGE_STAERKE;
  const zeile = tabelle[Math.min(geloesteBannstuecke(stand), tabelle.length - 1)]!;
  return { schwierigkeit: Math.round(zeile.schwierigkeit * artMassGegenGrauschwinge(d)), fuehrung: zeile.fuehrung };
}
