/** Wer statt des Spielers führt, wenn der Züchter nur zuschaut (`personalLauf` im Kern): Führungsgüte und Seed seines Laufs. */
export interface Coach {
  readonly name: string;
  /** Porträt (Manifest-Schlüssel). */
  readonly bild?: string | undefined;
  readonly p: number;
  readonly seed: number;
}
