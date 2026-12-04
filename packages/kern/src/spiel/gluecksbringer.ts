/**
 * Glücksbringer (`GLUECKSBRINGER`, ADR 0025 / ADR 0037): reine Hort- und Gestüts-Andenken ohne eigene Wirkungsformel.
 */
import { GLUECKSBRINGER, type GlueckId, type GluecksbringerDef } from './daten/gluecksbringer.ts';
import { EXPEDITION_TEXTE } from './daten/expeditionen.ts';
import { mitLebensbuch } from './drachenleben.ts';
import { fuelleText, mitDrache } from './grundlagen.ts';
import { expeditionenVon } from './unterwegs.ts';
import type { Spielstand } from './typen.ts';

/**
 * Ein Glücksbringer wird gefunden: in den Hort dieses Drachen oder ans Gestüt (nach `besitz`). Hat ihn der Empfänger
 * schon, ändert sich nichts (`zeile: null`).
 */
export function nimmGluecksbringerAuf(stand: Spielstand, id: GlueckId, drachenId: string): { stand: Spielstand; zeile: string | null } {
  const def: GluecksbringerDef = GLUECKSBRINGER[id];
  const d = stand.drachen[drachenId];
  const besitz = def.besitz;
  switch (besitz) {
    case 'hort': {
      if (!d || (d.gluecksbringer ?? []).includes(id)) return { stand, zeile: null };
      const neu = mitLebensbuch({ ...d, gluecksbringer: [...(d.gluecksbringer ?? []), id] }, { woche: stand.woche, art: 'fundstueck', text: `Fand ${def.name}.`, bezug: `glueck:${id}`, hort: { art: 'gluecksbringer', id } });
      return { stand: mitDrache(stand, neu), zeile: fuelleText(EXPEDITION_TEXTE.gluecksbringer, null, { wem: d.rufname, name: def.name }) };
    }
    case 'gestuet': {
      const e = expeditionenVon(stand);
      if ((e.gluecksbringer ?? []).includes(id)) return { stand, zeile: null };
      return {
        stand: { ...stand, expeditionen: { ...e, gluecksbringer: [...(e.gluecksbringer ?? []), id] } },
        zeile: fuelleText(EXPEDITION_TEXTE.gluecksbringer, null, { wem: 'das Gestüt', name: def.name }),
      };
    }
    default: return besitz satisfies never;
  }
}
