/**
 * „Karte lesen“ – welche Bilder ein Feld zeigt (rein, ohne DOM). Gemalt sind Geländekacheln und freigestellte Landmarken
 * im Stil der Wandkarte im Kontor (`werkzeuge/raeume/grabungskarte.py`). Die Landmarke liegt über der Lichtung ihres
 * Geländes. Neues Gelände und neue Landmarken im Kern melden hier einen Typfehler.
 */
import type { GelaendeId, LandmarkeId, kartelesen } from '@drachen/kern';
import type { BildId } from '../../raeume/typen.ts';

interface GelaendeBild {
  /** Papierton der Kacheln (Stilvariable): steht da, bis das Bild geladen ist. */
  readonly farbe: string;
  /** Kacheln, die in jeder Reihenfolge nahtlos aneinanderpassen. */
  readonly varianten: readonly [BildId, BildId, BildId];
  /** Dieselbe Kachel mit freier Mitte, für Felder mit Landmarke. */
  readonly lichtung: BildId;
}

/** Jedes Gelände hat eigene Zeichen (Halme, Bäume, Felsen, Dünen, Heidekraut, Polster) und ist so ohne Farbe erkennbar. */
export const GELAENDE_BILDER = {
  wiese: {
    farbe: 'var(--gelaende-wiese)', lichtung: 'minispiele/karte-wiese-lichtung',
    varianten: ['minispiele/karte-wiese-1', 'minispiele/karte-wiese-2', 'minispiele/karte-wiese-3'],
  },
  wald: {
    farbe: 'var(--gelaende-wald)', lichtung: 'minispiele/karte-wald-lichtung',
    varianten: ['minispiele/karte-wald-1', 'minispiele/karte-wald-2', 'minispiele/karte-wald-3'],
  },
  fels: {
    farbe: 'var(--gelaende-fels)', lichtung: 'minispiele/karte-fels-lichtung',
    varianten: ['minispiele/karte-fels-1', 'minispiele/karte-fels-2', 'minispiele/karte-fels-3'],
  },
  sand: {
    farbe: 'var(--gelaende-sand)', lichtung: 'minispiele/karte-sand-lichtung',
    varianten: ['minispiele/karte-sand-1', 'minispiele/karte-sand-2', 'minispiele/karte-sand-3'],
  },
  heide: {
    farbe: 'var(--gelaende-heide)', lichtung: 'minispiele/karte-heide-lichtung',
    varianten: ['minispiele/karte-heide-1', 'minispiele/karte-heide-2', 'minispiele/karte-heide-3'],
  },
  moos: {
    farbe: 'var(--gelaende-moos)', lichtung: 'minispiele/karte-moos-lichtung',
    varianten: ['minispiele/karte-moos-1', 'minispiele/karte-moos-2', 'minispiele/karte-moos-3'],
  },
} as const satisfies Readonly<Record<GelaendeId, GelaendeBild>>;

export const LANDMARKEN_BILDER = {
  eiche: 'minispiele/karte-landmarke-eiche',
  quelle: 'minispiele/karte-landmarke-quelle',
  huette: 'minispiele/karte-landmarke-huette',
  meiler: 'minispiele/karte-landmarke-meiler',
  wrack: 'minispiele/karte-landmarke-wrack',
  pfahl: 'minispiele/karte-landmarke-pfahl',
  felsnadel: 'minispiele/karte-landmarke-felsnadel',
  turm: 'minispiele/karte-landmarke-turm',
  brunnen: 'minispiele/karte-landmarke-brunnen',
  tor: 'minispiele/karte-landmarke-tor',
  menhir: 'minispiele/karte-landmarke-menhir',
  kiefer: 'minispiele/karte-landmarke-kiefer',
} as const satisfies Readonly<Record<LandmarkeId, BildId>>;

/** Kachel eines Felds. Die Variante hängt nur an der Lage; Nachbarn daneben und darunter zeigen immer eine andere. */
export function kachelFuer(f: { readonly lage: kartelesen.Lage; readonly gelaende: GelaendeId; readonly landmarke: LandmarkeId | null }): BildId {
  const { lichtung, varianten } = GELAENDE_BILDER[f.gelaende];
  return f.landmarke ? lichtung : varianten[(f.lage.spalte + 2 * f.lage.zeile) % varianten.length]!;
}
