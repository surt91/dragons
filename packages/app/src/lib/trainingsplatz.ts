/**
 * Trainingsplatz aus Sicht der Oberfläche (rein, ADR 0022): was die App je Disziplin zum Üben anbietet, wie ein
 * Übungsziel in der Adresse steht, und welche Gebäude am Bautisch zum Trainingsplatz gehören. Die Regeln (Stufen,
 * Sperrgründe, Ergebnisse) rechnet der Kern (`trainingsplatz`, `pruefeUebungslauf`, `uebungslauf`, `pruefeLehrauftrag`).
 */
import {
  ANLAGEN, type AnlageId, DISZIPLINEN, type Disziplin, type GebaeudeId, STRECKENPROFILE, type Streckenprofil, type Uebungsziel, ZIELBAHNEN,
  ZIELBAHN_REIHENFOLGE,
} from '@drachen/kern';

export function istAnlage(x: string): x is AnlageId {
  return (ANLAGEN as readonly string[]).includes(x);
}

const STRECKEN = Object.keys(STRECKENPROFILE) as Streckenprofil[];

/** Was man in einer Disziplin üben kann: die Schau, jede Strecke bzw. jede Zielbahn. */
export function uebungsziele(d: Disziplin): Uebungsziel[] {
  switch (d) {
    case 'schau': return [{ disziplin: 'schau' }];
    case 'rennen': return STRECKEN.map((strecke) => ({ disziplin: 'rennen', strecke }));
    case 'zielschiessen': return ZIELBAHN_REIHENFOLGE.map((zielbahn) => ({ disziplin: 'zielschiessen', zielbahn }));
    default: return d satisfies never;
  }
}

/** Was man in einer Disziplin wählt (Beschriftung der Auswahl): Strecke, Zielbahn; die Schau hat nur eine Vorführung. */
export function uebungszielArt(d: Disziplin): string {
  switch (d) {
    case 'schau': return 'Vorführung';
    case 'rennen': return 'Strecke';
    case 'zielschiessen': return 'Zielbahn';
    default: return d satisfies never;
  }
}

/** Name zur Auswahl: „Ringvorführung“, „Sprint“, „Tonkrüge“. */
export function uebungszielName(z: Uebungsziel): string {
  switch (z.disziplin) {
    case 'schau': return 'Ringvorführung';
    case 'rennen': return STRECKENPROFILE[z.strecke].name;
    case 'zielschiessen': return ZIELBAHNEN[z.zielbahn].name;
    default: return z satisfies never;
  }
}

/** Kurztext eines Übungsziels (Adresse, Auswahlfeld): `schau`, `rennen-sprint`, `zielschiessen-kruege`. */
export function uebungszielText(z: Uebungsziel): string {
  switch (z.disziplin) {
    case 'schau': return 'schau';
    case 'rennen': return `rennen-${z.strecke}`;
    case 'zielschiessen': return `zielschiessen-${z.zielbahn}`;
    default: return z satisfies never;
  }
}

/** Übungsziel aus dem Kurztext; Unbekanntes liefert `null`. */
export function uebungszielAusText(text: string): Uebungsziel | null {
  const alle: Uebungsziel[] = DISZIPLINEN.flatMap(uebungsziele);
  return alle.find((z) => uebungszielText(z) === text) ?? null;
}

/** Gruppe am Bautisch: die Gebäude des Gestüts oder die Anlagen des Trainingsplatzes. */
export type BauGruppe = 'gestuet' | 'trainingsplatz';

/** Zu welcher Gruppe ein Gebäude gehört. Vollständig: Ein neues Gebäude (etwa der Kampfring) meldet hier einen Typfehler. */
export const BAU_GRUPPE = {
  stall: 'gestuet', bruthaus: 'gestuet', labor: 'gestuet', kontor: 'gestuet', sonnenwiese: 'gestuet',
  praesentationsring: 'trainingsplatz', flugparcours: 'trainingsplatz', schiessstand: 'trainingsplatz',
} as const satisfies Readonly<Record<GebaeudeId, BauGruppe>>;

/**
 * Bild eines Gebäudes in einer Stufe: Gebäude des Gestüts wie auf der Übersicht (`hof/<id>-<stufe>`), Anlagen als ihr
 * eingesetzter Bildteil auf dem Trainingsplatz (`trainingsplatz/<id>-<stufe>`).
 */
export function gebaeudeBild(g: GebaeudeId, stufe: number): string {
  const gruppe: BauGruppe = BAU_GRUPPE[g];
  switch (gruppe) {
    case 'gestuet': return `hof/${g}-${stufe}`;
    case 'trainingsplatz': return `trainingsplatz/${g}-${stufe}`;
    default: return gruppe satisfies never;
  }
}
