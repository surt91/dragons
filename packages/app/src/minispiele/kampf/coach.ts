/** Wer statt des Spielers führt, wenn der Züchter nur zuschaut (`personalLauf` im Kern), und mit welcher Führungsgüte. */
export interface Kampfcoach {
  readonly name: string;
  /** Porträt (Manifest-Schlüssel). */
  readonly bild?: string | undefined;
  readonly p: number;
}
