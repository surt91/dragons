/**
 * Disziplinen aus Sicht der Oberfläche (rein): was die App je Disziplin zeigt und der Kern nicht liefert. Namen,
 * Artikel und Berufsbezeichnung des Coaches kommen aus dem Kern (`DISZIPLIN_NAMEN`, `ARTIKEL`, `DISZIPLIN`); hier stehen
 * nur Piktogramm und Katalogeintrag. Eine neue Disziplin meldet hier und an jeder Fallunterscheidung einen Typfehler.
 * Was nur einen Raum betrifft (Aushang in der Stadt, gemalte Pokale im Kontor), steht im Raum.
 */
import {
  ARTIKEL, DISZIPLIN, DISZIPLINEN, FEST_ART, DISZIPLIN_NAMEN, type Disziplin, type Festtag, STRECKENPROFILE, TRAINING, ZIELBAHNEN, erfahrungsStufe,
} from '@drachen/kern';
import type { InfoSchluessel } from './katalog.ts';
import { attributName } from './texte.ts';

export interface DisziplinAnzeige {
  /** Piktogramm vor dem Namen (Anschlagbrett, Jahreswertung, Technikfenster, Kalender). */
  readonly piktogramm: 'pokal' | 'wind' | 'zielscheibe' | 'kampf';
  /** Katalogeintrag, der die Disziplin erklärt. */
  readonly info: InfoSchluessel;
  /** Erklärung der Klassen auf dem Plakat, wo sie nicht schon im Titel steht (Rennklassen). */
  readonly klassenInfo: InfoSchluessel | null;
  /** Erklärung der Techniken dieser Disziplin im Technikfenster (die Rennklassen haben ihre eigene, `RENN_KULISSE`). */
  readonly technikInfo: InfoSchluessel | null;
  /** Erklärung der Wertung: Rennzeit, Punkte, Richterpunkte (ADR 0021). */
  readonly wertungInfo: InfoSchluessel;
}

export const DISZIPLIN_ANZEIGE = {
  schau: { piktogramm: 'pokal', info: 'schau', klassenInfo: null, technikInfo: null, wertungInfo: 'richterpunkte' },
  rennen: { piktogramm: 'wind', info: 'rennen', klassenInfo: 'rennklasse', technikInfo: null, wertungInfo: 'rennzeit' },
  zielschiessen: { piktogramm: 'zielscheibe', info: 'zielschiessen', klassenInfo: null, technikInfo: 'schiesstechnik', wertungInfo: 'schiesspunkte' },
  kampf: { piktogramm: 'kampf', info: 'kampf', klassenInfo: null, technikInfo: 'kampftechnik', wertungInfo: 'kampfliga' },
} as const satisfies Readonly<Record<Disziplin, DisziplinAnzeige>>;

/** „in der Schau“, „im Rennen“, „im Zielschießen“. */
export function imDisziplin(d: Disziplin): string {
  return `${ARTIKEL[DISZIPLIN[d].genus].imDativ} ${DISZIPLIN_NAMEN[d]}`;
}

/** Aufzählung von Disziplinnamen: „Schau, Rennen und Zielschießen“. */
export function disziplinListe(ds: readonly Disziplin[]): string {
  const namen = ds.map((d) => DISZIPLIN_NAMEN[d]);
  return namen.length > 1 ? `${namen.slice(0, -1).join(', ')} und ${namen.at(-1)}` : (namen[0] ?? '');
}

/** Was ein Training stärkt, aus `TRAINING`: „Präzision, Odem-Kraft, Odem-Reichweite“ bzw. „Präsentation, Konstitution“. */
export function trainingText(d: Disziplin): string {
  const t = TRAINING[d];
  const attribute = Object.entries(t.attribute).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0)).map(([k]) => attributName(k));
  return [...(t.praesentation > 0 ? [attributName('praesentation')] : []), ...attribute].join(', ');
}

/** Was an einem Festtag in einer Disziplin läuft: „Schau“, „Rennen Sprint“, „Schießen auf Tonkrüge“, „Kampfliga“ bzw. „Kampfturnier (K. o.)“. */
function festtagArt(f: Pick<Festtag, 'strecke' | 'zielbahn' | 'kampf'>, d: Disziplin): string {
  switch (d) {
    case 'schau': return 'Schau';
    case 'rennen': return `Rennen ${STRECKENPROFILE[f.strecke].name}`;
    case 'zielschiessen': return `Schießen auf ${ZIELBAHNEN[f.zielbahn].name}`;
    case 'kampf':
      switch (f.kampf) {
        case 'spieltag': return 'Kampfliga';
        case 'turnier': return 'Kampfturnier (K. o.)';
        case 'frei': return 'kein Kampf';
        default: return f.kampf satisfies never;
      }
    default: return d satisfies never;
  }
}

/**
 * Alle Disziplinen eines Festtags in einer Zeile: „Schau, Rennen Sprint, Schießen auf Tonkrüge, Kampfliga“; beim eigenen
 * Hoffest (ADR 0049) der eine Wettbewerb.
 */
export function festtagText(f: Pick<Festtag, 'strecke' | 'zielbahn' | 'kampf' | 'eigenes'>): string {
  if (f.eigenes) return FEST_ART[f.eigenes.art].name;
  return DISZIPLINEN.map((d) => festtagArt(f, d)).join(', ');
}

/** Name der Meisterschaft an einem Festtag, etwa „Schaumeisterschaft“, oder `null` an einem gewöhnlichen Festtag. */
export function meisterschaftName(f: Pick<Festtag, 'meisterschaft'>): string | null {
  return f.meisterschaft ? DISZIPLIN[f.meisterschaft].meisterschaft : null;
}

/**
 * Erfahrung je Disziplin als Stufe (B6): „Rennen erfahren, Schau geübt“, stärkste zuerst; Disziplinen, in denen er noch
 * Neuling ist, fallen weg. Ganz ohne Erfahrung: „überall Neuling“.
 */
export function erfahrungText(erfahrung: Readonly<Record<Disziplin, number>>): string {
  const mit = [...DISZIPLINEN].sort((a, b) => erfahrung[b] - erfahrung[a]).map((d) => ({ d, s: erfahrungsStufe(erfahrung[d]) })).filter((x) => x.s.stufe > 0);
  return mit.length > 0 ? mit.map((x) => `${DISZIPLIN_NAMEN[x.d]} ${x.s.name.toLowerCase()}`).join(', ') : `überall ${erfahrungsStufe(0).name}`;
}
