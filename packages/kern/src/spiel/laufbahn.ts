/**
 * Laufbahn eines Drachen (B6, Spieltest 10): je Disziplin Erfahrung mit Stufe und Wirkung, Starts und Siege. Alles
 * abgeleitet aus Drache und Ergebnissen (Kern-Regel 6); für den Kopf des Lebensbuchs. Titel liefert `ehrentitel`.
 */
import { WERTUNG, type Einheit } from './daten/wettbewerb.ts';
import { erfahrungsStufe, type ErfahrungsStufe } from './drachenleben.ts';
import { eigenerLigaausgang } from './kampfliga.ts';
import { DISZIPLINEN, type Disziplin, type Spielstand, type StartErgebnis } from './typen.ts';
import { besserAls, ehrenplatz } from './wettbewerb-einheit.ts';

export interface LaufbahnDisziplin {
  readonly disziplin: Disziplin;
  /** Erfahrung 0–100, gerundet. */
  readonly erfahrung: number;
  readonly stufe: ErfahrungsStufe;
  readonly starts: number;
  /** Erste Plätze im Feld (`ehrenplatz`), wie sie auch für Championtitel zählen. */
  readonly siege: number;
}

export interface Laufbahn {
  readonly disziplinen: readonly LaufbahnDisziplin[];
}

export function laufbahn(stand: Spielstand, drachenId: string): Laufbahn {
  const d = stand.drachen[drachenId];
  const ergebnisse = stand.wettbewerb.ergebnisse.filter((e) => e.drachenId === drachenId);
  const disziplinen = DISZIPLINEN.map((x): LaufbahnDisziplin => {
    const eigene = ergebnisse.filter((e) => e.disziplin === x);
    const erfahrung = d?.erfahrung[x] ?? 0;
    return {
      disziplin: x, erfahrung: Math.round(erfahrung), stufe: erfahrungsStufe(erfahrung),
      starts: eigene.length, siege: eigene.filter((e) => ehrenplatz(e) === 1).length,
    };
  });
  return { disziplinen };
}

/**
 * Bestleistung eines Drachen in einer Disziplin, abgeleitet aus seinen Ergebnissen (Kern-Regel 6). `ergebnis`: das
 * beste Ergebnis in der Einheit der Disziplin (Bestzeit, Höchstnote, meiste Punkte; Text über `ergebnisText`).
 * `siege`: Im Kampf zeigt die Wertung nur Sieg oder nicht (ADR 0033); seine Bestleistung ist darum die Bilanz der
 * Kämpfe ohne Turnier (das Turnier zählt mit seinem Platz unter den Siegen der Laufbahn).
 */
export type Bestleistung =
  | { readonly art: 'ergebnis'; readonly ergebnis: number; readonly veranstaltung: string; readonly woche: number }
  | { readonly art: 'siege'; readonly siege: number; readonly kaempfe: number };

function bestesErgebnis(disziplin: Disziplin, eigene: readonly StartErgebnis[]): Bestleistung | null {
  const beste = eigene.reduce<StartErgebnis | null>((b, e) => (b === null || besserAls(disziplin, e.ergebnis, b.ergebnis) ? e : b), null);
  return beste && { art: 'ergebnis', ergebnis: beste.ergebnis, veranstaltung: beste.veranstaltung, woche: beste.woche };
}

function siegbilanz(_disziplin: Disziplin, eigene: readonly StartErgebnis[]): Bestleistung | null {
  const kaempfe = eigene.filter((e) => !e.turnier);
  if (kaempfe.length === 0) return null;
  return { art: 'siege', siege: kaempfe.filter((e) => eigenerLigaausgang(e) === 'sieg').length, kaempfe: kaempfe.length };
}

/** Wie die Bestleistung je Einheit der Wertung (`WERTUNG`) gelesen wird. */
const BESTLEISTUNG = {
  zeit: bestesErgebnis,
  punkte: bestesErgebnis,
  richterpunkte: bestesErgebnis,
  kampf: siegbilanz,
} as const satisfies Readonly<Record<Einheit, (disziplin: Disziplin, eigene: readonly StartErgebnis[]) => Bestleistung | null>>;

/** Bestleistung je Disziplin; `null`, wenn der Drache sie nie gelaufen ist. */
export function bestleistungen(stand: Spielstand, drachenId: string): Readonly<Record<Disziplin, Bestleistung | null>> {
  const ergebnisse = stand.wettbewerb.ergebnisse.filter((e) => e.drachenId === drachenId);
  const je = (x: Disziplin): Bestleistung | null => BESTLEISTUNG[WERTUNG[x].einheit](x, ergebnisse.filter((e) => e.disziplin === x));
  return { schau: je('schau'), rennen: je('rennen'), zielschiessen: je('zielschiessen'), kampf: je('kampf') };
}
