/**
 * Gespeicherter Teil des Trophäenzimmers und besondere Fundstücke (ADR 0023). Liegt unter den Fachmodulen, damit
 * Ausflüge (und später Schatzsuchen, Expeditionen, Briefe) Fundstücke vergeben können, ohne das Trophäenzimmer zu kennen.
 */
import {
  BANNSTUECK_REZEPTE, BESONDERE_FUNDSTUECKE, type FundstueckDef, type FundstueckId, SELTENHEIT, TROPHAEENZIMMER_STUFEN,
} from './daten/trophaeenzimmer.ts';
import { gebaeudeStufe } from './grundlagen.ts';
import { freieLagen, gueltigeBelegung } from './raster.ts';
import type { Rasterlage, Spielstand, TrophaeenzimmerStand } from './typen.ts';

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

/** Pokalschrank, Vitrine, Rahmen und Ehrenplätze bei der heutigen Ausbaustufe des Kontors (`TROPHAEENZIMMER_STUFEN`). */
export function zimmerMasse(stand: Spielstand): (typeof TROPHAEENZIMMER_STUFEN)[number] {
  const i = Math.min(TROPHAEENZIMMER_STUFEN.length, Math.max(1, gebaeudeStufe(stand, 'kontor'))) - 1;
  return TROPHAEENZIMMER_STUFEN[i]!;
}

/** Ob das Gestüt das besondere Fundstück schon besitzt. */
export function besitztFundstueck(stand: Spielstand, id: FundstueckId): boolean {
  return zimmerVon(stand).fundstuecke.some((f) => f.id === id);
}

/**
 * Die erste freie Stelle der Vitrine, an die ein neues Fundstück von selbst kommt; `null`, wenn keine groß genug ist.
 * Bannstücke bleiben draußen: Sie stehen von selbst auf ihrem Sockel in der Halle des Wächters und nähmen den übrigen
 * Fundstücken den Platz.
 */
function freieVitrinenlage(stand: Spielstand, id: FundstueckId): Rasterlage | null {
  const def: FundstueckDef = BESONDERE_FUNDSTUECKE[id];
  if (def.bannstueck || def.wand === 'nur') return null;
  const mass = zimmerMasse(stand).vitrine;
  const groesse = (f: FundstueckId) => SELTENHEIT[BESONDERE_FUNDSTUECKE[f].seltenheit].groesse;
  const { drin } = gueltigeBelegung(mass, zimmerVon(stand).vitrine.map((a) => ({ schluessel: a.stueck, lage: a.lage, groesse: groesse(a.stueck) })));
  return freieLagen(mass, drin, groesse(id))[0] ?? null;
}

/**
 * Ein besonderes Fundstück geht in den Besitz des Gestüts, mit Vermerk, welcher Drache es gefunden hat. Es kommt von
 * selbst in die Vitrine, solange dort Platz ist (Auftraggeber 2026-12-26), auch wenn der Spieler sie schon selbst
 * eingeräumt hat; vorhandene Stücke rücken dafür nie. Sonst liegt es in der Truhe des Trophäenzimmers. Jedes Stück gibt es nur einmal: Besitzt das Gestüt es
 * schon, ändert sich nichts (`neu: false`).
 */
export function nimmFundstueckAuf(stand: Spielstand, id: FundstueckId, drachenId: string): { stand: Spielstand; neu: boolean; zeile: string } {
  const name = BESONDERE_FUNDSTUECKE[id].name;
  if (besitztFundstueck(stand, id)) return { stand, neu: false, zeile: `${name}: schon im Trophäenzimmer` };
  const z = zimmerVon(stand);
  const lage = freieVitrinenlage(stand, id);
  return {
    stand: mitZimmer(stand, {
      ...z,
      fundstuecke: [...z.fundstuecke, { id, woche: stand.woche, drachenId }],
      vitrine: lage ? [...z.vitrine, { stueck: id, lage }] : z.vitrine,
    }),
    neu: true,
    zeile: lage ? `Neu in der Vitrine: ${name}` : `Fürs Trophäenzimmer: ${name} (liegt in der Truhe)`,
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
