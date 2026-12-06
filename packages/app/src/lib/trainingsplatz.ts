/**
 * Trainingsplatz aus Sicht der Oberfläche (rein, ADR 0022): wie die Übungsziele des Kerns (`uebungsziele`) heißen und
 * in der Adresse stehen, und welche Gebäude am Bautisch zum Trainingsplatz gehören. Die Regeln (Stufen,
 * Sperrgründe, Ergebnisse) rechnet der Kern (`trainingsplatz`, `pruefeUebungslauf`, `uebungslauf`, `pruefeLehrauftrag`).
 */
import {
  ANLAGEN, type AnlageId, DISZIPLINEN, type Disziplin, type GebaeudeId, GEGNER_FUEHRUNGEN, type GegnerFuehrung, KAMPFART_NAMEN, type Kampfart,
  RENNKLASSE_REIHENFOLGE, type Rennklasse, STRECKENPROFILE, type Uebungsziel, ZIELBAHNEN, uebungsziele,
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
    case 'kampf': return 'Kampfart';
    default: return d satisfies never;
  }
}

/** Name zur Auswahl: „Ringvorführung“, „Sprint“, „Tonkrüge“, „Bänderkampf“ bzw. „K.-o.-Kampf“. */
export function uebungszielName(z: Uebungsziel): string {
  switch (z.disziplin) {
    case 'schau': return 'Ringvorführung';
    case 'rennen': return STRECKENPROFILE[z.strecke].name;
    case 'zielschiessen': return ZIELBAHNEN[z.zielbahn].name;
    case 'kampf': {
      const art: Kampfart = z.art ?? 'baender';
      return KAMPFART_NAMEN[art];
    }
    default: return z satisfies never;
  }
}

/**
 * Kurztext eines Übungsziels (Adresse, Auswahlfeld): `schau`, `rennen-sprint`, `zielschiessen-kruege`, `kampf-baender`,
 * `kampf-ko`; ein Rennen in gewählter Rennklasse mit ihr dahinter (`rennen-sprint-boden`); im Übungskampf mit gewähltem Gegner dahinter `~<Drache>` (`kampf-baender~D4`) und bei Zweispieler-Führung `~selbst`.
 */
export function uebungszielText(z: Uebungsziel): string {
  switch (z.disziplin) {
    case 'schau': return 'schau';
    case 'rennen': return z.rennklasse === undefined ? `rennen-${z.strecke}` : `rennen-${z.strecke}-${z.rennklasse}`;
    case 'zielschiessen': return `zielschiessen-${z.zielbahn}`;
    case 'kampf': {
      const art: Kampfart = z.art ?? 'baender';
      let basis: string;
      switch (art) {
        case 'baender': basis = 'kampf-baender'; break;
        case 'ko': basis = 'kampf-ko'; break;
        default: basis = art satisfies never;
      }
      const f = z.fuehrung ?? 'ki';
      switch (f) {
        case 'ki': return z.gegnerId === null ? basis : `${basis}${GEGNER_TRENNER}${z.gegnerId}`;
        case 'selbst': return `${basis}${GEGNER_TRENNER}${z.gegnerId ?? ''}${GEGNER_TRENNER}selbst`;
        default: return f satisfies never;
      }
    }
    default: return z satisfies never;
  }
}
const GEGNER_TRENNER = '~';

/** Übungsziel aus dem Kurztext; Unbekanntes liefert `null`. */
export function uebungszielAusText(text: string): Uebungsziel | null {
  const teile = text.split(GEGNER_TRENNER);
  const [art = '', gegnerTeil, fuehrungTeil, ...rest] = teile;
  if (rest.length > 0) return null;
  const z: Uebungsziel | undefined = art === 'kampf-ko'
    ? { disziplin: 'kampf', art: 'ko', gegnerId: null, fuehrung: 'ki' }
    : DISZIPLINEN.flatMap(uebungsziele).flatMap((x) => [x, ...RENNKLASSE_REIHENFOLGE.map((k) => mitUebungsklasse(x, k))])
      .find((x) => uebungszielText(x) === art);
  if (!z) return null;
  if (teile.length === 1) return z;
  if (z.disziplin !== 'kampf') return null;
  let ziel = mitUebungsgegner(z, gegnerTeil ? gegnerTeil : null);
  if (fuehrungTeil !== undefined) {
    const fuehrung = GEGNER_FUEHRUNGEN.find((f) => f === fuehrungTeil);
    if (!fuehrung) return null;
    ziel = mitUebungsfuehrung(ziel, fuehrung);
  }
  return ziel;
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

/** Das Übungsziel in dieser Rennklasse (nur im Rennen; `null`: die eigene des Drachen). */
export function mitUebungsklasse(z: Uebungsziel, rennklasse: Rennklasse | null): Uebungsziel {
  switch (z.disziplin) {
    case 'rennen': return rennklasse === null ? { disziplin: 'rennen', strecke: z.strecke } : { ...z, rennklasse };
    case 'schau': case 'kampf': case 'zielschiessen': return z;
    default: return z satisfies never;
  }
}

/** Wie der Gegner im Übungskampf geführt wird (`'ki'` als Standard außerhalb des Kampfs). */
export function uebungsfuehrungVon(z: Uebungsziel): GegnerFuehrung {
  switch (z.disziplin) {
    case 'kampf': return z.fuehrung ?? 'ki';
    case 'schau': case 'rennen': case 'zielschiessen': return 'ki';
    default: return z satisfies never;
  }
}

/** Das Übungsziel mit dieser Gegner-Führung (nur im Übungskampf; sonst bleibt es, wie es ist). */
export function mitUebungsfuehrung(z: Uebungsziel, fuehrung: GegnerFuehrung): Uebungsziel {
  switch (z.disziplin) {
    case 'kampf': return { ...z, fuehrung };
    case 'schau': case 'rennen': case 'zielschiessen': return z;
    default: return z satisfies never;
  }
}

/** Das Übungsziel mit dieser Kampfart (nur im Übungskampf). */
export function mitUebungskampfart(z: Uebungsziel, art: Kampfart): Uebungsziel {
  switch (z.disziplin) {
    case 'kampf':
      switch (art) {
        case 'baender': return { ...z, art: 'baender' };
        case 'ko': return { ...z, art: 'ko' };
        default: return art satisfies never;
      }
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
 * Bild eines Gebäudes in einer Stufe: Gebäude des Gestüts wie auf der Übersicht (`hof/<id>-<stufe>`, bei der
 * Sonnenwiese ab Stufe 2 der Unterstand `hof/sonnenwiese-unterstand`), die Werkbank als ihr Möbel im Labor
 * (`labor/werkbank`), Anlagen als ihr eingesetzter Bildteil auf dem Trainingsplatz (`trainingsplatz/<id>-<stufe>`).
 */
export function gebaeudeBild(g: GebaeudeId, stufe: number): string {
  if (g === 'sonnenwiese') return stufe >= 2 ? 'hof/sonnenwiese-unterstand' : '';
  const gruppe: BauGruppe = BAU_GRUPPE[g];
  switch (gruppe) {
    case 'gestuet': return `hof/${g}-${stufe}`;
    // die Werkbank hat eine Stufe; ihr Bild ist das Möbel im Labor
    case 'labor': return `labor/${g}`;
    case 'trainingsplatz': return `trainingsplatz/${g}-${stufe}`;
    default: return gruppe satisfies never;
  }
}
