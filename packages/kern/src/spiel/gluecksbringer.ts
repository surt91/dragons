/**
 * Glücksbringer (`GLUECKSBRINGER`, ADR 0025): wem sie gehören, welche auf einer Expedition wirken und was sie zusammen
 * bewirken. Sie wirken nur auf Expeditionen; kein anderes Modul liest sie (Test „Wettbewerbsaussicht unverändert“).
 */
import { GLUECKSBRINGER, GLUECK_GRENZEN, GLUECK_IDS, GLUECK_WIRKUNG_WORT, type GlueckId, type GlueckWirkung, type GluecksbringerDef } from './daten/gluecksbringer.ts';
import { EXPEDITION_TEXTE } from './daten/expeditionen.ts';
import { mitLebensbuch } from './drachenleben.ts';
import { fuelleText, mitDrache } from './grundlagen.ts';
import { expeditionenVon } from './unterwegs.ts';
import type { Spielstand } from './typen.ts';

export interface WirkenderGluecksbringer {
  readonly id: GlueckId;
  readonly name: string;
  readonly besitz: 'hort' | 'gestuet';
}

/** Glücksbringer, die wirken, wenn dieser Drache geht: die in seinem Hort und die des Gestüts (Katalogreihenfolge). */
export function wirkendeGluecksbringer(stand: Spielstand, drachenId: string): WirkenderGluecksbringer[] {
  const hort = stand.drachen[drachenId]?.gluecksbringer ?? [];
  const gestuet = expeditionenVon(stand).gluecksbringer ?? [];
  return GLUECK_IDS.flatMap((id): WirkenderGluecksbringer[] => {
    const def = GLUECKSBRINGER[id];
    const liste: Readonly<Record<GluecksbringerDef['besitz'], readonly GlueckId[]>> = { hort, gestuet };
    const da = liste[def.besitz].includes(id);
    return da ? [{ id, name: def.name, besitz: def.besitz }] : [];
  });
}

/** Wirkungen ohne Punkte (Güte, Schutz) in Worten, für die Aufschlüsselung der Planung. */
export function glueckWorte(liste: readonly WirkenderGluecksbringer[]): string[] {
  return [...new Set(liste.map((g) => GLUECKSBRINGER[g.id].wirkung.art).filter((art) => GLUECK_WIRKUNG_WORT[art] !== null))]
    .map((art) => GLUECK_WIRKUNG_WORT[art]!);
}

/** Summe der Wirkungen, begrenzt (`GLUECK_GRENZEN`): Punkte für die Chance, Anteil „glänzend“, Faktor auf Erschöpfung. */
export function glueckswirkung(liste: readonly WirkenderGluecksbringer[]): { punkte: number; anteil: number; faktor: number } {
  let punkte = 0;
  let anteil = 0;
  let faktor = 1;
  for (const g of liste) {
    const w: GlueckWirkung = GLUECKSBRINGER[g.id].wirkung;
    switch (w.art) {
      case 'chance': punkte += w.punkte; break;
      case 'guete': anteil += w.anteil; break;
      case 'schutz': faktor *= w.faktor; break;
      default: w satisfies never;
    }
  }
  return { punkte: Math.min(GLUECK_GRENZEN.chance, punkte), anteil: Math.min(GLUECK_GRENZEN.guete, anteil), faktor: Math.max(GLUECK_GRENZEN.schutz, faktor) };
}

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
      const neu = mitLebensbuch({ ...d, gluecksbringer: [...(d.gluecksbringer ?? []), id] }, { woche: stand.woche, art: 'fundstueck', text: `Fand ${def.name}.`, bezug: `glueck:${id}` });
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
