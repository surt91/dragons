/**
 * Gespeicherter Teil des Trophäenzimmers und besondere Fundstücke (ADR 0023). Liegt unter den Fachmodulen, damit
 * Ausflüge (und später Schatzsuchen, Expeditionen, Briefe) Fundstücke vergeben können, ohne das Trophäenzimmer zu kennen.
 */
import { BANNSTUECK_REZEPTE, BESONDERE_FUNDSTUECKE, type FundstueckId } from './daten/trophaeenzimmer.ts';
import type { Spielstand, TrophaeenzimmerStand } from './typen.ts';

/** Das leere Trophäenzimmer eines neuen Spiels. */
export const LEERES_TROPHAEENZIMMER: TrophaeenzimmerStand = {
  fundstuecke: [], pokalschrank: null, vitrine: [], ehrenplaetze: [], wandplaetze: [], rahmen: [], gedenktafeln: [], briefe: [], gemalt: [],
};

/** Der gespeicherte Teil des Trophäenzimmers. */
export function zimmerVon(stand: Spielstand): TrophaeenzimmerStand {
  return stand.trophaeenzimmer;
}

export function mitZimmer(stand: Spielstand, zimmer: TrophaeenzimmerStand): Spielstand {
  return { ...stand, trophaeenzimmer: zimmer };
}

/** Ob das Gestüt das besondere Fundstück schon besitzt. */
export function besitztFundstueck(stand: Spielstand, id: FundstueckId): boolean {
  return zimmerVon(stand).fundstuecke.some((f) => f.id === id);
}

/**
 * Ein besonderes Fundstück geht in den Besitz des Gestüts, mit Vermerk, welcher Drache es gefunden hat. Es liegt danach
 * in der Truhe des Trophäenzimmers, bis der Spieler es ausstellt. Jedes Stück gibt es nur einmal: Besitzt das Gestüt es
 * schon, ändert sich nichts (`neu: false`).
 */
export function nimmFundstueckAuf(stand: Spielstand, id: FundstueckId, drachenId: string): { stand: Spielstand; neu: boolean; zeile: string } {
  const name = BESONDERE_FUNDSTUECKE[id].name;
  if (besitztFundstueck(stand, id)) return { stand, neu: false, zeile: `${name}: schon im Trophäenzimmer` };
  const z = zimmerVon(stand);
  return {
    stand: mitZimmer(stand, { ...z, fundstuecke: [...z.fundstuecke, { id, woche: stand.woche, drachenId }] }),
    neu: true,
    zeile: `Für die Vitrine: ${name} (liegt in der Truhe)`,
  };
}

/** Briefe, die der Schubladenschrank aufbewahrt: Sie fallen nicht aus dem Poststapel (`schreibeBrief`). */
export function aufbewahrteBriefe(stand: Spielstand): ReadonlySet<string> {
  return new Set(zimmerVon(stand).briefe);
}

/** Zählt alle über die Werkbank gelösten Bannstücke des Fahlen (0 bis `LOESBARE_BANNSTUECKE`; steuert Grauschwinge, C12). */
export function geloesteBannstuecke(stand: Spielstand): number {
  const gefertigt = stand.werkbank.gefertigt;
  return BANNSTUECK_REZEPTE.filter((r) => gefertigt[r] !== undefined).length;
}
