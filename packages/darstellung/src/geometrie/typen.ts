/**
 * Ergebnis von `bauen()`: die vollständige 2D-Geometrie eines Drachen in Welt-Einheiten.
 *
 * Koordinaten: y zeigt nach oben, der Boden liegt bei y = 0, der Drache blickt nach rechts
 * (+x). Neben fertigen Umrissen (für flache Stile) enthält die Geometrie die Rohdaten
 * (Röhren, Ankerpunkte, Richtungen), aus denen der Renderer die bemalten Teile legt.
 */
import type { HornTyp, Pose, RueckenTyp, SchwanzSpitze } from '@drachen/kern';
import type { FluegelArt } from './haltung.ts';
import type { Kontrollpunkt, Roehre } from './kurven.ts';
import type { Punkt } from './vektor.ts';

export interface Rechteck {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface Bein {
  vorne: boolean;
  fern: boolean;
  /** Gelenkkette: Säugerbein bzw. Vogelbein (Wyvern: kräftiger Oberschenkel, langer dünner Lauf). */
  kette: 'saeuger' | 'vogel';
  roehre: Roehre;
  umriss: Punkt[];
  /** Ansatzpunkt am Körper (Hüfte bzw. Schulter). */
  anker: Punkt;
  /** Index der Körper-Stützstelle, an der das Bein ansetzt. */
  ankerIndex: number;
  knie: Punkt;
  knoechel: Punkt;
  zehe: Punkt;
  fuss: Punkt;
  /** Grunddicke (Radius) des Beins. */
  dicke: number;
  /** Radius der Zehe. */
  zehR: number;
  /** Je Kralle ein Polygon (Basis oben, Basis unten, Spitze …). */
  krallen: Punkt[][];
}

/** Ein Feld der Flügelhaut: Spitze im Handgelenk W, Rand vom linken bis zum rechten Ende. */
export interface FluegelFeld {
  /** Randlinie ohne W, beginnend an der Fingerspitze des Feldes. */
  rand: Punkt[];
  /** Index des Fingers, an dem das Feld beginnt. */
  finger: number;
  /** Letztes Feld (zwischen letztem Finger und Körper/Arm). */
  innen: boolean;
}

export interface Knochen {
  von: Punkt;
  bis: Punkt;
  rVon: number;
  rBis: number;
}

/** Flügelpaar: das vordere trägt jeder geflügelte Drache, das hintere nur die Urschwinge. */
export type FluegelPaar = 'vorn' | 'hinten';

export interface Fluegel {
  fern: boolean;
  paar: FluegelPaar;
  /** Haltung: in der Bildebene gezeigt (Stand), an den Rumpf gelegt oder im Schlag (Flug). */
  art: FluegelArt;
  /** Schulter (Ansatz am Rücken). */
  R: Punkt;
  /** Ellbogen. */
  E: Punkt;
  /** Handgelenk, von dem die Finger ausgehen. */
  W: Punkt;
  /** Fingerspitzen. */
  F: Punkt[];
  /** Hinterer Ansatz der Haut am Rücken. */
  B: Punkt;
  /** Spannweite in Welt-Einheiten. */
  spannweite: number;
  /** Zusätzliche Hebung in Grad. */
  hebung: number;
  /** Umriss der gesamten Flughaut (R, E, W, F0, Bögen …, B). */
  hautUmriss: Punkt[];
  felder: FluegelFeld[];
  /** Oberarm, Unterarm, dann die Finger. */
  knochen: Knochen[];
  /** Daumenkralle: Basis hinten, Spitze, Basis vorne. */
  daumen: [Punkt, Punkt, Punkt];
}

export interface FluegelSeiten {
  nah: Fluegel;
  fern: Fluegel;
}

export interface RueckenElement {
  /** Index der Körper-Stützstelle. */
  index: number;
  basis: Punkt;
  /** Normale (nach oben/außen) am Ansatz. */
  n: Punkt;
  /** Tangente (zum Kopf hin) am Ansatz. */
  t: Punkt;
  h: number;
  breite: number;
  umriss: Punkt[];
}

export interface Schwanzspitze {
  typ: Exclude<SchwanzSpitze, 'keine'>;
  /** Ende des Schwanzes. */
  p: Punkt;
  /** Richtung vom Schwanz nach außen. */
  d: Punkt;
  /** Größe. */
  w: number;
  umriss: Punkt[];
}

export interface KopfStachel {
  basis: Punkt;
  spitze: Punkt;
  breite: number;
  umriss: Punkt[];
}

export interface Kopf {
  /** Ursprung des prozeduralen Kopf-Koordinatensystems (Hinterkopf am Halsende). */
  basis: Punkt;
  /** Kopfwinkel in Grad (Gen-Kopfwinkel plus Drehung der Pose). */
  winkel: number;
  /**
   * Wie der gemalte Kopf am Hals sitzt: 'unten' – der gemalte Halsstumpf biegt sich in den Hals (Hals steigt
   * zum Kopf an, wie im Stand); 'hinten' – der gestreckte Hals mündet von hinten in den Kopf, der Stumpf wird
   * ausgeblendet (Flug, Lauf, Schlaf).
   */
  ansatz: 'unten' | 'hinten';
  /**
   * Nur beim Ansatz von hinten: Ort (Welt) des Ankers am Hinterhaupt (`KopfSchnitt.anker`), wenn der Kopf nicht auf der
   * Halsmitte sitzt, sondern dort, wo ihn das Standbild mit Stumpf hinsetzt (`geschnittenerKopf`, Gliederfigur).
   */
  anker?: Punkt;
  laenge: number;
  hoehe: number;
  schnauze: number;
  augeMitte: Punkt;
  umriss: Punkt[];
  kehle: Punkt[];
  maul: Punkt[];
  nuester: Punkt[];
  auge: Punkt[];
  pupille: Punkt[];
  lichtpunkt: Punkt[];
  braue: Punkt[];
  zaehne: Punkt[][];
  wangen: KopfStachel[];
  kamm: KopfStachel[];
  /** Mittellinien der Barthaare als Röhren-Kontrollpunkte. */
  barthaare: Kontrollpunkt[][];
}

export interface Horn {
  typ: HornTyp;
  basis: Punkt;
  ctrl: Kontrollpunkt[];
  /** Zinken (nur beim Geweih). */
  zinken: Kontrollpunkt[][];
  umrisse: Punkt[][];
}

/** Bodenkontakt in Welt-Einheiten (der Boden liegt bei y = 0). */
export interface Bodenkontakt {
  /** Auflagepunkt: Mitte zwischen Vorder- und Hinterfüßen bzw. Rumpfmitte (liegend, schwebend). */
  x: number;
  /** Bereich, in dem der Drache den Boden berührt. */
  von: number;
  bis: number;
  /** false: schwebt bzw. fliegt; dann liegt der Boden unter dem Rumpf, ohne Kontakt. */
  amBoden: boolean;
}

export interface Geometrie {
  /** Größenmaß relativ zum Glutdrachen (1 = Glutdrache); skaliert absolute Kleinmaße. */
  statur: number;
  schwebt: boolean;
  pose: Pose;
  /** Animationsphase 0 … 1 (bewegte Posen), sonst 0. */
  phase: number;
  /** Zusätzliche Drehung des Kopfes durch die Pose (Grad); wirkt auch auf den gemalten Kopf. */
  kopfDrehung: number;
  /** Zielhöhe der tiefsten Kopfstelle (fressend: Boden, schlafend: Ruhehöhe), sonst null. */
  kopfZiel: number | null;
  /** Augen geschlossen (schlafend). */
  augenZu: boolean;
  /**
   * Stützstellen 0 … schwanzWende − 1 (zur Schwanzspitze hin) sind umgeschlagen: Der Schwanz ist um den Körper
   * gelegt, seine Rückenseite liegt auf der unteren Seite der Röhre. 0 = nicht umgeschlagen.
   */
  schwanzWende: number;
  /**
   * Der umgelegte Schwanz liegt auf der nahen Seite (vor Bauch und Beinen; Schwanzform 'umlegen') statt hinter dem
   * Körper ('umlegenFern': im Körperstreifen vor dem Rumpf gezeichnet, also verdeckt).
   */
  schwanzVorn: boolean;
  boden: Bodenkontakt;
  /** Fester Bezugspunkt (Rumpfmitte in Ruhelage), gleich für alle Phasen einer Bewegung. */
  anker: Punkt;
  /** Durchgehende Röhre: Schwanzspitze → Rumpf → Hals-Ende. */
  koerper: Roehre;
  koerperUmriss: Punkt[];
  index: {
    schulter: number;
    huefte: number;
    kopf: number;
    bauchStart: number;
  };
  /** Bauchband (für flache Stile). */
  bauch: Punkt[];
  rueckenTyp: RueckenTyp;
  ruecken: RueckenElement[];
  spitze: Schwanzspitze | null;
  beine: { nah: Bein[]; fern: Bein[] };
  fluegel: FluegelSeiten | null;
  /** Zweites, kleineres Flügelpaar hinter dem ersten (Urschwinge); null bei einem Paar. */
  hinterfluegel: FluegelSeiten | null;
  kopf: Kopf;
  hoerner: { nah: Horn; fern: Horn };
  /** Umhüllendes Rechteck aller Teile (y nach oben), inkl. Boden bei y = 0. */
  bbox: Rechteck;
}
