/**
 * Manifest der Teile (Teilebibliothek Qwen-Image 2.1, werkzeuge/teile/auswahl.json).
 *
 * `assets/teile/<rolle>.png` (Graustufe + Alpha) ist seit 2026-11-13 der Satz im Papierstil (ADR 0015): die
 * 19 Drachen-Teile als kolorierbare Federzeichnung (`federaquarell`), das Ei aus dem Satz `federzeichnung`, beide
 * mit `werkzeuge/teile/teile_umzeichnen.py` umgezeichnet. Sie sind deckungsgleich mit den gemalten Teilen
 * (gleiche Maße, Alpha bitgleich), deshalb gelten Maße und Metadaten aus `daten.generiert.ts` unverändert. Die
 * Herkunft (Vorlage, Prompt, Seed, Modell) steht je Teil in `assets/teile/<rolle>.json`.
 *
 * Die gemalten Teile von `werkzeuge/teile/teile_aufbereiten.py` in `assets/teile-gemalt/` sind nur noch die Vorlage
 * für `teile_umzeichnen.py`; das Paket lädt sie nicht (eigene Teile: `DrachenRenderer.erzeugen(quellen)`).
 * Geladen wird über Vite-Asset-URLs, und zwar die bitgleiche WebP-Fassung `<rolle>.webp` jeder PNG. Koordinaten in den Metadaten sind normierte Bildkoordinaten (u nach rechts,
 * v nach unten).
 */
import { TEIL_DATEN } from './daten.generiert.ts';
import { KIEFER_DATEN } from './kiefer.generiert.ts';

export type TeilName = keyof typeof TEIL_DATEN;
export type KopfName = 'kopf-kraeftig' | 'kopf-schlank' | 'kopf-funke' | 'kopf-wurm' | 'kopf-himmel';

/** Normierte Bildkoordinate (u nach rechts, v nach unten). */
export type UV = readonly [u: number, v: number];
/** Ausschnitt [u0, v0, u1, v1]. */
export type Ausschnitt = readonly [u0: number, v0: number, u1: number, v1: number];
/** Wie die Textur gekachelt wird. */
export type Wiederholung = 'keine' | 'u' | 'uv';

export interface Teil<M> {
  name: TeilName;
  url: string;
  breite: number;
  hoehe: number;
  wiederholung: Wiederholung;
  meta: M;
}

/** Kachelbare Schuppenscheibe: Zeilen [v0, v1) wiederholen sich mit waagrechtem Versatz `versatz` (in u). */
export interface SchuppenScheibe {
  v0: number;
  v1: number;
  versatz: number;
  /** Güte der Kachelung (Autokorrelation). */
  korrelation: number;
}

export interface KoerperMeta {
  /** Ab dieser Bildzeile (v) beginnen die Bauchplatten. */
  bauchAb: number;
  schuppen: SchuppenScheibe;
}

export interface GliedMeta {
  schuppen: SchuppenScheibe;
}

export interface KopfMeta {
  /** Halsmitte an der Schnittkante (Anker). */
  hals: UV;
  /** Breite des Halses an der Schnittkante (in u). */
  halsBreite: number;
  /** Rechtester Punkt der Schnauze (u). */
  nase: number;
  /** Vorderkante des Halsstumpfs (u) und Unterkante des Kiefers (v). */
  kehle: UV;
  /** Ab dieser Zeile beginnt der Halsstumpf, der sich entlang der Halskurve biegt. */
  halsAnfang: number;
  /** Mittellinie des gemalten Halses: je Eintrag [v, Mitte u, Breite u]. */
  halsMitte: readonly (readonly [v: number, u: number, breite: number])[];
  /** Kopfhöhe/Kopflänge der Art, für die der Kopf gemalt ist (dort wird er unverzerrt gezeigt). */
  verhaeltnis: number;
  /** Ab hier (u) wird die Schnauze nach dem Gen `schnauze` gestreckt. */
  schnauzeAb: number;
  /** Iris: Mitte und Radien (u, v). */
  auge: { mitte: UV; radius: UV };
  /** Ansatz der Hörner (nah, fern). */
  hornBasis: { nah: UV; fern: UV };
  /** Linie entlang des Hinterkopfes für zusätzliche Kammstacheln (vorne → hinten). */
  kamm: readonly [UV, UV];
  /** Wange/Kiefergelenk für Wangenstacheln. */
  wange: UV;
  /** Maulspitze/Oberlippe für Barthaare. */
  maul: UV;
  /** Bereich gemalter Zähne; wird gedämpft, wenn das Aussehen keine Zähne hat. */
  zaehne?: Ausschnitt;
  /** Barthaare sind gemalt – keine prozeduralen Barthaare. */
  barthaareGemalt?: boolean;
  /** Wangenstacheln sind gemalt – keine prozeduralen Wangenstacheln. */
  wangenStachelnGemalt?: boolean;
  /** Konvexe Hülle der deckenden Pixel (für Bodenberührung und Porträt-Ausschnitt). */
  kontur: readonly UV[];
}

