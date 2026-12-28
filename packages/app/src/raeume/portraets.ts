/**
 * Ausschnitt der gemalten Porträts im Porträtrahmen (H2, 2026-12-07): Regel „Kopf samt Haaransatz und Hut ganz im
 * Rahmen“, und alle Köpfe gleich groß.
 *
 * Je Porträt steht als Daten, wo der Kopf im Bild liegt (`PORTRAET_KOPF`, gemessen an den freigestellten Bildern;
 * Anteile der Bildbreite bzw. -höhe). Daraus rechnet `portraetAusschnitt` Zoom und Lage: Der Kopf (Scheitel samt Hut bis
 * Kinn bzw. Bart) nimmt `PORTRAET_RAHMEN.kopf` der Rahmenhöhe ein, sein Scheitel steht `PORTRAET_RAHMEN.oben` unter
 * der Oberkante, die Kopfmitte waagerecht in der Mitte. Reicht das Bild dann nicht bis zur Unterkante, wird es größer,
 * bis es reicht – die Büste schwebt nie. Seitlich darf Rahmengrund zu sehen sein: Die Porträts sind freigestellt.
 * Sitzt ein Begleiter rechts neben dem Kopf (etwa Odilas Dohle), steht sein rechtester Punkt als `begleiterRechts`
 * dabei; dann rückt das Bild so weit nach links, dass er mit `PORTRAET_RAHMEN.rand` Abstand ganz im Rahmen bleibt –
 * die Kopfmitte steht dann etwas links der Mitte, die Kopfgröße bleibt gleich.
 *
 * Ein neues Porträt braucht einen Eintrag hier; der Test gleicht die Tabelle mit dem Manifest ab.
 */
import type { BildEintrag, BildId } from './typen.ts';

/** Lage des Kopfes im Porträtbild, Anteile 0–1. */
export interface PortraetKopf {
  /** Waagerechte Kopfmitte (Anteil der Bildbreite). */
  x: number;
  /** Oberster Punkt von Haar, Haarknoten oder Hut (Anteil der Bildhöhe). */
  oben: number;
  /** Unterster Punkt von Kinn oder Bart (Anteil der Bildhöhe). */
  kinn: number;
  /** Rechtester Punkt eines Begleiters neben dem Kopf (Tier, Gegenstand), Anteil der Bildbreite; bleibt ganz im Rahmen. */
  begleiterRechts?: number;
}

/**
 * Maße des Rahmens (`Portraet.svelte`, in rem) und das Ziel für den Kopf (Anteile der Rahmenhöhe); `rand`: Abstand
 * eines Begleiters zum rechten Rand (Anteil der Rahmenbreite).
 */
export const PORTRAET_RAHMEN = { breite: 9.2, hoehe: 11.2, kopf: 0.42, oben: 0.07, rand: 0.05 } as const;

/** Kopf je Porträt (Schlüssel ohne `portraets/`). */
export const PORTRAET_KOPF: Readonly<Record<string, PortraetKopf>> = {
  'anatomin': { x: 0.53, oben: 0, kinn: 0.45 },
  'arenameister-bruno': { x: 0.524, oben: 0, kinn: 0.42 },
  'dorfkinder': { x: 0.378, oben: 0, kinn: 0.44, begleiterRechts: 0.955 }, // Lene; daneben Till bis zum Haaransatz, einzelne Strähnen stehen weiter vor
  'farbkundler': { x: 0.45, oben: 0, kinn: 0.42 },
  'feinmechaniker': { x: 0.484, oben: 0, kinn: 0.42 },
  'flugjockey-ilka': { x: 0.43, oben: 0, kinn: 0.4 },
  'flugjockey-wendel': { x: 0.478, oben: 0, kinn: 0.43 },
  'haendlerin': { x: 0.511, oben: 0, kinn: 0.38 },
  'handlerin-ammerland': { x: 0.462, oben: 0, kinn: 0.4 },
  'kraemer': { x: 0.422, oben: 0, kinn: 0.46 },
  'kundschafterin-merle': { x: 0.446, oben: 0, kinn: 0.39 },
  'malerin': { x: 0.438, oben: 0, kinn: 0.42 },
  'odila': { x: 0.46, oben: 0, kinn: 0.42, begleiterRechts: 0.957 },
  'schiessmeister-konrad': { x: 0.427, oben: 0, kinn: 0.45 },
  'stallbursche': { x: 0.417, oben: 0, kinn: 0.42 },
  'talentspaeher-rudi': { x: 0.457, oben: 0, kinn: 0.42 },
  'talentspaeherin-marga': { x: 0.408, oben: 0, kinn: 0.42 },
  'tieraerztin-hella': { x: 0.485, oben: 0, kinn: 0.44 },
  'verband': { x: 0.44, oben: 0, kinn: 0.5 }, // hoher Filzhut: Hutspitze bis Kinn 0.54, Gesicht selbst ≈ 0.41
  'vermittlerin': { x: 0.421, oben: 0, kinn: 0.47 },
  'zuechter-ammerland': { x: 0.445, oben: 0, kinn: 0.44 },
  'zuechter-glutgrund': { x: 0.479, oben: 0, kinn: 0.48 },
  'zuechter-kaltfurt': { x: 0.52, oben: 0, kinn: 0.43 },
  'zuechter-silberquell': { x: 0.461, oben: 0, kinn: 0.46 },
  'zuechter-wolkenweid': { x: 0.463, oben: 0, kinn: 0.43 },
};

/** Lage des Bildes im Rahmen, Anteile der Rahmenbreite (`breite`, `links`) bzw. -höhe (`oben`, `hoehe`). */
export interface PortraetLage {
  breite: number;
  links: number;
  oben: number;
  hoehe: number;
}

function portraetKopf(bildId: BildId): PortraetKopf {
  const kopf = PORTRAET_KOPF[bildId.replace(/^portraets\//, '')];
  if (!kopf) throw new Error(`Porträt „${bildId}“ fehlt in PORTRAET_KOPF (raeume/portraets.ts)`);
  return kopf;
}

/** Zoom und Lage eines Porträts im Rahmen (siehe Kopf der Datei). */
export function portraetAusschnitt(bildId: BildId, e: Pick<BildEintrag, 'breite' | 'hoehe'>): PortraetLage {
  const k = portraetKopf(bildId);
  const r = PORTRAET_RAHMEN;
  // Bildhöhe in Rahmenhöhen: Kopf auf Zielgröße, mindestens bis zur Unterkante
  const hoehe = Math.max(r.kopf / (k.kinn - k.oben), (1 - r.oben) / (1 - k.oben));
  const breite = (hoehe * r.hoehe * e.breite) / e.hoehe / r.breite;
  // Kopfmitte mittig – es sei denn, ein Begleiter rechts ragte dann bis an den Rand
  const mittig = 0.5 - k.x * breite;
  const links = k.begleiterRechts === undefined ? mittig : Math.min(mittig, 1 - r.rand - k.begleiterRechts * breite);
  return { breite, hoehe, links, oben: r.oben - k.oben * hoehe };
}
