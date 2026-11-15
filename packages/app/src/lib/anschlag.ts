/**
 * Anschlagbrett aus Sicht der Oberfläche (rein, testbar): Je Liga zwei Plakate – die Schau und das Rennen. An
 * Artklassen-Festtagen hat jede Art ihre eigene Schau; das Plakat „Schau“ fasst sie zusammen, und der gewählte Drache
 * bestimmt die Klasse (die seiner Art, `veranstaltungFuer`). Mischlinge starten nur in der offenen Klasse.
 */
import {
  ARTEN, type AnschlagEintrag, type Anschlagbrett, type Disziplin, LIGA_REIHENFOLGE, type Liga, type Nennung, type SchauKlasse, type Spielstand,
  type Veranstaltung, pruefeStart, veranstaltungFuer,
} from '@drachen/kern';

/** Ein Plakat am Anschlagbrett: eine Liga und Disziplin, an Artklassen-Festtagen mit allen Artklassen. */
export interface Plakat {
  readonly schluessel: string;
  readonly liga: Liga;
  readonly disziplin: Disziplin;
  /** Schau mit je einer Artklasse je Art (statt der offenen Klasse). */
  readonly artklassen: boolean;
  /** Die Veranstaltungen des Plakats (eine, bzw. je Artklasse eine). */
  readonly eintraege: readonly AnschlagEintrag[];
  /** Eigene Nennungen bei diesen Veranstaltungen. */
  readonly genannt: readonly Nennung[];
}

/** Plakate einer Liga in der Reihenfolge Schau, Rennen (alle Ligen, wenn `liga` fehlt). */
export function plakate(brett: Anschlagbrett, liga?: Liga): Plakat[] {
  const ergebnis: Plakat[] = [];
  for (const l of liga ? [liga] : LIGA_REIHENFOLGE) {
    for (const disziplin of ['schau', 'rennen'] as const) {
      const eintraege = brett.eintraege.filter((e) => e.veranstaltung.liga === l && e.veranstaltung.disziplin === disziplin);
      if (eintraege.length === 0) continue;
      ergebnis.push({
        schluessel: `${l}-${disziplin}`, liga: l, disziplin, eintraege, genannt: eintraege.flatMap((e) => e.genannt),
        artklassen: disziplin === 'schau' && brett.festtag.klasse === 'art',
      });
    }
  }
  return ergebnis;
}

/** Veranstaltung, in der der Drache auf diesem Plakat starten würde (Artklasse seiner Art), oder `null` (Mischling). */
export function plakatVeranstaltung(stand: Spielstand, brett: Anschlagbrett, p: Plakat, drachenId: string | undefined): Veranstaltung | null {
  if (!p.artklassen) return p.eintraege[0]!.veranstaltung;
  return drachenId ? veranstaltungFuer(stand, brett.festtag.id, p.liga, p.disziplin, drachenId) : null;
}

/** Warum der Drache auf diesem Plakat nicht starten kann (wie `pruefeStart`), sonst `null`. */
export function plakatGrund(stand: Spielstand, brett: Anschlagbrett, p: Plakat, drachenId: string | undefined): string | null {
  if (!drachenId) return 'Kein Drache gewählt.';
  const v = plakatVeranstaltung(stand, brett, p, drachenId) ?? p.eintraege[0]!.veranstaltung;
  return pruefeStart(stand, v.id, drachenId);
}

/** Klassen des Plakats in Worten, z. B. „Artklassen: Glutdrache, Wyvern, Funkendrache, Lindwurm“ bzw. „offene Klasse – alle Arten“. */
export function klassenText(p: Plakat): string {
  if (p.disziplin !== 'schau') return '';
  if (!p.artklassen) return 'offene Klasse – alle Arten, auch Mischlinge';
  return `Artklassen: ${p.eintraege.map((e) => klassenName(e.veranstaltung.klasse)).join(', ')}`;
}

/** Name einer Schauklasse: die Art der Artklasse bzw. „offene Klasse“. */
export function klassenName(k: SchauKlasse | undefined): string {
  return k === undefined || k === 'offen' ? 'offene Klasse' : ARTEN[k].name;
}
