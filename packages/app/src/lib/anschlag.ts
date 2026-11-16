/**
 * Anschlagbrett aus Sicht der Oberfläche (rein, testbar): Je Liga ein Plakat je Disziplin (`DISZIPLINEN`: Schau, Rennen,
 * Zielschießen). Ein Plakat fasst alle Klassen seiner Disziplin zusammen: an Artklassen-Festtagen je Art eine Schau, beim
 * Rennen das Flug- und das Bodenrennen (ADR 0017); das Zielschießen hat keine Klassen (ADR 0018). Der gewählte Drache bestimmt die Klasse (`veranstaltungFuer`), warum er nicht starten
 * kann, sagen `klassenGrund` bzw. `pruefeStart` des Kerns.
 */
import {
  ARTEN, type AnschlagEintrag, type Anschlagbrett, DISZIPLINEN, type Disziplin, LIGA_REIHENFOLGE, type Liga, type Nennung, RENNKLASSEN,
  type Spielstand, type Veranstaltung, pruefeStart, veranstaltungFuer,
} from '@drachen/kern';

/** Ein Plakat am Anschlagbrett: eine Liga und Disziplin mit allen Klassen des Festtags. */
export interface Plakat {
  readonly schluessel: string;
  readonly liga: Liga;
  readonly disziplin: Disziplin;
  /** Mehr als eine Klasse (Artklassen der Schau, Flug- und Bodenrennen): Der Drache bestimmt, wo er startet. */
  readonly klassen: boolean;
  /** Die Veranstaltungen des Plakats (eine je Klasse). */
  readonly eintraege: readonly AnschlagEintrag[];
  /** Eigene Nennungen bei diesen Veranstaltungen. */
  readonly genannt: readonly Nennung[];
}

/** Plakate einer Liga in der Reihenfolge der Disziplinen (alle Ligen, wenn `liga` fehlt). */
export function plakate(brett: Anschlagbrett, liga?: Liga): Plakat[] {
  const ergebnis: Plakat[] = [];
  for (const l of liga ? [liga] : LIGA_REIHENFOLGE) {
    for (const disziplin of DISZIPLINEN) {
      const eintraege = brett.eintraege.filter((e) => e.veranstaltung.liga === l && e.veranstaltung.disziplin === disziplin);
      if (eintraege.length === 0) continue;
      ergebnis.push({
        schluessel: `${l}-${disziplin}`, liga: l, disziplin, eintraege, genannt: eintraege.flatMap((e) => e.genannt),
        klassen: eintraege.length > 1,
      });
    }
  }
  return ergebnis;
}

/** Veranstaltung, in der der Drache auf diesem Plakat starten würde (seine Klasse), oder `null` (keine Klasse passt). */
export function plakatVeranstaltung(stand: Spielstand, brett: Anschlagbrett, p: Plakat, drachenId: string | undefined): Veranstaltung | null {
  if (!p.klassen) return p.eintraege[0]!.veranstaltung;
  return drachenId ? veranstaltungFuer(stand, brett.festtag.id, p.liga, p.disziplin, drachenId) : null;
}

/** Warum der Drache auf diesem Plakat nicht starten kann (wie `pruefeStart`), sonst `null`. */
export function plakatGrund(stand: Spielstand, brett: Anschlagbrett, p: Plakat, drachenId: string | undefined): string | null {
  if (!drachenId) return 'Kein Drache gewählt.';
  const v = plakatVeranstaltung(stand, brett, p, drachenId) ?? p.eintraege[0]!.veranstaltung;
  return pruefeStart(stand, v.id, drachenId);
}

/** Name der Klasse einer Veranstaltung: Art der Artklasse, „offene Klasse“, „Flugrennen“ bzw. „Bodenrennen“. */
export function klassenName(v: Pick<Veranstaltung, 'disziplin' | 'klasse' | 'rennklasse'> | undefined): string {
  if (!v) return '';
  switch (v.disziplin) {
    case 'schau': return v.klasse === undefined || v.klasse === 'offen' ? 'offene Klasse' : ARTEN[v.klasse].name;
    case 'rennen': return v.rennklasse ? RENNKLASSEN[v.rennklasse].name : '';
    // Das Zielschießen hat keine Klassen (ADR 0018).
    case 'zielschiessen': return '';
    // Der Kampf hat keine Klassen; die Ringregel zeigt das Plakat (`AnschlagEintrag.kampf`).
    case 'kampf': return '';
    default: return keineDisziplin(v.disziplin);
  }
}

/** Wo der Drache startet, in einem Satz: „Startet in der Artklasse Lindwurm.“ bzw. „Startet im Bodenrennen.“ */
export function startText(v: Pick<Veranstaltung, 'disziplin' | 'klasse' | 'rennklasse'>): string {
  switch (v.disziplin) {
    case 'schau': return `Startet in der ${v.klasse && v.klasse !== 'offen' ? 'Artklasse ' : ''}${klassenName(v)}.`;
    case 'rennen': return `Startet im ${klassenName(v)}.`;
    case 'zielschiessen': return 'Startet im Zielschießen.';
    case 'kampf': return 'Kämpft gegen den Gegner laut Spielplan.';
    default: return keineDisziplin(v.disziplin);
  }
}

/** Klassen des Plakats in Worten: „Artklassen: Glutdrache, …“, „offene Klasse – …“ bzw. „Flugrennen und Bodenrennen“. */
export function klassenText(p: Plakat): string {
  const namen = p.eintraege.map((e) => klassenName(e.veranstaltung));
  switch (p.disziplin) {
    case 'schau': return p.klassen ? `Artklassen: ${namen.join(', ')}` : 'offene Klasse – alle Arten, auch Mischlinge';
    case 'rennen': return namen.length > 1 ? `${namen.slice(0, -1).join(', ')} und ${namen.at(-1)}` : (namen[0] ?? '');
    case 'zielschiessen': return '';
    case 'kampf': return '';
    default: return keineDisziplin(p.disziplin);
  }
}

function keineDisziplin(d: never): never {
  throw new Error(`Unbekannte Disziplin ${String(d)}`);
}
