/**
 * Automatische Sicherungen des Spielstands (IndexedDB, getrennt vom laufenden Stand im Browserspeicher): zu jedem
 * Jahresbeginn und immer, bevor ein anderer Stand den laufenden ersetzt (Laden) oder eine neue Fassung des Spiels ihn
 * umstellt (Migration), dazu der letzte Stand gelöschter Gestüte.
 * Jede gehört zu einem Gestüt (ADR 0050). Das Menü zeigt sie und lädt sie über dieselbe Vorschau wie eine Datei. Atelier-Bilder sind nicht dabei; dafür gibt es die Sicherung als Datei.
 */
import { type Spielstand, serialisiere } from '@drachen/kern';
import { mitFach } from './idb.ts';
import { ERSTER_PLATZ, type PlatzId, jePlatz } from './platz-schluessel.ts';

const FACH = { db: 'drachen-sicherungen-v1', store: 'sicherungen', keyPath: 'id' };

export type SicherungsAnlass = 'jahr' | 'ersetzt' | 'umstellung' | 'geloescht';

/** So viele Sicherungen je Gestüt und Anlass bleiben (`geloescht`: über alle Gestüte); ältere fallen weg. */
export const SICHERUNGEN_JE_ANLASS = { jahr: 5, ersetzt: 5, umstellung: 5, geloescht: 3 } as const satisfies Record<SicherungsAnlass, number>;

export interface Sicherung {
  readonly id: string;
  readonly anlass: SicherungsAnlass;
  /** Gestüt, zu dem sie gehört; fehlt bei Sicherungen von vor ADR 0050 (erster Platz). */
  readonly platz?: PlatzId;
  /** Zeitpunkt (ms seit 1970). */
  readonly erstelltAm: number;
  readonly gestuet: string;
  readonly woche: number;
  /** Spielstand wie in einer Datei. */
  readonly text: string;
}

/** `text`: der gespeicherte Text, wenn er vom Stand abweicht (vor einer Umstellung). */
export function alsSicherung(stand: Spielstand, anlass: SicherungsAnlass, erstelltAm: number, platz: PlatzId, text = serialisiere(stand)): Sicherung {
  return { id: jePlatz(`${erstelltAm}-${anlass}`, platz), anlass, platz, erstelltAm, gestuet: stand.gestuet.name, woche: stand.woche, text };
}

/** Die IDs, die über `SICHERUNGEN_JE_ANLASS` hinausgehen: je Gestüt und Anlass die ältesten. */
export function ueberzaehlige(liste: readonly Sicherung[]): string[] {
  const zahl = new Map<string, number>();
  return neuesteZuerst(liste).filter((x) => {
    const gruppe = x.anlass === 'geloescht' ? x.anlass : jePlatz(x.anlass, platzVon(x));
    const n = (zahl.get(gruppe) ?? 0) + 1;
    zahl.set(gruppe, n);
    return n > SICHERUNGEN_JE_ANLASS[x.anlass];
  }).map((x) => x.id);
}

function platzVon(x: Sicherung): PlatzId {
  return x.platz ?? ERSTER_PLATZ;
}

/** Sicherungen, die das Menü in diesem Gestüt zeigt: die eigenen und die gelöschter Gestüte. */
export function sichtbareSicherungen(liste: readonly Sicherung[], platz: PlatzId): Sicherung[] {
  return neuesteZuerst(liste).filter((x) => x.anlass === 'geloescht' || platzVon(x) === platz);
}

function neuesteZuerst(liste: readonly Sicherung[]): Sicherung[] {
  return [...liste].sort((a, b) => b.erstelltAm - a.erstelltAm);
}

/** Alle Sicherungen, die neueste zuerst; leer, wenn der Browser keine Datenbank erlaubt. */
export async function ladeSicherungen(): Promise<Sicherung[]> {
  try {
    return neuesteZuerst(await mitFach(FACH, 'readonly', (s) => s.getAll() as IDBRequest<Sicherung[]>));
  } catch {
    return [];
  }
}

/** So lange wartet das Laden auf eine Sicherung; antwortet die Datenbank nicht, gilt sie als misslungen. */
const SICHERN_WARTEN_MS = 3000;

/** Wie `sichere`, mit Frist: für Abläufe, die ohne Sicherung nicht weitergehen sollen. */
export function sichereMitFrist(sicherung: Sicherung, wartenMs = SICHERN_WARTEN_MS): Promise<boolean> {
  return Promise.race([sichere(sicherung), new Promise<boolean>((ok) => setTimeout(() => ok(false), wartenMs))]);
}

/** Legt eine Sicherung an und räumt ältere weg. Liefert, ob sie gespeichert ist. */
export async function sichere(sicherung: Sicherung): Promise<boolean> {
  try {
    await mitFach(FACH, 'readwrite', (s) => s.put(sicherung));
  } catch (e) {
    console.warn('Sicherung nicht möglich', e);
    return false;
  }
  for (const id of ueberzaehlige(await ladeSicherungen())) await mitFach(FACH, 'readwrite', (s) => s.delete(id)).catch(() => undefined);
  return true;
}

/** Entfernt die Sicherungen eines gelöschten Gestüts; sein letzter Stand (`geloescht`) bleibt. */
export async function loescheSicherungen(platz: PlatzId): Promise<void> {
  for (const x of await ladeSicherungen()) {
    if (platzVon(x) === platz && x.anlass !== 'geloescht') await mitFach(FACH, 'readwrite', (s) => s.delete(x.id)).catch(() => undefined);
  }
}