export interface EiMeta {
  /** Deckender Bereich [u0, v0, u1, v1]. */
  inhalt: Ausschnitt;
  /** Breite zu Höhe des gemalten Eis. */
  form: number;
  /** Höhe der breitesten Stelle (Anteil von oben). */
  breitesteStelle: number;
}

export interface SpitzeMeta {
  /** Höhe (v) der Schwanz-Mittellinie am linken Bildrand. */
  ankerV: number;
  /** Dicke des Schwanzstücks am linken Rand (in Bildhöhen). */
  dicke: number;
  /** Ab hier (u) beginnt die eigentliche Spitze; links davon liegt Schwanz. */
  spitzeAb: number;
}

export interface MembranMeta {
  /** Knoten, von dem die Adern ausgehen. */
  knoten: UV;
  radiusInnen: number;
  /** Sektoren zwischen dicken Adern: [Winkel von, Winkel bis (Grad, v nach unten), Radius]. */
  sektoren: readonly (readonly [von: number, bis: number, radius: number])[];
  /** Sektor für das Innenfeld (zwischen letztem Finger und Körper). */
  innen: readonly [von: number, bis: number, radius: number];
}

export interface BasisMeta {
  /** Ansatzpunkt an der Unterkante. */
  basis: UV;
}

export interface StraehneMeta {
  wurzel: UV;
  ende: UV;
}

export interface KralleMeta {
  basis: UV;
  spitze: UV;
}

export interface TeileManifest {
  'kopf-kraeftig': Teil<KopfMeta>;
  'kopf-schlank': Teil<KopfMeta>;
  'kopf-funke': Teil<KopfMeta>;
  'kopf-wurm': Teil<KopfMeta>;
  'kopf-himmel': Teil<KopfMeta>;
  koerper: Teil<KoerperMeta>;
  'koerper-gepanzert': Teil<KoerperMeta>;
  glied: Teil<GliedMeta>;
  membran: Teil<MembranMeta>;
  horn: Teil<Record<string, never>>;
  geweih: Teil<BasisMeta>;
  stachel: Teil<BasisMeta>;
  platte: Teil<BasisMeta>;
  maehne: Teil<StraehneMeta>;
  spaten: Teil<SpitzeMeta>;
  giftstachel: Teil<SpitzeMeta>;
  keule: Teil<SpitzeMeta>;
  quaste: Teil<SpitzeMeta>;
  kralle: Teil<KralleMeta>;
  ei: Teil<EiMeta>;
}

/**
 * Ausgeliefert wird die verlustfreie, bitgleiche WebP-Fassung jedes Teils (`werkzeuge/teile/teile_webp.py`); die PNG
 * daneben ist die Quelle der Werkzeuge und wird nicht geladen.
 */
const URLS = import.meta.glob<string>('../../assets/teile/*.webp', { eager: true, query: '?url', import: 'default' });

/** URL der ausgelieferten Datei zu einem Dateinamen ohne Endung. */
function datei(stamm: string): string {
  const url = URLS[`../../assets/teile/${stamm}.webp`];
  if (!url) throw new Error(`Teil fehlt: assets/teile/${stamm}.webp (werkzeuge/teile/teile_webp.py)`);
  return url;
}

