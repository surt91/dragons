/**
 * Trainingsplatz aus Sicht der Oberfläche (rein, ADR 0022): wie die Übungsziele des Kerns (`uebungsziele`) heißen und
 * in der Adresse stehen, und welche Gebäude am Bautisch zum Trainingsplatz gehören. Die Regeln (Stufen,
 * Sperrgründe, Ergebnisse) rechnet der Kern (`trainingsplatz`, `pruefeUebungslauf`, `uebungslauf`, `pruefeLehrauftrag`).
 */
import {
  ANLAGEN, type AnlageId, DISZIPLINEN, type Disziplin, type GebaeudeId, RINGREGELN, STRECKENPROFILE, type Uebungsziel, ZIELBAHNEN, uebungsziele,
} from '@drachen/kern';

export function istAnlage(x: string): x is AnlageId {
  return (ANLAGEN as readonly string[]).includes(x);
}

/** Was man in einer Disziplin wählt (Beschriftung der Auswahl): Strecke, Zielbahn; die Schau hat nur eine Vorführung. */
export function uebungszielArt(d: Disziplin): string {
  switch (d) {
    case 'schau': return 'Vorführung';
    case 'rennen': return 'Strecke';
    case 'zielschiessen': return 'Zielbahn';
    case 'kampf': return 'Ringregel';
    default: return d satisfies never;
  }
}

/** Name zur Auswahl: „Ringvorführung“, „Sprint“, „Tonkrüge“. */
export function uebungszielName(z: Uebungsziel): string {
  switch (z.disziplin) {
    case 'schau': return 'Ringvorführung';
    case 'rennen': return STRECKENPROFILE[z.strecke].name;
    case 'zielschiessen': return ZIELBAHNEN[z.zielbahn].name;
    case 'kampf': return RINGREGELN[z.ringregel].name;
    default: return z satisfies never;
  }
}

/**
 * Kurztext eines Übungsziels (Adresse, Auswahlfeld): `schau`, `rennen-sprint`, `zielschiessen-kruege`, `kampf-draengen`;
 * im Übungskampf mit gewähltem Gegner dahinter `~<Drache>` (`kampf-draengen~D4`).
 */
export function uebungszielText(z: Uebungsziel): string {
  switch (z.disziplin) {
    case 'schau': return 'schau';
    case 'rennen': return `rennen-${z.strecke}`;
    case 'zielschiessen': return `zielschiessen-${z.zielbahn}`;
    case 'kampf': return `kampf-${z.ringregel}${z.gegnerId === null ? '' : `${GEGNER_TRENNER}${z.gegnerId}`}`;
    default: return z satisfies never;
  }
}
const GEGNER_TRENNER = '~';

/** Übungsziel aus dem Kurztext; Unbekanntes liefert `null`. */
export function uebungszielAusText(text: string): Uebungsziel | null {
  const [art = '', gegnerId] = text.split(GEGNER_TRENNER);
  const z = DISZIPLINEN.flatMap(uebungsziele).find((x) => uebungszielText(x) === art);
  if (!z || gegnerId === undefined) return z ?? null;
  return mitUebungsgegner(z, gegnerId);
}

/** Ob man in der Disziplin gegen einen eigenen Drachen übt (Übungskampf). */
export function uebtGegenGegner(d: Disziplin): boolean {
  switch (d) {
    case 'kampf': return true;
    case 'schau': case 'rennen': case 'zielschiessen': return false;
    default: return d satisfies never;
  }
}

/** Der gewählte Gegner eines Übungsziels, sonst `null`. */
export function uebungsgegnerVon(z: Uebungsziel): string | null {
  switch (z.disziplin) {
    case 'kampf': return z.gegnerId;
    case 'schau': case 'rennen': case 'zielschiessen': return null;
    default: return z satisfies never;
  }
}

/** Das Übungsziel mit diesem Gegner (nur im Übungskampf; sonst bleibt es, wie es ist). */
export function mitUebungsgegner(z: Uebungsziel, gegnerId: string | null): Uebungsziel {
  switch (z.disziplin) {
    case 'kampf': return { ...z, gegnerId };
    case 'schau': case 'rennen': case 'zielschiessen': return z;
    default: return z satisfies never;
  }
}

/** Gruppe am Bautisch: die Gebäude des Gestüts, die Einrichtung im Labor (Werkbank) oder die Anlagen des Trainingsplatzes. */
export type BauGruppe = 'gestuet' | 'labor' | 'trainingsplatz';

/** Zu welcher Gruppe ein Gebäude gehört. Vollständig: Ein neues Gebäude (etwa der Kampfring) meldet hier einen Typfehler. */
export const BAU_GRUPPE = {
  stall: 'gestuet', bruthaus: 'gestuet', labor: 'gestuet', kontor: 'gestuet', sonnenwiese: 'gestuet', werkbank: 'labor',
  praesentationsring: 'trainingsplatz', flugparcours: 'trainingsplatz', schiessstand: 'trainingsplatz', kampfring: 'trainingsplatz',
} as const satisfies Readonly<Record<GebaeudeId, BauGruppe>>;

/**
 * Bild eines Gebäudes in einer Stufe: Gebäude des Gestüts wie auf der Übersicht (`hof/<id>-<stufe>`), die Werkbank als
 * ihr Möbel im Labor (`labor/werkbank`), Anlagen als ihr eingesetzter Bildteil auf dem Trainingsplatz
 * (`trainingsplatz/<id>-<stufe>`).
 */
export function gebaeudeBild(g: GebaeudeId, stufe: number): string {
  const gruppe: BauGruppe = BAU_GRUPPE[g];
  switch (gruppe) {
    case 'gestuet': return `hof/${g}-${stufe}`;
    // die Werkbank hat eine Stufe; ihr Bild ist das Möbel im Labor
    case 'labor': return `labor/${g}`;
    case 'trainingsplatz': return `trainingsplatz/${g}-${stufe}`;
    default: return gruppe satisfies never;
  }
}
