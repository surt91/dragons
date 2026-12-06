/**
 * Anschlagbrett aus Sicht der Oberfläche (rein, testbar): Je Liga ein Plakat je Disziplin (`DISZIPLINEN`: Schau, Rennen,
 * Zielschießen). Ein Plakat fasst alle Klassen seiner Disziplin zusammen: an Artklassen-Festtagen je Art eine Schau, beim
 * Rennen das Flug- und das Bodenrennen (ADR 0017); das Zielschießen hat keine Klassen (ADR 0018). Der gewählte Drache
 * bestimmt die Klassen, in denen er starten darf (`veranstaltungenFuer`); darf er in mehreren (Vierbeiner, ADR 0044),
 * wählt der Spieler. Warum er nicht starten kann, sagen `klassenGrund` bzw. `pruefeStart` des Kerns.
 */
import {
  type AnschlagEintrag, type Anschlagbrett, DISZIPLINEN, type Disziplin, LIGA_REIHENFOLGE, type Liga, type Nennung, RENNKLASSEN,
  type Spielstand, type Veranstaltung, pruefeStart, veranstaltungenFuer,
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

/** Veranstaltungen (Klassen) dieses Plakats, in denen der Drache starten darf; die erste ist seine Hauptklasse. */
export function plakatKlassen(stand: Spielstand, brett: Anschlagbrett, p: Plakat, drachenId: string | undefined): readonly Veranstaltung[] {
  if (!p.klassen) return [p.eintraege[0]!.veranstaltung];
  return drachenId ? veranstaltungenFuer(stand, brett.festtag.id, p.liga, p.disziplin, drachenId) : [];
}

/**
 * Veranstaltung, in der der Drache auf diesem Plakat starten würde: die gewählte Klasse (`klasse`, Veranstaltungs-ID),
 * wenn er dort darf, sonst seine Hauptklasse; `null`, wenn keine Klasse passt.
 */
export function plakatVeranstaltung(stand: Spielstand, brett: Anschlagbrett, p: Plakat, drachenId: string | undefined, klasse?: string): Veranstaltung | null {
  const moeglich = plakatKlassen(stand, brett, p, drachenId);
  return moeglich.find((v) => v.id === klasse) ?? moeglich[0] ?? null;
}

/** Warum der Drache auf diesem Plakat nicht starten kann (wie `pruefeStart`), sonst `null`. */
export function plakatGrund(stand: Spielstand, brett: Anschlagbrett, p: Plakat, drachenId: string | undefined, klasse?: string): string | null {
  if (!drachenId) return 'Kein Drache gewählt.';
  const v = plakatVeranstaltung(stand, brett, p, drachenId, klasse) ?? p.eintraege[0]!.veranstaltung;
  return pruefeStart(stand, v.id, drachenId);
}

/** Name der Klasse einer Veranstaltung: „Flugrennen“ bzw. „Bodenrennen“; Schau, Zielschießen und Kampf haben keine Klassen. */
export function klassenName(v: Pick<Veranstaltung, 'disziplin' | 'rennklasse'> | undefined): string {
  if (!v) return '';
  switch (v.disziplin) {
    case 'schau': return '';
    case 'rennen': return v.rennklasse ? RENNKLASSEN[v.rennklasse].name : '';
    // Das Zielschießen hat keine Klassen (ADR 0018).
    case 'zielschiessen': return '';
    case 'kampf': return '';
    default: return keineDisziplin(v.disziplin);
  }
}

/** Wo der Drache startet, in einem Satz: „Startet in der Schau.“ bzw. „Startet im Bodenrennen.“ */
export function startText(v: Pick<Veranstaltung, 'disziplin' | 'rennklasse'>): string {
  switch (v.disziplin) {
    case 'schau': return 'Startet in der Schau.';
    case 'rennen': return `Startet im ${klassenName(v)}.`;
    case 'zielschiessen': return 'Startet im Zielschießen.';
    case 'kampf': return 'Kämpft gegen den Gegner laut Spielplan.';
    default: return keineDisziplin(v.disziplin);
  }
}

/** Klassen des Plakats in Worten: „Flugrennen und Bodenrennen“ beim Rennen; sonst leer. */
export function klassenText(p: Plakat): string {
  const namen = p.eintraege.map((e) => klassenName(e.veranstaltung));
  switch (p.disziplin) {
    case 'schau': return '';
    case 'rennen': return namen.length > 1 ? `${namen.slice(0, -1).join(', ')} und ${namen.at(-1)}` : (namen[0] ?? '');
    case 'zielschiessen': return '';
    case 'kampf': return '';
    default: return keineDisziplin(p.disziplin);
  }
}

function keineDisziplin(d: never): never {
  throw new Error(`Unbekannte Disziplin ${String(d)}`);
}
