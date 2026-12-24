/**
 * Welches Gestüt diese Seite zeigt (ADR 0050). Steht beim ersten Zugriff fest und bleibt bis zum Neuladen gleich: Alles,
 * was die Seite schreibt, gehört diesem Platz, auch wenn inzwischen umgeschaltet wurde.
 */
import { type Ladeergebnis, type Speicher, ladeSpielstand } from './speicher.ts';
import { leseVerzeichnis, verzeichnisJetzt } from './plaetze.ts';
import { ERSTER_PLATZ, type PlatzId, neuePlatzId } from './platz-schluessel.ts';

export interface Start {
  readonly platz: PlatzId;
  readonly geladen: Exclude<Ladeergebnis, { art: 'fehler' }>;
  /** Der Stand des gewählten Gestüts ließ sich nicht laden. Er bleibt liegen, `platz` ist ein neuer, leerer. */
  readonly unlesbar: string | null;
  /**
   * Im `Speicher` liegt kein Stand, obwohl dort einer war oder das Verzeichnis fehlt: Vielleicht ruht er noch in der
   * Ablage. `'irgendeiner'`: Das Verzeichnis fehlt, jedes ruhende Gestüt kommt infrage.
   */
  readonly vermisst: PlatzId | 'irgendeiner' | null;
}

/** Liest nur. `neueId` liefert die Kennung für einen Ersatzplatz. */
export function bestimmeStart(speicher: Speicher | null, neueId: () => PlatzId = neuePlatzId): Start {
  if (!speicher) return { platz: ERSTER_PLATZ, geladen: { art: 'leer' }, unlesbar: null, vermisst: null };
  const { aktiv, plaetze } = verzeichnisJetzt(speicher);
  const geladen = ladeSpielstand(speicher, aktiv);
  switch (geladen.art) {
    case 'geladen': return { platz: aktiv, geladen, unlesbar: null, vermisst: null };
    case 'fehler': return { platz: neueId(), geladen: { art: 'leer' }, unlesbar: geladen.fehler, vermisst: null };
    case 'leer': {
      if (!leseVerzeichnis(speicher)) return { platz: aktiv, geladen, unlesbar: null, vermisst: 'irgendeiner' };
      // Schon einmal gespeichert, jetzt weg: nicht unter derselben Kennung neu beginnen, dort könnte noch etwas ruhen
      const warDa = plaetze.find((p) => p.id === aktiv)?.aufschrift != null;
      return { platz: warDa ? neueId() : aktiv, geladen, unlesbar: null, vermisst: warDa ? aktiv : null };
    }
    default: return geladen satisfies never;
  }
}

/** `localStorage` oder `null`, wenn der Browser ihn nicht hergibt. */
export function browserSpeicher(): Speicher | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

let start: Start | null = null;

export function platzStart(): Start {
  return (start ??= bestimmeStart(browserSpeicher()));
}

export function offenerPlatz(): PlatzId {
  return platzStart().platz;
}