function teil<N extends TeilName, M>(name: N, wiederholung: Wiederholung, meta: M): Teil<M> {
  const url = datei(name);
  const d = TEIL_DATEN[name];
  return { name, url, breite: d.breite, hoehe: d.hoehe, wiederholung, meta };
}

const D = TEIL_DATEN;

export const TEILE: TeileManifest = {
  'kopf-kraeftig': teil('kopf-kraeftig', 'keine', D['kopf-kraeftig'].meta satisfies KopfMeta),
  'kopf-schlank': teil('kopf-schlank', 'keine', D['kopf-schlank'].meta satisfies KopfMeta),
  'kopf-funke': teil('kopf-funke', 'keine', D['kopf-funke'].meta satisfies KopfMeta),
  'kopf-wurm': teil('kopf-wurm', 'keine', D['kopf-wurm'].meta satisfies KopfMeta),
  'kopf-himmel': teil('kopf-himmel', 'keine', D['kopf-himmel'].meta satisfies KopfMeta),
  koerper: teil('koerper', 'u', D.koerper.meta satisfies KoerperMeta),
  'koerper-gepanzert': teil('koerper-gepanzert', 'u', D['koerper-gepanzert'].meta satisfies KoerperMeta),
  glied: teil('glied', 'uv', D.glied.meta satisfies GliedMeta),
  membran: teil('membran', 'keine', D.membran.meta satisfies MembranMeta),
  horn: teil('horn', 'keine', {}),
  geweih: teil('geweih', 'keine', D.geweih.meta satisfies BasisMeta),
  stachel: teil('stachel', 'keine', D.stachel.meta satisfies BasisMeta),
  platte: teil('platte', 'keine', D.platte.meta satisfies BasisMeta),
  maehne: teil('maehne', 'keine', D.maehne.meta satisfies StraehneMeta),
  spaten: teil('spaten', 'keine', D.spaten.meta satisfies SpitzeMeta),
  giftstachel: teil('giftstachel', 'keine', D.giftstachel.meta satisfies SpitzeMeta),
  keule: teil('keule', 'keine', D.keule.meta satisfies SpitzeMeta),
  quaste: teil('quaste', 'keine', D.quaste.meta satisfies SpitzeMeta),
  kralle: teil('kralle', 'keine', D.kralle.meta satisfies KralleMeta),
  ei: teil('ei', 'keine', D.ei.meta satisfies EiMeta),
};

export const TEIL_NAMEN: readonly TeilName[] = Object.keys(TEILE) as TeilName[];

/**
 * Köpfe mit geschlossenem Auge (Schlaf, Dösen): je Kopfform ein eigenes Bild `assets/teile/<kopf>-zu.png`,
 * deckungsgleich mit dem offenen Kopf (gleiche Maße, Alpha bitgleich, gleiche Metadaten). Nur die Augengegend ist neu
 * gezeichnet (`werkzeuge/teile/augen_zu.py`); ein Lid als Auflage deckte das gemalte Auge nicht sicher.
 */
export const KOPF_NAMEN: readonly KopfName[] = ['kopf-kraeftig', 'kopf-schlank', 'kopf-funke', 'kopf-wurm', 'kopf-himmel'];
export const KOPF_ZU: Readonly<Record<KopfName, string>> = Object.fromEntries(KOPF_NAMEN.map((n) => [n, datei(`${n}-zu`)])) as Record<KopfName, string>;
export const istKopf = (n: TeilName | null | undefined): n is KopfName => (KOPF_NAMEN as readonly string[]).includes(n ?? '');

/**
 * Kiefergelenk (werkzeuge/teile/kiefer_teilen.py, maulinneres.py): Jeder Kopf ist entlang der Maullinie in Oberkopf,
 * Unterkiefer und Kehle geteilt. Die Stücke schneidet der Renderer mit der Maske `<kopf>-teilung.png` (Kanäle R, G, B)
 * aus dem Kopfbild; in Ruhe ergeben sie zusammen das Original. Das Maulinnere liegt in zwei eigenen Bildern:
 * `maul-oben` hängt am Oberkopf, `maul-unten` am Unterkiefer (in dessen Ruhelage), je mit Zähnen und zahnlos.
 */
