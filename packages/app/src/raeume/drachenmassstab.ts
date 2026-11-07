/**
 * Darstellungsmaßstab der Drachen in den Räumen – an genau dieser Stelle definiert (raumansichten.md, „Darstellung
 * der Drachen im Raum“).
 *
 * Die Drachen sind die Hauptdarsteller. Menschen und Architektur folgen dem Weltmaßstab des Hintergrunds
 * (`Variante.weltmassstab`), die Drachen dagegen einem eigenen Maßstab je Raumklasse:
 *
 * - **Ziel:** Ein erwachsener Funkendrache (kleinste Art) ist in Nahräumen (Stall, Händlerhof) ≈ 500 px lang, in der
 *   Boxansicht ≈ 720 px, im Bruthaus (nur Schlüpflinge) ≈ 640 px.
 * - **Dämpfung nach der Art:** Größere Arten werden nicht im vollen Verhältnis vergrößert, sondern mit dem Exponenten
 *   `DAEMPFUNG` < 1: Länge(Art) = Ziel · (L_Art / L_Funke)^DAEMPFUNG. Der Maßstab richtet sich nach der Referenzlänge
 *   der Art (bei Mischlingen nach den Artanteilen gewichtet), **nicht nach dem Individuum** – Jungtiere und große bzw.
 *   kleine Einzeltiere bleiben so im richtigen Verhältnis zu ihrer Art sichtbar.
 * - **Obergrenze:** Das Referenztier einer Art wird höchstens `max` lang (Nahraum: halbe Bühnenbreite).
 *
 * Formel: massstab(raum, anteile) = min(ziel/L_Funke · (L_ref/L_Funke)^(DAEMPFUNG − 1), max/L_ref) · tiefe
 * mit L_ref = Σ anteil_i · L_i / Σ anteil_i (Länge des stehenden Referenztiers in Welteinheiten).
 */
import type { Artanteile, ArtId, GrundartId } from '@drachen/kern';

/** Raumklasse der Drachen: Nahraum (Stall, Händlerhof), Boxansicht, Bruthaus (Schlüpflinge im Nest). */
export type DrachenRaum = 'nah' | 'box' | 'brut';

/** Länge eines erwachsenen Funkendrachen und Obergrenze des Referenztiers in Bühnenpixeln. */
export const DRACHEN_ZIEL: Readonly<Record<DrachenRaum, { readonly funke: number; readonly max: number }>> = {
  nah: { funke: 500, max: 800 },
  box: { funke: 720, max: 1000 },
  brut: { funke: 640, max: 900 },
};

/** Dämpfung größerer Arten (1 = volles Größenverhältnis, 0 = alle Arten gleich lang). */
export const DAEMPFUNG = 0.6;

/**
 * Länge des stehenden Referenztiers je Art in Welteinheiten (`bauen(REFERENZ_AUSSEHEN[art]).bbox`, geprüft in
 * test/raeume.test.ts). Frost- und Gezeitendrache haben noch kein Referenzaussehen: Mittel der übrigen.
 */
export const REFERENZ_LAENGE: Readonly<Record<ArtId, number>> = {
  funkendrache: 392,
  wyvern: 514,
  lindwurm: 482,
  glutdrache: 546,
  himmelsdrache: 613,
};

const MITTEL = Object.values(REFERENZ_LAENGE).reduce((a, b) => a + b, 0) / Object.keys(REFERENZ_LAENGE).length;

/** Referenzlänge (Welteinheiten) nach Artanteilen. */
export function referenzLaenge(anteile: Artanteile): number {
  let summe = 0, gewicht = 0;
  for (const [art, anteil] of Object.entries(anteile) as [GrundartId, number][]) {
    if (!(anteil > 0)) continue;
    summe += anteil * (REFERENZ_LAENGE[art as ArtId] ?? MITTEL);
    gewicht += anteil;
  }
  return gewicht > 0 ? summe / gewicht : REFERENZ_LAENGE.funkendrache;
}

/** Bühnenpixel je Welteinheit für einen Drachen mit diesen Artanteilen (an einem Anker mit `tiefe`). */
export function drachenMassstab(raum: DrachenRaum, anteile: Artanteile, tiefe = 1): number {
  const ziel = DRACHEN_ZIEL[raum];
  const lFunke = REFERENZ_LAENGE.funkendrache;
  const lRef = referenzLaenge(anteile);
  const gedaempft = (ziel.funke / lFunke) * (lRef / lFunke) ** (DAEMPFUNG - 1);
  return Math.min(gedaempft, ziel.max / lRef) * tiefe;
}

/** Angezeigte Länge (Bühnenpixel) des erwachsenen Referenztiers dieser Artanteile – z. B. für die Boxbreite. */
export function referenzDarstellung(raum: DrachenRaum, anteile: Artanteile): number {
  return drachenMassstab(raum, anteile) * referenzLaenge(anteile);
}
