/**
 * Manifest der gemalten Teile (Spike „Bemalte Teile“).
 *
 * Die PNGs erzeugt `prototypen/spikes/bemalte-teile/teile_aufbereiten.py` (Graustufe + Alpha);
 * sie liegen als Kopie unter `assets/teile/` und werden über Vite-Asset-URLs geladen.
 * Die Metadaten stammen aus `META` des Aufbereitungsskripts und sind um Ankerpunkte ergänzt,
 * die per Kontrollraster aus den Bildern abgelesen wurden (normierte Bildkoordinaten u, v;
 * v zeigt nach unten).
 */

export type TeilName = 'koerper' | 'kopf-kraeftig' | 'kopf-schlank' | 'spaten' | 'giftstachel' | 'stachel' | 'horn' | 'membran';

/** Normierte Bildkoordinate (u nach rechts, v nach unten). */
export type UV = readonly [u: number, v: number];

/** Wie die Textur gekachelt wird. */
export type Wiederholung = 'keine' | 'u' | 'uv';

/** Ausschnitt [u0, v0, u1, v1], der vollständig deckend ist – für flache Ersatzformen. */
export type Ausschnitt = readonly [u0: number, v0: number, u1: number, v1: number];

export interface Teil<M> {
  name: TeilName;
  url: string;
  breite: number;
  hoehe: number;
  wiederholung: Wiederholung;
  meta: M;
}

export interface KoerperMeta {
  /** Ab dieser Bildzeile (v) beginnen die Bauchplatten. */
  bauchAb: number;
  /**
   * Kachelbare Schuppenscheibe für feinere Schuppen: Zeilen [v0, v1) wiederholen sich
   * mit einem waagrechten Versatz `versatz` (in u) pro Periode nahtlos (Autokorrelation 0,79).
   */
  schuppen: { v0: number; v1: number; versatz: number };
}

export interface KopfMeta {
  /** Schnitt der Halszeile im Rohbild (Aufbereitung). */
  halsSchnitt: number;
  /** Höhe/Länge-Verhältnis des gemalten Kopfes (ohne Hals), Bezug für die Kopfhöhe. */
  verhaeltnis: number;
  /** Halsmitte an der Schnittkante (Anker). */
  hals: UV;
  /** Breite des Halses an der Schnittkante (in u). */
  halsBreite: number;
  /** Rechtester Punkt der Schnauze (u). */
  nase: number;
  /** Ab dieser Zeile beginnt der Halsstumpf, der sich entlang der Halskurve biegt. */
  halsAnfang: number;
  /** Iris: Mitte und Radien (u, v). */
  auge: { mitte: UV; radius: UV };
  /** Ansatz der Hörner (nah, fern). */
  hornBasis: { nah: UV; fern: UV };
  /** Linie entlang des Hinterkopfes für Kammstacheln (vorne → hinten). */
  kamm: readonly [UV, UV];
  /** Wange/Kiefergelenk für Wangenstacheln. */
  wange: UV;
  /** Maulspitze/Oberlippe für Barthaare. */
  maul: UV;
  /** Vorderkante der Kehle (Übergang Unterkiefer → Hals), für die Bauchfarbe. */
  kehle: UV;
  /** Bereich gemalter Zähne (falls vorhanden); wird gedämpft, wenn das Aussehen keine Zähne hat. */
  zaehne?: Ausschnitt;
}

export interface SpitzeMeta {
  /** Höhe (v) der Schwanz-Mittellinie am linken Bildrand. */
  ankerV: number;
  /** Ab hier (u) beginnt die eigentliche Spitze; links davon liegt Schwanz. */
  spitzeAb: number;
}

export interface FlaechenMeta {
  /** Deckender Ausschnitt für Ersatzformen (Platten, Keule). */
  flaeche: Ausschnitt;
}