export type KopfStueck = 'oberkopf' | 'unterkiefer' | 'kehle' | 'maul-oben' | 'maul-unten';

export interface KieferMeta {
  /** Kiefergelenk (Drehpunkt des Unterkiefers). */
  drehpunkt: UV;
  /** Maullinie vom Mundwinkel zur Maulspitze (Schnitt zwischen Ober- und Unterkiefer). */
  maullinie: readonly UV[];
  /** Hinterkante des Unterkiefers vom Mundwinkel abwärts. */
  hinterkante: readonly UV[];
  /** Konvexe Hülle des Unterkiefers. */
  kiefer: readonly UV[];
  /** Größter Öffnungswinkel in Grad (für ihn ist das Maulinnere gezeichnet). */
  winkel: number;
  /** Beim Öffnen eine Falte an der Hinterkante zeichnen (kein gemalter Wangenpanzer deckt dort die Naht). */
  falte: boolean;
  /** Der Unterkiefer hat ein eigenes Bild `<kopf>-kiefer.png` (Barthaar über ihm wegretuschiert, es bleibt am Oberkopf). */
  eigenesBild: boolean;
}

export const KIEFER: Readonly<Record<KopfName, KieferMeta>> = KIEFER_DATEN satisfies Record<KopfName, KieferMeta>;

/** Bilder des Kiefergelenks je Kopf (Vite-Asset-URLs). */
export interface KieferBilder {
  teilung: string;
  'maul-oben': string;
  'maul-unten': string;
  /** Fassung ohne Zähne (Zahnfleisch) für Tiere ohne Zähne. */
  'maul-oben-zahnlos': string;
  'maul-unten-zahnlos': string;
  /** Eigenes Bild des Unterkiefers, wo `KieferMeta.eigenesBild` es verlangt. */
  kiefer?: string;
}
export const KIEFER_BILDER: Readonly<Record<KopfName, KieferBilder>> = Object.fromEntries(KOPF_NAMEN.map((n) => {
  const url = (zusatz: string): string => datei(`${n}-${zusatz}`);
  return [n, {
    teilung: url('teilung'), 'maul-oben': url('maul-oben'), 'maul-unten': url('maul-unten'),
    'maul-oben-zahnlos': url('maul-oben-zahnlos'), 'maul-unten-zahnlos': url('maul-unten-zahnlos'),
    ...(KIEFER[n].eigenesBild ? { kiefer: url('kiefer') } : {}),
  }];
})) as Record<KopfName, KieferBilder>;

/**
 * Ladegruppe je Teil: die Dateien, die der Renderer für ein Teil laden muss. Ein Kopf bringt sein Bild mit
 * geschlossenem Auge und alle Bilder seines Kiefergelenks mit (welche davon ein Bild braucht, hängt von Pose, Maul und
 * Zähnen ab); jedes andere Teil ist eine Datei. Laden nach Bedarf (`teilDateienFuer`) fasst Gruppen zusammen.
 */
const gruppe = (n: TeilName): readonly string[] => (istKopf(n)
  ? [TEILE[n].url, KOPF_ZU[n], ...Object.values(KIEFER_BILDER[n]).filter((u): u is string => u !== undefined)]
  : [TEILE[n].url]);
export const TEIL_GRUPPEN: Readonly<Record<TeilName, readonly string[]>> =
  Object.fromEntries(TEIL_NAMEN.map((n) => [n, gruppe(n)])) as Record<TeilName, readonly string[]>;

/**
 * Alle Dateien der Teile (Teile, Köpfe mit geschlossenem Auge und Kiefergelenk), die Vereinigung der Ladegruppen. Der
 * Renderer lädt sie nach Bedarf (`DrachenRenderer.laden`); die App verteilt sie auf die Stufen des Vorladens.
 */
export const TEIL_DATEIEN: readonly string[] = [...new Set(TEIL_NAMEN.flatMap((n) => TEIL_GRUPPEN[n]))];

export function seitenverhaeltnis(name: TeilName): number {
  const t = TEILE[name];
  return t.breite / t.hoehe;
}
