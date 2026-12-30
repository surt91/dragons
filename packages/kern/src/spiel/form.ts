/**
 * Bausteine für Formbeschreibungen: Eine `Form<T>` prüft zur Laufzeit, ob rohes JSON die Gestalt von `T` hat, und ist
 * zugleich an den Typ gebunden. Fehlt in einer Beschreibung ein Feld, ein Fall oder ein Wert (oder ist eines zu viel),
 * meldet das der Compiler. Verwendet für den Spielstand (`spielstand-form.ts`).
 *
 * Geprüft wird nur die Gestalt. Ob eine Kennung im Katalog steht, entscheidet das Laden (`speichern.ts`).
 */

/** Was nicht stimmt und wo, vom äußeren Feld zum inneren. */
export interface Mangel {
  readonly pfad: readonly string[];
  readonly was: string;
}

export interface Form<T> {
  readonly pruefe: (x: unknown) => Mangel | null;
  /** Nur für den Compiler: bindet die Form genau an `T` (weder weiter noch enger). */
  readonly typ?: (x: T) => T;
}

/** Feld, das fehlen darf. */
interface Wahlfrei<T> {
  readonly wahlfrei: Form<T>;
}

/** Beschreibung aller Felder von `T`: optionale mit `darfFehlen`, alle anderen ohne. */
export type Felder<T> = {
  readonly [K in keyof T]-?: undefined extends T[K] ? Wahlfrei<Exclude<T[K], undefined>> : Form<T[K]>;
};

const mangel = (was: string): Mangel => ({ pfad: [], was });
const unter = (feld: string, m: Mangel): Mangel => ({ pfad: [feld, ...m.pfad], was: m.was });
const istObjekt = (x: unknown): x is Readonly<Record<string, unknown>> => typeof x === 'object' && x !== null && !Array.isArray(x);
const einfach = <T>(gilt: (x: unknown) => boolean, was: string): Form<T> => ({
  pruefe: (x) => (gilt(x) ? null : mangel(x === undefined ? 'fehlt' : was)),
});

/** Lesbar in einer Zeile: „drachen.D1.glanz: keine Zahl“. */
export function mangelText(m: Mangel): string {
  return m.pfad.length === 0 ? m.was : `${m.pfad.join('.')}: ${m.was}`;
}

export const zahl: Form<number> = einfach((x) => typeof x === 'number' && Number.isFinite(x), 'keine Zahl');
export const text: Form<string> = einfach((x) => typeof x === 'string', 'kein Text');
export const janein: Form<boolean> = einfach((x) => typeof x === 'boolean', 'weder wahr noch falsch');

/** Text, der im Typ eine Kennung ist; ob es sie gibt, prüft das Laden an anderer Stelle oder gar nicht. */
export function kennung<T extends string>(): Form<T> {
  return einfach((x) => typeof x === 'string', 'kein Text');
}

/** Genau einer dieser Werte. Der Compiler verlangt alle Werte des Typs. */
export function einer<const T extends string | number | boolean>(...werte: readonly T[]): Form<T> {
  return einfach((x) => (werte as readonly unknown[]).includes(x), 'unbekannter Wert');
}

/** Prüft hier nichts, weil es eine andere Stelle gründlicher tut (`wo` nennt sie). */
export function geprueftIn<T>(_wo: string): Form<T> {
  return { pruefe: () => null };
}

export function darfFehlen<T>(form: Form<T>): Wahlfrei<T> {
  return { wahlfrei: form };
}

export function oderNull<T>(form: Form<T>): Form<T | null> {
  return { pruefe: (x) => (x === null ? null : form.pruefe(x)) };
}

export function liste<T>(form: Form<T>): Form<readonly T[]> {
  return {
    pruefe: (x) => {
      if (!Array.isArray(x)) return mangel(x === undefined ? 'fehlt' : 'keine Liste');
      for (let i = 0; i < x.length; i++) {
        const m = form.pruefe(x[i]);
        if (m) return unter(String(i), m);
      }
      return null;
    },
  };
}

/** Liste aus genau zwei gleichartigen Werten. */
export function paar<T>(form: Form<T>): Form<readonly [T, T]> {
  const alle = liste(form);
  return { pruefe: (x) => alle.pruefe(x) ?? ((x as readonly unknown[]).length === 2 ? null : mangel('kein Paar')) };
}

/** Tabelle mit beliebigen Schlüsseln. Bei Aufzählungen als Schlüssel dürfen Einträge fehlen (sie wachsen ohne Migration). */
export function tabelle<T extends object>(wert: Form<Exclude<T[keyof T], undefined>>): Form<T> {
  return {
    pruefe: (x) => {
      if (!istObjekt(x)) return mangel(x === undefined ? 'fehlt' : 'keine Tabelle');
      for (const k of Object.keys(x)) {
        const m = wert.pruefe(x[k]);
        if (m) return unter(k, m);
      }
      return null;
    },
  };
}

type EineForm = Form<never> | Wahlfrei<never>;

export function objekt<T extends object>(felder: Felder<T>): Form<T> {
  const eintraege = Object.entries(felder) as [string, EineForm][];
  return {
    pruefe: (x) => {
      if (!istObjekt(x)) return mangel(x === undefined ? 'fehlt' : 'kein Objekt');
      for (const [feld, f] of eintraege) {
        const wert = x[feld];
        if ('wahlfrei' in f && wert === undefined) continue;
        const m = ('wahlfrei' in f ? f.wahlfrei : f).pruefe(wert);
        if (m) return unter(feld, m);
      }
      return null;
    },
  };
}

/** Beide Formen zugleich (Schnittmenge der Typen). */
export function sowohl<A, B>(a: Form<A>, b: Form<B>): Form<A & B> {
  return { pruefe: (x) => a.pruefe(x) ?? b.pruefe(x) };
}

/** Eine der beiden Formen; gemeldet wird der Mangel der zweiten. */
export function entweder<A, B>(a: Form<A>, b: Form<B>): Form<A | B> {
  return { pruefe: (x) => (a.pruefe(x) === null ? null : b.pruefe(x)) };
}

/** Je Wert des unterscheidenden Felds `S` die übrigen Felder dieses Falls. */
type Faelle<T, S extends keyof T> = {
  readonly [A in T[S] & string]: Felder<Omit<Extract<T, Readonly<Record<S, A>>>, S>>;
};

/** Unterschiedene Vereinigung: Das Feld `S` (meist `art`) entscheidet, welche Felder der Rest hat. */
export function variante<T extends object, S extends keyof T & string>(unterscheidung: S, faelle: Faelle<T, S>): Form<T> {
  const formen = new Map(Object.entries(faelle).map(([a, felder]) => [a, objekt(felder as Felder<object>)]));
  return {
    pruefe: (x) => {
      if (!istObjekt(x)) return mangel(x === undefined ? 'fehlt' : 'kein Objekt');
      const wert = x[unterscheidung];
      const form = typeof wert === 'string' ? formen.get(wert) : undefined;
      return form ? form.pruefe(x) : unter(unterscheidung, mangel(wert === undefined ? 'fehlt' : 'unbekannter Wert'));
    },
  };
}
