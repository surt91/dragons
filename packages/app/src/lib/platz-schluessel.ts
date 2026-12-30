/**
 * Schlüssel im Browserspeicher, die je Gestüt getrennt sind (ADR 0050). Der erste Platz behält die Schlüssel aus der Zeit
 * mit nur einem Spielstand: Ein alter Stand ist damit ohne Umzug das erste Gestüt.
 * Ohne Abhängigkeiten, damit auch die Notfallanzeige (notfall.ts) sie benutzen kann.
 */
export type PlatzId = string;

export const ERSTER_PLATZ: PlatzId = 'erster';

/**
 * Was je Gestüt im Browserspeicher liegen kann. Reihenfolge: der Spielstand zuletzt (er macht einen Platz gültig). Seit
 * ADR 0070 steht der Spielstand dort nur als Nachtrag (`stand-schreiber.ts`), und Porträts liegen dort nur noch aus der
 * Zeit davor (`portraetspeicher.ts` holt sie ab).
 */
export const PLATZ_DATEN = ['einstieg', 'bericht', 'tutorial', 'portraets', 'spielstand'] as const;
export type PlatzDatum = (typeof PLATZ_DATEN)[number];

const SCHLUESSEL = {
  spielstand: 'drachengestuet.spielstand.v1',
  einstieg: 'drachengestuet.einstieg-gesehen.v2',
  bericht: 'drachengestuet.letzter-bericht.v3',
  tutorial: 'drachengestuet.tutorial.v1',
  portraets: 'drachen:atelier-portraets-v1',
} as const satisfies Record<PlatzDatum, string>;

const TRENNER = '@';

/** Hängt die Kennung des Platzes an einen Namen; der erste Platz behält den bisherigen. */
export function jePlatz(name: string, platz: PlatzId): string {
  return platz === ERSTER_PLATZ ? name : `${name}${TRENNER}${platz}`;
}

export function platzSchluessel(was: PlatzDatum, platz: PlatzId): string {
  return jePlatz(SCHLUESSEL[was], platz);
}

/** Der Platz, dessen Spielstand unter diesem Schlüssel liegt; sonst `null`. */
export function platzZumStand(schluessel: string): PlatzId | null {
  if (schluessel === SCHLUESSEL.spielstand) return ERSTER_PLATZ;
  const anfang = `${SCHLUESSEL.spielstand}${TRENNER}`;
  return schluessel.startsWith(anfang) && schluessel.length > anfang.length ? schluessel.slice(anfang.length) : null;
}

export function neuePlatzId(): PlatzId {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
