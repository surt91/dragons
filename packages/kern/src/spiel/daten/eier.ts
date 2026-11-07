/**
 * Eier lesen (design/systeme/aufzucht.md): Das Aussehen der Schale ist eine feste, lernbare Funktion
 * weniger Gene. Diese Tabellen sind die „Lehrbuchwerte“ dafür.
 *
 * - Grundfarbe der Schale aus dem Element (`ELEM`), bei Doppel-Elementen gemischt
 * - Zeichnung: Helligkeit und Kontrast aus dem Melanin (`MEL`); Albino (a/a) verdeckt das Melanin → fast weiß, glatt
 * - Musterung aus dem Mustertyp (`PAT`)
 * - Größe und Form aus der Art (bei Mischlingen nach Artanteilen gemittelt)
 * - Glanz aus der Schillern-Anlage (`IRI`)
 */
import type { EiMuster, Hsl } from '../../aussehen.ts';
import type { ElementId } from '../../genetik/typen.ts';

export const EI_SCHALE: Readonly<Record<ElementId, Hsl>> = {
  feuer: { h: 16, s: 0.5, l: 0.6 },
  eis: { h: 200, s: 0.35, l: 0.84 },
  gift: { h: 95, s: 0.38, l: 0.6 },
  wasser: { h: 188, s: 0.42, l: 0.58 },
  wind: { h: 165, s: 0.18, l: 0.8 },
  erde: { h: 30, s: 0.36, l: 0.48 },
  licht: { h: 48, s: 0.6, l: 0.86 },
  blitz: { h: 236, s: 0.42, l: 0.7 },
  magma: { h: 8, s: 0.62, l: 0.38 },
  dampf: { h: 210, s: 0.06, l: 0.82 },
  polarlicht: { h: 152, s: 0.48, l: 0.74 },
};

export const EI_MUSTER: Readonly<Record<string, EiMuster>> = {
  flecken: 'gesprenkelt',
  streifen: 'gestreift',
  netz: 'marmoriert',
};

/** Höhe (Welt-Einheiten) und Form (Breite/Höhe) je Art. */
export const EI_FORM: Readonly<Record<string, { readonly groesse: number; readonly form: number }>> = {
  glutdrache: { groesse: 60, form: 0.74 },
  wyvern: { groesse: 52, form: 0.64 },
  funkendrache: { groesse: 44, form: 0.82 },
  lindwurm: { groesse: 66, form: 0.7 },
  himmelsdrache: { groesse: 56, form: 0.62 },
};

export const EI_ZEICHNUNG = {
  /** Helligkeit der Zeichnung: basis + faktor · Melanin-Helligkeit (hell +0,06 … Melanismus −0,2). */
  helligkeitBasis: 0.36,
  helligkeitFaktor: 2.2,
  helligkeitMin: 0.08,
  helligkeitMax: 0.6,
  /** Kontrast: basis − faktor · Melanin-Helligkeit. */
  kontrastBasis: 0.5,
  kontrastFaktor: 2.5,
  kontrastMin: 0.25,
  kontrastMax: 0.85,
  /** Zeichnungsfarbe: Farbton der Schale, etwas verschoben, Sättigung gedämpft. */
  tonVersatz: -12,
  saettigungFaktor: 0.7,
  /** Albino: fast weiße, glatte Schale ohne Zeichnung. */
  albinoSchale: { h: 40, s: 0.08, l: 0.93 } as Hsl,
  albinoZeichnung: { h: 40, s: 0.06, l: 0.86 } as Hsl,
  albinoKontrast: 0.05,
  /** Glanz: basis + faktor · Schillern (matt 0, Perl 0,22, Opal 0,32). */
  glanzBasis: 0.15,
  glanzFaktor: 2.2,
} as const;
