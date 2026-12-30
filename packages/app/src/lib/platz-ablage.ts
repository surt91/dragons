/** Die Gestüte in IndexedDB (ADR 0050, 0070): Dort ist Platz für mehrere große Stände, im `localStorage` nicht. */
import { mitFach } from './idb.ts';
import type { PlatzDatum, PlatzId } from './platz-schluessel.ts';

/** Der Stand eines Gestüts und sein Beiwerk (Bericht, Einstieg, Lehrjahr), als Rohtext. */
export type PlatzDaten = Readonly<Partial<Record<PlatzDatum, string>>> & { readonly spielstand: string };

export interface Buendel {
  readonly id: PlatzId;
  readonly daten: PlatzDaten;
}

/** Ablage der Gestüte (in Tests ersetzbar). Fehler werfen. */
export interface Ablage {
  liste(): Promise<PlatzId[]>;
  hole(id: PlatzId): Promise<Buendel | null>;
  /** `darf` wird unmittelbar vor dem Schreiben gefragt; bei `false` wirft es und nichts ist geändert. */
  lege(buendel: Buendel, darf?: () => boolean): Promise<void>;
  loesche(id: PlatzId): Promise<void>;
}

const FACH = { db: 'drachen-gestuete-v1', store: 'ruhend', keyPath: 'id' };

export const browserAblage: Ablage = {
  liste: async () => (await mitFach(FACH, 'readonly', (s) => s.getAllKeys())).map(String),
  hole: async (id) => (await mitFach(FACH, 'readonly', (s) => s.get(id) as IDBRequest<Buendel | undefined>)) ?? null,
  lege: async (buendel, darf = () => true) => void (await mitFach(FACH, 'readwrite', (s) => {
    if (!darf()) throw new Error('Ein anderer Tab hat übernommen');
    return s.put(buendel);
  })),
  loesche: (id) => mitFach(FACH, 'readwrite', (s) => s.delete(id)),
};
