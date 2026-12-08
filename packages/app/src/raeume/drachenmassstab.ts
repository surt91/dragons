/**
 * Darstellungsmaßstab der Drachen in den Räumen – an genau dieser Stelle definiert (raumansichten.md, „Darstellung
 * der Drachen im Raum“).
 *
 * Die Drachen sind die Hauptdarsteller. Menschen und Architektur folgen dem Weltmaßstab des Hintergrunds
 * (`Variante.weltmassstab`), die Drachen dagegen einem eigenen Maßstab je Raumklasse.
 *
 * **Weltbild „Drachen sind größer als Menschen“** (2026-11-08): In Drachenräumen (Stall, Boxansicht, Händlerhof,
 * Sonnenwiese) ist die Architektur auf Drachen ausgelegt und Menschen sind ≈ 230 px hoch (1,8 m). Am Bildschirm
 * wachsen die Drachen nur moderat; der Größeneindruck entsteht vor allem durch den Vergleich mit Menschen und
 * Architektur:
 *
 * - **Ziel:** Ein erwachsener Funkendrache (kleinste Art) ist in Nahräumen (Stall, Händlerhof) ≈ 560 px lang – sein
 *   Kopf ist dann etwa 2 m hoch, knapp über dem Kopf eines Menschen (≈ 245 px). In der Boxansicht ist er ≈ 800 px
 *   lang, im Bruthaus (nur Schlüpflinge) ≈ 640 px.
 * - **Dämpfung nach der Art:** Größere Arten werden nicht ganz im vollen Verhältnis vergrößert, sondern mit dem
 *   Exponenten `DAEMPFUNG` < 1: Länge(Art) = Ziel · (L_Art / L_Funke)^DAEMPFUNG. Die Dämpfung ist schwach, damit der
 *   Glutdrache sichtbar größer ist als der Funkendrache (Nahraum: 560 → 792 px, Auge ≈ 370 px über dem Boden, weit
 *   über dem Kopf eines Menschen). Der Maßstab richtet sich nach der Referenzlänge der Art (bei Mischlingen nach den
 *   Artanteilen gewichtet), **nicht nach dem Individuum** – Jungtiere und große bzw. kleine Einzeltiere bleiben so im
 *   richtigen Verhältnis zu ihrer Art sichtbar.
 * - **Obergrenzen:** Das Referenztier einer Art wird höchstens `max` lang und `hoehe` hoch – so passt auch der
 *   aufrechte Wyvern unter die Decke der Boxansicht.
 *
 * Formel: massstab(raum, anteile) = min(ziel/L_Funke · (L_ref/L_Funke)^(DAEMPFUNG − 1), max/L_ref, hoehe/H_ref) · tiefe
 * mit L_ref = Σ anteil_i · L_i / Σ anteil_i (Länge des stehenden Referenztiers in Welteinheiten), H_ref ebenso (Höhe).
 */
import type { Artanteile, ArtId, GrundartId } from '@drachen/kern';

/** Raumklasse der Drachen: Nahraum (Stall, Händlerhof), Boxansicht, Bruthaus (Schlüpflinge im Nest). */
export type DrachenRaum = 'nah' | 'box' | 'brut';

/** Länge eines erwachsenen Funkendrachen und Obergrenzen (Länge, Höhe) des Referenztiers in Bühnenpixeln. */
export const DRACHEN_ZIEL: Readonly<Record<DrachenRaum, { readonly funke: number; readonly max: number; readonly hoehe: number }>> = {
  nah: { funke: 560, max: 900, hoehe: 600 },
  box: { funke: 800, max: 1300, hoehe: 660 },
  brut: { funke: 640, max: 900, hoehe: 600 },
};

/** Dämpfung größerer Arten (1 = volles Größenverhältnis, 0 = alle Arten gleich lang). */
export const DAEMPFUNG = 0.85;

/** Größe eines Menschen in Drachenräumen (Bühnenpixel): Stallbursche, Coaches, Händlerin. */
export const MENSCH_IN_DRACHENRAEUMEN = 244;

/**
 * Länge und Höhe des stehenden Referenztiers je Art in Welteinheiten (`bauen(REFERENZ_AUSSEHEN[art]).bbox`, geprüft in
 * test/drachenmassstab.test.ts; Stand vom 2026-11-11: Himmelsdrache schlank in drei Bögen, Lindwurm lang in zwei Bögen; Lindwurm am 2026-12-08 mit größerem Kopf nachgemessen).
 * Frost- und Gezeitendrache haben noch kein Referenzaussehen: Mittel der übrigen.
 */
export const REFERENZ_LAENGE: Readonly<Record<ArtId, number>> = {
  funkendrache: 343,
  wyvern: 418,
  lindwurm: 519,
  glutdrache: 516,
  himmelsdrache: 597,
};
export const REFERENZ_HOEHE: Readonly<Record<ArtId, number>> = {
  funkendrache: 212,
  wyvern: 329,
  lindwurm: 178,
  glutdrache: 318,
  himmelsdrache: 225,
};

const mittel = (r: Readonly<Record<ArtId, number>>): number => Object.values(r).reduce((a, b) => a + b, 0) / Object.keys(r).length;

/** Nach Artanteilen gewichteter Wert (unbekannte Grundarten: Mittel der bekannten). */
function gewichtet(r: Readonly<Record<ArtId, number>>, anteile: Artanteile): number {
  let summe = 0, gewicht = 0;
  for (const [art, anteil] of Object.entries(anteile) as [GrundartId, number][]) {
    if (!(anteil > 0)) continue;
    summe += anteil * (r[art as ArtId] ?? mittel(r));
    gewicht += anteil;
  }
  return gewicht > 0 ? summe / gewicht : r.funkendrache;
}

/** Referenzlänge (Welteinheiten) nach Artanteilen. */
export function referenzLaenge(anteile: Artanteile): number {
  return gewichtet(REFERENZ_LAENGE, anteile);
}

/** Referenzhöhe (Welteinheiten) nach Artanteilen. */
export function referenzHoehe(anteile: Artanteile): number {
  return gewichtet(REFERENZ_HOEHE, anteile);
}

/** Bühnenpixel je Welteinheit für einen Drachen mit diesen Artanteilen (an einem Anker mit `tiefe`). */
export function drachenMassstab(raum: DrachenRaum, anteile: Artanteile, tiefe = 1): number {
  const ziel = DRACHEN_ZIEL[raum];
  const lFunke = REFERENZ_LAENGE.funkendrache;
  const lRef = referenzLaenge(anteile);
  const gedaempft = (ziel.funke / lFunke) * (lRef / lFunke) ** (DAEMPFUNG - 1);
  return Math.min(gedaempft, ziel.max / lRef, ziel.hoehe / referenzHoehe(anteile)) * tiefe;
}

/** Angezeigte Länge (Bühnenpixel) des erwachsenen Referenztiers dieser Artanteile – z. B. für die Boxbreite. */
export function referenzDarstellung(raum: DrachenRaum, anteile: Artanteile): number {
  return drachenMassstab(raum, anteile) * referenzLaenge(anteile);
}