export interface TeileManifest {
  koerper: Teil<KoerperMeta>;
  'kopf-kraeftig': Teil<KopfMeta>;
  'kopf-schlank': Teil<KopfMeta>;
  spaten: Teil<SpitzeMeta & FlaechenMeta>;
  giftstachel: Teil<SpitzeMeta>;
  stachel: Teil<FlaechenMeta>;
  horn: Teil<Record<string, never>>;
  membran: Teil<Record<string, never>>;
}

export const TEILE: TeileManifest = {
  koerper: {
    name: 'koerper',
    url: new URL('../../assets/teile/koerper.png', import.meta.url).href,
    breite: 956,
    hoehe: 360,
    wiederholung: 'u',
    meta: { bauchAb: 0.7, schuppen: { v0: 94 / 360, v1: 149 / 360, versatz: 49 / 956 } },
  },
  'kopf-kraeftig': {
    name: 'kopf-kraeftig',
    url: new URL('../../assets/teile/kopf-kraeftig.png', import.meta.url).href,
    breite: 900,
    hoehe: 531,
    wiederholung: 'keine',
    meta: {
      halsSchnitt: 0.78,
      verhaeltnis: 0.514,
      hals: [0.2896, 1.0],
      halsBreite: 0.531,
      nase: 0.9948,
      halsAnfang: 0.58,
      auge: { mitte: [0.594, 0.362], radius: [0.034, 0.052] },
      hornBasis: { nah: [0.33, 0.12], fern: [0.47, 0.11] },
      kamm: [[0.25, 0.05], [0.06, 0.24]],
      wange: [0.36, 0.6],
      maul: [0.96, 0.66],
      kehle: [0.56, 0.86],
      zaehne: [0.64, 0.68, 0.87, 0.82],
    },
  },
  'kopf-schlank': {
    name: 'kopf-schlank',
    url: new URL('../../assets/teile/kopf-schlank.png', import.meta.url).href,
    breite: 900,
    hoehe: 570,
    wiederholung: 'keine',
    meta: {
      halsSchnitt: 0.72,
      verhaeltnis: 0.43,
      hals: [0.2524, 1.0],
      halsBreite: 0.3998,
      nase: 0.9936,
      halsAnfang: 0.52,
      auge: { mitte: [0.645, 0.328], radius: [0.03, 0.046] },
      hornBasis: { nah: [0.36, 0.075], fern: [0.47, 0.085] },
      kamm: [[0.24, 0.03], [0.05, 0.2]],
      wange: [0.42, 0.53],
      maul: [0.95, 0.6],
      kehle: [0.42, 0.66],
    },
  },
  spaten: {
    name: 'spaten',
    url: new URL('../../assets/teile/spaten.png', import.meta.url).href,
    breite: 900,
    hoehe: 472,
    wiederholung: 'keine',
    meta: { ankerV: 0.4798, spitzeAb: 0.45, flaeche: [0.65, 0.35, 0.85, 0.6] },
  },
  giftstachel: {
    name: 'giftstachel',
    url: new URL('../../assets/teile/giftstachel.png', import.meta.url).href,
    breite: 900,
    hoehe: 316,
    wiederholung: 'keine',
    meta: { ankerV: 0.5, spitzeAb: 0.55 },
  },
  stachel: {
    name: 'stachel',
    url: new URL('../../assets/teile/stachel.png', import.meta.url).href,
    breite: 641,
    hoehe: 900,
    wiederholung: 'keine',
    meta: { flaeche: [0.4, 0.62, 0.75, 0.9] },
  },
  horn: {
    name: 'horn',
    url: new URL('../../assets/teile/horn.png', import.meta.url).href,
    breite: 900,
    hoehe: 232,
    wiederholung: 'keine',
    meta: {},
  },
  membran: {
    name: 'membran',
    url: new URL('../../assets/teile/membran.png', import.meta.url).href,
    breite: 768,
    hoehe: 512,
    wiederholung: 'uv',
    meta: {},
  },
};

export const TEIL_NAMEN: readonly TeilName[] = Object.keys(TEILE) as TeilName[];

export function seitenverhaeltnis(name: TeilName): number {
  const t = TEILE[name];
  return t.breite / t.hoehe;
}
